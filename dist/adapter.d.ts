import type { Account, ModelConfig } from './types.js';
import { DoubaoClient } from './doubao/client.js';
import { type InboundTool } from './doubao/tools.js';
import { LlmAdapterBase } from './protocol/host.js';
export declare const PROVIDER_ID = "doubao";
export declare const PROVIDER_NAME = "\u8C46\u5305\u5DE5\u4F5C \u00B7 Doubao Work";
interface Block {
    type: string;
    text?: string;
    id?: string;
    name?: string;
    arguments?: string;
    [key: string]: unknown;
}
interface Message {
    role: string;
    content: Block[] | string;
    toolCallId?: string;
    source?: {
        callId?: string;
    };
}
interface Tool {
    name: string;
    description?: string;
    parameters?: unknown;
}
export interface GenerateOptions {
    model: string;
    messages?: Message[];
    system?: string;
    maxTokens?: number;
    temperature?: number;
    stop?: string[];
    tools?: Tool[];
    reasoningEffort?: string;
    signal?: AbortSignal;
}
export type HostChunk = {
    type: 'block-start';
    index: number;
    blockType: string;
} | {
    type: 'text-delta' | 'reasoning-delta';
    index: number;
    text: string;
} | {
    type: 'tool-call-delta';
    index: number;
    id: string;
    name?: string;
    argumentsDelta: string;
} | {
    type: 'block-end';
    index: number;
    block: Block;
} | {
    type: 'finish';
    reason: {
        kind: string;
        failure?: {
            message: string;
            code: string;
            status?: number;
        };
    };
};
export interface AccountPoolBinding {
    resolve: () => Account | undefined;
    /** Record the failed account and select an untried member from this request's snapshot. */
    next: (error: unknown) => Account | undefined;
    recordFailure?: (error: unknown) => void;
}
export interface AdapterDeps {
    getAccount: () => Account | undefined;
    getModels: () => ModelConfig[];
    bindAccountPool?: (signal?: AbortSignal) => AccountPoolBinding;
    getSelectionRevision?: () => number;
    /** Select a different account only for an explicit failure before upstream progress. */
    switchAccount?: (failed: Account, attemptedIds: ReadonlySet<string>, error: unknown, expectedRevision?: number) => Account | undefined;
    attachments?: () => unknown;
    onError?: (error: unknown, account?: Account) => void;
    createClient?: (account: Account) => DoubaoClient;
}
/** Tool call/result pairings are explicitly replayed; fresh upstream threads never mix accounts. */
export declare function buildWorkPrompt(options: GenerateOptions, tools: readonly InboundTool[]): string;
export declare class DoubaoAdapter extends LlmAdapterBase {
    private readonly deps;
    private readonly clients;
    constructor(deps: AdapterDeps);
    providerInfo(provider: string): object;
    /** The adapter owns narrowly guarded account failover; the Host must never replay work. */
    providerRetryPolicy(): object;
    imageRequestPricing(): undefined;
    imageRequestTarget(_provider: string, _model: string, image: {
        width: number;
        height: number;
        bytes: number;
    }): object;
    listModels(provider: string): Promise<Record<string, unknown>[]>;
    resolveModel(provider: string, id: string, signal?: AbortSignal): Promise<Record<string, unknown>>;
    prepareCall(provider: string, id: string, signal?: AbortSignal): Promise<{
        model: Record<string, unknown>;
        stream: (options: GenerateOptions) => AsyncGenerator<HostChunk>;
    }>;
    stream(options: GenerateOptions): AsyncGenerator<HostChunk>;
    private client;
    private reportFailure;
    private failureChunk;
    private run;
    private runAttempt;
}
export declare function createDoubaoAdapter(deps: AdapterDeps): DoubaoAdapter;
export {};
