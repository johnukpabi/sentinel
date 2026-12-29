import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Bar as PriceBar, Indicators, OscId, Overlays } from "@/lib/market";
import { formatCompact, formatPrice } from "@/lib/market";

const VIEW = 120;

type Row = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  candle: [number, number];
  ema9: number | null;
  ema21: number | null;
  sma50: number | null;
  bbUp: number | null;
  bbLo: number | null;
  vwap: number | null;
  rsi: number | null;
  macd: number | null;
  macdSignal: number | null;
  macdHist: number | null;
  stochK: number | null;
  stochD: number | null;
};

type CandleProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: Row;
};

function rowsFrom(bars: readonly PriceBar[], indicators: Indicators): Row[] {
  const start = Math.max(0, bars.length - VIEW);
  const rows: Row[] = [];
  for (let i = start; i < bars.length; i++) {
    const bar = bars[i]!;
    rows.push({
      time: bar.time,
      open: bar.open,
      high: bar.high,
      low: bar.low,
      close: bar.close,
      volume: bar.volume,
      candle: [bar.low, bar.high],
      ema9: indicators.ema9[i] ?? null,
      ema21: indicators.ema21[i] ?? null,
      sma50: indicators.sma50[i] ?? null,
      bbUp: indicators.bbUp[i] ?? null,
      bbLo: indicators.bbLo[i] ?? null,
      vwap: indicators.vwap[i] ?? null,
      rsi: indicators.rsi[i] ?? null,
      macd: indicators.macd[i] ?? null,
      macdSignal: indicators.macdSignal[i] ?? null,
      macdHist: indicators.macdHist[i] ?? null,
      stochK: indicators.stochK[i] ?? null,
      stochD: indicators.stochD[i] ?? null,
    });
  }
  return rows;
}

function formatAxis(time: number, seconds: number): string {
  const date = new Date(time * 1000);
  if (seconds >= 86400) return format(date, "MMM d");
  if (seconds >= 3600) return format(date, "MMM d HH:mm");
  return format(date, "HH:mm");
}

function priceDomain(rows: readonly Row[], overlays: Overlays): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  const take = (value: number | null) => {
    if (value == null || !Number.isFinite(value)) return;
    lo = Math.min(lo, value);
    hi = Math.max(hi, value);
  };
  for (const row of rows) {
    take(row.low);
    take(row.high);
    if (overlays.ema9) take(row.ema9);
    if (overlays.ema21) take(row.ema21);
    if (overlays.sma50) take(row.sma50);
    if (overlays.bb) {
      take(row.bbUp);
      take(row.bbLo);
    }
    if (overlays.vwap) take(row.vwap);
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (lo === hi) return [lo * 0.99, hi * 1.01];
  const pad = (hi - lo) * 0.08;
  return [lo - pad, hi + pad];
}

function CandleShape({ x = 0, y = 0, width = 0, height = 0, payload }: CandleProps) {
  if (!payload) return null;
  const { open, close, high, low } = payload;
  const range = high - low || 1;
  const yOf = (price: number) => y + ((high - price) / range) * height;
  const top = yOf(Math.max(open, close));
  const bottom = yOf(Math.min(open, close));
  const body = Math.max(1, bottom - top);
  const cx = x + width / 2;
  const bodyWidth = Math.max(width * 0.64, 1.5);
  const color = close >= open ? "var(--color-up)" : "var(--color-down)";
  return (
    <g>
      <line x1={cx} x2={cx} y1={y} y2={y + Math.max(height, 1)} stroke={color} strokeWidth={1} />
      <rect x={cx - bodyWidth / 2} y={top} width={bodyWidth} height={body} fill={color} />
    </g>
  );
}

function axisTick(size = 12) {
  return { fill: "var(--color-muted)", fontSize: size, fontFamily: "IBM Plex Sans, sans-serif" };
}

