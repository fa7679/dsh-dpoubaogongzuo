/** Optional host dependency; standalone tests never need the Harness installed. */
export declare class FallbackLlmAdapter {
    providerInfo(provider: string): object;
    providerRetryPolicy(): unknown;
    imageRequestPricing(): unknown;
    imageRequestTarget(_provider: string, _model: string, image: {
        width: number;
        height: number;
        bytes: number;
    }): object;
    listModels(_provider: string): Promise<unknown[]>;
    resolveModel(provider: string, model: string): Promise<object>;
    prepareCall(): never;
}
export declare const LlmAdapterBase: new () => object;
export declare const hostAttributionHeaders: () => Record<string, string>;
