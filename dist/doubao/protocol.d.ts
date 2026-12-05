import type { ModelConfig, QuotaSummary } from '../types.js';
export declare const DOUBAO_ORIGIN = "https://www.doubao.com";
export declare const DEFAULT_BOT_ID = "7338286299411103781";
export declare const PATHS: {
    readonly chat: "/chat/completion";
    readonly identity: "/passport/account/info/v2/";
    readonly models: "/alice/slot/action_bar_v3/brief_list";
    readonly quota: "/alice/commerce/sale/subscription/quota/summary/";
    readonly campaign: "/alice/ug/campaign/v3/detail/";
    readonly checkin: "/alice/ug/campaign/landing/checkin";
    readonly ack: "/alice/office/tool_local/msg/ack";
    readonly upload: "/alice/office/tool_local/upload_command_result";
    readonly complete: "/alice/office/tool_local/msg/complete";
};
export declare const DAILY_CHECKIN_GROUP = "pc_incentive_task_mvp_v3";
export declare function record(value: unknown): Record<string, unknown> | undefined;
export declare const string: (value: unknown) => string | undefined;
export declare function number(value: unknown): number | undefined;
export interface DailyCheckinTask {
    scene: string;
    checkedInToday: boolean;
    reward?: number;
    rewardFailed: boolean;
}
export interface CheckinResult {
    status: 'success' | 'already' | 'unavailable';
    reward?: number;
    message?: string;
}
/** A missing task is meaningful only in a well-formed reply for the requested campaign. */
export declare function parseDailyCheckin(payload: unknown): DailyCheckinTask | undefined;
/** Only the upstream's explicit acknowledgement proves a successful claim. */
export declare function parseCheckinResult(payload: unknown): CheckinResult;
/** IDs are deliberately strings. Only models explicitly grouped as work are offered. */
export declare function parseModels(payload: unknown): ModelConfig[];
/** Quota amounts stay unknown when the server supplies neither amounts nor percentage. */
export declare function parseQuota(payload: unknown): QuotaSummary;
export interface WorkBodyOptions {
    model: ModelConfig;
    reasoningEffort?: string;
    runtimeRoot: string;
    deviceId: string;
    aid: string;
    clientEnvId: string;
}
/** Mirror the actual work-mode request shape, with this plugin's own private runtime. */
export declare function buildWorkBody(prompt: string, options: WorkBodyOptions): Record<string, unknown>;
export interface DoubaoFrame {
    id?: string;
    event?: string;
    data: string;
}
export declare function parseFrames(buffer: string): {
    frames: DoubaoFrame[];
    rest: string;
};
export interface BlockState {
    thinkingIds: Set<string>;
    active?: 'text' | 'reasoning';
    titles: Set<string>;
    summaries: Map<string, string>;
}
export declare function blockState(): BlockState;
/** Harvest only text-block / chunk-delta shapes, never arbitrary tool commands or user prompts. */
export declare function collectText(node: unknown, state: BlockState, depth?: number): {
    text: string;
    reasoning: string;
};
