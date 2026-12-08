import Link from "next/link";

import {
  PaperAbstract,
  PaperCallout,
  PaperCite,
  PaperReferences,
  PaperSection,
  PaperShell,
  PaperSubsection,
  type PaperTocItem,
} from "@/components/paper/paper-shell";
import { PaperTable } from "@/components/paper/paper-table";
import { requireJournalPage } from "@/lib/auth";

const SLUG = "2026-12-07-task-015-ppo-and-context-experiments";
const EXPERIMENT_7 = "/journal/2026-12-07-ppo-experiment-7-intervention-dependent-rl";
const STAGES_0_TO_5 = "/journal/2026-12-02-task-015-public-data-routing";

const toc: PaperTocItem[] = [
  { href: "#setting", label: "Setting" },
  {
    href: "#ppo",
    label: "Six PPO experiments",
    children: [
      { href: "#ppo1", label: "1. Terminal routing decision" },
      { href: "#ppo2", label: "2. Multi-model ladder routing" },
      { href: "#ppo3", label: "3. Task stream with a fixed escalation budget" },
      { href: "#ppo4", label: "4. Checkpoint-based routing" },
      { href: "#ppo5", label: "5. Context-aware intervention selection" },
      { href: "#ppo6", label: "6. Hard-budget session-level control" },
    ],
  },
  { href: "#signals", label: "Signals since stage 5" },
  {
    href: "#context",
    label: "Four context experiments",
    children: [
      { href: "#ctx1", label: "1. Summary pilot" },
      { href: "#ctx2", label: "2. Where the savings come from" },
      { href: "#ctx3", label: "3. Selective summaries and inherited files" },
      { href: "#ctx4", label: "4. Live state-preserving handover" },
    ],
  },
  { href: "#best-case", label: "Best-case estimate" },
  { href: "#reading", label: "Reading: why replay limits PPO" },
  { href: "#limits", label: "Limits" },
  { href: "#notes", label: "Notes" },
  { href: "#references", label: "References" },
];

const references = [
  {
    id: 1,
    href: "https://www.swebench.com",
    text: "SWE-bench Verified, bash-only leaderboard: public per-task results and trajectories for GPT-5 Mini, GPT-5 Nano, GPT-5, DeepSeek V3.2 Reasoner and Gemini 3 Flash.",
  },
  {
    id: 2,
    href: "https://github.com/SWE-agent/mini-swe-agent",
    text: "mini-SWE-agent, the agent that produced the public trajectories and whose core the live runs here used.",
  },
  {
    id: 3,
    href: "https://arxiv.org/abs/1707.06347",
    text: "Schulman, J., Wolski, F., Dhariwal, P., Radford, A., and Klimov, O. (2017). Proximal Policy Optimization Algorithms. arXiv:1707.06347.",
  },
] as const;

const SETUP_HEADERS = ["Component", "Configuration"];

