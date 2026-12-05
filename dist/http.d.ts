import type { IncomingMessage, ServerResponse } from 'node:http';
import { DockService } from './service.js';
export declare function readBody(req: IncomingMessage, maxBytes?: number): Promise<unknown>;
export declare function handleHttp(service: DockService, req: IncomingMessage, res: ServerResponse): Promise<void>;
export declare const ROUTES: readonly ["/state", "/diagnostics", "/login/start", "/login/status", "/login/cancel", "/accounts/import", "/accounts/export", "/accounts/import-file", "/quota", "/quota/refresh", "/quotas/refresh", "/checkin", "/checkin/all", "/checkin/settings", "/accounts/save", "/accounts/activate", "/accounts/auto-switch", "/accounts/remove", "/accounts/check", "/models/save", "/models/discover", "/models/test", "/activities/clear"];
