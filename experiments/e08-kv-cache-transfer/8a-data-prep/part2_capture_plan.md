# Experiment 8a, Part 2: Capturing K and V

Hecate Lab · Experiment 8a, stage 2 · 520 texts → 520 cache files · lab DGX Spark · plan · 2 December 2026

> Moved into `8a-data-prep/` on 2 December 2026, after the run. Commands below
> are as run, from the experiment folder; current commands are in `README.md`.

## 1. Context

Part 1 fixed 520 texts of exactly 1,024 Qwen3 tokens in `data/input_ids.pt`:
texts 0–499 for calibration, 500–519 held out. A rerun gave identical files.
Part 2 runs each text once through Qwen3-8B and saves what the model computed
in attention: the keys (with RoPE removed) and the values at every 4th
position. Later stages fit and test the mapper [1] on these files, not on the
model. Source and target are both Qwen3-8B, so this one capture serves both
sides.

Three questions:

- Do the saved keys and values match what the model itself uses, once RoPE is
  put back?
- Does a rerun produce the same files, or close enough to make no difference?
- Did the model see the right tokens? This is a check that part 1's
  `input_ids.pt` is being read correctly.

Status: run on 2 December 2026; all checks pass. Results in Table 4.

## 2. Method

### 2.1 Setup

**Table 1.** Fixed choices.

