// End to end: the tool against a real Actual server and the mock explorers and
// price provider (mock.ts). Run it with `npm run test:e2e`, which starts the
// throwaway stack in test/e2e/compose.yml; it never runs with `npm test`.
//
// The tests call run() from src/main.ts with the same wiring as the CLI, but
// with their own clock, so they can sync on several days. The last tests run
// the real CLI, the telemetry ones against VictoriaMetrics and Jaeger.

import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { env as processEnv } from 'node:process';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { InMemorySpanExporter } from '@opentelemetry/sdk-trace';

import { ACCOUNTS, seedBudget } from '../../dev/seed.ts';
import { type ActualApi, openBudget, prepareDataDir } from '../../src/actual.ts';
import { loadConfig } from '../../src/config.ts';
import { parseNote } from '../../src/format.ts';
import { createLog } from '../../src/log.ts';
import { run } from '../../src/main.ts';
import { VERSION } from '../../src/otel-env.ts';
import { startTelemetry } from '../../src/telemetry.ts';
import {
  COINMARKETCAP_PRICES,
  COINPAPRIKA_PRICES,
  type Mock,
  startMock,
  TRON_WALLET_2_SUN,
} from './mock.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CONFIG = join(ROOT, 'test/e2e/config.yml');
// Required, so the tests never write to another server, such as the dev stack.
const SERVER_URL = processEnv.ACTUAL_SERVER_URL ?? '';
const PASSWORD = 'e2e-password';

// 09:00 local time on three days in a row.
const DAY1 = new Date(2026, 10, 20, 9);
const DAY2 = new Date(2026, 10, 21, 9);
const DAY3 = new Date(2026, 10, 22, 9);
// A day of its own for the reconciled test, after the tests that sync DAY2 again.
const DAY4 = new Date(2026, 10, 23, 9);
// A day of its own for the API key tests, after the reconciled test.
const DAY5 = new Date(2026, 10, 24, 9);

const api: ActualApi = await import('@actual-app/api');
// The whole module, for what the tool itself never does, such as reconciling.
const fullApi = await import('@actual-app/api');

interface Tx {
  date: string;
  amount: number;
  notes: string;
  cleared: boolean;
  reconciled: boolean;
  imported_payee: string;
}
type Entry = Record<string, unknown>;

let mock: Mock;
let env: Record<string, string>;

function freshDir(): string {
  return mkdtempSync(join(tmpdir(), 'e2e-'));
}

/** One sync, wired as main() wires it, with the test's clock and env. */
async function sync({
  now,
  dryRun = false,
  extraEnv = {},
  editConfig = (text: string) => text,
}: {
  now: Date;
  dryRun?: boolean;
  extraEnv?: Record<string, string>;
  editConfig?: (text: string) => string;
}): Promise<{ code: number; entries: Entry[]; output: string; spans: string }> {
  const lines: string[] = [];
  const log = createLog({ format: 'json', write: (line) => lines.push(line) });
  const spanExporter = new InMemorySpanExporter();
  const telemetry = startTelemetry({ spanExporter, instrumentFetch: false });
  try {
    const code = await run({
      readConfig: () =>
        loadConfig(editConfig(readFileSync(CONFIG, 'utf8')), { ...env, ...extraEnv }),
      openActual: async (options) => {
        prepareDataDir(options.dataDir);
        return openBudget(api, options);
      },
      fetch: globalThis.fetch,
      telemetry,
      log,
      now: () => now,
      dryRun,
      dataDir: freshDir(),
    });
    return {
      code,
      entries: lines.map((line) => JSON.parse(line) as Entry),
      output: lines.join(''),
      // What an exporter would send. Read before the shutdown, which clears it.
      spans: JSON.stringify(
        spanExporter
          .getFinishedSpans()
          .map((span) => [span.name, span.attributes, span.events, span.status]),
      ),
    };
  } finally {
    await telemetry.shutdown();
  }
}

