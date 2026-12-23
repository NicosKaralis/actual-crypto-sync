import { ApiError, apiUrl, isRecord, postJson, wholeNumber } from '../../http.ts';
import type { Explorer } from '../../types.ts';

const ID = 'verus-rpc';
const DEFAULT_API_URL = 'https://api.verus.services';

/**
 * The verusd JSON-RPC method `getaddressbalance`, which counts only mined
 * outputs. The default is a public node. Your own node needs `addressindex=1`,
 * and takes its RPC user and password as rpc_user and rpc_password.
 */
export const verusRpc: Explorer = {
  id: ID,
  supportsContracts: false,
  settingKeys: ['api_url', 'rpc_user', 'rpc_password'],
  // The public node doesn't publish its limit; one request a second is a cautious pace.
  serialIntervalMs: 1000,
  rateLimitAdvice(error, { serial }) {
    if (!(error instanceof ApiError) || error.status !== 429) {
      return null;
    }
    const ownNode = 'point api_url at your own verusd node';
    return serial ? ownNode : `set serial: true to send one request at a time, or ${ownNode}`;
  },
  checkSettings(settings) {
    return (settings.rpc_user === undefined) === (settings.rpc_password === undefined)
      ? null
      : 'set both rpc_user and rpc_password, or neither';
  },
  async getBalances({ wallet, tokens, settings, fetch }) {
    for (const token of tokens) {
      if (token.kind !== 'native') {
        throw new Error(`${ID}: reads only VRSC, not ${token.symbol}`);
      }
    }
    const headers: Record<string, string> =
      settings.rpc_user !== undefined && settings.rpc_password !== undefined
        ? {
            authorization: `Basic ${Buffer.from(`${settings.rpc_user}:${settings.rpc_password}`).toString('base64')}`,
          }
        : {};
    const body = await postJson(
      ID,
      apiUrl(settings, DEFAULT_API_URL),
      fetch,
      {
        jsonrpc: '1.0',
        id: 1,
        method: 'getaddressbalance',
        params: [{ addresses: [wallet.address] }],
      },
      headers,
    );
    if (!isRecord(body)) {
      throw new Error(`${ID}: expected a map`);
    }
    if (body.error !== undefined && body.error !== null) {
      throw new ApiError(ID, 'the node answered an error', 200, body);
    }
    if (!isRecord(body.result)) {
      throw new Error(`${ID}: expected a result`);
    }
    const balance = wholeNumber(body.result.balance, ID, 'result.balance');
    return new Map(tokens.map((token): [string, bigint] => [token.symbol, balance]));
  },
};