| Part | Choice |
|---|---|
| Input | `data/input_ids.pt`, 520 × 1,024 `int64`, unchanged from part 1 |
| Model | `Qwen/Qwen3-8B`, revision `b968826d9c46dd6066d109eabc6255188de91218`, 16.4 GB of bf16 weights |
| Model shape | 36 layers, 32 query heads, 8 KV heads, head dim 128, RoPE θ = 1,000,000 (from the model's `config.json`) |
| Precision | bf16 throughout, `attn_implementation="sdpa"` |
| Batch | One text per forward pass, no padding and no attention mask |
| Positions kept | Every 4th: 0, 4, 8, …, 1020 (256 positions) |
| What is saved | K before RoPE, V, and the kept positions, for all 36 layers and 8 KV heads |
| Where it runs | Lab DGX Spark, NGC PyTorch container, GPU |
| Output | `cache/seq_0000.pt` … `cache/seq_0519.pt` |

### 2.2 The flow

```
data/input_ids.pt (520 × 1,024)
        │  row i
        ▼
Qwen3-8B forward pass (GPU, bf16)
        │  hooks on every layer's attention
        ├── k_norm output ── K before RoPE ── keep every 4th position ──┐
        ├── v_proj output ── V ───────────── keep every 4th position ──┤
        │                                                               ▼
        │                                               cache/seq_{i:04d}.pt (~38 MB)
        └── model's own cache (K after RoPE, V) ── used only to check, then dropped
```

The full cache for one text is about 151 MB. It exists only on the GPU during
the forward pass. Keeping 256 of the 1,024 positions leaves about 38 MB to
write to disk.

### 2.3 Steps

1. **Load once.** Load the model at the pinned revision in bf16 onto the GPU.
   Put two forward hooks on each of the 36 layers:
   - `self_attn.k_norm`. In Qwen3, `k_proj` → `k_norm` → RoPE, so the output of
     `k_norm` is the key just before RoPE. Capturing it here removes RoPE
     without any reverse rotation, so no rounding error is added.
   - `self_attn.v_proj`. V never gets RoPE.
2. **One pass per text.** Feed row *i* of `input_ids.pt` with `labels` set to
   the same ids, so the pass also returns the language-model loss (step 4).
3. **Keep every 4th position and check.** Each hook keeps positions
   0, 4, …, 1020 and reshapes to (8 heads, 256 positions, 128). Then, before
   saving:
   - apply RoPE to the captured K at the kept positions, using the model's own
     `rotary_emb` and `apply_rotary_pos_emb`, and compare with the model's
     cached K at the same positions;
   - compare the captured V with the model's cached V.

   Both should match exactly: they are the same bf16 operations on the same
   inputs.
4. **Loss check.** Record the mean loss per token for each text. FineWeb-Edu
   is ordinary English prose, so Qwen3-8B should land at a few nats per token.
   A much higher loss means the wrong tokens reached the model (for example an
   off-by-one row, or the ids read as the wrong type).
5. **Save.** Write `cache/seq_{i:04d}.pt` (format in 2.6), write it to a
   temporary name and rename it when done, so a crash never leaves a
   half-written file. Skip texts whose file already exists, so an interrupted
   run can resume.
6. **Finish.** Write `cache/index.csv` (one line per file, columns in 2.6) and
   `cache/capture_stats.json`.

### 2.4 A worked example

Text 0 is the LANL page (`manifest.csv` line 0), and row 0 of `input_ids.pt`
starts `[54, 408, 88, 647, …]` = *"Wendy Vogan McNeil stood in the control
room"*. One forward pass runs all 1,024 tokens through the 36 layers. In
layer 0, `k_norm` gives a 1,024 × 8 × 128 tensor of pre-RoPE keys. The hook
keeps rows 0, 4, …, 1020 and turns it into 8 × 256 × 128. The same happens for
V and for the other 35 layers. After the RoPE check passes and the loss is
recorded, `cache/seq_0000.pt` is written: K and V of shape (36, 8, 256, 128)
each, plus `positions` = [0, 4, …, 1020].

### 2.5 Files written

**Table 2.** Outputs of part 2.

| File | Holds | Size | In git |
|---|---|---|---|
| `cache/seq_0000.pt` … `seq_0519.pt` | K (pre-RoPE), V and positions for one text | ~37.8 MB each, ~19.6 GB in total | No |
| `cache/index.csv` | One line per file: index, split, id, loss, sha256 of the file | ~60 KB | Yes |
| `cache/capture_stats.json` | Model revision, library versions, wall time, peak GPU memory, check results | ~1 KB | Yes |

Sizes: 36 × 8 × 256 × 128 values × 2 bytes = 18.9 MB for K, the same for V.
Saving in fp32 would double that to about 39 GB, so the bf16 dtype is checked
before each save.

### 2.6 Format of one file

```python
d = torch.load("cache/seq_0203.pt")
d["k"]          # (36, 8, 256, 128) bf16 — layer, KV head, position, head dim; RoPE removed
d["v"]          # (36, 8, 256, 128) bf16
d["positions"]  # (256,) int64 = 0, 4, 8, …, 1020 — where each row sat in the 1,024-token text
d["index"]      # 203 — row of input_ids.pt and line of manifest.csv
d["id"]         # FineWeb-Edu id, copied from manifest.csv, so a file is never paired with the wrong text
```

Columns of `index.csv`: `index`, `split` (calibrate or held_out, copied from
the manifest), `id`, `loss`, `sha256`. Later stages can check the hashes
before they trust a file.

### 2.7 Code sketch (to be tested before the run)

```python
import torch
from transformers import AutoModelForCausalLM
from transformers.models.qwen3.modeling_qwen3 import apply_rotary_pos_emb

MODEL, REV, STRIDE, SEQ_LEN = "Qwen/Qwen3-8B", "b968826d9c46dd6066d109eabc6255188de91218", 4, 1024
ids = torch.load("data/input_ids.pt")
model = AutoModelForCausalLM.from_pretrained(
    MODEL, revision=REV, dtype=torch.bfloat16, attn_implementation="sdpa").cuda().eval()
pos = torch.arange(0, SEQ_LEN, STRIDE, device="cuda")          # 256 kept positions
L, H, D = 36, 8, 128

grab = {}
for l, layer in enumerate(model.model.layers):
    a = layer.self_attn
    # k_norm out: (1, 1024, 8, 128), the key before RoPE
    a.k_norm.register_forward_hook(
        lambda m, i, o, l=l: grab.__setitem__(("k", l), o[0, pos].transpose(0, 1)))
    # v_proj out: (1, 1024, 8*128)
    a.v_proj.register_forward_hook(
        lambda m, i, o, l=l: grab.__setitem__(("v", l), o[0].view(SEQ_LEN, H, D)[pos].transpose(0, 1)))

with torch.inference_mode():
    for n in range(len(ids)):
        x = ids[n:n + 1].cuda()
        out = model(x, labels=x, use_cache=True)
        k = torch.stack([grab["k", l] for l in range(L)])     # (36, 8, 256, 128)
        v = torch.stack([grab["v", l] for l in range(L)])
        cos, sin = model.model.rotary_emb(v, pos[None])
        for l in range(L):
            cached = out.past_key_values.layers[l]
            k_rope, _ = apply_rotary_pos_emb(k[l][None], k[l][None], cos, sin)
            assert torch.equal(k_rope[0], cached.keys[0][:, pos])
            assert torch.equal(v[l], cached.values[0][:, pos])
        # save {"k", "v", "positions", "index", "id"} to cache/seq_{n:04d}.pt (temp name, then rename)
```

The cache attribute names (`past_key_values.layers[l].keys`) were checked
against transformers 5.20.2. Use the same version on the Spark, or check them
again.

## 3. Results (what is expected)

**Table 3.** Expected results.

| Check | Expected | A problem if |
|---|---|---|
| Files | 520 files, `seq_0000` … `seq_0519`; `index` and `id` in each match `manifest.csv` | Missing files, or an id that doesn't match its line |
| Shapes and dtype | K and V (36, 8, 256, 128) bf16; positions = 0, 4, …, 1020 | Any other shape, or fp32 |
| RoPE round trip | RoPE re-applied to K equals the model's cached K exactly | Any difference: the hook is in the wrong place |
| V | Equal to the model's cached V exactly | Any difference |
| Finite | No NaN or inf in K or V | Any |
| Loss | A few nats per token, similar across texts | Far higher on many texts: wrong tokens fed in |
| Rerun | Rerunning 5 texts gives identical files, or a max difference at bf16 rounding level | Larger differences |
| Disk | ~19.6 GB in `cache/` | Much more (fp32) |
| Memory | Peak GPU memory a little above the 16.4 GB of weights | Out of memory |

**Table 4.** Results (run 2 December 2026, lab DGX Spark, GB10, NGC PyTorch 26.04, transformers 5.20.2).

| Measurement | Value |
|---|---|
| Files written | 520 of 520; sha256, shapes, dtype, positions and ids all match |
| RoPE round trip exact (all 520 × 36 layers) | Yes, max difference 0.0 |
| V exact | Yes, max difference 0.0 |
| Mean loss per token (min / median / max) | 1.059 / 2.350 / 3.867 nats; no text more than 3 nats above the median |
| Rerun on 5 texts: max abs difference | 0.0; 5 of 5 files byte-identical |
| Total size of `cache/` | 19.63 GB |
| Peak GPU memory | 18.67 GB |
| Wall time | 279 s for texts 5–519, model load included (~0.5 s per text); texts 0–4 were the smoke test, 211 s including the 16.4 GB model download |

All checks in Table 3 pass, so the 520 cache files are fixed and stage 3 can fit
the mapper on files 0–499. No deviations from the plan: the RoPE check ran at
`--tol 0`.

## 4. Interpretation

- **The RoPE round trip fails:** the hook is not where the key sits just before
  RoPE (for example, a new transformers version changed the attention code).
  Fix it before anything else; every later stage assumes the keys have no RoPE.
- **V doesn't match:** the hook or the reshape is wrong (head order, or
  position order).
