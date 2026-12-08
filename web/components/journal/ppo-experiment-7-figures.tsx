import { DiagramFigure, DiagramPanels, Flow, type FlowItem } from "@/components/paper/flow-diagram";

// The figures of the PPO Experiment 7 research design, redrawn from the
// document's text diagrams with the paper's box-and-arrow components.

const ink = (t: string, s?: string): FlowItem => ({ t, s, tone: "ink" });
const accent = (t: string, s?: string): FlowItem => ({ t, s, tone: "accent" });
const dashed = (t: string, s?: string): FlowItem => ({ t, s, tone: "dashed" });

export function Figure1() {
  return (
    <DiagramFigure
      id="fig-1"
      caption="Figure 1. Existing versus proposed environment. The proposed environment introduces action-dependent execution transitions generated through actual model interactions."
    >
      <DiagramPanels
        panels={[
          {
            title: "Existing environment",
            body: (
              <div className="space-y-5">
                <Flow
                  items={[
                    "Recorded state 1",
                    { label: "Continue" },
                    "Recorded state 2",
                    { label: "Continue" },
                    "Recorded state 3",
                    dashed("Recorded terminal outcome"),
                  ]}
                />
                <Flow
                  items={[
                    accent("ESCALATE at any checkpoint"),
                    "Recorded M2 outcome",
                    dashed("Episode termination"),
                  ]}
                />
              </div>
            ),
          },
          {
            title: "Proposed environment",
            body: (
              <Flow
                items={[
                  ink("Current execution state"),
                  {
                    split: [
                      [accent("CONTINUE"), { t: "New M1", s: "state" }, { t: "Subsequent", s: "decisions" }],
                      [accent("ADVISE"), { t: "Guided M1", s: "state" }, { t: "Subsequent", s: "decisions" }],
                      [accent("ESCALATE"), { t: "New M2", s: "execution" }, dashed("Terminal", "outcome")],
                    ],
                  },
                ]}
              />
            ),
          },
        ]}
      />
    </DiagramFigure>
  );
}

export function Figure2() {
  return (
    <DiagramFigure id="fig-2" caption="Figure 2. Research pipeline.">
      <Flow
        items={[
          "PPO Experiments 1–6",
          dashed("Restricted environment finding"),
          ink("7A — Intervention-effect pilot", "30 tasks / 180 rollouts"),
          { label: "Intervention-effect gate" },
          ink("7B — Branching environment", "Multiple decision checkpoints"),
          { label: "Environment validation" },
          ink("7C — Sequential policy learning", "PPO vs. simpler policies"),
          accent("Held-out live evaluation"),
        ]}
      />
    </DiagramFigure>
  );
}

export function Figure3() {
  return (
    <DiagramFigure id="fig-3" caption="Figure 3. Task selection.">
      <Flow
        items={[
          ink("SWE-bench Verified"),
          {
            split: [
              [
                "Development pool",
                {
                  split: [
                    [accent("Rescuable", "10 tasks")],
                    [accent("Difficult", "10 tasks")],
                    [accent("M1-solvable", "10 tasks")],
                  ],
                },
              ],
              [dashed("SWE-bench-45", "Reserved")],
            ],
          },
        ]}
      />
    </DiagramFigure>
  );
}

export function Figure4() {
  return (
    <DiagramFigure id="fig-4" caption="Figure 4. Checkpoint restoration.">
      <Flow
        items={[
          "Original task and repository",
          "Replay commands 1–10",
          "Restore conversation and tool history",
          "Restore model and harness configuration",
          "Restore accumulated cost and budget",
          ink("Checkpoint s10"),
          "Clone initial state",
          { split: [[accent("Continue")], [accent("Advise")], [accent("Escalate")]] },
        ]}
      />
    </DiagramFigure>
  );
}

function pair(a: string, b: string): FlowItem {
  return { split: [[a], [b]], join: true };
}