/** Every transaction in the budget, by account name, oldest first. */
async function budget(): Promise<Map<string, Tx[]>> {
  await api.init({
    serverURL: SERVER_URL,
    dataDir: freshDir(),
    password: PASSWORD,
    verbose: false,
  });
  try {
    await api.downloadBudget(env.ACTUAL_BUDGET_SYNC_ID ?? '', {});
    const byAccount = new Map<string, Tx[]>();
    for (const account of await api.getAccounts()) {
      const result = await api.aqlQuery(
        api
          .q('transactions')
          .filter({ account: account.id })
          .select(['date', 'amount', 'notes', 'cleared', 'reconciled', 'imported_payee']),
      );
      const rows = (result as { data: Tx[] }).data;
      byAccount.set(
        account.name,
        rows.sort((a, b) => a.date.localeCompare(b.date)),
      );
    }
    return byAccount;
  } finally {
    await api.shutdown();
  }
}

/** Reconciles an account's transactions on a date, as Actual's reconcile does: cleared and locked. */
async function reconcile(accountName: string, date: string): Promise<void> {
  await api.init({
    serverURL: SERVER_URL,
    dataDir: freshDir(),
    password: PASSWORD,
    verbose: false,
  });
  try {
    await api.downloadBudget(env.ACTUAL_BUDGET_SYNC_ID ?? '', {});
    const account = (await api.getAccounts()).find((a) => a.name === accountName);
    assert.ok(account, accountName);
    const result = await api.aqlQuery(
      api.q('transactions').filter({ account: account.id, date }).select(['id']),
    );
    const rows = (result as { data: { id: string }[] }).data;
    assert.ok(rows.length > 0, `${accountName} has a transaction on ${date}`);
    for (const { id } of rows) {
      await fullApi.updateTransaction(id, { cleared: true, reconciled: true });
    }
    await api.sync();
  } finally {
    await api.shutdown();
  }
}

/** The config with `auth.api_key: ${ACTUAL_API_KEY}` in place of the session token. */
function withApiKey(text: string): string {
  const edited = text.replace('session: ${ACTUAL_SESSION_TOKEN}', 'api_key: ${ACTUAL_API_KEY}');
  assert.notEqual(edited, text, 'the e2e config logs in with a session token');
  return edited;
}

