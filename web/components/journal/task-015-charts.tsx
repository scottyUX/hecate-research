"use client"

import type { ReactNode } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  Scatter,
  ScatterChart,
  Tooltip,
  useXAxisScale,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

// Chart pieces shared by the TASK-015 journal pages. Every number drawn here
// is also in a table on the same page.

export const TONE = {
  rule: "#257de0",
  ppo: "#f47230",
  reference: "#7a8494",
  third: "#00b894",
  fourth: "#f2a600",
  faint: "#c9ced6",
  surface: "#faf8f4",
} as const

const GRID = "rgba(26,36,51,0.08)"
const AXIS_LABEL = { fill: "var(--paper-muted)", fontSize: 11 } as const

export type PointKind = "reference" | "rule" | "ppo" | "best" | "estimate"

export type Point = {
  name: string
  cost: number
  resolved: number
  kind: PointKind
  /** Where to write the name beside the mark; unlabelled points show it on hover. */
  label?: "top" | "bottom" | "left" | "right"
  labelText?: string
}

const KIND_NAMES: Record<PointKind, string> = {
  reference: "One model alone",
  rule: "Fixed rule or planning",
  ppo: "PPO",
  best: "Best possible",
  estimate: "Estimate, not measured",
}

function markFor(kind: PointKind, cx: number, cy: number) {
  const ring = { stroke: TONE.surface, strokeWidth: 2 }
  if (kind === "reference") {
    return <rect x={cx - 5} y={cy - 5} width={10} height={10} rx={1.5} fill={TONE.reference} {...ring} />
  }
  if (kind === "best") {
    return (
      <path
        d={`M${cx},${cy - 7} L${cx + 7},${cy} L${cx},${cy + 7} L${cx - 7},${cy} Z`}
        fill={TONE.surface}
        stroke={TONE.reference}
        strokeWidth={2}
      />
    )
  }
  if (kind === "estimate") {
    return <circle cx={cx} cy={cy} r={5.5} fill={TONE.surface} stroke={TONE.ppo} strokeWidth={2} />
  }
  return <circle cx={cx} cy={cy} r={kind === "ppo" ? 6.5 : 5.5} fill={TONE[kind]} {...ring} />
}

const LABEL_OFFSET = {
  top: { dx: 0, dy: -12, anchor: "middle" },
  bottom: { dx: 0, dy: 20, anchor: "middle" },
  left: { dx: -11, dy: 4, anchor: "end" },
  right: { dx: 11, dy: 4, anchor: "start" },
} as const

function PointMark(props: unknown) {
  const { cx, cy, payload } = props as { cx?: number; cy?: number; payload?: Point }
  if (cx == null || cy == null || !payload) return null
  const place = payload.label ? LABEL_OFFSET[payload.label] : null
  return (
    <g>
      {markFor(payload.kind, cx, cy)}
      {place ? (
        <text
          x={cx + place.dx}
          y={cy + place.dy}
          textAnchor={place.anchor}
          fontSize={11}
          fill="var(--paper-ink)"
          stroke={TONE.surface}
          strokeWidth={3}
          paintOrder="stroke"
        >
          {payload.labelText ?? payload.name}
        </text>
      ) : null}
    </g>
  )
}

function Swatch({ kind }: { kind: PointKind }) {
  return (
    <svg width={16} height={16} aria-hidden>
      {markFor(kind, 8, 8)}
    </svg>
  )
}

function LegendRow({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 font-sans text-[11px] text-[var(--paper-muted)]">
      {children}
    </div>
  )
}

function ColourKey({ colour, label, dashed }: { colour: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width={18} height={10} aria-hidden>
        <line x1={0} y1={5} x2={18} y2={5} stroke={colour} strokeWidth={dashed ? 2 : 3} strokeDasharray={dashed ? "4 3" : undefined} />
      </svg>
      {label}
    </span>
  )
}

export function ChartFigure({ id, caption, children }: { id: string; caption: ReactNode; children: ReactNode }) {
  return (
    <figure id={id} className="my-8 scroll-mt-8">
      <div className="font-sans">{children}</div>
      <figcaption className="mt-3 text-sm leading-[1.5] text-[#555]">{caption}</figcaption>
    </figure>
  )
}

export function ChartPair({ children }: { children: ReactNode }) {
  return <div className="grid gap-6 sm:grid-cols-2">{children}</div>
}

export function ChartTitle({ children }: { children: ReactNode }) {
  return <p className="mb-1 text-[12px] font-medium text-[var(--paper-ink)]">{children}</p>
}

