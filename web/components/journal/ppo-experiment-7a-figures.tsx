"use client"

import {
  ChartFigure,
  ChartPair,
  ChartTitle,
  IntervalChart,
  LinesChart,
  PairedBars,
  TONE,
} from "@/components/journal/task-015-charts"

// Figures of the PPO Experiment 7A results. The numbers are those of the
// tables beside each figure in ppo-experiment-7a-results-paper.tsx.

const percent = (value: number) => `${value}%`
const points = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)}`
const signed = (digits: number) => (value: number) =>
  `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(digits)}`

export function ResolveByGroupFigure() {
  return (
    <ChartFigure
      id="fig-groups"
      caption="Figure 2. Resolve rate by group, mean over tasks. The groups are defined by the two models’ public runs, which a controller cannot see."
    >
      <PairedBars
        rows={[
          { name: "M1 failed, M2 solved", before: 25, after: 50 },
          { name: "Both failed", before: 0, after: 6 },
          { name: "M1 solved", before: 85, after: 80 },
        ]}
        beforeLabel="CONTINUE"
        afterLabel="ADVISE"
        max={100}
        format={percent}
        nameWidth={160}
      />
    </ChartFigure>
  )
}

export function ResolutionEffectFigure() {
  return (
    <ChartFigure
      id="fig-resolution"
      caption="Figure 1. ADVISE minus CONTINUE in tasks resolved, paired by task, with 95% intervals. The interval for all tasks includes 0, and its estimate of +8.6 points lies inside the range noise alone gives (−13.3 to +13.3), so the resolution effect was not shown."
    >
      <IntervalChart
        rows={[
          { name: "All (29 tasks)", value: 8.6, low: -5.2, high: 22.4, noise: [-13.3, 13.3] },
          { name: "M1 failed, M2 solved (10)", value: 25, low: 0, high: 50 },
          { name: "Both failed (9)", value: 5.6, low: 0, high: 16.7 },
          { name: "M1 solved (10)", value: -5, low: -35, high: 20 },
        ]}
        domain={[-40, 55]}
        ticks={[-40, -20, 0, 20, 40]}
        format={points}
        xLabel="ADVISE minus CONTINUE, percentage points"
        nameWidth={190}
      />
    </ChartFigure>
  )
}

export function BehaviourFigure() {
  return (
    <ChartFigure
      id="fig-behaviour"
      caption="Figure 3. Distance between the arms minus distance between repeats of one arm, per task, with 95% intervals. No interval lies wholly above 0, and each estimate is at or inside the edge of the range noise alone gives."
    >
      <ChartPair>
        <div>
          <ChartTitle>Share of tasks (0 to 1)</ChartTitle>
          <IntervalChart
            rows={[
              { name: "First command differs", value: 0.075, low: 0, high: 0.158, noise: [-0.075, 0.075] },
              { name: "Patch-file distance", value: 0.037, low: -0.018, high: 0.106, noise: [-0.048, 0.053] },
            ]}
            domain={[-0.1, 0.2]}
            ticks={[-0.1, 0, 0.1, 0.2]}
            format={signed(1)}
            xLabel="Mean excess"
            nameWidth={130}
          />
        </div>
        <div>
          <ChartTitle>Commands</ChartTitle>
          <IntervalChart
            rows={[{ name: "Commands run", value: 0.77, low: -0.65, high: 2.38, noise: [-1.23, 1.42] }]}
            domain={[-2, 3]}
            ticks={[-2, -1, 0, 1, 2, 3]}
            format={signed(0)}
            xLabel="Mean excess"
            nameWidth={100}
          />
        </div>
      </ChartPair>
    </ChartFigure>
  )
}

const POWER = [
  { tasks: "54", thirds2: 29, thirds4: 35, mix2: 11, mix4: 14 },
  { tasks: "100", thirds2: 48, thirds4: 55, mix2: 18, mix4: 19 },
  { tasks: "150", thirds2: 66, thirds4: 73, mix2: 25, mix4: 28 },
  { tasks: "250", thirds2: 86, thirds4: 92, mix2: 37, mix4: 42 },
  { tasks: "400", thirds2: 98, thirds4: 99, mix2: 54, mix4: 62 },
]

export function PowerFigure() {
  return (
    <ChartFigure
      id="fig-power"
      caption="Figure 4. Chance that a follow-up gives a clear overall result, if the true effect equalled the pilot’s estimate. With the mix of the 54 tasks left (orange) the chance stays low; the task counts on the axis are not evenly spaced."
    >
      <LinesChart
        data={POWER}
        xKey="tasks"
        xLabel="Tasks in the follow-up"
        yLabel="Chance of a clear result, %"
        yDomain={[0, 100]}
        yTicks={[0, 25, 50, 75, 100]}
        rightMargin={170}
        series={[
          { key: "thirds2", label: "Equal thirds, 2 repeats", colour: TONE.rule, labelDy: 9 },
          { key: "thirds4", label: "Equal thirds, 4 repeats", colour: TONE.rule, dashed: true, labelDy: -6 },
          { key: "mix2", label: "Mix of tasks left, 2 repeats", colour: TONE.ppo, labelDy: 3 },
          { key: "mix4", label: "Mix of tasks left, 4 repeats", colour: TONE.ppo, dashed: true, labelDy: -3 },
        ]}
      />
    </ChartFigure>
  )
}
