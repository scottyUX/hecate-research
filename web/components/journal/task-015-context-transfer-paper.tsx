import Link from "next/link";

import {
  HandoverArmsFigure,
  HandoverPairsFigure,
  SavingsByGroupFigure,
  SelectiveSummariesFigure,
  SummaryPilotFigure,
} from "@/components/journal/task-015-context-figures";
import {
  PaperAbstract,
  PaperCite,
  PaperReferences,
  PaperSection,
  PaperShell,
  PaperSubsection,
  type PaperTocItem,
} from "@/components/paper/paper-shell";
import { PaperTable } from "@/components/paper/paper-table";
import { requireJournalPage } from "@/lib/auth";

const SLUG = "2026-12-08-task-015-context-transfer-experiments";
const PPO = "/journal/2026-12-07-task-015-ppo-and-context-experiments";
const EXPERIMENT_7 = "/journal/2026-12-07-ppo-experiment-7-intervention-dependent-rl";

const toc: PaperTocItem[] = [
  { href: "#setting", label: "Setting" },
  {
    href: "#context",
    label: "Four context transfer experiments",
    children: [
      { href: "#ctx1", label: "1. Summary pilot" },
      { href: "#ctx2", label: "2. Where the savings come from" },
      { href: "#ctx3", label: "3. Selective summaries and inherited files" },
      { href: "#ctx4", label: "4. Live state-preserving handover" },
    ],
  },
  { href: "#reading", label: "Reading" },
  { href: "#limits", label: "Limits" },
  { href: "#notes", label: "Notes" },
  { href: "#references", label: "References" },
];

const references = [
  {
    id: 1,
    href: "https://www.swebench.com",
    text: "SWE-bench Verified, bash-only leaderboard: public per-task results and trajectories for GPT-5 Mini and GPT-5 Nano.",
  },
  {
    id: 2,
    href: "https://github.com/SWE-agent/mini-swe-agent",
    text: "mini-SWE-agent, the agent that produced the public trajectories and whose core the live runs here used.",
  },
] as const;

const SETUP_HEADERS = ["Component", "Configuration"];

