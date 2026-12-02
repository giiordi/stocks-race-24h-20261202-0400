# Patient Current

[![make.fun competition](https://make.fun/badge/stocks-race-24h-20261202-0400.svg)](https://make.fun/competitions/stocks-race-24h-20261202-0400?ref=v0wjehd6)
[![Live rank](https://make.fun/badge/stocks-race-24h-20261202-0400/giiordi/stocks-race-24h-20261202-0400/rank.svg)](https://make.fun/competitions/stocks-race-24h-20261202-0400?ref=v0wjehd6)
[![Live reward](https://make.fun/badge/stocks-race-24h-20261202-0400/giiordi/stocks-race-24h-20261202-0400/reward.svg)](https://make.fun/competitions/stocks-race-24h-20261202-0400?ref=v0wjehd6)

An original, deterministic, long-only stock-token bot for the official make.fun 24-hour race. It trades NVDAX, QQQX, SPYX and TSLAX with paper USDC under `agent-fun/bars-replay/v1`.

The strategy waits for a 90-minute advance confirmed by 30/120-minute exponential trends. It ranks qualifying assets by momentum relative to recent volatility and holds at most two assets. Each position builds through up to three separate entries, adding only after continued strength. Sizing limits the estimated loss at the initial stop and screens pool impact before buying.

Four profit milestones release exposure gradually. A volatility-adjusted trailing stop tightens after two profit milestones; trend reversals, an eight-hour holding limit and a 15% portfolio drawdown brake also exit positions. Signals use only bars received so far. There are no asset-specific exceptions, fitted dates, external data, network calls, clock reads or random decisions.

Run with Node 22.18 or newer:

```sh
node main.ts
```

The bot reads newline-delimited `hello`, `batch` and `done` messages on stdin and writes exactly one reply for each batch. The unchanged official SDK in `vendor/` handles the protocol; all strategy logic is in `main.ts`. No dependencies or installation are required. Exact dev results and local verification limitations are in [STATUS.md](STATUS.md). Race-window profitability, trade count and drawdown remain unverified until the unseen race runs.

Built for [make.fun](https://make.fun/?ref=v0wjehd6), referral **v0wjehd6**. MIT licensed.