function PointTip({
  active,
  payload,
  costFormat,
  resolvedLabel,
}: {
  active?: boolean
  payload?: readonly { payload?: Point }[]
  costFormat: (value: number) => string
  resolvedLabel: string
}) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className="rounded border border-[var(--paper-line)] bg-white px-2.5 py-1.5 font-sans text-[11px] shadow-sm">
      <p className="font-medium text-[var(--paper-ink)]">{point.name}</p>
      <p className="text-[var(--paper-muted)]">
        {resolvedLabel}: {point.resolved} · cost: {costFormat(point.cost)}
      </p>
    </div>
  )
}

const dollars = (value: number) => `$${value}`

/** Each policy as a point: what it cost against how many tasks it resolved. */
export function CostResolvedChart({
  points,
  xDomain,
  yDomain,
  xTicks,
  yTicks,
  xLabel = "Cost",
  yLabel = "Tasks resolved",
  costFormat = dollars,
  refs = [],
  height = 320,
  kindNames = {},
}: {
  points: Point[]
  xDomain: [number, number]
  yDomain: [number, number]
  xTicks?: number[]
  yTicks?: number[]
  xLabel?: string
  yLabel?: string
  costFormat?: (value: number) => string
  refs?: { y: number; label: string }[]
  height?: number
  kindNames?: Partial<Record<PointKind, string>>
}) {
  const kinds = (Object.keys(KIND_NAMES) as PointKind[]).filter((kind) =>
    points.some((point) => point.kind === kind),
  )
  return (
    <div>
      <LegendRow>
        {kinds.map((kind) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <Swatch kind={kind} />
            {kindNames[kind] ?? KIND_NAMES[kind]}
          </span>
        ))}
      </LegendRow>
      <ChartContainer config={{}} className="aspect-auto w-full" style={{ height }}>
        <ScatterChart accessibilityLayer margin={{ top: 20, right: 28, left: 8, bottom: 22 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis
            type="number"
            dataKey="cost"
            domain={xDomain}
            ticks={xTicks}
            tickLine={false}
            axisLine={false}
            tickFormatter={costFormat}
            label={{ value: xLabel, position: "insideBottom", offset: -12, ...AXIS_LABEL }}
          />
          <YAxis
            type="number"
            dataKey="resolved"
            domain={yDomain}
            ticks={yTicks}
            tickLine={false}
            axisLine={false}
            width={44}
            label={{ value: yLabel, angle: -90, position: "insideLeft", offset: 4, style: { textAnchor: "middle" }, ...AXIS_LABEL }}
          />
          {refs.map((line) => (
            <ReferenceLine
              key={line.label}
              y={line.y}
              stroke="rgba(26,36,51,0.4)"
              strokeDasharray="4 4"
              label={{ value: line.label, position: "insideTopLeft", fill: "var(--paper-muted)", fontSize: 10 }}
            />
          ))}
          <Tooltip
            cursor={{ stroke: "rgba(26,36,51,0.25)", strokeDasharray: "3 3" }}
            content={<PointTip costFormat={costFormat} resolvedLabel={yLabel} />}
          />
          <Scatter data={points} shape={PointMark} isAnimationActive={false} />
        </ScatterChart>
      </ChartContainer>
    </div>
  )
}

export type LineSeries = { key: string; label: string; colour: string; labelDy?: number; dashed?: boolean }

function endLabel(series: LineSeries, last: number) {
  function EndLabel(props: unknown) {
    const { x, y, index } = props as { x?: number; y?: number; index?: number }
    if (index !== last || x == null || y == null) return null
    return (
      <text x={x + 8} y={y + 4 + (series.labelDy ?? 0)} fontSize={11} fill="var(--paper-ink)">
        {series.label}
      </text>
    )
  }
  return EndLabel
}

/** A few policies as lines over an ordered x-axis, each named at its right end. */
export function LinesChart({
  data,
  xKey,
  series,
  yDomain,
  yTicks,
  xLabel,
  yLabel,
  refs = [],
  height = 300,
  rightMargin = 120,
}: {
  data: Record<string, string | number>[]
  xKey: string
  series: LineSeries[]
  yDomain: [number, number]
  yTicks?: number[]
  xLabel: string
  yLabel: string
  refs?: { y: number; label: string; side?: "left" | "right" }[]
  height?: number
  rightMargin?: number
}) {
  const config = Object.fromEntries(
    series.map((item) => [item.key, { label: item.label, color: item.colour }]),
  ) satisfies ChartConfig
  return (
    <div>
      <LegendRow>
        {series.map((item) => (
          <ColourKey key={item.key} colour={item.colour} label={item.label} dashed={item.dashed} />
        ))}
      </LegendRow>
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
        <LineChart data={data} accessibilityLayer margin={{ top: 12, right: rightMargin, left: 8, bottom: 22 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey={xKey}
            tickLine={false}
            axisLine={false}
            padding={{ left: 16, right: 0 }}
            label={{ value: xLabel, position: "insideBottom", offset: -12, ...AXIS_LABEL }}
          />
          <YAxis
            domain={yDomain}
            ticks={yTicks}
            tickLine={false}
            axisLine={false}
            width={48}
            label={{ value: yLabel, angle: -90, position: "insideLeft", offset: 4, style: { textAnchor: "middle" }, ...AXIS_LABEL }}
          />
          {refs.map((line) => (
            <ReferenceLine
              key={line.label}
              y={line.y}
              stroke="rgba(26,36,51,0.4)"
              strokeDasharray="4 4"
              label={{ value: line.label, position: line.side === "right" ? "insideBottomRight" : "insideBottomLeft", fill: "var(--paper-muted)", fontSize: 10 }}
            />
          ))}
          <ChartTooltip content={<ChartTooltipContent />} />
          {series.map((item) => (
            <Line
              key={item.key}
              dataKey={item.key}
              stroke={item.colour}
              strokeWidth={2}
              strokeDasharray={item.dashed ? "5 4" : undefined}
              dot={{ r: 3.5, fill: item.colour, stroke: TONE.surface, strokeWidth: 1.5 }}
              activeDot={{ r: 5 }}
              label={endLabel(item, data.length - 1)}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ChartContainer>
    </div>
  )
}

export type PairRow = { name: string; before: number; after: number }

/** Two arms side by side for each row, as horizontal bars with their values. */
export function PairedBars({
  rows,
  beforeLabel,
  afterLabel,
  max,
  format = (value: number) => value.toLocaleString("en-US"),
  nameWidth = 150,
  showLegend = true,
}: {
  rows: PairRow[]
  beforeLabel: string
  afterLabel: string
  max: number
  format?: (value: number) => string
  nameWidth?: number
  showLegend?: boolean
}) {
  const config = {
    before: { label: beforeLabel, color: TONE.reference },
    after: { label: afterLabel, color: TONE.rule },
  } satisfies ChartConfig
  const label = (value: unknown) => (typeof value === "number" ? format(value) : "")
  return (
    <div>
      {showLegend ? (
        <LegendRow>
          <ColourKey colour={TONE.reference} label={beforeLabel} />
          <ColourKey colour={TONE.rule} label={afterLabel} />
        </LegendRow>
      ) : null}
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rows.length * 58 + 24 }}>
        <BarChart
          data={rows}
          layout="vertical"
          accessibilityLayer
          barGap={2}
          barCategoryGap="24%"
          margin={{ top: 4, right: 48, left: 0, bottom: 4 }}
        >
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis type="number" domain={[0, max]} hide />
          <YAxis type="category" dataKey="name" width={nameWidth} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} cursor={{ fill: "rgba(26,36,51,0.04)" }} />
          <Bar dataKey="before" fill="var(--color-before)" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="before" position="right" formatter={label} className="fill-[var(--paper-ink)] text-[10px]" />
          </Bar>
          <Bar dataKey="after" fill="var(--color-after)" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="after" position="right" formatter={label} className="fill-[var(--paper-ink)] text-[10px]" />
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  )
}

export type StackPart = { key: string; label: string; colour: string; ink?: string }

/** Each row split into parts that add up to its total, with the count in each part. */
export function StackedBars({
  rows,
  parts,
  nameWidth = 130,
}: {
  rows: Record<string, string | number>[]
  parts: StackPart[]
  nameWidth?: number
}) {
  const config = Object.fromEntries(
    parts.map((part) => [part.key, { label: part.label, color: part.colour }]),
  ) satisfies ChartConfig
  return (
    <div>
      <LegendRow>
        {parts.map((part) => (
          <ColourKey key={part.key} colour={part.colour} label={part.label} />
        ))}
      </LegendRow>
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rows.length * 48 + 16 }}>
        <BarChart
          data={rows}
          layout="vertical"
          accessibilityLayer
          stackOffset="expand"
          barCategoryGap="22%"
          margin={{ top: 4, right: 8, left: 0, bottom: 4 }}
        >
          <XAxis type="number" hide domain={[0, 1]} />
          <YAxis type="category" dataKey="name" width={nameWidth} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} cursor={{ fill: "rgba(26,36,51,0.04)" }} />
          {parts.map((part) => (
            <Bar
              key={part.key}
              dataKey={part.key}
              stackId="pairs"
              fill={part.colour}
              stroke={TONE.surface}
              strokeWidth={2}
              isAnimationActive={false}
            >
              <LabelList
                dataKey={part.key}
                position="center"
                style={{ fill: part.ink ?? "#ffffff", fontSize: 11, fontWeight: 500 }}
              />
            </Bar>
          ))}
        </BarChart>
      </ChartContainer>
    </div>
  )
}

