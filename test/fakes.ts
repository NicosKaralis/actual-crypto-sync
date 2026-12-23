// Fake chains, explorers and price providers, registered under the real ids,
// for tests that only need their metadata, and the test token database.
// Nothing here makes a request.
import { readFileSync } from 'node:fs';

import { parseTokens } from '../src/tokens.ts';
import type { Chain, Explorer, PriceProvider } from '../src/types.ts';

// The settings the config tests use; anything else is an unknown setting.
const SETTING_KEYS = ['api_url', 'api_key', 'timeout'];

function explorer(id: string, supportsContracts: boolean): Explorer {
  return {
    id,
    supportsContracts,
    settingKeys: SETTING_KEYS,
    serialIntervalMs: 0,
    rateLimitAdvice: () => null,
    getBalances: () => Promise.reject(new Error(`fake explorer ${id} has no balances`)),
  };
}

function provider(id: string, currencies: string[]): PriceProvider {
  return {
    id,
    supportsCurrency: (currency) => currencies.includes(currency),
    settingKeys: SETTING_KEYS,
    serialIntervalMs: 0,
    rateLimitAdvice: () => null,
    getQuotes: () => Promise.reject(new Error(`fake provider ${id} has no quotes`)),
  };
}

const BASE58 = '[1-9A-HJ-NP-Za-km-z]';

export const fakeChains: Record<string, Chain> = {
  tron: {
    id: 'tron',
    nativeSymbol: 'TRX',
    supportsTokens: true,
    isValidAddress: (address) => new RegExp(`^T${BASE58}{33}$`).test(address),
    normalizeAddress: (address) => address,
    explorers: {
      trongrid: explorer('trongrid', true),
      'tron-native-only': explorer('tron-native-only', false),
    },
    defaultExplorers: ['trongrid'],
  },
  bitcoin: {
    id: 'bitcoin',
    nativeSymbol: 'BTC',
    supportsTokens: false,
    isValidAddress: (address) =>
      new RegExp(`^[13]${BASE58}{25,34}$`).test(address) ||
      /^(bc1[a-z0-9]{11,71}|BC1[A-Z0-9]{11,71})$/.test(address),
    normalizeAddress: (address) => (/^bc1/i.test(address) ? address.toLowerCase() : address),
    explorers: { 'mempool-space': explorer('mempool-space', false) },
    defaultExplorers: ['mempool-space'],
  },
};

export const fakePriceProviders: Record<string, PriceProvider> = {
  // Supports sats, as CoinGecko does, to check the config still rejects it.
  coingecko: provider('coingecko', ['eur', 'usd', 'jpy', 'sats']),
  other: provider('other', ['chf']),
};

/** test/fixtures/tokens.yml: TRX and USDT on TRON, BTC. */
export const fakeTokens = parseTokens(
  readFileSync(new URL('./fixtures/tokens.yml', import.meta.url), 'utf8'),
  'test/fixtures/tokens.yml',
);

export const fakeRegistries = {
  chains: fakeChains,
  priceProviders: fakePriceProviders,
  tokens: fakeTokens,
};

// Public exchange wallets; never anyone's own.
export const TRON_WALLET = 'TC9F6tRXT1gRv3hdFv35sGkFe5P2EdR2MJ';
export const TRON_WALLET_2 = 'TF4EdKvoRoQz3DJA6osYj2z33ip2AqJKv2';
export const BTC_WALLET = 'bc1q0qfzuge7vr5s2xkczrjkccmxemlyyn8mhx298v';
export const BTC_P2PKH_WALLET = '1KfRJ2RpTKu25riKP7SeY2vDCQE5xutArP';
export const BTC_P2SH_WALLET = '3AqC1QhDAi5QU7QvTGEzpoxJ22uThQp1Ba';
// A BIP-350 test vector, not a wallet: none of the exchange wallets above is bech32m.
export const BTC_BECH32M_VECTOR = 'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0';
// Etherscan labels: Binance 8, Bitfinex 2, Coinbase 10; in their EIP-55 spelling.
export const ETH_WALLET = '0xF977814e90dA44bFA03b6295A0616a897441aceC';
export const ETH_WALLET_2 = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
export const ETH_WALLET_3 = '0xA9D1e08C7793af67e9d92fe308d5697FB81d3E43';
// Verus: the chain's root identity Verus@ (an i address) and its primary R address.
export const VRSC_I_WALLET = 'iKo32McR288ZUfyeUGAau6XKQAHapzbY7Q';
export const VRSC_R_WALLET = 'REpxm9bCLMiHRNVPA9unPBWixie7uHFA5C';

/** A recorded API response from test/fixtures/, e.g. `fixture('trongrid/account.json')`. */
export function fixture(path: string): unknown {
  return JSON.parse(readFileSync(new URL(`./fixtures/${path}`, import.meta.url), 'utf8'));
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export interface FetchCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | undefined;
}

/** A `fetch` that answers every request with `respond` and records what was asked. */
export function fakeFetch(respond: (url: string, body: string | undefined) => Response) {
  const calls: FetchCall[] = [];
  const fetch = (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    const body = typeof init?.body === 'string' ? init.body : undefined;
    calls.push({
      url,
      method: init?.method ?? 'GET',
      headers: Object.fromEntries(new Headers(init?.headers)),
      body,
    });
    return Promise.resolve(respond(url, body));
  };
  return { fetch: fetch as typeof globalThis.fetch, calls };
}