- **Loss is high on many texts:** the wrong tokens reached the model. Check
  that row *n* of `input_ids.pt` is used for file *n*, and that the ids are
  loaded as integers.
- **A rerun differs by more than bf16 rounding:** something isn't fixed
  (model revision, attention kernel, or library version). Pin it and capture
  again. Small rounding-level differences from GPU kernels are acceptable,
  but record them.
- **All checks pass:** the 520 cache files are fixed for the rest of the
  experiment, and stage 3 can fit the mapper on files 0–499.

## 5. Next: build the code

**Table 5.** Work for part 2.

| Order | Task | Does | Done when |
|---|---|---|---|
| 1 | Environment check | NGC container on the Spark; transformers 5.20.2; `free -h` and `df -h` for ~20 GB of free disk; download the model at the pinned revision | Model loads in bf16 on the GPU; one forward pass runs |
| 2 | `.gitignore` | Add `cache/*.pt` for this experiment. The repo's `data/cache/` rule only covers the repo root | `git status` doesn't show the `.pt` files |
| 3 | `capture.py` | Steps 1–6 above, with `--only 0-4` for quick tests and `--out` for the rerun | One text captured, all checks pass |
| 4 | Full run | All 520 texts, in tmux | 520 files, `index.csv` and `capture_stats.json` written |
| 5 | `check_cache.py` | Reloads every file; checks shapes, dtype, ids, finiteness and hashes; prints Table 4. `--rerun DIR` compares files | All checks pass |
| 6 | Rerun check | `capture.py --only 0-4 --out cache_rerun`, then `check_cache.py --rerun cache_rerun` | Identical, or within bf16 rounding |
| 7 | Keep a copy | Decide whether to copy `cache/` off the Spark (see 6, Notes) | Decided and recorded |

