# Experiment 8b: Fit the Mapper (stages 4–8)

Status: **not started.** The plan comes first (repo convention: spec before
code). The stage 3 gate in 8a passed on 2 December 2026, so this part may start.

## Stages

| # | Stage | Script (to write) | Reads | Writes | Check |
|---|---|---|---|---|---|
| 4 | Covariance table | `covariance.py` | `../cache/seq_0000–0499.pt` (calibration only) | One 36,864 × 36,864 table per cache type, kept in memory | Matches a direct computation on a few files |
| 5 | Probe layer pairs | `probe.py` | Covariance tables | Per-head R² from 31,104 OLS fits; three 36 × 36 heatmaps (K_rope, K_stripped, V) → `../stats/` | — |
| 6 | Mask the diagonal | `probe.py` | Heatmaps | Masked heatmaps → `../stats/` | **Gate:** every diagonal R² = 1 within 1e-4 before masking |
| 7 | Rank source layers | `probe.py` | Masked ½(K_stripped + V) | 35 source layers per target → `../stats/` | Best source usually an adjacent layer |
| 8 | Ridge per head | `fit_ridge.py` | Covariance blocks, ranking | `../mappers/k_01.pt … k_35.pt` (9 values of k), 0.08–5.3 GB each | Held-out R² on texts 500–519 |

k ∈ {1, 2, 4, 6, 8, 12, 16, 24, 35}, with λ = 0.01 · k (as written in the
Experiment 8 overview plan).

## What 8a hands over

- `../cache/seq_XXXX.pt`: K (RoPE removed) and V, (36, 8, 256, 128) bf16, positions 0, 4, …, 1020. Files 0–499 are calibration; 500–519 are held out (`../data/manifest.csv`, column `split`).
- `../cache/index.csv`: sha256 per file. Check it before trusting a file.
- `../common/mapped_cache.py`: the mapping path, tested with the identity mapper. The flatten order `index = l × 1024 + h × 128 + d` is fixed; the covariance must use the same order.

## Notes for the plan

- **Position 0 (attention sink).** Its V is 4–20 times smaller than the other positions in layers 7–35 (one text so far). It won't pull a least-squares fit, but the fit may neglect it while the model attends to it heavily. Report reconstruction error at position 0 separately, and confirm the pattern over more texts.
- **Covariance precision:** fp32 (overview plan).
- **Large outputs:** add new large files to `../.gitignore` (`mappers/*.pt` is already there).

Shared code is imported with:
```python
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "common"))
```
