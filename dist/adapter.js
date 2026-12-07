/** Native Harness adapter for the Doubao subscription account's Work mode. */
import { createHash, randomUUID } from 'node:crypto';
import { conversationKey, DoubaoClient, DoubaoError } from './doubao/client.js';
import { inspectImageBytes } from './doubao/image-upload.js';
import { buildToolContract, createVisibleFilter, parseToolCalls, sanitizeVisible } from './doubao/tools.js';
import { LlmAdapterBase } from './protocol/host.js';
export const PROVIDER_ID = 'doubao';
export const PROVIDER_NAME = '豆包工作 · Doubao Work';
function flatten(content) {
    const text = typeof content === 'string' ? content : content.filter(block => block.type === 'text').map(block => block.text ?? '').join('');
    // DSH injects its own tool catalog and reminders as user text. Replaying them into a model that
    // has no native tool channel teaches it to imitate XML instead of using the doubao-tool fence.
    return text.replace(SYSTEM_REMINDER, '').trim();
}
const SYSTEM_REMINDER = /<system-reminder>[\s\S]*?<\/system-reminder>/gi;
const IMAGE_FORMATS = { 'image/png': 'png', 'image/jpeg': 'jpeg', 'image/jpg': 'jpeg', 'image/webp': 'webp', 'image/gif': 'gif' };

