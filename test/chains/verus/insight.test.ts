import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { insight } from '../../../src/chains/verus/insight.ts';
import { ApiError } from '../../../src/http.ts';
import type { Token } from '../../../src/types.ts';
import { fakeFetch, fixture, jsonResponse, VRSC_I_WALLET } from '../../fakes.ts';

const VRSC: Token = {
  chain: 'verus',
  symbol: 'VRSC',
  kind: 'native',
  decimals: 8,
  displayDecimals: 8,
  priceIds: {},
};

// test/fixtures/insight/address.json: VRSC_I_WALLET, the Verus@ identity.
function balances(response: Response, settings: Record<string, string> = {}) {
  const { fetch, calls } = fakeFetch(() => response);
  const result = insight.getBalances({
    wallet: { address: VRSC_I_WALLET },
    tokens: [VRSC],
    settings,
    fetch,
  });
  return { result, calls };
}

describe('insight', () => {
  test('reads only the native token, with api_url', () => {
    assert.equal(insight.id, 'insight');
    assert.equal(insight.supportsContracts, false);
    assert.deepEqual(insight.settingKeys, ['api_url']);
    assert.equal(insight.checkSettings, undefined);
  });

  test('VRSC is the confirmed balance, in satoshi', async () => {
    const { result, calls } = balances(jsonResponse(fixture('insight/address.json')));
    assert.deepEqual(await result, new Map([['VRSC', 2_000_000_000n]]));
    assert.deepEqual(
      calls.map((c) => c.url),
      [`https://explorer.verus.io/api/addr/${VRSC_I_WALLET}/?noTxList=1`],
    );
  });

  test('the unconfirmed balance is not counted', async () => {
    const body = { balanceSat: 100, unconfirmedBalanceSat: 50 };
    const { result } = balances(jsonResponse(body));
    assert.deepEqual(await result, new Map([['VRSC', 100n]]));
  });

  test('a custom api_url is used, with or without a trailing slash', async () => {
    for (const apiUrl of ['http://insight.lan/api', 'http://insight.lan/api/']) {
      const { result, calls } = balances(jsonResponse(fixture('insight/address.json')), {
        api_url: apiUrl,
      });
      await result;
      assert.equal(calls[0]?.url, `http://insight.lan/api/addr/${VRSC_I_WALLET}/?noTxList=1`);
    }
  });

  test('a 400 throws with the status, without the address', async () => {
    const { result } = balances(
      new Response('Invalid address: Non-base58 character. Code:1', { status: 400 }),
    );
    await assert.rejects(result, { message: 'insight: HTTP 400' });
  });

  test('a body without a whole-number balanceSat throws', async () => {
    for (const body of [
      null,
      [],
      {},
      { balanceSat: 1.5 },
      { balanceSat: '10' },
      { balanceSat: -1 },
    ]) {
      const { result } = balances(jsonResponse(body));
      await assert.rejects(result, /^Error: insight: /, JSON.stringify(body));
    }
  });

  test('a contract token throws, as Verus has none', async () => {
    const { fetch } = fakeFetch(() => jsonResponse(fixture('insight/address.json')));
    const token: Token = { ...VRSC, symbol: 'XYZ', kind: 'contract', contract: 'x' };
    await assert.rejects(
      insight.getBalances({
        wallet: { address: VRSC_I_WALLET },
        tokens: [token],
        settings: {},
        fetch,
      }),
      /insight: reads only VRSC, not XYZ/,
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
      assert.equal(insight.serialIntervalMs, 1000);
    });

    test('a 429 is a rate limit: set serial, or use your own instance', async () => {
      const error = await failure(new Response('Too Many Requests', { status: 429 }));
      assert.ok(error instanceof ApiError);
      assert.equal(
        insight.rateLimitAdvice(error, { settings: {}, serial: false }),
        'set serial: true to send one request at a time, or point api_url at your own Insight instance',
      );
      assert.equal(
        insight.rateLimitAdvice(error, { settings: {}, serial: true }),
        'point api_url at your own Insight instance',
      );
    });

    test('other errors are not rate limits', async () => {
      for (const error of [
        await failure(new Response('Invalid address', { status: 400 })),
        await failure(new Response('', { status: 503 })),
        new Error('HTTP 429'),
      ]) {
        assert.equal(insight.rateLimitAdvice(error, { settings: {}, serial: false }), null);
      }
    });
  });
});
