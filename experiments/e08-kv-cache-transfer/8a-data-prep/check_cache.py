"""Checks for part 2 (Table 3 of part2_capture_plan.md); prints Table 4.

    python check_cache.py                        # check cache/ against data/
    python check_cache.py --rerun cache_rerun    # also compare a rerun
    python check_cache.py --partial              # smoke test: don't require all 520

Exits non-zero if any check fails.
"""
import argparse, csv, glob, hashlib, io, json, os, statistics, sys
from pathlib import Path
import torch

ROOT = Path(__file__).resolve().parents[1]  # experiments/e08-kv-cache-transfer

ap = argparse.ArgumentParser()
ap.add_argument("--data", default=str(ROOT / "data"))
ap.add_argument("--cache", default=str(ROOT / "cache"))
ap.add_argument("--rerun", help="dir written by capture.py --out DIR")
ap.add_argument("--partial", action="store_true", help="only check the files that exist")
a = ap.parse_args()

failures = []
def check(name, ok, detail=""):
    print(f"[{'ok' if ok else 'FAIL'}] {name}" + (f": {detail}" if detail else ""))
    if not ok:
        failures.append(name)

manifest = list(csv.DictReader(open(f"{a.data}/manifest.csv", encoding="utf-8")))
stats = json.load(open(f"{a.cache}/capture_stats.json", encoding="utf-8"))
index = list(csv.DictReader(open(f"{a.cache}/index.csv", encoding="utf-8")))
L, H, D, P = stats["layers"], stats["kv_heads"], stats["head_dim"], stats["positions_kept"]
want_dtype = {"bf16": torch.bfloat16, "fp32": torch.float32}[stats["dtype"]]
want_pos = torch.arange(0, stats["seq_len"], stats["stride"])

# ---- Files
idx = [int(r["index"]) for r in index]
files = sorted(glob.glob(f"{a.cache}/seq_*.pt"))
expected = idx if a.partial else list(range(len(manifest)))
check("files", idx == expected and len(files) == len(expected),
      f"{len(files)} files, {len(idx)} in index.csv (want {len(expected)})")
check("no leftover .tmp files", not glob.glob(f"{a.cache}/*.tmp"))

# ---- Each file
bad = {"sha": [], "shape": [], "dtype": [], "positions": [], "id": [], "finite": []}
for r in index:
    n = int(r["index"])
    blob = open(f"{a.cache}/seq_{n:04d}.pt", "rb").read()
    if hashlib.sha256(blob).hexdigest() != r["sha256"]:
        bad["sha"].append(n)
    d = torch.load(io.BytesIO(blob), weights_only=True)
    if d["k"].shape != (L, H, P, D) or d["v"].shape != (L, H, P, D):
        bad["shape"].append(n)
    if d["k"].dtype != want_dtype or d["v"].dtype != want_dtype:
        bad["dtype"].append(n)
    if not torch.equal(d["positions"], want_pos):
        bad["positions"].append(n)
    if d["index"] != n or d["id"] != manifest[n]["id"] or r["id"] != manifest[n]["id"] \
            or r["split"] != manifest[n]["split"]:
        bad["id"].append(n)
    if not (torch.isfinite(d["k"]).all() and torch.isfinite(d["v"]).all()):
        bad["finite"].append(n)

check("sha256 matches index.csv", not bad["sha"], str(bad["sha"][:10]))
check("shapes", not bad["shape"], f"want K, V = {(L, H, P, D)}; bad {bad['shape'][:10]}")
check("dtype", not bad["dtype"], f"want {want_dtype}; bad {bad['dtype'][:10]}")
check("positions", not bad["positions"], f"want 0, {stats['stride']}, …, {int(want_pos[-1])}")
check("index and id match manifest.csv", not bad["id"], str(bad["id"][:10]))
check("no NaN or inf", not bad["finite"], str(bad["finite"][:10]))
check("RoPE round trip exact", stats["k_roundtrip_maxdiff"] == 0, f"max diff {stats['k_roundtrip_maxdiff']}")
check("V matches model cache exactly", stats["v_maxdiff"] == 0, f"max diff {stats['v_maxdiff']}")

losses = [float(r["loss"]) for r in index]
med = statistics.median(losses)
high = [int(r["index"]) for r in index if float(r["loss"]) > med + 3]
check("loss: no text far above the median", not high, f"{len(high)} texts > median + 3 nats: {high[:10]}")

# ---- Rerun
rerun_diff = None
if a.rerun:
    rfiles = sorted(glob.glob(f"{a.rerun}/seq_*.pt"))
    rerun_diff, n_identical = 0.0, 0
    for p in rfiles:
        x = torch.load(p, weights_only=True)
        y = torch.load(f"{a.cache}/{os.path.basename(p)}", weights_only=True)
        diff = max((x["k"].float() - y["k"].float()).abs().max().item(),
                   (x["v"].float() - y["v"].float()).abs().max().item())
        rerun_diff = max(rerun_diff, diff)
        n_identical += open(p, "rb").read() == open(f"{a.cache}/{os.path.basename(p)}", "rb").read()
    check("rerun: files compared", len(rfiles) > 0, f"{len(rfiles)}")
    # bf16 has ~3 significant digits; allow rounding-level differences but report them
    check("rerun: identical or within bf16 rounding", rerun_diff <= 1e-2,
          f"{n_identical}/{len(rfiles)} byte-identical; max abs diff {rerun_diff:g}")

# ---- Table 4
size = sum(os.path.getsize(f) for f in files)
print("\nTable 4:")
print(f"    files written                    {len(files)}")
print(f"    RoPE round trip exact            {stats['k_roundtrip_maxdiff'] == 0} (max diff {stats['k_roundtrip_maxdiff']})")
print(f"    V exact                          {stats['v_maxdiff'] == 0} (max diff {stats['v_maxdiff']})")
print(f"    loss per token min/median/max    {min(losses):.3f} / {med:.3f} / {max(losses):.3f}")
print(f"    rerun max abs difference         {rerun_diff if rerun_diff is not None else '(not run)'}")
print(f"    total size of {a.cache}/{'':<14} {size / 1e9:.2f} GB")
print(f"    peak GPU memory                  {stats['peak_gpu_mem_gb']} GB (last run)")
print(f"    wall time                        {stats['wall_time_s_this_run']} s (last run)")

print("\nALL CHECKS PASS" if not failures else f"\n{len(failures)} FAILED: {failures}")
sys.exit(1 if failures else 0)
