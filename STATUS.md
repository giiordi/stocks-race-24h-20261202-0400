# Local verification

Final `grade-local` dev result: **valid, finished, profitable, compliant**.

| Measure | Final result |
| --- | ---: |
| Net PnL after costs | +3.331953 USDC |
| Return | +0.3331953% |
| Filled orders, excluding terminal flatten | 22 |
| Rejected orders | 0 |
| Maximum drawdown | 0.3359476% |
| Net PnL with doubled fees | +1.288376 USDC |
| Determinism | Two executions, byte-identical action logs; L1 reproduced |
| Dev gate | PASS: net PnL > 0 |
| Dev guardrail check | PASS: 22 >= 20 fills; drawdown <= 25% |

Action log SHA-256: `6ebc4c1d50ef2bf09a14f6390321304d6853d37df9cdbd65e8e55e5a20438d20`.
Local result SHA-256: `47966e0327907dc44c9cf64fe7fce9238f2015ccc6c184f5c86b2d49da55a19f`.

Strategy:

- Confirm 90-minute momentum with 30/120-minute exponential trends, then rank by momentum relative to volatility.
- Hold at most two assets; build positions in three conditional stages, with volatility-aware size and pool-impact screening.
- Harvest four profit milestones; tighten the trailing stop after two harvests, retaining a smaller trend-following remainder.
- Exit on volatility-adjusted stops, trend reversal or eight hours held; stop new risk after a 15% portfolio drawdown.

Revision evidence: the first short-horizon implementation lost 16.314130 USDC on 36 fills. Replacing that behavior with longer trend confirmation and staged entries earned 4.447661 USDC on 13 fills. Adding profit milestones earned 3.633664 USDC on 22 fills. The final genuine revision tightened the trailing stop after two profit milestones; its result is reported above. All four completed grades reproduced their action logs.

The kit verified 35 files and re-derived all 5,760 dev bars from 172,540 pool-state samples. The SDK under `vendor/` is byte-for-byte identical to the kit SDK. Strategy code never reads the dataset or any runtime files.

Command used (kit unchanged):

```sh
TMPDIR=$PWD/tmp NODE_OPTIONS='--require=/tmp/makefun-local-spawn.cjs' \
  node ./stocks-race-24h-20261202-0400-kit/cli/makefun.mjs grade-local \
  --kit ./stocks-race-24h-20261202-0400-kit --bot . --driver process --worktree --json
```

Local environment limitation: the exact requested command initially failed at `git init` with `spawnSync git EPERM`. Minimal child-process probes confirmed this sandbox's Node pipe transport malfunctioned, including a child Node process receiving EOF before `hello`. A local preload outside the deliverable redirects synchronous pipes through temporary files and launches Node children through a transparent Python anonymous-pipe relay. It changes neither kit bytes, messages, strategy logic nor scoring. The final JSON is retained locally at `tmp/grade-final.json`; development transport helpers are not committed or needed by the bot.

The process driver used Node **24.22.1**, not the competition's pinned bot runtime Node **22.23.4**. Docker and the pinned runtime were not verified here. The kit also reports a grader Node version mismatch, so the official result hash will differ. The unseen race's profitability, 20-fill guardrail and drawdown guardrail cannot be verified from the dev result. No transcript bundle, authorship gate, GitHub creation, push or submission was performed; the parent handles those steps.

README badges use the locally configured GitHub account `giiordi` and planned repository `stocks-race-24h-20261202-0400`. The parent must update the badge paths before submission if it chooses a different repository. Live badges have not been checked against a created repository.

Commit handoff: this session's sandbox mounts the original `.git` directory read-only (`git add` fails creating `.git/index.lock`). The completed commit is therefore made in `tmp/delivery.git`, a writable clone preserving the original anchor and LICENSE commits, and exported as `tmp/delivery.bundle`. The parent can import it with `git fetch tmp/delivery.bundle HEAD`, then adopt `FETCH_HEAD` after moving aside the matching untracked deliverables if Git requires it. The original checkout's HEAD cannot be advanced from this sandbox.
