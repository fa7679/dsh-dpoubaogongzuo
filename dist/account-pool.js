/** Opt-in request-scoped routing; automatic selection never changes the saved active account. */
import { DoubaoError } from './doubao/client.js';
function reason(error) {
    if (!(error instanceof DoubaoError))
        return undefined;
    return error.code === 'QUOTA_EXHAUSTED' ? 'insufficient' : error.code === 'ACCOUNT_RATE_LIMITED' ? 'rate_limited' : undefined;
}
export function createAccountPool(options) {
    const now = options.now ?? Date.now, blocked = new Map();
    let lastSwitch = null;
    return {
        get lastSwitch() { return lastSwitch ? { ...lastSwitch } : null; },
        clear(id) { if (id)
            blocked.delete(id);
        else
            blocked.clear(); },
        bind(signal) {
            const snapshot = structuredClone(options.snapshot()), accounts = snapshot.accounts;
            const active = accounts.find(a => a.id === snapshot.activeAccountId) ?? accounts[0];
            const selected = accounts.filter(a => snapshot.accountPoolIds.includes(a.id)), enabled = snapshot.autoSwitch === true, used = new Set();
            let bound, resolved = false;
            const available = (account) => !used.has(account.id) && (blocked.get(account.id)?.until ?? 0) <= now();
            const remember = (error) => { if (signal?.aborted || !enabled || !bound)
                return undefined; const why = reason(error); if (why)
                blocked.set(bound.id, { until: now() + 60_000, reason: why }); return why; };
            const select = (account, why) => {
                signal?.throwIfAborted();
                const fromId = bound?.id ?? active?.id ?? null;
                used.add(account.id);
                bound = account;
                resolved = true;
                if (why && fromId !== account.id) {
                    lastSwitch = { fromId, toId: account.id, reason: why, at: now() };
                    try {
                        options.onSwitch?.({ ...lastSwitch });
                    }
                    catch { /* History cannot break an already selected account. */ }
                }
                return structuredClone(account);
            };
            return {
                resolve() {
                    signal?.throwIfAborted();
                    if (resolved)
                        return bound ? structuredClone(bound) : undefined;
                    if (!enabled) {
                        resolved = true;
                        return active ? select(active) : undefined;
                    }
                    if (!selected.length)
                        throw new DoubaoError('账号池尚未选择账号，请勾选参与账号或关闭自动切换。', 'ACCOUNT_POOL_EMPTY', 400);
                    const preferred = selected.find(a => a.id === active?.id), first = preferred && available(preferred) ? preferred : selected.find(available);
                    if (!first)
                        throw new DoubaoError('暂时没有可用的入池账号，请检查额度或稍后重试。', 'ACCOUNT_POOL_UNAVAILABLE', 429);
                    return select(first, first.id !== active?.id ? (preferred ? blocked.get(preferred.id)?.reason : 'selection') ?? 'selection' : undefined);
                },
                next(error) {
                    if (signal?.aborted || !enabled || !bound)
                        return undefined;
                    const why = remember(error);
                    if (!why)
                        return undefined;
                    const next = selected.find(available);
                    return next ? select(next, why) : undefined;
                },
                recordFailure(error) { remember(error); },
            };
        },
    };
}
//# sourceMappingURL=account-pool.js.map