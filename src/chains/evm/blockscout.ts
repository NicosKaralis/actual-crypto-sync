import { ApiError, apiUrl, isRecord } from '../../http.ts';
import type { Explorer } from '../../types.ts';
import { accountBalances } from './account-api.ts';

const ID = 'blockscout';
// Blockscout's hosted API, one URL for every chain, picked by chain_id.
const HOSTED_API_URL = 'https://api.blockscout.com/v2/api';

/**
 * Blockscout's Etherscan-style API (`/api?module=account`): one request for
 * the native token and one for each contract. The hosted API needs a free
 * key. The public instances (such as eth.blockscout.com) answer no request
 * without one. A self-hosted instance (`api_url`, up to and including /api)
 * can work without a key.
 */
export function blockscoutExplorer({ chainId }: { chainId: number }): Explorer {
  return {
    id: ID,
    supportsContracts: true,
    settingKeys: ['api_url', 'api_key'],
    // The free key allows 5 requests a second; one a second also suits a small instance.
    serialIntervalMs: 1000,
    rateLimitAdvice(error, { serial }) {
      if (!isRateLimit(error)) {
        return null;
      }
      return serial
        ? 'run less often: Blockscout is limiting requests even in serial mode'
        : 'set serial: true to send one request at a time';
    },
    checkSettings(settings) {
      return settings.api_key || settings.api_url
        ? null
        : "add a free API key (api_key: ${BLOCKSCOUT_API_KEY}): Blockscout's hosted API answers no request without one";
    },
    getBalances({ wallet, tokens, settings, fetch }) {
      const key = settings.api_key;
      return accountBalances({
        service: ID,
        baseUrl: apiUrl(settings, HOSTED_API_URL),
        params: key ? { chain_id: String(chainId), apikey: key } : {},
        wallet,
        tokens,
        fetch,
      });
    },
  };
}

/** A 429, or `{ "status": "0", "message": "Too many requests. ..." }`. */
function isRateLimit(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }
  const message = isRecord(error.body) ? error.body.message : undefined;
  return (
    error.status === 429 ||
    (typeof message === 'string' && /too many requests|rate limit/i.test(message))
  );
}