function Tip({
  active,
  payload,
  decimals,
}: {
  active?: boolean;
  payload?: { payload?: Row }[];
  decimals: number;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const up = row.close >= row.open;
  return (
    <div className="rounded-lg bg-panel-2 px-3 py-2 font-mono text-xs leading-5 text-paper shadow-border">
      <p className="text-muted">{format(new Date(row.time * 1000), "MMM d HH:mm")}</p>
      <p>O {formatPrice(row.open, decimals)}</p>
      <p>H {formatPrice(row.high, decimals)}</p>
      <p>L {formatPrice(row.low, decimals)}</p>
      <p className={up ? "text-up" : "text-down"}>C {formatPrice(row.close, decimals)}</p>
      <p className="text-muted">V {formatCompact(row.volume)}</p>
    </div>
  );
}

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function PriceChart({
  bars,
  indicators,
  overlays,
  decimals,
  seconds,
}: {
  bars: PriceBar[];
  indicators: Indicators;
  overlays: Overlays;
  decimals: number;
  seconds: number;
}) {
  const mounted = useMounted();
  const [hover, setHover] = useState<Row | null>(null);
  const data = useMemo(() => rowsFrom(bars, indicators), [bars, indicators]);
  const domain = useMemo(() => priceDomain(data, overlays), [data, overlays]);
  const maxVolume = useMemo(() => data.reduce((max, row) => Math.max(max, row.volume), 0), [data]);
  const shown = hover ?? data[data.length - 1] ?? null;
  const up = shown != null && shown.close >= shown.open;

  return (
    <div>
      <div className="flex h-8 items-center gap-3 overflow-hidden px-3 font-mono text-xs tabular-nums text-muted">
        {shown ? (
          <>
            <span>O {formatPrice(shown.open, decimals)}</span>
            <span>H {formatPrice(shown.high, decimals)}</span>
            <span>L {formatPrice(shown.low, decimals)}</span>
            <span className={up ? "text-up" : "text-down"}>C {formatPrice(shown.close, decimals)}</span>
            <span className="text-faint">{hover ? "Crosshair" : "Last"}</span>
          </>
        ) : (
          <span>Setting the tape…</span>
        )}
      </div>
      <div className="h-72 w-full md:h-80 lg:h-96">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              syncId="vane"
              margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
              onMouseMove={(state) => {
                const row = state?.activePayload?.[0]?.payload as Row | undefined;
                setHover(row ?? null);
              }}
              onMouseLeave={() => setHover(null)}
            >
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis
                dataKey="time"
                tickFormatter={(time: number) => formatAxis(time, seconds)}
                minTickGap={56}
                tick={axisTick()}
                axisLine={{ stroke: "var(--color-line)" }}
                tickLine={false}
              />
              <YAxis
                yAxisId="price"
                orientation="right"
                domain={domain}
                width={68}
                tickFormatter={(value: number) => formatPrice(value, decimals)}
                tick={axisTick()}
                axisLine={false}
                tickLine={false}
              />
              <YAxis yAxisId="volume" hide domain={[0, maxVolume * 5 || 1]} />
              <Tooltip
                content={<Tip decimals={decimals} />}
                cursor={{ stroke: "var(--color-brass)", strokeOpacity: 0.45 }}
                isAnimationActive={false}
              />
              <Bar yAxisId="volume" dataKey="volume" isAnimationActive={false} maxBarSize={8}>
                {data.map((row) => (
                  <Cell
                    key={row.time}
                    fill={row.close >= row.open ? "var(--color-up)" : "var(--color-down)"}
                    fillOpacity={0.35}
                  />
                ))}
              </Bar>
              <Bar
                yAxisId="price"
                dataKey="candle"
                isAnimationActive={false}
                maxBarSize={9}
                shape={(props: CandleProps) => <CandleShape {...props} />}
              />
              {overlays.bb ? (
                <Line
                  yAxisId="price"
                  type="monotone"
                  dataKey="bbUp"
                  stroke="var(--color-faint)"
                  strokeDasharray="3 4"
                  strokeWidth={1}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              ) : null}
              {overlays.bb ? (
                <Line
                  yAxisId="price"
                  type="monotone"
                  dataKey="bbLo"
                  stroke="var(--color-faint)"
                  strokeDasharray="3 4"
                  strokeWidth={1}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              ) : null}
              {overlays.sma50 ? (
                <Line
                  yAxisId="price"
                  type="monotone"
                  dataKey="sma50"
                  stroke="var(--color-muted)"
                  strokeDasharray="5 4"
                  strokeWidth={1}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              ) : null}
              {overlays.vwap ? (
                <Line
                  yAxisId="price"
                  type="monotone"
                  dataKey="vwap"
                  stroke="var(--color-brass)"
                  strokeDasharray="1 3"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              ) : null}
              {overlays.ema21 ? (
                <Line
                  yAxisId="price"
                  type="monotone"
                  dataKey="ema21"
                  stroke="var(--color-paper)"
                  strokeWidth={1.25}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              ) : null}
              {overlays.ema9 ? (
                <Line
                  yAxisId="price"
                  type="monotone"
                  dataKey="ema9"
                  stroke="var(--color-brass)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              ) : null}
            </ComposedChart>
          </ResponsiveContainer>
        ) : null}
      </div>
    </div>
  );
}

export function OscChart({
  bars,
  indicators,
  osc,
  decimals,
}: {
  bars: PriceBar[];
  indicators: Indicators;
  osc: OscId;
  decimals: number;
}) {
  const mounted = useMounted();
  const data = useMemo(() => rowsFrom(bars, indicators), [bars, indicators]);
  const digits = Math.min(5, Math.max(2, decimals));

  return (
    <div className="h-36 w-full md:h-40">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} syncId="vane" margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey="time" hide />
            <YAxis
              orientation="right"
              domain={osc === "macd" ? ["auto", "auto"] : [0, 100]}
              width={68}
              tickFormatter={(value: number) => (osc === "macd" ? value.toFixed(digits > 2 ? 4 : 2) : value.toFixed(0))}
              tick={axisTick(11)}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={() => null} cursor={{ stroke: "var(--color-brass)", strokeOpacity: 0.35 }} />
            {osc === "rsi" ? (
              <>
                <ReferenceLine y={70} stroke="var(--color-faint)" strokeDasharray="3 4" />
                <ReferenceLine y={30} stroke="var(--color-faint)" strokeDasharray="3 4" />
                <Line
                  type="monotone"
                  dataKey="rsi"
                  stroke="var(--color-brass)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              </>
            ) : null}
            {osc === "stoch" ? (
              <>
                <ReferenceLine y={80} stroke="var(--color-faint)" strokeDasharray="3 4" />
                <ReferenceLine y={20} stroke="var(--color-faint)" strokeDasharray="3 4" />
                <Line
                  type="monotone"
                  dataKey="stochD"
                  stroke="var(--color-paper)"
                  strokeWidth={1.25}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="stochK"
                  stroke="var(--color-brass)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              </>
            ) : null}
            {osc === "macd" ? (
              <>
                <ReferenceLine y={0} stroke="var(--color-line)" />
                <Bar dataKey="macdHist" isAnimationActive={false} maxBarSize={8}>
                  {data.map((row) => (
                    <Cell
                      key={row.time}
                      fill={(row.macdHist ?? 0) >= 0 ? "var(--color-up)" : "var(--color-down)"}
                      fillOpacity={0.7}
                    />
                  ))}
                </Bar>
                <Line
                  type="monotone"
                  dataKey="macdSignal"
                  stroke="var(--color-paper)"
                  strokeWidth={1.25}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="macd"
                  stroke="var(--color-brass)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              </>
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}