export type IntervalRow = {
  name: string
  value: number
  low: number
  high: number
  /** The 95% range of the same quantity when the arms have no effect. */
  noise?: [number, number]
}

function IntervalTip({
  active,
  payload,
  format,
}: {
  active?: boolean
  payload?: readonly { payload?: IntervalRow }[]
  format: (value: number) => string
}) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return (
    <div className="rounded border border-[var(--paper-line)] bg-white px-2.5 py-1.5 font-sans text-[11px] shadow-sm">
      <p className="font-medium text-[var(--paper-ink)]">{row.name}</p>
      <p className="text-[var(--paper-muted)]">
        {format(row.value)}, 95% interval {format(row.low)} to {format(row.high)}
      </p>
      {row.noise ? (
        <p className="text-[var(--paper-muted)]">
          Noise alone: {format(row.noise[0])} to {format(row.noise[1])}
        </p>
      ) : null}
    </div>
  )
}

function IntervalMark(props: unknown) {
  const { cy, payload } = props as { cy?: number; payload?: IntervalRow }
  const scale = useXAxisScale()
  if (cy == null || !payload || !scale) return null
  const at = (value: number) => scale(value) as number
  const [low, high, middle] = [at(payload.low), at(payload.high), at(payload.value)]
  if (![low, high, middle].every(Number.isFinite)) return null
  return (
    <g>
      {payload.noise ? (
        <rect
          x={at(payload.noise[0])}
          y={cy - 7}
          width={at(payload.noise[1]) - at(payload.noise[0])}
          height={14}
          rx={2}
          fill={TONE.faint}
        />
      ) : null}
      <path
        d={`M${low},${cy} L${high},${cy} M${low},${cy - 4} L${low},${cy + 4} M${high},${cy - 4} L${high},${cy + 4}`}
        stroke="#1a2433"
        strokeWidth={1.5}
        fill="none"
      />
      <circle cx={middle} cy={cy} r={5.5} fill={TONE.rule} stroke={TONE.surface} strokeWidth={2} />
    </g>
  )
}

