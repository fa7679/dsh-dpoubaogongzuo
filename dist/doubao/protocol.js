/**
 * Doubao work protocol, adapted from dsh-connect-doubao.
 * Copyright (c) 2026 Wahwayhale. MIT, see THIRD_PARTY_NOTICES.md.
 * No credentials, private device IDs, or local desktop databases are embedded.
 */
import { randomUUID } from 'node:crypto';
import { hostname } from 'node:os';
import { DEFAULT_CONTEXT_WINDOW } from '../model-context.js';
export const DOUBAO_ORIGIN = 'https://www.doubao.com';
export const DEFAULT_BOT_ID = '7338286299411103781';
export const PATHS = {
    chat: '/chat/completion', identity: '/passport/account/info/v2/',
    prepareUpload: '/alice/resource/prepare_upload', top: '/top/v1', preHandle: '/alice/message/pre_handle_v2_without_conv',
    models: '/alice/slot/action_bar_v3/brief_list',
    quota: '/alice/commerce/sale/subscription/quota/summary/',
    campaign: '/alice/ug/campaign/v3/detail/', checkin: '/alice/ug/campaign/landing/checkin',
    ack: '/alice/office/tool_local/msg/ack', upload: '/alice/office/tool_local/upload_command_result',
    complete: '/alice/office/tool_local/msg/complete',
};
// The PC campaign's task is discovered before any claim; this is not proof of eligibility.
export const DAILY_CHECKIN_GROUP = 'pc_incentive_task_mvp_v3';
export function record(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
}
export const string = (value) => typeof value === 'string' && value.length > 0 ? value : undefined;
export function number(value) {
    if (typeof value === 'string' && /^[\d,]+(?:\.\d+)?$/.test(value))
        value = Number(value.replaceAll(',', ''));
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}
/** A missing task is meaningful only in a well-formed reply for the requested campaign. */
export function parseDailyCheckin(payload) {
    const data = record(record(payload)?.data);
    if (!data || !Array.isArray(data.tasks) || data.tasks.some(task => !record(task)))
        throw new Error('豆包签到活动响应缺少有效任务列表。');
    const group = string(data.campaign_group_code) ?? string(data.campaign_code);
    if (group !== DAILY_CHECKIN_GROUP)
        throw new Error('豆包签到活动响应未确认当前活动。');
    const task = data.tasks.map(record).find(row => row?.campaign_code === 'daily_signin' || row?.task_kind === 'daily_signin');
    if (!task)
        return undefined;
    const scene = string(task.campaign_group_code) ?? group;
    const daily = record(task.daily_checkin);
    if (scene !== group || !daily || typeof daily.checked_in_today !== 'boolean')
        throw new Error('豆包签到任务状态尚未确认。');
    const reward = number(record(daily.reward)?.reward_amount);
    return { scene, checkedInToday: daily.checked_in_today, ...(reward !== undefined ? { reward } : {}), rewardFailed: number(daily.reward_status) === 4 };
}
/** Only the upstream's explicit acknowledgement proves a successful claim. */
export function parseCheckinResult(payload) {
    const data = record(record(payload)?.data);
    if (!data || data.checked_in !== true)
        throw new Error('豆包未确认签到完成。');
    if (number(data.reward_status) === 4)
        throw new Error('豆包已记录签到，但签到奖励发放失败。');
    const reward = number(data.reward_amount);
    return { status: data.idempotent === true ? 'already' : 'success', ...(reward !== undefined ? { reward } : {}) };
}
/** IDs are deliberately strings. Only models explicitly grouped as work are offered. */
export function parseModels(payload) {
    const data = record(record(payload)?.data);
    const entries = Array.isArray(data?.entry_list) ? data.entry_list : [];
    const rows = [];
    const seen = new Set();
    for (const rawEntry of entries) {
        const entry = record(rawEntry);
        const active = record(entry?.active_switch_conf);
        const menu = record(active?.menu_conf_v2);
        const modelList = record(menu?.model_list);
        const legacy = record(active?.menu_conf);
        const items = modelList?.item_list ?? legacy?.item_list;
        if (!Array.isArray(items))
            continue;
        for (const raw of items) {
            const item = record(raw);
            const id = string(item?.model_item_key);
            const name = string(item?.name);
            if (!item || !id || !name || !/^[\w-]{1,200}$/.test(id) || seen.has(id))
                continue;
            if (String(item.default_mode) !== '3' && !name.startsWith('工作任务'))
                continue;
            if (id === '4' || /即将下线|已下线/.test(name))
                continue;
            seen.add(id);
            const options = record(item.reasoning_effort_config)?.option_list;
            const levels = Array.isArray(options) ? options.flatMap((rawOption) => {
                const option = record(rawOption);
                const level = number(option?.level);
                const label = string(option?.name);
                return level === undefined || !label || !Number.isSafeInteger(level) ? [] : [{ id: String(level), name: label, level }];
            }) : [];
            const tags = [...new Set(Array.isArray(item.tag_list) ? item.tag_list.flatMap(tag => {
                    const label = string(record(tag)?.text)?.trim();
                    return label ? [label] : [];
                }) : [])];
            rows.push({
                id, modelItemKey: id, name, enabled: false, mode: 'work', source: 'remote',
                // Only claim reasoning when the live menu provides its supported effort ladder.
                contextWindow: DEFAULT_CONTEXT_WINDOW, maxTokens: 8192, images: false, reasoning: levels.length > 0, tools: true, thinking: levels.length > 0 ? 'enabled' : 'disabled',
                ...(tags.length ? { badge: tags.join(' · ') } : {}),
                ...(levels.length ? { reasoningLevels: levels.filter((level, index) => levels.findIndex(l => l.level === level.level) === index) } : {}),
            });
        }
    }
    return rows;
}
/** Quota amounts stay unknown when the server supplies neither amounts nor percentage. */
export function parseQuota(payload) {
    const data = record(record(payload)?.data);
    if (!data)
        throw new Error('额度响应缺少数据。');
    const windows = [];
    const now = Date.now();
    let available;
    let expiringSoon;
    for (const sectionKey of ['window_limit_section', 'enterprise_window_limit_section', 'incentive_quota_section']) {
        const section = record(data[sectionKey]);
        const groups = Array.isArray(section?.window_limit_groups) ? section.window_limit_groups : [];
        for (const rawGroup of groups) {
            const group = record(rawGroup);
            for (const rawWindow of Array.isArray(group?.window_limits) ? group.window_limits : []) {
                const limit = record(rawWindow);
                if (!limit)
                    continue;
                const type = number(limit.window_type);
                const name = string(group?.feature_group_name) ?? { 1: '5 小时额度', 2: '每周额度', 3: '活动赠送额度', 4: '套餐积分' }[type ?? 0] ?? '可用额度';
                const total = number(limit.total_amount);
                const used = number(limit.used_amount);
                const percent = number(limit.used_percent);
                const end = number(limit.end_time);
                const actualAmounts = total !== undefined && used !== undefined;
                // Rolling usage windows constrain the same credits; adding them double-counts.
                if (actualAmounts && (type === 3 || type === 4))
                    available = (available ?? 0) + Math.max(0, total - used);
                // Only explicit incentive windows with a real point balance can contribute.
                // Percentage windows and subscription credits are not reported as expiring points.
                if (sectionKey === 'incentive_quota_section' && type === 3 && actualAmounts && end !== undefined) {
                    const endMs = end < 1e12 ? end * 1000 : end;
                    const remaining = Math.max(0, total - used);
                    if (endMs > now && endMs <= now + 7 * 24 * 60 * 60 * 1000)
                        expiringSoon = (expiringSoon ?? 0) + remaining;
                }
                windows.push({
                    name,
                    ...(actualAmounts ? { total, used, remaining: Math.max(0, total - used), unit: '积分' }
                        : percent !== undefined ? { total: 100, used: Math.min(percent, 100), remaining: Math.max(0, 100 - percent), unit: '%' } : {}),
                    ...(end && end > 0 ? { resetAt: new Date(end < 1e12 ? end * 1000 : end).toISOString() } : {}),
                });
            }
        }
    }
    const subscription = record(record(data.current_subscription)?.display);
    return {
        ...(string(subscription?.short_name) ?? string(subscription?.product_name) ? { planName: string(subscription?.short_name) ?? string(subscription?.product_name) } : {}),
        ...(available !== undefined ? { available } : {}),
        ...(expiringSoon !== undefined ? { expiringSoon } : {}),
        windows, updatedAt: new Date().toISOString(),
    };
}
/** Mirror the actual work-mode request shape, with this plugin's own private runtime. */
export function buildWorkBody(prompt, options) {
    const model = options.model;
    const levels = model.reasoningLevels ?? [{ id: '3', name: '低', level: 3 }, { id: '4', name: '中', level: 4 }, { id: '5', name: '高', level: 5 }];
    const named = { low: 3, medium: 4, mid: 4, high: 5, xhigh: 6, max: 7 };
    const requestedEffort = options.reasoningEffort ?? model.defaultReasoningEffort;
    const selected = levels.find(level => level.id === requestedEffort)
        ?? (requestedEffort ? levels.find(level => level.level === named[requestedEffort]) : undefined)
        ?? levels.at(-1);
    const effort = selected?.level ?? 5;
    const localMessageId = randomUUID();
    const taskParam = {
        thread_local_message_id: [localMessageId],
        client_option: {
            shared_folder_path: [options.runtimeRoot], enable_sandbox: true,
            os: process.platform === 'win32' ? 'Windows' : process.platform, client_env_id: options.clientEnvId,
            sandbox_id: `route-${randomUUID()}`, workspace: options.runtimeRoot,
            agent_workspace: { agent_workspace: options.runtimeRoot, local_skill_paths: [] },
            // Remote planning is allowed; all real user-workspace operations still require Harness tools.
            sandbox_auth_type: 2,
        },
        runtime_type: 2, need_modify_conversation: false,
        agent_task_param: { runtime_type: 2, device_name: hostname(), workspace: options.runtimeRoot, local_device_id: options.deviceId, local_app_id: options.aid, sandbox_auth_type: 2 },
        agent_task_param_change: { runtime_changed: false, device_changed: false, sandbox_auth_type_changed: false },
        task_input_json: JSON.stringify({ text: prompt, files: [], skills: [] }),
    };
    const modelItemKey = model.modelItemKey;
    // Reusing one upstream conversation per Harness session stops the work client from
    // minting a fresh sidebar conversation on every single turn.
    const resume = options.conversation && options.conversation.conversationId ? options.conversation : undefined;
    const images = Array.isArray(options.images) ? options.images : [];
    const contentBlock = images.map(image => ({
        block_type: 10052, block_id: randomUUID(), parent_id: '', meta_info: [], extra_info: {}, append_fields: [],
        content: { attachment_block: { attachments: [{
                    type: 1, identifier: image.identifier,
                    image: { name: image.fileName, uri: image.fileKey, image_ori: { url: '', width: image.width, height: image.height, format: image.format, url_formats: {} } },
                    parse_state: 0, review_state: 1, upload_status: 1, progress: 100, src: '',
                }] }, pc_event_block: '' },
    }));
    contentBlock.push({
        block_type: 10000, block_id: randomUUID(), parent_id: '', meta_info: [], append_fields: [],
        content: { text_block: { text: prompt, icon_url: '', icon_url_dark: '', summary: '' }, pc_event_block: '' },
    });
    return {
        messages: [{ local_message_id: localMessageId, message_status: 0, content_block: contentBlock }],
        option: {
            send_message_scene: '', create_time_ms: Date.now(), collect_id: '', is_audio: false,
            answer_with_suggest: false, agent_mode: 1, tts_switch: false, need_deep_think: model.reasoning && model.thinking !== 'disabled' ? 10001 : 0,
            click_clear_context: false, from_suggest: false, is_regen: false, is_replace: false,
            is_from_click_option: false, is_from_click_softlink: false, disable_sse_cache: false,
            select_text_action: '', is_select_text: false, resend_for_regen: false, scene_type: 0,
            unique_key: randomUUID(), start_seq: 0, need_create_conversation: !resume,
            ...(resume ? {} : { conversation_init_option: { need_ack_conversation: true } }), conversation_mode: 2,
            ...(resume ? {} : { conversation_init_ext: { model_item_key: modelItemKey, reasoning_effort: String(effort), mode_id: '3' } }),
            regen_query_id: [], edit_query_id: [], regen_instruction: '', no_replace_for_regen: false,
            message_from: 0, shared_app_name: '', shared_app_id: '',
            sse_recv_event_options: { support_chunk_delta: true }, support_lazy_fetch_stream: true,
            is_ai_playground: false, is_old_user: true, general_task_param: taskParam,
            recovery_option: { is_recovery: false, req_create_time_sec: Math.floor(Date.now() / 1000), append_sse_event_scene: 0 },
            message_storage_type: 0, related_deleted_message_ids: {}, connector_info_list: [],
            model_config: {
                model_item_key: modelItemKey, reasoning_effort: effort,
                model_extra_params: { input_token_limit: '256k', ...(modelItemKey === 'seed-lite-7b' ? { reasoning_effort: { 3: 'low', 4: 'mid', 5: 'high' }[effort] ?? String(effort) } : {}) },
            },
            aggregate_params: {
                mention_skill_list: '[]', mention_plugin_list: '[]', mention_ext: '[{}]', conversation_mode: '2',
                mode_id: '3', model_item_key: modelItemKey, agent_mode: '1', reasoning_effort: String(effort), provider_id: '',
            },
        },
        client_meta: { local_conversation_id: `local_${randomUUID()}`, conversation_id: resume?.conversationId ?? '', bot_id: DEFAULT_BOT_ID, last_section_id: resume?.sectionId ?? '', last_message_index: resume?.messageIndex ?? null, local_permissions: [] },
        user_context: [],
        ext: {
            agent_mode: '1', use_deep_think: String(model.reasoning && model.thinking !== 'disabled' ? 10001 : 0), sub_conv_firstmet_type: '1',
            general_task_param: JSON.stringify(taskParam), collection_id: '', is_finish: '1',
            ...(resume ? {} : { conversation_init_option: JSON.stringify({ need_ack_conversation: true }) }), commerce_credit_config_enable: '0',
        },
    };
}
export function parseFrames(buffer) {
    const frames = [];
    let rest = buffer;
    for (;;) {
        const separator = /\r?\n\r?\n/.exec(rest);
        if (!separator)
            return { frames, rest };
        const block = rest.slice(0, separator.index);
        rest = rest.slice(separator.index + separator[0].length);
        const frame = { data: '' };
        const data = [];
        for (const line of block.split(/\r?\n/)) {
            if (!line || line.startsWith(':'))
                continue;
            const colon = line.indexOf(':');
            const field = colon < 0 ? line : line.slice(0, colon);
            const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
            if (field === 'event')
                frame.event = value;
            else if (field === 'id')
                frame.id = value;
            else if (field === 'data')
                data.push(value);
        }
        frame.data = data.join('\n');
        if (frame.event || frame.data)
            frames.push(frame);
    }
}
export function blockState() { return { thinkingIds: new Set(), titles: new Set(), summaries: new Map() }; }
const PLACEHOLDER = /^(?:正在思考(?:中)?|思考中|已(?:完成)?(?:深度)?思考(?:\s*[（(].*[)）])?|深度思考(?:中)?|思考完成|正在(?:生成图片|生图)|已完成(?:图片生成|生图)|thinking|thought)(?:[.。…]+)?$/i;
/** Harvest only text-block / chunk-delta shapes, never arbitrary tool commands or user prompts. */
export function collectText(node, state, depth = 0) {
    if (depth > 40)
        return { text: '', reasoning: '' };
    if (Array.isArray(node))
        return node.map(value => collectText(value, state, depth + 1)).reduce((out, value) => ({ text: out.text + value.text, reasoning: out.reasoning + value.reasoning }), { text: '', reasoning: '' });
    const item = record(node);
    if (!item)
        return { text: '', reasoning: '' };
    let text = '';
    let reasoning = '';
    if (typeof item.block_type === 'number') {
        const id = string(item.block_id);
        const parent = string(item.parent_id);
        if (item.block_type === 10040 && id)
            state.thinkingIds.add(id);
        const thinking = item.block_type === 10040 || Boolean(parent && state.thinkingIds.has(parent));
        if (thinking && id)
            state.thinkingIds.add(id);
        const content = record(item.content);
        const textBlock = record(content?.text_block);
        const thinkingBlock = record(content?.thinking_block);
        const value = string(textBlock?.text);
        const summary = string(textBlock?.summary);
        if (value) {
            if (thinking)
                reasoning += value;
            else
                text += value;
        }
        else if (thinking && summary && !PLACEHOLDER.test(summary.trim())) {
            const key = id ?? parent ?? '__summary__';
            const prior = state.summaries.get(key) ?? '';
            if (summary !== prior) {
                state.summaries.set(key, summary);
                reasoning += prior && summary.startsWith(prior) ? summary.slice(prior.length) : state.titles.has(summary) ? '' : summary;
                state.titles.add(summary);
            }
        }
        if (thinking && thinkingBlock && thinkingBlock.empty_disable_click !== true) {
            const title = [thinkingBlock.finish_title, thinkingBlock.unfold_streaming_title, thinkingBlock.streaming_title]
                .find(candidate => typeof candidate === 'string' && candidate.trim() && !PLACEHOLDER.test(candidate.trim()));
            if (typeof title === 'string' && !state.titles.has(title)) {
                state.titles.add(title);
                reasoning += `${reasoning ? '\n\n' : ''}${title}\n\n`;
            }
        }
        if (!thinking && textBlock)
            state.active = 'text';
        else if (thinking && item.is_finish !== true && (value || item.block_type !== 10040 || state.active === undefined))
            state.active = 'reasoning';
        // The text block above was already consumed; visit only nested block collections.
        for (const [key, child] of Object.entries(item)) {
            if (key === 'content') {
                for (const [contentKey, contentChild] of Object.entries(content ?? {}))
                    if (contentKey !== 'text_block' && contentKey !== 'thinking_block') {
                        const part = collectText(contentChild, state, depth + 1);
                        text += part.text;
                        reasoning += part.reasoning;
                    }
            }
            else if (typeof child === 'object' && child !== null) {
                const part = collectText(child, state, depth + 1);
                text += part.text;
                reasoning += part.reasoning;
            }
        }
    }
    else if (typeof item.text === 'string' && !('content_block' in item) && !('message' in item) && (typeof item.id === 'string' || depth === 0)) {
        const thinking = typeof item.id === 'string' ? state.thinkingIds.has(item.id) : state.active === 'reasoning';
        if (thinking)
            reasoning = item.text;
        else
            text = item.text;
    }
    else {
        for (const child of Object.values(item))
            if (typeof child === 'object' && child !== null) {
                const part = collectText(child, state, depth + 1);
                text += part.text;
                reasoning += part.reasoning;
            }
    }
    return { text, reasoning };
}
//# sourceMappingURL=protocol.js.map