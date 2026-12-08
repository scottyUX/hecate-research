export type ExperimentReport = {
  href: string;
  title: string;
  date: string;
  status: string;
  summary: string;
  archiveEntryId?: string;
};

export const EXPERIMENT_REPORTS: ExperimentReport[] = [
  {
    href: "/journal/2026-12-08-ppo-experiment-7a-intervention-pilot-results",
    title: "PPO Experiment 7A: Results of the intervention-effect pilot",
    date: "2026-12-08",
    status: "pilot done · neither predefined effect shown · no trained policy",
    summary:
      "GPT-5 Mini's public attempt at 30 SWE-bench Verified tasks was restarted after 5 commands and either went on alone (CONTINUE) or got one advice message from Gemini 3 Flash (ADVISE), twice each. ADVISE resolved 27 of 56 graded runs, CONTINUE 22 of 60; paired by task +8.6 points (95% −5.2 to +22.4). The behavioural and the resolution effect fixed in the protocol were both not shown. ESCALATE was paused after 5 runs because of a set-up fault. Spent $5.86 of a $50 cap.",
    archiveEntryId: "2026-12-08-ppo-experiment-7a-intervention-pilot-results",
  },
  {
    href: "/journal/2026-12-07-ppo-experiment-7-intervention-dependent-rl",
    title: "PPO Experiment 7: Intervention-dependent reinforcement learning for coding-agent control",
    date: "2026-12-07",
    status: "proposed design · nothing run",
    summary:
      "Research design and roadmap. The six PPO experiments chose among recorded outcomes, so an action never changed what happened next. Experiment 7 is staged: 7A, a 30-task pilot of CONTINUE, ADVISE and ESCALATE with two repeats per arm (180 rollouts, proposed cap $50); 7B, a two-checkpoint branching environment; 7C, PPO against planning, a one-decision policy and the best fixed rule; then a live test on reserved tasks. PPO being better is a hypothesis, not a promised outcome.",
    archiveEntryId: "2026-12-07-ppo-experiment-7-intervention-dependent-rl",
  },
  {
    href: "/journal/2026-12-08-task-015-context-transfer-experiments",
    title: "Four context transfer experiments: what to give M2 when it takes over from M1",
    date: "2026-12-08",
    status: "four experiments done · no effect of handover shown",
    summary:
      "What should M2 be given when it takes over a task M1 failed? A summary of M1’s attempt left M2’s resolved count unchanged (19 of 46) and cut its requests by 18.5%, mostly on tasks neither arm resolved. A summary of what looks wrong, and starting from M1’s files, showed no difference from M2 alone by the readings fixed in advance. A live handover (GPT-5 Nano → GPT-5 Mini, 83 tasks, $10.99) was not distinguishable from a cold restart. With figures.",
    archiveEntryId: "2026-12-08-task-015-context-transfer-experiments",
  },
  {
    href: "/journal/2026-12-07-task-015-ppo-and-context-experiments",
    title: "Six PPO experiments on routing GPT-5 Mini to Gemini 3 Flash",
    date: "2026-12-07",
    status: "six PPO experiments done · no trained policy for our harness",
    summary:
      "Six PPO experiments on public SWE-bench Verified runs (GPT-5 Mini → Gemini 3 Flash) tested a terminal decision, a model ladder, a budgeted task stream, checkpoints, handover against cold restart, and a hard session cap; in none was PPO clearly better than a fixed rule, pacing or a planning policy. With a figure for each experiment, a labelled best-case estimate and the reason replay limits what PPO can learn. The context transfer experiments are in the companion report.",
    archiveEntryId: "2026-12-07-task-015-ppo-and-context-experiments",
  },
  {
    href: "/journal/2026-12-02-task-015-public-data-routing",
    title: "Routing GPT-5 Mini to Gemini 3 Flash on public data: what five offline experiments found",
    date: "2026-12-02",
    status: "stages 0–4 complete · note pilot stopped early",
    summary:
      "Can a router be trained from public SWE-bench Verified runs alone? Twelve counts from Mini's episode rank its failures at about 0.70. PPO on the same inputs made the classifier's choices; four times the training episodes, the trajectory's words and two open-weight models reading each episode (0.677 and 0.650) did not beat counting commands. Nothing predicts whether Flash solves a task Mini failed. All offline, no paid calls. Hecate still has no trained routing policy for its own harness.",
    archiveEntryId: "2026-12-02-task-015-public-data-routing",
  },
  {
    href: "/journal/2026-11-12-e10-ppo-vs-grpo-advisor-plan",
    title: "Experiment 10: PPO vs GRPO for the advisor, all on the DGX Spark",
    date: "2026-11-12",
    status: "plan · Spark setup (G0) under way",
    summary:
      "Plan to train a Qwen2.5-7B LoRA advisor three ways for a local Qwen3-Coder-30B student on SWE-smith Tenacity (56 train / 49 test issues): GRPO, PPO with a 1.5B LLM critic, and PPO with a small critic on Sagnik's six progress features, which also serve as an offline critic baseline. Everything runs on the lab's DGX Spark, so no paid inference: capped at $50. Every rollout is saved as state, action and reward. Predicted no detectable differences.",
    archiveEntryId: "2026-11-12-e10-ppo-vs-grpo-advisor-plan",
  },
  {
    href: "/journal/2026-11-12-e11-ppo-vs-grpo-router-plan",
    title: "Experiment 11: PPO vs GRPO for the router, on the DGX Spark",
    date: "2026-11-12",
    status: "plan · not started · after E10",
    summary:
      "Plan to retrain Experiment 2's Qwen2.5-Coder-7B LoRA router on its django split (185 train / 46 holdout) three ways: cross-entropy (reference), GRPO and PPO, changing only the loss. Outcomes and costs are already logged, so nothing runs live. Reuses E2's code, runs on the lab's Spark from a runbook, ~2–3 days, $0 beyond electricity. Predicted no detectable GRPO–PPO difference. Formerly E10 rev 3.",
    archiveEntryId: "2026-11-12-e11-ppo-vs-grpo-router-plan",
  },
  {
    href: "/journal/2026-10-26-e07-final-results",
    title: "Experiment 7: the trained advisor across three students",
    date: "2026-10-26",
    status: "complete · checks 1 and 3 pass, check 2 fails",
    summary:
      "GRPO brought Flash-Lite's resolve back from 13.5% (untrained advice) to 31.9%, against 34.0% alone, with no step saving. The same advisor lifted Gemini 2.5 Flash from 60.3% to 66.0% (7–12% cheaper per fix) and did not transfer to Qwen3-Coder-30B, which alone matched Flash at about one-sixth the cost. Model choice moved cost per fix far more than advice.",
    archiveEntryId: "2026-10-26-e07-final-results",
  },
  {
    href: "/journal/2026-10-25-e09-route-or-advise-plan",
    title: "Experiment 9: route or advise",
    date: "2026-10-25",
    status: "plan · not started",
    summary:
      "Plan for a per-task router over four treatments on the 49 Tenacity test issues: Flash-Lite alone, Flash-Lite with E7's trained advisor, Gemini 2.5 Flash, and a premium model. Pilot data show Flash costs only ~1.4x Flash-Lite per issue, so the advisor must earn its place against Flash. Route-AUC against the best fixed mix; about $75–200, no new training.",
    archiveEntryId: "2026-10-25-e09-route-or-advise-plan",
  },
  {
    href: "/journal/2026-10-24-e08-handoff-modes-plan",
    title: "Experiment 8: three ways to hand a coding task to a stronger model",
    date: "2026-10-24",
    status: "plan · not started",
    summary:
      "Plan for comparing full-text, summary and KV-cache-transfer handoffs from Qwen3-8B to Qwen3-14B mid-run on 100 non-django SWE-bench Verified tasks: quality, latency, cost, and inherited mistakes. About $100 on one L4, with a day-5 go/no-go quick test.",
    archiveEntryId: "2026-10-24-e08-handoff-modes-plan",
  },
  {
    href: "/journal/2026-10-24-e07-smoke3-memory",
    title: "Experiment 7: rewards are right, the update does not fit in two GPUs",
    date: "2026-10-24",
    status: "smoke 3 OOM · smoke 4 queued",
    summary:
      "Smoke 3 (max_turns 9 + sequence parallelism): 19/32 rollouts rewarded, 0 zeroed, mean reward 0.490, but the policy update ran out of memory after ~100 s. Full fine-tuning's fixed memory is ~50–55 GB per A100 on two GPUs. Smoke 4 adds CPU offload; fallback is four A100s (quota approved). LoRA not used.",
    archiveEntryId: "2026-10-24-e07-smoke3-memory",
  },
  {
    href: "/journal/2026-10-24-e07-reward-cap-smokes",
    title: "Experiment 7: the released config zeroes most resolved training rollouts",
    date: "2026-10-24",
    status: "smokes · training not started",
    summary:
      "One-step GRPO smokes before training. Released settings (max_turns 1): 30/32 rollouts hit a 4,096-token cap on the whole conversation and 8 of 10 resolved rollouts scored 0. With max_turns 9: 11 rewarded, 0 zeroed, but CUDA out of memory in the update. Next: sequence parallelism across the two A100s.",
    archiveEntryId: "2026-10-24-e07-reward-cap-smokes",
  },
  {
    href: "/journal/2026-10-24-e07-check1-three-pass",
    title: "Experiment 7: three passes per arm clear the step gate",
    date: "2026-10-24",
    status: "check 1 pass · train next",
    summary:
      "Three passes per arm, joined on 47 of 49 issues: Flash-Lite alone 34.0%, 25.7 steps; untrained advisor 13.5%, 22.0 steps. Step gap 3.7 [+0.6, +6.7], resolve gap 20.6 points. Check 1 passes on the point estimate; the three-pass rule was recorded after the one-pass 1.94. Next: GRPO on 2×A100 on-demand.",
    archiveEntryId: "2026-10-24-e07-check1-three-pass",
  },
  {
    href: "/journal/2026-10-23-e07-untrained-advisor",
    title: "Experiment 7: untrained advisor does not clear the step gate",
    date: "2026-10-23",
    status: "one pass · superseded by 24 Oct",
    summary:
      "Untrained Qwen2.5-7B on Flash-Lite, 49 test issues: 7/49 (14.3%), 21.86 steps, 0 errors. Gap versus Flash-Lite alone (22/49, 23.8 steps) is 1.94 steps, under the cutoff of 2. GRPO was not started.",
    archiveEntryId: "2026-10-23-e07-untrained-advisor",
  },
  {
    href: "/journal/2026-10-19-e07-week1-student-baselines",
    title: "Experiment 7: Flash-Lite baselines and an efficiency prompt",
    date: "2026-10-19",
    status: "student rows done · advisor not started",
    summary:
      "Flash-Lite alone 22/49 (44.9%), 23.8 steps. The efficiency sentence solved 14/49 (28.6%) in 26.6 steps, and 16.5 steps on the issues it still solved. Flash harness check 31/49, 19.4 steps. Training probe 17/56 passes. Tuesday compares the untrained advisor with 23.8, not 26.6.",
    archiveEntryId: "2026-10-19-e07-week1-student-baselines",
  },
  {
    href: "/journal/2026-09-15-e02-specialist-django-smoke",
    title: "Experiment 2: django in-distribution router, seed 0",
    date: "2026-09-15",
    status: "smoke · ES rerun pending",
    summary:
      "Q2.1: K=0 LoRA 0.482 vs frozen 0.373, not a pass at n=46. Q2.2: K=3 overfit and never matches Opus quality. Q2.3: K=1 hit 33 at 26 Opus calls ($31.88, 35.9%) — diagnostic only. Cost ceiling is the same shape as leave-django-out (~60–76%). Next: early-stopped B/C/D.",
    archiveEntryId: "2026-09-15-e02-specialist-django-smoke",
  },
  {
    href: "/journal/2026-08-26-v3-trajectory-router-spec",
    title: "K-turn trajectory router v3",
    date: "2026-08-31",
    status: "H1 rejected · RQ2 yes",
    summary:
      "K=3 lost to K=0 on django (0.587 vs 0.686). A 7B LoRA still beat frozen v1/v2 (~0.48) on Route-AUC — a generalist lift, not trajectory lift.",
    archiveEntryId: "2026-08-26-v3-trajectory-router-spec",
  },
  {
    href: "/journal/2026-08-26-oracle-metrics-fusion-v2",
    title: "Structural fusion v2",
    date: "2026-08-26",
    status: "missed target",
    summary:
      "Oracle AST on gold-patch files does not beat the text floor. Django holdout fusion Route-AUC 0.482 — still chance.",
    archiveEntryId: "2026-08-26-oracle-metrics-fusion-v2",
  },
  {
    href: "/journal/2026-08-25-text-only-router-v1",
    title: "Text-only router v1",
    date: "2026-08-25",
    status: "missed target",
    summary:
      "Frozen issue text is chance on django holdout (Route-AUC 0.477). Grouped 0.589 is the trap.",
    archiveEntryId: "2026-08-25-text-only-router-v1",
  },
];

export function reportForEntry(entryId: string): ExperimentReport | undefined {
  return EXPERIMENT_REPORTS.find((item) => item.archiveEntryId === entryId);
}
