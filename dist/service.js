import { randomUUID } from 'node:crypto';
import { DockStore } from './store.js';
import { createAccountPool } from './account-pool.js';
import { BrowserLoginManager, AuthError } from './auth.js';
import { CheckinRequestError, DoubaoClient } from './doubao/client.js';
import { checkinWithBrowser } from './doubao/browser-checkin.js';
import { ACCOUNT_BACKUP_FORMAT, ACCOUNT_IMPORT_MAX_BYTES, InputError, object, text, validateAccountBackup, validateModels } from './validation.js';
export const VERSION = '1.0.1-beta.1';
export const ROUTE_PREFIX = '/plugins/dsh-dpoubaogongzuo';
export const CHECKIN_TIMEZONE = 'Asia/Shanghai';
export const ACCOUNT_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
export function checkinDate(now = Date.now()) { return new Date(now + 8 * 60 * 60 * 1000).toISOString().slice(0, 10); }
const CHECKIN_MANUAL_REVIEW_CODES = new Set(['SESSION_EXPIRED', 'RISK_CONTROL', 'IDENTITY_INCOMPLETE', 'IDENTITY_UNCONFIRMED', 'ACCOUNT_CHANGED', 'CHECKIN_UNCONFIRMED', 'CHECKIN_REWARD_FAILED', 'CHECKIN_PAGE_CHANGED', 'CHECKIN_BUTTON_UNCONFIRMED', 'BROWSER_PROTOCOL', 'BROWSER_CLOSED', 'BROWSER_CLEANUP_FAILED']);
function autoCheckinDue(previous, now = Date.now()) {
    if (!previous || previous.date !== checkinDate(now))
        return true;
    return previous.status === 'error' && !CHECKIN_MANUAL_REVIEW_CODES.has(previous.code ?? '') && (previous.attempts ?? 1) < 3 && now - Date.parse(previous.checkedAt) >= 60 * 60 * 1000;
}
export class HttpError extends Error {
    status;
    code;
    constructor(status, message, code = 'REQUEST_FAILED') {
        super(message);
        this.status = status;
        this.code = code;
    }
}
export function publicError(error) {
    if (error instanceof InputError || error instanceof HttpError || error instanceof AuthError)
        return { status: error.status, error: error.message, code: error.code };
    const e = error;
    if (e?.status === 401 || (e?.status === 403 && e?.code === 'AUTH') || ['SESSION_EXPIRED', 'NOT_LOGGED_IN', 'UNAUTHORIZED', 'AUTH_EXPIRED'].includes(String(e?.code)))
        return { status: 401, error: '豆包未接受当前登录会话，请重新登录并完成页面验证。', code: 'SESSION_EXPIRED' };
    if (['RISK_CONTROL', 'RISK_CHALLENGE', '710022004'].includes(String(e?.code)))
        return { status: 429, error: '豆包要求验证或暂时限制了请求。请重新登录，并在豆包页面手动完成验证后再试。', code: 'RISK_CONTROL' };
    if (e?.status === 429 || ['RATE_LIMITED', 'ACCOUNT_RATE_LIMITED', 'QUOTA_EXHAUSTED', 'QUOTA_EXCEEDED'].includes(String(e?.code)))
        return { status: 429, error: '豆包工作额度不足或请求受限，请在豆包官方页面查看额度，或稍后重试。', code: 'RATE_LIMITED' };
    if (e?.code === 'IDENTITY_INCOMPLETE')
        return { status: 400, error: '会话缺少同次登录的工作请求参数。请重新登录，在打开的豆包窗口切到「工作」并手动发送一条消息。', code: 'IDENTITY_INCOMPLETE' };
    if (e?.code === 'CHECKIN_REWARD_FAILED')
        return { status: 502, error: '豆包已记录今日签到，但奖励发放失败，请在豆包官方页面查看。', code: 'CHECKIN_REWARD_FAILED' };
    if (e?.code === 'CHECKIN_UNCONFIRMED')
        return { status: 502, error: '豆包尚未确认签到及奖励结果，请在豆包官方页面检查后重试。', code: 'CHECKIN_UNCONFIRMED' };
    if (e?.name === 'AbortError' || e?.name === 'TimeoutError' || e?.code === 'TIMEOUT')
        return { status: 504, error: '请求已取消或超时，请检查网络后重试。', code: 'TIMEOUT' };
    if (error instanceof CheckinRequestError) {
        const phase = { activity: '读取签到活动', claim: '提交签到', verification: '确认签到结果' }[error.phase];
        const details = [], httpStatus = error.httpStatus;
        if (typeof httpStatus === 'number' && Number.isInteger(httpStatus) && httpStatus >= 100 && httpStatus <= 599)
            details.push(`HTTP ${httpStatus}`);
        if ([710010202, 710010702].includes(error.upstreamCode ?? -1))
            details.push(`上游错误码 ${error.upstreamCode}`);
        if (error.code === 'INVALID_RESPONSE')
            details.push('响应格式不兼容');
        if (error.code === 'TRANSPORT')
            details.push('网络连接失败');
        const advice = error.code === 'TRANSPORT' ? '请检查网络或代理后重试。' : httpStatus === 404 ? '签到接口不存在或尚未开放，可能需要更新插件。' : httpStatus !== undefined && httpStatus >= 500 ? '豆包签到服务暂时不可用，请稍后重试。' : '请在豆包官方页面确认签到入口，并重新登录以采集完整工作请求身份。';
        return { status: 502, error: `${phase}失败${details.length ? `（${details.join('，')}）` : ''}。${advice}`, code: 'CHECKIN_UPSTREAM_ERROR' };
    }
    return { status: 502, error: '豆包工作服务请求失败。请检查登录状态、网络和账号权限；私有接口发生变化时可能需要更新插件。', code: 'UPSTREAM_ERROR' };
}
export class DockService {
    options;
    store;
    login;
    disposed = false;
    accountPool = createAccountPool({ snapshot: () => this.store.snapshot(), onSwitch: (change) => {
            const from = change.fromId ? this.store.account(change.fromId) : undefined, to = this.store.account(change.toId);
            this.record('account.autoswitch', 'success', { category: 'account', source: 'auto', title: '本次请求自动选择备用账号', ...this.accountActivity(to), fromId: change.fromId ?? undefined, toId: change.toId, fromLabel: from?.label, toLabel: to?.label, switchReason: { selection: '手动选择的账号未入池', insufficient: '账号额度不足', rate_limited: '账号级限流' }[change.reason] });
            this.notify();
        } });
    pendingLabel;
    sessionSource = 'browser';
    accountImportPending = false;
    accountCheckPending = new Map();
    accountAuthFailures = new Map();
    checkinPending = new Map();
    recordedCheckinClaims = new WeakSet();
    checkinEnabled;
    checkinClientForTests;
    checkinTimer;
    checkinBrowserRun = Promise.resolve();
    checkinGeneration = 0;
    autoCheckinRun;
    constructor(options = {}) {
        this.options = options;
        this.store = options.store ?? new DockStore();
        this.checkinClientForTests = options.checkinForTests === true && typeof options.createClient === 'function';
        this.checkinEnabled = true;
        const authOptions = { directory: this.store.directory, onSession: (secret, identity) => {
                if (this.disposed)
                    throw new HttpError(409, '插件已停用，请重新启用后登录。', 'DISPOSED');
                if (this.accountImportPending)
                    throw new HttpError(409, '账号导入进行中，请稍后再登录。', 'IMPORT_BUSY');
                const saved = this.store.saveSession(secret, identity, this.pendingLabel, this.sessionSource), account = this.store.account(saved.id);
                this.accountPool.clear();
                this.record('account.login', 'success', { category: 'account', source: 'manual', ...this.accountActivity(account) });
                this.notify();
                void this.refreshModels().catch(error => { this.recordError('models.discover', error, { category: 'model', source: 'auto', ...this.accountActivity(account) }); });
                void this.runAutoCheckin().catch(error => { this.recordError('checkin.auto', error, { category: 'checkin', source: 'auto' }); });
            } };
        this.login = options.createLogin?.(authOptions) ?? new BrowserLoginManager(authOptions);
        this.startAutoCheckin();
    }
    startAutoCheckin() {
        if (this.disposed || !this.store.snapshot().autoCheckin)
            return;
        if (!this.checkinTimer) {
            this.checkinTimer = setInterval(() => { void this.runAutoCheckin().catch(error => { this.recordError('checkin.auto', error, { category: 'checkin', source: 'auto' }); }); }, 60_000);
            this.checkinTimer.unref?.();
        }
        void this.runAutoCheckin().catch(error => { this.recordError('checkin.auto', error, { category: 'checkin', source: 'auto' }); });
    }
    getAccount = () => this.store.account();
    getModels = () => this.store.snapshot().models;
    bindAccountPool = (signal) => this.accountPool.bind(signal);
    client(account) { return this.options.createClient?.(account) ?? new DoubaoClient({ session: account.session }); }
    requireAccount() { const account = this.getAccount(); if (!account)
        throw new HttpError(400, '请先登录豆包工作账号。', 'NO_ACCOUNT'); return account; }
    record(action, status, metadata = {}) { if (this.disposed)
        return; try {
        this.store.activity(action, status, { outcome: status, ...metadata });
    }
    catch { /* Never replace a completed operation with a logging failure. */ } }
    accountActivity(account) { return account ? { accountId: account.id, accountLabel: account.label } : {}; }
    recordError(action, error, metadata = {}) { const safe = publicError(error); this.record(action, 'error', { ...metadata, detail: safe.error, errorCode: safe.code }); }
    /** Record only the public error and the account actually used by the failed request. */
    recordRequestError(error, account) { this.recordError('models.request', error, { category: 'model', source: 'auto', ...this.accountActivity(account) }); }
    recordBatch(action, category, source, items) {
        if (!items.length || this.disposed)
            return;
        const failed = items.filter(item => item.outcome === 'error').length, claimed = items.filter(item => item.outcome === 'success'), already = items.filter(item => item.outcome === 'already').length, unavailable = items.filter(item => item.outcome === 'unavailable').length;
        const outcome = failed ? (failed === items.length ? 'error' : 'partial') : claimed.length ? 'success' : 'info';
        const summary = category === 'checkin' ? ['新增领取 ' + claimed.length, already ? '当日已签 ' + already : '', unavailable ? '无活动 ' + unavailable : '', failed ? '失败 ' + failed : ''].filter(Boolean).join(' · ') : '成功 ' + claimed.length + ' · 失败 ' + failed;
        const single = items.length === 1 ? items[0] : undefined;
        this.record(action, failed ? 'error' : 'success', { category, source, outcome, title: category === 'checkin' ? (source === 'auto' ? '自动签到' : '一键签到') : category === 'quota' ? '刷新工作额度' : undefined, detail: '共 ' + items.length + ' 个账号 · ' + summary, items, ...(single ? { accountId: single.accountId, accountLabel: single.accountLabel, errorCode: single.errorCode } : {}), ...(category === 'checkin' && claimed.length && claimed.every(item => Number.isFinite(item.reward)) ? { reward: claimed.reduce((sum, item) => sum + (item.reward ?? 0), 0) } : {}) });
    }
    recordCheckinResults(accounts, results, source) {
        const byId = new Map(accounts.map(account => [account.id, account]));
        const items = results.flatMap(result => {
            const account = byId.get(result.accountId);
            if (!account || !this.sameSession(account))
                return [];
            if (!result.ok)
                return [{ accountId: account.id, accountLabel: account.label, outcome: 'error', detail: result.error, errorCode: result.code }];
            const checkin = result.checkin;
            // Concurrent callers share one result object, and only one activity owns its reward.
            const outcome = checkin.status === 'success' && this.recordedCheckinClaims.has(checkin) ? 'already' : checkin.status;
            if (outcome === 'success')
                this.recordedCheckinClaims.add(checkin);
            const detail = outcome === 'already' ? '当日已签到，未重复领取。' : outcome === 'unavailable' ? '当前账号暂无可领取的签到活动。' : checkin.message === '今日签到已完成，积分刷新失败，请稍后刷新额度。' ? checkin.message : checkin.reward !== undefined ? '签到已确认，新增 ' + checkin.reward + ' 积分。' : '签到已确认，奖励数量未返回。';
            return [{ accountId: account.id, accountLabel: account.label, outcome, detail, ...(outcome === 'success' && checkin.reward !== undefined ? { reward: checkin.reward } : {}) }];
        });
        this.recordBatch('checkin.' + source, 'checkin', source, items);
    }
    assertLoginIdle() { if (this.disposed)
        throw new HttpError(409, '插件已停用，请重新启用后登录。', 'DISPOSED'); if (this.accountImportPending)
        throw new HttpError(409, '账号导入进行中，请稍后再试。', 'IMPORT_BUSY'); if (['starting', 'waiting'].includes(this.login.status().state))
        throw new HttpError(409, '请先完成或取消当前登录。', 'LOGIN_BUSY'); }
    notify() { if (this.disposed)
        return; try {
        this.options.onModelsUpdated?.();
    }
    catch { /* The persisted catalog remains authoritative. */ } }
    state() { const s = this.store.snapshot(); return { ok: true, version: VERSION, provider: 'doubao', accounts: this.store.publicAccounts(), activeAccountId: s.activeAccountId, autoSwitch: s.autoSwitch, accountPoolIds: s.accountPoolIds, lastAccountSwitch: this.accountPool.lastSwitch, models: s.models, activities: s.activities, quotas: s.quota, checkinEnabled: this.checkinEnabled, autoCheckin: s.autoCheckin, checkinTimezone: CHECKIN_TIMEZONE, configDir: this.store.directory, login: this.login.status(), ...(this.options.preview ? { preview: true } : {}) }; }
    diagnostics() { const s = this.store.snapshot(); return { ok: true, report: { plugin: 'dsh-dpoubaogongzuo', version: VERSION, provider: 'doubao', connection: 'doubao-work-session', runtime: process.version, platform: process.platform, accountCount: s.accounts.length, autoSwitch: s.autoSwitch, accountPoolCount: s.accountPoolIds.length, credentialSource: this.getAccount() ? 'local-session' : 'none', modelCount: s.models.length, enabledModelCount: s.models.filter(m => m.enabled).length, catalogSource: [...new Set(s.models.map(m => m.source))], loginState: this.login.status().state, storage: 'local-owner-only-file-not-encrypted', toolExecution: 'harness-declared-tools-only', preview: Boolean(this.options.preview) } }; }
    exportAccounts(id) {
        if (this.disposed)
            throw new HttpError(409, '插件已停用。', 'DISPOSED');
        const snapshot = this.store.snapshot(), accountId = id === undefined ? undefined : text(id, '账号 ID');
        const accounts = accountId === undefined ? snapshot.accounts : snapshot.accounts.filter(account => account.id === accountId);
        if (!accounts.length)
            throw new InputError(accountId === undefined ? '没有可导出的账号' : '账号不存在');
        const backup = { format: ACCOUNT_BACKUP_FORMAT, version: 1, exportedAt: new Date().toISOString(), accounts: accounts.map(account => ({ label: account.label, session: account.session })) };
        if (Buffer.byteLength(JSON.stringify(backup, null, 2) + '\n', 'utf8') > ACCOUNT_IMPORT_MAX_BYTES || Buffer.byteLength(JSON.stringify({ backup }), 'utf8') > ACCOUNT_IMPORT_MAX_BYTES)
            throw new HttpError(413, '账号备份超过 2 MiB 上限，请逐个导出账号。', 'BACKUP_TOO_LARGE');
        return { ok: true, backup };
    }
    async importAccounts(value) {
        if (this.disposed)
            throw new HttpError(409, '插件已停用。', 'DISPOSED');
        this.assertLoginIdle();
        const backup = validateAccountBackup(value);
        this.accountImportPending = true;
        try {
            const results = new Array(backup.accounts.length), verified = new Array(backup.accounts.length);
            let cursor = 0;
            const workers = Array.from({ length: Math.min(4, backup.accounts.length) }, async () => {
                while (!this.disposed) {
                    const index = cursor++;
                    if (index >= backup.accounts.length)
                        return;
                    const entry = backup.accounts[index];
                    try {
                        const account = { id: randomUUID(), label: entry.label, session: entry.session, source: 'manual', createdAt: new Date().toISOString() };
                        const identity = await this.client(account).getIdentity();
                        if (this.disposed)
                            return;
                        const userId = typeof identity?.userId === 'string' ? identity.userId.trim() : '';
                        if (!userId || userId.length > 200 || /[\u0000-\u001f]/.test(userId))
                            throw new HttpError(400, '无法验证该会话的稳定用户身份，请重新登录后再导出。', 'IDENTITY_UNCONFIRMED');
                        const safeIdentity = { userId };
                        if (typeof identity.nickname === 'string' && identity.nickname.trim() && identity.nickname.trim().length <= 100 && !/[\u0000-\u001f]/.test(identity.nickname))
                            safeIdentity.nickname = identity.nickname.trim();
                        if (typeof identity.avatarUrl === 'string' && identity.avatarUrl.startsWith('https://') && identity.avatarUrl.length <= 2048 && !/[\u0000-\u001f]/.test(identity.avatarUrl))
                            safeIdentity.avatarUrl = identity.avatarUrl;
                        verified[index] = { ...entry, identity: safeIdentity };
                        results[index] = { index, label: entry.label, ok: true };
                    }
                    catch (error) {
                        const safe = publicError(error);
                        results[index] = { index, label: entry.label, ok: false, error: safe.error, code: safe.code };
                    }
                }
            });
            await Promise.all(workers);
            if (this.disposed)
                throw new HttpError(409, '插件已停用，未导入账号。', 'DISPOSED');
            if (['starting', 'waiting'].includes(this.login.status().state))
                throw new HttpError(409, '登录状态已变化，未导入账号，请完成或取消登录后重试。', 'LOGIN_BUSY');
            const committed = this.store.importAccounts(verified.filter((entry) => Boolean(entry)));
            for (const id of committed.changedSessionIds)
                this.checkinPending.get(id)?.controller.abort();
            if (committed.added || committed.updated) {
                this.accountPool.clear();
                this.notify();
            }
            return { ...this.state(), added: committed.added, updated: committed.updated, failed: results.filter(result => !result.ok).length, results };
        }
        finally {
            this.accountImportPending = false;
        }
    }
    async dispose() { this.disposed = true; clearInterval(this.checkinTimer); for (const pending of this.checkinPending.values())
        pending.controller.abort(); await this.login.cancel(); }
    async refreshModels() {
        const account = this.requireAccount(), rows = await this.client(account).listModels();
        const current = this.getAccount();
        if (this.disposed || current?.id !== account.id || current.session.cookie !== account.session.cookie || current.session.capturedAt !== account.session.capturedAt)
            throw new HttpError(409, '账号已切换或会话已更新，请重新刷新当前账号的模型。', 'ACCOUNT_CHANGED');
        const previous = this.getModels(), hadModels = previous.length > 0;
        const models = rows.map(row => { const old = previous.find(m => m.modelItemKey === row.modelItemKey); return { ...row, enabled: old?.enabled ?? (!hadModels && row.mode === 'work'), contextWindow: old?.contextWindow ?? row.contextWindow, maxTokens: old?.maxTokens ?? row.maxTokens, images: old?.images ?? row.images ?? false, tools: old?.tools ?? row.tools, thinking: old?.thinking ?? row.thinking, ...(old?.defaultReasoningEffort && row.reasoningLevels?.some(level => level.id === old.defaultReasoningEffort) ? { defaultReasoningEffort: old.defaultReasoningEffort } : {}) }; });
        const validated = validateModels(models);
        if (!validated.length)
            throw new HttpError(502, '豆包未返回可用的工作模型目录，请稍后刷新，或在豆包官方页面确认账号是否可使用工作模式。', 'EMPTY_CATALOG');
        this.store.mutate(d => { d.models = validated; });
        this.record('models.discover', 'success', { category: 'model', source: 'manual', ...this.accountActivity(account), detail: '已同步 ' + validated.length + ' 个工作模型。' });
        this.notify();
        return { ok: true, count: validated.length, added: validated.filter(m => !previous.some(p => p.id === m.id)).length };
    }
    sameSession(account) { const current = this.store.account(account.id); return Boolean(current && JSON.stringify(current.session) === JSON.stringify(account.session)); }
    reportAccountError(account, error) {
        if (this.disposed || !this.sameSession(account))
            return;
        const safe = publicError(error);
        if (safe.code !== 'SESSION_EXPIRED')
            return;
        this.store.mutate(d => { d.health[account.id] = { state: 'credentials', checkedAt: new Date().toISOString(), message: safe.error }; });
        this.accountAuthFailures.set(account.id, (this.accountAuthFailures.get(account.id) ?? 0) + 1);
    }
    async quota(account) { const quota = await this.client(account).getQuota(); if (this.disposed)
        throw new HttpError(409, '插件已停用。', 'DISPOSED'); if (this.sameSession(account))
        this.store.mutate(d => { if (d.accounts.some(a => a.id === account.id))
            d.quota[account.id] = quota; }); return quota; }
    async currentQuota(force = false) { const account = this.requireAccount(), cached = this.store.snapshot().quota[account.id]; const fresh = cached && Date.now() - Date.parse(cached.updatedAt) < 30000; const quota = !force && fresh ? cached : await this.quota(account); if (this.getAccount()?.id !== account.id || !this.sameSession(account))
        throw new HttpError(409, '账号已切换或会话已更新，请刷新当前账号额度。', 'ACCOUNT_CHANGED'); return { ok: true, accountId: account.id, quota }; }
    async refreshAllQuotas() {
        const accounts = this.store.snapshot().accounts;
        if (!accounts.length)
            throw new InputError('请先登录豆包账号');
        const results = new Array(accounts.length);
        let cursor = 0;
        const workers = Array.from({ length: Math.min(4, accounts.length) }, async () => {
            while (true) {
                const index = cursor++;
                if (index >= accounts.length)
                    return;
                const account = accounts[index];
                try {
                    const quota = await this.quota(account);
                    if (!this.sameSession(account))
                        throw new HttpError(409, '账号已移除或会话已更新，请重试。', 'ACCOUNT_CHANGED');
                    results[index] = { accountId: account.id, ok: true, quota };
                }
                catch (error) {
                    const safe = publicError(error);
                    results[index] = { accountId: account.id, ok: false, error: safe.error, code: safe.code };
                }
            }
        });
        await Promise.all(workers);
        const succeeded = results.filter(result => result.ok).length, failed = results.length - succeeded;
        const errors = Object.fromEntries(results.flatMap(result => result.ok ? [] : [[result.accountId, result.error]]));
        const byId = new Map(accounts.map(account => [account.id, account]));
        this.recordBatch('quota.refresh', 'quota', 'manual', results.flatMap(result => {
            const account = byId.get(result.accountId);
            if (!account || !this.sameSession(account))
                return [];
            return [{ accountId: account.id, accountLabel: account.label, outcome: result.ok ? 'success' : 'error', detail: result.ok ? '工作额度已刷新。' : result.error, ...(!result.ok ? { errorCode: result.code } : {}) }];
        }));
        return { ...this.state(), succeeded, failed, results, errors };
    }
    assertCheckinSession(account) {
        if (this.disposed)
            throw new HttpError(409, '插件已停用。', 'DISPOSED');
        if (!this.sameSession(account))
            throw new HttpError(409, '账号已移除或会话已更新，请重试。', 'ACCOUNT_CHANGED');
    }
    assertCheckinEnabled() { if (!this.checkinEnabled)
        throw new HttpError(403, '签到功能尚未完成真实账号验证，暂时停用。', 'CHECKIN_DISABLED'); }
    async checkinAccount(account, source) {
        this.assertCheckinEnabled();
        this.assertCheckinSession(account);
        const pending = this.checkinPending.get(account.id), session = JSON.stringify(account.session);
        if (pending) {
            if (pending.session !== session || pending.controller.signal.aborted) {
                // Wait for old browser cleanup before starting a renewed or explicit retry.
                pending.controller.abort();
                try {
                    await pending.operation;
                }
                catch { /* Its caller owns the previous session's failure. */ }
                this.assertCheckinSession(account);
                if (this.checkinPending.get(account.id) === pending)
                    this.checkinPending.delete(account.id);
                return this.checkinAccount(account, source);
            }
            if (source === 'manual')
                pending.source = 'manual';
            const result = await pending.operation;
            this.assertCheckinSession(account);
            return result;
        }
        const previous = this.store.snapshot().checkins[account.id], date = checkinDate();
        if (previous?.date === date && (previous.status === 'success' || previous.status === 'already'))
            return { ...previous, status: 'already', message: '今日已签到（本机记录）。' };
        const controller = new AbortController(), operation = this.performCheckin(account, date, previous, controller.signal);
        const entry = { session, operation, controller, source };
        this.checkinPending.set(account.id, entry);
        try {
            return await operation;
        }
        finally {
            if (this.checkinPending.get(account.id) === entry)
                this.checkinPending.delete(account.id);
        }
    }
    async performBrowserCheckin(account, signal, onClaimSubmitted) {
        const previous = this.checkinBrowserRun;
        let release;
        this.checkinBrowserRun = new Promise(resolve => { release = resolve; });
        try {
            await previous;
            signal.throwIfAborted();
            this.assertCheckinSession(account);
            const pending = this.checkinPending.get(account.id);
            if (pending?.source === 'auto' && (!this.store.snapshot().autoCheckin || this.accountImportPending || ['starting', 'waiting'].includes(this.login.status().state))) {
                pending.controller.abort();
                signal.throwIfAborted();
            }
            return await (this.options.checkinBrowser ?? checkinWithBrowser)({ session: account.session, expectedUserId: account.identity?.userId, directory: this.store.directory, signal, onClaimSubmitted });
        }
        finally {
            release();
        }
    }
    async performCheckin(account, date, previous, signal) {
        const attempts = previous?.date === date ? (previous.attempts ?? 1) + 1 : 1;
        try {
            const simulated = this.checkinClientForTests || (this.options.preview === true && typeof this.options.createClient === 'function');
            const result = simulated ? await this.client(account).checkin(signal) : await this.performBrowserCheckin(account, signal, () => {
                signal.throwIfAborted();
                this.assertCheckinSession(account);
                // Persist before forwarding the claim so shutdown cannot erase an uncertain result.
                this.store.mutate(d => { d.checkins[account.id] = { date, checkedAt: new Date().toISOString(), status: 'error', code: 'CHECKIN_UNCONFIRMED', message: '签到请求即将提交，尚未确认领取及奖励结果。请先在豆包官方页面核对，勿重复提交。', attempts }; });
            });
            // A returned result is confirmed, even if cancellation arrived during cleanup.
            this.assertCheckinSession(account);
            const checkin = { date, checkedAt: new Date().toISOString(), status: result.status, attempts,
                message: result.message ?? (result.status === 'unavailable' ? '当前账号暂无可领取的签到活动。' : result.status === 'already' ? '今日已签到。' : '签到成功。'),
                ...(result.reward !== undefined ? { reward: result.reward } : {}) };
            // Claim confirmation and the optional balance refresh have independent outcomes.
            this.store.mutate(d => { d.checkins[account.id] = checkin; });
            if (result.status !== 'unavailable') {
                try {
                    await this.quota(account);
                }
                catch {
                    this.assertCheckinSession(account);
                    checkin.message = '今日签到已完成，积分刷新失败，请稍后刷新额度。';
                    this.store.mutate(d => { d.checkins[account.id] = checkin; });
                }
            }
            this.assertCheckinSession(account);
            return checkin;
        }
        catch (error) {
            this.assertCheckinSession(account);
            const safe = publicError(error);
            // A submitted claim must retain its review barrier when cancellation hides confirmation.
            if (signal.aborted && safe.code !== 'CHECKIN_UNCONFIRMED')
                throw error;
            this.store.mutate(d => { d.checkins[account.id] = { date, checkedAt: new Date().toISOString(), status: 'error', message: safe.error, code: safe.code, attempts }; });
            throw error;
        }
    }
    async checkinBatch(accounts, source) {
        const results = new Array(accounts.length);
        let cursor = 0;
        const generation = this.checkinGeneration;
        // Real claims share a service-wide browser queue, including manual requests
        // arriving during an automatic batch. Offline simulations keep bounded workers.
        const simulated = this.checkinClientForTests || (this.options.preview === true && typeof this.options.createClient === 'function');
        const concurrency = simulated ? 4 : 1;
        const workers = Array.from({ length: Math.min(concurrency, accounts.length) }, async () => {
            while (true) {
                const index = cursor++;
                if (index >= accounts.length)
                    return;
                const account = accounts[index];
                if (source === 'auto') {
                    if (this.disposed || generation !== this.checkinGeneration || !this.store.snapshot().autoCheckin || this.accountImportPending || ['starting', 'waiting'].includes(this.login.status().state))
                        return;
                    if (!autoCheckinDue(this.store.snapshot().checkins[account.id]))
                        continue;
                }
                try {
                    results[index] = { accountId: account.id, ok: true, checkin: await this.checkinAccount(account, source) };
                }
                catch (error) {
                    const safe = publicError(error);
                    results[index] = { accountId: account.id, ok: false, error: safe.error, code: safe.code };
                }
            }
        });
        await Promise.all(workers);
        const completed = results.filter(Boolean);
        const recorded = source === 'manual' || (generation === this.checkinGeneration && this.store.snapshot().autoCheckin) ? completed : completed.filter(result => result.ok || result.code === 'CHECKIN_UNCONFIRMED');
        this.recordCheckinResults(accounts, recorded, source);
        return completed;
    }
    /** Run at startup, after login/enabling, and once per minute while the plugin lives. */
    async runAutoCheckin() {
        if (this.disposed || !this.store.snapshot().autoCheckin || this.accountImportPending || ['starting', 'waiting'].includes(this.login.status().state))
            return;
        if (this.autoCheckinRun)
            return this.autoCheckinRun;
        const run = async () => {
            const snapshot = this.store.snapshot(), now = Date.now();
            const accounts = snapshot.accounts.filter(account => autoCheckinDue(snapshot.checkins[account.id], now));
            await this.checkinBatch(accounts, 'auto');
        };
        const pending = run();
        this.autoCheckinRun = pending;
        try {
            await pending;
        }
        finally {
            if (this.autoCheckinRun === pending)
                this.autoCheckinRun = undefined;
        }
    }
    async checkinAll() {
        const accounts = this.store.snapshot().accounts;
        if (!accounts.length)
            throw new InputError('请先登录豆包账号');
        const results = await this.checkinBatch(accounts, 'manual');
        const failed = results.filter(result => !result.ok).length, skipped = results.filter(result => result.ok && result.checkin.status === 'unavailable').length;
        const errors = Object.fromEntries(results.flatMap(result => result.ok ? [] : [[result.accountId, result.error]]));
        return { ...this.state(), succeeded: results.length - failed - skipped, failed, skipped, results, errors };
    }
    async checkAccount(account, automatic = false) {
        if (this.disposed)
            throw new HttpError(409, '插件已停用。', 'DISPOSED');
        if (!this.sameSession(account))
            throw new HttpError(409, '账号已移除或会话已更新，请重试。', 'ACCOUNT_CHANGED');
        const session = JSON.stringify(account.session), pending = this.accountCheckPending.get(account.id);
        if (pending?.session === session)
            return pending.operation;
        const health = this.store.snapshot().health[account.id], age = Date.now() - Date.parse(health?.checkedAt ?? '');
        if (automatic && health && health.state !== 'unknown' && age >= 0 && age < ACCOUNT_CHECK_INTERVAL_MS)
            return health;
        const operation = this.performAccountCheck(account, automatic), entry = { session, operation };
        this.accountCheckPending.set(account.id, entry);
        try {
            return await operation;
        }
        finally {
            if (this.accountCheckPending.get(account.id) === entry)
                this.accountCheckPending.delete(account.id);
        }
    }
    async performAccountCheck(account, automatic = false) {
        const started = Date.now(), authFailures = this.accountAuthFailures.get(account.id);
        let health, errorCode;
        const assertCurrent = () => { if (this.disposed)
            throw new HttpError(409, '插件已停用。', 'DISPOSED'); if (!this.sameSession(account))
            throw new HttpError(409, '账号已移除或会话已更新，请重试。', 'ACCOUNT_CHANGED'); };
        assertCurrent();
        try {
            const identity = await this.client(account).getIdentity();
            assertCurrent();
            health = { state: 'available', checkedAt: new Date().toISOString(), latencyMs: Date.now() - started, message: '登录验证成功（只读检查）' };
            this.store.mutate(d => { const row = d.accounts.find(a => a.id === account.id); if (row)
                row.identity = identity; });
            try {
                await this.quota(account);
            }
            catch { /* Quota is independently optional. */ }
        }
        catch (error) {
            const safe = publicError(error);
            errorCode = safe.code;
            health = { state: safe.code === 'SESSION_EXPIRED' ? 'credentials' : safe.status === 429 ? 'rate_limited' : safe.code === 'TIMEOUT' ? 'network' : 'error', checkedAt: new Date().toISOString(), message: safe.error };
        }
        assertCurrent();
        // A real request's newer authentication failure takes precedence over this probe.
        if (this.accountAuthFailures.get(account.id) !== authFailures) {
            const current = this.store.snapshot().health[account.id];
            if (current?.state === 'credentials') {
                health = current;
                errorCode = 'SESSION_EXPIRED';
            }
        }
        this.store.mutate(d => { if (d.accounts.some(a => a.id === account.id))
            d.health[account.id] = health; });
        this.record('connection.check', health.state === 'available' ? 'success' : 'error', { category: 'connection', source: automatic ? 'auto' : 'manual', ...this.accountActivity(account), detail: health.message, errorCode: health.state === 'available' ? undefined : errorCode, durationMs: health.latencyMs });
        return health;
    }
    async dispatch(method, path, body = {}) {
        if (method === 'GET' && path === '/state')
            return this.state();
        if (method === 'GET' && path === '/diagnostics')
            return this.diagnostics();
        if (method === 'GET' && path === '/login/status')
            return { ok: true, ...this.login.status(), login: this.login.status() };
        if (method === 'GET' && path === '/quota')
            return this.currentQuota();
        if (method !== 'POST')
            throw new HttpError(405, '请求方法不受支持。', 'METHOD_NOT_ALLOWED');
        if (path === '/checkin')
            this.assertCheckinEnabled();
        if (path === '/checkin/all')
            this.assertCheckinEnabled();
        const value = object(body);
        switch (path) {
            case '/login/start': {
                this.assertLoginIdle();
                this.pendingLabel = value.label ? text(value.label, '账号名称', 80) : undefined;
                this.sessionSource = 'browser';
                const login = this.login.start();
                return { ok: true, ...login, login };
            }
            case '/login/cancel': {
                const login = await this.login.cancel();
                return { ok: true, ...login, login };
            }
            case '/accounts/import': {
                this.assertLoginIdle();
                this.pendingLabel = value.label ? text(value.label, '账号名称', 80) : undefined;
                this.sessionSource = 'manual';
                const query = value.query === undefined ? undefined : object(value.query);
                const login = await this.login.importCookie(text(value.cookie, 'Cookie', 32768), { userAgent: text(value.userAgent, 'User-Agent', 1024), ...(value.secChUa ? { secChUa: text(value.secChUa, 'sec-ch-ua', 1024) } : {}), ...(query ? { query } : {}) });
                return { ok: true, ...login, login };
            }
            case '/accounts/export': return this.exportAccounts(value.id);
            case '/accounts/import-file': return this.importAccounts(value.backup);
            case '/accounts/save': {
                const id = text(value.id, '账号 ID');
                this.store.rename(id, value.label);
                this.record('account.rename', 'success', { category: 'account', source: 'manual', ...this.accountActivity(this.store.account(id)) });
                return { ok: true };
            }
            case '/accounts/auto-switch': {
                if (this.disposed)
                    throw new HttpError(409, '插件已停用。', 'DISPOSED');
                if (value.enabled === undefined && value.accountIds === undefined)
                    throw new InputError('请提供自动切换开关或入池账号');
                if (value.enabled !== undefined && typeof value.enabled !== 'boolean')
                    throw new InputError('账号自动切换开关必须为布尔值');
                const snapshot = this.store.snapshot(), enabled = value.enabled === undefined ? snapshot.autoSwitch : value.enabled;
                if (value.accountIds !== undefined && (!Array.isArray(value.accountIds) || value.accountIds.length > 50 || value.accountIds.some(id => typeof id !== 'string' || !snapshot.accounts.some(a => a.id === id))))
                    throw new InputError('账号池包含无效或不存在的账号，请刷新后重试');
                const ids = value.accountIds === undefined ? [...snapshot.accountPoolIds] : [...new Set(value.accountIds)];
                if (enabled && !ids.length) {
                    if (value.enabled !== true || snapshot.autoSwitch)
                        throw new InputError('自动切换开启时至少保留一个入池账号');
                    const initial = snapshot.accounts.find(a => a.id === snapshot.activeAccountId) ?? snapshot.accounts[0];
                    if (!initial)
                        throw new InputError('请先添加账号，再开启自动切换');
                    ids.push(initial.id);
                }
                this.store.mutate(d => { d.autoSwitch = enabled; d.accountPoolIds = ids; });
                this.accountPool.clear();
                this.record('account.switchsettings', 'success', { category: 'account', source: 'manual', detail: enabled ? '已开启自动选择，参与账号 ' + ids.length + ' 个。' : '已关闭账号自动选择。' });
                return this.state();
            }
            case '/accounts/activate': {
                const id = text(value.id, '账号 ID'), account = this.store.account(id);
                if (!account)
                    throw new InputError('账号不存在');
                this.store.mutate(d => { d.activeAccountId = id; });
                this.accountPool.clear(id);
                this.record('account.activate', 'success', { category: 'account', source: 'manual', ...this.accountActivity(account) });
                this.notify();
                return { ok: true };
            }
            case '/accounts/remove': {
                const id = text(value.id, '账号 ID'), account = this.store.account(id);
                if (!account)
                    throw new InputError('账号不存在');
                this.store.mutate(d => { d.accounts = d.accounts.filter(a => a.id !== id); delete d.health[id]; delete d.quota[id]; delete d.checkins[id]; d.accountPoolIds = d.accountPoolIds.filter(member => member !== id); if (!d.accountPoolIds.length)
                    d.autoSwitch = false; if (d.activeAccountId === id)
                    d.activeAccountId = d.accounts[0]?.id ?? null; });
                this.accountPool.clear(id);
                this.accountAuthFailures.delete(id);
                this.checkinPending.get(id)?.controller.abort();
                this.record('account.remove', 'success', { category: 'account', source: 'manual', ...this.accountActivity(account) });
                this.notify();
                return { ok: true };
            }
            case '/accounts/check': {
                if (value.automatic !== undefined && typeof value.automatic !== 'boolean')
                    throw new InputError('自动检查标记必须为布尔值');
                const automatic = value.automatic === true;
                if (value.id !== undefined) {
                    const id = text(value.id, '账号 ID'), a = this.store.account(id);
                    if (!a)
                        throw new InputError('账号不存在');
                    return { ok: true, id, health: await this.checkAccount(a, automatic) };
                }
                const accounts = this.store.snapshot().accounts;
                if (!accounts.length)
                    throw new InputError('请先登录豆包账号');
                const checks = [];
                for (const a of accounts)
                    checks.push({ id: a.id, health: await this.checkAccount(a, automatic) });
                return { ok: true, checks };
            }
            case '/quota/refresh': {
                const account = this.getAccount();
                try {
                    const result = await this.currentQuota(true);
                    this.record('quota.refresh', 'success', { category: 'quota', source: 'manual', ...this.accountActivity(account) });
                    return result;
                }
                catch (error) {
                    this.recordError('quota.refresh', error, { category: 'quota', source: 'manual', ...this.accountActivity(account) });
                    throw error;
                }
            }
            case '/quotas/refresh': return this.refreshAllQuotas();
            case '/checkin': {
                const account = value.id === undefined ? this.requireAccount() : this.store.account(text(value.id, '账号 ID'));
                if (!account)
                    throw new InputError('账号不存在');
                try {
                    const checkin = await this.checkinAccount(account, 'manual');
                    this.recordCheckinResults([account], [{ accountId: account.id, ok: true, checkin }], 'manual');
                    return { ...this.state(), checkin };
                }
                catch (error) {
                    const safe = publicError(error);
                    this.recordCheckinResults([account], [{ accountId: account.id, ok: false, error: safe.error, code: safe.code }], 'manual');
                    throw error;
                }
            }
            case '/checkin/all': return this.checkinAll();
            case '/checkin/settings': {
                if (typeof value.enabled !== 'boolean')
                    throw new InputError('自动签到开关必须为布尔值');
                if (this.disposed)
                    throw new HttpError(409, '插件已停用。', 'DISPOSED');
                if (value.enabled)
                    this.assertLoginIdle();
                this.store.mutate(d => { d.autoCheckin = value.enabled; });
                if (value.enabled)
                    this.startAutoCheckin();
                else {
                    clearInterval(this.checkinTimer);
                    this.checkinTimer = undefined;
                    this.checkinGeneration++;
                    for (const pending of this.checkinPending.values())
                        if (pending.source === 'auto')
                            pending.controller.abort();
                }
                this.record('checkin.settings', 'success', { category: 'checkin', source: 'manual', detail: value.enabled ? '已开启自动签到。' : '已关闭自动签到。' });
                return this.state();
            }
            case '/models/save': {
                const models = validateModels(value.models);
                this.store.mutate(d => { d.models = models; });
                this.record('models.save', 'success', { category: 'model', source: 'manual', detail: '已保存模型配置，启用 ' + models.filter(model => model.enabled).length + ' 个模型。' });
                this.notify();
                return { ok: true };
            }
            case '/models/discover': {
                const account = this.getAccount();
                try {
                    return await this.refreshModels();
                }
                catch (error) {
                    this.recordError('models.discover', error, { category: 'model', source: 'manual', ...this.accountActivity(account) });
                    throw error;
                }
            }
            case '/models/test': {
                const id = text(value.id, '模型 ID', 256), model = this.getModels().find(m => m.id === id);
                if (!model)
                    throw new InputError('请先保存该模型配置，再测试');
                const account = this.getAccount(), metadata = { category: 'model', source: 'manual', ...this.accountActivity(account), modelName: model.name };
                try {
                    const result = await this.client(account ?? this.requireAccount()).testModel(model);
                    this.record('models.test', 'success', { ...metadata, durationMs: result.latencyMs });
                    return { ok: true, ...result };
                }
                catch (error) {
                    this.recordError('models.test', error, { ...metadata, followup: 'model' });
                    throw error;
                }
            }
            case '/activities/clear': {
                this.store.mutate(d => { d.activities = []; });
                return { ok: true };
            }
            default: throw new HttpError(404, '接口不存在。', 'NOT_FOUND');
        }
    }
}
//# sourceMappingURL=service.js.map