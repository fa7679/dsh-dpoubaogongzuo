import type { DockState, Account, PublicAccount, DoubaoSessionSecret, SessionIdentity, VerifiedAccountImport, ActivityMetadata } from './types.js';
export declare function configDirectory(env?: NodeJS.ProcessEnv): string;
export declare class DockStore {
    readonly directory: string;
    private data;
    readonly file: string;
    constructor(directory?: string);
    snapshot(): DockState;
    mutate<T>(update: (draft: DockState) => T): T;
    publicAccounts(): PublicAccount[];
    account(id?: string): Account | undefined;
    saveSession(session: DoubaoSessionSecret, identity: SessionIdentity, label: string | undefined, source: Account['source']): {
        id: string;
        updated: boolean;
    };
    importAccounts(entries: readonly VerifiedAccountImport[]): {
        added: number;
        updated: number;
        changedSessionIds: string[];
    };
    rename(id: string, label: unknown): void;
    activity(action: string, status: 'success' | 'error', metadata?: ActivityMetadata): void;
}
