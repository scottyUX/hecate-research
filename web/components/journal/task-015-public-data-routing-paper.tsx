import Link from "next/link";

import {
  PaperAbstract,
  PaperCite,
  PaperReferences,
  PaperSection,
  PaperShell,
  type PaperTocItem,
} from "@/components/paper/paper-shell";
import { PaperTable } from "@/components/paper/paper-table";
import { requireJournalPage } from "@/lib/auth";

const SLUG = "2026-12-02-task-015-public-data-routing";

const toc: PaperTocItem[] = [
  { href: "#question", label: "Question" },
  { href: "#setting", label: "Setting" },
  { href: "#stage0", label: "Stage 0: reproduction" },
  { href: "#stage1", label: "Stage 1: first PPO" },
  { href: "#stage2", label: "Stage 2: more episodes" },
  { href: "#stage3", label: "Stage 3: a model reads the episode" },
  { href: "#stage4", label: "Stage 4: trajectory text" },
  { href: "#stage5", label: "Stage 5: note pilot (stopped early)" },
  { href: "#reading", label: "Reading" },
  { href: "#limits", label: "Limits" },
  { href: "#next", label: "Next" },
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
    text: "mini-SWE-agent 1.7.0, the agent that produced the public trajectories.",
  },
  {
    id: 3,
    href: "https://arxiv.org/abs/2510.02453",
    text: "Asawa, P., Zhu, A., O’Neill, A., Zaharia, M., Dimakis, A. G., and Gonzalez, J. E. (2026). How to Train Your Advisor: Steering Black-Box LLMs with Advisor Models. arXiv:2510.02453.",
  },
] as const;

