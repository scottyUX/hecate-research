"use client"

import {
  ChartFigure,
  CostResolvedChart,
  LinesChart,
  TONE,
  type Point,
} from "@/components/journal/task-015-charts"

// Figures of the six PPO experiments. The numbers are those of the tables
// beside each figure in task-015-ppo-context-experiments-paper.tsx.

const cents = (value: number) => `$${value.toFixed(2)}`

const PPO1: Point[] = [
  { name: "M1 alone", cost: 9.28, resolved: 161, kind: "reference", label: "bottom" },
  { name: "M2 on every task, after M1", cost: 100.84, resolved: 200, kind: "reference", label: "left" },
  { name: "Classifier with a threshold", cost: 11.28, resolved: 166, kind: "rule" },
  { name: "PPO, seed 2", cost: 10.18, resolved: 163, kind: "ppo" },
  { name: "PPO, seed 1", cost: 10.93, resolved: 166, kind: "ppo" },
  { name: "PPO, seed 0", cost: 11.28, resolved: 166, kind: "ppo", label: "right", labelText: "Classifier and PPO, three seeds" },
  { name: "Best possible (50 switches)", cost: 28.66, resolved: 211, kind: "best", label: "right", labelText: "Best possible" },
]

export function Ppo1Figure() {
  return (
    <ChartFigure
      id="fig-ppo1"
      caption="Figure 1. Experiment 1 on the 260 test tasks, λ = 0.25: cost against tasks resolved. The classifier and the three PPO seeds sit on top of one another beside M1 alone; PPO seed 0 made the classifier’s choices exactly."
    >
      <CostResolvedChart
        points={PPO1}
        xDomain={[0, 110]}
        xTicks={[0, 25, 50, 75, 100]}
        yDomain={[150, 220]}
        yTicks={[150, 170, 190, 210]}
      />
    </ChartFigure>
  )
}

const PPO1_PRICES = [
  { price: "Full price", rule: 6, ppo: 5 },
  { price: "0.82×", rule: 110, ppo: 17 },
  { price: "0.65×", rule: 170, ppo: 98 },
  { price: "0.5×", rule: 170, ppo: 194 },
  { price: "0.25×", rule: 203, ppo: 216 },
]

export function Ppo1PriceFigure() {
  return (
    <ChartFigure
      id="fig-ppo1-price"
      caption="Figure 2. Experiment 1, what if M2 were cheaper: switches to M2 out of 260 test tasks. The rule follows a price cut sooner than PPO. PPO is a three-seed mean."
    >
      <LinesChart
        data={PPO1_PRICES}
        xKey="price"
        xLabel="M2 price"
        yLabel="Switches to M2"
        yDomain={[0, 240]}
        yTicks={[0, 60, 120, 180, 240]}
        rightMargin={96}
        height={280}
        series={[
          { key: "rule", label: "Classifier rule", colour: TONE.rule, labelDy: 4 },
          { key: "ppo", label: "PPO", colour: TONE.ppo, labelDy: -2 },
        ]}
      />
    </ChartFigure>
  )
}

const PPO2: Point[] = [
  { name: "Best fixed path: stop at DeepSeek", cost: 11.98, resolved: 291, kind: "rule", label: "bottom", labelText: "Stop at DeepSeek" },
  { name: "Threshold ladder", cost: 25.76, resolved: 297, kind: "rule", label: "bottom" },
  { name: "PPO, seed 0", cost: 14.27, resolved: 293, kind: "ppo" },
  { name: "PPO, seed 2", cost: 14.74, resolved: 298, kind: "ppo" },
  { name: "PPO, seed 1", cost: 18.29, resolved: 304, kind: "ppo", label: "top", labelText: "PPO, three seeds" },
  { name: "Best possible", cost: 28.93, resolved: 387, kind: "best", label: "left" },
]

export function Ppo2Figure() {
  return (
    <ChartFigure
      id="fig-ppo2"
      caption="Figure 3. Experiment 2 on the 455 tasks, λ = 0.25: cost against tasks resolved. PPO’s three seeds stay close to the path that makes no decisions."
    >
      <CostResolvedChart
        points={PPO2}
        xDomain={[8, 32]}
        xTicks={[10, 15, 20, 25, 30]}
        yDomain={[270, 400]}
        yTicks={[280, 310, 340, 370, 400]}
      />
    </ChartFigure>
  )
}

const PPO3 = [
  { budget: "30%", first: 309.9, threshold: 311.6, pacing: 317.3, ppo: 320.7 },
  { budget: "40%", first: 316.9, threshold: 323.7, pacing: 326.4, ppo: 330.3 },
  { budget: "50%", first: 324.3, threshold: 331.3, pacing: 335.3, ppo: 337.8 },
  { budget: "60%", first: 332.2, threshold: 339.3, pacing: 342.6, ppo: 342.9 },
  { budget: "70%", first: 339.5, threshold: 351.3, pacing: 351.6, ppo: 345.1 },
]