export async function Task015PpoContextExperimentsPaper() {
  await requireJournalPage(`/journal/${SLUG}`);

  return (
    <PaperShell
      title="Six PPO experiments and four context experiments on routing GPT-5 Mini to Gemini 3 Flash"
      authors={
        <>
          Scott Davis · <Link href="/">Hecate Lab</Link>
        </>
      }
      affiliations="SWE-bench Verified · replay on public runs, plus two live pilots · 3–7 December 2026"
      date="December 7, 2026"
      subjects={[
        "Software Engineering (cs.SE)",
        "Machine Learning (cs.LG)",
        "Artificial Intelligence (cs.AI)",
      ]}
      updated="2026-12-07"
      tags="task-015 · router · ppo · checkpoint · handover · summary · gpt-5-mini · gemini-3-flash · public trajectories"
      toc={toc}
    >
      <PaperAbstract>
        <p>
          This report covers everything TASK-015 ran after the{" "}
          <Link href={STAGES_0_TO_5}>2 December report</Link>: six PPO
          experiments, a set of studies on what the features can predict, and
          four experiments on handing M1’s context to M2. M1 is GPT-5 Mini
          and M2 is Gemini 3 Flash unless a section says otherwise.
        </p>
        <p>
          In none of the six experiments was PPO clearly better than the
          best simple rule. With one decision at the end, with a ladder of
          models, with a budget across a stream of tasks, with a decision at
          every checkpoint, with a choice between handover and cold restart,
          and with a hard spending cap per session, PPO ended level with a
          fixed rule, a pacing rule or a planning policy. The context
          experiments found that a summary of M1’s attempt left the number
          of tasks M2 resolved unchanged and cut M2’s requests by 18.5%, and
          that a live handover of M1’s files and a summary was not
          distinguishable from a cold restart.
        </p>
        <p>
          The policies here chose actions in a replay of public runs or of a
          table of recorded outcomes, and were not kept. No routing policy
          for the repository’s own harness has been trained.
        </p>
      </PaperAbstract>

      <PaperSection id="setting" number="1" title="Setting">
        <p>
          The data are the public SWE-bench Verified runs
          <PaperCite n={1} />, produced by mini-SWE-agent
          <PaperCite n={2} />. The study set is the 455 Verified tasks
          outside the lab’s reserved 45. On those 455, M1 alone (GPT-5 Mini)
          resolved 289 for $15.46 and M2 alone (Gemini 3 Flash) resolved 362
          for $158.46. Routing that knows both outcomes in advance, called
          best possible below, resolves 375.
        </p>
        <p>
          Every PPO experiment
          <PaperCite n={3} /> is a replay. An action picks a recorded
          outcome: continuing shows the next recorded step of M1’s attempt,
          and switching to M2 looks up M2’s recorded result. No model was
          called and nothing was spent in any PPO experiment. Two context
          experiments made live runs and are marked as such.
        </p>
        <p>
          The reward is R = Y − λ · C / C_ref. Y is 1 when the task is
          resolved and 0 otherwise, C is the money spent on the task, C_ref
          is M2’s mean cost per task (about $0.35), and λ is the cost
          weight. Each experiment states its λ. Results are on held-out
          tasks.
        </p>
      </PaperSection>

      <PaperSection id="ppo" number="2" title="Six PPO experiments">
        <PaperSubsection id="ppo1" number="2.1" title="PPO Experiment 1: Terminal routing decision">
          <p>
            <strong>Research question.</strong> After M1 finishes, can PPO
            decide better than a classifier with a threshold whether to
            switch to M2?
          </p>
          <PaperTable
            id="t-ppo1-setup"
            caption="Table 1. Experiment 1 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["M1 → M2", "GPT-5 Mini → Gemini 3 Flash"],
              ["Decision", "One action, when M1’s attempt has ended: stop, or switch to M2"],
              ["Features", "Twelve counts from the end of M1’s attempt"],
              ["Tasks", "174 training, 42 validation, 260 test"],
              ["Reward", "R = Y − λ · C / C_ref, λ = 0.25 (primary) and 0.1"],
              ["Training", "PPO, three seeds"],
              ["Compared with", "A failure classifier with a threshold chosen on the training tasks"],
            ]}
          />
          <PaperTable
            id="t-ppo1-results"
            caption="Table 2. Experiment 1 results on the 260 test tasks, λ = 0.25. The M2 row runs M2 after M1 on every task."
            headers={["Policy", "Resolved", "Cost"]}
            rows={[
              ["M1 alone", "161 (61.9%)", "$9.28"],
              ["M2 on every task, after M1", "200 (76.9%)", "$100.84"],
              ["Classifier with a threshold (6 switches)", "166 (63.8%)", "$11.28"],
              ["PPO, seed 0", "166 (63.8%)", "$11.28"],
              ["PPO, seed 1", "166 (63.8%)", "$10.93"],
              ["PPO, seed 2", "163 (62.7%)", "$10.18"],
              ["Best possible (50 switches)", "211 (81.2%)", "$28.66"],
            ]}
            highlight={(row) => row[0].startsWith("PPO")}
          />
          <p>
            At λ = 0.1 the rule made 170 switches and resolved 196 for
            $73.24; PPO’s three seeds resolved 196, 199 and 198 for $78.39,
            $92.60 and $81.86.
          </p>
          <PaperTable
            id="t-ppo1-whatif"
            caption="Table 3. What if M2 were cheaper? λ = 0.25 with C_ref held fixed; 50 of M1’s failures on the test tasks can be rescued. PPO rows are three-seed means."
            headers={[
              "M2 price",
              "Rule: switches",
              "Rule: resolved",
              "Rule: cost",
              "PPO: switches",
              "PPO: resolved",
              "PPO: cost",
            ]}
            rows={[
              ["Full price", "6", "166", "$11.28", "5", "165", "$10.80"],
              ["0.82×", "110", "188", "$45.10", "17", "168", "$14.01"],
              ["0.65×", "170", "196", "$50.85", "98", "187", "$32.62"],
              ["0.5×", "170", "196", "$41.26", "194", "196", "$44.35"],
              ["0.25×", "203", "201", "$28.03", "216", "197", "$28.28"],
            ]}
          />
          <p>
            <strong>What we learned.</strong> At the real price both PPO and
            the rule switch almost nothing and stay close to M1 alone. The
            price of M2 decides how many switches are worth making, and the
            rule follows a price cut sooner than PPO does. Best possible
            needs only 50 switches, so the limit is knowing which tasks to
            switch, which the twelve features do not say.
          </p>
        </PaperSubsection>

        <PaperSubsection id="ppo2" number="2.2" title="PPO Experiment 2: Multi-model ladder routing">
          <p>
            <strong>Research question.</strong> When several decisions are
            linked, with a ladder of four models, does PPO gain over
            thresholds?
          </p>
          <PaperTable
            id="t-ppo2-setup"
            caption="Table 4. Experiment 2 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["Models", "DeepSeek V3.2 Reasoner always first; then GPT-5 Mini, GPT-5 or Gemini 3 Flash"],
              ["Actions", "After each attempt: STOP, or run any later model"],
              ["Features", "Twelve end-of-attempt counts per attempt"],
              ["Tasks", "455, five folds, every number from a task’s held-out fold"],
              ["Reward", "R = Y − λ · C / C_ref, λ = 0.25 (primary)"],
              ["Training", "PPO, three seeds"],
              ["Compared with", "A threshold ladder chosen on the training tasks"],
            ]}
          />
          <PaperTable
            id="t-ppo2-alone"
            caption="Table 5. Each model alone on the 455 tasks."
            headers={["Model", "Resolved", "Cost"]}
            rows={[
              ["DeepSeek V3.2 Reasoner", "291", "$11.98"],
              ["GPT-5 Mini", "289", "$15.46"],
              ["GPT-5", "315", "$120.23"],
              ["Gemini 3 Flash", "362", "$158.46"],
            ]}
          />
          <PaperTable
            id="t-ppo2-results"
            caption="Table 6. Experiment 2 results, λ = 0.25."
            headers={["Policy", "Reward", "Resolved", "Cost"]}
            rows={[
              ["Best fixed path: stop at DeepSeek", "0.621", "291", "$11.98"],
              ["Threshold ladder", "0.612", "297", "$25.76"],
              ["PPO, seed 0", "0.621", "293", "$14.27"],
              ["PPO, seed 1", "0.639", "304", "$18.29"],
              ["PPO, seed 2", "0.632", "298", "$14.74"],
              ["Best possible", "0.805", "387", "$28.93"],
            ]}
            highlight={(row) => row[0].startsWith("PPO")}
          />
          <p>
            <strong>What we learned.</strong> PPO was above the threshold
            ladder on all three seeds, by +0.019 on the mean, with an
            interval of −0.003 to +0.042 that includes zero. The win counts
            for little: the ladder itself scored below a path that makes no
            decisions, and PPO kept DeepSeek’s answer on 415 to 443 of the
            455 tasks, so it is level with “always stop at DeepSeek”.
          </p>
        </PaperSubsection>

        <PaperSubsection
          id="ppo3"
          number="2.3"
          title="PPO Experiment 3: Task stream with a fixed escalation budget"
        >
          <p>
            <strong>Research question.</strong> When tasks arrive one at a
            time and only a fixed share can go to M2, does PPO spend the
            budget better than a pacing rule?
          </p>
          <PaperTable
            id="t-ppo3-setup"
            caption="Table 7. Experiment 3 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["M1 → M2", "GPT-5 Mini → Gemini 3 Flash"],
              ["Stream", "The 455 tasks as one stream, averaged over 20 fixed orders"],
              ["Budget", "A share of the stream at M2’s mean cost: 30% first, then 30% to 70%"],
              ["Features", "The twelve end-of-attempt counts, plus the budget left and, for one policy, the share"],
              ["Training", "PPO, ten seeds; one policy trained across budgets of 20% to 70%"],
              ["Compared with", "First come, a fixed threshold, and a pacing rule"],
            ]}
          />
          <PaperTable
            id="t-ppo3-results"
            caption="Table 8. Experiment 3 results: tasks resolved of 455, by budget."
            headers={["Policy", "30%", "40%", "50%", "60%", "70%"]}
            rows={[
              ["M1 alone", "289", "289", "289", "289", "289"],
              ["First come", "309.9", "316.9", "324.3", "332.2", "339.5"],
              ["Fixed threshold", "311.6", "323.7", "331.3", "339.3", "351.3"],
              ["Pacing rule", "317.3", "326.4", "335.3", "342.6", "351.6"],
              ["PPO, one policy", "320.7", "330.3", "337.8", "342.9", "345.1"],
              ["M2 alone", "362", "362", "362", "362", "362"],
              ["Best possible", "375", "375", "375", "375", "375"],
            ]}
            highlight={(row) => row[0].startsWith("PPO")}
          />
          <p>
            <strong>What we learned.</strong> No difference was shown at any
            budget. PPO’s mean was above the pacing rule from 30% to 60% and
            below it at 70% (345.1 against 351.6; 6.5 fewer, interval −13.8
            to +0.9). Coming within 3 points of M2 alone takes the 70%
            budget: the pacing rule resolved 351.6 for $126.38, a saving of
            about 20% on M2 alone.
          </p>
        </PaperSubsection>

        <PaperSubsection id="ppo4" number="2.4" title="PPO Experiment 4: Checkpoint-based routing">
          <p>
            <strong>Research question.</strong> If the policy can stop M1
            during its attempt, at a checkpoint after every 5 commands, does
            PPO beat a fixed rule?
          </p>
          <PaperTable
            id="t-ppo4-setup"
            caption="Table 9. Experiment 4 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["M1 → M2", "GPT-5 Mini → Gemini 3 Flash"],
              ["Checkpoint", "After every 5 commands of M1’s attempt, and one at its end"],
              ["Actions", "CONTINUE, or switch to M2, once; M2 starts fresh"],
              ["Features", "Seven counts computed from M1’s commands up to the checkpoint"],
              ["Tasks", "455, held-out folds"],
              ["Reward", "R = Y − λ · C / C_ref, λ = 0.1"],
              ["Training, first run", "PPO started from the fitted rule and kept on validation; ten seeds"],
              ["Training, corrected rerun", "PPO from nothing, a fixed 500 updates, ten seeds, three fold partitions"],
            ]}
          />
          <PaperTable
            id="t-ppo4-results"
            caption="Table 10. Experiment 4 results on the 455 tasks, λ = 0.1. Saving is against M2 alone."
            headers={["Policy", "Resolved", "Cost", "Saving", "Reward"]}
            rows={[
              ["M1 alone", "289 (63.5%)", "$15.46", "90.2%", "0.6254"],
              ["PPO, first run (headline on the deck)", "344.8 (75.8%)", "$108.39", "31.6%", "0.6894"],
              ["PPO, corrected rerun", "351.0 (77.1%)", "$129.84", "18.1%", "0.6895"],
              ["Fitted rule, first run", "348", "$119.54", "—", "0.6893"],
              ["Fitted rule, rerun", "350.3", "$122.68", "—", "0.6925"],
              ["Planning policy", "354.7 (77.9%)", "$135.42", "—", "0.6940"],
              ["Best fixed rule", "359.7 (79.0%)", "$149.28", "—", "0.6963"],
              ["M2 alone", "362 (79.6%)", "$158.46", "0%", "0.6956"],
              ["Best possible", "375", "$45.03", "71.6%", "—"],
            ]}
            highlight={(row) => row[0].startsWith("PPO")}
          />
          <p>
            The two PPO rows are different runs. The first run is the one on
            the deck: 344.8 resolved for $108.39, 3.78 points below M2 alone
            for a 31.6% saving. The corrected rerun fixed a flaw in the
            optimiser, replaced the single opponent with four named rules
            and trained from nothing: 351.0 resolved for $129.84, 2.4 points
            below M2 alone for an 18.1% saving. The first run’s policy was
            not run again with the fix. The best fixed rule switches every
            attempt still running after 5 commands, which is M2 alone with a
            short detour. The planning policy fits a value for each
            checkpoint from the training tasks and works backwards from the
            end of the attempt.
          </p>
          <PaperTable
            id="t-ppo4-whatif"
            caption="Table 11. What if λ were smaller? The corrected rerun’s set-up."
            headers={["λ", "PPO: resolved", "Below M2 alone", "PPO: cost", "Saving", "Fitted rule", "Planning policy"]}
            rows={[
              ["0.1", "351.0", "2.4 points", "$129.84", "18.1%", "350.3, $122.68", "354.7, $135.42"],
              ["0.075", "356.1", "1.3 points", "$141.64", "10.6%", "355.33, $134.98", "358, $146.29"],
              ["0.05", "359.7", "0.5 points", "$151.17", "4.6%", "357.33, $142.53", "361.67, $152.70"],
            ]}
          />
          <p>
            <strong>What we learned.</strong> PPO is ahead of M1 alone and
            level with every other rule; no difference from M2 alone, the
            best fixed rule or the planning policy was shown, and all three
            are slightly above it. Lowering λ moves PPO towards M2 alone and
            the saving shrinks with it. Deciding at checkpoints did not open
            a gap.
          </p>
        </PaperSubsection>

        <PaperSubsection
          id="ppo5"
          number="2.5"
          title="PPO Experiment 5: Context-aware intervention selection"
        >
          <p>
            <strong>Research question.</strong> Given a choice between
            continuing, a state-preserving handover and a cold restart, does
            PPO learn when each one pays?
          </p>
          <PaperTable
            id="t-ppo5-setup"
            caption="Table 12. Experiment 5 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["M1 → M2", "GPT-5 Nano → GPT-5 Mini"],
              ["Data", "A table of live runs on 83 tasks (Context Experiment 4)"],
              ["Checkpoint", "After 5 commands, after 10 commands, and at the end of M1’s attempt"],
              ["Actions", "CONTINUE, state-preserving handover, cold restart"],
              ["Handover", "M2 receives M1’s files at the checkpoint and a summary of M1’s attempt, at most 300 words"],
              ["Cold restart", "M2 starts from a clean checkout with the issue alone"],
              ["Reward", "R = Y − λ · C / C_ref, λ = 0.1"],
              ["Training", "PPO, 1,000 updates, ten seeds"],
            ]}
          />
          <PaperTable
            id="t-ppo5-results"
            caption="Table 13. Experiment 5 results on the 83 tasks, at the measured prices and with M2 five times dearer."
            headers={["Policy", "Resolved", "Cost, measured", "Resolved, 5×", "Cost, 5×"]}
            rows={[
              ["M1 alone", "22 (26.5%)", "$2.88", "22 (26.5%)", "$2.88"],
              ["PPO", "40.0", "$2.52", "38.9 (46.9%)", "$14.73"],
              ["One-decision policy", "38", "$3.55", "—", "—"],
              ["Cold restart after 5 commands", "41 (49.4%)", "$2.47", "41 (49.4%)", "$14.65"],
              ["Handover after 5 commands", "36", "$2.81", "36", "$16.38"],
              ["Handover after 10 commands", "39", "$3.49", "39", "$17.54"],
              ["Handover at the end", "36", "$5.52", "36", "$19.84"],
              ["M2 alone", "41 (49.4%)", "$2.24", "41 (49.4%)", "$14.42"],
              ["Best possible", "51 (61.4%)", "$1.70", "51 (61.4%)", "$6.51"],
            ]}
            highlight={(row) => row[0] === "PPO"}
          />
          <p>
            In this pair M1 costs more than M2 and resolves about half as
            many tasks, so at the measured prices M2 alone is the rule to
            beat. The 5× columns are a what-if: M2’s recorded costs are
            multiplied so that M2 is the dearer model, and the outcomes do
            not change. The one-decision policy makes one choice per task
            from the features, with no later steps; it was not run in the
            what-if.
          </p>
          <p>
            <strong>What we learned.</strong> PPO lost to M2 alone: reward
            0.369 against 0.394, a difference of −0.025 (−0.044 to −0.010),
            with no seed of ten ahead. It chose a cold restart on 75.1 of
            the 83 tasks and a handover on 6.7, so it mostly learned to
            leave M1 early. The table shows no effect of handover that noise
            does not explain, which leaves PPO nothing to learn about when
            to hand over.
          </p>
        </PaperSubsection>

        <PaperSubsection
          id="ppo6"
          number="2.6"
          title="PPO Experiment 6: Hard-budget session-level control"
        >
          <p>
            <strong>Research question.</strong> In a session of tasks under
            a hard spending cap, does PPO that sees the budget beat pacing
            and planning?
          </p>
          <PaperTable
            id="t-ppo6-setup"
            caption="Table 14. Experiment 6 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["M1 → M2", "GPT-5 Mini → Gemini 3 Flash"],
              ["Session", "20 tasks, one after another"],
              ["Cap", "$2.42 per session: enough to switch about a quarter of the tasks to M2"],
              ["Features", "The task’s features, plus budget features: money left and tasks left"],
              ["Reward", "Tasks resolved in the session (λ = 0); spending stops at the cap"],
              ["Training", "PPO, ten seeds, trained and then frozen"],
              ["Compared with", "A budget multiplier, pacing that re-solves, and a planning policy"],
            ]}
          />
          <PaperTable
            id="t-ppo6-results"
            caption="Table 15. Experiment 6 results per session of 20 tasks."
            headers={["Policy", "Resolved", "Cost"]}
            rows={[
              ["M1 alone", "12.71 (63.5%)", "$0.68"],
              ["M2 first, until the cap", "7.85", "$2.42"],
              ["PPO without budget features", "8.67 (43.4%)", "$2.42"],
              ["PPO with budget features", "13.50 (67.5%)", "$1.85"],
              ["Budget multiplier", "13.32", "$1.19"],
              ["Pacing", "13.34", "$2.30"],
              ["Planning policy", "13.46", "$2.20"],
              ["Best possible", "16.08", "—"],
            ]}
            highlight={(row) => row[0] === "PPO with budget features"}
          />
          <p>
            <strong>What we learned.</strong> The budget features matter:
            without them PPO runs into the cap and resolves 8.67, with them
            13.50. Against pacing the difference is +0.11 tasks per session
            (−0.16 to +0.38) and against the planning policy +0.01, so no
            difference was shown. Longer training did not help on this pair,
            and on DeepSeek → Gemini 3 Flash PPO was behind pacing by 0.032
            per task (−0.049 to −0.015). The control with a planted
            advantage did not pass, so this null is weaker than planned.
          </p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="signals" number="3" title="Signals since stage 5">
        <p>
          Between the PPO experiments, seven short studies asked what the
          features can predict. None called a model and none trained a
          routing policy. Scores are rankings within a repository; 0.5 is
          chance.
        </p>
        <PaperTable
          id="t-signals"
          caption="Table 16. Signal studies on the 455 tasks."
          headers={["Study", "Question", "Finding"]}
          rows={[
            [
              "Stage 7",
              "Do two cheap attempts that agree predict rescue?",
              "No. Adding the agreement between GPT-5 Mini’s and DeepSeek’s patches lowered the rescue score from 0.547 to 0.524.",
            ],
            [
              "Stage 8a",
              "Does training the classifier on “M1 failed, M2 solved” route better?",
              "A lead, not a finding. At a 30% share: 329.7 resolved against 326.0, ahead in 26 of 30 repeats and cheaper in all 30, but the interval is −3.5 to +11.3.",
            ],
            [
              "Stage 8b",
              "Is there a usable signal during the attempt?",
              "No checkpoint is good enough to act on. Failure scores 0.511, 0.565 and 0.615 after 5, 10 and 15 commands; switching at 10 resolved 1.0 fewer for $6.49 less.",
            ],
            [
              "Stage 9a",
              "Do more failures, or other pairs, help?",
              "No. Training on 612 failures in place of 165 scored 0.523 against 0.539. The stage 8a lead did not hold on five other pairs (17.4 fewer resolved in total, −38.3 to +3.3).",
            ],
            [
              "Stage 9b",
              "How do the failures M2 rescues differ from those nobody solves?",
              "Nothing separates them, even with the real fix in hand. Among tasks neither model solves, 63% of M1’s patches are in the right place with the wrong change.",
            ],
            [
              "Regime map",
              "At what price ratio does deciding during the attempt pay?",
              "At none. With M1’s costs multiplied by 1, 2, 3 and 5, planning minus the fixed rule was +0.015, +0.013, +0.003 and −0.004; every interval includes zero.",
            ],
            [
              "Planted signal",
              "How strong must a new signal be?",
              "About 0.65 to 0.75 to pay when used once at the end; about 0.85 at a checkpoint before deciding during the attempt adds anything.",
            ],
          ]}
        />
        <p>
          The planted-signal study adds a made-up feature that ranks M1’s
          failures at a chosen strength, and measures how much each kind of
          policy gains from it. Today’s features rank at 0.51 to 0.62 at a
          checkpoint.
        </p>
        <PaperTable
          id="t-planted"
          caption="Table 17. Planted failure signal: held-out reward by signal strength. With no added signal the fixed rule earns 0.631; foresight earns 0.774."
          headers={["Signal strength", "Used at the end", "Planning at checkpoints", "PPO"]}
          rows={[
            ["0.50", "0.650", "0.649", "0.637"],
            ["0.65", "0.654", "0.657", "0.648"],
            ["0.75", "0.658", "0.669", "0.661"],
            ["0.85", "0.675", "0.690", "0.676"],
            ["0.95", "0.700", "0.718", "0.713"],
          ]}
        />
        <p>
          Stage 9a left one lead: for GPT-5 Nano → Gemini 3 Flash, rescue
          scored 0.610 from Nano’s own 284 failures, above 0.5 in all 30
          repeats. It is one of eighteen scores and has not been tested
          again.
        </p>
      </PaperSection>

      <PaperSection id="context" number="4" title="Four context experiments">
        <p>
          These ask what M2 should be given when it takes over. A cold
          restart gives M2 the issue alone. A summary adds a short account
          of M1’s attempt. A handover also gives M2 the files as M1 left
          them.
        </p>

        <PaperSubsection id="ctx1" number="4.1" title="Context Experiment 1: Summary pilot">
          <p>
            <strong>Motivation.</strong> When M1 fails, M2 repeats the
            reading and searching M1 already paid for. A summary of M1’s
            attempt might let M2 skip that work.
          </p>
          <PaperTable
            id="t-ctx1-setup"
            caption="Table 18. Context Experiment 1 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["Tasks", "52 tasks GPT-5 Mini failed in the public runs; 46 graded pairs"],
              ["M1", "GPT-5 Mini, from the public runs"],
              ["M2", "Qwen3.6-35B, run locally, limit of 200 requests per task"],
              ["Arms", "M2 alone (cold restart); M2 with summary"],
              ["Start", "A clean checkout in both arms"],
              ["Summary", "At most 250 words, written by Qwen from M1’s commands, their outputs and M1’s final patch; given to M2 as hints, not facts"],
            ]}
          />
          <PaperTable
            id="t-ctx1-results"
            caption="Table 19. Context Experiment 1 results on the 46 pairs. M2 ran locally, so its cost is counted in requests, tokens and hours."
            headers={["Arm", "Resolved", "Requests", "Tokens", "Hours"]}
            rows={[
              ["M1 alone", "0", "746 ($1.95 in the public runs)", "—", "—"],
              ["M2 alone (cold restart)", "19 (41.3%)", "4,286", "155.8M", "25.1"],
              ["M2 with summary", "19 (41.3%)", "3,493", "127.3M", "19.5"],
              ["Change", "0", "−18.5%", "−18.2%", "−22.4%"],
            ]}
            highlight={(row) => row[0] === "M2 with summary"}
          />
          <p>
            The summary left the number resolved unchanged and cut M2’s
            requests by 18.5%. Task by task it was cheaper on 26 and dearer
            on 20 (p = 0.46), so the saving is an average, not something
            every task shows.
          </p>
        </PaperSubsection>

        <PaperSubsection id="ctx2" number="4.2" title="Context Experiment 2: Where the savings come from">
          <p>
            <strong>Motivation.</strong> The same 46 pairs, split by
            outcome, to see which tasks the saving comes from. This is an
            exploratory reading of Experiment 1’s data, not a new run.
          </p>
          <PaperTable
            id="t-ctx2-results"
            caption="Table 20. Context Experiment 2: resolved · requests, by how the two M2 arms ended."
            headers={["Group", "Pairs", "M1 alone", "M2 alone", "M2 with summary", "Change in requests", "Cheaper, dearer"]}
            rows={[
              ["Both arms resolved", "15", "0 · 250", "15 · 1,369", "15 · 1,163", "−15%", "6, 9"],
              ["Neither arm resolved", "23", "0 · 372", "0 · 2,206", "0 · 1,649", "−25%", "17, 6"],
              ["Only one arm resolved", "8", "0 · 124", "4 · 711", "4 · 681", "−4%", "3, 5"],
              ["All", "46", "0 · 746", "19 · 4,286", "19 · 3,493", "−18.5%", "26, 20"],
            ]}
          />
          <p>
            Most of the saving is on tasks neither arm resolved: with the
            summary M2 gave up sooner (17 cheaper, 6 dearer; p = 0.035,
            exploratory). On four tasks M2 with the summary rebuilt M1’s
            failed patch, which is the risk of telling M2 what M1 did.
          </p>
        </PaperSubsection>

        <PaperSubsection
          id="ctx3"
          number="4.3"
          title="Context Experiment 3: Selective summaries and inherited files"
        >
          <p>
            <strong>Motivation.</strong> If a summary can lead M2 back to
            M1’s mistake, a summary that says what looks wrong might avoid
            it; and M2 might do better starting from M1’s files. The run
            finished on 8 December: 97 runs, 90 graded.
          </p>
          <PaperTable
            id="t-ctx3-setup"
            caption="Table 21. Context Experiment 3 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["M1, M2", "As in Context Experiment 1"],
              ["Standard summary", "The summary of Experiment 1, from a clean checkout"],
              ["Suspect summary", "A summary under four headings: Where, Symptom, Tried, Why it is suspect"],
              ["Working tree + summary", "M2 starts from M1’s files as M1 left them, with the summary"],
            ]}
          />
          <PaperTable
            id="t-ctx3-results"
            caption="Table 22. Context Experiment 3, final. Each row compares two arms on the pairs both have graded."
            headers={["From → to", "Pairs", "Resolved", "Requests"]}
            rows={[
              ["M2 alone → standard summary", "46", "19 → 19", "4,286 → 3,493"],
              ["M2 alone → suspect summary", "46", "19 → 20", "4,286 → 3,815"],
              ["M2 alone → working tree + summary", "40", "14 → 19", "3,801 → 4,244"],
              ["Standard summary → suspect summary", "48", "20 → 22", "3,786 → 4,012"],
              ["Suspect summary → working tree + summary", "42", "17 → 21", "3,636 → 4,486"],
            ]}
          />
          <p>
            By the readings fixed in advance, no difference is shown for
            either new arm against M2 alone. The suspect summary resolved 20
            against 19 with 11% fewer requests (sign test p = 0.18). The
            working tree resolved 5 more tasks net (8 gained, 3 lost), one
            short of the line of 6, and used 12% more requests (p = 0.053).
            Against the suspect summary the working tree is dearer: more
            requests on 29 of 40 tasks (p = 0.006). The two differ only in
            whether M1’s patch is in the checkout, so the patch alone makes
            M2 work longer. The working tree arm has fewer pairs because
            M1’s patch was empty on 6 tasks and did not apply on 1.
          </p>
        </PaperSubsection>

        <PaperSubsection id="ctx4" number="4.4" title="Context Experiment 4: Live state-preserving handover">
          <p>
            <strong>Motivation.</strong> The public runs hold no handover:
            M2 always starts fresh. To give PPO Experiment 5 an action that
            passes M1’s state on, we ran the handover live and recorded the
            outcomes in a table.
          </p>
          <PaperTable
            id="t-ctx4-setup"
            caption="Table 23. Context Experiment 4 set-up."
            headers={SETUP_HEADERS}
            rows={[
              ["M1 → M2", "GPT-5 Nano → GPT-5 Mini, run live"],
              ["Tasks", "83 studied, of 93 in the table"],
              ["Arms", "M1 alone; M2 alone (cold restart); handover after 5 commands, after 10 commands, and at the end"],
              ["Handover", "M2 receives M1’s files at the checkpoint and a summary of M1’s attempt, at most 300 words"],
              ["Paid", "$10.99 in total"],
            ]}
          />
          <PaperTable
            id="t-ctx4-results"
            caption="Table 24. Context Experiment 4 results on the 83 tasks."
            headers={["Arm", "Resolved", "Cost"]}
            rows={[
              ["M1 alone", "22", "$2.88"],
              ["M2 alone (cold restart)", "41", "$2.24"],
              ["Handover after 5 commands", "36", "$2.81"],
              ["Handover after 10 commands", "39", "$3.49"],
              ["Handover at the end", "36", "$5.52"],
            ]}
          />
          <PaperTable
            id="t-ctx4-pairs"
            caption="Table 25. Handover against cold restart on the tasks that have both runs."
            headers={["Checkpoint", "Pairs", "Both resolved", "Restart only", "Handover only", "Neither"]}
            rows={[
              ["After 5 commands", "71", "27", "7", "4", "33"],
              ["After 10 commands", "47", "19", "3", "4", "21"],
              ["At the end", "74", "30", "6", "6", "32"],
            ]}
          />
          <p>
            Handover and cold restart resolved nearly the same tasks, and
            the tasks on which they differ split close to evenly. A
            simulation in which handover has no effect gives differences
            this large, so no effect of handover is shown. Handover costs
            more because M1’s spending up to the checkpoint is kept.
          </p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="best-case" number="5" title="Best-case estimate">
        <p>
          What would the pieces give if every positive finding held and
          they added up? The table stacks them on Experiment 4’s first-run
          PPO. Only the rows without “≈” were measured.
        </p>
        <PaperTable
          id="t-best-case"
          caption="Table 26. Best-case estimate on the 455 tasks. Saving is against M2 alone."
          headers={["Step", "Resolved", "Cost", "Saving"]}
          rows={[
            ["M1 alone (measured)", "289", "$15.46", "90.2%"],
            ["M2 alone (measured)", "362", "$158.46", "0%"],
            ["PPO, Experiment 4 first run (measured)", "344.8", "$108.39", "31.6%"],
            ["+ summary (estimate)", "≈345", "≈$91", "≈42%"],
            ["+ classifier trained on “M1 failed, M2 solved” (estimate)", "≈348", "≈$87", "≈45%"],
            ["Best possible (measured)", "375", "$45.03", "71.6%"],
          ]}
          highlight={(row) => row[0].includes("estimate")}
        />
        <PaperCallout label="This is an estimate, not a result">
          <p>
            The stacked figure is about 76.5% resolved against 79.6% for M2
            alone, 3.08 points below, for a saving of about 45%. It assumes
            the summary’s 18.5% cut in requests, measured with a local M2 on
            46 pairs, carries over to Gemini 3 Flash’s cost, and that the
            stage 8a lead, whose interval includes zero and which did not
            hold on other pairs, is real. It is built on the first-run
            policy. Built on the corrected rerun the starting point would be
            351.0 resolved for $129.84, an 18.1% saving, and every row after
            it would save less.
          </p>
        </PaperCallout>
      </PaperSection>

      <PaperSection id="reading" number="6" title="Reading: why replay limits what PPO can learn">
        <p>
          In all six experiments an action only chose which recording to
          read next. CONTINUE showed the next recorded step of M1’s
          attempt; switching looked up M2’s recorded result. Nothing the
          policy did changed what M1 or M2 would do. A policy trained there
          can learn one thing: when to stop a recording.
        </p>
        <ol className="list-decimal space-y-2 pl-6">
          <li>
            <strong>Planning already solves that problem.</strong> When the
            outcomes of each action are fixed, a planning policy that fits
            values and works backwards is enough. On Experiment 4 it
            resolved 354.7 against PPO’s 351.0. On Experiment 6, pacing
            resolved 13.34 per session, planning 13.46 and PPO 13.50.
          </li>
          <li>
            <strong>A stronger signal does not change the ranking.</strong>{" "}
            With a planted signal of 0.95, planning earned 0.718 and PPO
            0.713. Both gain from the signal and PPO does not gain more.
          </li>
          <li>
            <strong>The features are the limit, not the method.</strong>{" "}
            Today’s features rank failure at 0.51 to 0.62 at a checkpoint,
            and a signal needs about 0.85 there before deciding during the
            attempt adds anything.
          </li>
        </ol>
        <p>
          PPO has something to learn only where an action changes what
          happens next: advice that changes M1’s following commands, or a
          handover that changes what M2 does. The public runs hold no such
          transitions.{" "}
          <Link href={EXPERIMENT_7}>
            PPO Experiment 7: intervention-dependent reinforcement learning
          </Link>{" "}
          sets out the design for an environment that does, starting with a
          pilot that measures whether an intervention changes M1’s
          behaviour by more than two identical runs differ.
        </p>
      </PaperSection>

      <PaperSection id="limits" number="7" title="Limits">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            No routing policy for the repository’s own harness has been
            trained. Every policy here chose actions in a replay or a table
            and was not kept.
          </li>
          <li>
            One public run per task and model. Run-to-run noise is not
            measured, and in Context Experiment 4 it is as large as the
            effect looked for.
          </li>
          <li>
            The what-ifs (a cheaper M2 in Experiment 1, a smaller λ in
            Experiment 4, a dearer M2 in Experiment 5, a dearer M1 in the
            regime map) change prices on fixed recordings. The attempts and
            their outcomes do not change.
          </li>
          <li>
            Experiment 4 has two PPO rows from different set-ups. The first
            run’s policy was not rerun with the optimiser fix; the
            experiments before the fix were rechecked only through the
            rerun, which earned 0.6895 with the fix and 0.6902 without it.
          </li>
          <li>
            Experiment 6’s control did not pass, so its null is weaker than
            planned.
          </li>
          <li>
            The context experiments are small: 46 pairs with a local M2, 40
            to 48 pairs for the two newer arms, and 83 live tasks on a pair in
            which M1 costs more than M2.
          </li>
          <li>
            The best-case figure is an estimate that adds effects measured
            on different models and task sets.
          </li>
          <li>
            SWE-bench Verified and its fixes are public, so a model may
            recognise a task.
          </li>
        </ul>
      </PaperSection>

      <PaperSection id="notes" number="8" title="Notes">
        <p>
          Code, protocols, configs and the per-stage reports are in the{" "}
          <code>hecate-router</code> repository under{" "}
          <code>docs/tasks/task-015-*</code>. Each protocol and config was
          fixed and hashed before its run. The PPO experiments and signal
          studies ran on a CPU in under 35 minutes each. In the reports,
          Experiment 1 is stage 1, Experiment 2 is stage 6a, Experiment 3 is
          stages 6b and 9, Experiment 4 is stages 10 and 10b, Experiment 5
          is stage 11 and Experiment 6 is stages 12 and 12b. Protocols and
          analysis were drafted with Claude; the decisions are Scott’s.
        </p>
      </PaperSection>

      <PaperReferences items={[...references]} />
    </PaperShell>
  );
}
