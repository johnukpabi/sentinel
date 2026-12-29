export type Bar = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type InstrumentId = "NVDA" | "AAPL" | "SPX" | "XAU" | "BTC" | "EUR";
export type TimeframeId = "5m" | "15m" | "1H" | "4H" | "1D";
export type OscId = "rsi" | "macd" | "stoch";

export type Instrument = {
  id: InstrumentId;
  symbol: string;
  name: string;
  venue: string;
  decimals: number;
  base: number;
  dailyVol: number;
  drift: number;
  volumeBase: number;
  seed: number;
};

export type Timeframe = {
  id: TimeframeId;
  label: string;
  seconds: number;
  vwapWindow: number;
};

export type Overlays = {
  ema9: boolean;
  ema21: boolean;
  sma50: boolean;
  bb: boolean;
  vwap: boolean;
};

export type Indicators = {
  ema9: (number | null)[];
  ema21: (number | null)[];
  sma50: (number | null)[];
  bbUp: (number | null)[];
  bbLo: (number | null)[];
  vwap: (number | null)[];
  rsi: (number | null)[];
  macd: (number | null)[];
  macdSignal: (number | null)[];
  macdHist: (number | null)[];
  stochK: (number | null)[];
  stochD: (number | null)[];
};

export type Bias = -1 | 0 | 1;

export type Stat = {
  id: string;
  label: string;
  value: string;
  gloss: string;
  bias: Bias;
};

export type Readout = {
  last: number;
  change: number;
  changePct: number;
  windowPct: number;
  score: number;
  total: number;
  bid: number;
  offer: number;
  stance: string;
  tally: string;
  cross: "golden" | "death" | null;
  narrative: string;
  stats: Stat[];
};

export const INSTRUMENTS: readonly Instrument[] = [
  {
    id: "NVDA",
    symbol: "NVDA",
    name: "NVIDIA",
    venue: "Nasdaq",
    decimals: 2,
    base: 138,
    dailyVol: 0.028,
    drift: 0.18,
    volumeBase: 42_000_000,
    seed: 1103,
  },
  {
    id: "AAPL",
    symbol: "AAPL",
    name: "Apple",
    venue: "Nasdaq",
    decimals: 2,
    base: 228,
    dailyVol: 0.016,
    drift: 0.08,
    volumeBase: 58_000_000,
    seed: 2041,
  },
  {
    id: "SPX",
    symbol: "SPX",
    name: "S&P 500",
    venue: "Index",
    decimals: 2,
    base: 5724,
    dailyVol: 0.009,
    drift: 0.07,
    volumeBase: 2_400_000_000,
    seed: 3307,
  },
  {
    id: "XAU",
    symbol: "XAU",
    name: "Gold",
    venue: "Spot",
    decimals: 2,
    base: 2684,
    dailyVol: 0.011,
    drift: 0.05,
    volumeBase: 180_000,
    seed: 4419,
  },
  {
    id: "BTC",
    symbol: "BTC",
    name: "Bitcoin",
    venue: "Spot",
    decimals: 0,
    base: 67420,
    dailyVol: 0.035,
    drift: 0.1,
    volumeBase: 18_500,
    seed: 5521,
  },
  {
    id: "EUR",
    symbol: "EUR",
    name: "Euro",
    venue: "FX",
    decimals: 5,
    base: 1.0842,
    dailyVol: 0.0048,
    drift: 0,
    volumeBase: 92_000,
    seed: 6637,
  },
];

export const TIMEFRAMES: readonly Timeframe[] = [
  { id: "5m", label: "5m", seconds: 300, vwapWindow: 78 },
  { id: "15m", label: "15m", seconds: 900, vwapWindow: 26 },
  { id: "1H", label: "1H", seconds: 3600, vwapWindow: 24 },
  { id: "4H", label: "4H", seconds: 14400, vwapWindow: 30 },
  { id: "1D", label: "1D", seconds: 86400, vwapWindow: 20 },
];

export const OSCILLATORS: readonly { id: OscId; label: string; hint: string }[] = [
  {
    id: "rsi",
    label: "RSI",
    hint: "RSI 14. Above 70 is stretched. Below 30 is washed out.",
  },
  {
    id: "macd",
    label: "MACD",
    hint: "MACD 12/26 with a 9-period signal. The histogram is the gap between them.",
  },
  {
    id: "stoch",
    label: "Stoch",
    hint: "Stochastic 14, 3. Where the close sits inside the recent high-low range.",
  },
];

