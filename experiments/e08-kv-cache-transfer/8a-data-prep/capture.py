"""Part 2: run each text once through Qwen3-8B and save K (RoPE removed) and V
at every 4th position. See part2_capture_plan.md.

    python capture.py --only 0-4                 # smoke test
    python capture.py                            # all 520 texts (resumes if interrupted)
    python capture.py --only 0-4 --out cache_rerun   # rerun check

Writes cache/seq_{i:04d}.pt, cache/progress.jsonl, cache/index.csv and
cache/capture_stats.json.
"""
import argparse, csv, hashlib, io, json, os, platform, statistics, time
from pathlib import Path
import torch, transformers
from transformers import AutoModelForCausalLM
from transformers.models.qwen3.modeling_qwen3 import apply_rotary_pos_emb

MODEL, REVISION = "Qwen/Qwen3-8B", "b968826d9c46dd6066d109eabc6255188de91218"
DTYPES = {"bf16": torch.bfloat16, "fp32": torch.float32}
ROOT = Path(__file__).resolve().parents[1]  # experiments/e08-kv-cache-transfer

ap = argparse.ArgumentParser()
ap.add_argument("--data", default=str(ROOT / "data"), help="dir with input_ids.pt and manifest.csv from part 1")
ap.add_argument("--out", default=str(ROOT / "cache"))
ap.add_argument("--only", help="range of text indices, e.g. 0-4 (inclusive)")
ap.add_argument("--stride", type=int, default=4, help="keep every Nth position")
ap.add_argument("--model", default=MODEL)
ap.add_argument("--revision", default=REVISION, help="'' for a local model dir")
ap.add_argument("--device", default="cuda")
ap.add_argument("--dtype", default="bf16", choices=DTYPES)
ap.add_argument("--tol", type=float, default=0.0,
                help="max abs difference allowed in the RoPE/V checks (plan expects exact: 0)")
ap.add_argument("--overwrite", action="store_true", help="recapture texts whose file already exists")
a = ap.parse_args()
dtype = DTYPES[a.dtype]

# ---- inputs from part 1
ids = torch.load(f"{a.data}/input_ids.pt")
manifest = list(csv.DictReader(open(f"{a.data}/manifest.csv", encoding="utf-8")))
assert ids.dtype == torch.int64 and ids.dim() == 2, (ids.dtype, ids.shape)
assert len(manifest) == len(ids), "manifest.csv and input_ids.pt disagree on the number of texts"
SEQ_LEN = ids.shape[1]
if a.only:
    lo, hi = map(int, a.only.split("-"))
    todo = list(range(lo, hi + 1))
else:
    todo = list(range(len(ids)))
assert 0 <= min(todo) and max(todo) < len(ids), "--only is out of range"

# ---- model
t0 = time.time()
# device_map loads the weights straight onto the device. Loading on CPU and then
# calling .to(device) would briefly hold two copies (~33 GB), and on the Spark
# CPU and GPU share the same memory.
model = AutoModelForCausalLM.from_pretrained(
    a.model, revision=a.revision or None, dtype=dtype, attn_implementation="sdpa",
    device_map=a.device).eval()
cfg = model.config
L, H, D = cfg.num_hidden_layers, cfg.num_key_value_heads, cfg.head_dim
pos = torch.arange(0, SEQ_LEN, a.stride, device=a.device)  # kept positions
P = len(pos)
print(f"model {a.model}: {L} layers, {H} KV heads, head dim {D}; keeping {P} of {SEQ_LEN} positions", flush=True)

# Qwen3 attention: k_proj -> k_norm -> RoPE. The k_norm output is the key just
# before RoPE, so hooking it removes RoPE with no reverse rotation.
grab = {}
for l, layer in enumerate(model.model.layers):
    att = layer.self_attn
    # k_norm out: (1, T, H, D) -> (H, P, D)
    att.k_norm.register_forward_hook(
        lambda m, i, o, l=l: grab.__setitem__(("k", l), o[0, pos].transpose(0, 1)))
    # v_proj out: (1, T, H*D) -> (H, P, D)
    att.v_proj.register_forward_hook(
        lambda m, i, o, l=l: grab.__setitem__(("v", l), o[0].view(SEQ_LEN, H, D)[pos].transpose(0, 1)))

os.makedirs(a.out, exist_ok=True)
progress_path = f"{a.out}/progress.jsonl"
done = {}
if os.path.exists(progress_path):
    for line in open(progress_path, encoding="utf-8"):
        r = json.loads(line)
        done[r["index"]] = r