export function Ppo3Figure() {
  return (
    <ChartFigure
      id="fig-ppo3"
      caption="Figure 4. Experiment 3: tasks resolved of 455 as the budget grows. PPO’s mean is above the pacing rule from 30% to 60% and below it at 70%; no difference was shown at any budget."
    >
      <LinesChart
        data={PPO3}
        xKey="budget"
        xLabel="Share of tasks the budget can send to M2"
        yLabel="Tasks resolved of 455"
        yDomain={[280, 380]}
        yTicks={[280, 300, 320, 340, 360, 380]}
        height={340}
        series={[
          { key: "first", label: "First come", colour: TONE.fourth },
          { key: "threshold", label: "Fixed threshold", colour: TONE.third, labelDy: 5 },
          { key: "pacing", label: "Pacing rule", colour: TONE.rule, labelDy: -8 },
          { key: "ppo", label: "PPO, one policy", colour: TONE.ppo },
        ]}
        refs={[
          { y: 289, label: "M1 alone, 289" },
          { y: 362, label: "M2 alone, 362" },
          { y: 375, label: "Best possible, 375" },
        ]}
      />
    </ChartFigure>
  )
}

const PPO4: Point[] = [
  { name: "M1 alone", cost: 15.46, resolved: 289, kind: "reference", label: "right" },
  { name: "M2 alone", cost: 158.46, resolved: 362, kind: "reference", label: "top" },
  { name: "Fitted rule, first run", cost: 119.54, resolved: 348, kind: "rule" },
  { name: "Fitted rule, rerun", cost: 122.68, resolved: 350.3, kind: "rule" },
  { name: "Planning policy", cost: 135.42, resolved: 354.7, kind: "rule" },
  { name: "Best fixed rule", cost: 149.28, resolved: 359.7, kind: "rule" },
  { name: "PPO, first run", cost: 108.39, resolved: 344.8, kind: "ppo", label: "left" },
  { name: "PPO, corrected rerun", cost: 129.84, resolved: 351.0, kind: "ppo", label: "bottom" },
  { name: "Best possible", cost: 45.03, resolved: 375, kind: "best", label: "right" },
]

export function Ppo4Figure() {
  return (
    <ChartFigure
      id="fig-ppo4"
      caption="Figure 5. Experiment 4 on the 455 tasks, λ = 0.1: cost against tasks resolved. Both PPO runs lie on the same line as the fixed rules and the planning policy, between M1 alone and M2 alone. Hover a point for its name."
    >
      <CostResolvedChart
        points={PPO4}
        xDomain={[0, 175]}
        xTicks={[0, 50, 100, 150]}
        yDomain={[280, 380]}
        yTicks={[280, 300, 320, 340, 360, 380]}
        height={340}
      />
    </ChartFigure>
  )
}

const PPO5: Point[] = [
  { name: "M1 alone", cost: 2.88, resolved: 22, kind: "reference", label: "right" },
  { name: "M2 alone", cost: 2.24, resolved: 41, kind: "reference", label: "left" },
  { name: "Cold restart after 5 commands", cost: 2.47, resolved: 41, kind: "rule", label: "top", labelText: "Cold restart after 5" },
  { name: "One-decision policy", cost: 3.55, resolved: 38, kind: "rule" },
  { name: "Handover after 5 commands", cost: 2.81, resolved: 36, kind: "rule", label: "bottom", labelText: "Handover after 5" },
  { name: "Handover after 10 commands", cost: 3.49, resolved: 39, kind: "rule", label: "right", labelText: "Handover after 10" },
  { name: "Handover at the end", cost: 5.52, resolved: 36, kind: "rule", label: "top" },
  { name: "PPO", cost: 2.52, resolved: 40.0, kind: "ppo" },
  { name: "Best possible", cost: 1.7, resolved: 51, kind: "best", label: "right" },
]

export function Ppo5Figure() {
  return (
    <ChartFigure
      id="fig-ppo5"
      caption="Figure 6. Experiment 5 on the 83 tasks at the measured prices: cost against tasks resolved. PPO (orange) sits beside M2 alone and the cold restart after 5 commands; every handover costs more and resolves fewer."
    >
      <CostResolvedChart
        points={PPO5}
        xDomain={[1, 6]}
        xTicks={[1, 2, 3, 4, 5, 6]}
        yDomain={[15, 55]}
        yTicks={[15, 25, 35, 45, 55]}
        costFormat={cents}
      />
    </ChartFigure>
  )
}

