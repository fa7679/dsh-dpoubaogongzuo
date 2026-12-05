import z from '@deepseek-ai/schemastery';
import type { IncomingMessage, ServerResponse } from 'node:http';
export declare const name = "dsh-dpoubaogongzuo";
export declare const inject: string[];
export declare const Config: z<Schemastery.ObjectS<NoInfer<{
    enabled: z<boolean, boolean, "defined">;
}>>, Schemastery.ObjectT<NoInfer<{
    enabled: z<boolean, boolean, "defined">;
}>>, "plain">;
interface HostContext {
    fiber?: {
        entry?: {
            options?: {
                id?: string;
            };
        };
    };
    llm: {
        registerAdapter(providers: string[], adapter: unknown): () => void;
        registerConfigurableProviders(providers: unknown[]): () => void;
        registerModelDiscovery(namespace: string, discover: () => Promise<unknown[]>): () => void;
    };
    effect(callback: () => unknown, label?: string): unknown;
    get(name: string): unknown;
    emit(event: string, provider: string): unknown;
    inject(services: string[], callback: (ctx: WebContext) => void): unknown;
}
interface WebContext {
    effect(callback: () => unknown, label?: string): unknown;
    connection: {
        requestRejection(req: IncomingMessage): 401 | 403 | undefined;
    };
    webServer: {
        register(route: {
            kind: 'exact';
            path: string;
            handler: (req: IncomingMessage, res: ServerResponse) => void;
        }): () => void;
    };
}
export declare function apply(ctx: HostContext, config?: {
    enabled?: boolean;
}): void;
export {};
