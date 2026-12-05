/**
 * Adapted from dsh-connect-doubao (https://github.com/Wahwayhale/dsh-connect-doubao).
 * Copyright (c) 2026 Wahwayhale. Licensed under MIT; see THIRD_PARTY_NOTICES.md.
 * The generated programs below are returned as declared Harness tool calls only;
 * this module performs no filesystem, process, or network operations.
 */
/**
 * Prompt-level tool calling for a provider that has no tool channel.
 *
 * WHY THIS EXISTS. Doubao's `/chat/completion` silently ignores an OpenAI-style
 * `tools` array — measured 2026-10-22: the request succeeded, the model used its
 * OWN server-side skills (a 「正在搜索」 block appeared) and never once referenced
 * the functions we declared. A bogus `model_item_key` is accepted the same way,
 * so this is not validation we can trigger: the field simply is not read.
 *
 * So the tools are carried in the only channel that IS read — the prompt text —
 * and the model's answer is parsed back into standard `tool_calls`. This is a
 * simulation, not a native tool channel. Parsed calls are restricted to tools
 * declared by the current DSH request; the Harness remains responsible for
 * workspace permissions and actual execution.
 *
 * WHAT WAS MEASURED (2026-11-02, scripts/tool-emul-probe.mjs):
 *   9 tool calls across 5 task rounds · 0 malformed JSON · 1 duplicate call
 *   5/5 rounds converged · ~11.5s per round
 * The failure mode is repetition (there is no native stop token), not
 * malformation — hence {@link dedupeCalls} and the caller's step budget.
 *
 * @module dsh-connect-doubao/tools
 */
/** One inbound OpenAI tool definition, as pi-ai sends it. */
export interface InboundTool {
    type?: string;
    function?: {
        name?: string;
        description?: string;
        parameters?: Record<string, unknown>;
    };
}
/** A tool call the model asked for. */
export interface EmulatedToolCall {
    id: string;
    name: string;
    /** JSON string, because that is the OpenAI wire shape. */
    arguments: string;
}
/** The fence the model is told to use, and that we parse back. */
export declare const TOOL_FENCE_LANGUAGE = "doubao-tool";
/**
 * Render the tool contract appended to the prompt.
 *
 * MEASURED, and the reason this reads like a rulebook rather than a suggestion
 * (2026-11-02, same task, same model, only the wording changed):
 *
 *   polite wording  → 0/2 tool calls, and the model answered 「已完成修改：…」
 *                     while touching nothing. That is the worst outcome
 *                     available: the user believes the file changed.
 *   hard wording    → 2/2 tool calls (read first, then edit).
 *
 * So the rules forbid the failure modes explicitly instead of implying them:
 * "never claim completion without a [tool result]", "do not paste code for the
 * user to apply themselves", and "your first reply must be a call". A simulation
 * has no protocol to fall back on — the prompt is the only enforcement there is,
 * and a soft prompt measurably produces the hallucination.
 */
export declare function buildToolContract(tools: readonly InboundTool[]): string;
/**
 * Split a model reply into tool calls and the text the user should see.
 *
 * The fence is REMOVED from the visible text: a tool call is not prose, and
 * leaving it in would show the user JSON they never asked to read.
 *
 * Malformed JSON inside a fence is dropped rather than thrown — the caller still
 * has the remaining text, and a hard failure here would turn a half-good answer
 * into an error.
 */
export declare function parseToolCalls(text: string, declaredTools: readonly InboundTool[], makeId?: (index: number) => string): {
    calls: EmulatedToolCall[];
    text: string;
    rejectedCalls: boolean;
};
/**
 * Convert a conservative subset of task-local filesystem operations into
 * functions declared by this DSH request. This helper never accesses disk.
 */
export declare function taskWorkspaceOperationsToDshCalls(input: unknown, declaredTools: readonly InboundTool[]): {
    calls: EmulatedToolCall[];
    reason?: string;
};
export declare function dedupeCalls(calls: readonly EmulatedToolCall[]): EmulatedToolCall[];
/**
 * Fold a tool result into the flattened prompt.
 *
 * Doubao's endpoint takes one text block, so the OpenAI `role: "tool"` message
 * has to become text. The `[tool result]` prefix is what the contract above
 * promises, and it is what the probe measured against.
 */
export declare function toolResultAsText(name: string | undefined, content: unknown): string;
