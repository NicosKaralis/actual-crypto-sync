# Changelog

## [1.3.1](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.3.0...v1.3.1) (2027-01-01)


### Bug Fixes

* **deps:** update actual to v27 ([651979d](https://github.com/NicosKaralis/actual-crypto-sync/commit/651979d0e3f0e0a8c82b411a5a04aa0c4efd4c14))
* **deps:** update actual to v27 ([#155](https://github.com/NicosKaralis/actual-crypto-sync/issues/155)) ([056f715](https://github.com/NicosKaralis/actual-crypto-sync/commit/056f7158bc31b75bee2aed52906bb6bf08a5e4f6))
* **deps:** update actual to v27 (main) ([056f715](https://github.com/NicosKaralis/actual-crypto-sync/commit/056f7158bc31b75bee2aed52906bb6bf08a5e4f6))

## [1.3.0](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.2.4...v1.3.0) (2026-12-23)

This release adds a new chain, Verus. Blockscout now needs an API key, because it no longer answers requests without one. Tested with Actual server 26.12.0.

### Features

- **Verus:** VRSC on `R` addresses, and on the `i` addresses of VerusIDs. An account uses it with `chain: verus` and `token: VRSC`. The tool checks the checksum of each address. It does not read shielded `zs` addresses, because their balances are encrypted on the chain. It does not take VerusID names, such as `name@`: use the `i` address of the identity. Two explorers can read the balances. Both count only confirmed transactions:
  - `verus-rpc`: a Verus node. The default is the public node `api.verus.services`. To use your own node, set `api_url`. The node must run with `addressindex=1`. Put its RPC login in `rpc_user` and `rpc_password`. The tool sends the login in a header, never in the URL.
  - `insight`: the Insight API of the Verus explorer, or of any Insight instance.

  Without `explorers` for `verus`, the tool asks `verus-rpc` first, then `insight`. Neither needs a key. The price ids of VRSC are `verus-coin` at CoinGecko, `veruscoin` at CoinMarketCap and `vrsc-verus-coin` at CoinPaprika. See [Verus explorers](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md#verus-explorers). ([#131](https://github.com/NicosKaralis/actual-crypto-sync/issues/131), [#149](https://github.com/NicosKaralis/actual-crypto-sync/pull/149), [7454e69](https://github.com/NicosKaralis/actual-crypto-sync/commit/7454e697875da244ed2f61ee315504cd1fd8a6bd))

### Bug Fixes

- **Blockscout needs an API key:** Blockscout stopped answering requests without a key. Its public instance `eth.blockscout.com` refused them, so on Ethereum the second default explorer failed on every run. Now `blockscout` needs a free `api_key` from [dev.blockscout.com](https://dev.blockscout.com), or an `api_url` that points to your own Blockscout instance. Without either, the tool stops with a config error. The default Ethereum explorer is now `json-rpc` only. If your config lists `blockscout` without a key, add a key or remove the entry. See [Ethereum explorers](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md#ethereum-explorers). ([#146](https://github.com/NicosKaralis/actual-crypto-sync/issues/146), [#148](https://github.com/NicosKaralis/actual-crypto-sync/pull/148), [efa6335](https://github.com/NicosKaralis/actual-crypto-sync/commit/efa6335d84b38644ff3dfa080059417abced0b53))
- **OpenTelemetry:** the tool now uses the OpenTelemetry SDK 3.2.0 and the OTLP exporters 0.303.0. It used 3.1.2 and 0.302.0. ([#138](https://github.com/NicosKaralis/actual-crypto-sync/pull/138), [d1b8ba2](https://github.com/NicosKaralis/actual-crypto-sync/commit/d1b8ba2df06a2f764d15d3516f120beb56a3863c))
- **@noble/hashes 2.5.1:** the tool uses this library for the checksum of Ethereum and BNB Smart Chain addresses. It used 2.5.0. ([#140](https://github.com/NicosKaralis/actual-crypto-sync/pull/140), [bc49f73](https://github.com/NicosKaralis/actual-crypto-sync/commit/bc49f7388137583b7df200c8f9e987e791b7ab6b))

### Documentation

- **Verus and Blockscout:** [Supported](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/supported.md) lists Verus, its explorers and the price ids of VRSC. [Configuration](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md) tells you about the settings of the Verus explorers, and that Blockscout needs a key. ([#149](https://github.com/NicosKaralis/actual-crypto-sync/pull/149), [f4075e9](https://github.com/NicosKaralis/actual-crypto-sync/commit/f4075e9b2c26b99e53924ace9f905dc07c9a9df6), [#148](https://github.com/NicosKaralis/actual-crypto-sync/pull/148), [cb0f713](https://github.com/NicosKaralis/actual-crypto-sync/commit/cb0f713fd89bd10c39cf96d272555f05febaecd5), [58e06c6](https://github.com/NicosKaralis/actual-crypto-sync/commit/58e06c6eab547c09f0013fd80e4a033f76d7c6a0))
- **The roadmap:** Bitcoin xpub and zpub left "Later" in [ROADMAP.md](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/ROADMAP.md). It is planned for a next version. ([#147](https://github.com/NicosKaralis/actual-crypto-sync/pull/147), [1489ae0](https://github.com/NicosKaralis/actual-crypto-sync/commit/1489ae083df24149a614ceff9a74230328f143cd))

### Image and releases

- **Node.js 26.15.1:** the image now uses Node.js 26.15.1. It used 26.15.0. ([#143](https://github.com/NicosKaralis/actual-crypto-sync/pull/143), [e95d401](https://github.com/NicosKaralis/actual-crypto-sync/commit/e95d401667a2434ff4c6ae2fa23ce5237e0e2faf))

### For contributors

- **Live checks for Verus:** the live checks read the public `Verus@` identity and its primary `R` address with both Verus explorers. They no longer call Blockscout without a key. ([#149](https://github.com/NicosKaralis/actual-crypto-sync/pull/149), [0a2a87f](https://github.com/NicosKaralis/actual-crypto-sync/commit/0a2a87fc7f48bb4be12e662e2368385c9d34fa30), [#148](https://github.com/NicosKaralis/actual-crypto-sync/pull/148))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.2.4](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.2.3...v1.2.4) (2026-12-15)

This release updates the dependencies and the Node.js image. The weekly live checks pass again: CoinPaprika now lists USDD on Ethereum, and the checks now expect it. The price of USDD does not change. ([#134](https://github.com/NicosKaralis/actual-crypto-sync/issues/134)) Tested with Actual server 26.12.0.

### Bug Fixes

- **OpenTelemetry:** the tool now uses the OpenTelemetry SDK 3.1.2 and the OTLP exporters 0.302.0. It used 3.1.1 and 0.301.2. ([#121](https://github.com/NicosKaralis/actual-crypto-sync/pull/121), [eb65db3](https://github.com/NicosKaralis/actual-crypto-sync/commit/eb65db3adb9a698e23ad66ffb64e2d07f370fe84))
- **@noble/hashes 2.5.0:** the tool uses this library for the checksum of Ethereum and BNB Smart Chain addresses. It used 2.4.0. ([#123](https://github.com/NicosKaralis/actual-crypto-sync/pull/123), [7692bc1](https://github.com/NicosKaralis/actual-crypto-sync/commit/7692bc1a454a140d9a150ce9ef342b439dac8835))

### Image and releases

- **Node.js 26.15.0:** the image now uses Node.js 26.15.0. It used 26.14.0. ([#127](https://github.com/NicosKaralis/actual-crypto-sync/pull/127), [#130](https://github.com/NicosKaralis/actual-crypto-sync/pull/130), [1e6d911](https://github.com/NicosKaralis/actual-crypto-sync/commit/1e6d91159d1734214fc033617288819d20d54db8), [27f6151](https://github.com/NicosKaralis/actual-crypto-sync/commit/27f615110c4a4d6fa98faab59a786ae151395a31))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.2.3](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.2.2...v1.2.3) (2026-12-01)

This release recommends Actual API keys for the login. New end-to-end tests run the tool with real API keys against Actual server 26.12.0, the first version with API keys. Tested with Actual server 26.12.0.

### Bug Fixes

- **API key errors:** a rejected API key said that the server may be older than API keys, "26.11.0 has none". The message now names Actual server 26.12.0 as the first version with API keys. An API key for another budget gave `budget <sync id> not found or not shared with this user`. Now the message tells you that the API key was not created for that budget. ([#117](https://github.com/NicosKaralis/actual-crypto-sync/pull/117), [d2e9dea](https://github.com/NicosKaralis/actual-crypto-sync/commit/d2e9deabc2c42facf24656bcf4415e09184ff4c3))

### Documentation

- **API keys are the recommended login:** on Actual server 26.12.0 or later, use `api_key`. A key opens only the budgets that you created it for, and you can revoke it. On older servers, use `session` or `password`. The examples in `config.example.yml`, the README and the docs now use `api_key`. See [Authentication](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/authentication.md). ([#117](https://github.com/NicosKaralis/actual-crypto-sync/pull/117), [260dbbd](https://github.com/NicosKaralis/actual-crypto-sync/commit/260dbbdba40efdfb21180171b6a85a2c54e8ef6c))

### Image and releases

- **Node.js 26.14.0:** the image now uses Node.js 26.14.0. It used 26.13.1. ([#103](https://github.com/NicosKaralis/actual-crypto-sync/pull/103), [#104](https://github.com/NicosKaralis/actual-crypto-sync/pull/104), [90a9e58](https://github.com/NicosKaralis/actual-crypto-sync/commit/90a9e58d737fe587f95d0955f38279b1f44a3bbf), [4d04098](https://github.com/NicosKaralis/actual-crypto-sync/commit/4d0409849591337ad6f5f9fa781065991c956bba))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.2.2](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.2.1...v1.2.2) (2026-12-01)

This release moves the tool to Actual 26.12.0. Tested with Actual server 26.12.0.

### Bug Fixes

- **Actual 26.12.0:** the tool now uses `@actual-app/api` 26.12.0, the API of Actual 26.12.0. The end-to-end tests and the development stack now run Actual server 26.12.0. ([#108](https://github.com/NicosKaralis/actual-crypto-sync/pull/108), [#110](https://github.com/NicosKaralis/actual-crypto-sync/pull/110), [f6fd6f8](https://github.com/NicosKaralis/actual-crypto-sync/commit/f6fd6f85870364513b41844b62d30f786e2e1597), [21bc85e](https://github.com/NicosKaralis/actual-crypto-sync/commit/21bc85e1802dc2f84427fc6df90e6dcbd97fe8e0))

### Image and releases

- **Node.js base image:** the image uses a newer build of the Node.js 26.13.1 base image. The Node.js version does not change. ([c7f1bdf](https://github.com/NicosKaralis/actual-crypto-sync/commit/c7f1bdf340d3b4eb1aca7754135245ca87ee7830), [cc43e56](https://github.com/NicosKaralis/actual-crypto-sync/commit/cc43e5693b0aefab2d260bac085b2f73c9668f32))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.2.1](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.2.0...v1.2.1) (2026-11-24)

This release makes each sync transaction tell which wallet and coin it comes from. Tested with Actual server 26.11.0.

### Bug Fixes

- **The imported payee of sync transactions:** each sync transaction had the imported payee `AutoImporter`. So it did not tell which wallet and coin it came from. Now the imported payee is the wallet prefix and the coin, as in the logs, for example `TC9F...R2MJ: TRX`. For a contract token, it also names the native coin of the chain: `TC9F...R2MJ: TRX/USDT`. An account with several wallets gets one part for each wallet, sorted and joined with a comma. The payee stays `AutoImporter`, and the amount does not change. If a run updates the transaction of today, it also sets the new imported payee. Transactions from earlier days keep `AutoImporter`. An Actual rule that matches the imported payee `AutoImporter` no longer matches the new transactions. ([#93](https://github.com/NicosKaralis/actual-crypto-sync/pull/93), [5509ab8](https://github.com/NicosKaralis/actual-crypto-sync/commit/5509ab8aed35d697edff882adab3112eb7d1c25c))

### Documentation

- **The imported payee:** [What the tool writes](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md#what-the-tool-writes) tells you about the imported payee and its format. ([#93](https://github.com/NicosKaralis/actual-crypto-sync/pull/93), [5235a4a](https://github.com/NicosKaralis/actual-crypto-sync/commit/5235a4a9df325f7994f9397f63e2dfd12557cac3))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.2.0](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.1.3...v1.2.0) (2026-11-20)

This release adds two chains, Ethereum and BNB Smart Chain, and a third price provider, CoinMarketCap. An account can now hold several wallets. Metrics and traces now carry the version of the tool. Tested with Actual server 26.11.0.

### Features

- **Ethereum:** ETH and 12 built-in ERC20 tokens: USDT, USDC, DAI, USDD, TUSD, USD1, BTT, WBTC, WETH, STETH, LINK and UNI. An account uses them with `chain: ethereum`. An Ethereum address is `0x` and 40 hex digits. If it has upper-case and lower-case letters, the tool checks its EIP-55 checksum. Three explorers can read the balances:
  - `json-rpc`: any Ethereum JSON-RPC node. The default is the public PublicNode endpoint. For your own node, or a provider such as Infura or Alchemy, set `api_url`. These providers put the key in the URL, and the tool never shows it in logs, traces or errors.
  - `blockscout`: the public Blockscout instance. A free `api_key` gives higher limits.
  - `etherscan`: it needs a free API key, so the tool uses it only when you list it.

  Without `explorers` for `ethereum`, the tool asks `json-rpc` first, then `blockscout`. Neither needs a key. See [Ethereum explorers](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md#ethereum-explorers). ([#79](https://github.com/NicosKaralis/actual-crypto-sync/pull/79), [a9da262](https://github.com/NicosKaralis/actual-crypto-sync/commit/a9da262bf31d8753c1784551ef4523ce521928b9), [078d60e](https://github.com/NicosKaralis/actual-crypto-sync/commit/078d60e31291cad6381ee0fce5b85def0280232d), [0af497b](https://github.com/NicosKaralis/actual-crypto-sync/commit/0af497b12d67894110a55ea606251507615d1084), [869143a](https://github.com/NicosKaralis/actual-crypto-sync/commit/869143a9bdbfd927baf93030521676e069a8c5e8), [3b92deb](https://github.com/NicosKaralis/actual-crypto-sync/commit/3b92deba74724b21609752e14f935f4083bdbe4b), [91b926c](https://github.com/NicosKaralis/actual-crypto-sync/commit/91b926ca2eadd33813d79601fb63f94e22e56906))
- **BNB Smart Chain:** BNB and 15 built-in BEP20 tokens: USDT, USDC, DAI, TUSD, USD1, FDUSD, BTT, WIN, TRX, BTCB, WBTC, ETH, WBNB, CAKE and LINK. An account uses them with `chain: bsc`. The same address works on Ethereum and BNB Smart Chain. The default explorer is `json-rpc`, with the public PublicNode endpoint. `etherscan` works on this chain only with a key of a paid Etherscan plan. On BNB Smart Chain, USDT and USDC have 18 decimals, not 6. See [BNB Smart Chain explorers](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md#bnb-smart-chain-explorers). ([#82](https://github.com/NicosKaralis/actual-crypto-sync/pull/82), [14f1e13](https://github.com/NicosKaralis/actual-crypto-sync/commit/14f1e13e3878c9567f89155699b05eedb6a59776))
- **CoinMarketCap:** a third price provider, `coinmarketcap`. It works without a key. Without a key, all users on the same IP address share one rate limit. When a request reaches the limit, the tool tries it again after 1, 2 and 4 seconds. A free key of the Basic plan, in `api_key`, gives you a limit of your own. All built-in tokens have their CoinMarketCap slug. ([#84](https://github.com/NicosKaralis/actual-crypto-sync/pull/84), [f1877fa](https://github.com/NicosKaralis/actual-crypto-sync/commit/f1877fa96167684113248746b7a47b515ac5dc30), [150016b](https://github.com/NicosKaralis/actual-crypto-sync/commit/150016b026833d937c31567cce93b4645c5a6c67))
- **Several wallets in one account:** `wallets` takes one address, or a list of addresses on the chain of the account. The account shows the total of its wallets, and the note shows the total only. If the tool cannot read one of the wallets, it writes nothing to the account in that run. It never writes a total that leaves out a wallet. See [Several wallets in one account](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md#several-wallets-in-one-account). ([#78](https://github.com/NicosKaralis/actual-crypto-sync/pull/78), [88ac92e](https://github.com/NicosKaralis/actual-crypto-sync/commit/88ac92eacfbaca55bfb0ef457bcdbcaaeea83b19))
- **A paid CoinPaprika key:** set `api_key` on `coinpaprika` to use the paid API of CoinPaprika. A key of the free plan does not work there. ([#79](https://github.com/NicosKaralis/actual-crypto-sync/pull/79), [4428f4e](https://github.com/NicosKaralis/actual-crypto-sync/commit/4428f4ecae2de14ab13cfe216ce3e99d75d58b49))
- **The version of the tool as a metric:** the new gauge `actual_crypto_sync_build_info` is always 1, and its `version` label has the version of the tool. Use it to show the running version on a dashboard. ([#77](https://github.com/NicosKaralis/actual-crypto-sync/pull/77), [826bb87](https://github.com/NicosKaralis/actual-crypto-sync/commit/826bb87993b256010e157e7a8e174f150f9767bd))

### Bug Fixes

- **The version in metrics and traces:** the scope of each metric and span had no version, so a backend such as VictoriaMetrics showed `scope.version` as `unknown`. Now the scope has the version of the tool, for example `1.2.0`. The series change one time for each release. ([#77](https://github.com/NicosKaralis/actual-crypto-sync/pull/77), [7270c14](https://github.com/NicosKaralis/actual-crypto-sync/commit/7270c1404170f56f1ee7675c89a58cbee0289e53))
- **JSON-RPC rate limits:** when a provider such as Infura refused part of a batch, the tool logged "no result" for the token. Now it logs a rate limit, with advice. The new `batch_size` setting on `json-rpc` sends at most that many calls in each request. With `serial: true` too, the tool stays under a limit per second, such as the one of the free Infura plan. ([#84](https://github.com/NicosKaralis/actual-crypto-sync/pull/84), [29e1ac2](https://github.com/NicosKaralis/actual-crypto-sync/commit/29e1ac2008f3a8311366d0cd8e83ef7703d646d9), [3497725](https://github.com/NicosKaralis/actual-crypto-sync/commit/349772548b3f3ee8a1e99c31da71c37f579667a8))
- **A free key on the paid CoinPaprika API:** CoinPaprika refuses it with HTTP 402, the same status as a used-up limit. The tool took it for a rate limit and told you to run less often. Now it shows the error of CoinPaprika, without that advice. ([#79](https://github.com/NicosKaralis/actual-crypto-sync/pull/79), [0fb9312](https://github.com/NicosKaralis/actual-crypto-sync/commit/0fb9312d2294b4376b8ce73c6abda2995be289e7))
- **Unknown YAML tags in the config:** the tool ignored a YAML tag that it does not know, such as `!import`, and read the value as plain text. Then the config failed later with an unclear error. Now the tool stops with an error that names the line of the tag. ([#76](https://github.com/NicosKaralis/actual-crypto-sync/pull/76), [1787787](https://github.com/NicosKaralis/actual-crypto-sync/commit/178778713fcc7f9e7b6bca0f2a1d10b7114ba410))

### Documentation

- **Clearer language:** the README, the pages in `docs/` and the guides for contributors use short sentences, with one idea in each. Two wrong facts are fixed: CONTRIBUTING.md now lists all four chains, and `config.example.yml` lists the OTLP protocols. ([#86](https://github.com/NicosKaralis/actual-crypto-sync/pull/86), [e5ffe58](https://github.com/NicosKaralis/actual-crypto-sync/commit/e5ffe58655af605d24c11fd147da9e281deb1ae7))
- **The new chains and price provider:** [Supported](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/supported.md) lists Ethereum, BNB Smart Chain, their explorers and tokens, and CoinMarketCap. [Configuration](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md) tells you about their settings, and how to use `batch_size` for the limit of Infura. ([#79](https://github.com/NicosKaralis/actual-crypto-sync/pull/79), [4ee2e6f](https://github.com/NicosKaralis/actual-crypto-sync/commit/4ee2e6f9e283245bc2730ba04c98187a9455ddb9), [#82](https://github.com/NicosKaralis/actual-crypto-sync/pull/82), [186f4cd](https://github.com/NicosKaralis/actual-crypto-sync/commit/186f4cdd7dd8572a0754c6d796c5b4c5e59bccd7), [#84](https://github.com/NicosKaralis/actual-crypto-sync/pull/84), [c39877f](https://github.com/NicosKaralis/actual-crypto-sync/commit/c39877ff5704feb825f77e02e2e050625f8dc915), [b6bb93b](https://github.com/NicosKaralis/actual-crypto-sync/commit/b6bb93b679afd39dcf4e7d8d9615f24fbc6b5a83))
- **One list of price ids per token:** the [price providers' mapping](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/supported.md#built-in-tokens) shows the id of each token at each provider. ([#84](https://github.com/NicosKaralis/actual-crypto-sync/pull/84), [a65652c](https://github.com/NicosKaralis/actual-crypto-sync/commit/a65652cce01d92a4ce97240c1c6e49afed47c1ec))
- **The roadmap:** [ROADMAP.md](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/ROADMAP.md#dropped) has a "Dropped" section, with a page for each idea that will not be done. The first one is one token across chains in one account. ([#75](https://github.com/NicosKaralis/actual-crypto-sync/pull/75), [9e4df43](https://github.com/NicosKaralis/actual-crypto-sync/commit/9e4df433e89e4c2d4e5489207afca95b1b11d4bc), [#85](https://github.com/NicosKaralis/actual-crypto-sync/pull/85), [7398952](https://github.com/NicosKaralis/actual-crypto-sync/commit/7398952155a6712731027e7124cab0549160e5d1))

### For contributors

- **The built-in tokens in `tokens.yml`:** they moved from `src/` to `tokens.yml` at the root of the project, with one file for each chain in `tokens/`. A JSON Schema checks the files in your editor. To add a token, add it to the file of its chain. See [The token files](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/development.md#the-token-files). ([#76](https://github.com/NicosKaralis/actual-crypto-sync/pull/76), [044b0bb](https://github.com/NicosKaralis/actual-crypto-sync/commit/044b0bb01803817de23c2295793e884ec40ee5ad), [5302daf](https://github.com/NicosKaralis/actual-crypto-sync/commit/5302dafb3246cf547c4144b840ee7670c1de0f5c))
- **Live checks with and without keys:** the live checks call each explorer and price provider without a key, and also with its key when a repository secret holds one. They also check the symbol of each contract, and that each price id belongs to the same contract. ([#79](https://github.com/NicosKaralis/actual-crypto-sync/pull/79), [e70fe54](https://github.com/NicosKaralis/actual-crypto-sync/commit/e70fe5468242c8c64fea8ca6752626a6c368fcaf), [e7c84e9](https://github.com/NicosKaralis/actual-crypto-sync/commit/e7c84e99b7e116f81ef3b783b8c31c87162c53f0))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.1.3](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.1.2...v1.1.3) (2026-11-14)

This release sends metrics and traces with the standard OpenTelemetry configuration, and as protobuf by default, so backends that take only protobuf get them. The image is now built only from a release. Tested with Actual server 26.11.0.

### Bug Fixes

- **Metrics and traces as protobuf, with the standard OpenTelemetry configuration:** the tool sent metrics and traces only as JSON over HTTP. Backends that take only protobuf, such as VictoriaMetrics, refused each export, and the tool did not log it. Now the default protocol is `http/protobuf`, as the OpenTelemetry specification says, and the tool reads the standard `OTEL_*` variables:
  - The protocols `http/protobuf`, `http/json` and `grpc`, and the endpoint, headers (for example an API key), timeout, compression and TLS certificates. Each one can be set for traces and metrics together, or for one of them. Before, the timeout for one signal had no effect.
  - `OTEL_SDK_DISABLED`, and `OTEL_TRACES_EXPORTER` or `OTEL_METRICS_EXPORTER` set to `none`, to send nothing or only one signal.
  - `OTEL_SERVICE_NAME` and `OTEL_RESOURCE_ATTRIBUTES`, to tell installations apart. The default stays `service.name=actual-crypto-sync`, so your dashboards and alerts do not change.
  - `OTEL_TRACES_SAMPLER`, to trace only some runs.
  - `OTEL_PROPAGATORS`: the trace headers go only to your Actual server, never to the block explorers or price providers.

  When an export fails, the tool logs a warning, and the run still exits with 0. When an `OTEL_*` variable is set but has no effect, the tool logs one warning line; `TELEMETRY_IGNORE_UNUSED_ENV=true` hides it. An invalid value, such as a typo in the protocol, stops the tool at startup; with `TELEMETRY_DISABLED_ON_ERROR=true`, the tool turns telemetry off for that run and still syncs. The image is 10 MB larger. ([#67](https://github.com/NicosKaralis/actual-crypto-sync/pull/67), [93b5a2c](https://github.com/NicosKaralis/actual-crypto-sync/commit/93b5a2ca23b5efde57e0f5dea946982dadeda645))

### Image and releases

- **Images only from a release:** the release workflow builds the image only when Release Please creates a release. It no longer runs on a tag pushed by hand, or by hand from the Actions tab. ([#68](https://github.com/NicosKaralis/actual-crypto-sync/pull/68), [bc2b805](https://github.com/NicosKaralis/actual-crypto-sync/commit/bc2b80588e1fbc9d8d44e72de7c56b81ce5fd993))

### Documentation

- **Sending metrics and traces:** a new page, [Sending metrics and traces](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/opentelemetry.md), tells you how to connect the tool to your OpenTelemetry backend. It has each variable, examples for an OpenTelemetry Collector, VictoriaMetrics and Jaeger, and a troubleshooting table. ([#67](https://github.com/NicosKaralis/actual-crypto-sync/pull/67), [1554b73](https://github.com/NicosKaralis/actual-crypto-sync/commit/1554b7322246113200fbb3aa98075d22adb16239))
- **When an image build fails:** [How a release happens](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/development.md#how-a-release-happens) tells the maintainer what to do: re-run the failed jobs, or fix the workflow and make a patch release. ([#68](https://github.com/NicosKaralis/actual-crypto-sync/pull/68), [2c17184](https://github.com/NicosKaralis/actual-crypto-sync/commit/2c171845c3311aafa6459a09addbe0366a4dcc49))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.1.2](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.1.1...v1.1.2) (2026-11-14)

This release keeps reconciled transactions as they are, and publishes the image to Docker Hub again at each release. The release notes now also show the tags and the digest of the image. Tested with Actual server 26.11.0.

### Bug Fixes

- **Reconciled transactions stay as they are:** the tool never changes, deletes or clears a reconciled transaction. Before, if you reconciled an account in Actual, a later run on the same day changed the amount of today's sync transaction and made it uncleared again. Then the reconciled balance in Actual was wrong. Now, if the value of the wallet changed after the reconciliation, the run skips the account and logs the warning `today's sync transaction is reconciled; skipped until tomorrow`. The run still exits with 0. The first run of the next day writes a new transaction, so the account shows the value of the wallet again. The metric `actual_crypto_sync_transactions` counts the skipped accounts with `action="skipped"`. ([#61](https://github.com/NicosKaralis/actual-crypto-sync/pull/61), [126ae9a](https://github.com/NicosKaralis/actual-crypto-sync/commit/126ae9a9f6f2f42cdaedd4ba886a119c5362e4d6))

### Image and releases

- **The image on Docker Hub at each release:** the 1.1.1 release did not copy the image to Docker Hub, because the release workflow did not get the Docker Hub token. The maintainer copied 1.1.0 and 1.1.1 to Docker Hub by hand. Now the release workflow gets the token. It copies each image to Docker Hub with the same digest, and writes the Docker Hub overview with the text links of 1.1.1. ([#59](https://github.com/NicosKaralis/actual-crypto-sync/pull/59), [9f60ff3](https://github.com/NicosKaralis/actual-crypto-sync/commit/9f60ff3612c123ec7908f2dd51f2cdd49bb989c9))
- **The image in the release notes:** the release notes on GitHub end with a table of the image. It shows the tags and the digest on GHCR and Docker Hub, and the `docker pull` command. The changelog does not have the table, because it is written before the image is built. ([#64](https://github.com/NicosKaralis/actual-crypto-sync/pull/64), [e2d33c6](https://github.com/NicosKaralis/actual-crypto-sync/commit/e2d33c61403072cc5409435358fd8b22b64153ab))
- **Image and release changes in the changelog:** the changelog has a section for the changes to the image and the release, such as this one, and a section for the docs. ([#64](https://github.com/NicosKaralis/actual-crypto-sync/pull/64), [0d1b147](https://github.com/NicosKaralis/actual-crypto-sync/commit/0d1b14731aead986ee86a6703215a3dedf52c461))

### Documentation

- **Reconciled transactions:** [What the tool writes](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/configuration.md#what-the-tool-writes) tells you what the tool does with a reconciled transaction. The [metrics](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/docs/monitoring.md#metrics) list the `skipped` value. ([#61](https://github.com/NicosKaralis/actual-crypto-sync/pull/61), [4f1922c](https://github.com/NicosKaralis/actual-crypto-sync/commit/4f1922cac265977f1aafa1a14ccf52e27ca300ce))

### For contributors

- **The labels of planned work change by themselves:** when a pull request merges into `develop`, each issue that it closes gets the `awaiting release` label in place of `planned`. A release removes the label from the closed issues. [ROADMAP.md](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/ROADMAP.md#how-a-request-is-planned) tells you the steps. ([#62](https://github.com/NicosKaralis/actual-crypto-sync/pull/62), [2a0dda2](https://github.com/NicosKaralis/actual-crypto-sync/commit/2a0dda2c44b2ebd0266079d3834caf410b1afa8f), [3f5cfc2](https://github.com/NicosKaralis/actual-crypto-sync/commit/3f5cfc2d08041f0967327b055bdbc9ed2bbdca8d))
- **The breaking change label after December 2, 2026:** the label workflow runs on `pull_request`, because GitHub blocks `pull_request_target` on public repositories from that date. The maintainer labels a pull request from a fork by hand. ([#62](https://github.com/NicosKaralis/actual-crypto-sync/pull/62), [275422e](https://github.com/NicosKaralis/actual-crypto-sync/commit/275422ece386f49d150e60d6162b1142d3dae0c7))
- **The `build:` commit type:** use it for the changes to the image or the release that users notice. [CONTRIBUTING.md](https://github.com/NicosKaralis/actual-crypto-sync/blob/main/CONTRIBUTING.md#commit-messages) lists the changelog section of each commit type. ([#64](https://github.com/NicosKaralis/actual-crypto-sync/pull/64), [f41d8de](https://github.com/NicosKaralis/actual-crypto-sync/commit/f41d8de3ea656a5c974d6aabbbdee64e578fb37e))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.1.1](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.1.0...v1.1.1) (2026-11-13)

This release fixes how the Docker image is published. The tool itself does not change. Tested with Actual server 26.11.0.

### Bug Fixes

- **The same image on GHCR and Docker Hub:** the release builds the multi-arch image once on GHCR, and copies it to Docker Hub as it is. Both registries now have the same digest for each tag. In 1.1.0, the two digests were different, but the amd64 and arm64 images in them were the same. ([#43](https://github.com/NicosKaralis/actual-crypto-sync/pull/43), [097aed5](https://github.com/NicosKaralis/actual-crypto-sync/commit/097aed509b97b53735d2a48bd92bcd7c4b0533fa))
- **The correct commit in the image labels:** the `org.opencontainers.image.revision` label and the `sha-<commit>` tag now come from the commit of the release tag. The 1.1.0 image was built by hand from a later commit of `main`, so it has the label and tag `sha-9865c12`, not `sha-a0f78a8`. Its code is the code of `v1.1.0`. ([#43](https://github.com/NicosKaralis/actual-crypto-sync/pull/43), [7970ea4](https://github.com/NicosKaralis/actual-crypto-sync/commit/7970ea4116cf01df5aa068c9a15cc8387e600c2b))
- **Text links on Docker Hub:** Docker Hub shows each badge of the README on its own line. Its overview now has one line of text links in place of the badges: GitHub, Releases, Changelog, Docs and Image on GHCR. The README on GitHub does not change. ([#45](https://github.com/NicosKaralis/actual-crypto-sync/pull/45), [a83306f](https://github.com/NicosKaralis/actual-crypto-sync/commit/a83306f85a3d0a1518d3d7248adccfd7aeddbc94))

### For contributors

- **The release jobs are separate from the release pull request:** in 1.1.0, a failure in the release pull request step stopped the image build. Now the release job runs alone, and the image, the milestone and the merge back depend only on it. The Release workflow can also run by hand for an existing tag. ([#39](https://github.com/NicosKaralis/actual-crypto-sync/pull/39), [ac827b6](https://github.com/NicosKaralis/actual-crypto-sync/commit/ac827b610a8c5fc8fc7e68dd740d98f4cbc93975))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## [1.1.0](https://github.com/NicosKaralis/actual-crypto-sync/compare/v1.0.0...v1.1.0) (2026-11-13)

This release adds more TRON tokens, a second price provider and a JSON Schema for the config. The image is now also on Docker Hub. Tested with Actual server 26.11.0.

### Features

- **More built-in TRON tokens:** USDD, TUSD, USD1, WBTC, WETH, JST, SUN, BTT, WIN and SUNDOG. A config uses them by their symbol, like TRX and USDT. On TRON, wrapped BTC and wrapped ETH are TRC20 tokens, so their symbols are WBTC and WETH. ([#28](https://github.com/NicosKaralis/actual-crypto-sync/pull/28), [c2146d7](https://github.com/NicosKaralis/actual-crypto-sync/commit/c2146d764e80a69cc2bf72f7aff143aac460a9f6))
- **Small prices in notes:** a price below 0.1 keeps 4 significant digits. For example, a note shows 0.0000002928 EUR for BTT, not 0.0000 EUR. ([#28](https://github.com/NicosKaralis/actual-crypto-sync/pull/28), [f92d2cc](https://github.com/NicosKaralis/actual-crypto-sync/commit/f92d2cca33cb8a4777ab25521676d28b4813ff90))
- **CoinGecko API keys:** set `demo_api_key` for a free Demo key, or `pro_api_key` for a paid Pro key. A key gives a higher rate limit. With `pro_api_key`, the tool uses the Pro API. ([#30](https://github.com/NicosKaralis/actual-crypto-sync/pull/30), [721dc24](https://github.com/NicosKaralis/actual-crypto-sync/commit/721dc24dc41c545584a394f889c11d25567ef07a))
- **CoinPaprika:** a second price provider. It needs no key. Put it after CoinGecko in `providers`. When CoinGecko fails or has no price for a token, the tool asks CoinPaprika. ([#30](https://github.com/NicosKaralis/actual-crypto-sync/pull/30), [e57cce6](https://github.com/NicosKaralis/actual-crypto-sync/commit/e57cce626620b9b4d3f16039702b2203345a8545))
- **JSON Schema for the config:** `config.schema.json`. Put the `yaml-language-server` line at the top of `config.yml`. Then an editor with YAML support checks the file and completes the keys. ([#32](https://github.com/NicosKaralis/actual-crypto-sync/pull/32), [f60c84b](https://github.com/NicosKaralis/actual-crypto-sync/commit/f60c84b849ad605846b57882221bd06fa46a65d1))
- **Custom tokens replace built-in tokens:** a `tokens:` entry with the symbol of a built-in token replaces that token in your config. A new built-in token therefore never breaks your config. ([#32](https://github.com/NicosKaralis/actual-crypto-sync/pull/32), [a35918f](https://github.com/NicosKaralis/actual-crypto-sync/commit/a35918f90e5e67e811d3f18c9b9649f91d88b8aa))
- **Docker Hub:** the image is also at `docker.io/nicoskaralis/actual-crypto-sync`. It has the same tags and the same digest as on GHCR. GHCR stays the main registry. ([#34](https://github.com/NicosKaralis/actual-crypto-sync/pull/34), [302590b](https://github.com/NicosKaralis/actual-crypto-sync/commit/302590b8770de1328faae06d2dafb169ead2b40f))
- **A patch release for each Actual version:** when Actual releases a new version, the tool gets a patch release for it. Renovate updates the tool 1 day after the Actual release. The patch release follows when all the tests pass, including the end-to-end tests against the new server. ([#37](https://github.com/NicosKaralis/actual-crypto-sync/pull/37), [57432c7](https://github.com/NicosKaralis/actual-crypto-sync/commit/57432c75d4fc7b2e87ef0421e849627caae82121), [3eace5a](https://github.com/NicosKaralis/actual-crypto-sync/commit/3eace5a3d8811798c57606ba7d975ec7e3dd6d3f))

### Bug Fixes

- **Unknown settings are errors:** an unknown setting of an explorer or a price provider now stops the tool with an error. The error lists the correct settings. Before, the tool ignored the setting, but the docs said that each unknown key is an error. Before you update, check the explorer and provider settings in your config for spelling mistakes. ([#32](https://github.com/NicosKaralis/actual-crypto-sync/pull/32), [69cf1bd](https://github.com/NicosKaralis/actual-crypto-sync/commit/69cf1bdee5d7f4953f0a5f82d62f35b94e70fa45))

### Documentation

- **Privacy and data:** a new section in the README tells which data the tool sends, and to which services. ([#26](https://github.com/NicosKaralis/actual-crypto-sync/pull/26), [14945f8](https://github.com/NicosKaralis/actual-crypto-sync/commit/14945f89fce9af156476e748fc5c6bffe007e3ab))

### For contributors

- **End-to-end tests:** each pull request runs the tool against a real Actual server in Docker. ([#22](https://github.com/NicosKaralis/actual-crypto-sync/pull/22), [fbe1ff6](https://github.com/NicosKaralis/actual-crypto-sync/commit/fbe1ff643cc5dc9a776f402c6d799a651bc0c1d0))
- **Weekly live checks:** each week, a workflow checks the built-in tokens, the explorers and the price providers against the real services. ([#29](https://github.com/NicosKaralis/actual-crypto-sync/pull/29), [17d9841](https://github.com/NicosKaralis/actual-crypto-sync/commit/17d98417bc5120d8197d19bff3eb68dd3752cef7))

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.

## 1.0.0 (2026-11-13)

The first release of actual-crypto-sync. It keeps off-budget [Actual Budget](https://actualbudget.org) accounts in line with the value of your crypto wallets. Each run reads the wallet balances and the prices, and writes one adjustment transaction per account per day. Tested with Actual server 26.11.0.

### Features

- **Chains:** TRON (TRX and TRC20 tokens) and Bitcoin. Each address is checked in full, so a typo is an error.
- **Block explorers:** TronGrid for TRON, and mempool.space or any mempool or Esplora instance for Bitcoin. With a list of explorers, the tool uses the next one when one fails.
- **Prices:** CoinGecko, in most fiat currencies.
- **Tokens:** TRX, USDT (TRC20) and BTC are built in, so a config uses them by their symbol. Any other token can be defined in the config.
- **Transactions:** one per account per day, with a note that shows the balance, the change since the last sync, the price and the value. A run on the same day updates the transaction, and the next day clears it.
- **Login to Actual:** a password, a session token (also for servers with OpenID), or an API key on servers that have them. Encrypted budgets work with `encryption_password`.
- **Config:** one YAML file. Secrets and wallets come from environment variables with `${VAR}`. The tool checks all of the config before it connects to anything.
- **Rate limits:** a serial mode for each explorer and price provider, and advice in the log when an API limits requests.
- **Logs:** text by default, or JSON with `LOG_FORMAT=json` for log systems. Wallets show only in a short form, and secrets never show.
- **Metrics and traces:** OpenTelemetry over OTLP/HTTP, with a metric for the time of the last successful sync.
- **CLI:** `--dry-run` reads everything and writes nothing. `--debug` logs each request.
- **Docker image:** `ghcr.io/nicoskaralis/actual-crypto-sync`, for amd64 and arm64.

See the [README](https://github.com/NicosKaralis/actual-crypto-sync#readme) to get started, and the [docs](https://github.com/NicosKaralis/actual-crypto-sync/tree/main/docs) for each setting.