if a.device.startswith("cuda"):
    torch.cuda.reset_peak_memory_stats()

# ---- capture
n_new, t_loop = 0, time.time()
with torch.inference_mode():
    for n in todo:
        path = f"{a.out}/seq_{n:04d}.pt"
        if os.path.exists(path) and n in done and not a.overwrite:
            continue
        grab.clear()
        x = ids[n:n + 1].to(a.device)
        out = model(x, labels=x, use_cache=True)

        k = torch.stack([grab["k", l] for l in range(L)])  # (L, H, P, D)
        v = torch.stack([grab["v", l] for l in range(L)])

        # Checks against the model's own cache (post-RoPE K, and V)
        cos, sin = model.model.rotary_emb(v, pos[None])
        k_diff = v_diff = 0.0
        for l in range(L):
            cached = out.past_key_values.layers[l]
            k_rope, _ = apply_rotary_pos_emb(k[l][None], k[l][None], cos, sin)
            k_diff = max(k_diff, (k_rope[0].float() - cached.keys[0][:, pos].float()).abs().max().item())
            v_diff = max(v_diff, (v[l].float() - cached.values[0][:, pos].float()).abs().max().item())
        finite = bool(torch.isfinite(k).all() and torch.isfinite(v).all())
        if k_diff > a.tol or v_diff > a.tol or not finite:
            raise SystemExit(f"text {n}: check failed: RoPE round trip max diff {k_diff}, "
                             f"V max diff {v_diff}, finite {finite}. Nothing saved for this text.")
        assert k.dtype == v.dtype == dtype

        rec = {"k": k.cpu().contiguous(), "v": v.cpu().contiguous(), "positions": pos.cpu(),
               "index": n, "id": manifest[n]["id"]}
        buf = io.BytesIO()
        torch.save(rec, buf)
        blob = buf.getvalue()
        with open(path + ".tmp", "wb") as f:  # write, then rename: no half-written files
            f.write(blob)
        os.replace(path + ".tmp", path)

        r = {"index": n, "split": manifest[n]["split"], "id": manifest[n]["id"],
             "loss": round(out.loss.item(), 6), "sha256": hashlib.sha256(blob).hexdigest(),
             "bytes": len(blob), "k_roundtrip_maxdiff": k_diff, "v_maxdiff": v_diff}
        with open(progress_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(r) + "\n")
        done[n] = r
        n_new += 1
        print(f"seq_{n:04d}  loss {r['loss']:.3f}  k_rt {k_diff:g}  v {v_diff:g}  "
              f"{(time.time() - t_loop) / n_new:.2f} s/text", flush=True)

# ---- index.csv and capture_stats.json (cover every text captured so far)
rows = [done[n] for n in sorted(done)]
with open(f"{a.out}/index.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["index", "split", "id", "loss", "sha256"])
    for r in rows:
        w.writerow([r["index"], r["split"], r["id"], r["loss"], r["sha256"]])

losses = [r["loss"] for r in rows]
stats = {
    "model": a.model, "revision": a.revision, "dtype": a.dtype, "attn_implementation": "sdpa",
    "torch": torch.__version__, "transformers": transformers.__version__,
    "device": torch.cuda.get_device_name() if a.device.startswith("cuda") else platform.processor() or a.device,
    "layers": L, "kv_heads": H, "head_dim": D, "seq_len": SEQ_LEN, "stride": a.stride, "positions_kept": P,
    "texts_captured": len(rows), "texts_total": len(ids),
    "captured_this_run": n_new,
    "k_roundtrip_maxdiff": max((r["k_roundtrip_maxdiff"] for r in rows), default=None),
    "v_maxdiff": max((r["v_maxdiff"] for r in rows), default=None),
    "loss_min": min(losses, default=None),
    "loss_median": statistics.median(losses) if losses else None,
    "loss_max": max(losses, default=None),
    "total_bytes": sum(r["bytes"] for r in rows),
    "peak_gpu_mem_gb": round(torch.cuda.max_memory_allocated() / 1e9, 2) if a.device.startswith("cuda") else None,
    "wall_time_s_this_run": round(time.time() - t0, 1),
}
with open(f"{a.out}/capture_stats.json", "w", encoding="utf-8") as f:
    json.dump(stats, f, indent=2)
print(json.dumps(stats, indent=2))