/** An estimate with its 95% interval per row, over the range noise alone gives. */
export function IntervalChart({
  rows,
  domain,
  ticks,
  format,
  xLabel,
  nameWidth = 170,
}: {
  rows: IntervalRow[]
  domain: [number, number]
  ticks: number[]
  format: (value: number) => string
  xLabel: string
  nameWidth?: number
}) {
  const hasNoise = rows.some((row) => row.noise)
  return (
    <div>
      <LegendRow>
        <span className="inline-flex items-center gap-1.5">
          <svg width={26} height={12} aria-hidden>
            <line x1={1} y1={6} x2={25} y2={6} stroke="#1a2433" strokeWidth={1.5} />
            <circle cx={13} cy={6} r={4.5} fill={TONE.rule} stroke={TONE.surface} strokeWidth={1.5} />
          </svg>
          Estimate and 95% interval
        </span>
        {hasNoise ? (
          <span className="inline-flex items-center gap-1.5">
            <svg width={22} height={12} aria-hidden>
              <line x1={0} y1={6} x2={22} y2={6} stroke={TONE.faint} strokeWidth={10} />
            </svg>
            Range under noise alone
          </span>
        ) : null}
      </LegendRow>
      <ChartContainer config={{}} className="aspect-auto w-full" style={{ height: rows.length * 46 + 58 }}>
        <ScatterChart accessibilityLayer margin={{ top: 6, right: 24, left: 0, bottom: 22 }}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis
            type="number"
            dataKey="value"
            domain={domain}
            ticks={ticks}
            tickLine={false}
            axisLine={false}
            tickFormatter={format}
            label={{ value: xLabel, position: "insideBottom", offset: -12, ...AXIS_LABEL }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={nameWidth}
            tickLine={false}
            axisLine={false}
            reversed
            padding={{ top: 16, bottom: 16 }}
          />
          <ReferenceLine x={0} stroke="rgba(26,36,51,0.55)" />
          <Tooltip cursor={false} content={<IntervalTip format={format} />} />
          <Scatter data={rows} shape={IntervalMark} isAnimationActive={false} />
        </ScatterChart>
      </ChartContainer>
    </div>
  )
}
