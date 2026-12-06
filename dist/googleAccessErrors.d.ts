/** Fixed Google error guidance. Never accepts or returns provider response bodies or credentials. */
export type GoogleAccessErrorCategory = 'authentication' | 'access-denied' | 'rate-limited' | 'transient' | 'request-failed';
export type GoogleAccessOperation = 'oauth' | 'quota' | 'models' | 'generation';
/**
 * Render a provider reset hint as a short human sentence. A weekly quota window is
 * useless as a millisecond count, so anything above an hour is shown as a wall-clock
 * time instead. Bounded and credential-free: only a number reaches this function.
 */
export declare function describeGoogleReset(retryAfterMs: number | undefined, now?: number): string;
export declare function describeGoogleAccessError(status: number, operation?: GoogleAccessOperation, retryAfterMs?: number): {
    category: GoogleAccessErrorCategory;
    message: string;
};
//# sourceMappingURL=googleAccessErrors.d.ts.map