export const DEFAULT_OVERLAYS: Overlays = {
  ema9: true,
  ema21: true,
  sma50: false,
  bb: true,
  vwap: false,
};

export function instrumentById(id: InstrumentId): Instrument {
  return INSTRUMENTS.find((item) => item.id === id) ?? INSTRUMENTS[0];
}

export function timeframeById(id: TimeframeId): Timeframe {
  return TIMEFRAMES.find((item) => item.id === id) ?? TIMEFRAMES[2];
}

export function isInstrumentId(value: unknown): value is InstrumentId {
  return typeof value === "string" && INSTRUMENTS.some((item) => item.id === value);
}

export function isTimeframeId(value: unknown): value is TimeframeId {
  return typeof value === "string" && TIMEFRAMES.some((item) => item.id === value);
}

export function isOscId(value: unknown): value is OscId {
  return value === "rsi" || value === "macd" || value === "stoch";
}

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: Rng): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(Math.PI * 2 * v);
}

function barVolatility(inst: Instrument, seconds: number): number {
  return inst.dailyVol * Math.sqrt(seconds / 86400);
}

export function stableNow(nowMs = Date.now()): number {
  return Math.floor(nowMs / 3_600_000) * 3_600_000;
}

export function generateSeries(inst: Instrument, tf: Timeframe, count = 240, nowMs = Date.now()): Bar[] {
  const rng = mulberry32(inst.seed * 10007 + tf.seconds);
  const vol = barVolatility(inst, tf.seconds);
  const end = Math.floor(nowMs / 1000 / tf.seconds) * tf.seconds;
  const start = end - (count - 1) * tf.seconds;
  let price = inst.base * (0.94 + rng() * 0.1);
  let regime = 0;
  let regimeLeft = 0;
  const bars: Bar[] = [];

  for (let i = 0; i < count; i++) {
    if (regimeLeft <= 0) {
      regime = (rng() - 0.46) * 2.4;
      regimeLeft = 14 + Math.floor(rng() * 36);
    }
    regimeLeft -= 1;
    const pull = Math.log(inst.base / price) * 0.05 * (tf.seconds / 86400);
    const cycle = Math.sin(i / 23 + inst.seed) * vol * 0.45;
    const ret =
      pull + inst.drift * (tf.seconds / (86400 * 365)) + regime * vol * 0.55 + cycle + gaussian(rng) * vol;
    const open = price;
    const close = Math.max(open * (1 + ret), 1e-8);
    const upperWick = Math.abs(gaussian(rng)) * vol * open * 0.55;
    const lowerWick = Math.abs(gaussian(rng)) * vol * open * 0.55;
    const high = Math.max(open, close) + upperWick;
    const low = Math.max(1e-8, Math.min(open, close) - lowerWick);
    const volume =
      inst.volumeBase * (0.5 + rng() * 0.9) * (1 + Math.abs(ret) / Math.max(vol, 1e-6));
    bars.push({ time: start + i * tf.seconds, open, high, low, close, volume });
    price = close;
  }

  return bars;
}

export function evolveSeries(bars: Bar[], inst: Instrument, tf: Timeframe, rng: Rng, roll: boolean): Bar[] {
  if (bars.length === 0) return bars;
  const next = bars.slice();
  const last = next[next.length - 1]!;
  const vol = barVolatility(inst, tf.seconds);

  if (!roll) {
    const shock = gaussian(rng) * vol * 0.18;
    const close = Math.max(last.close * (1 + shock), 1e-8);
    next[next.length - 1] = {
      ...last,
      close,
      high: Math.max(last.high, close),
      low: Math.min(last.low, close),
      volume: last.volume * (1 + Math.abs(shock) * 6),
    };
    return next;
  }

  const open = last.close;
  const ret = (rng() - 0.48) * vol * 0.7 + gaussian(rng) * vol;
  const close = Math.max(open * (1 + ret), 1e-8);
  const high = Math.max(open, close) + Math.abs(gaussian(rng)) * vol * open * 0.45;
  const low = Math.max(1e-8, Math.min(open, close) - Math.abs(gaussian(rng)) * vol * open * 0.45);
  next.push({
    time: last.time + tf.seconds,
    open,
    high,
    low,
    close,
    volume: inst.volumeBase * (0.55 + rng()) * (1 + Math.abs(ret) / Math.max(vol, 1e-6)),
  });
  return next.length > 320 ? next.slice(-280) : next;
}

