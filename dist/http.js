import { HttpError, publicError, ROUTE_PREFIX } from './service.js';
import { ACCOUNT_IMPORT_MAX_BYTES } from './validation.js';
const MAX_BODY = 128 * 1024;
export async function readBody(req, maxBytes = MAX_BODY) {
    if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json'))
        throw new HttpError(415, '请使用 application/json。', 'CONTENT_TYPE');
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += bytes.length;
        if (size > maxBytes)
            throw new HttpError(413, '请求内容过大。', 'BODY_TOO_LARGE');
        chunks.push(bytes);
    }
    try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    }
    catch {
        throw new HttpError(400, 'JSON 格式无效。', 'INVALID_JSON');
    }
}
function guardOrigin(req) {
    if (req.headers['sec-fetch-site'] === 'cross-site')
        throw new HttpError(403, '不允许跨站请求。', 'ORIGIN');
    const origin = req.headers.origin;
    if (!origin || origin === 'null') {
        if (origin === 'null')
            throw new HttpError(403, '不允许不透明来源请求。', 'ORIGIN');
        return;
    }
    try {
        if (new URL(origin).host !== req.headers.host)
            throw new Error();
    }
    catch {
        throw new HttpError(403, '请求来源不匹配。', 'ORIGIN');
    }
}
export function handleHttp(service, req, res) {
    return (async () => {
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.setHeader('cache-control', 'no-store');
        res.setHeader('x-content-type-options', 'nosniff');
        try {
            guardOrigin(req);
            const path = new URL(req.url || '/', 'http://localhost').pathname.slice(ROUTE_PREFIX.length);
            const result = await service.dispatch(req.method || 'GET', path, req.method === 'POST' ? await readBody(req, path === '/accounts/import-file' ? ACCOUNT_IMPORT_MAX_BYTES : MAX_BODY) : {});
            res.statusCode = 200;
            res.end(JSON.stringify(result));
        }
        catch (error) {
            const safe = publicError(error);
            res.statusCode = safe.status;
            res.end(JSON.stringify({ ok: false, error: safe.error, code: safe.code }));
        }
    })();
}
export const ROUTES = ['/state', '/diagnostics', '/login/start', '/login/status', '/login/cancel', '/accounts/import', '/accounts/export', '/accounts/import-file', '/quota', '/quota/refresh', '/quotas/refresh', '/checkin', '/checkin/all', '/checkin/settings', '/accounts/save', '/accounts/activate', '/accounts/auto-switch', '/accounts/remove', '/accounts/check', '/models/save', '/models/discover', '/models/test', '/activities/clear'];
//# sourceMappingURL=http.js.map