## 6. Notes

**Choices made here, not taken from the paper.**
- Capturing keys at `k_norm` rather than undoing RoPE on the cached keys.
- bf16 storage.
- Keeping position 0 among the 256.
- One text per pass.

Keeping every 4th position comes from the part 1 plan and hasn't been checked
against the paper's own setup in this document.

**Open questions to settle before stage 3.**
- **Position 0.** The first token of a sequence usually acts as an attention
  sink, and its keys and values can be much larger than the rest. If it stays
  among the calibration rows, it could pull a least-squares fit. It's cheap to
  keep in the files; whether the mapper uses it is a stage 3 choice.

  *First look (2 December 2026, one text, `seq_0203`):* position 0 is a sink,
  and it shows in V, not K. Position 0's V size ÷ the other positions' is
  0.53–1.15 in layers 0–6, then **0.05–0.26 in layers 7–35**. Averaged over all
  layers it is 1.37 vs 12.6. K is mostly 0.8–1.3, with a few layers at
  0.42–0.67 (4, 5, 8, 10, 11, 12, 35); `k_norm` keeps key sizes in a narrow
  range. So position 0 will *not* pull a least-squares fit: its V is tiny and
  carries little weight in the squared error. The risk is the reverse. The fit
  can neglect position 0 while the model attends to it heavily. For 8b: report
  reconstruction error at position 0 separately, and confirm the pattern over
  more texts (for example `seq_0000`–`seq_0009`).
- **Source and target are the same model (decided 2 December 2026).** Both
  sides of the mapper are Qwen3-8B at the pinned revision, so this one capture
  serves both. No second capture or second model download is needed.

**Risks.** The Spark is shared and ARM-based: check `free -h` and GPU use
before loading 16.4 GB, run in tmux, and check that packages have aarch64
builds. 19.6 GB of output: check free disk first. A crash mid-run is handled
by resuming from the existing files (step 5).

**Durability.** The repo's convention is to copy run outputs off the machine
(`HECATE_ARTIFACTS_URI`). The cache can always be rebuilt from
`input_ids.pt` plus the pinned model revision. So it's a choice between about
20 GB of storage and the wall time of a re-capture. `index.csv` with its
hashes goes in git either way, so a re-capture can be checked against the
original.

**Cost.** Downloading 16.4 GB of weights once; 520 forward passes of 1,024
tokens (expected to take minutes on the Spark's GPU, to be measured); about
19.6 GB written.

## References

[1] Heo, T. et al. (2026). Cross-Model KV Cache Transfer in LLM Families: A Closed-Form Linear Mapping for Prefill Reuse. NVIDIA. arXiv:2608.03893.

[2] Yang, A. et al. (2025). Qwen3 Technical Report. arXiv:2505.09388.
