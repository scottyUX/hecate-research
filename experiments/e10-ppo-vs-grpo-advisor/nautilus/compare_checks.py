"""Compare a Nautilus check (G0b' or W') with the Spark's result, issue by issue.

  python3 compare_checks.py g0b <spark/g0b_x86_64.jsonl> <nautilus g0b out>
  python3 compare_checks.py w   <spark/w_swesmith_arm_check.jsonl> <nautilus W out>

Pass = the same 105 issues on both sides, and per issue the same ``ok`` flag,
test counts and (empty) lists of unexpected results. Exit 0 on pass.
"""
import json
import sys

KEYS = {
    "g0b": ["ok", "n_f2p", "n_p2p", "bug_f2p_not_failing", "bug_p2p_not_passing", "gold_not_passing"],
    "w": ["ok", "n_f2p", "n_p2p", "fix_status", "fix_resolved", "fix_not_passing",
          "bug_status", "bug_resolved", "bug_f2p_passing", "bug_p2p_not_passing"],
}


def load(path):
    return {r["instance_id"]: r for r in map(json.loads, open(path)) if r}


def main():
    kind, ref_path, new_path = sys.argv[1:4]
    ref, new = load(ref_path), load(new_path)
    bad = []
    for iid in sorted(set(ref) | set(new)):
        if iid not in new or iid not in ref:
            bad.append(f"{iid}: missing on {'Nautilus' if iid not in new else 'Spark'}")
            continue
        diff = [k for k in KEYS[kind] if ref[iid].get(k) != new[iid].get(k)]
        if diff:
            bad.append(f"{iid}: differs in {diff}")
    n_ok = sum(1 for r in new.values() if r.get("ok"))
    print(f"{kind}: {len(new)} issues on Nautilus, {n_ok} ok; {len(bad)} differences from the Spark")
    for b in bad:
        print("  " + b)
    return 0 if not bad and len(ref) == 105 else 1


if __name__ == "__main__":
    sys.exit(main())
