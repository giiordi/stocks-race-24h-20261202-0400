import { runBars, type OrderInput } from './vendor/makefun-bars.ts';

// Price ratios are scale independent. Money and quantities stay in integer units.
interface Track {
  closes: number[];
  fast: number;
  slow: number;
  variance: number;
  peak: number;
  entered: number;
  cooldown: number;
  lastAdd: number;
  layers: number;
  harvested: number;
}

const tracks = new Map<string, Track>();
let highEquity = 0;
let halted = false;

await runBars({
  onBatch(state, batch) {
    const orders: OrderInput[] = [];
    const equity = Number(state.equity);
    highEquity = Math.max(highEquity, equity);
    if (equity < highEquity * 0.85) halted = true;

    for (const fill of batch.fills) {
      if (fill.status !== 'filled') continue;
      const t = tracks.get(fill.symbol);
      if (!t) continue;
      if (fill.side === 'buy') {
        if (t.layers === 0) t.entered = batch.seq;
        t.layers++;
        t.lastAdd = batch.seq;
        t.peak = Math.max(t.peak, Number(fill.price));
      } else if (!state.positions.has(fill.symbol)) {
        t.cooldown = batch.seq + 45;
        t.peak = 0;
        t.layers = 0;
        t.harvested = 0;
      } else {
        t.harvested++;
      }
    }

    const candidates: { symbol: string; score: number; risk: number; adding: boolean }[] = [];
    for (const bar of batch.bars) {
      const c = Number(bar.c);
      let t = tracks.get(bar.symbol);
      if (!t) {
        t = { closes: [], fast: c, slow: c, variance: 0, peak: 0, entered: 0, cooldown: 0, lastAdd: 0, layers: 0, harvested: 0 };
        tracks.set(bar.symbol, t);
      }
      const previous = t.closes.at(-1) ?? c;
      const change = c / previous - 1;
      t.variance = t.variance * 0.96 + change * change * 0.04;
      t.fast += (c - t.fast) * (2 / 31);
      t.slow += (c - t.slow) * (2 / 121);
      t.closes.push(c);
      if (t.closes.length > 121) t.closes.shift();
      const held = state.positions.get(bar.symbol);
      const sigma = Math.sqrt(t.variance);
      const stop = Math.max(0.009, Math.min(0.025, sigma * 14));
      const momentum = t.closes.length > 90 ? c / t.closes.at(-91)! - 1 : 0;
      const spread = t.fast / t.slow - 1;
      const trending = t.closes.length >= 121 && momentum > 0.006 && spread > 0.0015 && c >= t.fast;
      if (held) {
        t.peak = Math.max(c, t.peak);
        const value = Number(state.value(bar.symbol, held.qty));
        const age = batch.seq - t.entered;
        const loss = value / Number(held.cost) - 1;
        const reversal = age >= 60 && t.fast < t.slow && momentum < -0.003;
        // Once two targets paid, protect the remaining runner more closely.
        // Before that point it retains the full volatility-adjusted breathing room.
        const trailingDistance = t.harvested >= 2 ? stop * 0.65 : stop;
        if (halted || loss < -stop || c < t.peak * (1 - trailingDistance) || reversal || age >= 480) {
          orders.push({ side: 'sell', symbol: bar.symbol, qty: held.qty, max_slippage_bps: 300 });
        } else if (t.harvested < 4 && loss >= 0.004 * (t.harvested + 1)) {
          // Release one fifth of the original holding at each profit milestone.
          // Confirmed fills advance the ladder; rejected orders remain retryable.
          const portion = held.qty / BigInt(5 - t.harvested);
          if (state.value(bar.symbol, portion) >= BigInt(state.hello.fees.min_notional_quote_units)) {
            orders.push({ side: 'sell', symbol: bar.symbol, qty: portion, max_slippage_bps: 200 });
          }
        } else if (trending && t.layers < 3 && batch.seq - t.lastAdd >= 10 && loss > 0.0005) {
          candidates.push({ symbol: bar.symbol, score: momentum / Math.max(0.0002, sigma), risk: stop, adding: true });
        }
      } else if (!halted && !state.warmingUp && batch.seq >= t.cooldown) {
        // A positive move must clear estimated round-trip friction with room to spare.
        if (trending) {
          candidates.push({ symbol: bar.symbol, score: momentum / Math.max(0.0002, sigma), risk: stop, adding: false });
        }
      }
    }

    if (state.warmingUp) return [];
    candidates.sort((a, b) => b.score - a.score || (a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0));
    let cash = state.cash;
    let occupied = state.positions.size;
    for (const candidate of candidates) {
      if (!candidate.adding && occupied >= Math.min(2, state.hello.caps.max_open_positions)) continue;
      const weight = Math.min(0.15, 0.0015 / candidate.risk);
      let amount = BigInt(Math.floor(equity * weight));
      if (amount > state.weightRoom(candidate.symbol)) amount = state.weightRoom(candidate.symbol);
      if (amount > cash) amount = cash;
      if (amount < BigInt(state.hello.fees.min_notional_quote_units)) continue;
      if ((state.impactBps(candidate.symbol, amount) ?? 10000n) > 15n) continue;
      orders.push({ side: 'buy', symbol: candidate.symbol, notional_quote_units: amount, max_slippage_bps: 100 });
      cash -= amount;
      if (!candidate.adding) occupied++;
    }
    return orders.slice(0, state.hello.caps.max_orders_per_bar);
  },
});
