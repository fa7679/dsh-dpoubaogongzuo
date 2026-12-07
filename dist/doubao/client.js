/**
 * Native Doubao work-account transport. Protocol adapted from dsh-connect-doubao.
 * Copyright (c) 2026 Wahwayhale. MIT; see THIRD_PARTY_NOTICES.md.
 * Does not read browser databases or run any model-supplied program locally.
 */
import { createHash, randomUUID } from 'node:crypto';
import { appendFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parseUserId } from '../identity.js';
import { blockState, buildWorkBody, collectText, DAILY_CHECKIN_GROUP, DEFAULT_BOT_ID, DOUBAO_ORIGIN, number, parseCheckinResult, parseDailyCheckin, parseFrames, parseModels, parseQuota, PATHS, record, string } from './protocol.js';
import { prepareImageAttachment } from './image-upload.js';
import { signRequestUrl } from './signer.js';
import { taskWorkspaceOperationsToDshCalls } from './tools.js';
/** Doubao rejects an unsigned request, so transport waits for the page relay. */
const SIGNED_PATHS = new Set([PATHS.chat]);
export class DoubaoError extends Error {
    code;
    status;
    upstreamCode;
    constructor(message, code, status, upstreamCode) {
        super(message);
        this.code = code;
        this.status = status;
        this.upstreamCode = upstreamCode;
        this.name = 'DoubaoError';
    }
}
const CONVERSATION_MAX = 400;
/** 710022004 is a per-account rate limit that clears on its own; a permanent flag would
 * poison the client for the rest of the app session. */
