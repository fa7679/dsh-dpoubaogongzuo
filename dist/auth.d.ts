/** Independent browser sign-in. This module never reads an existing browser/app profile. */
import { type ChildProcess } from 'node:child_process';
import type { DoubaoSessionSecret, SessionIdentity } from './types.js';
export declare const DOUBAO_LOGIN_URL = "https://www.doubao.com/chat/";
export declare const DOUBAO_ACCOUNT_URL = "https://www.doubao.com/passport/account/info/v2/?aid=497858&device_platform=web";
export type LoginState = 'idle' | 'starting' | 'waiting' | 'success' | 'cancelled' | 'error';
export interface LoginStatus {
    state: LoginState;
    message: string;
    startedAt?: string;
    expiresAt?: string;
    accountName?: string;
}
export type DoubaoIdentity = SessionIdentity;
export declare class AuthError extends Error {
    readonly code: string;
    readonly status: number;
    constructor(message: string, code: string, status?: number);
}
interface BrowserSnapshot {
    cookie: string;
    userAgent: string;
    referer?: string;
    secChUa?: string;
    query?: Record<string, string>;
    capturedAt: string;
}
export interface LoginBrowser {
    snapshot(signal: AbortSignal): Promise<BrowserSnapshot | undefined>;
    close(): Promise<void>;
    progress?(): string;
}
export interface BrowserLoginOptions {
    directory: string;
    onSession: (secret: DoubaoSessionSecret, identity: DoubaoIdentity) => void | Promise<void>;
    timeoutMs?: number;
    pollIntervalMs?: number;
    fetch?: typeof fetch;
    launch?: (options: {
        directory: string;
        signal: AbortSignal;
    }) => Promise<LoginBrowser>;
}
/** Only stable identity fields survive; signatures, tokens and arbitrary query values do not. */
export declare function sanitizeIdentityQuery(value: Record<string, unknown> | URLSearchParams): Record<string, string>;
/** Accept a Cookie header, never cURL text or another site's stored cookie database. */
export declare function parseCookieHeader(raw: unknown): string;
/** A successful JSON account response, rather than the presence of a cookie, proves sign-in. */
export declare function verifySession(secret: DoubaoSessionSecret, options?: {
    fetch?: typeof fetch;
    signal?: AbortSignal;
}): Promise<DoubaoIdentity>;
/** Start is user-triggered; public state contains no credential or browser-debug address. */
export declare class BrowserLoginManager {
    private readonly options;
    private current;
    private controller?;
    private browser?;
    private generation;
    private readonly timeoutMs;
    private readonly pollMs;
    constructor(options: BrowserLoginOptions);
    status(): LoginStatus;
    start(): LoginStatus;
    cancel(): Promise<LoginStatus>;
    importCookie(cookie: string, identity: {
        userAgent: string;
        referer?: string;
        secChUa?: string;
        query?: Record<string, string>;
    }): Promise<LoginStatus>;
    private run;
    private saveVerifiedSession;
    private saveFailureMessage;
}
export declare function browserCandidates(platform?: NodeJS.Platform, env?: NodeJS.ProcessEnv, home?: string): string[];
interface CdpFrame {
    id?: number;
    result?: Record<string, unknown>;
    error?: unknown;
    method?: string;
    sessionId?: string;
    params?: Record<string, unknown>;
}
export declare class CdpConnection {
    private next;
    private pending;
    readonly socket: WebSocket;
    onEvent?: (frame: CdpFrame) => void;
    private constructor();
    static connect(url: string, signal: AbortSignal): Promise<CdpConnection>;
    call(method: string, params?: Record<string, unknown>, sessionId?: string): Promise<Record<string, unknown>>;
    close(): void;
    private rejectPending;
}
/** Native launcher is called only by an explicit login action, never at module load. */
export declare function launchLoginBrowser(options: {
    directory: string;
    signal: AbortSignal;
}): Promise<LoginBrowser>;
export declare function terminateBrowser(child: ChildProcess): Promise<void>;
export {};