/** A call to the server's /api-keys route, as the web client makes it: with the session token. */
async function apiKeys(method: 'POST' | 'DELETE', path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`${SERVER_URL}/api-keys${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-ACTUAL-TOKEN': env.ACTUAL_SESSION_TOKEN ?? '',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await response.json()) as { status?: string; reason?: string; data?: unknown };
  assert.equal(json.status, 'ok', `${method} /api-keys${path}: ${response.status} ${json.reason}`);
  return json.data;
}

/** A new API key for the budgets with these cloud file ids. */
async function createApiKey(fileIds: string[]): Promise<{ id: string; key: string }> {
  const data = (await apiKeys('POST', '', { name: 'e2e', fileIds })) as { id: string; key: string };
  assert.match(data.key, /^actual_[A-Za-z0-9_-]{43}$/);
  return { id: data.id, key: data.key };
}

/**
 * The cloud file ids of the e2e budget and of a second budget, `Other`,
 * created here. An API key names budgets by their cloud file id, not the sync id.
 */
async function cloudFileIds(): Promise<{ budget: string; other: string }> {
  await fullApi.init({
    serverURL: SERVER_URL,
    dataDir: freshDir(),
    password: PASSWORD,
    verbose: false,
  });
  try {
    await fullApi.runImport('Other', async () => {
      await fullApi.createAccount({ name: 'Other', offbudget: true }, 0);
    });
    const budgets = await fullApi.getBudgets();
    const budget = budgets.find((b) => b.groupId === env.ACTUAL_BUDGET_SYNC_ID)?.cloudFileId;
    const other = budgets.find((b) => b.name === 'Other' && b.state === 'remote')?.cloudFileId;
    assert.ok(budget && other, JSON.stringify(budgets));
    return { budget, other };
  } finally {
    await fullApi.shutdown();
  }
}

function messages(entries: Entry[], msg: string): Entry[] {
  return entries.filter((entry) => entry.msg === msg);
}

/** The value_cents each account was synced to, from the run's log. */
function valueCents(entries: Entry[]): Map<string, number> {
  return new Map(
    entries
      .filter((e) => e.msg === 'created a transaction' || e.msg === 'updated a transaction')
      .map((e) => [String(e.account), Number(e.value_cents)]),
  );
}

function total(txs: Tx[]): number {
  return txs.reduce((sum, tx) => sum + tx.amount, 0);
}

describe('e2e', () => {
  before(async () => {
    assert.ok(SERVER_URL, 'set ACTUAL_SERVER_URL; run the e2e tests with npm run test:e2e');
    mock = await startMock();
    const { syncId, token } = await seedBudget({
      serverURL: SERVER_URL,
      password: PASSWORD,
      dataDir: freshDir(),
    });
    env = {
      ACTUAL_SERVER_URL: SERVER_URL,
      ACTUAL_BUDGET_SYNC_ID: syncId,
      ACTUAL_SESSION_TOKEN: token,
      ACTUAL_PASSWORD: PASSWORD,
      MOCK_URL: mock.url,
    };
  });

  after(async () => {
    await mock?.close();
  });

  // The wallet prefix and the coin; EVM addresses are lowercase once normalized.
  const IMPORTED_PAYEES: Record<string, string> = {
    'TRON: TRX': 'TC9F...R2MJ: TRX',
    'TRON: USDT': 'TC9F...R2MJ: TRX/USDT',
    'TRON: TRX, two wallets': 'TC9F...R2MJ: TRX, TF4E...JKv2: TRX',
    Bitcoin: 'bc1q...298v: BTC',
    'Ethereum: ETH': '0xf9...acec: ETH',
    'Ethereum: USDC': '0xf9...acec: ETH/USDC',
    'BNB Smart Chain: BNB': '0xf9...acec: BNB',
    'BNB Smart Chain: USDT': '0xf9...acec: BNB/USDT',
  };

  test('the first run creates one uncleared transaction per account', async () => {
    const { code, entries } = await sync({ now: DAY1 });
    assert.equal(code, 0);
    assert.equal(messages(entries, 'created a transaction').length, ACCOUNTS.length);

    const values = valueCents(entries);
    const accounts = await budget();
    for (const name of ACCOUNTS) {
      const txs = accounts.get(name) ?? [];
      assert.equal(txs.length, 1, name);
      const [tx] = txs;
      assert.equal(tx?.date, '2026-11-20', name);
      assert.equal(tx?.cleared, false, name);
      assert.equal(tx?.imported_payee, IMPORTED_PAYEES[name], name);
      assert.ok(parseNote(tx?.notes ?? null), `${name}: a sync note`);
      assert.equal(tx?.amount, values.get(name), `${name}: the account shows the wallet's value`);
    }
    assert.equal(
      accounts.get('TRON: USDT')?.[0]?.notes,
      '0.828961 USDT (Δ +0.828961 @ 0.9041 EUR/USDT, 0.75 EUR)',
    );
    // The account with two wallets shows their total.
    const one = parseNote(accounts.get('TRON: TRX')?.[0]?.notes ?? null)?.balance ?? 0;
    const two = parseNote(accounts.get('TRON: TRX, two wallets')?.[0]?.notes ?? null)?.balance;
    assert.equal(two, Math.round((one + TRON_WALLET_2_SUN / 1e6) * 1e6) / 1e6);
  });

  test('a second run on the same day updates them', async () => {
    const before = await budget();
    const { code, entries } = await sync({ now: DAY1 });
    assert.equal(code, 0);
    assert.equal(messages(entries, 'created a transaction').length, 0);
    assert.equal(messages(entries, 'updated a transaction').length, ACCOUNTS.length);
    assert.deepEqual(await budget(), before);
  });

  test("the next day clears yesterday's transaction and writes the change", async () => {
    mock.state.extraSun = 10_000_000; // 10 TRX more
    const { code, entries } = await sync({ now: DAY2 });
    assert.equal(code, 0);
    assert.equal(messages(entries, 'created a transaction').length, ACCOUNTS.length);

    const values = valueCents(entries);
    const accounts = await budget();
    for (const name of ACCOUNTS) {
      const txs = accounts.get(name) ?? [];
      assert.deepEqual(
        txs.map((tx) => [tx.date, tx.cleared]),
        [
          ['2026-11-20', true],
          ['2026-11-21', false],
        ],
        name,
      );
      assert.equal(total(txs), values.get(name), `${name}: the account shows the wallet's value`);
    }
    const [first, second] = accounts.get('TRON: TRX') ?? [];
    const change =
      (parseNote(second?.notes ?? null)?.balance ?? 0) -
      (parseNote(first?.notes ?? null)?.balance ?? 0);
    assert.equal(Math.round(change * 1e6) / 1e6, 10);
    assert.match(second?.notes ?? '', /\(Δ \+10 @ /);
    assert.equal(accounts.get('TRON: USDT')?.[1]?.amount, 0, 'no change, no amount');
  });

  test('when CoinGecko is rate limited, CoinPaprika gives the prices', async () => {
    mock.state.coingeckoStatus = 429;
    try {
      const { code, entries } = await sync({ now: DAY3, dryRun: true });
      assert.equal(code, 0);
      assert.ok(
        entries.some(
          (e) => e.level === 'warn' && String(e.msg).startsWith('coingecko is rate limiting'),
        ),
      );
      const writes = messages(entries, 'dry run: would create a transaction');
      assert.equal(writes.length, ACCOUNTS.length);
      assert.ok(writes.every((e) => e.source === 'coinpaprika'));
      const usdt = writes.find((e) => e.account === 'TRON: USDT');
      assert.match(
        String(usdt?.note),
        new RegExp(`@ ${COINPAPRIKA_PRICES['usdt-tether']} EUR/USDT`),
      );
    } finally {
      mock.state.coingeckoStatus = null;
    }
  });

  test('when CoinGecko and CoinPaprika fail, CoinMarketCap gives the prices', async () => {
    mock.state.coingeckoStatus = 429;
    mock.state.coinpaprikaStatus = 429;
    try {
      const { code, entries } = await sync({ now: DAY3, dryRun: true });
      assert.equal(code, 0);
      const writes = messages(entries, 'dry run: would create a transaction');
      assert.equal(writes.length, ACCOUNTS.length);
      assert.ok(writes.every((e) => e.source === 'coinmarketcap'));
      const usdt = writes.find((e) => e.account === 'TRON: USDT');
      assert.match(String(usdt?.note), new RegExp(`@ ${COINMARKETCAP_PRICES.tether} EUR/USDT`));
    } finally {
      mock.state.coingeckoStatus = null;
      mock.state.coinpaprikaStatus = null;
    }
  });

  test('every price provider failing exits 1 and changes nothing', async () => {
    const before = await budget();
    mock.state.coingeckoStatus = 429;
    mock.state.coinpaprikaStatus = 429;
    // Not 429: without a key, CoinMarketCap would retry it, waiting 7 s.
    mock.state.coinmarketcapStatus = 500;
    try {
      const { code, entries } = await sync({ now: DAY3 });
      assert.equal(code, 1);
      assert.ok(
        entries.some(
          (e) => e.level === 'error' && String(e.msg).includes('no price from any provider'),
        ),
      );
    } finally {
      mock.state.coingeckoStatus = null;
      mock.state.coinpaprikaStatus = null;
      mock.state.coinmarketcapStatus = null;
    }
    assert.deepEqual(await budget(), before);
  });

  test('--dry-run reads everything and writes nothing', async () => {
    const before = await budget();
    const { code, entries } = await sync({ now: DAY3, dryRun: true });
    assert.equal(code, 0);
    assert.equal(messages(entries, 'dry run: would create a transaction').length, ACCOUNTS.length);
    assert.deepEqual(await budget(), before);
  });

  test('a failing wallet skips its account, never writing a partial total', async () => {
    const before = await budget();
    mock.state.failingWallets.add('TF4EdKvoRoQz3DJA6osYj2z33ip2AqJKv2');
    try {
      const { code, entries } = await sync({ now: DAY3 });
      assert.equal(code, 1);
      assert.ok(
        entries.some(
          (e) => e.level === 'error' && String(e.msg).startsWith('TF4E...JKv2: every explorer'),
        ),
      );
      const written = messages(entries, 'created a transaction').map((e) => e.account);
      assert.deepEqual(
        written.sort(),
        ACCOUNTS.filter((name) => name !== 'TRON: TRX, two wallets').sort(),
      );
      const after = await budget();
      assert.deepEqual(after.get('TRON: TRX, two wallets'), before.get('TRON: TRX, two wallets'));
    } finally {
      mock.state.failingWallets.clear();
    }
  });

  test('a password login syncs too', async () => {
    const { code, entries } = await sync({
      now: DAY2,
      editConfig: (text) =>
        text.replace('session: ${ACTUAL_SESSION_TOKEN}', 'password: ${ACTUAL_PASSWORD}'),
    });
    assert.equal(code, 0);
    assert.equal(messages(entries, 'updated a transaction').length, ACCOUNTS.length);
  });

  test('a made-up session token exits 1, writes nothing and never shows the token', async () => {
    const before = await budget();
    const token = 'e2e-made-up-session-token';
    const { code, entries, output } = await sync({
      now: DAY3,
      extraEnv: { ACTUAL_SESSION_TOKEN: token },
    });
    assert.equal(code, 1);
    assert.ok(
      entries.some((e) => e.level === 'error' && String(e.msg).includes('session token rejected')),
      output,
    );
    assert.ok(!output.includes(token));
    assert.deepEqual(await budget(), before);
  });

  test('a reconciled transaction today is never changed; the account waits for tomorrow', async () => {
    const DATE = '2026-11-23';
    assert.equal((await sync({ now: DAY4 })).code, 0);
    await reconcile('TRON: TRX', DATE);
    const reconciled = await budget();
    const locked = reconciled.get('TRON: TRX')?.find((tx) => tx.date === DATE);
    assert.equal(locked?.reconciled, true);

    // The wallet changes: the TRX account is skipped with a warning, the others update.
    mock.state.extraSun += 5_000_000;
    try {
      const { code, entries } = await sync({ now: DAY4 });
      assert.equal(code, 0);
      const warnings = entries.filter((e) => e.level === 'warn');
      assert.deepEqual(
        warnings.map((e) => [e.msg, e.account]),
        [["today's sync transaction is reconciled; skipped until tomorrow", 'TRON: TRX']],
      );
      assert.equal(messages(entries, 'updated a transaction').length, ACCOUNTS.length - 1);
      assert.deepEqual(await budget().then((b) => b.get('TRON: TRX')), reconciled.get('TRON: TRX'));
    } finally {
      mock.state.extraSun -= 5_000_000;
    }

    // Back to the reconciled value: nothing to change and no warning.
    const { code, entries } = await sync({ now: DAY4 });
    assert.equal(code, 0);
    assert.ok(!entries.some((e) => e.level === 'warn'));
    assert.equal(messages(entries, "kept today's reconciled transaction").length, 1);
    assert.deepEqual(await budget().then((b) => b.get('TRON: TRX')), reconciled.get('TRON: TRX'));
  });

  describe('API keys', () => {
    let fileIds: { budget: string; other: string };
    let apiKey: { id: string; key: string };

    before(async () => {
      fileIds = await cloudFileIds();
      apiKey = await createApiKey([fileIds.budget]);
    });

    /** Asserts a failed run's error, that it wrote nothing, and that the key is nowhere. */
    async function failsWith(key: string, message: string): Promise<void> {
      const before = await budget();
      const { code, entries, output, spans } = await sync({
        now: DAY5,
        editConfig: withApiKey,
        extraEnv: { ACTUAL_API_KEY: key },
      });
      assert.equal(code, 1);
      assert.ok(
        entries.some((e) => e.level === 'error' && String(e.msg).includes(message)),
        output,
      );
      assert.ok(!output.includes(key), 'the key is not in the log');
      assert.notEqual(spans, '[]', 'the run recorded spans');
      assert.ok(!spans.includes(key), 'the key is not in the spans');
      assert.deepEqual(await budget(), before);
    }

    test('an API key login syncs and writes the transactions', async () => {
      const { code, entries } = await sync({
        now: DAY5,
        editConfig: withApiKey,
        extraEnv: { ACTUAL_API_KEY: apiKey.key },
      });
      assert.equal(code, 0);
      assert.equal(messages(entries, 'created a transaction').length, ACCOUNTS.length);
      const accounts = await budget();
      for (const name of ACCOUNTS) {
        const tx = accounts.get(name)?.find((t) => t.date === '2026-11-24');
        assert.equal(tx?.imported_payee, IMPORTED_PAYEES[name], name);
      }
    });

    test('an API key for another budget exits 1 and writes nothing', async () => {
      const other = await createApiKey([fileIds.other]);
      await failsWith(other.key, 'the API key was not created for it');
    });

    test('a revoked API key exits 1, writes nothing and never shows the key', async () => {
      await apiKeys('DELETE', `/${apiKey.id}`);
      await failsWith(apiKey.key, 'API key rejected');
    });

    test('the CLI with --debug never shows a rejected API key', async () => {
      const dir = freshDir();
      const config = join(dir, 'config.yml');
      writeFileSync(config, withApiKey(readFileSync(CONFIG, 'utf8')));
      const failed = await promisify(execFile)(
        process.execPath,
        ['src/main.ts', '--config', config, '--debug'],
        {
          cwd: ROOT,
          env: { ...processEnv, ...env, ACTUAL_API_KEY: apiKey.key, ACTUAL_DATA_DIR: dir },
        },
      ).then(
        () => assert.fail('the CLI exits 1'),
        (error: { code: number; stdout: string; stderr: string }) => error,
      );
      assert.equal(failed.code, 1);
      const printed = failed.stdout + failed.stderr;
      assert.match(printed, /API key rejected/);
      assert.ok(!printed.includes(apiKey.key));
    });
  });

  test('the CLI runs a dry run, logs text and exits 0', async () => {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['src/main.ts', '--config', CONFIG, '--dry-run'],
      { cwd: ROOT, env: { ...processEnv, ...env, ACTUAL_DATA_DIR: freshDir(), LOG_FORMAT: '' } },
    );
    const lines = stdout.trim().split('\n');
    assert.equal(
      lines.filter((line) => line.includes(' INFO  dry run: would ')).length,
      ACCOUNTS.length,
    );
  });

  describe('telemetry', () => {
    const VICTORIAMETRICS_URL = processEnv.VICTORIAMETRICS_URL ?? '';
    const JAEGER_URL = processEnv.JAEGER_URL ?? '';

    /** A dry run of the real CLI with the OTEL variables; its stdout. */
    async function cli(otel: Record<string, string>): Promise<string> {
      const { stdout } = await promisify(execFile)(
        process.execPath,
        ['src/main.ts', '--config', CONFIG, '--dry-run'],
        { cwd: ROOT, env: { ...processEnv, ...env, ACTUAL_DATA_DIR: freshDir(), ...otel } },
      );
      return stdout;
    }

    /** Calls `check` until it returns something, for up to 15 s: backends store data with a delay. */
    async function eventually<T>(check: () => Promise<T | undefined>): Promise<T | undefined> {
      for (let i = 0; i < 30; i++) {
        const result = await check();
        if (result !== undefined) {
          return result;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      return undefined;
    }

    /**
     * The labels of each last-run gauge in VictoriaMetrics, if there are any;
     * the resource's attributes are labels, service.name included.
     */
    async function lastRunLabels(): Promise<Record<string, string>[] | undefined> {
      const query = encodeURIComponent('actual_crypto_sync_last_run_timestamp_seconds');
      const response = await fetch(`${VICTORIAMETRICS_URL}/api/v1/query?query=${query}`);
      const body = (await response.json()) as {
        data: { result: { metric: Record<string, string> }[] };
      };
      const labels = body.data.result.map((series) => series.metric);
      return labels.length > 0 ? labels : undefined;
    }

    // The backends start with the stack, but may not listen yet on a slow runner.
    before(async () => {
      const ready = (url: string) => async () =>
        (await fetch(url).then(
          (response) => response.ok,
          () => false,
        )) || undefined;
      assert.ok(VICTORIAMETRICS_URL && JAEGER_URL, 'run the e2e tests with npm run test:e2e');
      assert.ok(
        await eventually(ready(`${VICTORIAMETRICS_URL}/health`)),
        'VictoriaMetrics is down',
      );
      assert.ok(await eventually(ready(`${JAEGER_URL}:16686/api/v3/services`)), 'Jaeger is down');
    });

    test('metrics as protobuf (the default) reach a protobuf-only backend', async () => {
      const stdout = await cli({
        OTEL_EXPORTER_OTLP_METRICS_ENDPOINT: `${VICTORIAMETRICS_URL}/opentelemetry/v1/metrics`,
        OTEL_SERVICE_NAME: 'e2e-protobuf',
      });
      assert.ok(!stdout.includes(' WARN '), stdout);
      const labels = await eventually(lastRunLabels);
      const series = labels?.find((series) => series['service.name'] === 'e2e-protobuf');
      assert.ok(series, `no metrics in VictoriaMetrics: ${JSON.stringify(labels)}`);
      // VictoriaMetrics keeps the scope as labels.
      assert.equal(series['scope.version'], VERSION, JSON.stringify(series));
    });

    test('JSON metrics refused by the backend log a warning; the run still exits 0', async () => {
      const stdout = await cli({
        OTEL_EXPORTER_OTLP_METRICS_ENDPOINT: `${VICTORIAMETRICS_URL}/opentelemetry/v1/metrics`,
        OTEL_EXPORTER_OTLP_METRICS_PROTOCOL: 'http/json',
      });
      assert.match(
        stdout,
        /WARN {2}couldn't send the metrics to the OpenTelemetry endpoint .*json encoding isn't supported/,
      );
    });

    test('traces over gRPC reach the backend', async () => {
      const stdout = await cli({
        OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: `${JAEGER_URL}:4317`,
        OTEL_EXPORTER_OTLP_TRACES_PROTOCOL: 'grpc',
        OTEL_SERVICE_NAME: 'e2e-grpc',
      });
      assert.ok(!stdout.includes(' WARN '), stdout);
      // Jaeger 2 answers only its v3 API.
      const traces = await eventually(async () => {
        const response = await fetch(`${JAEGER_URL}:16686/api/v3/services`);
        const body = (await response.json()) as { services?: string[] };
        return body.services?.includes('e2e-grpc') ? body.services : undefined;
      });
      assert.ok(traces, 'no trace in Jaeger');
    });
  });
});