export function createRng(inst: Instrument, tf: Timeframe): Rng {
  return mulberry32((inst.seed ^ tf.seconds ^ Math.floor(Date.now() / 1000)) >>> 0);
}

function sma(values: readonly number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i]!;
    if (i >= period) sum -= values[i - period]!;
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

function ema(values: readonly number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  const k = 2 / (period + 1);
  let sum = 0;
  let prev = 0;
  for (let i = 0; i < values.length; i++) {
    const value = values[i]!;
    if (i < period) {
      sum += value;
      if (i === period - 1) {
        prev = sum / period;
        out[i] = prev;
      }
    } else {
      prev = value * k + prev * (1 - k);
      out[i] = prev;
    }
  }
  return out;
}

function emaSparse(values: readonly (number | null)[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  const k = 2 / (period + 1);
  const seed: number[] = [];
  let prev = 0;
  let started = false;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (value == null || !Number.isFinite(value)) continue;
    if (!started) {
      seed.push(value);
      if (seed.length === period) {
        prev = seed.reduce((total, item) => total + item, 0) / period;
        out[i] = prev;
        started = true;
      }
    } else {
      prev = value * k + prev * (1 - k);
      out[i] = prev;
    }
  }
  return out;
}

function smaSparse(values: readonly (number | null)[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  for (let i = period - 1; i < values.length; i++) {
    let sum = 0;
    let ok = true;
    for (let j = i - period + 1; j <= i; j++) {
      const value = values[j];
      if (value == null || !Number.isFinite(value)) {
        ok = false;
        break;
      }
      sum += value;
    }
    if (ok) out[i] = sum / period;
  }
  return out;
}

function bollinger(values: readonly number[], period: number, mult: number) {
  const mid = sma(values, period);
  const upper: (number | null)[] = new Array(values.length).fill(null);
  const lower: (number | null)[] = new Array(values.length).fill(null);
  for (let i = period - 1; i < values.length; i++) {
    const mean = mid[i];
    if (mean == null) continue;
    let square = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const delta = values[j]! - mean;
      square += delta * delta;
    }
    const sd = Math.sqrt(square / period);
    upper[i] = mean + mult * sd;
    lower[i] = mean - mult * sd;
  }
  return { upper, lower };
}