export async function Task015PublicDataRoutingPaper() {
  await requireJournalPage(`/journal/${SLUG}`);

  return (
    <PaperShell
      title="Routing GPT-5 Mini to Gemini 3 Flash on public data: what five offline experiments found"
      authors={
        <>
          Scott Davis · <Link href="/">Hecate Lab</Link>
        </>
      }
      affiliations="SWE-bench Verified · 500 public episodes per model · offline, no paid calls · 1–2 December 2026"
      date="December 2, 2026"
      subjects={[
        "Software Engineering (cs.SE)",
        "Machine Learning (cs.LG)",
        "Artificial Intelligence (cs.AI)",
      ]}
      updated="2026-12-02"
      tags="task-015 · router · ppo · failure classifier · gpt-5-mini · gemini-3-flash · public trajectories"
      toc={toc}
    >
      <PaperAbstract>
        <p>
          We asked whether a router can be trained from public SWE-bench
          Verified runs alone: GPT-5 Mini as the cheap model, Gemini 3 Flash
          as the strong one, with the router deciding after Mini finishes
          whether to run Flash from the start. Every experiment here is
          offline. No paid model call was made.
        </p>
        <p>
          The answer so far is that the public data support a simple failure
          classifier and nothing better. Twelve counts taken from Mini’s
          episode rank its failures at about 0.70 (0.5 is chance). A PPO
          policy on the same inputs made the same choices as the classifier.
          Four times as many training episodes did not move the score, and
          neither did the words of the trajectory. Two open-weight models that
          read each episode scored 0.677 and 0.650; neither passed the rule
          set in advance for adding to the counts.
          Nothing tested reliably predicts the second half of the problem: whether Flash would
          solve a task that Mini failed.
        </p>
        <p>
          The policies trained here are for a public-data simulator with one
          decision per task. Hecate still has no trained routing policy for
          its own harness.
        </p>
      </PaperAbstract>

      <PaperSection id="question" number="1" title="Question">
        <p>
          Before paying for our own episodes, we wanted to know how far the
          free ones go. The public leaderboard publishes, for several models,
          whether each of the 500 Verified tasks was solved, what it cost, and
          for most of them the full trajectory
          <PaperCite n={1} />. That is enough to simulate a cascade: run the
          cheap model, look at what it did, and decide whether to pay for the
          strong one.
        </p>
        <p>
          Three decisions were made before stage 0. The strong model is Gemini
          3 Flash, because its gap over Mini is 16 points; GPT-5’s is 5. The
          strong model always starts fresh, with no handoff of Mini’s context,
          because no public data show what a handoff does. The inputs are the
          twelve counts an earlier study had used.
        </p>
      </PaperSection>

      <PaperSection id="setting" number="2" title="Setting">
        <PaperTable
          id="table-setting"
          caption="Table 1. The two models on all 500 Verified tasks, from the public runs."
          headers={["Model", "Role", "Solved", "Mean cost per task"]}
          rows={[
            ["GPT-5 Mini", "Cheap model, runs first", "299 (59.8%)", "$0.036"],
            ["Gemini 3 Flash", "Strong model, runs on escalation", "379 (75.8%)", "$0.356"],
          ]}
        />
        <p>
          The episodes come from mini-SWE-agent
          <PaperCite n={2} />, which runs one shell command per model reply.
          Gemini 3 Flash has results but no public trajectories, so nothing
          about how it fails can be learned here.
        </p>
        <p>
          <strong>The score.</strong> Each method gives every Mini episode a
          number meant to be higher when the episode failed. The score is the
          share of (failed, solved) pairs in which the failed episode has the
          higher number, counting only pairs from the same repository so that
          a harder repository cannot pass for a signal. 0.5 is chance and 1.0
          is perfect.
        </p>
        <p>
          <strong>The test set.</strong> The 45 tasks of our SWE-bench-45 set
          are kept out of training everywhere. From stage 2 on, they are kept
          out of scoring too, which leaves 455 tasks, 166 of them Mini
          failures.
        </p>
        <p>
          <strong>Rules fixed in advance.</strong> From stage 1 on, each stage
          has a protocol and a config written and hashed before its run, with
          the rule for reading the result in it.
        </p>
      </PaperSection>

      <PaperSection id="stage0" number="3" title="Stage 0: reproduction">
        <p>
          The earlier study’s numbers were reproduced from code now in the
          repository. All 6,000 input values matched the saved ones.
        </p>
        <PaperTable
          id="table-stage0"
          caption="Table 2. Stage 0 on the 260 held-out tasks. Saving is against running Gemini 3 Flash alone on every task."
          headers={["Rule", "Solved of 260", "Saving"]}
          rows={[
            ["Mini alone", "161 (61.9%)", "—"],
            ["Flash alone", "200 (76.9%)", "0%"],
            ["Classifier sends 3 tasks in 10 to Flash", "182 (70.0%)", "53.7%"],
            ["3 in 10 picked at random", "172.7 expected (66.4%)", "—"],
            ["Classifier sends 5 tasks in 10 to Flash", "191 (73.5%)", "34.2%"],
          ]}
          highlight={(row) => row[0].startsWith("Classifier sends 3")}
        />
        <p>
          The classifier scored 0.670 on the held-out half. Six of the twelve
          inputs carry signal on their own, and all six track how long the
          episode ran: commands run, cost, edits, checks, patch size. The
          other six are near chance. Among Mini’s failures, no input predicts
          whether Flash solves the task (0.50).
        </p>
        <p>
          One correction was made on the way. The first run charged Mini’s
          cost to the “Flash alone” baseline, which overstated savings by 4 to
          6 points. It was fixed and rerun before any number was used.
        </p>
      </PaperSection>

      <PaperSection id="stage1" number="4" title="Stage 1: first PPO">
        <p>
          A small PPO policy read the same twelve inputs and chose once per
          task: keep Mini’s answer, or run Flash. Reward was 1 for a solved
          task minus a cost weight times the cost, in units of Flash’s mean
          cost. Three seeds and two cost weights were trained in 18 seconds
          on a CPU.
        </p>
        <PaperTable
          id="table-stage1"
          caption="Table 3. Stage 1 at the primary cost weight (0.25), 260 held-out tasks. “Classifier, same count” escalates as many tasks as the policy did."
          headers={["Seed", "PPO escalated", "PPO reward", "Classifier, same count", "Difference"]}
          rows={[
            ["0", "6", "0.608", "0.608", "0.000"],
            ["1", "5", "0.609", "0.609", "0.000"],
            ["2", "3", "0.599", "0.602", "−0.003"],
          ]}
        />
        <p>
          <strong>No win.</strong> The rule needed PPO above the classifier on
          all three seeds. On two seeds it escalated exactly the tasks the
          classifier ranks highest. At the lower cost weight (0.1) it was
          slightly below the classifier on all three seeds, with every
          interval including zero.
        </p>
        <p>
          The cost weight decided the policy more than the learning did. At
          0.25 the best rule escalates 6 tasks of 260; at 0.1 it escalates
          about three in four. A router that sees the outcomes would reach
          0.733 at the primary weight, against 0.608 for the classifier.
        </p>
      </PaperSection>

      <PaperSection id="stage2" number="5" title="Stage 2: more episodes">
        <p>
          Two questions: does training on four models’ episodes help, and how
          stable is the score? The classifier was cross-validated with five
          folds and ten repeats on the 455 tasks.
        </p>
        <PaperTable
          id="table-stage2"
          caption="Table 4. Stage 2. Every scored episode is Mini’s. Routing sends the 136 highest-scored tasks (30%) to Flash."
          headers={["Trained on", "Episodes per fit", "Score, mean of 10", "Solved at 30%", "Repeats above Mini-only"]}
          rows={[
            ["Mini only", "364", "0.704", "326.3", "—"],
            ["Four models, one scaling", "about 1,455", "0.686", "325.4", "0 of 10"],
            ["Four models, each scaled", "about 1,455", "0.707", "322.7", "7 of 10"],
            ["The three other models", "about 1,091", "0.685", "321.7", "0 of 10"],
            ["Commands run, no training", "0", "0.700", "316", ""],
            ["Episode cost, no training", "0", "0.698", "318", ""],
          ]}
          highlight={(row) => row[0] === "Mini only"}
        />
        <p>
          <strong>More data: not shown</strong> (7 of 10 repeats; the rule
          needed 9).{" "}
          <strong>Classifier better than counting commands: not shown</strong>{" "}
          (6 of 10). The score is about 0.70 whatever the training set. A
          classifier that never saw a Mini outcome scores 0.685, so the
          signal is the same across models: long, expensive episodes fail.
        </p>
        <p>
          The single split of stage 0 understated the score. Across ten
          repeats the same classifier ranges from 0.683 to 0.726.
        </p>
      </PaperSection>

      <PaperSection id="stage3" number="6" title="Stage 3: a model reads the episode">
        <p>
          The untried idea after stage 2 was to have a language model read
          the episode for meaning. For each of Mini’s 500 episodes a rater
          was shown the issue, every command with its output, and the final
          patch, and answered with a chance of failure from 0 to 100. It
          never saw the grade. Two raters were run and scored
          separately, both served free by NRP: <code>gpt-oss-120b</code> and
          Gemma 4 31B.
        </p>
        <PaperTable
          id="table-stage3"
          caption="Table 5. Stage 3, two raters, 455 tasks. gpt-oss-120b rated all 500 episodes. Gemma 4 31B gave no usable number for 6, 5 of them among the 455; its rating-alone, routing-on-rating and rescue figures are on the 450 it rated."
          headers={["Measure", "gpt-oss-120b", "Gemma 4 31B", "Comparison"]}
          rows={[
            ["Rating alone, score", "0.677", "0.650", "Commands run 0.700; twelve-count classifier 0.704"],
            ["Twelve counts plus the rating", "0.695; above the twelve in 0 of 10 repeats", "0.712; above in 8 of 10", "Twelve alone 0.704; the rule needs 9 of 10"],
            ["Routing on the rating, 30% to Flash", "313 of 455 solved, 57.2% saving", "322 of 450 solved, 57.4% saving", "On 455: random 310.8, 60.4%; commands 316, 54.7%"],
            ["Routing on twelve plus rating, 30%", "323.0 solved, 55.4% saving", "330.7 solved, 55.5% saving", "Twelve alone 326.3, 54.8%"],
            ["Rescue, on Mini’s failures", "0.489", "0.566", "Chance is 0.5; exploratory, no shuffle test"],
          ]}
          highlight={(row) => row[0].startsWith("Rating alone")}
        />
        <p>
          <strong>A signal, but no better than counting commands.</strong>{" "}
          That is the band fixed in advance for a score between 0.60 and
          0.70. The rating is not chance: none of 2,000 label shuffles
          reached it. That holds for both raters. Each sits under the command count.
        </p>
        <p>
          <strong>Neither rater passed the rule for adding to the counts.</strong>{" "}
          The rule needed the twelve counts plus the rating to beat the
          twelve alone in 9 of 10 repeats. <code>gpt-oss-120b</code> got 0.
          Gemma got 8, with a mean gain of 0.007 and better routing on both
          solved tasks and saving. Gemma’s rescue score of 0.566 is the
          first above 0.55 in this task. Both come from one run, the rescue
          score has no shuffle test, and two raters with several measures
          each give several chances for one to look good. They are a reason
          to test again on fresh episodes, not a finding.
        </p>
        <p>
          Both raters used few values. 270 of the 500{" "}
          <code>gpt-oss-120b</code> ratings are 15, 20 or 30; Gemma gave 0
          to 301 episodes and 100 to 58. A rating with that many ties cannot
          rank finely.
        </p>
        <p>
          <strong>What did not go to plan.</strong> The rater changed twice.
          The planned local model needed about 7.5 hours on the Spark and
          was stopped at 5 episodes; the same model on the Nautilus cluster
          waited two hours for GPUs and never started. Of NRP’s hosted
          models, the planned second rater never answered a real episode and
          was replaced by Gemma 4 31B, a smaller model, before anything was
          scored. A network outage failed 51 requests to the first rater
          and 31 to the second, which were re-sent under a rule written
          beforehand. Two early looks at partial scores were taken
          on request (0.628 on the first 306 tasks); no choice in the run
          depended on them.
        </p>
      </PaperSection>

      <PaperSection id="stage4" number="7" title="Stage 4: trajectory text">
        <p>
          A classifier and a PPO policy were trained on the words of the
          trajectory: the issue, commands, outputs, the agent’s messages and
          the patch, as words and neighbouring word pairs.
        </p>
        <PaperTable
          id="table-stage4"
          caption="Table 6. Stage 4 classifiers, 455 tasks, mean of 10 repeats."
          headers={["Trained on", "Score", "Repeats above the counts"]}
          rows={[
            ["The twelve counts, Mini", "0.704", "—"],
            ["Raw words, four models", "0.664", "0 of 10"],
            ["Text summary, four models", "0.643", "0 of 10"],
            ["Counts and text, Mini", "0.691", "2 of 10"],
            ["Text of the issue alone", "0.497", "0 of 10"],
          ]}
        />
        <p>
          Words carry some signal and less than the counts, and add nothing
          to them. The issue text alone says nothing about failure. On Mini’s
          failures the text scores 0.524 for “Flash solved it”, under the
          0.55 line set in advance. PPO did not beat the classifier on any
          input set at the primary cost weight.
        </p>
      </PaperSection>

      <PaperSection id="stage5" number="8" title="Stage 5: note pilot (stopped early)">
        <p>
          A different question, on our own harness: when a first model has
          tried a task and failed, does a short note about that attempt help
          a second model? The first attempt is Mini’s public episode. The
          second model is a local Qwen3.6-35B on the lab’s DGX Spark, run
          once with the issue alone and once with the note added, on 52 tasks
          Mini failed. The idea follows the advisor work of Asawa et al.
          <PaperCite n={3} />
        </p>
        <PaperTable
          id="table-stage5"
          caption="Table 7. Note pilot: the 15 tasks with both arms graded, of 52 planned. The run was stopped on 2 December after 38 of 104 episodes."
          headers={["Arm", "Solved of 15", "Mean model requests", "Hit the 200-request limit"]}
          rows={[
            ["Issue alone", "6", "102", "2"],
            ["Issue and note", "5", "79", "0"],
          ]}
        />
        <p>
          Four tasks were solved in both arms and eight in neither. The note
          lost two tasks the plain run solved and gained one it missed. With
          15 pairs this is not a difference. The requests counted are the
          second model’s only. The run was stopped before it finished, so
          this is a partial result and not a test of the idea.
        </p>
      </PaperSection>

      <PaperSection id="reading" number="9" title="Reading">
        <ol className="list-decimal space-y-2 pl-6">
          <li>
            <strong>The usable signal is episode length.</strong> Counting
            Mini’s commands ranks its failures at 0.70. A trained classifier,
            PPO, four times the data and the trajectory’s words all land at
            or below that.
          </li>
          <li>
            <strong>PPO adds nothing in this setting.</strong> With one
            decision per task and the same inputs, it learns the classifier’s
            ordering. The classifier is the router for this setting.
          </li>
          <li>
            <strong>Half the problem is untouched.</strong> About half of
            Mini’s failures are tasks Flash fails too. Nothing here predicts
            which, and that is most of the gap to a perfect router.
          </li>
          <li>
            <strong>The routing gain is small.</strong> Sending 30% of tasks
            to Flash by classifier solves about 10 to 15 more tasks in 455
            than picking the same number at random, and costs more than
            random, because the tasks it picks are the ones Flash finds
            expensive.
          </li>
          <li>
            <strong>Reading the episode does not get past its length.</strong>{" "}
            Words (stage 4) and two models’ judgement (stage 3) all score
            under the command count. One rater came one repeat short of
            adding to the counts. An earlier patch review by a stronger
            model scored 0.56.
          </li>
        </ol>
      </PaperSection>

      <PaperSection id="limits" number="10" title="Limits">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            One public run per task and model. Mini’s outcome flips on about
            one task in six between runs, and that noise is not measured
            here.
          </li>
          <li>
            The episodes come from mini-SWE-agent, not from Hecate’s own
            harness, and the decision is made only after Mini finishes.
          </li>
          <li>
            No trajectories for Gemini 3 Flash, and no data on handing Mini’s
            context to it.
          </li>
          <li>
            SWE-bench Verified and its fixes are public, so any model that
            reads an episode may recognise the task.
          </li>
        </ul>
      </PaperSection>

      <PaperSection id="next" number="11" title="Next">
        <p>
          Stop training policies on these twelve inputs. What is left to try
          needs information the public episodes do not hold: a check that
          runs the patch, which needs task environments; our own episodes
          with per-step telemetry, so that a decision can be made before the
          cheap model finishes; and evidence on rescue, which needs strong
          model runs we control. The note pilot was a first step in that
          direction and would need to be completed to say anything.
        </p>
      </PaperSection>

      <PaperSection id="notes" number="12" title="Notes">
        <p>
          Code, protocols, configs and the per-stage reports are in the{" "}
          <code>hecate-router</code> repository under{" "}
          <code>docs/tasks/task-015-*</code>. Stages 0, 1, 2 and 4 ran on the
          DGX Spark’s CPU in under 25 minutes in total. Stage 3 ran against NRP’s hosted models at no cost. Stages 4
          and 5 were designed and run in a parallel session. Protocols and
          analysis were drafted with Claude and the decisions marked above
          are Scott’s.
        </p>
      </PaperSection>

      <PaperReferences items={[...references]} />
    </PaperShell>
  );
}
