import type { DoubaoSessionSecret, ModelConfig, QuotaSummary, SessionIdentity } from '../types.js';
import { type CheckinResult } from './protocol.js';
import { type EmulatedToolCall, type InboundTool } from './tools.js';
export declare class DoubaoError extends Error {
    readonly code: string;
    readonly status?: number | undefined;
    readonly upstreamCode?: number | undefined;
    constructor(message: string, code: string, status?: number | undefined, upstreamCode?: number | undefined);
}
export type CheckinPhase = 'activity' | 'claim' | 'verification';
/** Fixed request context only; never include request URLs or upstream response text. */
export declare class CheckinRequestError extends DoubaoError {
    readonly phase: CheckinPhase;
    readonly httpStatus?: number | undefined;
    constructor(error: DoubaoError, phase: CheckinPhase, httpStatus?: number | undefined);
}
export interface WorkChatOptions {
    model: ModelConfig;
    reasoningEffort?: string;
    declaredTools?: readonly InboundTool[];
    signal?: AbortSignal;
    /** Internal replay barrier: upstream accepted the task or began a local command. */
    onProgress?: () => void;
}
export interface WorkStreamEvent {
    text?: string;
    reasoning?: string;
    conversationId?: string;
    toolCalls?: EmulatedToolCall[];
    /** The remote command was acknowledged as handed off, not reported executed. */
    handoff?: boolean;
    done?: boolean;
}
interface ClientOptions {
    session: DoubaoSessionSecret;
    fetch?: typeof globalThis.fetch;
    timeoutMs?: number;
}
export declare class DoubaoClient {
    private readonly session;
    private readonly fetcher;
    private readonly timeoutMs;
    private readonly cookies;
    private readonly clientEnvId;
    private blocked;
    constructor(options: ClientOptions);
    private lifecycle;
    private safe;
    private failure;
    private upstream;
    private query;
    private absorb;
    /** Read only a small JSON error envelope; HTML and arbitrary upstream text stay private. */
    private errorEnvelope;
    private request;
    private json;
    private readonly;
    getIdentity(): Promise<SessionIdentity>;
    listModels(): Promise<ModelConfig[]>;
    getQuota(): Promise<QuotaSummary>;
    /** Claims only an explicit daily task offered to this account, without creating a chat. */
    checkin(signal?: AbortSignal): Promise<CheckinResult>;
    /** This intentionally makes one real, billable work-mode generation. */
    testModel(model: ModelConfig): Promise<{
        latencyMs: number;
    }>;
    /** Only private bookkeeping under .sessions is ever written by this plugin. */
    private bookkeeping;
    private localResponder;
    streamWorkChat(prompt: string, options: WorkChatOptions): AsyncGenerator<WorkStreamEvent>;
}
export {};
