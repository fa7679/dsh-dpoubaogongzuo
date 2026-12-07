/** Independent browser sign-in. This module never reads an existing browser/app profile. */
import { spawn, execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, win32 } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseUserId } from './identity.js';
import { InputError } from './validation.js';
export const DOUBAO_LOGIN_URL = 'https://www.doubao.com/chat/';
export const DOUBAO_ACCOUNT_URL = 'https://www.doubao.com/passport/account/info/v2/?aid=497858&device_platform=web';
export class AuthError extends Error {
    code;
    status;
    constructor(message, code, status = 400) {
        super(message);
        this.code = code;
        this.status = status;
        this.name = 'AuthError';
    }
}
const ACTIVE = new Set(['starting', 'waiting']);
const RETRYABLE_VERIFICATION = new Set(['SESSION_EXPIRED', 'NETWORK', 'TIMEOUT', 'RATE_LIMITED', 'UPSTREAM_ERROR', 'INVALID_RESPONSE']);
const VOLATILE_QUERY = new Set(['mstoken', 'ms_token', 'a_bogus', 'x-bogus', '_signature', 'web_tab_id', 'local_conversation_id', 'conversation_id', 'request_id']);
/** Only stable identity fields survive; signatures, tokens and arbitrary query values do not. */
export function sanitizeIdentityQuery(value) {
    const entries = value instanceof URLSearchParams ? [...value.entries()] : Object.entries(value);
    const query = Object.fromEntries(entries.filter(([key, v]) => /^[a-zA-Z0-9_-]{1,80}$/.test(key) && !VOLATILE_QUERY.has(key.toLowerCase()) && !/(?:token|secret|password|cookie|authorization|api[_-]?key|sessionid)/i.test(key) && typeof v === 'string' && v.trim().length > 0 && v.length <= 1024 && !/[\u0000-\u001f\u007f]/.test(v)).map(([key, v]) => [key, v.trim()]));
    const required = Object.entries(query).filter(([key]) => key === 'aid' || key === 'device_id');
    const optional = Object.entries(query).filter(([key]) => key !== 'aid' && key !== 'device_id');
    return Object.fromEntries([...required, ...optional].slice(0, 80));
}
/** Accept a Cookie header, never cURL text or another site's stored cookie database. */
export function parseCookieHeader(raw) {
    if (typeof raw !== 'string' || raw.length > 32_768 || /[\r\n\u0000-\u001f\u007f]/.test(raw))
        throw new AuthError('Cookie 格式无效或超过 32 KiB，请粘贴完整的 Cookie 请求头值。', 'INVALID_COOKIE');
    const source = raw.trim().replace(/^cookie\s*:\s*/i, '');
    const pairs = new Map();
    for (const part of source.split(';')) {
        if (!part.trim())
            continue;
        const at = part.indexOf('=');
        const name = part.slice(0, at).trim(), value = part.slice(at + 1).trim();
        if (at <= 0 || !/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) || (name === 'sessionid' && !value) || /[;\s]/.test(value))
            throw new AuthError('Cookie 格式无效，请复制请求头中的 name=value 内容。', 'INVALID_COOKIE');
        pairs.set(name, value);
    }
    if (!pairs.has('sessionid'))
        throw new AuthError('Cookie 缺少 sessionid，请重新登录豆包并复制完整的 Cookie 请求头值。', 'INVALID_COOKIE');
    return [...pairs].map(([name, value]) => `${name}=${value}`).join('; ');
}
function sessionSecret(raw) {
    const cookie = parseCookieHeader(raw.cookie);
    if (typeof raw.userAgent !== 'string' || !raw.userAgent.trim() || raw.userAgent.length > 1024 || /[\r\n\u0000]/.test(raw.userAgent))
        throw new AuthError('请同时提供同一浏览器的 User-Agent，或使用浏览器登录。', 'INVALID_IDENTITY');
    let referer = DOUBAO_LOGIN_URL;
    if (raw.referer) {
        try {
            const url = new URL(raw.referer);
            if (url.origin !== 'https://www.doubao.com' || url.username || url.password)
                throw new Error();
            url.hash = '';
            referer = url.href;
        }
        catch {
            throw new AuthError('Referer 必须是 https://www.doubao.com 下的页面地址。', 'INVALID_IDENTITY');
        }
    }
    const query = sanitizeIdentityQuery(raw.query ?? {});
    if (!query.aid || !query.device_id)
        throw new AuthError('缺少同次登录浏览器的 aid 或 device_id。请使用浏览器登录，并在该窗口的工作模式发送一条自选消息以采集身份。', 'IDENTITY_REQUIRED');
    const secChUa = typeof raw.secChUa === 'string' && raw.secChUa.length <= 1024 && !/[\r\n\u0000]/.test(raw.secChUa) ? raw.secChUa : undefined;
    return { cookie, userAgent: raw.userAgent.trim(), referer, ...(secChUa ? { secChUa } : {}), ...(Object.keys(query).length ? { query } : {}), capturedAt: new Date().toISOString() };
}
/** A successful JSON account response, rather than the presence of a cookie, proves sign-in. */
export async function verifySession(secret, options = {}) {
    const signal = AbortSignal.any([AbortSignal.timeout(10_000), ...(options.signal ? [options.signal] : [])]);
    let response;
    try {
        response = await (options.fetch ?? fetch)(DOUBAO_ACCOUNT_URL, {
            headers: { cookie: secret.cookie, 'user-agent': secret.userAgent, referer: DOUBAO_LOGIN_URL, accept: 'application/json', ...(secret.secChUa ? { 'sec-ch-ua': secret.secChUa } : {}) },
            signal, redirect: 'error',
        });
    }
    catch {
        if (signal.aborted)
            throw new AuthError('登录验证已取消或超时，请重试。', options.signal?.aborted ? 'ABORTED' : 'TIMEOUT', 504);
        throw new AuthError('无法验证豆包登录状态，请检查网络后重试。', 'NETWORK', 502);
    }
    if (response.status === 401 || response.status === 403)
        throw new AuthError('豆包未接受当前登录会话，请重新登录并完成页面验证。', 'SESSION_EXPIRED', 401);
    if (response.status === 429)
        throw new AuthError('豆包暂时限制了验证请求，请稍后重试。', 'RATE_LIMITED', 429);
    if (!response.ok)
        throw new AuthError('豆包账号服务暂时不可用，请稍后重试。', 'UPSTREAM_ERROR', 502);
    let payload;
    try {
        const text = await response.text();
        if (text.length > 1_048_576)
            throw new Error();
        payload = JSON.parse(text);
    }
    catch {
        throw new AuthError('豆包账号服务返回了无法识别的结果，请稍后重试；若持续失败，可能需要更新插件。', 'INVALID_RESPONSE', 502);
    }
    const data = payload?.data;
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.name !== 'string' || !data.name.trim() || (data.error_code !== undefined && Number(data.error_code) !== 0))
        throw new AuthError('豆包登录未完成或已失效，请在浏览器中重新登录。', 'SESSION_EXPIRED', 401);
    const userId = parseUserId(data.user_id_str ?? data.user_id ?? data.uid);
    const avatar = data.avatar_url ?? data.avatar;
    return { nickname: data.name.slice(0, 100), ...(userId ? { userId } : {}), ...(typeof avatar === 'string' && /^https:\/\//.test(avatar) ? { avatarUrl: avatar.slice(0, 2048) } : {}) };
}
/** Start is user-triggered; public state contains no credential or browser-debug address. */
export class BrowserLoginManager {
    options;
    current = { state: 'idle', message: '尚未开始登录' };
    controller;
    browser;
    generation = 0;
    timeoutMs;
    pollMs;
    constructor(options) {
        this.options = options;
        this.timeoutMs = Math.max(1000, Math.min(options.timeoutMs ?? 300_000, 600_000));
        this.pollMs = Math.max(10, options.pollIntervalMs ?? 1500);
    }
    status() { return { ...this.current }; }
    start() {
        if (ACTIVE.has(this.current.state))
            return this.status();
        const generation = ++this.generation;
        const controller = new AbortController();
        this.controller = controller;
        const startedAt = new Date().toISOString();
        this.current = { state: 'starting', startedAt, expiresAt: new Date(Date.now() + this.timeoutMs).toISOString(), message: '正在打开独立登录浏览器…' };
        void this.run(generation, controller).catch(() => { });
        return this.status();
    }
    async cancel() {
        ++this.generation;
        this.controller?.abort();
        this.controller = undefined;
        const browser = this.browser;
        this.browser = undefined;
        if (ACTIVE.has(this.current.state))
            this.current = { state: 'cancelled', message: '已取消登录，未保存未完成的会话。' };
        await browser?.close().catch(() => { });
        return this.status();
    }
    async importCookie(cookie, identity) {
        if (ACTIVE.has(this.current.state))
            throw new AuthError('请先完成或取消当前登录。', 'LOGIN_BUSY', 409);
        // The completion endpoint answers 710022004 for a session without the browser
        // fingerprint that cookie belongs to, so keep it with the stored query.
        const importedFp = /(?:^|;\s*)s_v_web_id=([^;\s]+)/.exec(String(cookie))?.[1];
        const withFp = importedFp && identity?.query && !identity.query.fp
            ? { ...identity, query: { ...identity.query, fp: importedFp } }
            : identity;
        const secret = sessionSecret({ cookie, ...withFp, capturedAt: new Date().toISOString() });
        const generation = ++this.generation;
        const controller = new AbortController();
        this.controller = controller;
        this.current = { state: 'waiting', message: '正在验证手动导入的豆包会话…', startedAt: new Date().toISOString() };
        try {
            const account = await verifySession(secret, { fetch: this.options.fetch, signal: controller.signal });
            controller.signal.throwIfAborted();
            if (generation !== this.generation)
                return this.status();
            await this.options.onSession(secret, account);
            if (generation === this.generation)
                this.current = { state: 'success', message: '豆包账号已连接。', accountName: account.nickname };
        }
        catch (error) {
            if (generation === this.generation)
                this.current = { state: 'error', message: safeMessage(error) };
            throw error instanceof AuthError ? error : new AuthError('无法保存豆包会话，请检查本机配置目录后重试。', 'SAVE_FAILED', 500);
        }
        finally {
            if (generation === this.generation)
                this.controller = undefined;
        }
        return this.status();
    }
    async run(generation, controller) {
        let browser;
        let savingVerifiedSession = false;
        const timed = AbortSignal.timeout(this.timeoutMs);
        const signal = AbortSignal.any([controller.signal, timed]);
        try {
            browser = await (this.options.launch ?? launchLoginBrowser)({ directory: this.options.directory, signal });
            signal.throwIfAborted();
            if (generation !== this.generation)
                return;
            this.browser = browser;
            this.current = { ...this.current, state: 'waiting', message: '请在弹出的浏览器中扫码或使用手机号登录豆包。' };
            let lastAttemptedCookie;
            let retryAt = 0, rateLimitedUntil = 0, verificationFailures = 0;
            while (!signal.aborted) {
                const snapshot = await browser.snapshot(signal);
                signal.throwIfAborted();
                if (generation !== this.generation)
                    return;
                if (!snapshot && browser.progress)
                    this.current = { ...this.current, state: 'waiting', message: browser.progress() };
                if (snapshot && Date.now() >= rateLimitedUntil && (snapshot.cookie !== lastAttemptedCookie || Date.now() >= retryAt)) {
                    if (snapshot.cookie !== lastAttemptedCookie)
                        verificationFailures = 0;
                    lastAttemptedCookie = snapshot.cookie;
                    let account;
                    const secret = sessionSecret(snapshot);
                    this.current = { ...this.current, state: 'waiting', message: '已检测到会话，正在验证账号…' };
                    try {
                        account = await verifySession(secret, { fetch: this.options.fetch, signal });
                    }
                    catch (error) {
                        signal.throwIfAborted();
                        if (generation !== this.generation)
                            return;
                        if (error instanceof AuthError && RETRYABLE_VERIFICATION.has(error.code)) {
                            verificationFailures++;
                            const retryMs = error.code === 'RATE_LIMITED' ? 30_000 : Math.min(30_000, 5000 * 2 ** Math.min(verificationFailures - 1, 3));
                            retryAt = Date.now() + retryMs;
                            if (error.code === 'RATE_LIMITED')
                                rateLimitedUntil = retryAt;
                            this.current = { ...this.current, state: 'waiting', message: error.code === 'SESSION_EXPIRED'
                                    ? '登录尚未完成，请在浏览器中继续完成验证；插件会自动重新检查。'
                                    : error.code === 'RATE_LIMITED' ? '豆包暂时限制了验证请求，30 秒后自动重试，请保留登录窗口。'
                                        : '账号验证暂时失败，插件会自动重试，请保留登录窗口并检查网络。' };
                            await delay(this.pollMs, undefined, { signal });
                            continue;
                        }
                        throw error;
                    }
                    signal.throwIfAborted();
                    if (generation !== this.generation)
                        return;
                    savingVerifiedSession = true;
                    if (!await this.saveVerifiedSession(secret, account, generation, signal))
                        return;
                    if (generation === this.generation)
                        this.current = { state: 'success', message: '豆包账号已连接，可返回设置查看账号。', accountName: account.nickname };
                    return;
                }
                await delay(this.pollMs, undefined, { signal });
            }
            signal.throwIfAborted();
        }
        catch (error) {
            if (generation === this.generation)
                this.current = { state: controller.signal.aborted ? 'cancelled' : 'error', message: timed.aborted ? savingVerifiedSession ? '豆包账号已验证，但保存本机会话超时。请检查本机配置目录的写入权限和磁盘空间后重试。' : '等待登录超时，请重新发起登录。' : safeMessage(error) };
        }
        finally {
            await browser?.close().catch(() => { });
            if (generation === this.generation) {
                this.browser = undefined;
                this.controller = undefined;
            }
        }
    }
    async saveVerifiedSession(secret, account, generation, signal) {
        let failures = 0, retryAt = 0;
        while (!signal.aborted && generation === this.generation) {
            if (Date.now() < retryAt) {
                await delay(this.pollMs, undefined, { signal });
                continue;
            }
            this.current = { ...this.current, state: 'waiting', message: '豆包账号已验证，正在保存本机会话…' };
            let abort = () => { };
            try {
                // A stalled writer must not outlive this attempt's cancellation or deadline.
                await new Promise((resolve, reject) => {
                    abort = () => reject(signal.reason);
                    signal.addEventListener('abort', abort, { once: true });
                    if (signal.aborted) {
                        abort();
                        return;
                    }
                    Promise.resolve().then(() => {
                        signal.throwIfAborted();
                        if (generation !== this.generation)
                            return;
                        return this.options.onSession(secret, account);
                    }).then(resolve, reject);
                });
                signal.throwIfAborted();
                return generation === this.generation;
            }
            catch (error) {
                signal.throwIfAborted();
                if (generation !== this.generation)
                    return false;
                const retryMs = Math.min(30_000, 5000 * 2 ** Math.min(failures++, 3));
                retryAt = Date.now() + retryMs;
                this.current = { ...this.current, state: 'waiting', message: `${this.saveFailureMessage(error)}${retryMs / 1000} 秒后自动重试，请保留登录窗口，无需重新扫码。` };
            }
            finally {
                signal.removeEventListener('abort', abort);
            }
        }
        signal.throwIfAborted();
        return false;
    }
    saveFailureMessage(error) {
        let reason = '本机配置暂时无法写入，请检查目录写入权限和磁盘空间';
        if (error instanceof InputError) {
            reason = error.message === '最多保存 50 个账号' ? '已达到 50 个账号上限，请先移除不需要的账号'
                : error.message.startsWith('本机账号配置超过 4 MB 上限') ? '本机账号配置已超过容量上限，请减少账号或请求身份参数'
                    : /^(?:请求身份参数|请求参数名称)/.test(error.message) ? '工作请求身份参数未通过本机校验，请更新插件后重试'
                        : '会话数据未通过本机校验，请更新插件后重试';
        }
        else {
            const code = error?.code;
            if (code === 'EACCES' || code === 'EPERM')
                reason = '本机配置目录缺少写入权限，请检查目录权限';
            else if (code === 'ENOSPC')
                reason = '本机磁盘空间不足，请释放空间';
            else if (code === 'EROFS')
                reason = '本机配置目录位于只读磁盘，请改用可写目录';
        }
        return `豆包账号已验证，但尚未保存本机会话：${reason}。`;
    }
}
function safeMessage(error) { return error instanceof AuthError ? error.message : '登录过程未完成，请关闭登录窗口后重试。'; }
export function browserCandidates(platform = process.platform, env = process.env, home = homedir()) {
    const explicit = env.DOUBAO_BROWSER_PATH && (platform === 'win32' ? win32.isAbsolute(env.DOUBAO_BROWSER_PATH) : isAbsolute(env.DOUBAO_BROWSER_PATH)) ? [env.DOUBAO_BROWSER_PATH] : [];
    if (platform === 'darwin')
        return [...explicit, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'), join(home, 'Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge')];
    if (platform === 'win32') {
        const roots = [env.LOCALAPPDATA, env.ProgramFiles, env['ProgramFiles(x86)'], env.ProgramW6432, 'C:\\Program Files', 'C:\\Program Files (x86)'].filter((v) => Boolean(v));
        return [...new Set([...explicit, ...roots.flatMap(root => [win32.join(root, 'Google/Chrome/Application/chrome.exe'), win32.join(root, 'Microsoft/Edge/Application/msedge.exe')])])];
    }
    return [...explicit, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/google/chrome/chrome'];
}
export class CdpConnection {
    next = 0;
    pending = new Map();
    socket;
    onEvent;
    constructor(url) {
        this.socket = new WebSocket(url);
        this.socket.addEventListener('message', event => {
            if (typeof event.data !== 'string')
                return;
            let frame;
            try {
                frame = JSON.parse(event.data);
            }
            catch {
                return;
            }
            if (frame.id !== undefined) {
                const request = this.pending.get(frame.id);
                if (!request)
                    return;
                this.pending.delete(frame.id);
                clearTimeout(request.timer);
                if (frame.error)
                    request.reject(new AuthError('无法读取独立登录浏览器的状态。', 'BROWSER_PROTOCOL', 502));
                else
                    request.resolve(frame.result ?? {});
            }
            else {
                this.onEvent?.(frame);
            }
        });
        this.socket.addEventListener('close', () => this.rejectPending());
        this.socket.addEventListener('error', () => this.rejectPending());
    }
    static async connect(url, signal) {
        const connection = new CdpConnection(url);
        await new Promise((resolve, reject) => {
            const abort = () => { cleanup(); connection.close(); reject(new AuthError('登录已取消。', 'ABORTED')); };
            const timer = setTimeout(() => { cleanup(); connection.close(); reject(new AuthError('独立登录浏览器连接超时。', 'BROWSER_TIMEOUT', 504)); }, 10_000);
            const cleanup = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); };
            connection.socket.addEventListener('open', () => { cleanup(); resolve(); }, { once: true });
            connection.socket.addEventListener('error', () => { cleanup(); reject(new AuthError('无法连接独立登录浏览器。', 'BROWSER_PROTOCOL', 502)); }, { once: true });
            signal.addEventListener('abort', abort, { once: true });
            if (signal.aborted)
                abort();
        });
        return connection;
    }
    call(method, params = {}, sessionId) {
        return new Promise((resolve, reject) => {
            const id = ++this.next;
            const timer = setTimeout(() => { this.pending.delete(id); reject(new AuthError('读取登录浏览器超时。', 'BROWSER_TIMEOUT', 504)); }, 20000);
            this.pending.set(id, { resolve, reject, timer });
            try {
                this.socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
            }
            catch {
                this.pending.delete(id);
                clearTimeout(timer);
                reject(new AuthError('登录浏览器已经关闭。', 'BROWSER_CLOSED'));
            }
        });
    }
    close() { this.rejectPending(); try {
        this.socket.close();
    }
    catch { /* socket already closed */ } }
    rejectPending() {
        for (const request of this.pending.values()) {
            clearTimeout(request.timer);
            request.reject(new AuthError('独立登录浏览器已经关闭。', 'BROWSER_CLOSED'));
        }
        this.pending.clear();
    }
}
/** Native launcher is called only by an explicit login action, never at module load. */
export async function launchLoginBrowser(options) {
    const executable = browserCandidates().find(path => existsSync(path));
    if (!executable)
        throw new AuthError('未找到 Chrome 或 Edge。请安装其中一个浏览器，或通过 DOUBAO_BROWSER_PATH 指定浏览器。', 'BROWSER_NOT_FOUND');
    options.signal.throwIfAborted();
    mkdirSync(options.directory, { recursive: true, mode: 0o700 });
    const profile = mkdtempSync(join(options.directory, 'login-browser-'));
    const child = spawn(executable, ['--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-sync', '--new-window', 'about:blank'], { stdio: 'ignore', windowsHide: false, detached: false, shell: false });
    let exited = false;
    child.once('exit', () => { exited = true; });
    child.once('error', () => { exited = true; });
    let cdp;
    let closed = false;
    const close = async () => {
        if (closed)
            return;
        closed = true;
        await cdp?.call('Browser.close').catch(() => { });
        cdp?.close();
        await terminateBrowser(child);
        for (let attempt = 0; attempt < 5; attempt++) {
            try {
                rmSync(profile, { recursive: true, force: true });
                break;
            }
            catch {
                await delay(200);
            }
        }
    };
    const abort = () => { void close(); };
    options.signal.addEventListener('abort', abort, { once: true });
    try {
        let wsUrl;
        const deadline = Date.now() + 20_000;
        while (Date.now() < deadline && !exited) {
            options.signal.throwIfAborted();
            try {
                const [port, path] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').trim().split(/\r?\n/);
                if (/^[0-9]+$/.test(port ?? '') && Number(port) > 0 && Number(port) < 65536 && /^\/devtools\/browser\/[a-zA-Z0-9-]+$/.test(path ?? '')) {
                    wsUrl = `ws://127.0.0.1:${port}${path}`;
                    break;
                }
            }
            catch { /* The newly launched browser has not written its own port yet. */ }
            await delay(100, undefined, { signal: options.signal });
        }
        if (!wsUrl)
            throw new AuthError('独立登录浏览器未能启动，请关闭登录窗口后重试。', 'BROWSER_START_FAILED');
        cdp = await CdpConnection.connect(wsUrl, options.signal);
        const version = await cdp.call('Browser.getVersion');
        const userAgent = typeof version.userAgent === 'string' ? version.userAgent : '';
        let identity = { userAgent, referer: DOUBAO_LOGIN_URL };
        let liveMsToken;
        let credentialWaitStartedAt = 0;
        let liveCredentialPending = false;
        const CREDENTIAL_WAIT_MS = 90_000;
        const sessions = new Set();
        let identityPriority = 0;
        let identityPending = false;
        let navigationNeedsAttention = false;
        cdp.onEvent = frame => {
            // Capture the live msToken that Doubao issues in response headers on real
            // traffic; the web client rotates it and the plugin needs the current value.
            if (frame.method === 'Network.responseReceived') {
                const rh = frame.params?.response?.headers ?? {};
                const liveToken = rh['x-ms-token'] || rh['X-Ms-Token'] || rh['x-msToken'];
                if (typeof liveToken === 'string' && liveToken)
                    liveMsToken = liveToken;
            }
            if (frame.method !== 'Network.requestWillBeSent' || !frame.sessionId || !sessions.has(frame.sessionId))
                return;
            const request = frame.params?.request;
            if (!request || typeof request.url !== 'string')
                return;
            let url;
            try {
                url = new URL(request.url);
            }
            catch {
                return;
            }
            if (url.origin !== 'https://www.doubao.com' || !url.searchParams.has('aid'))
                return;
            const priority = url.pathname === '/chat/completion' ? 3 : url.pathname.startsWith('/alice/') ? 2 : url.searchParams.has('device_id') ? 1 : 0;
            if (priority === 0)
                return;
            if (url.pathname === '/chat/completion') {
                const observedMsToken = url.searchParams.get('msToken') || url.searchParams.get('ms_token');
                if (observedMsToken)
                    liveMsToken = observedMsToken;
            }
            const query = sanitizeIdentityQuery(url.searchParams);
            const complete = Boolean(query.aid && query.device_id);
            if (identity.query?.aid && identity.query.device_id && (!complete || priority < identityPriority))
                return;
            identityPriority = complete ? priority : 0;
            const headers = Object.fromEntries(Object.entries(request.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
            const observedUa = headers['user-agent'];
            const secChUa = headers['sec-ch-ua'];
            const observedReferer = headers.referer;
            let referer = DOUBAO_LOGIN_URL;
            if (typeof observedReferer === 'string') {
                try {
                    const parsed = new URL(observedReferer);
                    if (parsed.origin === 'https://www.doubao.com' && !parsed.username && !parsed.password) {
                        parsed.hash = '';
                        referer = parsed.href;
                    }
                }
                catch { /* Keep the fixed official page. */ }
            }
            identity = { userAgent: typeof observedUa === 'string' ? observedUa : userAgent, referer, query: { ...(identity.query ?? {}), ...query }, ...(typeof secChUa === 'string' ? { secChUa } : {}) };
            if (complete)
                navigationNeedsAttention = false;
        };
        let loginTargetId;
        let loginSessionId;
        const attachPages = async () => {
            if (loginSessionId)
                return;
            const result = await cdp.call('Target.getTargets');
            options.signal.throwIfAborted();
            const targets = Array.isArray(result.targetInfos) ? result.targetInfos : [];
            // Claim only the blank page created for this login. Other pages are never
            // attached or refreshed, including an already visible QR login page.
            const target = targets.find(target => target.type === 'page' && typeof target.targetId === 'string' && target.url === 'about:blank' && (!loginTargetId || target.targetId === loginTargetId));
            if (!target || typeof target.targetId !== 'string')
                return;
            loginTargetId = target.targetId;
            const attached = await cdp.call('Target.attachToTarget', { targetId: loginTargetId, flatten: true });
            if (typeof attached.sessionId !== 'string')
                return;
            sessions.add(attached.sessionId);
            await cdp.call('Network.enable', {}, attached.sessionId);
            options.signal.throwIfAborted();
            loginSessionId = attached.sessionId;
            // Listen before the first real navigation so no reload can invalidate a
            // QR code or interrupt a login that the user has already completed.
            try {
                const navigation = await cdp.call('Page.navigate', { url: DOUBAO_LOGIN_URL }, loginSessionId);
                navigationNeedsAttention = typeof navigation.errorText === 'string' && Boolean(navigation.errorText);
            }
            catch (error) {
                // A slow navigation or net::ERR_ABORTED can recover in this same tab.
                // Retain its listener rather than discarding the user's login window.
                if (error instanceof AuthError && error.code === 'BROWSER_TIMEOUT')
                    navigationNeedsAttention = true;
                else
                    throw error;
            }
        };
        return {
            async snapshot(signal) {
                signal.throwIfAborted();
                if (exited)
                    throw new AuthError('登录浏览器已关闭，登录未完成。', 'BROWSER_CLOSED');
                await attachPages();
                const result = await cdp.call('Storage.getCookies');
                const rows = Array.isArray(result.cookies) ? result.cookies : [];
                const cookies = new Map();
                rows.sort((a, b) => String(b.domain).length - String(a.domain).length);
                for (const row of rows) {
                    const domain = typeof row.domain === 'string' ? row.domain.replace(/^\./, '') : '';
                    if (!(domain === 'doubao.com' || domain === 'www.doubao.com') || typeof row.name !== 'string' || typeof row.value !== 'string' || (typeof row.expires === 'number' && row.expires > 0 && row.expires * 1000 < Date.now()))
                        continue;
                    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(row.name) || /[;\s\u0000-\u001f\u007f]/.test(row.value))
                        continue;
                    if (!cookies.has(row.name))
                        cookies.set(row.name, row.value);
                }
                if (!cookies.get('sessionid'))
                    return undefined;
                if (!identity.query?.aid || !identity.query.device_id) {
                    identityPending = true;
                    return undefined;
                }
                identityPending = false;
                // The risk engine marks a session by the browser fingerprint stored in this
                // cookie; without it every completion request is answered 710022004.
                const browserFp = cookies.get('s_v_web_id');
                if (browserFp && !identity.query.fp)
                    identity.query = { ...identity.query, fp: browserFp };
                // Wait for the user to send one message in the 工作 tab so we capture the
                // live msToken that the web client refreshes on real traffic.
                if (!liveMsToken && !cookies.get('msToken')) {
                    if (!credentialWaitStartedAt)
                        credentialWaitStartedAt = Date.now();
                    if (Date.now() - credentialWaitStartedAt < CREDENTIAL_WAIT_MS) {
                        liveCredentialPending = true;
                        return undefined;
                    }
                }
                liveCredentialPending = false;
                if (liveMsToken && !cookies.get('msToken'))
                    cookies.set('msToken', liveMsToken);
                return { cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '), ...identity, capturedAt: new Date().toISOString() };
            },
            async close() { options.signal.removeEventListener('abort', abort); await close(); },
            progress: () => navigationNeedsAttention ? '豆包登录页面暂时无法打开，请在当前窗口检查网络或刷新页面，无需重新添加账号。' : liveCredentialPending ? '请在当前浏览器切到「工作」并手动发送一条消息，插件正在采集最新凭据（约 90 秒后自动保存）。' : identityPending ? '已检测到登录会话，仍需获取工作模式的请求参数。请在此浏览器切到「工作」并手动发送一条消息，插件不会自动发送。' : '请在弹出的独立浏览器中扫码或使用手机号登录豆包。',
        };
    }
    catch (error) {
        options.signal.removeEventListener('abort', abort);
        await close();
        throw error;
    }
}
export async function terminateBrowser(child) {
    if (!child.pid || child.exitCode !== null || child.signalCode !== null)
        return;
    if (process.platform === 'win32') {
        await new Promise(resolve => { execFile('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 5000 }, () => resolve()); });
    }
    else {
        try {
            child.kill('SIGTERM');
        }
        catch { /* already closed */ }
        await Promise.race([new Promise(resolve => { child.once('exit', () => resolve()); }), delay(1000)]);
        if (child.exitCode === null && child.signalCode === null) {
            try {
                child.kill('SIGKILL');
            }
            catch { /* already closed */ }
        }
    }
}
//# sourceMappingURL=auth.js.map