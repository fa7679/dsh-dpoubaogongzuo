import { createHash, createHmac, randomUUID } from 'node:crypto';
import { DoubaoError } from './client.js';
import { DEFAULT_BOT_ID, DOUBAO_ORIGIN, PATHS, record, string } from './protocol.js';

const REGION = 'cn-north-1';
const SERVICE = 'imagex';
const MIME_FORMATS = {
    'image/png': 'png', 'image/jpeg': 'jpeg', 'image/jpg': 'jpeg', 'image/webp': 'webp', 'image/gif': 'gif',
    'image/x-png': 'png', 'image/apng': 'png',
};

function uploadError(message, code = 'IMAGE_UPLOAD_FAILED', status = 502) {
    return new DoubaoError(message, code, status);
}

function sha256Hex(value) {
    return createHash('sha256').update(value).digest('hex');
}

function hmac(key, value) {
    return createHmac('sha256', key).update(value).digest();
}

function awsUriEncode(value) {
    return encodeURIComponent(String(value)).replace(/[!'()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase());
}

function canonicalQuery(url) {
    return [...url.searchParams.entries()]
        .map(([key, value]) => [key, value])
        .sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)
        .map(([key, value]) => awsUriEncode(key) + '=' + awsUriEncode(value))
        .join('&');
}

function awsAuthorization(method, url, accessKey, secretKey, sessionToken, payload, signedHeaders) {
    const parsed = new URL(url);
    const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
    const date8 = amzDate.slice(0, 8);
    const payloadHash = sha256Hex(payload);
    const values = {
        host: parsed.host,
        'x-amz-date': amzDate,
        'x-amz-security-token': sessionToken,
        'x-amz-content-sha256': payloadHash,
    };
    const canonicalHeaders = signedHeaders.map(name => name + ':' + values[name] + '\n').join('');
    const scope = date8 + '/' + REGION + '/' + SERVICE + '/aws4_request';
    const canonical = [
        method, parsed.pathname, canonicalQuery(parsed), canonicalHeaders, signedHeaders.join(';'), payloadHash,
    ].join('\n');
    const signingKey = hmac(hmac(hmac(hmac('AWS4' + secretKey, date8), REGION), SERVICE), 'aws4_request');
    const signature = hmac(signingKey, 'AWS4-HMAC-SHA256\n' + amzDate + '\n' + scope + '\n' + sha256Hex(canonical)).toString('hex');
    return {
        amzDate, payloadHash,
        authorization: 'AWS4-HMAC-SHA256 Credential=' + accessKey + '/' + scope + ', SignedHeaders=' + signedHeaders.join(';') + ', Signature=' + signature,
    };
}

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit += 1)
            crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function readUInt24LE(bytes, offset) {
    return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

export function inspectImageBytes(input) {
    const bytes = Buffer.from(input);
    if (bytes.length >= 24 && bytes.readUInt32BE(0) === 0x89504e47 && bytes.toString('ascii', 12, 16) === 'IHDR')
        return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), format: 'png' };
    if (bytes.length >= 10 && bytes.toString('ascii', 0, 3) === 'GIF')
        return { width: bytes.readUInt16LE(6), height: bytes.readUInt16LE(8), format: 'gif' };
    if (bytes.length >= 30 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') {
        const chunk = bytes.toString('ascii', 12, 16);
        if (chunk === 'VP8X' && bytes.length >= 30)
            return { width: readUInt24LE(bytes, 24) + 1, height: readUInt24LE(bytes, 27) + 1, format: 'webp' };
        if (chunk === 'VP8 ' && bytes.length >= 30)
            return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff, format: 'webp' };
        if (chunk === 'VP8L' && bytes.length >= 25) {
            return {
                width: 1 + ((bytes[21] & 0x3f) << 8 | bytes[20]),
                height: 1 + ((bytes[23] & 0x0f) << 10 | bytes[22] << 2 | (bytes[21] & 0xc0) >> 6),
                format: 'webp',
            };
        }
    }
    if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        let offset = 2;
        while (offset + 9 < bytes.length) {
            if (bytes[offset] !== 0xff) { offset += 1; continue; }
            while (bytes[offset] === 0xff) offset += 1;
            const marker = bytes[offset++];
            if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7))
                continue;
            const size = bytes.readUInt16BE(offset);
            if (size < 2)
                break;
            if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
                return { width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3), format: 'jpeg' };
            offset += size;
        }
        return { width: 0, height: 0, format: 'jpeg' };
    }
    return { width: 0, height: 0, format: '' };
}

