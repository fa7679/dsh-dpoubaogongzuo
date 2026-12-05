import type { AccountBackup, ModelConfig, DoubaoSessionSecret } from './types.js';
export declare const ACCOUNT_IMPORT_MAX_BYTES: number;
export declare const ACCOUNT_BACKUP_FORMAT = "dsh-dpoubaogongzuo.accounts";
export declare class InputError extends Error {
    readonly status = 400;
    readonly code = "INVALID_INPUT";
}
export declare function object(value: unknown): Record<string, unknown>;
export declare function text(value: unknown, name: string, max?: number): string;
export declare function validateSession(value: unknown): DoubaoSessionSecret;
export declare function validateAccountBackup(value: unknown): AccountBackup;
export declare function validateModels(value: unknown): ModelConfig[];
