import { describe, expect, it } from 'vitest';
import { describeGoogleAccessError, describeGoogleReset } from '../googleAccessErrors';

describe('Google access error guidance', () => {
  it('states the reset window in the unit a human can act on', () => {
    const now = Date.parse('2026-12-02T00:00:00Z');
    expect(describeGoogleReset(undefined, now)).toBe('');
    expect(describeGoogleReset(0, now)).toBe('');
    expect(describeGoogleReset(45_000, now)).toBe(' Quota returns in about 45s.');
    expect(describeGoogleReset(90_000, now)).toBe(' Quota returns in about 2 min.');
    expect(describeGoogleReset(5 * 3_600_000, now)).toBe(' Quota returns in about 5h.');
    // A weekly window is useless as an hour count, so it becomes a wall-clock time.
    expect(describeGoogleReset(167 * 3_600_000, now)).toBe(' Quota returns around 2026-12-08 23:00 UTC.');
  });

  it('appends the reset hint only to rate-limit guidance', () => {
    expect(describeGoogleAccessError(429, 'generation', 60_000).message).toContain('Quota returns in about 1 min.');
    expect(describeGoogleAccessError(429).message).not.toContain('Quota returns');
    expect(describeGoogleAccessError(401, 'generation', 60_000).message).not.toContain('Quota returns');
    expect(describeGoogleAccessError(503, 'generation', 60_000).message).not.toContain('Quota returns');
  });

  it('never echoes a provider body or a credential in the guidance', () => {
    // "project" is legitimate guidance wording, so only secret-shaped text is rejected.
    const secretShaped = /Bearer\s|ya29\.|private-access-token|private-prompt|client_secret|refresh_token/i;
    for (const status of [400, 401, 403, 408, 429, 500, 503, 599]) {
      const { message, category } = describeGoogleAccessError(status, 'generation', 1000);
      expect(message).not.toMatch(secretShaped);
      expect(category).toBeTruthy();
    }
  });
});
