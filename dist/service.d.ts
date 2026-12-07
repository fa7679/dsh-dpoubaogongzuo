import { DockStore } from './store.js';
import { BrowserLoginManager, type BrowserLoginOptions } from './auth.js';
import { DoubaoClient } from './doubao/client.js';
import { checkinWithBrowser } from './doubao/browser-checkin.js';
import type { Account, ModelConfig, QuotaSummary } from './types.js';
export declare const VERSION = "1.0.1-beta.4";
export declare const ROUTE_PREFIX = "/plugins/dsh-dpoubaogongzuo";
export declare const CHECKIN_TIMEZONE = "Asia/Shanghai";
export declare const ACCOUNT_CHECK_INTERVAL_MS: number;
export declare function checkinDate(now?: number): string;
export declare class HttpError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(status: number, message: string, code?: string);
}
export declare function publicError(error: unknown): {
    status: number;
    error: string;
    code: string;
};
export interface ServiceOptions {
    store?: DockStore;
    onModelsUpdated?: () => void;
    createClient?: (account: Account) => DoubaoClient;
    createLogin?: (options: BrowserLoginOptions) => BrowserLoginManager;
    preview?: boolean;
    /** @internal Browser transport injection for deterministic offline tests. */
    checkinBrowser?: typeof checkinWithBrowser;
    /** @internal Use an injected client for offline check-in tests; never read from host config. */
    checkinForTests?: boolean;
}
export declare class DockService {
    private readonly options;
    readonly store: DockStore;
    readonly login: BrowserLoginManager;
    private disposed;
    private readonly accountPool;
    private pendingLabel;
    private sessionSource;
    private accountImportPending;
    private readonly accountCheckPending;
    private readonly accountAuthFailures;
    private readonly checkinPending;
    private readonly recordedCheckinClaims;
    private readonly checkinEnabled;
    private readonly checkinClientForTests;
    private checkinTimer;
    private checkinBrowserRun;
    private checkinGeneration;
    private autoCheckinRun;
    constructor(options?: ServiceOptions);
    private startAutoCheckin;
    getAccount: () => Account | undefined;
    getModels: () => ModelConfig[];
    bindAccountPool: (signal?: AbortSignal) => import("./account-pool.js").AccountPoolBinding;
    private client;
    private requireAccount;
    private record;
    private accountActivity;
    private recordError;
    /** Record only the public error and the account actually used by the failed request. */
    recordRequestError(error: unknown, account?: Account): void;
    private recordBatch;
    private recordCheckinResults;
    private assertLoginIdle;
    private notify;
    state(): {
        preview?: boolean | undefined;
        ok: boolean;
        version: string;
        provider: string;
        accounts: import("./types.js").PublicAccount[];
        activeAccountId: string | null;
        autoSwitch: boolean;
        accountPoolIds: string[];
        lastAccountSwitch: {
            fromId: string | null;
            toId: string;
            reason: import("./account-pool.js").AccountSwitchReason;
            at: number;
        } | null;
        models: ModelConfig[];
        activities: import("./types.js").Activity[];
        quotas: Record<string, QuotaSummary>;
        checkinEnabled: boolean;
        autoCheckin: boolean;
        checkinTimezone: string;
        configDir: string;
        login: import("./auth.js").LoginStatus;
    };
    diagnostics(): {
        ok: boolean;
        report: {
            plugin: string;
            version: string;
            provider: string;
            connection: string;
            runtime: string;
            platform: NodeJS.Platform;
            accountCount: number;
            autoSwitch: boolean;
            accountPoolCount: number;
            credentialSource: string;
            modelCount: number;
            enabledModelCount: number;
            catalogSource: ("manual" | "remote" | "fallback")[];
            loginState: import("./auth.js").LoginState;
            storage: string;
            toolExecution: string;
            preview: boolean;
        };
    };
    private exportAccounts;
    private importAccounts;
    dispose(): Promise<void>;
    private refreshModels;
    private sameSession;
    reportAccountError(account: Account, error: unknown): void;
    private quota;
    private currentQuota;
    private refreshAllQuotas;
    private assertCheckinSession;
    private assertCheckinEnabled;
    private checkinAccount;
    private performBrowserCheckin;
    private performCheckin;
    private checkinBatch;
    /** Run at startup, after login/enabling, and once per minute while the plugin lives. */
    runAutoCheckin(): Promise<void>;
    private checkinAll;
    private checkAccount;
    private performAccountCheck;
    dispatch(method: string, path: string, body?: unknown): Promise<Record<string, unknown>>;
}
