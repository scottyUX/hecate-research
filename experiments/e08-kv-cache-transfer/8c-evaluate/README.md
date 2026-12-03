# Experiment 8c: Evaluate (stages 9–10)

Status: **not started.** Needs the 9 fitted mappers from 8b.

## Stages

| # | Stage | Script (to write) | Reads | Writes | Check |
|---|---|---|---|---|---|
| 9 | Sweep k on HellaSwag | `eval_tasks.py` | `../mappers/k_*.pt`, 2,000-item HellaSwag subset | Accuracy per k; chosen k → `../results/` | Standalone scoring matches lm-eval-harness within 0.5 pp |
| 10 | Final evaluation | `eval_tasks.py`, `cosine.py`, `latency.py` | Chosen mapper | HellaSwag (all 10,042), ARC-Easy, cosine, latency → `../results/` | Mapper ms vs prefill ms at 1K–16K tokens |

## Decision rules (from the Experiment 8 overview plan, fixed before any result)

- k is chosen by best HellaSwag accuracy; ties within the paired-bootstrap 95% interval go to the smaller k.
- If retention is already near 100% at k = 1, adjacent layers are near-copies, and a wider diagonal mask (*l* − 1 to *l* + 1) is added as an amendment.
- Speed is reported as mapper time against prefill time, not as an end-to-end speedup, since for this same-model pair the cache would simply be reused.
- Time the first 200 HellaSwag items and rescale the plan.

## Notes for the plan

- The HellaSwag scoring in `../8a-data-prep/identity_test.py` is simplified (raw `ctx`, endings normalised by length in characters). It gave 57.0% on the first 200 items, and is not comparable with published numbers. Stage 9's check against lm-eval-harness (within 0.5 pp) is what makes the 8c numbers reportable.
- The cache from a mapper is loaded with `../common/mapped_cache.py` (`to_cache`), the path tested in stage 3.
