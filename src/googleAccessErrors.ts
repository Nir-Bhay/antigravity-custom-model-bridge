/** Fixed Google error guidance. Never accepts or returns provider response bodies or credentials. */
export type GoogleAccessErrorCategory =
  | 'authentication'
  | 'access-denied'
  | 'rate-limited'
  | 'transient'
  | 'request-failed';

export type GoogleAccessOperation = 'oauth' | 'quota' | 'models' | 'generation';

/**
 * Render a provider reset hint as a short human sentence. A weekly quota window is
 * useless as a millisecond count, so anything above an hour is shown as a wall-clock
 * time instead. Bounded and credential-free: only a number reaches this function.
 */
export function describeGoogleReset(retryAfterMs: number | undefined, now = Date.now()): string {
  if (retryAfterMs === undefined || !Number.isFinite(retryAfterMs) || retryAfterMs <= 0) return '';
  if (retryAfterMs < 60_000) return ` Quota returns in about ${Math.ceil(retryAfterMs / 1000)}s.`;
  if (retryAfterMs < 3_600_000) return ` Quota returns in about ${Math.ceil(retryAfterMs / 60_000)} min.`;
  const hours = Math.ceil(retryAfterMs / 3_600_000);
  if (hours < 36) return ` Quota returns in about ${hours}h.`;
  const at = new Date(now + retryAfterMs);
  return ` Quota returns around ${at.toISOString().slice(0, 16).replace('T', ' ')} UTC.`;
}

export function describeGoogleAccessError(
  status: number,
  operation: GoogleAccessOperation = 'generation',
  retryAfterMs?: number,
): { category: GoogleAccessErrorCategory; message: string } {
  const service = operation === 'oauth' ? 'Google OAuth' : 'Google Cloud Code';
  const code = Number.isInteger(status) && status >= 100 && status <= 599 ? status : 502;
  if (code === 401)
    return {
      category: 'authentication',
      message: `${service} rejected authorization (HTTP 401). Reconnect this account using your OAuth client.`,
    };
  if (code === 403)
    return {
      category: 'access-denied',
      message:
        operation === 'oauth'
          ? 'Google OAuth denied access (HTTP 403). Check your OAuth client, consent/test users and account access settings. This is not a quota limit.'
          : 'Google Cloud Code denied access (HTTP 403). Check account/project permissions and service eligibility. Signing in does not grant access; this status alone does not identify a required subscription.',
    };
  if (code === 429)
    return {
      category: 'rate-limited',
      message: `${service} reported a rate or quota limit (HTTP 429). Respect the provider retry/reset delay; signing in again does not increase quota.${describeGoogleReset(retryAfterMs)}`,
    };
  if (code === 408 || code >= 500)
    return {
      category: 'transient',
      message: `${service} is temporarily unavailable (HTTP ${code}). Retry later; switching accounts may not resolve provider-wide demand. This is not an authentication failure.`,
    };
  return {
    category: 'request-failed',
    message:
      operation === 'oauth'
        ? `Google OAuth request failed (HTTP ${code}). Check your OAuth client configuration.`
        : `Google Cloud Code request failed (HTTP ${code}). Check the endpoint, model and project configuration.`,
  };
}
