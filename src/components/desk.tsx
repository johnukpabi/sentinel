import { useEffect, useMemo, useRef, useState } from "react";
import { Navigation } from "lucide-react";
import { OscChart, PriceChart } from "@/components/charts";
import {
  DEFAULT_OVERLAYS,
  INSTRUMENTS,
  OSCILLATORS,
  TIMEFRAMES,
  buildReadout,
  computeIndicators,
  createRng,
  evolveSeries,
  formatPercent,
  formatPrice,
  generateSeries,
  instrumentById,
  isInstrumentId,
  isOscId,
  isTimeframeId,
  stableNow,
  timeframeById,
  type Bias,
  type InstrumentId,
  type OscId,
  type Overlays,
  type TimeframeId,
} from "@/lib/market";

const STORAGE_KEY = "vane.desk.v1";

const TONE: Record<Bias, string> = {
  1: "text-up",
  [-1]: "text-down",
  0: "text-muted",
};

function toneClass(value: number): string {
  if (value > 0) return "text-up";
  if (value < 0) return "text-down";
  return "text-muted";
}

const press = "transition-transform duration-150 ease-out active:scale-[0.96]";

export function Desk() {
  const [symbol, setSymbol] = useState<InstrumentId>("NVDA");
  const [tf, setTf] = useState<TimeframeId>("1H");
  const [osc, setOsc] = useState<OscId>("rsi");
  const [overlays, setOverlays] = useState<Overlays>(DEFAULT_OVERLAYS);
  const [hydrated, setHydrated] = useState(false);
  const [bars, setBars] = useState<ReturnType<typeof generateSeries>>(() =>
    generateSeries(instrumentById("NVDA"), timeframeById("1H"), 240, stableNow()),
  );
  const barsRef = useRef<ReturnType<typeof generateSeries> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<{
          symbol: unknown;
          tf: unknown;
          osc: unknown;
          overlays: Partial<Overlays>;
        }>;
        if (isInstrumentId(saved.symbol)) setSymbol(saved.symbol);
        if (isTimeframeId(saved.tf)) setTf(saved.tf);
        if (isOscId(saved.osc)) setOsc(saved.osc);
        if (saved.overlays && typeof saved.overlays === "object") {
          setOverlays({ ...DEFAULT_OVERLAYS, ...pickOverlays(saved.overlays) });
        }
      }
    } catch {
      // Ignore a corrupt local preference and keep the defaults.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ symbol, tf, osc, overlays }));
  }, [hydrated, symbol, tf, osc, overlays]);

  useEffect(() => {
    if (!hydrated) return;
    const inst = instrumentById(symbol);
    const frame = timeframeById(tf);
    const series = generateSeries(inst, frame, 240, stableNow());
    barsRef.current = series;
    setBars(series);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rng = createRng(inst, frame);
    let ticks = 0;
    const id = window.setInterval(() => {
      ticks += 1;
      const current = barsRef.current;
      if (!current) return;
      const next = evolveSeries(current, inst, frame, rng, ticks % 7 === 0);
      barsRef.current = next;
      setBars(next);
    }, 1400);
    return () => window.clearInterval(id);
  }, [hydrated, symbol, tf]);

  const inst = instrumentById(symbol);
  const frame = timeframeById(tf);
  const indicators = useMemo(
    () => (bars ? computeIndicators(bars, frame.vwapWindow) : null),
    [bars, frame.vwapWindow],
  );
  const readout = useMemo(
    () => (bars && indicators ? buildReadout(bars, inst, indicators) : null),
    [bars, indicators, inst],
  );
  const oscMeta = OSCILLATORS.find((item) => item.id === osc) ?? OSCILLATORS[0];
  const meter = readout && readout.total > 0 ? ((readout.score / readout.total + 1) / 2) * 100 : 50;

  function toggle(key: keyof Overlays) {
    setOverlays((current) => ({ ...current, [key]: !current[key] }));
  }

  const overlayItems: { key: keyof Overlays; label: string; swatch: string }[] = [
    { key: "ema9", label: "EMA 9", swatch: "bg-brass" },
    { key: "ema21", label: "EMA 21", swatch: "bg-paper" },
    { key: "sma50", label: "SMA 50", swatch: "bg-muted" },
    { key: "bb", label: "Bands", swatch: "border border-faint bg-transparent" },
    { key: "vwap", label: "VWAP", swatch: "rounded-sm bg-brass" },
  ];

  return (
    <main className="min-h-dvh overflow-x-clip">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-col gap-3 px-3 py-3 sm:px-5 lg:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Navigation className="size-4 text-brass" aria-hidden="true" />
                <h1 className="text-lg font-semibold tracking-tight text-balance">Vane</h1>
                <span className="hidden text-sm text-faint sm:inline">Indicator desk</span>
              </div>
              <p className="mt-1 truncate text-sm text-muted">
                <span className="text-paper">{inst.name}</span>
                <span className="text-faint"> · {inst.venue}</span>
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-2xl font-medium tabular-nums tracking-tight sm:text-3xl">
                {readout ? formatPrice(readout.last, inst.decimals) : "—"}
              </p>
              <p className={`font-mono text-sm tabular-nums ${readout ? toneClass(readout.change) : "text-muted"}`}>
                {readout ? `${formatPriceDelta(readout.change, inst.decimals)} · ${formatPercent(readout.changePct)}` : "—"}
                <span className="text-faint"> print</span>
              </p>
              <p className={`font-mono text-xs tabular-nums ${readout ? toneClass(readout.windowPct) : "text-muted"}`}>
                {readout ? formatPercent(readout.windowPct) : "—"}
                <span className="text-faint"> 20-bar</span>
              </p>
            </div>
          </div>

          <div
            className="flex gap-2 overflow-x-auto [scrollbar-width:none]"
            role="group"
            aria-label="Symbol"
          >
            {INSTRUMENTS.map((item) => {
              const selected = item.id === symbol;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSymbol(item.id)}
                  className={`h-11 shrink-0 rounded-lg px-3 text-sm ${press} ${
                    selected ? "bg-brass font-medium text-ink" : "text-muted hover:bg-panel hover:text-paper"
                  }`}
                >
                  {item.symbol}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Timeframe">
              {TIMEFRAMES.map((item) => {
                const selected = item.id === tf;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTf(item.id)}
                    className={`h-11 shrink-0 border-b-2 px-3 text-sm ${press} ${
                      selected ? "border-brass font-medium text-paper" : "border-transparent text-faint hover:text-paper"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="flex shrink-0 items-center gap-2 text-xs text-faint">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="vane-pulse absolute inline-flex size-full rounded-full bg-brass" />
                <span className="relative size-2 rounded-full bg-brass" />
              </span>
              Simulated
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-screen-2xl lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 px-3 py-3 sm:px-5 lg:px-6 lg:py-4">
          <section className="overflow-hidden rounded-xl bg-panel shadow-border" aria-label="Price chart">
            <div
              className="flex gap-1 overflow-x-auto border-b border-line px-2 py-2 [scrollbar-width:none]"
              role="group"
              aria-label="Overlays"
            >
              {overlayItems.map((item) => {
                const on = overlays[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(item.key)}
                    className={`flex h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm ${press} ${
                      on ? "bg-panel-2 text-paper" : "text-faint"
                    }`}
                  >
                    <span className={`size-2 rounded-full ${item.swatch} ${on ? "" : "opacity-35"}`} />
                    {item.label}
                  </button>
                );
              })}
            </div>
            {bars && indicators ? (
              <PriceChart
                key={`${symbol}-${tf}`}
                bars={bars}
                indicators={indicators}
                overlays={overlays}
                decimals={inst.decimals}
                seconds={frame.seconds}
              />
            ) : (
              <div className="flex h-80 items-center justify-center text-sm text-muted">Setting the tape…</div>
            )}
          </section>

          <section className="mt-3 overflow-hidden rounded-xl bg-panel shadow-border" aria-label="Oscillator">
            <div className="flex items-center justify-between gap-3 border-b border-line px-2">
              <div className="flex gap-1" role="tablist" aria-label="Oscillator">
                {OSCILLATORS.map((item) => {
                  const selected = item.id === osc;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setOsc(item.id)}
                      className={`h-11 rounded-lg px-3 text-sm ${press} ${
                        selected ? "font-medium text-brass" : "text-faint hover:text-paper"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <p className="hidden truncate pr-2 text-xs text-faint md:block">{oscMeta.hint}</p>
            </div>
            {bars && indicators ? (
              <div role="tabpanel">
                <OscChart
                  key={`${symbol}-${tf}-${osc}`}
                  bars={bars}
                  indicators={indicators}
                  osc={osc}
                  decimals={inst.decimals}
                />
              </div>
            ) : (
              <div className="h-36" />
            )}
            <p className="border-t border-line px-3 py-2 text-xs leading-relaxed text-pretty text-faint md:hidden">
              {oscMeta.hint}
            </p>
          </section>
        </div>

        <aside className="min-w-0 border-line px-3 py-4 sm:px-5 lg:sticky lg:top-0 lg:self-start lg:border-l lg:px-5 lg:py-4">
          <p className="text-xs tracking-wide text-faint uppercase">Tape read</p>
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-tight text-balance">{readout?.stance ?? "Reading"}</h2>
            <p className="font-mono text-xs tabular-nums text-muted">{readout?.tally ?? "—"}</p>
          </div>
          <div className="relative mt-3 h-8">
            <div className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-line" />
            <div className="absolute top-1/2 left-1/2 h-2 w-px -translate-y-1/2 bg-faint" />
            <div
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brass transition-[left] duration-200 ease-out"
              style={{ left: `${meter}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-faint">
            <span>Offer</span>
            <span>Bid</span>
          </div>

          {readout?.cross === "golden" ? (
            <p className="mt-3 text-sm text-up">9-period crossed above the 21.</p>
          ) : null}
          {readout?.cross === "death" ? (
            <p className="mt-3 text-sm text-down">9-period crossed below the 21.</p>
          ) : null}

          <dl className="mt-4 grid grid-cols-2 gap-2">
            {(readout?.stats ?? PLACEHOLDER_STATS).map((stat) => (
              <div key={stat.id} className="rounded-lg bg-panel px-3 py-2">
                <dt className="text-xs text-faint">{stat.label}</dt>
                <dd className={`mt-1 font-mono text-sm tabular-nums ${TONE[stat.bias]}`}>{stat.value}</dd>
                <p className="mt-0.5 truncate text-xs text-muted">{stat.gloss}</p>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm leading-relaxed text-pretty text-paper">
            {readout?.narrative ?? "The studies need a moment of tape before they can agree on anything."}
          </p>
          <p className="mt-4 text-xs leading-relaxed text-pretty text-faint">
            Simulated prints for study. Periods are the classics: EMA 9/21, SMA 50, Bollinger 20/2, RSI 14, MACD
            12/26/9, stochastic 14/3. Not a live feed and not advice.
          </p>
        </aside>
      </div>
    </main>
  );
}

const PLACEHOLDER_STATS = [
  { id: "ema", label: "EMA 9 / 21", value: "—", gloss: "Warming up", bias: 0 as Bias },
  { id: "sma", label: "SMA 50", value: "—", gloss: "Warming up", bias: 0 as Bias },
  { id: "rsi", label: "RSI 14", value: "—", gloss: "Warming up", bias: 0 as Bias },
  { id: "macd", label: "MACD", value: "—", gloss: "Warming up", bias: 0 as Bias },
  { id: "stoch", label: "Stoch 14", value: "—", gloss: "Warming up", bias: 0 as Bias },
  { id: "vwap", label: "VWAP", value: "—", gloss: "Warming up", bias: 0 as Bias },
];

function formatPriceDelta(value: number, decimals: number): string {
  const body = formatPrice(Math.abs(value), decimals);
  if (value > 0) return `+${body}`;
  if (value < 0) return `-${body}`;
  return body;
}

function pickOverlays(value: Partial<Overlays>): Partial<Overlays> {
  const next: Partial<Overlays> = {};
  (["ema9", "ema21", "sma50", "bb", "vwap"] as const).forEach((key) => {
    if (typeof value[key] === "boolean") next[key] = value[key];
  });
  return next;
}