function rsi(values: readonly number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const delta = values[i]! - values[i - 1]!;
    if (delta >= 0) gain += delta;
    else loss -= delta;
  }
  gain /= period;
  loss /= period;
  out[period] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = period + 1; i < values.length; i++) {
    const delta = values[i]! - values[i - 1]!;
    const up = delta > 0 ? delta : 0;
    const down = delta < 0 ? -delta : 0;
    gain = (gain * (period - 1) + up) / period;
    loss = (loss * (period - 1) + down) / period;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

function stochastic(bars: readonly Bar[], kPeriod = 14, dPeriod = 3) {
  const k: (number | null)[] = new Array(bars.length).fill(null);
  for (let i = kPeriod - 1; i < bars.length; i++) {
    let high = -Infinity;
    let low = Infinity;
    for (let j = i - kPeriod + 1; j <= i; j++) {
      high = Math.max(high, bars[j]!.high);
      low = Math.min(low, bars[j]!.low);
    }
    const close = bars[i]!.close;
    k[i] = high === low ? 50 : ((close - low) / (high - low)) * 100;
  }
  return { k, d: smaSparse(k, dPeriod) };
}

function rollingVwap(bars: readonly Bar[], window: number): (number | null)[] {
  const out: (number | null)[] = new Array(bars.length).fill(null);
  let priceVolume = 0;
  let volume = 0;
  for (let i = 0; i < bars.length; i++) {
    const bar = bars[i]!;
    const typical = (bar.high + bar.low + bar.close) / 3;
    priceVolume += typical * bar.volume;
    volume += bar.volume;
    if (i >= window) {
      const old = bars[i - window]!;
      const oldTypical = (old.high + old.low + old.close) / 3;
      priceVolume -= oldTypical * old.volume;
      volume -= old.volume;
    }
    if (i >= window - 1 && volume > 0) out[i] = priceVolume / volume;
  }
  return out;
}

export function computeIndicators(bars: readonly Bar[], vwapWindow: number): Indicators {
  const closes = bars.map((bar) => bar.close);
  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const macd = closes.map((_, index) => {
    const fast = ema12[index];
    const slow = ema26[index];
    return fast == null || slow == null ? null : fast - slow;
  });
  const macdSignal = emaSparse(macd, 9);
  const macdHist = macd.map((value, index) => {
    const signal = macdSignal[index];
    return value == null || signal == null ? null : value - signal;
  });
  const bands = bollinger(closes, 20, 2);
  const stoch = stochastic(bars);
  return {
    ema9: ema(closes, 9),
    ema21: ema(closes, 21),
    sma50: sma(closes, 50),
    bbUp: bands.upper,
    bbLo: bands.lower,
    vwap: rollingVwap(bars, vwapWindow),
    rsi: rsi(closes, 14),
    macd,
    macdSignal,
    macdHist,
    stochK: stoch.k,
    stochD: stoch.d,
  };
}

export type LinePoint = { time: number; value: number };

export function linePoints(bars: readonly Bar[], values: readonly (number | null)[]): LinePoint[] {
  const points: LinePoint[] = [];
  for (let i = 0; i < bars.length; i++) {
    const value = values[i];
    if (value != null && Number.isFinite(value)) points.push({ time: bars[i]!.time, value });
  }
  return points;
}

function at<T>(values: readonly T[], index: number): T | null {
  if (index < 0 || index >= values.length) return null;
  return values[index] ?? null;
}

function recentCross(
  fast: readonly (number | null)[],
  slow: readonly (number | null)[],
  lookback = 3,
): "golden" | "death" | null {
  const end = fast.length - 1;
  for (let i = end; i >= Math.max(1, end - lookback + 1); i--) {
    const nowFast = fast[i];
    const nowSlow = slow[i];
    const prevFast = fast[i - 1];
    const prevSlow = slow[i - 1];
    if (nowFast == null || nowSlow == null || prevFast == null || prevSlow == null) continue;
    if (prevFast <= prevSlow && nowFast > nowSlow) return "golden";
    if (prevFast >= prevSlow && nowFast < nowSlow) return "death";
  }
  return null;
}

export function formatPrice(value: number, decimals: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatSigned(value: number, decimals: number): string {
  const body = Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (value > 0) return `+${body}`;
  if (value < 0) return `-${body}`;
  return body;
}

export function formatPercent(value: number): string {
  const body = Math.abs(value).toFixed(2);
  if (value > 0) return `+${body}%`;
  if (value < 0) return `-${body}%`;
  return `${body}%`;
}

export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)}K`;
  return `${sign}${abs.toFixed(0)}`;
}

function formatStudy(value: number, decimals: number): string {
  const digits = Math.abs(value) >= 100 ? 2 : Math.min(5, Math.max(decimals, 2));
  return formatSigned(value, digits);
}

function stanceFrom(ratio: number): string {
  if (ratio >= 0.67) return "Strong bid";
  if (ratio >= 0.3) return "Bid";
  if (ratio <= -0.67) return "Strong offer";
  if (ratio <= -0.3) return "Offered";
  return "Balanced";
}

export function buildReadout(bars: readonly Bar[], inst: Instrument, indicators: Indicators): Readout | null {
  if (bars.length < 2) return null;
  const lastBar = bars[bars.length - 1]!;
  const prevBar = bars[bars.length - 2]!;
  const look = Math.min(20, bars.length - 1);
  const anchor = bars[bars.length - 1 - look]!.close;
  const last = lastBar.close;
  const change = last - prevBar.close;
  const changePct = (change / prevBar.close) * 100;
  const windowPct = (last - anchor) / anchor * 100;
  const i = bars.length - 1;

  const ema9 = at(indicators.ema9, i);
  const ema21 = at(indicators.ema21, i);
  const sma50 = at(indicators.sma50, i);
  const rsiValue = at(indicators.rsi, i);
  const macdValue = at(indicators.macd, i);
  const signalValue = at(indicators.macdSignal, i);
  const hist = at(indicators.macdHist, i);
  const prevHist = at(indicators.macdHist, i - 1);
  const stochK = at(indicators.stochK, i);
  const stochD = at(indicators.stochD, i);
  const upper = at(indicators.bbUp, i);
  const lower = at(indicators.bbLo, i);
  const vwap = at(indicators.vwap, i);
  const cross = recentCross(indicators.ema9, indicators.ema21);

  const votes: Bias[] = [];
  const push = (bias: Bias | null) => {
    if (bias != null) votes.push(bias);
  };

  push(ema9 == null || ema21 == null ? null : ema9 > ema21 ? 1 : ema9 < ema21 ? -1 : 0);
  push(sma50 == null ? null : last > sma50 ? 1 : last < sma50 ? -1 : 0);
  push(rsiValue == null ? null : rsiValue > 55 ? 1 : rsiValue < 45 ? -1 : 0);
  push(hist == null ? null : hist > 0 ? 1 : hist < 0 ? -1 : 0);
  push(stochK == null || stochD == null ? null : stochK > stochD ? 1 : stochK < stochD ? -1 : 0);
  push(vwap == null ? null : last > vwap ? 1 : last < vwap ? -1 : 0);

  const bid = votes.filter((vote) => vote > 0).length;
  const offer = votes.filter((vote) => vote < 0).length;
  const total = votes.length;
  const score = bid - offer;
  const ratio = total === 0 ? 0 : score / total;
  const stance = stanceFrom(ratio);
  const tally = bid === offer ? `${total} split` : bid > offer ? `${bid} of ${total} lean bid` : `${offer} of ${total} lean offer`;

  let histGloss = "Flat";
  let histBias: Bias = 0;
  if (hist != null && prevHist != null) {
    const delta = hist - prevHist;
    const widening = Math.abs(delta) > Math.max(Math.abs(hist) * 0.03, last * 1e-6);
    if (hist > 0 && widening && delta > 0) {
      histGloss = "Gap widening";
      histBias = 1;
    } else if (hist > 0) {
      histGloss = "Above signal";
      histBias = 1;
    } else if (hist < 0 && widening && delta < 0) {
      histGloss = "Gap widening";
      histBias = -1;
    } else if (hist < 0) {
      histGloss = "Below signal";
      histBias = -1;
    }
  }

  let percentB: number | null = null;
  let squeeze = false;
  if (upper != null && lower != null && upper !== lower) {
    percentB = (last - lower) / (upper - lower);
    const widths: number[] = [];
    for (let k = Math.max(0, i - 80); k <= i; k++) {
      const up = indicators.bbUp[k];
      const lo = indicators.bbLo[k];
      const mid = up != null && lo != null ? (up + lo) / 2 : null;
      if (up != null && lo != null && mid) widths.push((up - lo) / mid);
    }
    const bandwidth = widths[widths.length - 1];
    if (bandwidth != null && widths.length > 20) {
      const mean = widths.reduce((sum, value) => sum + value, 0) / widths.length;
      squeeze = bandwidth < mean * 0.72;
    }
  }

  const stats: Stat[] = [
    {
      id: "ema",
      label: "EMA 9 / 21",
      value: ema9 == null || ema21 == null ? "—" : ema9 > ema21 ? "Fast above" : ema9 < ema21 ? "Fast below" : "Tied",
      gloss:
        ema9 == null || ema21 == null
          ? "Warming up"
          : `${formatPrice(ema9, inst.decimals)} / ${formatPrice(ema21, inst.decimals)}`,
      bias: ema9 == null || ema21 == null ? 0 : ema9 > ema21 ? 1 : ema9 < ema21 ? -1 : 0,
    },
    {
      id: "sma",
      label: "SMA 50",
      value: sma50 == null ? "—" : last > sma50 ? "Above" : last < sma50 ? "Below" : "On it",
      gloss: sma50 == null ? "Warming up" : formatPrice(sma50, inst.decimals),
      bias: sma50 == null ? 0 : last > sma50 ? 1 : last < sma50 ? -1 : 0,
    },
    {
      id: "rsi",
      label: "RSI 14",
      value: rsiValue == null ? "—" : rsiValue.toFixed(1),
      gloss:
        rsiValue == null
          ? "Warming up"
          : rsiValue >= 70
            ? "Stretched"
            : rsiValue <= 30
              ? "Washed out"
              : rsiValue >= 55
                ? "Upper half"
                : rsiValue <= 45
                  ? "Lower half"
                  : "Midline",
      bias: rsiValue == null ? 0 : rsiValue > 55 ? 1 : rsiValue < 45 ? -1 : 0,
    },
    {
      id: "macd",
      label: "MACD",
      value: hist == null ? "—" : formatStudy(hist, inst.decimals),
      gloss: hist == null ? "Warming up" : histGloss,
      bias: histBias,
    },
    {
      id: "stoch",
      label: "Stoch 14",
      value: stochK == null ? "—" : stochK.toFixed(1),
      gloss:
        stochK == null || stochD == null
          ? "Warming up"
          : stochK > stochD
            ? `%K over %D ${stochD.toFixed(1)}`
            : stochK < stochD
              ? `%K under %D ${stochD.toFixed(1)}`
              : "Tied with %D",
      bias: stochK == null || stochD == null ? 0 : stochK > stochD ? 1 : stochK < stochD ? -1 : 0,
    },
    {
      id: "vwap",
      label: "VWAP",
      value: vwap == null ? "—" : last > vwap ? "Above" : last < vwap ? "Below" : "On it",
      gloss: vwap == null ? "Warming up" : formatPrice(vwap, inst.decimals),
      bias: vwap == null ? 0 : last > vwap ? 1 : last < vwap ? -1 : 0,
    },
  ];

  const sentences: string[] = [];
  if (cross === "golden") {
    sentences.push(`${inst.symbol} just crossed its 9-period average above the 21. That is a bullish cross.`);
  } else if (cross === "death") {
    sentences.push(`${inst.symbol} just crossed its 9-period average below the 21. That is a bearish cross.`);
  } else if (ema9 != null && ema21 != null && last > ema21 && ema9 > ema21) {
    sentences.push("The short trend is up. Price is above both averages, and the 9-period leads the 21.");
  } else if (ema9 != null && ema21 != null && last < ema21 && ema9 < ema21) {
    sentences.push("The short trend is down. Price is under both averages, and the 9-period trails the 21.");
  } else {
    sentences.push("The short trend is mixed. Price and the 9/21 averages are not stacked the same way.");
  }

  if (rsiValue != null) {
    if (rsiValue >= 70) sentences.push("RSI is stretched, above 70.");
    else if (rsiValue <= 30) sentences.push("RSI is washed out, below 30.");
    else if (rsiValue >= 55) sentences.push("RSI is in the upper half of its range.");
    else if (rsiValue <= 45) sentences.push("RSI is in the lower half of its range.");
    else sentences.push("RSI is near the midline.");
  }

  if (hist != null && macdValue != null && signalValue != null && prevHist != null) {
    const delta = hist - prevHist;
    const widening = Math.abs(delta) > Math.max(Math.abs(hist) * 0.03, last * 1e-6);
    if (hist > 0 && widening && delta > 0) sentences.push("MACD is above its signal and the gap is widening.");
    else if (hist > 0 && widening && delta < 0) sentences.push("MACD is above its signal, but the gap is narrowing.");
    else if (hist > 0) sentences.push("MACD is above its signal.");
    else if (hist < 0 && widening && delta < 0) sentences.push("MACD is below its signal and the gap is widening.");
    else if (hist < 0 && widening && delta > 0) sentences.push("MACD is below its signal, but the gap is narrowing.");
    else if (hist < 0) sentences.push("MACD is below its signal.");
    else sentences.push("MACD is flat against its signal.");
  }

  if (squeeze) sentences.push("Bollinger bands are tight. The range is coiling.");
  else if (percentB != null && percentB > 1) sentences.push("Price is outside the upper Bollinger band.");
  else if (percentB != null && percentB < 0) sentences.push("Price is outside the lower Bollinger band.");
  else if (percentB != null && percentB >= 0.8) sentences.push("Price is walking the upper Bollinger band.");
  else if (percentB != null && percentB <= 0.2) sentences.push("Price is walking the lower Bollinger band.");
  else if (percentB != null) sentences.push("Price is inside the bands, around the middle of the range.");

  if (stance === "Strong bid" || stance === "Bid") {
    sentences.push("Taken together, the tape leans toward buyers.");
  } else if (stance === "Strong offer" || stance === "Offered") {
    sentences.push("Taken together, the tape leans toward sellers.");
  } else {
    sentences.push("Taken together, neither side has a clean majority.");
  }

  return {
    last,
    change,
    changePct,
    windowPct,
    score,
    total,
    bid,
    offer,
    stance,
    tally,
    cross,
    narrative: sentences.join(" "),
    stats,
  };
}
