/**
 * Headless signing relay. Doubao rejects transport-level requests that carry no
 * a_bogus query signature, and that signature is produced only inside a real
 * browser page. One detached headless Edge keeps the page warm; each signature
 * is taken from the URL the page rewrites, and the page request is aborted so
 * the browser never consumes the account quota or opens an upstream thread.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { browserCandidates, CdpConnection, terminateBrowser } from '../auth.js';
import { configDirectory } from '../store.js';
import { DOUBAO_ORIGIN } from './protocol.js';

const PAGE_URL = DOUBAO_ORIGIN + '/chat/';
const BOOT_MS = 12_000;
const SIGN_TIMEOUT_MS = 8_000;
const WARM_POLL_MS = 400;
/** The relay is intentionally a process-wide singleton: one browser serves every client. */
let relay;
export class SignError extends Error {
    constructor(message, code) {
        super(message);
        this.code = code;
        this.name = 'SignError';
    }
}
function cookiePairs(cookie) {
    return String(cookie ?? '').split(';').map(part => part.trim()).filter(Boolean).flatMap(part => {
        const at = part.indexOf('=');
        return at <= 0 ? [] : [{ name: part.slice(0, at), value: part.slice(at + 1) }];
    });
}
function identityOf(session) {
    return [session.cookie, session.userAgent, session.query?.aid, session.query?.device_id].join('\n');
}
export class HeadlessSigner {
    socket;
    pageSession;
    child;
    booted = false;
    booting;
    identity;
    queue = Promise.resolve();
    stopped = false;
    constructor(options) {
        this.directory = options?.directory ?? join(configDirectory(), 'sign-browser');
    }
    async ensurePage(session) {
        if (this.identity !== undefined && this.identity !== identityOf(session)) {
            await this.stop();
            // stop() marks the relay stopped for external callers; an identity switch is an
            // internal rebuild, so reopen it here instead of throwing SIGNER_STOPPED below.
            this.stopped = false;
        }
        if (this.stopped)
            throw new SignError('签名浏览器已停止。', 'SIGNER_STOPPED');
        if (this.booted)
            return;
        this.booting ??= this.#boot(session).finally(() => { this.booting = undefined; });
        await this.booting;
    }
    async #boot(session) {
        const executable = browserCandidates().find(path => existsSync(path));
        if (!executable)
            throw new SignError('未找到 Chrome 或 Edge，无法为豆包请求签名。', 'SIGNER_NO_BROWSER');
        mkdirSync(this.directory, { recursive: true, mode: 0o700 });
        const profile = join(this.directory, 'profile-' + process.pid);
        const child = spawn(executable, [
            '--headless=new',
            '--remote-debugging-address=127.0.0.1',
            '--remote-debugging-port=0',
            '--user-data-dir=' + profile,
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-sync',
            '--disable-gpu',
            '--disable-extensions',
            '--mute-audio',
            'about:blank',
        ], { stdio: 'ignore', windowsHide: true, detached: false });
        this.child = child;
        // A detached child would outlive the host process and pile up headless browsers.
        const reaper = () => { if (child.pid) spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); };
        process.once('exit', reaper);
        const endpoint = await this.#waitEndpoint(child, profile);
        this.socket = await CdpConnection.connect(endpoint, AbortSignal.timeout(BOOT_MS));
        const targets = await this.socket.call('Target.getTargets');
        const page = (targets.targetInfos ?? []).find(target => target.type === 'page');
        if (!page)
            throw new SignError('签名浏览器没有可用的页面。', 'SIGNER_NO_PAGE');
        const attached = await this.socket.call('Target.attachToTarget', { targetId: page.targetId, flatten: true });
        this.pageSession = attached.sessionId;
        const cookieList = cookiePairs(session.cookie).map(pair => ({
            name: pair.name, value: pair.value, domain: '.doubao.com', path: '/',
            secure: true, httpOnly: false, sameSite: 'None',
        }));
        if (cookieList.length)
            await this.socket.call('Network.setCookies', { cookies: cookieList }, this.pageSession);
        await this.socket.call('Network.setUserAgentOverride', { userAgent: session.userAgent, acceptLanguage: 'zh-CN,zh;q=0.9' }, this.pageSession);
        await this.socket.call('Page.enable', {}, this.pageSession);
        await this.socket.call('Page.navigate', { url: PAGE_URL }, this.pageSession);
        await this.#waitWarm();
        this.identity = identityOf(session);
        this.booted = true;
    }
    async #waitEndpoint(child, profile) {
        const deadline = Date.now() + BOOT_MS;
        while (Date.now() < deadline) {
            if (child.exitCode !== null || child.signalCode !== null)
                throw new SignError('签名浏览器启动后立即退出。', 'SIGNER_START_FAILED');
            try {
                // The browser picks a free port and writes it here; a fixed port collides
                // with a leftover browser and then silently signs in the wrong profile.
                const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').trim().split(/\r?\n/)[0];
                const response = await fetch('http://127.0.0.1:' + port + '/json/version', { signal: AbortSignal.timeout(1500) });
                const body = await response.json();
                if (typeof body.webSocketDebuggerUrl === 'string' && body.webSocketDebuggerUrl)
                    return body.webSocketDebuggerUrl;
            }
            catch { /* the port is not open yet */ }
            await new Promise(resolve => setTimeout(resolve, 150));
        }
        throw new SignError('签名浏览器启动超时。', 'SIGNER_START_FAILED');
    }
    /** The page must have loaded its request wrapper before it can add a_bogus. */
    async #waitWarm() {
        const deadline = Date.now() + BOOT_MS;
        while (Date.now() < deadline) {
            // The page installs its request wrapper a few seconds after the title appears,
            // so warm means the signing runtime is actually there.
            const result = await this.socket.call('Runtime.evaluate', { expression: '(typeof window.bdms === \'object\' && document.title) ? \'ready\' : \'wait\'', returnByValue: true }, this.pageSession).catch(() => undefined);
            if (result?.result?.value === 'ready')
                return;
            await new Promise(resolve => setTimeout(resolve, WARM_POLL_MS));
        }
        throw new SignError('签名浏览器未能加载豆包页面。', 'SIGNER_PAGE_FAILED');
    }
    /** Serialised: one page session cannot run two interceptions at once. */
    sign(url, session, body = '{}') {
        const task = this.queue.then(async () => {
            try {
                await this.ensurePage(session);
                return await this.#sign(url, body);
            }
            catch (error) {
                const signerFault = error instanceof SignError
                    || error?.code === 'BROWSER_TIMEOUT'
                    || String(error?.message).includes('读取登录浏览器超时');
                if (!signerFault)
                    throw error;
                // The signing page can wedge after a long run; without a rebuild every later
                // request fails the same way for the rest of the app process.
                await this.stop().catch(() => {});
                this.stopped = false;
                await this.ensurePage(session);
                return await this.#sign(url, body);
            }
        });
        this.queue = task.then(() => undefined, () => undefined);
        return task;
    }
    async #sign(url, body = '{}') {
        const target = new URL(url);
        target.searchParams.delete('a_bogus');
        let signed;
        let failure;
        const listener = frame => {
            if (frame.sessionId !== this.pageSession)
                return;
            if (frame.method === 'Fetch.requestPaused') {
                const paused = frame.params;
                if (String(paused.request?.url).includes('/chat/completion')) {
                    signed = paused.request.url;
                    void this.socket.call('Fetch.failRequest', { requestId: paused.requestId, errorReason: 'Aborted' }, this.pageSession).catch(() => { });
                }
                else void this.socket.call('Fetch.continueRequest', { requestId: paused.requestId }, this.pageSession).catch(() => { });
            }
            else if (String(frame.method).startsWith('Inspector.targetCrashed')) failure = new SignError('签名浏览器崩溃。', 'SIGNER_CRASHED');
        };
        this.socket.onEvent = listener;
        try {
            await this.socket.call('Fetch.enable', { patterns: [{ urlPattern: '*chat/completion*', requestStage: 'Request' }] }, this.pageSession);
            const expression = 'fetch(' + JSON.stringify(target.toString()) + ', {method:"POST",headers:{"content-type":"application/json"},body:' + JSON.stringify(body) + ',credentials:"include"}).catch(() => {}); "go"';
            await this.socket.call('Runtime.evaluate', { expression, returnByValue: true }, this.pageSession);
            const deadline = Date.now() + SIGN_TIMEOUT_MS;
            while (!signed && !failure && Date.now() < deadline)
                await new Promise(resolve => setTimeout(resolve, 40));
        }
        finally {
            this.socket.onEvent = undefined;
            await this.socket.call('Fetch.disable', {}, this.pageSession).catch(() => { });
        }
        if (failure)
            throw failure;
        if (!signed)
            throw new SignError('豆包签名组件没有响应，请稍后重试。', 'SIGNER_TIMEOUT');
        if (!new URL(signed).searchParams.get('a_bogus'))
            return this.#signSignedGuard(url, 2, body);
        return signed;
    }
    /** A page that was not ready yet rewrites nothing; give it a moment and retry. */
    async #signSignedGuard(url, retries, body = '{}') {
        if (retries <= 0)
            throw new SignError('豆包签名组件没有返回签名参数，请稍后重试。', 'SIGNER_UNSIGNED');
        await new Promise(resolve => setTimeout(resolve, WARM_POLL_MS));
        const next = await this.#sign(url, body);
        if (!new URL(next).searchParams.get('a_bogus'))
            return this.#signSignedGuard(url, retries - 1, body);
        return next;
    }
    async stop() {
        this.stopped = true;
        this.booted = false;
        this.identity = undefined;
        const child = this.child;
        this.child = undefined;
        try {
            this.socket?.close();
        }
        catch { /* already closed */ }
        this.socket = undefined;
        this.pageSession = undefined;
        if (child && child.pid) {
            await terminateBrowser(child);
        }
    }
}
export function sharedSigner() {
    relay ??= new HeadlessSigner();
    return relay;
}
export async function signRequestUrl(url, session, body) {
    return sharedSigner().sign(url, session, body);
}
export function resetSignerForTest() {
    relay = undefined;
}

