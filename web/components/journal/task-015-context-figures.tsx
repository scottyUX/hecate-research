"use client"

import {
  ChartFigure,
  ChartPair,
  ChartTitle,
  CostResolvedChart,
  PairedBars,
  StackedBars,
  TONE,
  type Point,
} from "@/components/journal/task-015-charts"

// Figures of the four context transfer experiments. The numbers are those of
// the tables beside each figure in task-015-context-transfer-paper.tsx.

const cents = (value: number) => `$${value.toFixed(2)}`

export function SummaryPilotFigure() {
  return (
    <ChartFigure
      id="fig-ctx1"
      caption="Figure 1. Context Experiment 1 on the 46 pairs: the summary left the number resolved at 19 and cut M2’s requests from 4,286 to 3,493 (−18.5%)."
    >
      <ChartPair>
        <div>
          <ChartTitle>Tasks resolved of 46</ChartTitle>
          <PairedBars
            rows={[{ name: "Resolved", before: 19, after: 19 }]}
            beforeLabel="M2 alone (cold restart)"
            afterLabel="M2 with summary"
            max={46}
            nameWidth={70}
          />
        </div>
        <div>
          <ChartTitle>M2’s requests</ChartTitle>
          <PairedBars
            rows={[{ name: "Requests", before: 4286, after: 3493 }]}
            beforeLabel="M2 alone (cold restart)"
            afterLabel="M2 with summary"
            max={4800}
            nameWidth={70}
          />
        </div>
      </ChartPair>
    </ChartFigure>
  )
}

export function SavingsByGroupFigure() {
  return (
    <ChartFigure
      id="fig-ctx2"
      caption="Figure 2. Context Experiment 2: M2’s requests by how the two arms ended. Most of the saving is on the 23 tasks neither arm resolved (−25%)."
    >
      <PairedBars
        rows={[
          { name: "Both arms resolved (15)", before: 1369, after: 1163 },
          { name: "Neither arm resolved (23)", before: 2206, after: 1649 },
          { name: "Only one arm resolved (8)", before: 711, after: 681 },
        ]}
        beforeLabel="M2 alone (cold restart)"
        afterLabel="M2 with summary"
        max={2500}
        nameWidth={180}
      />
    </ChartFigure>
  )
}

const CTX3_NAMES = [
  "M2 alone → standard summary (46)",
  "M2 alone → suspect summary (46)",
  "M2 alone → working tree + summary (40)",
  "Standard → suspect summary (48)",
  "Suspect → working tree + summary (42)",
]
const CTX3_RESOLVED = [[19, 19], [19, 20], [14, 19], [20, 22], [17, 21]]
const CTX3_REQUESTS = [[4286, 3493], [4286, 3815], [3801, 4244], [3786, 4012], [3636, 4486]]

const pairRows = (values: number[][]) =>
  values.map(([before, after], index) => ({ name: CTX3_NAMES[index], before, after }))

export function SelectiveSummariesFigure() {
  return (
    <ChartFigure
      id="fig-ctx3"
      caption="Figure 3. Context Experiment 3, final: each comparison on the pairs both arms have graded (count in brackets). The working tree resolved more tasks and used more requests; by the readings fixed in advance no difference from M2 alone is shown."
    >
      <div className="space-y-6">
        <div>
          <ChartTitle>Tasks resolved</ChartTitle>
          <PairedBars
            rows={pairRows(CTX3_RESOLVED)}
            beforeLabel="First arm"
            afterLabel="Second arm"
            max={26}
            nameWidth={250}
          />
        </div>
        <div>
          <ChartTitle>M2’s requests</ChartTitle>
          <PairedBars
            rows={pairRows(CTX3_REQUESTS)}
            beforeLabel="First arm"
            afterLabel="Second arm"
            max={5200}
            nameWidth={250}
            showLegend={false}
          />
        </div>
      </div>
    </ChartFigure>
  )
}

const CTX4: Point[] = [
  { name: "M1 alone", cost: 2.88, resolved: 22, kind: "reference", label: "right" },
  { name: "M2 alone (cold restart)", cost: 2.24, resolved: 41, kind: "reference", label: "right" },
  { name: "Handover after 5 commands", cost: 2.81, resolved: 36, kind: "rule", label: "bottom", labelText: "Handover after 5" },
  { name: "Handover after 10 commands", cost: 3.49, resolved: 39, kind: "rule", label: "right", labelText: "Handover after 10" },
  { name: "Handover at the end", cost: 5.52, resolved: 36, kind: "rule", label: "top" },
]

export function HandoverArmsFigure() {
  return (
    <ChartFigure
      id="fig-ctx4"
      caption="Figure 4. Context Experiment 4 on the 83 tasks: cost against tasks resolved. Every handover (blue) costs more than the cold restart, because M1’s spending up to the checkpoint is kept."
    >
      <CostResolvedChart
        points={CTX4}
        xDomain={[1, 6]}
        xTicks={[1, 2, 3, 4, 5, 6]}
        yDomain={[15, 50]}
        yTicks={[15, 25, 35, 45]}
        yLabel="Tasks resolved of 83"
        costFormat={cents}
        height={300}
        kindNames={{ rule: "Handover: M1’s files and a summary" }}
      />
    </ChartFigure>
  )
}

export function HandoverPairsFigure() {
  return (
    <ChartFigure
      id="fig-ctx4-pairs"
      caption="Figure 5. Handover against cold restart on the tasks that have both runs. The tasks on which the two differ (blue and orange) split close to evenly at every checkpoint."
    >
      <StackedBars
        rows={[
          { name: "After 5 commands (71)", both: 27, restart: 7, handover: 4, neither: 33 },
          { name: "After 10 commands (47)", both: 19, restart: 3, handover: 4, neither: 21 },
          { name: "At the end (74)", both: 30, restart: 6, handover: 6, neither: 32 },
        ]}
        parts={[
          { key: "both", label: "Both resolved", colour: TONE.reference },
          { key: "restart", label: "Cold restart only", colour: TONE.rule },
          { key: "handover", label: "Handover only", colour: TONE.ppo },
          { key: "neither", label: "Neither", colour: TONE.faint, ink: "#1a2433" },
        ]}
        nameWidth={170}
      />
    </ChartFigure>
  )
}
