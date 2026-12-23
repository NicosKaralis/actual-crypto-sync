import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { verusRpc } from '../../../src/chains/verus/rpc.ts';
import { ApiError } from '../../../src/http.ts';
import type { Token } from '../../../src/types.ts';
import { fakeFetch, fixture, jsonResponse, VRSC_R_WALLET } from '../../fakes.ts';

const VRSC: Token = {
  chain: 'verus',
  symbol: 'VRSC',
  kind: 'native',
  decimals: 8,
  displayDecimals: 8,
  priceIds: {},
};

// test/fixtures/verus-rpc/: VRSC_R_WALLET's balance (balance.json); error.json
// is the answer to a malformed address.
function balances(response: Response, settings: Record<string, string> = {}) {
  const { fetch, calls } = fakeFetch(() => response);
  const result = verusRpc.getBalances({
    wallet: { address: VRSC_R_WALLET },
    tokens: [VRSC],
    settings,
    fetch,
  });
  return { result, calls };
}

describe('verus-rpc', () => {
  test('reads only the native token, with api_url and an optional RPC login', () => {
    assert.equal(verusRpc.id, 'verus-rpc');
    assert.equal(verusRpc.supportsContracts, false);
    assert.deepEqual(verusRpc.settingKeys, ['api_url', 'rpc_user', 'rpc_password']);
  });

  test('VRSC is the balance, in satoshi, from one getaddressbalance call', async () => {
    const { result, calls } = balances(jsonResponse(fixture('verus-rpc/balance.json')));
    assert.deepEqual(await result, new Map([['VRSC', 570_062_207n]]));
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.url, 'https://api.verus.services');
    assert.equal(calls[0]?.method, 'POST');
    assert.equal(calls[0]?.headers.authorization, undefined);
    assert.deepEqual(JSON.parse(calls[0]?.body ?? ''), {
      jsonrpc: '1.0',
      id: 1,
      method: 'getaddressbalance',
      params: [{ addresses: [VRSC_R_WALLET] }],
    });
  });

  test('your own node: api_url, and the RPC login as Basic auth', async () => {
    const { result, calls } = balances(jsonResponse(fixture('verus-rpc/balance.json')), {
      api_url: 'http://verusd.lan:27486/',
      rpc_user: 'user',
      rpc_password: 'secret',
    });
    await result;
    assert.equal(calls[0]?.url, 'http://verusd.lan:27486');
    assert.equal(
      calls[0]?.headers.authorization,
      `Basic ${Buffer.from('user:secret').toString('base64')}`,
    );
  });

  test('needs both rpc_user and rpc_password, or neither', () => {
    assert.equal(verusRpc.checkSettings?.({}), null);
    assert.equal(verusRpc.checkSettings?.({ rpc_user: 'u', rpc_password: 'p' }), null);
    const halves: Record<string, string>[] = [{ rpc_user: 'u' }, { rpc_password: 'p' }];
    for (const settings of halves) {
      assert.equal(
        verusRpc.checkSettings?.(settings),
        'set both rpc_user and rpc_password, or neither',
      );
    }
  });

  test('an RPC error is an ApiError whose message has neither the body nor the address', async () => {
    const { result } = balances(jsonResponse(fixture('verus-rpc/error.json')));
    await assert.rejects(result, (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.message, 'verus-rpc: the node answered an error');
      assert.deepEqual(error.body, fixture('verus-rpc/error.json'));
      return true;
    });
  });

  test('a 401 from your own node throws with the status only', async () => {
    const { result } = balances(new Response('', { status: 401 }));
    await assert.rejects(result, { message: 'verus-rpc: HTTP 401' });
  });

  test('a body without a whole-number balance throws', async () => {
    for (const body of [
      null,
      [],
      {},
      { result: null },
      { result: { balance: 1.5 } },
      { result: { balance: '10' } },
      { result: { balance: -1 } },
    ]) {
      const { result } = balances(jsonResponse(body));
      await assert.rejects(result, /^Error: verus-rpc: /, JSON.stringify(body));
    }
  });

  test('a contract token throws, as Verus has none', async () => {
    const { fetch } = fakeFetch(() => jsonResponse(fixture('verus-rpc/balance.json')));
    const token: Token = { ...VRSC, symbol: 'XYZ', kind: 'contract', contract: 'x' };
    await assert.rejects(
      verusRpc.getBalances({
        wallet: { address: VRSC_R_WALLET },
        tokens: [token],
        settings: {},
        fetch,
      }),
      /verus-rpc: reads only VRSC, not XYZ/,
    );
  });

  describe('rate limits', () => {
    async function failure(response: Response): Promise<unknown> {
      const { result } = balances(response);
      return result.then(
        () => assert.fail('expected getBalances to throw'),
        (error: unknown) => error,
      );
    }

    test('one request a second in serial mode', () => {
      assert.equal(verusRpc.serialIntervalMs, 1000);
    });

    test('a 429 is a rate limit: set serial, or use your own node', async () => {
      const error = await failure(new Response('Too Many Requests', { status: 429 }));
      assert.equal(
        verusRpc.rateLimitAdvice(error, { settings: {}, serial: false }),
        'set serial: true to send one request at a time, or point api_url at your own verusd node',
      );
      assert.equal(
        verusRpc.rateLimitAdvice(error, { settings: {}, serial: true }),
        'point api_url at your own verusd node',
      );
    });

    test('other errors are not rate limits', async () => {
      for (const error of [
        await failure(jsonResponse(fixture('verus-rpc/error.json'))),
        await failure(new Response('', { status: 503 })),
        new Error('HTTP 429'),
      ]) {
        assert.equal(verusRpc.rateLimitAdvice(error, { settings: {}, serial: false }), null);
      }
    });
  });
});
