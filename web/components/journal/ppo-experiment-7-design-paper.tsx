import Link from "next/link";
import type { ReactNode } from "react";

import {
  DecisionGateDiagram,
  Figure1,
  Figure2,
  Figure3,
  Figure4,
  Figure5,
  Figure6,
  Figure7,
  Figure8,
  Figure9,
  Figure10,
  Figure11,
  TrainingDiagram,
  VariabilityDiagram,
} from "@/components/journal/ppo-experiment-7-figures";
import {
  PaperAbstract,
  PaperCallout,
  PaperSection,
  PaperShell,
  PaperSubsection,
  type PaperTocItem,
} from "@/components/paper/paper-shell";
import { PaperTable } from "@/components/paper/paper-table";
import { requireJournalPage } from "@/lib/auth";

const SLUG = "2026-12-07-ppo-experiment-7-intervention-dependent-rl";
const EXPERIMENTS = "/journal/2026-12-07-task-015-ppo-and-context-experiments";

const toc: PaperTocItem[] = [
  { href: "#motivation", label: "Research motivation" },
  { href: "#limitations", label: "Limitations of the existing PPO experiments" },
  { href: "#architecture", label: "Overall experimental architecture" },
  { href: "#exp-7a", label: "Experiment 7A — Intervention-effect pilot" },
  { href: "#reconstruction", label: "Checkpoint reconstruction" },
  { href: "#arms", label: "Intervention arms" },
  { href: "#measurement", label: "Measurement, analysis and decision gate" },
  { href: "#exp-7b", label: "Experiment 7B — Branching execution environment" },
  { href: "#compute", label: "Computational requirements" },
  { href: "#exp-7c", label: "Experiment 7C — Sequential reinforcement learning" },
  { href: "#evaluation", label: "Comparative policy evaluation" },
  { href: "#live", label: "Held-out live evaluation" },
  { href: "#fronts", label: "The three Hecate research fronts" },
  { href: "#novelty", label: "Research novelty and contribution" },
  { href: "#milestones", label: "Advancement milestones" },
  { href: "#decisions", label: "Decisions required before execution" },
  { href: "#conclusion", label: "Conclusion" },
];

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1 pl-6">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

function Numbered({ items }: { items: string[] }) {
  return (
    <ol className="list-decimal space-y-1 pl-6">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ol>
  );
}

function Formula({ children }: { children: ReactNode }) {
  return <p className="text-center font-serif text-[1.1rem] font-medium">{children}</p>;
}

