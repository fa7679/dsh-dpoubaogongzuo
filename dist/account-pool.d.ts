import type { Account } from './types.js';
export type AccountSwitchReason = 'selection' | 'insufficient' | 'rate_limited';
export interface AccountSwitch {
    fromId: string | null;
    toId: string;
    reason: AccountSwitchReason;
    at: number;
}
export interface AccountPoolBinding {
    resolve(): Account | undefined;
    next(error: unknown): Account | undefined;
    recordFailure(error: unknown): void;
}
interface PoolSnapshot {
    accounts: Account[];
    activeAccountId: string | null;
    autoSwitch: boolean;
    accountPoolIds: string[];
}
interface PoolOptions {
    snapshot: () => PoolSnapshot;
    onSwitch?: (change: AccountSwitch) => void;
    now?: () => number;
}
export declare function createAccountPool(options: PoolOptions): {
    readonly lastSwitch: {
        fromId: string | null;
        toId: string;
        reason: AccountSwitchReason;
        at: number;
    } | null;
    clear(id?: string): void;
    bind(signal?: AbortSignal): AccountPoolBinding;
};
export {};