function formatFromMime(mimeType) {
    return MIME_FORMATS[String(mimeType ?? '').split(';')[0].trim().toLowerCase()] ?? '';
}

function safeFileName(name, format) {
    const fallback = 'image-' + randomUUID().slice(0, 8) + '.' + (format || 'png');
    const decoded = String(name ?? '').trim().split(/[?#]/)[0].split(/[\\/]/).at(-1) ?? '';
    let value;
    try { value = decodeURIComponent(decoded); } catch { value = decoded; }
    value = value.replace(/[\u0000-\u001f<>:"|?*]/g, '_').slice(0, 120);
    return value || fallback;
}

async function readJson(client, response, context) {
    if (!response.ok) {
        try { await response.body?.cancel?.(); } catch { /* Ignore response cleanup failure. */ }
        throw uploadError('豆包图片上传的' + context + '请求被拒绝（HTTP ' + response.status + '）。');
    }
    try { return await response.json(); }
    catch { throw uploadError('豆包图片上传的' + context + '响应不是有效 JSON。'); }
}

export async function prepareImageAttachment(client, image, signal) {
    signal?.throwIfAborted?.();
    const bytes = Buffer.from(image?.bytes ?? image?.data ?? []);
    if (!bytes.length)
        throw uploadError('图片内容为空。', 'INVALID_IMAGE', 422);
    if (bytes.length > 10 * 1024 * 1024)
        throw uploadError('单张图片不能超过 10 MiB。', 'IMAGE_TOO_LARGE', 413);

    const inspected = inspectImageBytes(bytes);
    const format = String(image?.format ?? inspected.format ?? formatFromMime(image?.mimeType) ?? '').replace(/^\./, '').toLowerCase() || 'png';
    const fileName = safeFileName(image?.fileName ?? image?.name, format);
    const md5 = createHash('md5').update(bytes).digest('hex');

    const prepared = await client.json(PATHS.prepareUpload, { tenant_id: '5', scene_id: '5', resource_type: 2 }, signal);
    const data = record(prepared?.data);
    const authToken = record(data?.upload_auth_token);
    const accessKey = string(authToken?.access_key);
    const secretKey = string(authToken?.secret_key);
    const sessionToken = string(authToken?.session_token);
    const serviceId = string(data?.service_id);
    if (!accessKey || !secretKey || !sessionToken || !serviceId)
        throw uploadError('豆包没有返回有效的图片上传凭据。', 'IMAGE_UPLOAD_FAILED', 502);

    const applyQuery = new URLSearchParams({
        Action: 'ApplyImageUpload', Version: '2018-08-01', ServiceId: serviceId, NeedFallback: 'true',
        FileSize: String(bytes.length), FileExtension: '.' + format, s: randomUUID().replaceAll('-', '').slice(0, 11),
    });
    const applyUrl = DOUBAO_ORIGIN + PATHS.top + '?' + applyQuery.toString();
    const applyAuth = awsAuthorization('GET', applyUrl, accessKey, secretKey, sessionToken, '', ['x-amz-date', 'x-amz-security-token']);
    const applyResponse = await client.fetcher(applyUrl, {
        method: 'GET', redirect: 'error', signal,
        headers: {
            accept: 'application/json', referer: DOUBAO_ORIGIN + '/chat/', 'user-agent': client.session.userAgent,
            authorization: applyAuth.authorization, 'x-amz-date': applyAuth.amzDate, 'x-amz-security-token': sessionToken,
        },
    });
    const applyBody = await readJson(client, applyResponse, '申请上传地址');
    const result = record(applyBody?.Result);
    const uploadAddress = record(result?.UploadAddress);
    const storeInfo = record(Array.isArray(uploadAddress?.StoreInfos) ? uploadAddress.StoreInfos[0] : undefined);
    const storeUri = string(storeInfo?.StoreUri);
    const storeAuth = string(storeInfo?.Auth);
    const sessionKey = string(uploadAddress?.SessionKey);
    const uploadHost = string(Array.isArray(uploadAddress?.UploadHosts) ? uploadAddress.UploadHosts[0] : undefined);
    if (!storeUri || !storeAuth || !sessionKey || !uploadHost || !/^[a-z0-9.-]+(?::\d+)?$/i.test(uploadHost))
        throw uploadError('豆包没有返回有效的图片上传地址。', 'IMAGE_UPLOAD_FAILED', 502);

    const uploadResponse = await client.fetcher('https://' + uploadHost + '/upload/v1/' + storeUri, {
        method: 'POST', redirect: 'error', signal, body: bytes,
        headers: {
            accept: '*/*', authorization: storeAuth, referer: DOUBAO_ORIGIN + '/', 'user-agent': client.session.userAgent,
            'content-type': 'application/octet-stream', 'content-disposition': 'attachment;filename="undefined"',
            'content-crc32': crc32(bytes).toString(16).padStart(8, '0'),
        },
    });
    if (!uploadResponse.ok) {
        try { await uploadResponse.body?.cancel?.(); } catch { /* Ignore response cleanup failure. */ }
        throw uploadError('豆包图片二进制上传失败（HTTP ' + uploadResponse.status + '）。');
    }
    try { await uploadResponse.body?.cancel?.(); } catch { /* Ignore response cleanup failure. */ }

    const commitPayload = JSON.stringify({ SessionKey: sessionKey });
    const commitUrl = DOUBAO_ORIGIN + PATHS.top + '?' + new URLSearchParams({
        Action: 'CommitImageUpload', Version: '2018-08-01', ServiceId: serviceId,
    }).toString();
    const commitAuth = awsAuthorization('POST', commitUrl, accessKey, secretKey, sessionToken, commitPayload, ['x-amz-content-sha256', 'x-amz-date', 'x-amz-security-token']);
    const commitResponse = await client.fetcher(commitUrl, {
        method: 'POST', redirect: 'error', signal, body: commitPayload,
        headers: {
            accept: 'application/json', referer: DOUBAO_ORIGIN + '/chat/', 'user-agent': client.session.userAgent,
            'content-type': 'application/json', authorization: commitAuth.authorization,
            'x-amz-content-sha256': commitAuth.payloadHash, 'x-amz-date': commitAuth.amzDate, 'x-amz-security-token': sessionToken,
        },
    });
    const commitBody = await readJson(client, commitResponse, '完成上传');
    const commitResult = record(commitBody?.Result);
    const pluginResult = record(Array.isArray(commitResult?.PluginResult) ? commitResult.PluginResult[0] : undefined);
    const numeric = value => typeof value === 'number' && Number.isFinite(value) ? value : undefined;
    const width = numeric(pluginResult?.ImageWidth) ?? inspected.width;
    const height = numeric(pluginResult?.ImageHeight) ?? inspected.height;
    const finalFormat = string(pluginResult?.ImageFormat) ?? format;
    const fileKey = string(pluginResult?.ImageUri) ?? storeUri;

    const identifier = randomUUID();
    await client.json(PATHS.preHandle, {
        uplink_entity: {
            entity_type: 2,
            entity_content: {
                file: { file_name: fileName, key: fileKey, md5, file_type: 2, image: { key: fileKey }, size: bytes.length },
                image: { key: fileKey },
            },
            identifier,
        },
        bot_id: DEFAULT_BOT_ID,
        local_message_id: randomUUID(),
    }, signal);

    return { identifier, fileName, fileKey, width, height, format: finalFormat, bytes: bytes.length, md5 };
}
