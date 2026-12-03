# Experiment 8: Base Case KV Cache Mapper

Hecate Lab · Qwen3-8B → Qwen3-8B linear KV mapper · lab DGX Spark

Rebuilds the closed-form linear KV mapper of Heo et al. [1] end to end, with
Qwen3-8B as both source and target. The mapper turns one model's KV cache into
another's format with one ridge regression per KV head, so the receiving model
can continue without re-reading the text.

Source and target are the same model, so layer *l* → layer *l* is an exact copy
(R² = 1, W = I). This run adds one step to the paper's pipeline: **the diagonal
is masked** after probing, so each target layer must be rebuilt from the other
35 layers. The diagonal is used only in the identity tests that check the
plumbing.

## Status

| Part | Stages | Folder | Status |
|---|---|---|---|
| **8a** Data prep | 1 Select texts · 2 Capture K and V · 3 Identity tests (gate) | [`8a-data-prep/`](8a-data-prep/) | **Done 2 Dec 2026**: all checks pass, gate passed |
| **8b** Fit the mapper | 4 Covariance · 5 Probe · 6 Mask diagonal · 7 Rank · 8 Ridge | [`8b-fit-mapper/`](8b-fit-mapper/) | Plan to write |
| **8c** Evaluate | 9 Sweep k on HellaSwag · 10 Final evaluation | [`8c-evaluate/`](8c-evaluate/) | Plan to write |

Nothing in 8b starts before the stage 3 gate passes; it passed on 2 December 2026.

## Folder layout

```
e08-kv-cache-transfer/
├── README.md            this overview
├── 8a-data-prep/        stages 1–3: code, plans, results
├── 8b-fit-mapper/       stages 4–8
├── 8c-evaluate/         stages 9–10
├── common/              code shared across parts (mapped_cache.py: the mapping path)
│
│   Data, shared by all parts (written by one part, read by later ones):
├── data/                manifest.csv, input_ids.pt, texts.jsonl         ~7 MB, in git
├── cache/               seq_0000.pt … seq_0519.pt (~20 GB, Spark only)  + index.csv, stats in git
├── identity/            stage 3 log (Spark only)
├── stats/               8b: heatmaps, ranking                         (to come)
├── mappers/             8b: k_01.pt … k_35.pt, 0.08–5.3 GB each        (to come, Spark only)
└── results/             8c: tables, plots, logs                        (to come)
```

Code lives in the part folders; data lives here at the top, because later parts
read what earlier parts write. Scripts find these folders from their own
location (`ROOT = Path(__file__).resolve().parents[1]`), so they work from any
directory. Shared code is imported with `sys.path.insert(0, str(ROOT / "common"))`.

Large files (`cache/*.pt`, `mappers/*.pt`) stay on the Spark and are
git-ignored. They can be rebuilt from `data/` and the pinned model revision, and
the hashes in `cache/index.csv` confirm a rebuild matches. The Spark has no
backups.

## Model

| Property | Value |
|---|---|
| Model | `Qwen/Qwen3-8B`, revision `b968826d9c46dd6066d109eabc6255188de91218` |
| Layers | 36 |
| Attention | Grouped-query: 32 query heads, 8 KV heads |
| Head size | 128 |
| Key processing | RMSNorm on each key head (`k_norm`), then RoPE |
| RoPE base | 1,000,000 (`rotate_half` convention in transformers) |
| Precision | bf16 forward pass; fp32 for covariance (and for the stage 3 identity test) |

## Stages