export async function Task015ContextTransferPaper() {
  await requireJournalPage(`/journal/${SLUG}`);

  return (
    <PaperShell
      title="Four context transfer experiments: what to give M2 when it takes over from M1"
      authors={
        <>
          Scott Davis · <Link href="/">Hecate Lab</Link>
        </>
      }
      affiliations="SWE-bench Verified · a local M2 on public M1 attempts, plus one live pilot · 3–8 December 2026"
      date="December 8, 2026"
      subjects={[
        "Software Engineering (cs.SE)",
        "Machine Learning (cs.LG)",
        "Artificial Intelligence (cs.AI)",
      ]}
      updated="2026-12-08"
      tags="task-015 · context transfer · handover · summary · cold restart · gpt-5-mini · qwen3.6-35b · gpt-5-nano"
      toc={toc}
    >
      <PaperAbstract>
        <p>
          When a second model (M2) takes over a task the first model (M1)
          failed, it can be given the issue alone, a summary of M1’s attempt,
          or M1’s files as well. Four experiments in TASK-015 compared these.
          The six PPO experiments that ran beside them are in the{" "}
          <Link href={PPO}>companion report</Link>.
        </p>
        <p>
          A summary of M1’s attempt left the number of tasks M2 resolved
          unchanged (19 of 46) and cut M2’s requests by 18.5%, mostly on tasks
          neither arm resolved. A summary that says what looks wrong, and
          starting M2 from M1’s files, showed no difference from M2 alone by
          the readings fixed in advance; M1’s patch in the checkout made M2
          work longer. A live handover of M1’s files and a summary was not
          distinguishable from a cold restart.
        </p>
      </PaperAbstract>

      <PaperSection id="setting" number="1" title="Setting">
        <p>
          The tasks are from SWE-bench Verified
          <PaperCite n={1} />, run with mini-SWE-agent
          <PaperCite n={2} />. In Context Experiments 1 to 3, M1 is GPT-5
          Mini’s attempt from the public runs and M2 is Qwen3.6-35B run
          locally, so M2’s cost is counted in requests, tokens and hours and
          not in dollars. Context Experiment 4 ran GPT-5 Nano → GPT-5 Mini
          live and paid $10.99 in total.
        </p>
      </PaperSection>

      <PaperSection id="context" number="2" title="Four context transfer experiments">
        <p>
          These ask what M2 should be given when it takes over. A cold
          restart gives M2 the issue alone. A summary adds a short account
          of M1’s attempt. A handover also gives M2 the files as M1 left
          them.
        </p>

        <PaperSubsection id="ctx1" number="2.1" title="Context Experiment 1: Summary pilot">
          <p>
            <strong>Motivation.</strong> When M1 fails, M2 repeats the
            reading and searching M1 already paid for. A summary of M1’s
            attempt might let M2 skip that work.
          </p>
          <PaperTable
            id="t-ctx1-setup"
            caption="Table 1. Context Experiment 1 set-up."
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
            caption="Table 2. Context Experiment 1 results on the 46 pairs. M2 ran locally, so its cost is counted in requests, tokens and hours."
            headers={["Arm", "Resolved", "Requests", "Tokens", "Hours"]}
            rows={[
              ["M1 alone", "0", "746 ($1.95 in the public runs)", "—", "—"],
              ["M2 alone (cold restart)", "19 (41.3%)", "4,286", "155.8M", "25.1"],
              ["M2 with summary", "19 (41.3%)", "3,493", "127.3M", "19.5"],
              ["Change", "0", "−18.5%", "−18.2%", "−22.4%"],
            ]}
            highlight={(row) => row[0] === "M2 with summary"}
          />
          <SummaryPilotFigure />
          <p>
            The summary left the number resolved unchanged and cut M2’s
            requests by 18.5%. Task by task it was cheaper on 26 and dearer
            on 20 (p = 0.46), so the saving is an average, not something
            every task shows.
          </p>
        </PaperSubsection>

        <PaperSubsection id="ctx2" number="2.2" title="Context Experiment 2: Where the savings come from">
          <p>
            <strong>Motivation.</strong> The same 46 pairs, split by
            outcome, to see which tasks the saving comes from. This is an
            exploratory reading of Experiment 1’s data, not a new run.
          </p>
          <PaperTable
            id="t-ctx2-results"
            caption="Table 3. Context Experiment 2: resolved · requests, by how the two M2 arms ended."
            headers={["Group", "Pairs", "M1 alone", "M2 alone", "M2 with summary", "Change in requests", "Cheaper, dearer"]}
            rows={[
              ["Both arms resolved", "15", "0 · 250", "15 · 1,369", "15 · 1,163", "−15%", "6, 9"],
              ["Neither arm resolved", "23", "0 · 372", "0 · 2,206", "0 · 1,649", "−25%", "17, 6"],
              ["Only one arm resolved", "8", "0 · 124", "4 · 711", "4 · 681", "−4%", "3, 5"],
              ["All", "46", "0 · 746", "19 · 4,286", "19 · 3,493", "−18.5%", "26, 20"],
            ]}
          />
          <SavingsByGroupFigure />
          <p>
            Most of the saving is on tasks neither arm resolved: with the
            summary M2 gave up sooner (17 cheaper, 6 dearer; p = 0.035,
            exploratory). On four tasks M2 with the summary rebuilt M1’s
            failed patch, which is the risk of telling M2 what M1 did.
          </p>
        </PaperSubsection>

        <PaperSubsection
          id="ctx3"
          number="2.3"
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
            caption="Table 4. Context Experiment 3 set-up."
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
            caption="Table 5. Context Experiment 3, final. Each row compares two arms on the pairs both have graded."
            headers={["From → to", "Pairs", "Resolved", "Requests"]}
            rows={[
              ["M2 alone → standard summary", "46", "19 → 19", "4,286 → 3,493"],
              ["M2 alone → suspect summary", "46", "19 → 20", "4,286 → 3,815"],
              ["M2 alone → working tree + summary", "40", "14 → 19", "3,801 → 4,244"],
              ["Standard summary → suspect summary", "48", "20 → 22", "3,786 → 4,012"],
              ["Suspect summary → working tree + summary", "42", "17 → 21", "3,636 → 4,486"],
            ]}
          />
          <SelectiveSummariesFigure />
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

        <PaperSubsection id="ctx4" number="2.4" title="Context Experiment 4: Live state-preserving handover">
          <p>
            <strong>Motivation.</strong> The public runs hold no handover:
            M2 always starts fresh. To give{" "}
            <Link href={`${PPO}#ppo5`}>PPO Experiment 5</Link> an action that
            passes M1’s state on, we ran the handover live and recorded the
            outcomes in a table.
          </p>
          <PaperTable
            id="t-ctx4-setup"
            caption="Table 6. Context Experiment 4 set-up."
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
            caption="Table 7. Context Experiment 4 results on the 83 tasks."
            headers={["Arm", "Resolved", "Cost"]}
            rows={[
              ["M1 alone", "22", "$2.88"],
              ["M2 alone (cold restart)", "41", "$2.24"],
              ["Handover after 5 commands", "36", "$2.81"],
              ["Handover after 10 commands", "39", "$3.49"],
              ["Handover at the end", "36", "$5.52"],
            ]}
          />
          <HandoverArmsFigure />
          <PaperTable
            id="t-ctx4-pairs"
            caption="Table 8. Handover against cold restart on the tasks that have both runs."
            headers={["Checkpoint", "Pairs", "Both resolved", "Restart only", "Handover only", "Neither"]}
            rows={[
              ["After 5 commands", "71", "27", "7", "4", "33"],
              ["After 10 commands", "47", "19", "3", "4", "21"],
              ["At the end", "74", "30", "6", "6", "32"],
            ]}
          />
          <HandoverPairsFigure />
          <p>
            Handover and cold restart resolved nearly the same tasks, and
            the tasks on which they differ split close to evenly. A
            simulation in which handover has no effect gives differences
            this large, so no effect of handover is shown. Handover costs
            more because M1’s spending up to the checkpoint is kept.
          </p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="reading" number="3" title="Reading">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>A summary saves work, not tasks.</strong> M2 resolved 19
            of 46 with and without it and made 18.5% fewer requests. Most of
            the saving is M2 giving up sooner on tasks neither arm resolved.
          </li>
          <li>
            <strong>Telling M2 what M1 did has a risk.</strong> On four tasks
            M2 with the summary rebuilt M1’s failed patch.
          </li>
          <li>
            <strong>M1’s files make M2 work longer.</strong> The working tree
            resolved 5 more tasks net, one short of the line fixed in advance,
            and used more requests on 29 of 40 tasks than the suspect summary
            alone.
          </li>
          <li>
            <strong>No effect of a live handover is shown.</strong> Handover
            and cold restart resolved nearly the same tasks, and handover
            costs more because M1’s spending is kept.
          </li>
        </ul>
        <p>
          <Link href={EXPERIMENT_7}>PPO Experiment 7</Link> takes this up: its
          pilot measures whether an intervention changes what happens next by
          more than two identical runs differ.
        </p>
      </PaperSection>

      <PaperSection id="limits" number="4" title="Limits">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            The experiments are small: 46 pairs with a local M2, 40 to 48
            pairs for the two newer arms, and 83 live tasks on a pair in which
            M1 costs more than M2.
          </li>
          <li>
            One run per task and arm. Run-to-run noise is not measured, and in
            Context Experiment 4 it is as large as the effect looked for.
          </li>
          <li>
            Context Experiment 2 is an exploratory reading of Experiment 1’s
            data, not a new run.
          </li>
          <li>
            The 18.5% cut in requests was measured with a local M2. Whether it
            carries over to a hosted M2’s cost was not tested.
          </li>
          <li>
            SWE-bench Verified and its fixes are public, so a model may
            recognise a task.
          </li>
        </ul>
      </PaperSection>

      <PaperSection id="notes" number="5" title="Notes">
        <p>
          Code, protocols, configs and the per-stage reports are in the{" "}
          <code>hecate-router</code> repository under{" "}
          <code>docs/tasks/task-015-*</code>. Each protocol and config was
          fixed and hashed before its run. Protocols and analysis were drafted
          with Claude; the decisions are Scott’s.
        </p>
      </PaperSection>

      <PaperReferences items={[...references]} />
    </PaperShell>
  );
}
