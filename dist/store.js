import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, chmodSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { text, validateSession, validateModels, object, InputError } from './validation.js';
export function configDirectory(env = process.env) { return env.DOUBAO_DOCK_HOME || join(env.APPDATA || env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'dsh-dpoubaogongzuo'); }
const ACTIVITY_LOG_MAX_BYTES = 1024 * 1024;
function empty() { return { version: 2, accounts: [], activeAccountId: null, autoSwitch: false, accountPoolIds: [], models: [], activities: [], health: {}, quota: {}, autoCheckin: false, checkins: {} }; }
export class DockStore {
    directory;
    data;
    file;
    constructor(directory = configDirectory()) {
        this.directory = directory;
        this.file = join(directory, 'state.json');
        this.data = empty();
        if (existsSync(this.file)) {
            try {
                if (statSync(this.file).size > 4_000_000)
                    throw Error();
                const raw = object(JSON.parse(readFileSync(this.file, 'utf8')));
                if (raw.version !== 2 || !Array.isArray(raw.accounts) || raw.accounts.length > 50)
                    throw Error();
                const accounts = raw.accounts.map(row => { const a = object(row); if (!['browser', 'manual', 'local'].includes(String(a.source)))
                    throw Error(); return { id: text(a.id, '账号ID'), label: text(a.label, '账号名称', 80), session: validateSession(a.session), source: a.source, createdAt: text(a.createdAt, '创建时间'), identity: readIdentity(a.identity) }; });
                if (new Set(accounts.map(a => a.id)).size !== accounts.length)
                    throw Error();
                this.data = { ...empty(), accounts, models: validateModels(raw.models), activeAccountId: accounts.some(a => a.id === raw.activeAccountId) ? raw.activeAccountId : accounts[0]?.id ?? null };
                this.data.accountPoolIds = Array.isArray(raw.accountPoolIds) ? [...new Set(raw.accountPoolIds.filter((id) => typeof id === 'string' && accounts.some(account => account.id === id)))] : [];
                this.data.autoSwitch = raw.autoSwitch === true && this.data.accountPoolIds.length > 0;
                this.data.autoCheckin = raw.autoCheckin === true;
                if (raw.health && typeof raw.health === 'object' && !Array.isArray(raw.health))
                    for (const account of accounts) {
                        const health = readHealth(raw.health[account.id]);
                        if (health)
                            this.data.health[account.id] = health;
                    }
                if (raw.quota && typeof raw.quota === 'object' && !Array.isArray(raw.quota))
                    for (const account of accounts) {
                        const quota = readQuota(raw.quota[account.id]);
                        if (quota)
                            this.data.quota[account.id] = quota;
                    }
                if (raw.checkins && typeof raw.checkins === 'object' && !Array.isArray(raw.checkins))
                    for (const account of accounts) {
                        const status = readCheckin(raw.checkins[account.id]);
                        if (status)
                            this.data.checkins[account.id] = status;
                    }
                if (Array.isArray(raw.activities))
                    this.data.activities = boundedActivities(raw.activities.slice(0, 200).flatMap(row => { const activity = readActivity(row); return activity ? [activity] : []; }));
            }
            catch {
                throw new Error('豆包工作配置无法读取。为保护原数据，已停止加载；请备份并检查 state.json 后重试。');
            }
        }
    }
    snapshot() { return structuredClone(this.data); }
    mutate(update) {
        const draft = this.snapshot(), result = update(draft);
        const serialized = JSON.stringify(draft, null, 2) + '\n';
        if (Buffer.byteLength(serialized, 'utf8') > 4_000_000)
            throw new InputError('本机账号配置超过 4 MB 上限，请减少账号或请求身份参数后重试');
        mkdirSync(this.directory, { recursive: true, mode: 0o700 });
        chmodSync(this.directory, 0o700);
        const tmp = join(this.directory, `.state-${randomUUID()}.tmp`);
        try {
            writeFileSync(tmp, serialized, { mode: 0o600, flag: 'wx' });
            chmodSync(tmp, 0o600);
            renameSync(tmp, this.file);
            this.data = draft;
            return result;
        }
        finally {
            try {
                rmSync(tmp, { force: true });
            }
            catch { /* A cleanup failure cannot turn a committed atomic replacement into a failed write. */ }
        }
    }
    publicAccounts() { return this.data.accounts.map(({ session: _session, ...account }) => ({ ...account, sessionHint: '已保存', health: this.data.health[account.id], quota: this.data.quota[account.id], checkin: this.data.checkins[account.id] })); }
    account(id) { const account = this.data.accounts.find(a => a.id === (id ?? this.data.activeAccountId)); return account ? structuredClone(account) : undefined; }
    saveSession(session, identity, label, source) {
        const secret = validateSession(session), safeIdentity = readIdentity(identity);
        const existing = safeIdentity?.userId ? this.data.accounts.find(a => a.identity?.userId === safeIdentity.userId) : undefined;
        const id = existing?.id ?? randomUUID(), accountLabel = text(label || existing?.label || safeIdentity?.nickname?.slice(0, 80) || '豆包工作账号', '账号名称', 80);
        this.mutate(d => { if (!existing && d.accounts.length >= 50)
            throw new InputError('最多保存 50 个账号'); const a = { id, label: accountLabel, session: secret, identity: safeIdentity, source, createdAt: existing?.createdAt ?? new Date().toISOString() }; if (existing)
            d.accounts[d.accounts.findIndex(x => x.id === id)] = a;
        else
            d.accounts.push(a); if (!existing)
            d.activeAccountId = id; delete d.health[id]; delete d.quota[id]; if (!['success', 'already'].includes(d.checkins[id]?.status))
            delete d.checkins[id]; });
        return { id, updated: Boolean(existing) };
    }
    importAccounts(entries) {
        const unique = new Map();
        for (const entry of entries) {
            const identity = readIdentity(entry.identity), userId = text(identity?.userId, '已验证用户ID', 200);
            unique.set(userId, { label: text(entry.label, '账号名称', 80), session: validateSession(entry.session), identity: { ...identity, userId } });
        }
        if (!unique.size)
            return { added: 0, updated: 0, changedSessionIds: [] };
        return this.mutate(d => {
            const added = [...unique.keys()].filter(userId => !d.accounts.some(account => account.identity?.userId === userId)).length;
            if (d.accounts.length + added > 50)
                throw new InputError('导入后将超过最多 50 个账号的上限，请先移除部分账号');
            const active = d.activeAccountId, hadAccounts = d.accounts.length > 0, changedSessionIds = [];
            for (const entry of unique.values()) {
                const existing = d.accounts.find(account => account.identity?.userId === entry.identity.userId);
                const id = existing?.id ?? randomUUID();
                if (existing && JSON.stringify(existing.session) !== JSON.stringify(entry.session))
                    changedSessionIds.push(id);
                const account = { id, label: entry.label, session: entry.session, identity: entry.identity, source: 'manual', createdAt: existing?.createdAt ?? new Date().toISOString() };
                if (existing)
                    d.accounts[d.accounts.findIndex(row => row.id === id)] = account;
                else
                    d.accounts.push(account);
                delete d.health[id];
                delete d.quota[id];
                if (!['success', 'already'].includes(d.checkins[id]?.status))
                    delete d.checkins[id];
            }
            d.activeAccountId = hadAccounts ? active : d.accounts[0]?.id ?? null;
            return { added, updated: unique.size - added, changedSessionIds };
        });
    }
    rename(id, label) { const value = text(label, '账号名称', 80); this.mutate(d => { const a = d.accounts.find(a => a.id === id); if (!a)
        throw new InputError('账号不存在'); a.label = value; }); }
    activity(action, status, metadata) {
        const activity = readActivity({ id: randomUUID(), time: new Date().toISOString(), action, status }, metadata);
        if (!activity)
            return;
        this.mutate(d => { d.activities = boundedActivities([activity, ...d.activities]); });
    }
}
function boundedActivities(activities) {
    const result = [];
    let bytes = Buffer.byteLength('{\n  "activities": [\n  ]\n}\n', 'utf8');
    for (const activity of activities.slice(0, 200)) {
        const serialized = JSON.stringify(activity, null, 2);
        // Each record gains four indentation spaces per line inside state.activities.
        // Reserve a comma and newline for every entry, including the last one.
        const size = Buffer.byteLength(serialized, 'utf8') + 4 * serialized.split('\n').length + 2;
        if (bytes + size > ACTIVITY_LOG_MAX_BYTES)
            break;
        bytes += size;
        result.push(activity);
    }
    return result;
}
const ACTIVITY_TEXT_LIMITS = { title: 160, detail: 500, accountId: 200, accountLabel: 80, modelName: 100, errorCode: 80, suggestion: 500, fromId: 200, toId: 200, fromLabel: 80, toLabel: 80, switchReason: 300, requestResult: 500 };
const ACTIVITY_ITEM_TEXT_LIMITS = { id: 200, accountId: 200, accountLabel: 80, detail: 500, errorCode: 80, suggestion: 500 };
function activityText(value, max) {
    if (typeof value !== 'string' || /[\u0000-\u001f\u007f-\u009f]/.test(value))
        return undefined;
    const result = value.trim();
    return result && result.length <= max ? result : undefined;
}
function activityEnum(value, allowed) { return typeof value === 'string' && allowed.includes(value) ? value : undefined; }
function activityNumber(value) { return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined; }
function activityObject(value) { return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined; }
function readActivityItem(value) {
    const row = activityObject(value);
    if (!row)
        return undefined;
    const outcome = activityEnum(row.outcome, ['success', 'already', 'unavailable', 'error']);
    if (!outcome)
        return undefined;
    const result = { outcome };
    for (const key of Object.keys(ACTIVITY_ITEM_TEXT_LIMITS)) {
        const text = activityText(row[key], ACTIVITY_ITEM_TEXT_LIMITS[key]);
        if (text !== undefined && (key !== 'errorCode' || /^[A-Z_0-9]{1,80}$/.test(text)))
            result[key] = text;
    }
    const reward = activityNumber(row.reward);
    if (outcome === 'success' && reward !== undefined)
        result.reward = reward;
    return result;
}
function readActivityMetadata(value) {
    const row = activityObject(value), result = {};
    if (!row)
        return result;
    for (const key of Object.keys(ACTIVITY_TEXT_LIMITS)) {
        const text = activityText(row[key], ACTIVITY_TEXT_LIMITS[key]);
        if (text !== undefined && (key !== 'errorCode' || /^[A-Z_0-9]{1,80}$/.test(text)))
            result[key] = text;
    }
    const category = activityEnum(row.category, ['checkin', 'account', 'model', 'quota', 'connection']);
    const outcome = activityEnum(row.outcome, ['success', 'error', 'partial', 'info']);
    const source = activityEnum(row.source, ['manual', 'auto']);
    if (category)
        result.category = category;
    if (outcome)
        result.outcome = outcome;
    if (source)
        result.source = source;
    if (row.followup === 'model')
        result.followup = 'model';
    for (const key of ['durationMs', 'reward']) {
        const value = activityNumber(row[key]);
        if (value !== undefined)
            result[key] = value;
    }
    if (typeof row.repeatCount === 'number' && Number.isSafeInteger(row.repeatCount) && row.repeatCount >= 1)
        result.repeatCount = row.repeatCount;
    if (Array.isArray(row.items))
        result.items = row.items.slice(0, 50).flatMap(item => { const parsed = readActivityItem(item); return parsed ? [parsed] : []; });
    return result;
}
function readActivity(value, metadata = value) {
    try {
        const row = activityObject(value);
        if (!row)
            return undefined;
        const id = activityText(row.id, 200), time = activityText(row.time, 64), action = activityText(row.action, 80), status = activityEnum(row.status, ['success', 'error']);
        if (!id || !time || !Number.isFinite(Date.parse(time)) || !action || !/^(account|models|connection|login|quota|system|checkin)\.[a-z]+$/.test(action) || !status)
            return undefined;
        return { id, time: new Date(time).toISOString(), action, status, ...readActivityMetadata(metadata) };
    }
    catch {
        return undefined;
    }
}
function readHealth(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return undefined;
    const row = value;
    if (typeof row.state !== 'string' || !['available', 'credentials', 'rate_limited', 'network', 'error', 'unknown'].includes(row.state) || typeof row.checkedAt !== 'string' || !Number.isFinite(Date.parse(row.checkedAt)))
        return undefined;
    return { state: row.state, checkedAt: new Date(row.checkedAt).toISOString(),
        ...(typeof row.latencyMs === 'number' && Number.isFinite(row.latencyMs) && row.latencyMs >= 0 ? { latencyMs: row.latencyMs } : {}),
        ...(typeof row.message === 'string' && row.message.length <= 500 ? { message: row.message } : {}) };
}
function readQuota(value) {
    const row = activityObject(value);
    if (!row || !Array.isArray(row.windows) || typeof row.updatedAt !== 'string' || !Number.isFinite(Date.parse(row.updatedAt)))
        return undefined;
    const result = { windows: [], updatedAt: new Date(row.updatedAt).toISOString() };
    const planName = activityText(row.planName, 200);
    if (planName !== undefined)
        result.planName = planName;
    for (const key of ['available', 'expiringSoon']) {
        const amount = activityNumber(row[key]);
        if (amount !== undefined)
            result[key] = amount;
    }
    for (const rawWindow of row.windows.slice(0, 200)) {
        const window = activityObject(rawWindow), name = activityText(window?.name, 200);
        if (!window || name === undefined)
            continue;
        const parsed = { name };
        for (const key of ['remaining', 'used', 'total']) {
            const amount = activityNumber(window[key]);
            if (amount !== undefined)
                parsed[key] = amount;
        }
        const unit = activityText(window.unit, 40);
        if (unit !== undefined)
            parsed.unit = unit;
        if (typeof window.resetAt === 'string' && Number.isFinite(Date.parse(window.resetAt)))
            parsed.resetAt = new Date(window.resetAt).toISOString();
        result.windows.push(parsed);
    }
    return result;
}
function readCheckin(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return undefined;
    const row = value;
    if (typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !Number.isFinite(Date.parse(row.date)) || new Date(row.date).toISOString().slice(0, 10) !== row.date)
        return undefined;
    if (typeof row.checkedAt !== 'string' || !Number.isFinite(Date.parse(row.checkedAt)) || !['success', 'already', 'unavailable', 'error'].includes(String(row.status)))
        return undefined;
    return { date: row.date, checkedAt: new Date(row.checkedAt).toISOString(), status: row.status,
        ...(typeof row.message === 'string' && row.message.length <= 500 ? { message: row.message } : {}),
        ...(typeof row.reward === 'number' && Number.isFinite(row.reward) && row.reward >= 0 ? { reward: row.reward } : {}),
        ...(Number.isSafeInteger(row.attempts) && Number(row.attempts) >= 1 ? { attempts: Number(row.attempts) } : {}),
        ...(typeof row.code === 'string' && /^[A-Z_0-9]{1,80}$/.test(row.code) ? { code: row.code } : {}) };
}
function readIdentity(value) {
    if (value === undefined)
        return undefined;
    const raw = object(value), result = {};
    if (typeof raw.userId === 'string')
        result.userId = text(raw.userId, '用户ID', 200);
    if (typeof raw.nickname === 'string' && raw.nickname.trim())
        result.nickname = text(raw.nickname, '昵称', 100);
    if (typeof raw.avatarUrl === 'string' && raw.avatarUrl.startsWith('https://'))
        result.avatarUrl = text(raw.avatarUrl, '头像地址', 2048);
    return result;
}
//# sourceMappingURL=store.js.map