| # | Stage | Part | Script | Writes | Check |
|---|---|---|---|---|---|
| 1 | Select texts | 8a | `select_texts.py` | `data/` | 520 × 1,024 tokens; identical on rerun |
| 2 | Capture K and V | 8a | `capture.py` | `cache/seq_*.pt` | RoPE round trip; position-shift test |
| 3 | Identity tests (gate) | 8a | `identity_test.py` | `identity/` log | Greedy output matches; HellaSwag within 0.1 pp |
| 4 | Covariance table | 8b | `covariance.py` | one 36,864 × 36,864 table per cache type (kept in memory) | Matches a direct computation on a few files |
| 5 | Probe layer pairs | 8b | `probe.py` | per-head R²; 36 × 36 heatmaps for K_rope, K_stripped, V | — |
| 6 | Mask the diagonal | 8b | `probe.py` | masked heatmaps | Every diagonal R² = 1 within 1e-4 before masking |
| 7 | Rank source layers | 8b | `probe.py` | 35 source layers per target, by ½(R²_K + R²_V) | Best source usually an adjacent layer |
| 8 | Ridge per head | 8b | `fit_ridge.py` | `mappers/k_01.pt … k_35.pt` (9 values of k) | Held-out R² on texts 500–519 |
| 9 | Sweep k on HellaSwag | 8c | `eval_tasks.py` | accuracy per k; chosen k | Standalone scoring matches lm-eval-harness within 0.5 pp |
| 10 | Final evaluation | 8c | `eval_tasks.py`, `cosine.py`, `latency.py` | HellaSwag (all 10,042), ARC-Easy, cosine, latency | Mapper ms vs prefill ms at 1K–16K tokens |

## Gates and decision points

- **After stage 2:** the RoPE round trip and the position-shift test must pass, or the captured keys can't be trusted.
- **Stage 3 (go / no-go):** the model given its own cache, and the cache passed through a hand-set identity mapper, must both reproduce a normal run. ✓ Passed 2 December 2026.
- **Stage 6:** every diagonal cell must read R² = 1 before masking; anything less points to a capture or probe bug.
- **Stage 9:** k is chosen by best HellaSwag accuracy; ties within the paired-bootstrap 95% interval go to the smaller k. If retention is already near 100% at k = 1, adjacent layers are near-copies, and a wider mask (*l* − 1 to *l* + 1) is added as an amendment.
- **Stage 10:** for this same-model pair, speed is reported as mapper time against prefill time, not as an end-to-end speedup, since in practice the cache would simply be reused.

## Findings carried forward from 8a

- **Position 0 is an attention sink, visible in V.** In `seq_0203`, position 0's V is 4–20 times smaller than the other positions in layers 7–35; K is not unusual. 8b should report reconstruction error at position 0 separately and confirm the pattern over more texts. Details: `8a-data-prep/part2_capture_plan.md`, Notes.
- **Mapper format is fixed.** One (36864, 36864) matrix per cache type, flattened in (layer, head, dim) order, `index = l × 1024 + h × 128 + d`, with K before RoPE. The stage 4 covariance must use the same order. Details: `8a-data-prep/part3_identity_plan.md`, 2.5.
- **Position-shift test.** Stage 2 checked the RoPE round trip exactly (difference 0). A separate position-shift test was run only on a small test model: an off-by-one gave a V difference of 1.02, so it would be caught. It was not run on Qwen3-8B as a stand-alone test.

## Open points

- How sequences are cut: truncate long pages (as done in 8a) or pack short ones together.
- Whether a wider diagonal mask is pre-registered as a fallback.
- Whether to add ARC-C and MMLU to the k criterion, as the paper does.
- Mid-generation handoff (source model starts, target model finishes) as a later extension.

## Budget (estimates from the plan)

| Day | Stages | GPU-hours | Disk |
|---|---|---|---|
| 1 | 1 select · 2 capture · 3 identity tests | ~2.5 (actual: ~0.5) | ~20 GB |
| 2 | 4 covariance · 5 probe · 6 mask · 7 rank · 8 ridge · 9 k sweep | ~5.5 | ~10 GB (mappers) |
| 3 | 10 final evaluation · write-up | ~4 | — |

Runs are announced on Slack, kept in tmux, and stopped when done, as the lab's Spark guide requires.

## References

[1] Heo, T. et al. (2026). Cross-Model KV Cache Transfer in LLM Families: A Closed-Form Linear Mapping for Prefill Reuse. NVIDIA. arXiv:2608.03893.
[2] Lozhkov, A. et al. (2024). FineWeb-Edu. Hugging Face.
[3] Yang, A. et al. (2025). Qwen3 Technical Report. arXiv:2505.09388.
[4] Zellers, R. et al. (2019). HellaSwag: Can a Machine Really Finish Your Sentence? ACL.