const PPO6: Point[] = [
  { name: "M1 alone", cost: 0.68, resolved: 12.71, kind: "reference", label: "right" },
  { name: "M2 first, until the cap", cost: 2.42, resolved: 7.85, kind: "rule", label: "left" },
  { name: "Budget multiplier", cost: 1.19, resolved: 13.32, kind: "rule", label: "bottom" },
  { name: "Pacing", cost: 2.3, resolved: 13.34, kind: "rule", label: "bottom", labelText: "Pacing, planning" },
  { name: "Planning policy", cost: 2.2, resolved: 13.46, kind: "rule" },
  { name: "PPO without budget features", cost: 2.42, resolved: 8.67, kind: "ppo", label: "left" },
  { name: "PPO with budget features", cost: 1.85, resolved: 13.5, kind: "ppo", label: "top" },
]

export function Ppo6Figure() {
  return (
    <ChartFigure
      id="fig-ppo6"
      caption="Figure 7. Experiment 6, per session of 20 tasks under a $2.42 cap: cost against tasks resolved. With the budget features PPO is level with the multiplier, pacing and planning; without them it runs into the cap."
    >
      <CostResolvedChart
        points={PPO6}
        xDomain={[0.4, 2.6]}
        xTicks={[0.5, 1, 1.5, 2, 2.5]}
        yDomain={[6, 17]}
        yTicks={[6, 8, 10, 12, 14, 16]}
        yLabel="Tasks resolved of 20"
        xLabel="Cost per session"
        costFormat={cents}
        refs={[{ y: 16.08, label: "Best possible, 16.08" }]}
      />
    </ChartFigure>
  )
}

const PLANTED = [
  { strength: "0.50", end: 0.65, planning: 0.649, ppo: 0.637 },
  { strength: "0.65", end: 0.654, planning: 0.657, ppo: 0.648 },
  { strength: "0.75", end: 0.658, planning: 0.669, ppo: 0.661 },
  { strength: "0.85", end: 0.675, planning: 0.69, ppo: 0.676 },
  { strength: "0.95", end: 0.7, planning: 0.718, ppo: 0.713 },
]

export function PlantedSignalFigure() {
  return (
    <ChartFigure
      id="fig-planted"
      caption="Figure 8. Planted failure signal: held-out reward as the signal gets stronger. Planning and PPO gain from a stronger signal together, and PPO does not gain more. Today’s features rank at 0.51 to 0.62 at a checkpoint."
    >
      <LinesChart
        data={PLANTED}
        xKey="strength"
        xLabel="Strength of the planted signal (0.5 is chance)"
        yLabel="Held-out reward"
        yDomain={[0.62, 0.78]}
        yTicks={[0.62, 0.66, 0.7, 0.74, 0.78]}
        rightMargin={150}
        series={[
          { key: "end", label: "Used at the end", colour: TONE.rule },
          { key: "planning", label: "Planning at checkpoints", colour: TONE.third, labelDy: -7 },
          { key: "ppo", label: "PPO", colour: TONE.ppo, labelDy: 6 },
        ]}
        refs={[
          { y: 0.631, label: "Fixed rule, no added signal, 0.631", side: "right" },
          { y: 0.774, label: "Foresight, 0.774" },
        ]}
      />
    </ChartFigure>
  )
}

const BEST_CASE: Point[] = [
  { name: "M1 alone", cost: 15.46, resolved: 289, kind: "reference", label: "right" },
  { name: "M2 alone", cost: 158.46, resolved: 362, kind: "reference", label: "top" },
  { name: "PPO, Experiment 4 first run", cost: 108.39, resolved: 344.8, kind: "ppo", label: "right", labelText: "PPO, first run" },
  { name: "+ summary (estimate)", cost: 91, resolved: 345, kind: "estimate" },
  { name: "+ classifier trained on “M1 failed, M2 solved” (estimate)", cost: 87, resolved: 348, kind: "estimate", label: "left", labelText: "With summary, then classifier" },
  { name: "Best possible", cost: 45.03, resolved: 375, kind: "best", label: "right" },
]

export function BestCaseFigure() {
  return (
    <ChartFigure
      id="fig-best-case"
      caption="Figure 9. Best-case estimate on the 455 tasks. The hollow orange points are estimates stacked on the first-run PPO, not measurements."
    >
      <CostResolvedChart
        points={BEST_CASE}
        xDomain={[0, 175]}
        xTicks={[0, 50, 100, 150]}
        yDomain={[280, 380]}
        yTicks={[280, 300, 320, 340, 360, 380]}
      />
    </ChartFigure>
  )
}