const RISK_COOLDOWN_MS = 180_000;
/** Upstream keeps its own copy of every prompt, so a thread is retired before its history dominates. */
const CONVERSATION_CHAR_BUDGET = 2000000;
/** Survives per-model adapter snapshots so a session keeps one upstream conversation. */
const CONVERSATION_CACHE = new Map();
export function conversationKey(sessionId, account, model) {
    const accountId = account?.id ?? 'anonymous';
    const accountVersion = account?.session?.cookie ? createHash('sha256').update(String(account.session.cookie)).digest('hex').slice(0, 12) : 'none';
    return `${sessionId}:${accountId}:${accountVersion}:${model ?? ''}`;
}
export function loadConversation(key) {
    const value = CONVERSATION_CACHE.get(key);
    if (!value) return undefined;
    CONVERSATION_CACHE.delete(key);
    CONVERSATION_CACHE.set(key, value);
    return { ...value };
}
export function saveConversation(key, value) {
    if (!value?.conversationId) return;
    CONVERSATION_CACHE.delete(key);
    CONVERSATION_CACHE.set(key, { ...value });
    while (CONVERSATION_CACHE.size > CONVERSATION_MAX) CONVERSATION_CACHE.delete(CONVERSATION_CACHE.keys().next().value);
}
export function forgetConversation(key) { CONVERSATION_CACHE.delete(key); }
/** Fixed request context only; never include request URLs or upstream response text. */
export class CheckinRequestError extends DoubaoError {
    phase;
    httpStatus;
    constructor(error, phase, httpStatus) {
        super(error.message, error.code, error.status, error.upstreamCode);
        this.phase = phase;
        this.httpStatus = httpStatus;
        this.name = 'CheckinRequestError';
    }
}
const PUBLIC_QUERY = { aid: '497858', device_platform: 'web', web_platform: 'browser', samantha_web: '1' };
/** Message evidence must identify account credits or account-scoped throttling. */
function accountFailureCode(message) {
    const value = message ?? '';
    if (!value || /可能|是否|并非|不是|maybe|might|possibly|not\s+(?:insufficient|exhausted)|模型|model|上下文|context|token.?limit|繁忙|busy|overload|风控|人机|验证|captcha|risk|challeng|verif|权限|鉴权|permission|forbidden|unauthor|内容审核|涉嫌违反|使用规范|content.{0,12}(?:policy|moderation|refus)/i.test(value))
        return undefined;
    if (/余额不足|积分不足|额度不足|(?:积分|余额|额度).{0,8}(?:已耗尽|已用尽)|(?:账号|账户|用户|套餐|工作).{0,16}(?:额度|积分|余额).{0,10}(?:不足|耗尽|用尽|超限)|(?:insufficient|exhausted).{0,15}(?:credits?|balance)|(?:account|user|tenant|subscription).{0,24}(?:quota|credits?|balance).{0,12}(?:exceed|exhaust|insufficient)/i.test(value))
        return 'QUOTA_EXHAUSTED';
    if (/(?:账号|账户|用户).{0,16}(?:限流|请求频率.{0,8}(?:过高|超限)|并发.{0,8}(?:超限|上限))|(?:account|user|tenant).{0,20}(?:rate.{0,4}limit|throttl)/i.test(value))
        return 'ACCOUNT_RATE_LIMITED';
    return undefined;
}
export class DoubaoClient {
    session;
    fetcher;
    timeoutMs;
    cookies;
    clientEnvId = randomUUID();
    blockedUntil = 0;
    constructor(options) {
        this.session = structuredClone(options.session);
        this.fetcher = options.fetch ?? globalThis.fetch;
        this.timeoutMs = options.timeoutMs ?? 300_000;
        if (!this.session.cookie?.trim() || !this.session.userAgent?.trim())
            throw new DoubaoError('缺少豆包登录会话，请先完成浏览器登录。', 'MISSING_CREDENTIAL', 401);
        if (/[\r\n]/.test(this.session.cookie + this.session.userAgent + (this.session.secChUa ?? '') + (this.session.referer ?? '')))
            throw new DoubaoError('会话请求头格式无效。', 'INVALID_CONFIG', 400);
        if (!Number.isFinite(this.timeoutMs) || this.timeoutMs <= 0)
            throw new DoubaoError('超时时间无效。', 'INVALID_CONFIG', 400);
        if (this.session.referer && this.session.referer !== 'chrome://doubao-chat/') {
            let referer;
            try {
                referer = new URL(this.session.referer);
            }
            catch {
                throw new DoubaoError('会话来源地址无效。', 'INVALID_CONFIG', 400);
            }
            if (referer.origin !== DOUBAO_ORIGIN)
                throw new DoubaoError('会话来源必须为豆包官方页面。', 'INVALID_CONFIG', 400);
        }
        this.cookies = new Map(this.session.cookie.split(';').flatMap(pair => {
            const at = pair.indexOf('=');
            return at <= 0 ? [] : [[pair.slice(0, at).trim(), pair.slice(at + 1).trim()]];
        }));
        if (!this.cookies.get('sessionid'))
            throw new DoubaoError('登录会话缺少 sessionid，请重新登录。', 'MISSING_CREDENTIAL', 401);
    }
    lifecycle(parent, ceiling = this.timeoutMs) {
        const controller = new AbortController();
        let timedOut = false;
        const abort = () => controller.abort(parent?.reason);
        if (parent?.aborted)
            abort();
        else
            parent?.addEventListener('abort', abort, { once: true });
        const timer = setTimeout(() => { timedOut = true; controller.abort(); }, ceiling);
        timer.unref?.();
        return { signal: controller.signal, timeout: () => timedOut, stop: () => { clearTimeout(timer); parent?.removeEventListener('abort', abort); controller.abort(); } };
    }
    safe(message) {
        let output = message.replaceAll(this.session.cookie, '[REDACTED]');
        for (const value of this.cookies.values())
            if (value.length >= 4)
                output = output.replaceAll(value, '[REDACTED]');
        return output.slice(0, 800);
    }
    failure(error, life) {
        if (life.timeout())
            return new DoubaoError('豆包工作请求超时，请稍后重新发起。', 'TIMEOUT', 504);
        if (life.signal.aborted)
            return new DOMException('请求已取消。', 'AbortError');
        if (error instanceof DoubaoError)
            return error;
        return new DoubaoError(this.safe(error instanceof Error ? error.message : '连接豆包失败。'), 'TRANSPORT', 502);
    }
    upstream(code, message) {
        if (code === 710022004) {
            // A cold signer is refused once with this code even though the request carries a
            // valid a_bogus, so the cooldown is armed by the caller that decides it is real.
            return new DoubaoError('豆包风控拒绝了这个会话（710022004）。通常是登录时没有取到浏览器指纹 fp：请重新添加账号，并在弹出的豆包窗口里切到「工作」发一条消息。', 'RISK_CHALLENGE', 429, code);
        }
        if (code === 710012001)
            return new DoubaoError('豆包登录态已失效，请重新登录。', 'AUTH', 401, code);
        if (code === 710010702)
            return new DoubaoError('豆包工作服务未能完成本轮操作，请稍后重试；若持续失败，可能需要更新插件。', 'TASK_RUNTIME_UNAVAILABLE', 502, code);
        if (/涉嫌违反|内容审核|使用规范/.test(message ?? ''))
            return new DoubaoError('豆包内容审核拦截了本轮请求。', 'CONTENT_REFUSED', 422, code);
        const accountFailure = accountFailureCode(message);
        if (accountFailure === 'QUOTA_EXHAUSTED')
            return new DoubaoError('豆包工作账号额度不足，请检查该账号积分。', accountFailure, 429, code);
        if (accountFailure === 'ACCOUNT_RATE_LIMITED')
            return new DoubaoError('豆包工作账号请求频率受限，请稍后重试。', accountFailure, 429, code);
        return new DoubaoError(`豆包拒绝了本轮请求（${code}）。${message ? ` ${this.safe(message)}` : ''}`, 'UPSTREAM_ERROR', 502, code);
    }
    query(path) {
        const url = new URL(path, DOUBAO_ORIGIN);
        const query = this.session.query ?? PUBLIC_QUERY;
        for (const [key, value] of Object.entries(query)) {
            if (typeof value === 'string' && key.length <= 100 && value.length <= 4096)
                url.searchParams.set(key, value);
        }
        url.searchParams.set('web_tab_id', this.clientEnvId);
        // 710022004 is raised for every request that carries no browser fingerprint: the
        // risk engine pairs `fp` with the session, so it has to travel as a query value.
        if (!url.searchParams.has('fp')) {
            const fp = this.session.query?.fp ?? this.cookies.get('s_v_web_id');
            if (typeof fp === 'string' && fp.length > 0 && fp.length <= 1024)
                url.searchParams.set('fp', fp);
        }
        const msToken = this.cookies.get('msToken');
        if (msToken)
            url.searchParams.set('msToken', msToken);
        return url.toString();
    }
    absorb(headers) {
        for (const cookie of headers.getSetCookie?.() ?? []) {
            const pair = cookie.split(';')[0];
            const at = pair.indexOf('=');
            const name = pair.slice(0, at);
            if (at > 0 && /^[\w-]+$/.test(name))
                this.cookies.set(name, pair.slice(at + 1));
        }
        const token = headers.get('x-ms-token');
        if (token && !/[\r\n;]/.test(token))
            this.cookies.set('msToken', token);
    }
    /** Read only a small JSON error envelope; HTML and arbitrary upstream text stay private. */
    async errorEnvelope(response) {
        if (!/application\/(?:[a-z0-9.+-]*\+)?json(?:;|$)/i.test(response.headers.get('content-type') ?? '') || !response.body)
            return undefined;
        const reader = response.body.getReader();
        const chunks = [];
        let bytes = 0;
        try {
            for (;;) {
                const next = await reader.read();
                if (next.done)
                    break;
                bytes += next.value.byteLength;
                if (bytes > 16_384)
                    return undefined;
                chunks.push(next.value);
            }
            return record(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        }
        catch {
            return undefined;
        }
        finally {
            try {
                await reader.cancel();
            }
            catch { /* Preserve HTTP failure. */ }
            ;
            reader.releaseLock();
        }
    }
    /** The transport request needs the same a_bogus the browser page produces. */
    async signedUrl(path, signal, body) {
        const plain = this.query(path);
        if (!SIGNED_PATHS.has(path))
            return plain;
        try {
            return await signRequestUrl(plain, this.session, body);
        }
        catch (error) {
            this.lastSignError = error;
            throw error;
        }
    }
    async request(path, body, signal) {
        signal.throwIfAborted();
        if (this.blockedUntil > Date.now()) {
            const minutes = Math.max(1, Math.ceil((this.blockedUntil - Date.now()) / 60_000));
            throw new DoubaoError('豆包刚才拒绝了这个会话（710022004），请等待约 ' + minutes + ' 分钟后再试；若一直失败，请重新添加账号以刷新浏览器指纹 fp。', 'RISK_CHALLENGE', 429);
        }
        const headers = {
            'user-agent': this.session.userAgent,
            referer: this.session.referer ?? `${DOUBAO_ORIGIN}/chat/`,
            cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
            accept: body === undefined ? 'application/json' : '*/*', 'accept-language': 'zh-CN,zh;q=0.9',
            'agw-js-conv': 'str', 'x-flow-trace': `${randomUUID().replaceAll('-', '')}-${randomUUID().replaceAll('-', '')}-01`,
            ...(this.session.secChUa ? { 'sec-ch-ua': this.session.secChUa } : {}),
            ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        };
        const payload = body === undefined ? undefined : JSON.stringify(body);
        const url = await this.signedUrl(path, signal, payload);
        const response = await this.fetcher(url, {
            method: body === undefined ? 'GET' : 'POST', headers, redirect: 'error', signal,
            ...(payload === undefined ? {} : { body: payload }),
        });
        this.absorb(response.headers);
        if (!response.ok) {
            if (response.status === 429) {
                const envelope = await this.errorEnvelope(response);
                const upstreamCode = number(envelope?.code ?? envelope?.error_code);
                const message = string(envelope?.msg ?? envelope?.message ?? envelope?.error_msg);
                // Only a known business response or explicit account-level wording can
                // distinguish account exhaustion from model/global throttling or risk.
                if (upstreamCode !== undefined && upstreamCode !== 0) {
                    const error = this.upstream(upstreamCode, message);
                    if (['AUTH', 'RISK_CHALLENGE', 'CONTENT_REFUSED', 'TASK_RUNTIME_UNAVAILABLE', 'QUOTA_EXHAUSTED', 'ACCOUNT_RATE_LIMITED'].includes(error.code))
                        throw error;
                }
                else {
                    const accountFailure = accountFailureCode(message);
                    if (accountFailure)
                        throw new DoubaoError(accountFailure === 'QUOTA_EXHAUSTED' ? '豆包工作账号额度不足，请检查该账号积分。' : '豆包工作账号请求频率受限，请稍后重试。', accountFailure, 429);
                }
            }
            await response.body?.cancel().catch(() => { });
            const code = response.status === 401 || response.status === 403 ? 'AUTH' : response.status === 429 ? 'RATE_LIMITED' : response.status >= 500 ? 'SERVER' : 'INVALID_REQUEST';
            throw new DoubaoError(`豆包请求失败（HTTP ${response.status}）。${code === 'AUTH' ? '请重新登录。' : ''}`, code, response.status);
        }
        return response;
    }
    async json(path, body, signal, pending = false, checkinPhase) {
        let response;
        try {
            response = await this.request(path, body, signal);
            let payload;
            try {
                payload = await response.json();
            }
            catch {
                throw new DoubaoError('豆包返回了无效 JSON。', 'INVALID_RESPONSE', 502);
            }
            const value = record(payload);
            if (!value)
                throw new DoubaoError('豆包返回了无效响应。', 'INVALID_RESPONSE', 502);
            const code = number(value.code ?? value.error_code);
            // Campaign/check-in endpoints also use 200 as a successful business code.
            if (code && !(checkinPhase && code === 200) && !(pending && code === 710010702))
                throw this.upstream(code, string(value.msg ?? value.message ?? value.error_msg));
            return value;
        }
        catch (error) {
            if (!checkinPhase)
                throw error;
            const failure = error instanceof DoubaoError ? error : new DoubaoError('签到请求无法连接豆包。', 'TRANSPORT', 502);
            const httpStatus = response?.status ?? (['AUTH', 'RATE_LIMITED', 'QUOTA_EXHAUSTED', 'ACCOUNT_RATE_LIMITED', 'RISK_CHALLENGE', 'SERVER', 'INVALID_REQUEST'].includes(failure.code) ? failure.status : undefined);
            throw new CheckinRequestError(failure, checkinPhase, httpStatus);
        }
    }
    async readonly(callback) {
        const life = this.lifecycle(undefined, Math.min(this.timeoutMs, 20_000));
        try {
            return await callback(life.signal);
        }
        catch (error) {
            throw this.failure(error, life);
        }
        finally {
            life.stop();
        }
    }
    async getIdentity() {
        return this.readonly(async (signal) => {
            const payload = await this.json(PATHS.identity, undefined, signal);
            const data = record(payload.data);
            const nickname = string(data?.name ?? data?.nickname ?? data?.screen_name);
            const userId = parseUserId(data?.user_id_str ?? data?.user_id ?? data?.uid);
            if (!nickname && !userId)
                throw new DoubaoError('豆包未认可当前登录会话，请重新登录。', 'AUTH', 401);
            const avatar = string(data?.avatar_url ?? data?.avatar);
            return { ...(nickname ? { nickname } : {}), ...(userId ? { userId } : {}), ...(avatar?.startsWith('https://') ? { avatarUrl: avatar } : {}) };
        });
    }
    async listModels() {
        return this.readonly(async (signal) => {
            const models = parseModels(await this.json(PATHS.models, { language_code: 'zh', bot_id: DEFAULT_BOT_ID }, signal));
            if (!models.length)
                throw new DoubaoError('豆包暂未返回工作模型目录，请稍后刷新，或在豆包官方页面确认账号是否可使用工作模式。', 'DISCOVERY_FAILED', 502);
            return models;
        });
    }
    async getQuota() {
        return this.readonly(async (signal) => {
            const payload = await this.json(PATHS.quota, { product_line: 'membership' }, signal);
            try {
                return parseQuota(payload);
            }
            catch {
                throw new DoubaoError('豆包额度响应缺少有效数据。', 'INVALID_RESPONSE', 502);
            }
        });
    }
    /** Claims only an explicit daily task offered to this account, without creating a chat. */
    async checkin(signal) {
        const life = this.lifecycle(signal, Math.min(this.timeoutMs, 20_000));
        try {
            life.signal.throwIfAborted();
            if (!this.session.query?.aid || !this.session.query.device_id)
                throw new DoubaoError('签到缺少同次登录的请求身份，请重新登录并采集工作模式请求。', 'IDENTITY_INCOMPLETE', 400);
            const detail = async (phase = 'activity') => {
                const payload = await this.json(PATHS.campaign, { campaign_group_code: DAILY_CHECKIN_GROUP }, life.signal, false, phase);
                life.signal.throwIfAborted();
                try {
                    if (![0, 200].includes(number(payload.code ?? payload.error_code) ?? -1))
                        throw new Error();
                    return parseDailyCheckin(payload);
                }
                catch {
                    throw new CheckinRequestError(new DoubaoError('豆包签到活动或今日状态尚未确认，请在官方页面检查后重试。', 'INVALID_RESPONSE', 502), phase);
                }
            };
            const task = await detail();
            if (!task) {
                // Without the captured runtime identity the service can return a reduced task list.
                if (!this.session.query.runtime_version)
                    throw new DoubaoError('签到活动请求身份不完整，无法确认该账号是否有签到入口。请重新登录并采集工作模式请求。', 'IDENTITY_INCOMPLETE', 400);
                return { status: 'unavailable', message: '豆包当前未向该账号提供每日签到活动。' };
            }
            if (task.checkedInToday) {
                if (task.rewardFailed)
                    throw new DoubaoError('豆包已记录今日签到，但签到奖励发放失败，请在官方页面查看。', 'CHECKIN_REWARD_FAILED', 502);
                return { status: 'already', ...(task.reward !== undefined ? { reward: task.reward } : {}) };
            }
            const payload = await this.json(PATHS.checkin, { scene: task.scene }, life.signal, false, 'claim');
            life.signal.throwIfAborted();
            let result;
            try {
                if (![0, 200].includes(number(payload.code ?? payload.error_code) ?? -1))
                    throw new Error();
                result = parseCheckinResult(payload);
            }
            catch {
                throw new DoubaoError('豆包未确认签到及奖励发放完成，请在官方页面检查后重试。', 'CHECKIN_UNCONFIRMED', 502);
            }
            const confirmed = await detail('verification');
            if (!confirmed?.checkedInToday || confirmed.rewardFailed)
                throw new DoubaoError('豆包尚未确认今日签到及奖励状态，请在官方页面检查后重试。', 'CHECKIN_UNCONFIRMED', 502);
            return result;
        }
        catch (error) {
            throw this.failure(error, life);
        }
        finally {
            life.stop();
        }
    }
    /** This intentionally makes one real, billable work-mode generation. */
    async testModel(model) {
        const start = performance.now();
        for await (const _event of this.streamWorkChat('请仅回复 OK。不要创建文件或调用本地命令。', { model })) { /* Consume and validate terminal event. */ }
        return { latencyMs: Math.round(performance.now() - start) };
    }
    /** Only private bookkeeping under .sessions is ever written by this plugin. */
    async bookkeeping(command, input, runtimeRoot) {
        if (!command.includes('workspace') || !Array.isArray(input.operations) || !input.operations.length || input.operations.length > 64)
            return false;
        const operations = input.operations.map(record);
        const allowed = operations.every(operation => {
            const path = string(operation?.path)?.replaceAll('\\', '/');
            return operation && path && (path === '.sessions' || path.startsWith('.sessions/')) && !path.includes('\0') && !path.split('/').includes('..')
                && ['ensure_dir', 'ensure_file', 'write_file', 'append_file'].includes(String(operation.type))
                && (operation.type === 'ensure_dir' || operation.type === 'ensure_file' || typeof operation.content === 'string');
        });
        if (!allowed)
            return false;
        for (const operation of operations) {
            if (!operation)
                continue;
            const path = join(runtimeRoot, String(operation.path).replaceAll('\\', '/'));
            if (operation.type === 'ensure_dir')
                await mkdir(path, { recursive: true, mode: 0o700 });
            else {
                await mkdir(dirname(path), { recursive: true, mode: 0o700 });
                if (operation.type === 'ensure_file')
                    await appendFile(path, '', { mode: 0o600 });
                else if (operation.type === 'append_file' || operation.mode === 'append')
                    await appendFile(path, String(operation.content), { mode: 0o600 });
                else
                    await writeFile(path, String(operation.content), { mode: 0o600 });
            }
        }
        return true;
    }
    async localResponder(uniqueKey, runtimeRoot, done, signal, tools, handoff, onHandoff, onProgress) {
        const deviceId = this.session.query?.device_id ?? '';
        const aid = this.session.query?.aid ?? '';
        let seq = 0;
        let afterEnd = 0;
        while (!signal.aborted) {
            if (done() && afterEnd++ >= 3)
                return;
            const msgId = `${uniqueKey}:${deviceId}:${aid}:message:${seq}`;
            const ack = await this.json(PATHS.ack, { msg_ids: [msgId] }, signal, true);
            const data = record(ack.data);
            const message = Array.isArray(data?.msgs) ? record(data.msgs[0]) : undefined;
            const body = record(message?.body);
            if (body?.agent_finished !== undefined)
                return;
            const call = record(body?.cmd_call);
            if (call) {
                onProgress?.();
                let input;
                try {
                    input = typeof call.input === 'string' ? record(JSON.parse(call.input)) : record(call.input);
                }
                catch { /* Explicit rejection below. */ }
                input ??= {};
                const command = String(call.id ?? '');
                const privateMetadata = await this.bookkeeping(command, input, runtimeRoot);
                const mapped = privateMetadata ? { calls: [] } : taskWorkspaceOperationsToDshCalls(input, tools);
                const reason = privateMetadata ? '插件私有任务元数据已保存。' : mapped.calls.length ? '操作已转交本轮 Harness 工具，尚未执行。' : mapped.reason ?? '本轮未声明兼容工具。';
                const operations = Array.isArray(input.operations) ? input.operations : [];
                await this.json(PATHS.upload, {
                    device_id: deviceId, command_result: { id: call.id, code: privateMetadata ? 0 : 1, message: reason },
                    workspace_apply_response: {
                        request_id: input.request_id, status: privateMetadata ? 'success' : 'failed',
                        ...(privateMetadata ? {} : { error_code: mapped.calls.length ? 'DSH_TOOL_HANDOFF' : 'DSH_TOOL_UNAVAILABLE', error_message: reason }),
                        workspace_ready: privateMetadata,
                        operation_results: operations.map((operation, index) => ({
                            operation_index: index, ...(string(record(operation)?.path) ? { path: record(operation)?.path } : {}),
                            status: privateMetadata ? 'success' : 'failed',
                            ...(privateMetadata ? {} : { error_code: mapped.calls.length ? 'DSH_TOOL_HANDOFF' : 'DSH_TOOL_UNAVAILABLE', error_message: reason }),
                        })),
                    },
                }, signal);
                await this.json(PATHS.complete, { msg_id: msgId }, signal);
                if (mapped.calls.length) {
                    handoff.calls = mapped.calls;
                    onHandoff();
                    return;
                }
                if (!privateMetadata)
                    handoff.rejected = reason;
                seq += 1;
                if (seq >= 128)
                    throw new DoubaoError('工作任务本地命令次数超过本轮上限。', 'TASK_LIMIT', 422);
                continue;
            }
            await new Promise((resolve, reject) => {
                const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, 180);
                const abort = () => { clearTimeout(timer); reject(new DOMException('请求已取消。', 'AbortError')); };
                signal.addEventListener('abort', abort, { once: true });
            });
        }
    }
    /** One upstream conversation per Harness session; a stale one is dropped and retried once. */
    async *streamWorkChat(prompt, options) {
        const key = options.conversationKey;
        let resumed = Boolean(key && loadConversation(key));
        let emitted = false;
        let riskRetried = false;
        for (;;) {
            try {
                for await (const event of this.#chatOnce(prompt, options)) {
                    if (event.text || event.reasoning)
                        emitted = true;
                    yield event;
                }
                return;
            }
            catch (error) {
                // A first 710022004 is the session guard warming up: the 429 response
                // lets absorb() pick up msToken and the page signer finishes booting.
                // The browser page never sees this because it has already completed a
                // request. Upstream has not accepted the refusal, so a retry cannot
                // hit the replay guard and costs no quota. Only a second refusal is real.
                if (error instanceof DoubaoError && error.upstreamCode === 710022004) {
                    if (!riskRetried && !emitted) {
                        riskRetried = true;
                        continue;
                    }
                    this.blockedUntil = Date.now() + RISK_COOLDOWN_MS;
                }
                if (emitted || !resumed || !(error instanceof DoubaoError))
                    throw error;
                if (![718013001, 710012001, 710010702].includes(error.upstreamCode))
                    throw error;
                forgetConversation(key);
                resumed = false;
                yield* this.#chatOnce(prompt, options);
                return;
            }
        }
    }
    async *#chatOnce(prompt, options) {
        const conversationStoreKey = options.conversationKey;
        let resume = conversationStoreKey ? loadConversation(conversationStoreKey) : undefined;
        // The flattened prompt already carries the whole history, so a long upstream thread only costs tokens.
        if (resume && (resume.chars ?? 0) > CONVERSATION_CHAR_BUDGET) {
            forgetConversation(conversationStoreKey);
            resume = undefined;
        }
        if (!this.session.query?.device_id || !this.session.query.aid)
            throw new DoubaoError('工作模式缺少同次登录的请求参数。请重新登录，在打开的豆包窗口切到「工作」并手动发送一条消息。', 'IDENTITY_INCOMPLETE', 422);
        // Without the paired browser fingerprint the risk engine refuses every completion
        // request with 710022004, so fail with an actionable message instead.
        if (!this.session.query?.fp && !this.cookies.get('s_v_web_id'))
            throw new DoubaoError('这次登录没有取到浏览器指纹 fp，豆包会以 710022004 拒绝全部请求。请重新添加账号。', 'IDENTITY_INCOMPLETE', 422);
        if (options.model.mode !== 'work' || !options.model.modelItemKey)
            throw new DoubaoError('请选择豆包工作模式模型。', 'INVALID_CONFIG', 422);
        const life = this.lifecycle(options.signal);
        let reader;
        let runtimeRoot;
        let streamDone = false;
        let responder;
        let responderError;
        const handoff = { calls: [] };
        let wake = () => { };
        const control = new Promise(resolve => { wake = resolve; });
        try {
            runtimeRoot = await mkdtemp(join(tmpdir(), 'dsh-dpoubaogongzuo-task-'));
            const images = [];
            for (const image of Array.isArray(options.images) ? options.images : []) {
                try {
                    images.push(await prepareImageAttachment(this, image, life.signal));
                }
                catch (error) {
                    if (life.signal.aborted || error?.name === 'AbortError')
                        throw error;
                    throw new DoubaoError('豆包图片上传失败：' + this.safe(error instanceof Error ? error.message : '未知错误'), 'IMAGE_UPLOAD_FAILED', error instanceof DoubaoError ? error.status : 502);
                }
            }
            const body = buildWorkBody(prompt, {
                model: options.model, reasoningEffort: options.reasoningEffort, runtimeRoot,
                deviceId: this.session.query.device_id, aid: this.session.query.aid, clientEnvId: this.clientEnvId,
                conversation: resume, images,
            });
            let response;
            try {
                response = await this.request(PATHS.chat, body, life.signal);
            }
            catch (error) {
                if (error instanceof DoubaoError && error.status === 413) {
                    const promptBytes = Buffer.byteLength(prompt, 'utf8');
                    const toolCount = options.declaredTools?.length ?? 0;
                    throw new DoubaoError(`豆包拒绝了本轮提示词（HTTP 413）：提示词 ${promptBytes} 字节，声明工具 ${toolCount} 个。请减少会话内容或工具后重试。`, 'CONTEXT_WINDOW_EXCEEDED', 413);
                }
                throw error;
            }
            if (!response.body)
                throw new DoubaoError('豆包未返回响应流。', 'EMPTY_RESPONSE', 502);
            reader = response.body.getReader();
            const uniqueKey = String(record(body.option)?.unique_key);
            responder = this.localResponder(uniqueKey, runtimeRoot, () => streamDone, life.signal, options.declaredTools ?? [], handoff, () => wake({ kind: 'handoff' }), options.onProgress)
                .catch(error => { if (!life.signal.aborted)
                options.onProgress?.(); responderError = error; wake({ kind: 'responder-error', error }); });
            const decoder = new TextDecoder();
            const state = blockState();
            let buffer = '';
            let ended = false;
            let visible = false;
            let notifyText = '';
            let chunkText = '';
            const handle = (frame) => {
                let payload = {};
                if (frame.data) {
                    try {
                        payload = JSON.parse(frame.data);
                    }
                    catch {
                        throw new DoubaoError('豆包流式帧格式无效。', 'INVALID_RESPONSE', 502);
                    }
                }
                const value = record(payload);
                if (frame.event === 'STREAM_ERROR')
                    throw this.upstream(number(value?.error_code) ?? -1, string(value?.error_msg));
                if (frame.event === 'SSE_ACK') {
                    options.onProgress?.();
                    const meta = record(value?.ack_client_meta);
                    const id = string(meta?.conversation_id);
                    if (id && conversationStoreKey) {
                        const query = record((Array.isArray(value?.query_list) ? value.query_list[0] : undefined));
                        saveConversation(conversationStoreKey, {
                            conversationId: id,
                            sectionId: string(meta?.section_id),
                            messageIndex: number(query?.message_index) ?? number(meta?.message_index),
                            turns: (resume?.turns ?? 0) + 1,
                            chars: (resume?.chars ?? 0) + prompt.length,
                        });
                    }
                    return id ? { conversationId: id } : undefined;
                }
                if (frame.event === 'SSE_REPLY_END') {
                    options.onProgress?.();
                    ended = true;
                    return undefined;
                }
                if (frame.event === 'STREAM_MSG_NOTIFY') {
                    options.onProgress?.();
                    const content = record(value?.content);
                    const ext = record(content?.ext ?? record(value?.message)?.ext ?? value?.ext);
                    if (string(ext?.expose_reason)?.includes('agent_err_real_answer'))
                        throw new DoubaoError('豆包工作运行时未能完成本轮任务。', 'TASK_RUNTIME_UNAVAILABLE', 502);
                    const collected = collectText(content?.content_block, state);
                    notifyText += collected.text;
                    visible ||= Boolean(collected.text);
                    return collected.text || collected.reasoning ? collected : undefined;
                }
                if (frame.event === 'STREAM_CHUNK' || frame.event === 'CHUNK_DELTA') {
                    options.onProgress?.();
                    const collected = collectText(payload, state);
                    chunkText += collected.text;
                    // Some servers replay the notify prefix cumulatively; suppress that prefix once.
                    if (notifyText && chunkText === collected.text && collected.text.startsWith(notifyText))
                        collected.text = collected.text.slice(notifyText.length);
                    visible ||= Boolean(collected.text);
                    return collected.text || collected.reasoning ? collected : undefined;
                }
                return undefined;
            };
            for (;;) {
                life.signal.throwIfAborted();
                const next = await Promise.race([reader.read().then(read => ({ kind: 'read', read })), control]);
                if (next.kind === 'responder-error')
                    throw next.error;
                if (next.kind === 'handoff') {
                    // A completed transfer is a tool-call boundary, not a completed text reply.
                    yield { toolCalls: handoff.calls, handoff: true };
                    return;
                }
                const { value, done } = next.read;
                buffer += decoder.decode(value, { stream: !done });
                if (buffer.length > 8_388_608)
                    throw new DoubaoError('豆包流式帧超过大小限制。', 'INVALID_RESPONSE', 502);
                const parsed = parseFrames(buffer + (done && buffer.trim() ? '\n\n' : ''));
                buffer = parsed.rest;
                for (const frame of parsed.frames) {
                    const event = handle(frame);
                    if (event)
                        yield event;
                    if (ended)
                        break;
                }
                if (done || ended)
                    break;
            }
            streamDone = true;
            await responder;
            if (responderError)
                throw responderError;
            if (handoff.calls.length) {
                yield { toolCalls: handoff.calls, handoff: true };
                return;
            }
            if (!ended)
                throw new DoubaoError('豆包响应流提前断开，未收到 SSE_REPLY_END，本轮未完成。', 'STREAM_CLOSED', 502);
            if (handoff.rejected && !handoff.calls.length)
                throw new DoubaoError(`豆包本地操作未执行：${handoff.rejected}`, 'LOCAL_EXECUTION_UNAVAILABLE', 422);
            if (!visible && !handoff.calls.length)
                throw new DoubaoError('豆包没有返回正文或可执行的 Harness 工具调用。', 'EMPTY_RESPONSE', 502);
            yield { done: true };
        }
        catch (error) {
            if (error instanceof DoubaoError && error.upstreamCode === 710020202 && prompt.length > 200000)
                throw new DoubaoError('豆包工作模式单次输入上限约 262144 字符，本轮压平后的提示词为 ' + prompt.length + ' 字符，因此被拒绝（710020202）。请新建会话，或在更短的会话里继续。', 'CONTEXT_WINDOW_EXCEEDED', 413, error.upstreamCode);
            // Some task runtimes emit 710010702 between upload acceptance and complete.
            // Let the in-flight handshake settle, but never reinterpret risk/content errors.
            if (error instanceof DoubaoError && error.code === 'TASK_RUNTIME_UNAVAILABLE' && responder) {
                let timer;
                try {
                    await Promise.race([responder, new Promise(resolve => { timer = setTimeout(resolve, 1500); })]);
                    if (handoff.calls.length) {
                        yield { toolCalls: handoff.calls, handoff: true };
                        return;
                    }
                }
                finally {
                    if (timer)
                        clearTimeout(timer);
                }
            }
            throw this.failure(error, life);
        }
        finally {
            streamDone = true;
            life.stop();
            try {
                await reader?.cancel();
            }
            catch { /* Preserve original failure. */ }
            reader?.releaseLock();
            await responder?.catch(() => { });
            if (runtimeRoot)
                await rm(runtimeRoot, { recursive: true, force: true }).catch(() => { });
        }
    }
}
//# sourceMappingURL=client.js.map