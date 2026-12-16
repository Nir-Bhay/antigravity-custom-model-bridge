import * as http from 'http';
import type { CustomModel } from '../proxy';
import { GeminiBody } from './requestOptions';
import { subagentRouting } from './subagentRouting';
export declare function getProxyMetrics(): {
    circuits: {
        tracked: number;
        open: number;
        probing: number;
    };
    requests: number;
    active: number;
    succeeded: number;
    failed: number;
    cancelled: number;
    upstreamAttempts: number;
    retries: number;
    fallbacks: number;
    circuitSkips: number;
    accountSwitches: number;
    continuations: number;
};
export declare function stopCustomRequests(): void;
/**
 * Append a finished-but-truncated assistant turn plus a continuation instruction, so a
 * turn cut by the provider's output limit resumes instead of ending as if complete.
 * Nothing is added to the model's own history that it did not actually produce.
 */
export declare function extendForContinuation(body: GeminiBody, assistantParts: readonly Record<string, unknown>[]): GeminiBody;
export declare function buildFallbackChain(primary: CustomModel, allModels: CustomModel[]): CustomModel[];
/** The sole retry/fallback owner; nothing is retried after any model output was received. */
export declare function runCustomModelRequest(res: http.ServerResponse, primary: CustomModel, originalBody: GeminiBody, isStream: boolean, allModels: CustomModel[], cloudEnvelope?: boolean, kind?: 'request' | 'generation-test', precomputedRouting?: ReturnType<typeof subagentRouting.prepareRequest>): Promise<void>;
//# sourceMappingURL=customRequest.d.ts.map