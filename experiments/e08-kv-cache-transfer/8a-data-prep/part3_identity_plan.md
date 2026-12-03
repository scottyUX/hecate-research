# Experiment 8a, Part 3: Identity Tests

Hecate Lab · Experiment 8a, stage 3 (the gate before 8b) · lab DGX Spark · plan · 2 December 2026

Status: run on 2 December 2026; all checks pass. Results in Table 4.

> Moved into `8a-data-prep/` on 2 December 2026, after the run (`mapped_cache.py`
> is now in `../common/`). Commands below are as run, from the experiment
> folder; current commands, including `identity_test.py --smoke`, are in `README.md`.

## 1. Context

Part 1 fixed 520 texts; part 2 saved their keys (RoPE removed) and values. In
8b, a mapper will rebuild each layer's K and V from the other 35 layers. In
8c, the model will be given that rebuilt cache and asked to carry on, and how
well it does is the result.

That needs code that takes a cache, maps it, and hands it back to the model.
If 8c then looks bad, there are two possible causes: the mapper is poor (a
research result), or the code that maps the cache and loads it back is broken
(a bug). From the outside they look the same. Stage 3 rules out the bug before
any real mapper exists. It sends a cache through the whole mapping path with a
mapper that changes nothing (the identity), and checks that the model behaves
exactly as in a normal run.

Three questions:

- Given its own cache, does the model continue exactly as it does when it reads
  the prompt itself?
- After the identity mapping path (flatten, multiply by the identity, unflatten,
  RoPE back on K), is the cache unchanged, and does the model still continue
  exactly as normal?
- Do both still hold when the model scores HellaSwag endings, not just when it
  generates short continuations?


## 2. Method

### 2.1 Setup

**Table 1.** Fixed choices.

| Part | Choice |
|---|---|
| Model | `Qwen/Qwen3-8B` (already downloaded in part 2) |
| Precision | **fp32**, TF32 off (reason below) |
| Mapper format | One `(36864, 36864)` matrix per cache type, acting on one token's K (or V) from all 36 layers × 8 KV heads × 128 dims, flattened in (layer, head, dim) order (2.5) |
| Where K is mapped | Before RoPE: the `k_norm` output, the same thing `capture.py` saves. RoPE goes back on afterwards with the model's own `apply_rotary_pos_emb` |
| Identity mapper | `torch.eye(36864)` for both K and V, 5.4 GB in fp32. The full matrix is used, not a shortcut, so the real multiplication path is tested |
| Prompts | First 256 tokens of texts 0–49 of `data/input_ids.pt`; 32 new tokens each, greedy |
| HellaSwag | First 200 items of the validation set, from the `Rowan/hellaswag` dataset on Hugging Face (Parquet, `data/validation-*`) |
| Where it runs | Lab DGX Spark, GPU |
| Output | Printed results, copied into Table 4 and the log |

### 2.2 The flow

```
prompt = first 256 tokens of text n
   │
   ├── normal: generate(prompt) ──────────────────────────────────────────► output A
   │
   └── prefill tokens 0–254 (k_norm hooks, as in capture.py)
          ├── the model's own cache ── generate(prompt, own cache) ────────► output B
          └── K before RoPE, V
                 └── flatten → × identity → unflatten → RoPE on K → cache
                        └── generate(prompt, mapped cache) ────────────────► output C

Gate: mapped cache = own cache exactly; A = B = C on all 50 prompts;
      HellaSwag accuracy from both caches within 0.1 pp of normal
```

### 2.3 Steps

1. **Load once.** Load the model in fp32 onto the GPU.
   Hook every layer's `k_norm` (as in `capture.py`). Build the identity matrix.
2. **Greedy generation, 50 prompts.** For each prompt:
   - Prefill every token except the last. `generate` has to process at least
     one token itself to predict the next one, so the cache holds tokens 0–254
     and the model handles token 255.
   - From that one pass, keep the model's own cache, and build the mapped
     cache from the hooked K and the cached V.
   - Compare the two caches: the largest absolute difference anywhere.
   - Generate 32 tokens three ways (normal, own cache, mapped cache) and record
     whether B and C are identical to A.
3. **HellaSwag, 200 items.** For each item: tokenize the context and the four
   endings (each with a leading space). Build both caches from the context minus
   its last token. Score each ending as the sum of its tokens' log-probabilities
   divided by its length in characters. Normal: one pass over context + ending.
   From a cache: the last context token + the ending, with a fresh copy of the
   cache for each ending, because running the model adds to the cache. Pick the
   highest-scoring ending, three ways.
4. **Report.** Print the four results in Table 3 and compare them with what's
   expected.

### 2.4 Files written

**Table 2.** Files for part 3.

| File | Holds | In git |
|---|---|---|
| `mapped_cache.py` | The mapping path: `add_k_hooks`, `prefill`, `apply_mapper`, `to_cache`. Reused unchanged in 8b and 8c with real mappers | Yes |
| `identity_test.py` | The gate | Yes |
| `identity/identity_test.log` | The printed output of the full run | No (`*.log` is git-ignored); the numbers go in Table 4 |

### 2.5 Mapper format (fixed here for 8b)

For one token, its K from all layers and heads is one vector of
36 × 8 × 128 = 36,864 numbers. The number for layer `l`, head `h`, dimension `d`
sits at