export function Figure5() {
  return (
    <DiagramFigure
      id="fig-5"
      caption="Figure 5. Intervention-dependent execution. Thirty tasks produce 180 newly generated post-checkpoint execution trajectories."
    >
      <Flow
        items={[
          ink("Shared state s10"),
          {
            split: [
              [accent("CONTINUE"), "Original M1", pair("C1", "C2"), dashed("New trajectories")],
              [
                accent("ADVISE"),
                { t: "M2 advisor", s: "≤ 200 words" },
                "M1 + advice",
                pair("A1", "A2"),
                dashed("New trajectories"),
              ],
              [
                accent("ESCALATE"),
                { t: "Original issue", s: "Clean repository" },
                "M2 executor",
                pair("E1", "E2"),
                dashed("New trajectories"),
              ],
            ],
            join: true,
          },
          ink("Paired outcome analysis"),
        ]}
      />
    </DiagramFigure>
  );
}

const NOISE_ROWS: [string, string, string][] = [
  ["CONTINUE 1", "CONTINUE 2", "Baseline execution noise"],
  ["ADVISE 1", "ADVISE 2", "Execution noise conditional on advice"],
  ["ESCALATE 1", "ESCALATE 2", "M2 execution noise"],
];

const ARM_ROWS: [string, string, string][] = [
  ["CONTINUE", "ADVISE", "Advice-associated differences"],
  ["CONTINUE", "ESCALATE", "Escalation-associated differences"],
  ["ADVISE", "ESCALATE", "Alternative intervention comparison"],
];

