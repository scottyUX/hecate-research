import Link from "next/link";

import {
  BehaviourFigure,
  PowerFigure,
  ResolutionEffectFigure,
  ResolveByGroupFigure,
} from "@/components/journal/ppo-experiment-7a-figures";
import {
  PaperAbstract,
  PaperCallout,
  PaperSection,
  PaperShell,
  type PaperTocItem,
} from "@/components/paper/paper-shell";
import { PaperTable } from "@/components/paper/paper-table";
import { requireJournalPage } from "@/lib/auth";

const SLUG = "2026-12-08-ppo-experiment-7a-intervention-pilot-results";
const DESIGN = "/journal/2026-12-07-ppo-experiment-7-intervention-dependent-rl";

const toc: PaperTocItem[] = [
  { href: "#setup", label: "Set-up" },
  { href: "#runs", label: "Runs" },
  { href: "#resolution", label: "Resolution" },
  { href: "#behaviour", label: "Behaviour" },
  { href: "#noise", label: "Noise alone" },
  { href: "#reading", label: "Reading by the fixed rules" },
  { href: "#escalate", label: "ESCALATE" },
  { href: "#money", label: "Money" },
  { href: "#power", label: "Size of a follow-up" },
  { href: "#next", label: "What comes next" },
  { href: "#limits", label: "Limits" },
];