```
index = l × (8 × 128) + h × 128 + d
```

A mapper `W` has shape `(36864, 36864)`: output number `i` is row `i` of `W`
times the input vector (in code, `flat @ W.T`). K is mapped before RoPE, so the
mapper's inputs and outputs are in the same form as `d["k"]` in the cache files.
V is the same with no RoPE. The covariance tables in stage 4 must use this same
index order. The identity uses only the diagonal, which 8b masks; this is the
one place the diagonal is used.

## 3. Results

**Table 3.** Expected results.

| Check | Expected |
|---|---|
| Identity mapper leaves the cache unchanged | Largest change exactly 0 |
| Greedy, own cache | 50/50 prompts identical to normal |
| Greedy, mapped cache | 50/50 identical |
| HellaSwag, own and mapped cache | Within 0.1 pp of normal (with 200 items, one item is 0.5 pp, so this means the same count) |
| Memory | ~40 GB (33 GB fp32 model, 5.4 GB identity). `device_map` loads the weights straight onto the GPU, so there is never a second copy |
| Wall time | Roughly 20–30 min (estimate: generation is limited by reading 33 GB of weights per token) |

**Table 4.** Results (run 2 December 2026, lab DGX Spark, GB10, NGC PyTorch 26.04,
transformers 5.20.2, fp32, `TORCH_ALLOW_TF32_CUBLAS_OVERRIDE=0`).

| Measurement | Value |
|---|---|
| Largest change to the cache from the identity mapper | 0 |
| Greedy, own cache: prompts identical | 50/50 |
| Greedy, mapped cache: prompts identical | 50/50 |
| HellaSwag accuracy: normal / own / mapped | 57.0% / 57.0% / 57.0% (200 items) |
| Wall time (from `time`) | 22 min 32 s |

All checks pass, so the mapping and loading code is correct and 8b can start.
From here on, any loss of quality in 8c belongs to the mapper. A smoke test (3
prompts, 10 items) ran first and also passed. Its 20% HellaSwag accuracy on the
first 10 items was checked and is not a scoring bug: the same scoring code gives
Qwen3-0.6B-Base 2/10 on those items and 49/100 over the first 100. The absolute
accuracy (57%) uses the simplified scoring in 6 (Notes) and is not comparable
with published numbers.

## 4. Interpretation

- **The cache changes (anything above 0):** the mapping code is wrong. Check the
  flatten/unflatten order, the dtype conversions, and that TF32 is off. Fix this
  before anything else.
- **The cache is unchanged but "own" fails:** loading a cache into the model is
  the problem. Check that the run is fp32, that TF32 is off, and the
  transformers version (the cache API changes between versions). The first
  prompt that differs is where the running count in the progress lines stops
  going up.
- **"Own" passes and "mapped" fails while the cache change is 0:** the two caches
  hold the same numbers, so look at the cache objects themselves (memory layout,
  cache class).
- **Greedy passes but HellaSwag differs:** the scoring path with a cache. Check
  that each ending gets a fresh copy of the cache, and the logit slicing.
- **All checks pass:** the plumbing is correct, and 8b can start. From here on,
  any loss of quality in 8c belongs to the mapper.

## 5. Next: run it

**Table 5.** Work for part 3.

| Order | Task | Does | Done when |
|---|---|---|---|
| 1 | Environment check | Same environment as part 2. `free -h` shows ~45 GB free; `echo $TORCH_ALLOW_TF32_CUBLAS_OVERRIDE` prints nothing | Both true |
| 2 | Smoke test | Set `N_PROMPTS, N_HS = 3, 10` at the top of `identity_test.py`, run it, set them back | Runs to the end; all four results as expected |
| 3 | Full gate | `mkdir -p identity && time python identity_test.py 2>&1 \| tee identity/identity_test.log`, in tmux | All four results as expected |
| 4 | Record | Fill Table 4 from the printed results | Filled in |

## 6. Notes

**Choices made here, not taken from the paper or the overview.**
- fp32 for this test only (2.1).
- Prompts are the first 256 tokens of texts 0–49, with 32 new tokens each. The
  overview says "50 prompts" without saying which.
- HellaSwag scoring is simplified: the raw `ctx` field, endings normalised by
  length in characters, and no lm-eval-harness preprocessing. The absolute
  accuracy won't match published numbers. Only the comparison between the three
  ways matters here, and all three use the same scoring. lm-eval-harness is used
  for real accuracy at stage 9.


**Risks.** About 40 GB of memory on a shared machine: check `free -h` first. The
cache API is version-dependent; part 2 pins transformers 5.20.2, and the code
was tested on 5.24.1. The script reads HellaSwag from Hugging Face on each run.

**Cost.** No new downloads apart from HellaSwag, a few MB; the model is already
cached from part 2. Roughly 20–30 minutes of GPU time, to be measured.

## References

[1] Heo, T. et al. (2026). Cross-Model KV Cache Transfer in LLM Families: A Closed-Form Linear Mapping for Prefill Reuse. NVIDIA. arXiv:2608.03893.

[2] Yang, A. et al. (2025). Qwen3 Technical Report. arXiv:2505.09388.

[3] Zellers, R. et al. (2019). HellaSwag: Can a Machine Really Finish Your Sentence? ACL.