function PairRows({ title, rows }: { title: string; rows: [string, string, string][] }) {
  return (
    <div>
      <p className="mb-2 font-sans text-[12px] font-semibold tracking-wide text-[var(--paper-muted)] uppercase">
        {title}
      </p>
      <div className="space-y-2">
        {rows.map(([a, b, note]) => (
          <div
            key={`${a}-${b}`}
            className="grid grid-cols-[7rem_2rem_7rem_1fr] items-center gap-2 font-sans text-[12.5px]"
          >
            <span className="rounded-md border border-[var(--paper-line)] bg-white px-2 py-1 text-center font-semibold">
              {a}
            </span>
            <span className="text-center text-[var(--paper-muted)]" aria-label="compared with">
              ↔
            </span>
            <span className="rounded-md border border-[var(--paper-line)] bg-white px-2 py-1 text-center font-semibold">
              {b}
            </span>
            <span className="text-[var(--paper-muted)]">{note}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VariabilityDiagram() {
  return (
    <DiagramFigure
      id="fig-variability"
      caption="Within-arm and between-arm variability: the three repeat pairs measure noise, the three arm pairs measure differences between interventions."
    >
      <div className="space-y-5">
        <PairRows title="Within an arm" rows={NOISE_ROWS} />
        <PairRows title="Between arms" rows={ARM_ROWS} />
      </div>
    </DiagramFigure>
  );
}

export function DecisionGateDiagram() {
  return (
    <DiagramFigure id="fig-gate" caption="Decision gate after Experiment 7A.">
      <Flow
        items={[
          ink("Complete Experiment 7A"),
          "Estimate intervention effects",
          "Estimate stochastic variability",
          "Predefined decision criteria",
          {
            split: [
              [accent("Meaningful evidence"), "Estimate sample size", ink("Proceed to 7B")],
              [dashed("Inconclusive"), { t: "Reassess prompt, model pair,", s: "noise or sample size" }],
            ],
          },
        ]}
      />
    </DiagramFigure>
  );
}

const branch = (code: string): FlowItem[] => [{ label: code[1] }, code, dashed("End")];

export function Figure6() {
  return (
    <DiagramFigure
      id="fig-6"
      caption="Figure 6. Two-checkpoint intervention tree. C = CONTINUE, A = ADVISE, E = ESCALATE."
    >
      <Flow
        items={[
          ink("Checkpoint 1", "State s5"),
          {
            split: [
              [
                accent("CONTINUE"),
                "New execution",
                ink("Checkpoint 2", "State s10-C"),
                { split: [branch("CC"), branch("CA"), branch("CE")] },
              ],
              [
                accent("ADVISE"),
                "Guided execution",
                ink("Checkpoint 2", "State s10-A"),
                { split: [branch("AC"), branch("AA"), branch("AE")] },
              ],
              [accent("ESCALATE"), "M2 runs", "E", dashed("End")],
            ],
          },
        ]}
      />
    </DiagramFigure>
  );
}

export function Figure7() {
  return (
    <DiagramFigure id="fig-7" caption="Figure 7. Transition structure.">
      <Flow
        items={[
          ink("State s(t)"),
          "Observation o(t)",
          accent("Selected action a(t)"),
          "Actual execution transition",
          "Reward r(t)",
          ink("Successor state s(t+1)"),
          "Next observation o(t+1)",
        ]}
      />
    </DiagramFigure>
  );
}

export function Figure8() {
  return (
    <DiagramFigure id="fig-8" caption="Figure 8. Complete Hecate RL architecture.">
      <div className="flex flex-col items-center">
        <Flow items={[ink("Hecate controller", "Policy π(a | o) · PPO-trained policy")]} />
        <div className="grid grid-cols-3 gap-8 py-2 font-mono text-[11px] tracking-wide text-[var(--paper-muted)] uppercase">
          <span>↑ Observation</span>
          <span>↓ Action</span>
          <span>↑ Reward</span>
        </div>
        <Flow
          items={[
            accent("Environment", "CONTINUE / ADVISE / ESCALATE · action-dependent transition s(t) → s(t+1)"),
            "Terminal evaluation",
            dashed("Resolution and cost"),
          ]}
        />
      </div>
    </DiagramFigure>
  );
}

export function TrainingDiagram() {
  return (
    <DiagramFigure id="fig-training" caption="Training procedure for the controller policy.">
      <Flow
        items={[
          "Initialize controller policy",
          "Sample a training task",
          "Observe current checkpoint",
          "Sample controller action",
          "Retrieve corresponding valid transition",
          "Receive reward and successor observation",
          accent("Episode terminated?"),
          {
            split: [
              [{ label: "No" }, dashed("Next action")],
              [
                { label: "Yes" },
                "Store episode",
                "Estimate advantages",
                ink("PPO update"),
                dashed("Repeat training"),
              ],
            ],
          },
        ]}
      />
    </DiagramFigure>
  );
}

export function Figure9() {
  return (
    <DiagramFigure id="fig-9" caption="Figure 9. Comparative evaluation architecture.">
      <Flow
        items={[
          ink("Shared branching environment"),
          {
            split: [
              ["Fixed rules"],
              [{ t: "One-decision", s: "policy" }],
              ["Planning"],
              [accent("PPO")],
              [dashed("Oracle")],
            ],
            join: true,
          },
          "Cost–quality comparison",
          { t: "Resolution, cost, uncertainty,", s: "generalization and latency" },
        ]}
      />
    </DiagramFigure>
  );
}

export function Figure10() {
  return (
    <DiagramFigure id="fig-10" caption="Figure 10. Simulation-to-live validation.">
      <Flow
        items={[
          "Train controller in branching simulator",
          ink("Freeze policy"),
          dashed("Reserved evaluation tasks"),
          "Live coding-agent environment",
          accent("Controller selects intervention"),
          "Actual new execution trajectories",
          { split: [["Quality evaluation"], ["Cost evaluation"]], join: true },
          ink("Statistical comparison with baselines"),
        ]}
      />
    </DiagramFigure>
  );
}

export function Figure11() {
  return (
    <DiagramFigure id="fig-11" caption="Figure 11. Integrated research architecture.">
      <Flow
        items={[
          {
            split: [
              [{ label: "Front 1" }, "Signals", dashed("What is known?")],
              [{ label: "Front 2" }, "Policies", dashed("When to intervene?")],
              [{ label: "Front 3" }, "Transfer", dashed("How to intervene?")],
            ],
            join: true,
          },
          ink("Hecate controller"),
          accent("CONTINUE / ADVISE / ESCALATE"),
          "Intervention-dependent execution",
          dashed("Resolution / Cost / Latency"),
        ]}
      />
    </DiagramFigure>
  );
}