export async function PpoExperiment7aResultsPaper() {
  await requireJournalPage(`/journal/${SLUG}`);

  return (
    <PaperShell
      title="PPO Experiment 7A: Results of the Intervention-Effect Pilot"
      authors={
        <>
          Scott Davis · <Link href="/">Hecate Lab</Link>
        </>
      }
      affiliations="UC Santa Cruz — Computer Science and Engineering · PhD Research · Experiment Report"
      date="December 8, 2026"
      subjects={[
        "Machine Learning (cs.LG)",
        "Software Engineering (cs.SE)",
        "Artificial Intelligence (cs.AI)",
      ]}
      updated="2026-12-08"
      tags="task-015 · ppo · intervention · advise · continue · escalate · pilot · results"
      toc={toc}
    >
      <PaperAbstract>
        <p>
          Experiment 7A restarted GPT-5 Mini&apos;s public attempt at 30 SWE-bench Verified tasks
          after its first 5 commands and either let it go on alone (CONTINUE) or gave it one advice
          message from Gemini 3 Flash first (ADVISE), twice each. ADVISE resolved 27 of 56 graded
          runs and CONTINUE 22 of 60; paired by task the difference is +8.6 points with a 95%
          interval of −5.2 to +22.4. Neither of the two effects fixed in the protocol was shown.
          The ESCALATE arm was paused after 5 runs because it was set up wrongly. The pilot spent
          $5.86 of its $50 cap.
        </p>
      </PaperAbstract>

      <PaperCallout label="Status">
        <p>
          Completed pilot. Both predefined gates were <strong>not</strong> passed: the behavioural
          effect was not shown and the resolution effect was not shown. By the design&apos;s
          decision gate this is the inconclusive branch. The design is in{" "}
          <Link href={DESIGN}>PPO Experiment 7</Link>. No policy was trained.
        </p>
      </PaperCallout>

      <PaperSection id="setup" number="1" title="Set-up">
        <PaperTable
          id="tab-setup"
          caption="Table 1. Configuration of the pilot as run."
          headers={["Item", "Value"]}
          rows={[
            ["Tasks", "30 SWE-bench Verified tasks, 10 per group, chosen by hash"],
            ["M1", "GPT-5 Mini (reasoning effort medium)"],
            ["Adviser (M2)", "Gemini 3 Flash (reasoning effort high), one advice message per task, at most 200 words"],
            ["Checkpoint", "After M1's first 5 commands of its public attempt"],
            ["Arms compared", "CONTINUE, ADVISE"],
            ["Repeats", "2 per task and arm"],
            ["Runs", "120"],
          ]}
        />
        <p>
          The design named a checkpoint after 10 commands. The approved protocol moved it to 5.
          The advice for a task was written once and used in both ADVISE repeats. The adviser
          prompt was changed once, after a one-task look and before the pilot, and frozen from
          there.
        </p>
      </PaperSection>

      <PaperSection id="runs" number="2" title="Runs">
        <PaperTable
          id="tab-runs"
          caption="Table 2. Runs per arm."
          headers={["", "CONTINUE", "ADVISE"]}
          rows={[
            ["Runs", "60", "60"],
            ["Graded", "60", "56"],
            ["Resolved", "22", "27"],
            ["Resolved, share of graded", "36.7%", "48.2%"],
            ["Tasks with two graded repeats", "30", "27"],
            ["Of those, repeats disagree", "6 (20%)", "9 (33%)"],
            ["Mean commands after the checkpoint", "12.2", "12.4"],
            ["Mean cost after the checkpoint", "$0.028", "$0.033 (advice included)"],
          ]}
        />
        <PaperTable
          id="tab-ungraded"
          caption="Table 3. Ungraded runs. All four are ADVISE runs; none was retried."
          headers={["Task", "Reason"]}
          rows={[
            ["django__django-11087, repeat 2", "The provider refused a request (HTTP 400)"],
            ["mwaskom__seaborn-3187, repeat 1", "Network read error"],
            ["mwaskom__seaborn-3187, repeat 2", "Patch changed a protected file; could not be graded"],
            ["django__django-11149, repeat 2", "Evaluator failure"],
          ]}
        />
        <p>
          If all four had failed, ADVISE would stand at 45.0% of 60 runs; if all four had resolved,
          at 51.7%.
        </p>
      </PaperSection>

      <PaperSection id="resolution" number="3" title="Resolution">
        <PaperTable
          id="tab-resolution"
          caption="Table 4. ADVISE minus CONTINUE, paired by task. Intervals from resampling tasks 2,000 times."
          headers={["", "Tasks", "Difference", "95% interval"]}
          rows={[
            ["All", "29", "+8.6 points", "−5.2 to +22.4"],
            ["M1 failed, M2 solved", "10", "+25.0 points", "0 to +50"],
            ["Both failed", "9", "+5.6 points", "0 to +16.7"],
            ["M1 solved", "10", "−5.0 points", "−35 to +20"],
          ]}
        />
        <ResolutionEffectFigure />
        <PaperTable
          id="tab-groups"
          caption="Table 5. Resolve rate by group (mean over tasks). Groups are defined by the two models' public runs, which a controller cannot see."
          headers={["Group by public runs", "CONTINUE", "ADVISE"]}
          rows={[
            ["M1 failed, M2 solved", "25%", "50%"],
            ["Both failed", "0%", "6%"],
            ["M1 solved", "85%", "80%"],
          ]}
        />
        <ResolveByGroupFigure />
      </PaperSection>

      <PaperSection id="behaviour" number="4" title="Behaviour">
        <PaperTable
          id="tab-behaviour"
          caption="Table 6. Distance between the arms minus distance between repeats of one arm, per task (30 tasks)."
          headers={["Distance", "Mean excess", "95% interval"]}
          rows={[
            ["First command after the checkpoint differs", "+0.075", "0.000 to +0.158"],
            ["Patch-file distance", "+0.037", "−0.018 to +0.106"],
            ["Difference in commands run", "+0.77", "−0.65 to +2.38"],
          ]}
        />
      </PaperSection>

      <PaperSection id="noise" number="5" title="Noise Alone">
        <p>
          Each task&apos;s four runs were dealt out at random to the two arms, 2,000 times. The
          table gives the 95% range of each quantity when the arms have no effect.
        </p>
        <PaperTable
          id="tab-noise"
          caption="Table 7. Ranges under noise alone."
          headers={["Quantity", "Range"]}
          rows={[
            ["Difference in resolved", "−13.3 to +13.3 points"],
            ["First command differs, excess", "−0.075 to +0.075"],
            ["Patch-file distance, excess", "−0.048 to +0.053"],
            ["Commands run, excess", "−1.23 to +1.42"],
          ]}
        />
        <BehaviourFigure />
      </PaperSection>

      <PaperSection id="reading" number="6" title="Reading by the Fixed Rules">
        <PaperTable
          id="tab-reading"
          caption="Table 8. The protocol's two rules, fixed before the first paid call."
          headers={["Rule", "Result"]}
          rows={[
            ["Behavioural effect (interval above 0 on at least two of three distances)", "Not shown"],
            ["Resolution effect (interval of ADVISE minus CONTINUE excludes 0)", "Not shown"],
          ]}
        />
        <p>
          The design says of this pilot that an inconclusive result is not evidence that
          interventions have no effect. It is also not evidence that they have one.
        </p>
      </PaperSection>

      <PaperSection id="escalate" number="7" title="ESCALATE">
        <p>
          ESCALATE was paused after 5 runs and enters no comparison. Gemini 3 Flash&apos;s public
          run answered in tool calls; the pilot gave it GPT-5 Mini&apos;s text prompt, and in 4 of
          the 5 runs it wrote one reply of about 32,000 tokens that the agent rejects. The fault
          was in the set-up. These runs say nothing about what escalation costs or resolves.
        </p>
        <PaperTable
          id="tab-escalate"
          caption="Table 9. The five ESCALATE runs."
          headers={["Task", "Repeat", "Resolved", "Requests", "Cost"]}
          rows={[
            ["astropy__astropy-13453", "1", "No", "21", "$0.62"],
            ["astropy__astropy-13453", "2", "Yes", "32", "$0.09"],
            ["astropy__astropy-14598", "1", "No", "2", "$0.10"],
            ["astropy__astropy-13977", "1", "No", "4", "$0.20"],
            ["astropy__astropy-13977", "2", "No", "29", "$1.19"],
          ]}
        />
      </PaperSection>

      <PaperSection id="money" number="8" title="Money">
        <PaperTable
          id="tab-money"
          caption="Table 10. Spending, from the provider's receipts."
          headers={["Item", "Amount"]}
          rows={[
            ["CONTINUE and ADVISE runs, with 30 advice calls", "$3.49"],
            ["ESCALATE runs", "$2.20"],
            ["Kept as spent for the network error (no receipt)", "$0.17"],
            ["Pilot total", "$5.86 of the $50 cap"],
            ["One-task look before the pilot", "$0.07"],
          ]}
        />
      </PaperSection>

      <PaperSection id="power" number="9" title="Size of a Follow-up">
        <p>
          A simulation drew tasks from the pilot&apos;s 29 paired tasks with their observed resolve
          rates and asked how often the 95% interval of ADVISE minus CONTINUE would exclude 0, if
          the true effect equalled the pilot&apos;s estimate. That assumption favours the effect.
        </p>
        <PaperTable
          id="tab-power"
          caption="Table 11. Chance of a clear overall result, by number of tasks and repeats."
          headers={["Tasks", "Equal thirds, 2 repeats", "Equal thirds, 4 repeats", "Mix of the tasks left, 2 repeats", "Mix of the tasks left, 4 repeats"]}
          rows={[
            ["54", "29%", "35%", "11%", "14%"],
            ["100", "48%", "55%", "18%", "19%"],
            ["150", "66%", "73%", "25%", "28%"],
            ["250", "86%", "92%", "37%", "42%"],
            ["400", "98%", "99%", "54%", "62%"],
          ]}
        />
        <PowerFigure />
        <p>
          54 usable tasks are left with a replayed checkpoint: 13 where M1 failed and M2 solved, 13
          where both failed, 28 where M1 solved.
        </p>
      </PaperSection>

      <PaperSection id="next" number="10" title="What Comes Next">
        <p>
          The pilot is not being enlarged. The next step is Experiment 7B, which asks a different
          question: whether an action at the first checkpoint changes what an action at the second
          is worth. It is an exploratory step taken after an inconclusive gate, not a passage of
          that gate. Its protocol is a draft and nothing in it has been run for money.
        </p>
      </PaperSection>

      <PaperSection id="limits" number="11" title="Limits">
        <ul className="list-disc space-y-1 pl-6">
          <li>30 tasks and 2 repeats; the pilot could only show a large effect.</li>
          <li>The tasks were chosen by group, so the overall rates do not describe SWE-bench Verified.</li>
          <li>One advice message per task: the effect of advice cannot be told apart from the effect of that message.</li>
          <li>M1&apos;s hidden reasoning before the checkpoint is not in the public record and was not restored.</li>
          <li>All four ungraded runs are in one arm.</li>
          <li>The three behaviour distances do not see a change in what a patch does when the files and the number of commands stay the same.</li>
        </ul>
      </PaperSection>
    </PaperShell>
  );
}