export async function PpoExperiment7DesignPaper() {
  await requireJournalPage(`/journal/${SLUG}`);

  return (
    <PaperShell
      title="PPO Experiment 7: Intervention-Dependent Reinforcement Learning for Coding-Agent Control"
      authors={
        <>
          Scott Davis · <Link href="/">Hecate Lab</Link>
        </>
      }
      affiliations="UC Santa Cruz — Computer Science and Engineering · PhD Research · Research Design and Experimental Roadmap"
      date="December 7, 2026"
      subjects={[
        "Machine Learning (cs.LG)",
        "Software Engineering (cs.SE)",
        "Artificial Intelligence (cs.AI)",
      ]}
      updated="2026-12-07"
      tags="task-015 · ppo · reinforcement learning · intervention · advise · escalate · branching environment · research design"
      toc={toc}
    >
      <PaperAbstract>
        <p>
          The six completed PPO experiments reveal limitations in treating coding-agent control
          primarily as selection among fixed recorded trajectories. Experiment 7 introduces a
          staged investigation of intervention-dependent execution: 7A establishes intervention
          effects, 7B constructs an environment with action-dependent successor states, 7C
          evaluates whether reinforcement learning provides measurable benefits over simpler
          sequential decision policies, and live validation establishes whether learned policies
          generalize beyond the collected branching environment.
        </p>
      </PaperAbstract>

      <PaperCallout label="Status">
        <p>
          Proposed experimental design. Advancement: January 14, 2027. Nothing in this document has
          been run. The completed experiments it builds on are reported in{" "}
          <Link href={EXPERIMENTS}>Six PPO experiments and four context experiments</Link>.
        </p>
      </PaperCallout>

      <PaperSection id="motivation" number="1" title="Research Motivation">
        <p>
          The first six PPO experiments investigated reinforcement learning across progressively
          more complex coding-agent routing environments.
        </p>
        <p>
          Although these experiments demonstrated that learned policies can make cost-aware
          decisions, they did not establish consistent superiority over simpler decision-making
          approaches.
        </p>
        <p>
          The fundamental limitation is that the existing environments primarily replay previously
          recorded coding-agent executions. Controller actions select recorded trajectories or
          outcomes rather than generating alternative execution trajectories.
        </p>
        <p>
          Even Experiment 5, which incorporates actual handover experiments, trains its policy
          using a recorded outcome table.
        </p>
        <p>
          This motivates a transition from{" "}
          <strong>trajectory selection to intervention-dependent adaptive control</strong>.
        </p>
        <PaperCallout label="Central research question">
          <p>
            Under what conditions does intervention-dependent execution create a measurable
            advantage for learned sequential control over simpler decision policies?
          </p>
        </PaperCallout>
        <PaperTable
          id="tab-evidence"
          caption="Supporting evidence."
          headers={["Observation", "Experimental evidence"]}
          rows={[
            ["Planning remains competitive", "Experiment 4 corrected rerun: planning 354.7 resolutions, PPO 351.0"],
            [
              "Budget dependencies are insufficient to establish superiority",
              "Experiment 6: pacing 13.34, planning 13.46, PPO 13.50",
            ],
            [
              "Stronger observations alone do not establish PPO superiority",
              "At planted-signal AUROC 0.95, planning reward 0.718, PPO 0.713",
            ],
            [
              "Execution is stochastic",
              "Approximately one in six tasks changes resolution outcome between identical runs",
            ],
            ["Model-pair selection matters", "Experiment 5 used a pair where M2 was empirically cheaper and stronger"],
          ]}
        />
        <p>
          These findings motivate redesigning the environment rather than simply increasing PPO
          training iterations.
        </p>
      </PaperSection>

      <PaperSection id="limitations" number="2" title="Limitations of the Existing PPO Experiments">
        <PaperTable
          id="tab-limitations"
          caption="The six PPO experiments and the limitation of each."
          headers={["Experiment", "Decision formulation", "Fundamental limitation"]}
          rows={[
            ["PPO 1", "Terminal binary routing", "Single decision"],
            ["PPO 2", "Multi-model routing", "Selection among recorded attempts"],
            ["PPO 3", "Task-stream allocation", "Fixed coding outcomes"],
            ["PPO 4", "Checkpoint routing", "Optimal stopping along recorded trajectories"],
            [
              "PPO 5",
              "Context-aware routing",
              "Fixed intervention outcome table, stochastic noise and dominated model pair",
            ],
            ["PPO 6", "Hard-budget sessions", "Budget-dependent transitions, but fixed coding outcomes"],
          ]}
        />
        <p>
          Experiments 3 and 6 contain legitimate sequential dependencies through shared budgets.
          However, these dependencies do not substantially alter the underlying coding-agent
          execution trajectories.
        </p>
        <Figure1 />
      </PaperSection>

      <PaperSection id="architecture" number="3" title="Overall Experimental Architecture">
        <p>Experiment 7 consists of three sequential research phases followed by live validation.</p>
        <PaperTable
          id="tab-phases"
          caption="Phases of Experiment 7."
          headers={["Phase", "Objective", "Deliverable"]}
          rows={[
            ["7A", "Establish intervention effects beyond stochastic variation", "Intervention-effect dataset"],
            ["7B", "Capture intervention-dependent sequential transitions", "Branching execution environment"],
            ["7C", "Evaluate learned sequential control", "Comparative policy results"],
            ["Live validation", "Evaluate generalization to unseen tasks", "End-to-end empirical evidence"],
          ]}
        />
        <Figure2 />
        <p>
          Experiment 7A is not itself a full sequential reinforcement learning experiment. It
          establishes the empirical foundation for subsequent sequential learning.
        </p>
      </PaperSection>

      <PaperSection id="exp-7a" number="4" title="Experiment 7A — Intervention-Effect Pilot">
        <PaperSubsection id="exp-7a-objectives" number="4.1" title="Research objectives">
          <p>
            Determine whether CONTINUE, ADVISE and ESCALATE produce distinguishable execution
            behavior, resolution outcomes and economic consequences.
          </p>
          <p>Three distinct effects will be investigated:</p>
          <Bullets
            items={[
              <>
                <strong>Behavioral effect:</strong> Does the intervention change subsequent
                execution?
              </>,
              <>
                <strong>Resolution effect:</strong> Does the intervention improve or damage task
                resolution?
              </>,
              <>
                <strong>Economic effect:</strong> Does the intervention improve the cost–quality
                trade-off?
              </>,
            ]}
          />
          <p>Behavioral divergence does not automatically imply improved resolution.</p>
        </PaperSubsection>

        <PaperSubsection id="exp-7a-config" number="4.2" title="Experimental configuration">
          <PaperTable
            id="tab-7a-config"
            caption="Configuration of Experiment 7A."
            headers={["Parameter", "Configuration"]}
            rows={[
              ["Benchmark", "SWE-bench Verified"],
              ["M1", "GPT-5 Mini"],
              ["M2", "Gemini 3 Flash"],
              ["Tasks", "30"],
              ["Intervention checkpoint", "After 10 commands"],
              ["Intervention arms", "3"],
              ["Repeats per arm", "2"],
              ["Total post-checkpoint rollouts", "180"],
              ["Advice length", "Maximum 200 words"],
              ["Hosted expenditure cap", "$50"],
              ["Reserved evaluation set", "SWE-bench-45"],
            ]}
          />
          <p>The proposed expenditure cap requires approval before execution.</p>
        </PaperSubsection>

        <PaperSubsection id="exp-7a-tasks" number="4.3" title="Task selection">
          <p>
            Thirty development tasks will be selected using historical paired execution outcomes.
          </p>
          <PaperTable
            id="tab-strata"
            caption="Task strata."
            headers={["Stratum", "Historical M1 outcome", "Historical M2 outcome", "Tasks"]}
            rows={[
              ["Potentially rescuable", "Failure", "Success", "10"],
              ["Difficult", "Failure", "Failure", "10"],
              ["M1-solvable", "Success", "Unrestricted", "10"],
            ]}
          />
          <Figure3 />
          <p>
            Historical resolution labels are used for stratified sampling, not as controller
            inputs.
          </p>
          <p>
            Because this sample is deliberately stratified, aggregate pilot results should not be
            interpreted directly as population-wide SWE-bench resolution estimates.
          </p>
          <p>
            Checkpoint eligibility and the handling of tasks terminating before command 10 must be
            defined before data collection.
          </p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="reconstruction" number="5" title="Checkpoint Reconstruction">
        <p>
          All intervention arms must originate from equivalent pre-intervention execution
          conditions.
        </p>
        <p>
          Replaying recorded repository commands is necessary but does not fully reconstruct the
          coding-agent state.
        </p>
        <PaperSubsection id="state-components" number="5.1" title="Required state components">
          <PaperTable
            id="tab-state"
            caption="Components of the state at a checkpoint."
            headers={["Component", "Description"]}
            rows={[
              ["Repository working tree", "Modified files and current patch"],
              ["Conversation history", "Messages accessible to the coding model"],
              ["Execution history", "Previous tool calls, commands and outputs"],
              ["Model configuration", "Model version and inference parameters"],
              ["Harness configuration", "System prompt, tools and execution environment"],
              ["Accumulated cost", "Resources consumed before intervention"],
              ["Remaining budget", "Available commands, tokens and other limits"],
              ["Environment state", "Relevant filesystem and runtime conditions"],
            ]}
          />
          <Figure4 />
          <p>
            Exact reconstruction of hidden provider state, such as internal reasoning or KV-cache
            contents, may not be possible through hosted APIs. These limitations must be
            documented.
          </p>
          <p>
            The ESCALATE arm deliberately discards the reconstructed working tree and conversation
            context when initiating its cold restart.
          </p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="arms" number="6" title="Intervention Arms">
        <PaperSubsection id="arm-continue" number="6.1" title="CONTINUE">
          <p>
            The original model resumes execution from the restored checkpoint without receiving
            advice.
          </p>
          <p>Purpose:</p>
          <Bullets
            items={[
              "Establish baseline downstream behavior.",
              "Estimate ordinary execution stochasticity.",
              "Provide the primary comparison for the ADVISE arm.",
            ]}
          />
          <p>Two independent downstream executions are collected.</p>
        </PaperSubsection>

        <PaperSubsection id="arm-advise" number="6.2" title="ADVISE">
          <p>M2 receives the issue description and M1’s execution history up to the checkpoint.</p>
          <p>M2 generates a bounded natural-language intervention:</p>
          <Bullets
            items={[
              "Maximum 200 words.",
              "No direct patch.",
              "No repository modifications.",
              "Advice prompt fixed before experimentation.",
            ]}
          />
          <p>M1 receives this advice and continues execution.</p>
          <p>
            For the initial pilot, one advice message is generated per checkpoint and reused for
            the two downstream executions. This isolates downstream execution variability
            conditional on fixed advice.
          </p>
          <p>Advisor-generation variability can be investigated separately.</p>
        </PaperSubsection>

        <PaperSubsection id="arm-escalate" number="6.3" title="ESCALATE">
          <p>M2 restarts execution from the original issue and clean repository.</p>
          <p>
            The accumulated cost of the preceding M1 attempt remains included in total system
            cost.
          </p>
          <p>Two independent M2 executions are collected.</p>
          <p>
            This action does not preserve M1’s working tree or conversation history.
            State-preserving escalation is a possible subsequent experimental extension.
          </p>
          <Figure5 />
        </PaperSubsection>
      </PaperSection>

      <PaperSection
        id="measurement"
        number="7"
        title="Measurement, Statistical Analysis and Decision Gate"
      >
        <PaperSubsection id="measurements" number="7.1" title="Experimental measurements">
          <PaperTable
            id="tab-measurements"
            caption="What is measured and why."
            headers={["Measurement", "Scientific purpose"]}
            rows={[
              ["Task resolution", "Determine whether intervention affects success"],
              ["Patch divergence", "Measure changes in implemented solutions"],
              ["Command divergence", "Measure changes in exploration behavior"],
              ["File localization", "Identify whether intervention redirects the agent"],
              ["Model requests", "Measure redundant or additional execution"],
              ["Input/output tokens", "Quantify inference workload"],
              ["Execution latency", "Measure runtime implications"],
              ["Total inference cost", "Evaluate economic consequences"],
              ["Within-arm disagreement", "Quantify stochastic variability"],
            ]}
          />
          <p>Patch divergence and command divergence metrics should be defined before execution.</p>
        </PaperSubsection>

        <PaperSubsection
          id="variability"
          number="7.2"
          title="Within-arm and between-arm variability"
        >
          <VariabilityDiagram />
          <p>
            Analysis should retain task-level pairing. The 180 rollouts must not be treated as 180
            independent software engineering tasks.
          </p>
          <p>
            For each task and arm, estimate resolution probability using its repeated executions.
          </p>
          <p>Report paired differences, uncertainty intervals and within-arm disagreement.</p>
          <p>
            A noise-only simulation should be specified before examining policy performance or
            defining the expanded experiment’s success criteria.
          </p>
        </PaperSubsection>

        <PaperSubsection id="gate" number="7.3" title="Decision gate">
          <DecisionGateDiagram />
          <p>Thirty tasks and two repeats per arm constitute a feasibility pilot.</p>
          <p>
            The experiment is unlikely to establish small intervention effects reliably. Its
            principal purpose is to estimate effect sizes, variability and computational
            requirements.
          </p>
          <p>
            An inconclusive result must not be interpreted automatically as evidence that
            interventions have no effect.
          </p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="exp-7b" number="8" title="Experiment 7B — Branching Execution Environment">
        <PaperSubsection id="exp-7b-objective" number="8.1" title="Research objective">
          <p>
            Investigate how earlier controller actions change the execution states encountered at
            subsequent intervention checkpoints.
          </p>
          <p>
            Unlike the original replay environments, this experiment incorporates newly generated
            trajectories following interventions.
          </p>
        </PaperSubsection>

        <PaperSubsection id="exp-7b-checkpoints" number="8.2" title="Checkpoint structure">
          <PaperTable
            id="tab-checkpoints"
            caption="Checkpoints of the branching study."
            headers={["Checkpoint", "Position"]}
            rows={[
              ["Checkpoint 1", "After 5 coding commands"],
              ["Checkpoint 2", "After 10 coding commands"],
            ]}
          />
          <p>The exact schedule remains subject to pilot results.</p>
          <p>Earlier advice may change:</p>
          <Bullets
            items={[
              "Repository modifications.",
              "File localization.",
              "Conversation history.",
              "Commands and test execution.",
              "Remaining resources.",
              "Subsequent intervention value.",
            ]}
          />
        </PaperSubsection>

        <PaperSubsection id="exp-7b-branching" number="8.3" title="Branching architecture">
          <Figure6 />
        </PaperSubsection>

        <PaperSubsection id="exp-7b-paths" number="8.4" title="Possible action paths">
          <PaperTable
            id="tab-paths"
            caption="Action paths through two checkpoints."
            headers={["Path", "First intervention", "Second intervention"]}
            rows={[
              ["CC", "Continue", "Continue"],
              ["CA", "Continue", "Advise"],
              ["CE", "Continue", "Escalate"],
              ["AC", "Advise", "Continue"],
              ["AA", "Advise", "Advise"],
              ["AE", "Advise", "Escalate"],
              ["E", "Escalate", "None"],
            ]}
          />
          <p>
            Seven logical terminal paths are possible when both non-escalated trajectories reach
            the second checkpoint.
          </p>
          <p>Early termination and stochastic branching may change the realized tree.</p>
        </PaperSubsection>

        <PaperSubsection id="exp-7b-distinction" number="8.5" title="Fundamental distinction">
          <p>The state reached at checkpoint 2 depends on the action taken at checkpoint 1.</p>
          <p>
            The conditional distribution of successor states following CONTINUE may differ from
            that following ADVISE.
          </p>
          <p>
            This difference must arise from actual execution rather than artificially modified
            feature values.
          </p>
        </PaperSubsection>

        <PaperSubsection id="exp-7b-dataset" number="8.6" title="Transition dataset">
          <p>Each recorded transition should contain:</p>
          <PaperTable
            id="tab-transition"
            caption="Fields of a recorded transition."
            headers={["Field", "Description"]}
            rows={[
              ["Task ID", "Benchmark task identifier"],
              ["Episode ID", "Unique execution identifier"],
              ["Parent state ID", "Actual source checkpoint"],
              ["State ID", "Current execution snapshot"],
              ["Observation", "Controller-accessible representation"],
              ["Action", "Continue, advise or escalate"],
              ["Advice ID", "Associated advice message, if applicable"],
              ["Reward", "Cost incurred and terminal resolution reward"],
              ["Next state ID", "Actual generated successor"],
              ["Next observation", "Successor representation"],
              ["Terminal flag", "Whether execution has ended"],
              ["Repeat ID", "Stochastic execution identifier"],
              ["Cost", "Inclusive inference expenditure"],
              ["Model metadata", "Model versions and configuration"],
            ]}
          />
          <Figure7 />
          <p>
            Parent–child relationships must be preserved. States from unrelated stochastic
            executions must not be arbitrarily connected.
          </p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="compute" number="9" title="Computational Requirements">
        <PaperSubsection id="compute-pilot" number="9.1" title="Initial pilot">
          <p>30 tasks × 3 actions × 2 repeats = 180 rollouts.</p>
        </PaperSubsection>

        <PaperSubsection id="compute-branching" number="9.2" title="Expanded branching study">
          <p>An illustrative configuration:</p>
          <p>150 tasks × 7 terminal paths × 2 repeats = 2,100 terminal rollouts.</p>
          <p>
            The final sample size should be determined from Experiment 7A rather than fixed in
            advance solely because of earlier inconclusive experiments.
          </p>
          <PaperTable
            id="tab-compute"
            caption="Workload of the pilot and of an illustrative branching study."
            headers={["Configuration", "7A Pilot", "7B Illustrative study"]}
            rows={[
              ["Tasks", "30", "150"],
              ["Logical paths", "3", "7"],
              ["Repeats", "2", "2"],
              ["Terminal rollouts", "180", "2,100"],
              ["Execution minutes per rollout", "32", "32"],
              ["Total execution hours", "96", "1,120"],
              ["Ideal elapsed hours on two shards", "48", "560"],
              ["Ideal elapsed days", "2.0", "23.3"],
            ]}
          />
          <p>
            These are simplified workload estimates. Shared execution prefixes may reduce
            computation, while replicated intermediate states, infrastructure overhead and
            utilization limitations may increase it.
          </p>
          <p>
            The 32-minute assumption originates from local Spark execution estimates and should
            not be assumed to apply directly to hosted execution.
          </p>
        </PaperSubsection>

        <PaperSubsection id="compute-hosted" number="9.3" title="Hosted versus local execution">
          <PaperTable
            id="tab-hosted"
            caption="Hosted and local execution compared."
            headers={["Criterion", "Hosted", "Local Spark"]}
            rows={[
              ["Qualified model pair", "GPT-5 Mini / Gemini 3 Flash", "Not yet established"],
              ["Comparison with earlier experiments", "Strong", "Limited"],
              ["Direct API expenditure", "Yes", "No"],
              ["Hardware and energy costs", "Provider-managed", "Local"],
              ["KV-cache access", "No", "Potentially available"],
              ["Proposed pilot budget", "Maximum $50", "Not estimated"],
            ]}
          />
          <p>Hosted execution is the proposed approach for Experiment 7A.</p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="exp-7c" number="10" title="Experiment 7C — Sequential Reinforcement Learning">
        <PaperSubsection id="exp-7c-interaction" number="10.1" title="Agent–environment interaction">
          <Figure8 />
          <p>
            The controller selects actions within the branching simulator. The simulator returns
            successor states and rewards derived from the intervention-dependent transition
            dataset.
          </p>
        </PaperSubsection>

        <PaperSubsection id="exp-7c-spec" number="10.2" title="Formal RL specification">
          <PaperTable
            id="tab-rl"
            caption="The reinforcement-learning problem."
            headers={["Component", "Definition"]}
            rows={[
              ["Agent", "Hecate controller"],
              ["Environment", "Intervention-dependent branching simulator"],
              ["Episode", "One software engineering task"],
              [
                "State",
                "Repository, conversation history, execution progress, active model and remaining resources",
              ],
              ["Observation", "Features and representations accessible to the controller"],
              ["Action space", "CONTINUE, ADVISE, ESCALATE"],
              ["Transition", "Sample a recorded successor associated with the selected action"],
              ["Reward", "Task resolution minus normalized inclusive cost"],
              ["Policy", "Probability distribution over available actions"],
              ["Training algorithm", "PPO"],
              ["Termination", "Submission, escalation completion or budget exhaustion"],
            ]}
          />
          <PaperCallout label="State versus observation">
            <p>The full execution state is not necessarily observable to the controller.</p>
            <p>
              The observation function exposes a restricted representation of the execution
              state.
            </p>
          </PaperCallout>
          <p>Proposed observations include:</p>
          <Bullets
            items={[
              "Intermediate trajectory features.",
              "Repository-level features.",
              "Test and verification signals.",
              "Execution progress.",
              "Active model.",
              "Remaining computational resources.",
              "Previous controller interventions.",
            ]}
          />
          <p>The exact feature set must be defined and validated before training.</p>
          <p>
            The environment may be partially observable, motivating investigation of
            history-aware or recurrent policies if justified by experimental results.
          </p>
        </PaperSubsection>

        <PaperSubsection id="exp-7c-reward" number="10.3" title="Reward formulation">
          <p>The existing cost-aware objective is retained:</p>
          <Formula>
            R = Y − λ × C<sub>total</sub> / C<sub>ref</sub>
          </Formula>
          <p>Where:</p>
          <Bullets
            items={[
              "Y is the binary terminal task-resolution outcome.",
              "λ is the cost penalty multiplier.",
              <>
                C<sub>total</sub> is the inclusive system cost.
              </>,
              <>
                C<sub>ref</sub> is the reference cost.
              </>,
            ]}
          />
          <p>Total cost includes:</p>
          <Formula>
            C<sub>total</sub> = C<sub>coding</sub> + C<sub>advisor</sub> + C<sub>controller</sub> + C
            <sub>transfer</sub>
          </Formula>
          <p>
            A possible stepwise implementation assigns negative normalized incremental cost at
            each transition and adds the resolution reward at termination.
          </p>
          <p>Sweeping λ enables empirical exploration of the cost–quality frontier.</p>
          <p>
            The three-percentage-point quality tolerance must be evaluated statistically at the
            selected operating point, rather than inferred solely from mean resolution.
          </p>
        </PaperSubsection>

        <PaperSubsection id="exp-7c-training" number="10.4" title="Training procedure">
          <TrainingDiagram />
          <p>
            PPO experience is generated by sampling policies inside the branching simulator.
          </p>
          <p>
            Although the simulator incorporates action-dependent transitions, its experience
            remains restricted to collected branches. It is not equivalent to training through
            unrestricted live coding-agent interaction.
          </p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="evaluation" number="11" title="Comparative Policy Evaluation">
        <PaperSubsection id="baselines" number="11.1" title="Baselines">
          <PaperTable
            id="tab-baselines"
            caption="Policies compared."
            headers={["Policy", "Purpose"]}
            rows={[
              ["M1 alone", "Low-cost baseline"],
              ["M2 alone", "Strong-model baseline"],
              ["Best fixed intervention rule", "Non-learning baseline"],
              ["One-decision policy", "Single-decision learning baseline"],
              ["Fitted-value planning", "Sequential decision baseline"],
              ["PPO", "Learned sequential control"],
              ["Hindsight oracle", "Reference upper bound, not deployable"],
            ]}
          />
          <Figure9 />
        </PaperSubsection>

        <PaperSubsection id="controls" number="11.2" title="Experimental controls">
          <p>All deployable policies must use comparable:</p>
          <Bullets
            items={[
              "Observation spaces.",
              "Action spaces.",
              "Training and evaluation splits.",
              "Model configurations.",
              "Resource constraints.",
              "Cost accounting.",
              "Evaluation procedures.",
            ]}
          />
          <p>
            Planning must not access hidden held-out outcomes or future branch information
            unavailable to PPO.
          </p>
          <p>The hindsight oracle is explicitly separated from deployable policies.</p>
          <p>
            Training and evaluation splits must occur at the task level, with repository-held-out
            evaluation where feasible.
          </p>
        </PaperSubsection>

        <PaperSubsection id="criteria" number="11.3" title="Evaluation criteria">
          <PaperTable
            id="tab-criteria"
            caption="Evaluation metrics."
            headers={["Metric", "Purpose"]}
            rows={[
              ["Resolution rate", "Task success"],
              ["Inclusive inference cost", "Economic efficiency"],
              ["Cost per resolved task", "Operational efficiency"],
              ["Execution latency", "Time efficiency"],
              ["Intervention frequency", "Policy behavior"],
              ["Quality non-inferiority", "Preservation of strong-model performance"],
              ["Confidence intervals", "Statistical uncertainty"],
              ["Generalization", "Performance on unseen tasks"],
            ]}
          />
        </PaperSubsection>

        <PaperSubsection id="non-inferiority" number="11.4" title="Non-inferiority criterion">
          <p>
            The controller should be evaluated relative to M2 using the proposed
            three-percentage-point non-inferiority margin.
          </p>
          <p>
            The lower confidence bound of the resolution-rate difference must exceed the negative
            margin.
          </p>
          <p>
            A mean resolution-rate difference within three percentage points is insufficient to
            establish statistical non-inferiority.
          </p>
        </PaperSubsection>

        <PaperSubsection id="hypotheses" number="11.5" title="Research hypotheses">
          <p>
            <strong>H1:</strong> Controller interventions produce distinguishable downstream
            execution distributions.
          </p>
          <p>
            <strong>H2:</strong> Earlier interventions influence the states encountered at later
            decision checkpoints.
          </p>
          <p>
            <strong>H3:</strong> Intervention-dependent environments provide opportunities for
            learned sequential control that are absent or restricted in the original replay
            environments.
          </p>
          <p>
            <strong>H4:</strong> Learned sequential control may improve the cost–quality frontier
            relative to simpler policies.
          </p>
          <p>H4 is a research hypothesis, not a promised outcome.</p>
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="live" number="12" title="Held-Out Live Evaluation">
        <p>
          After simulator-based training and model selection, the controller policy must be frozen
          and evaluated through live execution.
        </p>
        <Figure10 />
        <p>
          The reserved SWE-bench-45 evaluation set must remain excluded from pilot collection,
          policy training and hyperparameter selection.
        </p>
        <p>
          A 45-task evaluation may provide preliminary evidence but is unlikely to establish a
          narrow three-percentage-point non-inferiority margin reliably.
        </p>
        <p>A larger confirmatory evaluation may be necessary.</p>
      </PaperSection>

      <PaperSection
        id="fronts"
        number="13"
        title="Relationship to the Three Hecate Research Fronts"
      >
        <PaperTable
          id="tab-fronts"
          caption="The role of each research front in Experiment 7."
          headers={["Research front", "Role in Experiment 7"]}
          rows={[
            ["Signals and predictability", "Identify observations that predict intervention value"],
            ["Controller policies", "Learn when and how to intervene"],
            [
              "Context and representation transfer",
              "Determine how interventions preserve useful computational work",
            ],
          ]}
        />
        <Figure11 />
        <p>
          Experiment 7 connects the three research fronts through a unified
          intervention-dependent environment.
        </p>
      </PaperSection>

      <PaperSection id="novelty" number="14" title="Research Novelty and Contribution">
        <p>
          Advice generation and selective consultation of stronger models are not independently
          sufficient novelty claims, given prior research on advisor models and learned
          consultation policies.
        </p>
        <p>
          Similarly, branching trajectory collection is not intrinsically a novel reinforcement
          learning methodology.
        </p>
        <p>The potential research contribution lies in the systematic investigation of:</p>
        <Numbered
          items={[
            "Intervention-dependent execution environments for coding agents.",
            "Predictability of downstream intervention effects.",
            "Sequential control under partially observable software engineering execution states.",
            "Comparative effectiveness of reinforcement learning, planning and simpler decision policies.",
            "Joint advice and escalation under cost and quality constraints.",
            "Transfer of learned controller policies from simulation to live execution.",
          ]}
        />
        <p>These novelty claims require further validation against existing literature.</p>
      </PaperSection>

      <PaperSection id="milestones" number="15" title="Advancement Milestones">
        <PaperSubsection id="before-advancement" number="15.1" title="Before January 14, 2027">
          <PaperTable
            id="tab-milestones"
            caption="Milestones before the advancement."
            headers={["Milestone", "Target"]}
            rows={[
              ["Six PPO experiments", "Consolidate completed results and limitations"],
              ["Environment formulation", "Present restricted versus intervention-dependent execution"],
              ["Experiment 7A protocol", "Finalize and approve before execution"],
              ["Experiment 7A pilot", "Collect initial intervention-effect evidence, if feasible"],
              ["Experiment 7B", "Present branching environment design"],
              ["Experiment 7C", "Present formal RL formulation and comparative evaluation plan"],
            ]}
          />
        </PaperSubsection>
        <PaperSubsection id="after-advancement" number="15.2" title="After advancement">
          <Bullets
            items={[
              "Expand intervention-dependent data collection using pilot-informed sample sizes.",
              "Validate stochastic branching transitions.",
              "Implement the simulator.",
              "Train PPO and alternative policies.",
              "Conduct matched comparative experiments.",
              "Evaluate frozen policies through live execution.",
              "Integrate improved signals and context-transfer mechanisms.",
            ]}
          />
        </PaperSubsection>
      </PaperSection>

      <PaperSection id="decisions" number="16" title="Decisions Required Before Execution">
        <PaperTable
          id="tab-decisions"
          caption="Decisions and the proposed configuration."
          headers={["Decision", "Proposed configuration"]}
          rows={[
            ["Model pair", "Hosted GPT-5 Mini → Gemini 3 Flash"],
            ["Pilot expenditure", "Maximum $50, subject to approval"],
            ["Pilot task count", "30 stratified tasks"],
            ["Checkpoint", "After 10 commands"],
            ["Advice generation", "One bounded advice message per checkpoint"],
            ["Repeated execution", "Two downstream executions per arm"],
            ["Escalation", "Cold restart"],
            ["Statistical gate", "Predefined, accounting for stochastic variation"],
            ["Expanded sample size", "Determined from pilot findings"],
            ["Reserved evaluation set", "SWE-bench-45"],
          ]}
        />
        <p>
          The written protocol must also establish exclusion criteria, checkpoint restoration
          feasibility, budget enforcement, statistical procedures and reproducibility
          requirements.
        </p>
      </PaperSection>

      <PaperSection id="conclusion" number="17" title="Conclusion">
        <p>
          The six completed PPO experiments reveal limitations in treating coding-agent control
          primarily as selection among fixed recorded trajectories.
        </p>
        <p>Experiment 7 introduces a staged investigation of intervention-dependent execution:</p>
        <p>
          <strong>7A — Establish intervention effects.</strong>
        </p>
        <p>
          <strong>7B — Construct an environment with action-dependent successor states.</strong>
        </p>
        <p>
          <strong>
            7C — Evaluate whether reinforcement learning provides measurable benefits over simpler
            sequential decision policies.
          </strong>
        </p>
        <p>
          <strong>
            Live validation — Establish whether learned policies generalize beyond the collected
            branching environment.
          </strong>
        </p>
        <p>
          The objective is not simply to demonstrate that PPO works. It is to determine under
          which conditions reinforcement learning offers scientific and economic value for
          adaptive coding-agent control.
        </p>
        <PaperCallout label="Document status">
          <p>
            Proposed research design based on the Hecate experimental discussions. Corrected
            experimental figures and computational estimates require verification against the
            underlying execution logs. Experiment 7 has not yet been validated, and its final
            protocol remains subject to review.
          </p>
        </PaperCallout>
      </PaperSection>
    </PaperShell>
  );
}
