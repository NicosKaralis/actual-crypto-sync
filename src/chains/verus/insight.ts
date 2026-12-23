import { ApiError, apiUrl, getJson, isRecord, wholeNumber } from '../../http.ts';
import type { Explorer } from '../../types.ts';

const ID = 'insight';
const DEFAULT_API_URL = 'https://explorer.verus.io/api';

/**
 * The Insight API's `GET /addr/{address}`, which the Verus explorer serves.
 * Only the confirmed balance counts: what's in the mempool can still change.
 */
export const insight: Explorer = {
  id: ID,
  supportsContracts: false,
  settingKeys: ['api_url'],
  // The Verus explorer doesn't publish its limit; one request a second is a cautious pace.
  serialIntervalMs: 1000,
  rateLimitAdvice(error, { serial }) {
    if (!(error instanceof ApiError) || error.status !== 429) {
      return null;
    }
    const ownInstance = 'point api_url at your own Insight instance';
    return serial
      ? ownInstance
      : `set serial: true to send one request at a time, or ${ownInstance}`;
  },
  async getBalances({ wallet, tokens, settings, fetch }) {
    for (const token of tokens) {
      if (token.kind !== 'native') {
        throw new Error(`${ID}: reads only VRSC, not ${token.symbol}`);
      }
    }
    const url = `${apiUrl(settings, DEFAULT_API_URL)}/addr/${wallet.address}/?noTxList=1`;
    const body = await getJson(ID, url, fetch);
    if (!isRecord(body)) {
      throw new Error(`${ID}: expected a map`);
    }
    const balance = wholeNumber(body.balanceSat, ID, 'balanceSat');
    return new Map(tokens.map((token): [string, bigint] => [token.symbol, balance]));
  },
};
