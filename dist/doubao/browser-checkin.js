/** Opt-in check-in in a disposable browser; never reads an existing profile. */
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { AuthError, browserCandidates, CdpConnection, DOUBAO_ACCOUNT_URL, parseCookieHeader, terminateBrowser } from '../auth.js';
import { parseUserId } from '../identity.js';
import { DAILY_CHECKIN_GROUP, DOUBAO_ORIGIN, number, parseCheckinResult, parseDailyCheckin, PATHS, record } from './protocol.js';
const PAGE_URL = `${DOUBAO_ORIGIN}/pc/agent-explore?enter_method=fixed_entry`;
const COMPATIBILITY_MARKER = 'SamanthaDoubao/2.38.18';
function fail(code, message, status = 502) { return new AuthError(message, code, status); }
function pageChanged() { return fail('CHECKIN_PAGE_CHANGED', '豆包活动页重新打开后仍发生跳转，已停止签到。请在豆包官方页面核对今日状态后再试。', 409); }
function unconfirmed() { return fail('CHECKIN_UNCONFIRMED', '尚未确认签到及奖励结果。请在豆包官方页面检查，勿重复提交。'); }
function assertBusiness(payload, httpStatus, phase) {
    const code = number(payload.code ?? payload.error_code);
    if (httpStatus === 401 || httpStatus === 403 || code === 710012001)
        throw fail('SESSION_EXPIRED', '豆包未接受当前登录会话，请重新登录。', 401);
    if (code === 710022004)
        throw fail('RISK_CONTROL', '豆包要求人机验证，请在官方页面完成验证后再试。', 429);
    if (httpStatus === 429)
        throw fail('RATE_LIMITED', '豆包暂时限制了请求，请稍后再试。', 429);
    if (httpStatus !== 200 || ![0, 200].includes(code ?? -1)) {
        const label = { identity: '核验签到账号', activity: '读取签到活动', claim: '提交签到', verification: '确认签到结果' }[phase];
        const details = [];
        if (Number.isInteger(httpStatus) && httpStatus >= 100 && httpStatus <= 599)
            details.push(`HTTP ${httpStatus}`);
        if (code !== undefined && Number.isSafeInteger(code) && code >= 0 && code <= 2_147_483_647)
            details.push(`上游错误码 ${code}`);
        if (code === undefined)
            details.push('缺少有效业务状态码');
        // Never expose upstream text, response bodies, URLs or saved session data.
        const advice = phase === 'claim' || phase === 'verification'
            ? '请先在豆包官方页面核对签到和奖励结果，再决定是否重试。'
            : '尚未提交领取请求，请在豆包官方页面检查登录和活动状态。';
        throw fail('CHECKIN_UPSTREAM_ERROR', `${label}失败${details.length ? `（${details.join('，')}）` : ''}。${advice}`);
    }
}
async function abortable(operation, signal) {
    if (signal.aborted) {
        void operation.catch(() => { });
        signal.throwIfAborted();
    }
    return new Promise((resolve, reject) => {
        const abort = () => { signal.removeEventListener('abort', abort); reject(signal.reason); };
        signal.addEventListener('abort', abort, { once: true });
        operation.then(value => { signal.removeEventListener('abort', abort); resolve(value); }, error => { signal.removeEventListener('abort', abort); reject(error); });
        if (signal.aborted)
            abort();
    });
}
/** Starts only an owned, headless Chrome/Edge process, with its own loopback CDP port. */
export async function launchCheckinBrowser(options) {
    options.signal.throwIfAborted();
    const executable = browserCandidates().find(path => existsSync(path));
    if (!executable)
        throw fail('BROWSER_NOT_FOUND', '未找到 Chrome 或 Edge，请安装浏览器后再签到。', 400);
    mkdirSync(options.directory, { recursive: true, mode: 0o700 });
    const profile = mkdtempSync(join(options.directory, 'checkin-browser-'));
    let child, cdp, exited = false;
    let closing;
    const close = () => closing ??= (async () => {
        // Never discover, connect to, or terminate any browser except this child.
        if (cdp) {
            void cdp.call('Browser.close').catch(() => { });
            cdp.close();
        }
        if (child)
            await terminateBrowser(child);
        for (let attempt = 0; attempt < 5; attempt++) {
            try {
                rmSync(profile, { recursive: true, force: true });
                return;
            }
            catch {
                await delay(100);
            }
        }
        throw fail('BROWSER_CLEANUP_FAILED', '后台签到浏览器已退出，但临时目录清理失败，请检查本机目录权限。');
    })();
    try {
        chmodSync(profile, 0o700);
        child = spawn(executable, ['--headless=new', '--window-size=1280,900', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-sync', 'about:blank'], { stdio: 'ignore', windowsHide: true, detached: false, shell: false });
        child.once('exit', () => { exited = true; });
        child.once('error', () => { exited = true; });
        let wsUrl;
        const deadline = Date.now() + 20_000;
        while (!exited && Date.now() < deadline) {
            options.signal.throwIfAborted();
            try {
                const [port, path] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').trim().split(/\r?\n/);
                if (/^\d+$/.test(port ?? '') && Number(port) > 0 && Number(port) < 65536 && /^\/devtools\/browser\/[a-zA-Z0-9-]+$/.test(path ?? '')) {
                    wsUrl = `ws://127.0.0.1:${port}${path}`;
                    break;
                }
            }
            catch { /* Wait only for this newly created profile's port file. */ }
            await delay(100, undefined, { signal: options.signal });
        }
        if (!wsUrl)
            throw fail('BROWSER_START_FAILED', '独立签到浏览器未能启动，请检查浏览器后重试。');
        cdp = await CdpConnection.connect(wsUrl, options.signal);
        const targets = await abortable(cdp.call('Target.getTargets'), options.signal);
        const target = Array.isArray(targets.targetInfos) ? targets.targetInfos.map(record).find(row => row?.type === 'page' && row.url === 'about:blank' && typeof row.targetId === 'string') : undefined;
        if (!target || typeof target.targetId !== 'string')
            throw fail('BROWSER_START_FAILED', '无法定位本次后台签到页面。');
        const attached = await abortable(cdp.call('Target.attachToTarget', { targetId: target.targetId, flatten: true }), options.signal);
        if (typeof attached.sessionId !== 'string')
            throw fail('BROWSER_PROTOCOL', '无法连接本次独立签到页面。');
        const connection = cdp;
        return { cdp: connection, sessionId: attached.sessionId, targetId: target.targetId, isClosed: () => exited || connection.socket.readyState === 3, close };
    }
    catch (error) {
        await close();
        throw error;
    }
}
/** Exactly one explicit claim; the official page supplies runtime identity and signatures. */
export async function checkinWithBrowser(options) {
    const expectedUserId = parseUserId(options.expectedUserId);
    if (!expectedUserId || expectedUserId.trim() !== expectedUserId || expectedUserId.length > 200 || /[\u0000-\u001f\u007f]/.test(expectedUserId))
        throw fail('IDENTITY_INCOMPLETE', '当前账号缺少稳定用户身份，请重新登录后再签到。', 400);
    const timeoutMs = options.timeoutMs ?? 90_000;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0)
        throw fail('INVALID_CONFIG', '签到等待时间无效。', 400);
    if (options.signal?.aborted)
        throw fail('ABORTED', '签到已取消。', 499);
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeoutMs);
    timer.unref?.();
    const signal = options.signal ? AbortSignal.any([options.signal, controller.signal]) : controller.signal;
    let runtime, finished = false, forwarded = 0, armed = false, verifiedResult;
    let failure, sequence = 0, claimNetworkId;
    const requests = new Map();
    try {
        // Validate before creating a profile; cookie values never enter scripts or logs.
        const cookie = parseCookieHeader(options.session.cookie);
        runtime = await (options.launch ?? launchCheckinBrowser)({ directory: options.directory, signal });
        const { cdp, sessionId, targetId } = runtime;
        const call = (method, params = {}, page = true) => { signal.throwIfAborted(); return abortable(cdp.call(method, params, page ? sessionId : undefined), signal); };
        const check = () => {
            signal.throwIfAborted();
            if (failure)
                throw failure;
            if (runtime.isClosed())
                throw fail('BROWSER_CLOSED', '后台签到浏览器已退出，未能确认签到结果。', 409);
        };
        const launchTask = (task) => { void task.catch(error => { if (!finished)
            failure = error instanceof AuthError ? error : fail('BROWSER_PROTOCOL', '无法确认独立签到浏览器的响应。'); }); };
        cdp.onEvent = frame => {
            if (finished || signal.aborted)
                return;
            sequence++;
            if (frame.method === 'Target.targetDestroyed' && frame.params?.targetId === targetId || frame.method === 'Target.detachedFromTarget' && frame.params?.sessionId === sessionId) {
                failure = fail('BROWSER_CLOSED', '后台签到浏览器已退出，未能确认签到结果。', 409);
                return;
            }
            if (frame.sessionId !== sessionId)
                return;
            const params = frame.params ?? {}, request = record(params.request);
            if (frame.method === 'Fetch.requestPaused' && typeof params.requestId === 'string') {
                let valid = false;
                try {
                    const url = new URL(String(request?.url));
                    valid = url.origin === DOUBAO_ORIGIN && url.pathname === PATHS.checkin && request?.method === 'POST' && record(JSON.parse(String(request.postData)))?.scene === DAILY_CHECKIN_GROUP;
                }
                catch { /* Malformed or unrelated writes are blocked. */ }
                if (valid && armed && forwarded === 0 && !signal.aborted) {
                    armed = false;
                    const networkId = typeof params.networkId === 'string' ? params.networkId : undefined;
                    if (!networkId) {
                        failure = unconfirmed();
                        launchTask(call('Fetch.failRequest', { requestId: params.requestId, errorReason: 'BlockedByClient' }).then(() => { }));
                        return;
                    }
                    try {
                        options.onClaimSubmitted?.();
                    }
                    catch {
                        failure = fail('CHECKIN_PERSIST_FAILED', '无法保存签到提交状态，已停止本次领取，请检查本机配置后重试。');
                        launchTask(call('Fetch.failRequest', { requestId: params.requestId, errorReason: 'BlockedByClient' }).then(() => { }));
                        return;
                    }
                    forwarded++;
                    claimNetworkId = networkId;
                    launchTask(call('Fetch.continueRequest', { requestId: params.requestId }).then(() => { }));
                }
                else {
                    if (forwarded === 0)
                        failure = unconfirmed();
                    launchTask(call('Fetch.failRequest', { requestId: params.requestId, errorReason: 'BlockedByClient' }).then(() => { }));
                }
                return;
            }
            if (frame.method === 'Network.requestWillBeSent' && typeof params.requestId === 'string' && request?.method === 'POST') {
                try {
                    const url = new URL(String(request.url)), body = record(JSON.parse(String(request.postData)));
                    if (url.origin !== DOUBAO_ORIGIN)
                        return;
                    if (url.pathname === PATHS.campaign && body?.campaign_group_code === DAILY_CHECKIN_GROUP)
                        requests.set(params.requestId, { kind: 'activity', order: sequence });
                    if (url.pathname === PATHS.checkin && body?.scene === DAILY_CHECKIN_GROUP)
                        requests.set(params.requestId, { kind: 'claim', order: sequence });
                }
                catch { /* Ignore other page requests; no URL is exposed. */ }
            }
            const entry = typeof params.requestId === 'string' ? requests.get(params.requestId) : undefined;
            if (!entry)
                return;
            if (frame.method === 'Network.responseReceived') {
                entry.httpStatus = number(record(params.response)?.status);
                entry.responseOrder = sequence;
            }
            if (frame.method === 'Network.loadingFailed') {
                if (entry.kind === 'claim' && params.requestId === claimNetworkId)
                    failure = unconfirmed();
                return;
            }
            if (frame.method !== 'Network.loadingFinished')
                return;
            if (entry.kind === 'claim' && params.requestId !== claimNetworkId)
                return;
            launchTask((async () => {
                const response = await call('Network.getResponseBody', { requestId: params.requestId });
                if (finished)
                    return;
                if (typeof response.body !== 'string' || response.body.length > 2_000_000)
                    throw unconfirmed();
                let payload;
                try {
                    payload = record(JSON.parse(response.base64Encoded ? Buffer.from(response.body, 'base64').toString('utf8') : response.body));
                }
                catch {
                    throw unconfirmed();
                }
                if (!payload)
                    throw unconfirmed();
                assertBusiness(payload, entry.httpStatus ?? 0, entry.kind === 'claim' ? 'claim' : forwarded ? 'verification' : 'activity');
                entry.payload = payload;
                if (entry.kind === 'activity') {
                    try {
                        entry.task = parseDailyCheckin(payload);
                    }
                    catch {
                        throw unconfirmed();
                    }
                }
                entry.parsed = true;
            })());
        };
        await call('Page.enable');
        await call('Runtime.enable');
        // Activity-page startup can replace its renderer several times. Keep XHR
        // response bodies available to CDP across those navigations.
        await call('Network.enable', { maxTotalBufferSize: 10_000_000, maxResourceBufferSize: 2_000_000, enableDurableMessages: true });
        // Interception occurs after the official SDK prepares the request; never edit its URL.
        await call('Fetch.enable', { patterns: [{ urlPattern: `${DOUBAO_ORIGIN}${PATHS.checkin}*`, requestStage: 'Request' }] });
        const version = await call('Browser.getVersion', {}, false);
        if (typeof version.userAgent !== 'string' || !version.userAgent.trim() || /[\r\n]/.test(version.userAgent))
            throw fail('BROWSER_PROTOCOL', '无法读取独立浏览器身份。');
        const cookies = cookie.split(';').map(pair => {
            const at = pair.indexOf('='), name = pair.slice(0, at).trim();
            // Official activity navigation requires the saved session on Doubao subdomains.
            return { name, value: pair.slice(at + 1).trim(), domain: '.doubao.com', path: '/', secure: true, httpOnly: !/(?:csrf|xsrf)/i.test(name) && /^(?:session|sid(?:_|$)|uid(?:_|$)|passport)/i.test(name), sameSite: 'Lax' };
        });
        await call('Network.setCookies', { cookies });
        const evaluate = async (expression) => {
            const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
            if (result.exceptionDetails)
                throw fail('BROWSER_PROTOCOL', '无法读取豆包官方页面，请在浏览器中检查。');
            return record(record(result.result)?.value) ?? {};
        };
        const waitForPage = async () => {
            const readyDeadline = Date.now() + 10_000;
            for (;;) {
                check();
                let wrongPage = false;
                try {
                    const state = await evaluate(`({ready:document.readyState!=='loading',activityPage:location.origin===${JSON.stringify(DOUBAO_ORIGIN)}&&location.pathname==='/pc/agent-explore',wrongOrigin:location.href!=='about:blank'&&(location.origin!==${JSON.stringify(DOUBAO_ORIGIN)}||location.pathname!=='/pc/agent-explore')})`);
                    if (state.ready === true && state.activityPage === true)
                        return true;
                    // A ready intermediate document can still navigate back to the activity.
                    wrongPage = state.ready === true && state.wrongOrigin === true;
                }
                catch (error) {
                    // A navigation can replace the old execution context before the
                    // new document becomes ready. Retry only in this bounded window.
                    if (!(error instanceof AuthError) || !['BROWSER_PROTOCOL', 'BROWSER_TIMEOUT'].includes(error.code) || Date.now() >= readyDeadline)
                        throw error;
                }
                if (Date.now() >= readyDeadline) {
                    if (wrongPage)
                        return false;
                    throw fail('BROWSER_NAVIGATION_FAILED', '豆包活动页面未能打开，请检查网络后重试。');
                }
                await delay(100, undefined, { signal });
            }
        };
        const firstNavigation = await call('Page.navigate', { url: PAGE_URL });
        if (firstNavigation.errorText)
            throw fail('BROWSER_NAVIGATION_FAILED', '豆包活动页面未能打开，请检查网络后重试。');
        if (!await waitForPage())
            throw fail('BROWSER_NAVIGATION_FAILED', '豆包活动页面发生跳转，请在豆包官方页面检查。');
        // CDP drops Sec-CH-UA-* when overriding only the UA string. Read the
        // real browser metadata from this HTTPS renderer, then pass it together
        // with the desktop-compatible UA so both signals remain consistent.
        const uaMetadataResult = await evaluate(`(async()=>{const data=navigator.userAgentData;if(!data||typeof data.getHighEntropyValues!=='function')return null;const high=await data.getHighEntropyValues(['architecture','bitness','model','platformVersion','fullVersionList','wow64']);return{brands:data.brands,platform:data.platform,mobile:data.mobile,...high}})()`);
        const uaMetadata = record(uaMetadataResult);
        const brands = Array.isArray(uaMetadata?.brands) ? uaMetadata.brands.map(record).filter((row) => Boolean(row && typeof row.brand === 'string' && row.brand.length <= 100 && typeof row.version === 'string' && row.version.length <= 40)).map(row => ({ brand: row.brand, version: row.version })) : [];
        const fullVersionList = Array.isArray(uaMetadata?.fullVersionList) ? uaMetadata.fullVersionList.map(record).filter((row) => Boolean(row && typeof row.brand === 'string' && row.brand.length <= 100 && typeof row.version === 'string' && row.version.length <= 40)).map(row => ({ brand: row.brand, version: row.version })) : [];
        if (!uaMetadata || !brands.length || !fullVersionList.length || typeof uaMetadata.platform !== 'string' || !uaMetadata.platform || typeof uaMetadata.platformVersion !== 'string' || typeof uaMetadata.architecture !== 'string' || typeof uaMetadata.model !== 'string' || typeof uaMetadata.mobile !== 'boolean' || typeof uaMetadata.bitness !== 'string' || typeof uaMetadata.wow64 !== 'boolean')
            throw fail('BROWSER_PROTOCOL', '无法读取独立浏览器的客户端提示信息，已停止签到。');
        const userAgent = `${version.userAgent.replace(/\s*Samantha(?:Doubao|Cici|Dola)(?:Work)?\/[^\s]+/g, '').replace(/\bHeadlessChrome\//g, 'Chrome/')} ${COMPATIBILITY_MARKER}`;
        await call('Emulation.setUserAgentOverride', { userAgent, acceptLanguage: 'zh-CN,zh;q=0.9', userAgentMetadata: { brands, fullVersionList, platform: uaMetadata.platform, platformVersion: uaMetadata.platformVersion, architecture: uaMetadata.architecture, model: uaMetadata.model, mobile: uaMetadata.mobile, bitness: uaMetadata.bitness, wow64: uaMetadata.wow64 } });
        // Discard activity results fetched before the compatible UA was applied;
        // the authoritative task state must come from the reloaded official page.
        for (const [id, entry] of requests)
            if (entry.kind === 'activity')
                requests.delete(id);
        const navigation = await call('Page.navigate', { url: PAGE_URL });
        if (navigation.errorText)
            throw fail('BROWSER_NAVIGATION_FAILED', '豆包活动页面未能打开，请检查网络后重试。');
        if (!await waitForPage())
            throw fail('BROWSER_NAVIGATION_FAILED', '豆包活动页面发生跳转，请在豆包官方页面检查。');
        const identity = async () => {
            check();
            const result = await evaluate(`(async()=>{if(location.origin!==${JSON.stringify(DOUBAO_ORIGIN)}||location.pathname!=='/pc/agent-explore')return {wrongOrigin:true};const r=await fetch(${JSON.stringify(DOUBAO_ACCOUNT_URL)},{credentials:'include',redirect:'error'});const s=await r.text();if(s.length>1048576)return {};let p;try{p=JSON.parse(s)}catch{return {httpStatus:r.status}}const d=p&&p.data;return {httpStatus:r.status,code:p.code??p.error_code??0,accountCode:d?.error_code??0,userId:d?.user_id_str??d?.user_id??d?.uid}})()`);
            if (result.wrongOrigin === true)
                return false;
            assertBusiness(result, number(result.httpStatus) ?? 0, forwarded ? 'verification' : 'identity');
            if (number(result.accountCode) !== 0)
                throw fail('SESSION_EXPIRED', '豆包未接受当前登录会话，请重新登录。', 401);
            const actual = parseUserId(result.userId);
            if (!actual)
                throw fail('IDENTITY_UNCONFIRMED', '无法确认当前浏览器的稳定用户身份，已停止签到。', 409);
            if (actual !== expectedUserId)
                throw fail('ACCOUNT_CHANGED', '后台签到浏览器中的账号与所选账号不一致，已停止签到。', 409);
            return true;
        };
        if (!await identity())
            throw fail('CHECKIN_PAGE_CHANGED', '豆包活动页面发生跳转，已停止签到。请在豆包官方页面核对今日状态后再试。', 409);
        let initial;
        for (;;) {
            check();
            initial = [...requests.values()].filter(entry => entry.kind === 'activity' && entry.parsed).at(-1);
            if (initial)
                break;
            await delay(100, undefined, { signal });
        }
        if (!initial.task)
            return { status: 'unavailable', message: '豆包当前未向该账号提供每日签到活动。' };
        if (initial.task.rewardFailed)
            throw fail('CHECKIN_REWARD_FAILED', '豆包签到奖励发放失败，请在官方页面查看。');
        if (initial.task.checkedInToday)
            return { status: 'already', ...(initial.task.reward !== undefined ? { reward: initial.task.reward } : {}) };
        const buttonExpression = (point) => `(()=>{if(location.origin!==${JSON.stringify(DOUBAO_ORIGIN)}||location.pathname!=='/pc/agent-explore')return {wrongOrigin:true};const b=[...document.querySelectorAll('button,[role="button"]')].filter(e=>e.textContent?.replace(/\\s/g,'')==='立即签到'&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none');if(b.length!==1)return {count:b.length};${point ? "b[0].scrollIntoView({block:'center',inline:'center',behavior:'instant'});const r=b[0].getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(x<0||y<0||x>=innerWidth||y>=innerHeight||!b[0].contains(document.elementFromPoint(x,y)))return {blocked:true};return {count:1,x,y}" : "return {count:1}"}})()`;
        let pageRecoveryUsed = false;
        const recoverActivityPage = async () => {
            if (pageRecoveryUsed)
                throw pageChanged();
            pageRecoveryUsed = true;
            const previousOrder = sequence;
            const navigation = await call('Page.navigate', { url: PAGE_URL });
            if (navigation.errorText)
                throw fail('BROWSER_NAVIGATION_FAILED', '豆包活动页面未能重新打开，请检查网络后重试。');
            if (!await waitForPage())
                throw pageChanged();
            if (!await identity())
                throw pageChanged();
            for (;;) {
                check();
                const refreshed = [...requests.values()].filter(entry => entry.kind === 'activity' && entry.order > previousOrder && entry.parsed).at(-1);
                if (refreshed) {
                    initial = refreshed;
                    if (!initial.task)
                        return { status: 'unavailable', message: '豆包当前未向该账号提供每日签到活动。' };
                    if (initial.task.rewardFailed)
                        throw fail('CHECKIN_REWARD_FAILED', '豆包签到奖励发放失败，请在官方页面查看。');
                    if (initial.task.checkedInToday)
                        return { status: 'already', ...(initial.task.reward !== undefined ? { reward: initial.task.reward } : {}) };
                    return undefined;
                }
                await delay(100, undefined, { signal });
            }
        };
        let clickPosition;
        for (;;) {
            check();
            const candidate = await evaluate(buttonExpression(false));
            if (candidate.wrongOrigin) {
                const recovered = await recoverActivityPage();
                if (recovered)
                    return recovered;
                continue;
            }
            if (typeof candidate.count === 'number' && candidate.count > 1)
                throw fail('CHECKIN_BUTTON_UNCONFIRMED', `检测到 ${candidate.count} 个可用的「立即签到」按钮，无法唯一确认，已停止签到。`, 409);
            if (candidate.count !== 1) {
                await delay(100, undefined, { signal });
                continue;
            }
            // Recheck identity and hit-test the unique button before one native click.
            // HTMLElement.click() emits an untrusted event, which the official request
            // chain can reject even when the SDK signatures and Client Hints are present.
            if (!await identity()) {
                const recovered = await recoverActivityPage();
                if (recovered)
                    return recovered;
                continue;
            }
            const point = await evaluate(buttonExpression(true));
            if (point.wrongOrigin) {
                const recovered = await recoverActivityPage();
                if (recovered)
                    return recovered;
                continue;
            }
            if (point.blocked || point.count !== 1 || typeof point.x !== 'number' || typeof point.y !== 'number' || !Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < 0 || point.y < 0)
                throw fail('CHECKIN_BUTTON_UNCONFIRMED', '无法确认官方签到按钮的可点击位置，已停止签到。', 409);
            clickPosition = { x: point.x, y: point.y };
            break;
        }
        const { x, y } = clickPosition;
        check();
        armed = true;
        await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
        check();
        await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
        check();
        await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
        // Fetch.requestPaused may arrive after the mouse release has returned. Keep
        // the single allowance armed until that request arrives or this run ends.
        for (;;) {
            check();
            const claim = claimNetworkId ? requests.get(claimNetworkId) : undefined;
            if (claim?.parsed && claim.payload) {
                let result;
                if (typeof record(claim.payload.data)?.idempotent !== 'boolean')
                    throw unconfirmed();
                try {
                    result = parseCheckinResult(claim.payload);
                }
                catch {
                    throw unconfirmed();
                }
                if (number(record(claim.payload.data)?.reward_status) !== 3)
                    throw unconfirmed();
                const confirmed = [...requests.values()].filter(entry => entry.kind === 'activity' && entry.parsed && entry.order > (claim.responseOrder ?? Number.MAX_SAFE_INTEGER)).at(-1);
                if (confirmed) {
                    if (!confirmed.task?.checkedInToday || confirmed.task.rewardFailed)
                        throw unconfirmed();
                    if (!await identity())
                        throw unconfirmed();
                    verifiedResult = result;
                    return result;
                }
            }
            await delay(100, undefined, { signal });
        }
    }
    catch (error) {
        if (options.signal?.aborted) {
            // A forwarded request may still complete upstream after its browser closes.
            if (forwarded && !verifiedResult)
                throw unconfirmed();
            throw fail('ABORTED', '签到已取消；若已点击签到，请先在豆包官方页面确认结果。', 499);
        }
        if (controller.signal.aborted) {
            if (forwarded)
                throw unconfirmed();
            throw fail('TIMEOUT', '等待豆包签到页面超时，请检查网络后再试。', 504);
        }
        if (error instanceof AuthError)
            throw error;
        throw fail('BROWSER_PROTOCOL', '独立浏览器签到未完成，请在豆包官方页面检查。');
    }
    finally {
        finished = true;
        armed = false;
        clearTimeout(timer);
        if (runtime) {
            runtime.cdp.onEvent = undefined;
            try {
                await runtime.close();
            }
            catch {
                if (options.signal?.aborted && forwarded && !verifiedResult)
                    throw fail('CHECKIN_UNCONFIRMED', '签到已取消且独立浏览器临时目录清理失败；尚未确认签到及奖励结果，请在豆包官方页面检查，勿重复提交。');
                if (!verifiedResult)
                    throw fail('BROWSER_CLEANUP_FAILED', '后台签到浏览器已退出，但临时目录清理失败；请在官方页面核对签到状态。');
                verifiedResult.message = '签到结果已确认，但独立签到浏览器临时目录清理失败；请检查本机目录后再操作。';
            }
        }
    }
}
//# sourceMappingURL=browser-checkin.js.map