function imageName(value, format) {
    const text = String(value ?? '').trim().split(/[?#]/)[0].split(/[\\/]/).at(-1) ?? '';
    let name;
    try { name = decodeURIComponent(text); } catch { name = text; }
    name = name.replace(/[\u0000-\u001f<>:"|?*]/g, '_').slice(0, 120);
    return name || 'image-' + randomUUID().slice(0, 8) + '.' + (format || 'png');
}

function decodeDataUrl(value) {
    const match = /^data:([^;,]*)(;base64)?,(.*)$/is.exec(value);
    if (!match)
        return undefined;
    const mimeType = match[1] || 'image/png';
    const payload = match[3];
    const bytes = match[2] ? Buffer.from(payload.replace(/\s/g, ''), 'base64') : Buffer.from(decodeURIComponent(payload), 'utf8');
    return { bytes, mimeType };
}

function imageBytes(block, signal) {
    const raw = block?.data ?? block?.image_url?.url ?? block?.url;
    if (typeof raw !== 'string' || !raw)
        throw new DoubaoError('图片内容无效。', 'INVALID_IMAGE', 422);
    if (/^data:/i.test(raw)) {
        const decoded = decodeDataUrl(raw);
        if (!decoded)
            throw new DoubaoError('图片 data URL 格式无效。', 'INVALID_IMAGE', 422);
        return Promise.resolve(decoded);
    }
    if (/^https?:\/\//i.test(raw)) {
        return Promise.resolve((async () => {
            const response = await (globalThis.fetch)(raw, { signal, redirect: 'error' });
            if (!response.ok)
                throw new DoubaoError('图片 URL 下载失败（HTTP ' + response.status + '）。', 'INVALID_IMAGE', 422);
            const declared = Number(response.headers.get('content-length'));
            if (Number.isFinite(declared) && declared > 10 * 1024 * 1024)
                throw new DoubaoError('单张图片不能超过 10 MiB。', 'IMAGE_TOO_LARGE', 413);
            const bytes = Buffer.from(await response.arrayBuffer());
            if (bytes.length > 10 * 1024 * 1024)
                throw new DoubaoError('单张图片不能超过 10 MiB。', 'IMAGE_TOO_LARGE', 413);
            return { bytes, mimeType: response.headers.get('content-type') ?? '', name: imageName(new URL(raw).pathname, 'png') };
        })());
    }
    if (/^[A-Za-z0-9+/=\r\n]+$/.test(raw)) {
        const bytes = Buffer.from(raw.replace(/\s/g, ''), 'base64');
        if (bytes.length)
            return Promise.resolve({ bytes, mimeType: block.mimeType ?? '' });
    }
    throw new DoubaoError('仅支持 data URL、base64 或 http(s) 图片。', 'INVALID_IMAGE', 422);
}

export async function collectImages(options) {
    const blocks = [];
    for (const candidate of Array.isArray(options?.images) ? options.images : []) {
        if (candidate?.identifier && candidate?.fileKey)
            blocks.push(candidate);
        else if (candidate && (candidate.type === 'image' || candidate.type === 'image_url'))
            blocks.push(candidate);
    }
    for (const message of options?.messages ?? []) {
        if (message?.role && message.role !== 'user')
            continue;
        if (Array.isArray(message?.content))
            blocks.push(...message.content.filter(block => block?.type === 'image' || block?.type === 'image_url'));
    }
    if (blocks.length > 4)
        throw new DoubaoError('每次最多发送 4 张图片。', 'IMAGE_TOO_MANY', 413);
    const images = [];
    for (const block of blocks) {
        if (block?.identifier && block?.fileKey) {
            images.push(block);
            continue;
        }
        const decoded = await imageBytes(block, options?.signal);
        if (decoded.bytes.length > 10 * 1024 * 1024)
            throw new DoubaoError('单张图片不能超过 10 MiB。', 'IMAGE_TOO_LARGE', 413);
        const inspected = inspectImageBytes(decoded.bytes);
        const mimeType = String(decoded.mimeType ?? block.mimeType ?? '').split(';')[0].trim().toLowerCase();
        const format = String(block.format ?? inspected.format ?? IMAGE_FORMATS[mimeType] ?? '').replace(/^\./, '').toLowerCase() || 'png';
        images.push({
            bytes: decoded.bytes, mimeType, format,
            fileName: imageName(block.name ?? decoded.name, format),
            width: inspected.width, height: inspected.height,
            md5: createHash('md5').update(decoded.bytes).digest('hex'),
        });
    }
    return images;
}
/** Tool call/result pairings are explicitly replayed; fresh upstream threads never mix accounts. */
export function buildWorkPrompt(options, tools) {
    const lines = [];
    if (options.system)
        lines.push(`[system] ${options.system}`);
    for (const message of options.messages ?? []) {
        options.signal?.throwIfAborted();
        const text = flatten(message.content);
        if (message.role === 'tool') {
            lines.push(`[tool result ${message.toolCallId ?? message.source?.callId ?? ''}] ${text}`);
        }
        else if (message.role === 'assistant') {
            const calls = Array.isArray(message.content) ? message.content.filter(block => block.type === 'tool-call').map(block => {
                let args = block.arguments ?? '{}';
                try {
                    args = JSON.parse(String(args));
                }
                catch { /* Preserve historical error as data. */ }
                return '```doubao-tool\n' + JSON.stringify({ name: block.name, arguments: args }) + '\n```';
            }).join('\n') : '';
            // A bad turn kept in history teaches the next turn to repeat it.
            const said = sanitizeVisible(text, '');
            if (said || calls)
                lines.push(`[assistant] ${[said, calls].filter(Boolean).join('\n')}`);
        }
        else if (['system', 'developer', 'user'].includes(message.role) && text) {
            lines.push(`[${message.role}] ${text}`);
        }
    }
    const contract = buildToolContract(tools);
    const workspaceRule = tools.length
        ? '\n\n当前真实工作区由 Harness 工具管理；豆包本地运行时只保存临时任务元数据，不是真实项目。对用户文件的读取、编辑、命令执行必须输出上述 doubao-tool 调用，等待 [tool result] 后继续。不要直接使用本地运行时中的项目副本。'
        : '\n\n本轮未声明 Harness 工作区工具。请仅回答问题，不要声称已修改用户文件或执行命令。';
    const suffix = contract + workspaceRule;
    return fitLines(lines, Math.max(20000, PROMPT_CHAR_BUDGET - suffix.length)) + suffix;
}
/** Doubao Work rejects a flattened prompt above 262144 characters with 710020202; keep a margin for the tool contract. */
const PROMPT_CHAR_BUDGET = 240000;
const TRUNCATION_NOTICE = '[context limit] 较早的对话内容因超出豆包工作模式单次输入上限（约 26 万字符）已被省略，以下是最近的部分。';
function fitLines(lines, budget) {
    const body = lines.join('\n\n');
    if (body.length <= budget)
        return body;
    const head = lines.length && lines[0].startsWith('[system] ') ? lines[0] : undefined;
    const start = head ? 1 : 0;
    const availableStart = budget - (head ? head.length + 2 : 0) - TRUNCATION_NOTICE.length - 2;
    let available = availableStart;
    const kept = [];
    for (let index = lines.length - 1; index >= start; index -= 1) {
        const line = lines[index];
        const cost = line.length + 2;
        if (cost > available) {
            if (!kept.length) {
                const room = Math.max(0, available - 40);
                kept.unshift(line.slice(0, room) + '\u2026[本条已截断]');
            }
            break;
        }
        kept.unshift(line);
        available -= cost;
    }
    // Never replay a tool result whose assistant call line was dropped above.
    while (kept.length && kept[0].startsWith('[tool result '))
        kept.shift();
    return [head, TRUNCATION_NOTICE, ...kept].filter(Boolean).join('\n\n');
}
function modelInfo(provider, model) {
    const levels = model.reasoningLevels?.length ? model.reasoningLevels : [
        { id: '3', name: '低', level: 3 }, { id: '4', name: '中', level: 4 }, { id: '5', name: '高', level: 5 },
    ];
    return {
        provider, id: model.id, name: model.name, inputModalities: model.images ? ['text', 'image'] : ['text'],
        context: { contextWindow: model.contextWindow }, defaultMaxTokens: model.maxTokens,
        ...(model.badge ? { description: model.badge } : {}),
        ...(model.reasoning ? { reasoning: { efforts: levels.map(level => ({ id: level.id, name: level.name })), defaultEffort: levels.find(level => level.id === model.defaultReasoningEffort)?.id ?? levels.at(-1)?.id } } : {}),
    };
}
export class DoubaoAdapter extends LlmAdapterBase {
    deps;
    clients = new Map();
    constructor(deps) {
        super();
        this.deps = deps;
    }
    providerInfo(provider) { return { id: provider, name: PROVIDER_NAME }; }
    /** The adapter owns narrowly guarded account failover; the Host must never replay work. */
    providerRetryPolicy() {
        return { mode: 'normal', maxRetries: 2, retryableCodes: ['RISK_CHALLENGE', 'RATE_LIMIT', 'TRANSPORT', 'SERVER', 'TIMEOUT'], backoff: { initialDelayMs: 1000, maxDelayMs: 300000, jitterRatio: 0.2 } };
    }
    imageRequestPricing() { return undefined; }
    imageRequestTarget(_provider, _model, image) {
        return { width: image.width, height: image.height, maxBytes: image.bytes };
    }
    async listModels(provider) {
        return provider === PROVIDER_ID ? this.deps.getModels().filter(model => model.enabled && model.mode === 'work').map(model => ({
            ...modelInfo(provider, model),
            ...(model.badge ? { badge: { text: model.badge, tone: /新上线|限时优惠|小额免费/.test(model.badge) ? 'info' : 'neutral' } } : {}),
        })) : [];
    }
    async resolveModel(provider, id, signal) {
        signal?.throwIfAborted();
        if (provider !== PROVIDER_ID)
            throw new DoubaoError('豆包工作适配器不支持此提供方。', 'INVALID_PROVIDER', 422);
        const model = this.deps.getModels().find(item => item.id === id && item.mode === 'work');
        if (!model)
            throw new DoubaoError('工作模型不存在，请刷新豆包模型目录后重新选择。', 'UNKNOWN_MODEL', 422);
        return modelInfo(provider, model);
    }
    async prepareCall(provider, id, signal) {
        const resolved = await this.resolveModel(provider, id, signal);
        const configured = this.deps.getModels().find(model => model.id === id);
        const snapshot = configured ? structuredClone(configured) : undefined;
        return { model: resolved, stream: options => this.run({ ...options, model: id }, snapshot) };
    }
    stream(options) {
        const configured = this.deps.getModels().find(model => model.id === options.model);
        return this.run(options, configured ? structuredClone(configured) : undefined);
    }
    client(account) {
        const signature = `${account.id}:${createHash('sha256').update(JSON.stringify(account.session)).digest('hex')}`;
        const old = this.clients.get(signature);
        if (old)
            return old;
        this.clients.clear();
        const client = this.deps.createClient?.(account) ?? new DoubaoClient({ session: account.session });
        this.clients.set(signature, client);
        return client;
    }
    reportFailure(error, signal, account) {
        if (signal?.aborted || (error instanceof Error && error.name === 'AbortError'))
            return;
        try {
            void Promise.resolve(this.deps.onError?.(error, account ? structuredClone(account) : undefined)).catch(() => { });
        }
        catch { /* Diagnostics are best effort. */ }
    }
    failureChunk(error, signal) {
        const aborted = signal?.aborted || (error instanceof Error && error.name === 'AbortError');
        const retryAfterMs = !aborted && error instanceof DoubaoError && Number.isFinite(error.retryAfterMs) && error.retryAfterMs > 0 ? error.retryAfterMs : undefined;
        return { type: 'finish', reason: { kind: aborted ? 'aborted' : 'error', failure: {
                    message: aborted ? '请求已取消。' : error instanceof Error ? error.message : '豆包工作请求失败。',
                    code: aborted ? 'ABORTED' : error instanceof DoubaoError ? error.code : 'UNKNOWN',
                    ...(!aborted && error instanceof DoubaoError && error.status ? { status: error.status } : {}),
                    ...(retryAfterMs === undefined ? {} : { providerRetryAfterMs: retryAfterMs }),
                 } } };
    }

    async *run(options, model) {
        let current;
        let binding;
        let selectionRevision;
        try {
            options.signal?.throwIfAborted();
            binding = this.deps.bindAccountPool?.(options.signal);
            const selected = binding ? binding.resolve() : this.deps.getAccount();
            current = selected ? structuredClone(selected) : undefined;
            selectionRevision = binding ? undefined : this.deps.getSelectionRevision?.();
        }
        catch (error) {
            this.reportFailure(error, options.signal);
            yield this.failureChunk(error, options.signal);
            return;
        }
        const attemptedIds = new Set();
        for (;;) {
            if (current)
                attemptedIds.add(current.id);
            let failure;
            let terminal;
            let progressed = false;
            const progress = () => { progressed = true; };
            // A failed attempt fully settles its reader, task responder and temp directory
            // before the callback can bind another account.
            for await (const chunk of this.runAttempt(options, model, current, progress, error => { failure = error; })) {
                if (chunk.type === 'finish' && chunk.reason.kind === 'error')
                    terminal = chunk;
                else {
                    progress();
                    yield chunk;
                }
            }
            if (!terminal)
                return;
            const accountFailure = failure instanceof DoubaoError && ['QUOTA_EXHAUSTED', 'ACCOUNT_RATE_LIMITED'].includes(failure.code) && (failure.status === undefined || failure.status === 402 || failure.status === 429);
            let nextCalled = false;
            if (!progressed && accountFailure && current && !options.signal?.aborted && attemptedIds.size < 50) {
                try {
                    nextCalled = Boolean(binding);
                    const selected = binding ? binding.next(failure) : this.deps.switchAccount?.(structuredClone(current), new Set(attemptedIds), failure, selectionRevision);
                    if (selected && !attemptedIds.has(selected.id) && !options.signal?.aborted) {
                        const next = structuredClone(selected);
                        const revision = binding ? undefined : this.deps.getSelectionRevision?.();
                        if (!options.signal?.aborted) {
                            current = next;
                            selectionRevision = revision;
                            continue;
                        }
                    }
                }
                catch { /* An optional routing failure must preserve the original upstream error. */ }
            }
            if (!nextCalled && !options.signal?.aborted) {
                try {
                    binding?.recordFailure?.(failure);
                }
                catch { /* Pool diagnostics must not replace generation errors. */ }
            }
            this.reportFailure(failure, options.signal, current);
            yield options.signal?.aborted ? this.failureChunk(new DOMException('请求已取消。', 'AbortError'), options.signal) : terminal;
            return;
        }
    }
    async *runAttempt(options, model, current, progress, onFailure) {
        let nextIndex = 0;
        let textBlock;
        let reasoningBlock;
        const closeText = function* () {
            if (reasoningBlock)
                yield { type: 'block-end', index: reasoningBlock.index, block: { type: 'reasoning', text: reasoningBlock.text } };
            if (textBlock)
                yield { type: 'block-end', index: textBlock.index, block: { type: 'text', text: textBlock.text } };
        };
        const emitText = function* (text) {
            if (!text)
                return;
            if (!textBlock) {
                textBlock = { index: nextIndex++, text: '' };
                yield { type: 'block-start', index: textBlock.index, blockType: 'text' };
            }
            textBlock.text += text;
            yield { type: 'text-delta', index: textBlock.index, text };
        };
        try {
            options.signal?.throwIfAborted();
            if (!current)
                throw new DoubaoError('请先在豆包工作登录豆包账号。', 'MISSING_CREDENTIAL', 401);
            if (!model || model.mode !== 'work')
                throw new DoubaoError('请选择已配置的豆包工作模型。', 'UNKNOWN_MODEL', 422);
            const client = this.client(structuredClone(current));
            const tools = model.tools ? (options.tools ?? []).map(tool => ({ type: 'function', function: {
                    name: tool.name, description: tool.description ?? '', parameters: typeof tool.parameters === 'object' && tool.parameters !== null ? tool.parameters : { type: 'object', properties: {} },
                } })) : [];
            const prompt = buildWorkPrompt(options, tools);
            const images = await collectImages(options);
            let pendingText = '';
            let fenceSeen = false;
            let ended = false;
            let localCalls = [];
            const visible = createVisibleFilter();
            // The Host passes its session id through every call; reuse one upstream conversation per session.
            const key = options.sessionId ? conversationKey(String(options.sessionId), current, model.id) : undefined;
            for await (const event of client.streamWorkChat(prompt, { model, reasoningEffort: options.reasoningEffort ?? model.defaultReasoningEffort, declaredTools: tools, signal: options.signal, onProgress: progress, conversationKey: key, images })) {
                options.signal?.throwIfAborted();
                if (event.text || event.reasoning || event.conversationId || event.toolCalls?.length || event.handoff || event.done)
                    progress();
                if (event.reasoning) {
                    if (!reasoningBlock) {
                        reasoningBlock = { index: nextIndex++, text: '' };
                        yield { type: 'block-start', index: reasoningBlock.index, blockType: 'reasoning' };
                    }
                    reasoningBlock.text += event.reasoning;
                    yield { type: 'reasoning-delta', index: reasoningBlock.index, text: event.reasoning };
                }
                if (event.text) {
                    if (!tools.length)
                        yield* emitText(visible.push(event.text));
                    else {
                        pendingText += event.text;
                        if (!fenceSeen) {
                            const fence = pendingText.indexOf('```');
                            if (fence >= 0) {
                                yield* emitText(visible.push(pendingText.slice(0, fence)));
                                pendingText = pendingText.slice(fence);
                                fenceSeen = true;
                            }
                            else if (pendingText.length > 2) {
                                yield* emitText(visible.push(pendingText.slice(0, -2)));
                                pendingText = pendingText.slice(-2);
                            }
                        }
                    }
                }
                if (event.toolCalls)
                    localCalls = event.toolCalls;
                if (event.handoff && event.toolCalls?.length)
                    ended = true;
                if (event.done)
                    ended = true;
            }
            if (!ended)
                throw new DoubaoError('工作响应未完成，未执行模型提出的工具调用。', 'STREAM_CLOSED', 502);
            const parsed = tools.length ? parseToolCalls(pendingText, tools, () => `doubao-${randomUUID()}`) : { text: '', calls: [], rejectedCalls: false };
            yield* emitText(visible.push(parsed.text));
            yield* emitText(visible.flush());
            if (parsed.rejectedCalls && !parsed.calls.length && !localCalls.length)
                throw new DoubaoError('模型提出的工具未在本轮声明，或参数不符合声明，调用未执行。', 'INVALID_TOOL_CALL', 422);
            // Native local-command handoff wins to avoid executing the same action twice.
            const calls = localCalls.length ? localCalls : parsed.calls;
            yield* closeText();
            for (const call of calls) {
                const index = nextIndex++;
                yield { type: 'block-start', index, blockType: 'tool-call' };
                yield { type: 'tool-call-delta', index, id: call.id, name: call.name, argumentsDelta: call.arguments };
                yield { type: 'block-end', index, block: { type: 'tool-call', id: call.id, name: call.name, arguments: call.arguments } };
            }
            yield { type: 'finish', reason: { kind: calls.length ? 'tool-calls' : 'stop' } };
        }
        catch (error) {
            onFailure(error);
            yield* closeText();
            yield this.failureChunk(error, options.signal);
        }
    }
}
export function createDoubaoAdapter(deps) { return new DoubaoAdapter(deps); }
//# sourceMappingURL=adapter.js.map