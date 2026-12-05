import z from '@deepseek-ai/schemastery';
import { createDoubaoAdapter } from './adapter.js';
import { DockService, ROUTE_PREFIX } from './service.js';
import { handleHttp, ROUTES } from './http.js';
export const name = 'dsh-dpoubaogongzuo';
export const inject = ['llm'];
export const Config = z.object({ enabled: z.boolean().default(true).description('启用豆包模型服务') });
export function apply(ctx, config = {}) {
    if (config.enabled === false)
        return;
    const service = new DockService({ onModelsUpdated: () => { ctx.emit('llm/models-updated', 'doubao'); } });
    const adapter = createDoubaoAdapter({ getAccount: service.getAccount, getModels: service.getModels, bindAccountPool: service.bindAccountPool, attachments: () => ctx.get('attachments'), onError: (error, account) => { try {
            if (account)
                service.reportAccountError(account, error);
        }
        catch { /* Status persistence must not replace the original error. */ } try {
            service.recordRequestError(error, account);
        }
        catch { /* Never replace a generation error with a logging error. */ } } });
    const settingsNs = ctx.fiber?.entry?.options?.id || name;
    ctx.effect(() => ctx.llm.registerAdapter(['doubao'], adapter), 'doubao: native adapter');
    ctx.effect(() => ctx.llm.registerConfigurableProviders([{ provider: 'doubao', displayName: '豆包工作 · Doubao Work', settingsNs, settingsPath: [], declared: false }]), 'doubao: provider directory');
    ctx.effect(() => ctx.llm.registerModelDiscovery(settingsNs, async () => service.getModels().map(m => ({ id: m.id, name: m.name, contextWindow: m.contextWindow, maxTokens: m.maxTokens, inputModalities: m.images ? ['text', 'image'] : ['text'] }))), 'doubao: model discovery');
    ctx.effect(() => () => service.dispose(), 'doubao: login lifecycle');
    ctx.inject(['webServer', 'connection'], webCtx => {
        for (const path of ROUTES)
            webCtx.effect(() => webCtx.webServer.register({ kind: 'exact', path: ROUTE_PREFIX + path, handler: (req, res) => {
                    const rejection = webCtx.connection.requestRejection(req);
                    if (rejection !== undefined) {
                        res.statusCode = rejection;
                        res.end();
                        return;
                    }
                    void handleHttp(service, req, res);
                } }), `doubao: ${path}`);
    });
}
//# sourceMappingURL=index.js.map