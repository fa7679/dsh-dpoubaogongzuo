/** Optional host dependency; standalone tests never need the Harness installed. */
export class FallbackLlmAdapter {
    providerInfo(provider) { return { id: provider, name: provider }; }
    providerRetryPolicy() { return undefined; }
    imageRequestPricing() { return undefined; }
    imageRequestTarget(_provider, _model, image) {
        return { width: image.width, height: image.height, maxBytes: image.bytes };
    }
    async listModels(_provider) { return []; }
    async resolveModel(provider, model) { return { provider, id: model, name: model }; }
    prepareCall() { throw new Error('prepareCall must be implemented'); }
}
const packageName = '@deepseek-ai/dsh-llm';
let base = FallbackLlmAdapter;
let attribution = () => ({
    'user-agent': 'deepseek-harness (+https://github.com/deepseek-ai/deepseek-harness) dsh-dpoubaogongzuo/1.0.0',
});
try {
    const host = await import(packageName);
    if (typeof host.LlmAdapter === 'function')
        base = host.LlmAdapter;
    if (typeof host.attributionHeaders === 'function')
        attribution = host.attributionHeaders;
}
catch (error) {
    // Only absent optional packages may use the fallback; a broken installed host must surface.
    const failure = error;
    if ((failure.code !== 'ERR_MODULE_NOT_FOUND' && failure.code !== 'MODULE_NOT_FOUND')
        || !failure.message?.includes(packageName))
        throw error;
}
export const LlmAdapterBase = base;
export const hostAttributionHeaders = () => attribution();
//# sourceMappingURL=host.js.map