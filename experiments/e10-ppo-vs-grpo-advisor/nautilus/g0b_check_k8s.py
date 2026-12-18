"""E10 G0b' on Nautilus: spark/g0b_check.py with each fresh container a Kubernetes pod.

Same checks, test command and result rows as spark/g0b_check.py (compare with
spark/g0b_x86_64.jsonl: same ``ok`` flag, F2P/P2P counts and empty lists for
every issue). Only the container calls change: a pod per issue from
advisor-models' container_backend.KubeBackend instead of ``docker run``.
One difference, recorded: Docker ran the check with ``--network none``; a pod
has the cluster network (the tests make no network calls).

Usage (inside the e10cx-main pod, advisor-models on PYTHONPATH):
  E10_CONTAINER_BACKEND=k8s python3 g0b_check_k8s.py <image> <instances.jsonl> <out.jsonl> [workers]
"""
import concurrent.futures as cf
import json
import re
import sys

from advisor_models.swe_smith.container_backend import KubeBackend, pod_name

IMAGE, INSTANCES, OUT = sys.argv[1:4]
WORKERS = int(sys.argv[4]) if len(sys.argv) > 4 else 8
TEST_CMD = "pytest --disable-warnings --color=no --tb=no --verbose"
LINE = re.compile(r"^(\S+::\S+)\s+(PASSED|FAILED|ERROR|SKIPPED|XFAIL|XPASS)")
KUBE = KubeBackend()


def sh(pod, cmd, stdin=None):
    p = KUBE.exec(pod, ["bash", "-c", cmd], input=stdin.encode() if stdin is not None else None,
                  timeout=900, check=False)
    return p.returncode, p.stdout + p.stderr


def run_tests(pod):
    _, out = sh(pod, f"source /opt/miniconda3/etc/profile.d/conda.sh && conda activate testbed && {TEST_CMD}")
    status = {}
    for line in out.splitlines():
        m = LINE.match(line.strip())
        if m:
            status[m.group(1)] = m.group(2)
    return status


def base(inst):
    return {"split": inst["split"], "instance_id": inst["instance_id"]}


def check(inst):
    name = pod_name("g0b-" + inst["instance_id"].split(".")[-1])
    KUBE.delete(name)
    KUBE.start(name, IMAGE, ["sleep", "2h"], role="g0b", workdir="/testbed", memory="4Gi")
    try:
        rc, out = sh(name, f"git checkout -q {inst['instance_id']}")
        if rc:
            return {**base(inst), "ok": False, "why": "checkout failed: " + out[-200:]}
        rc, out = sh(name, "git checkout HEAD~1 -- $(git diff --name-only HEAD HEAD~1)")
        if rc:
            return {**base(inst), "ok": False, "why": "test restore failed: " + out[-200:]}
        bug = run_tests(name)
        rc, out = sh(name, "git apply -R -", stdin=inst["patch"])
        if rc:
            return {**base(inst), "ok": False, "why": "reverse patch failed: " + out[-200:]}
        gold = run_tests(name)
    finally:
        KUBE.delete(name)
    f2p, p2p = inst["f2p"], inst["p2p"]
    bug_f2p_not_failing = [t for t in f2p if bug.get(t) == "PASSED"]
    bug_p2p_not_passing = [t for t in p2p if bug.get(t) != "PASSED"]
    gold_not_passing = [t for t in f2p + p2p if gold.get(t) != "PASSED"]
    ok = not (bug_f2p_not_failing or bug_p2p_not_passing or gold_not_passing)
    return {**base(inst), "ok": ok, "n_f2p": len(f2p), "n_p2p": len(p2p),
            "bug_f2p_not_failing": bug_f2p_not_failing, "bug_p2p_not_passing": bug_p2p_not_passing,
            "gold_not_passing": gold_not_passing}


if __name__ == "__main__":
    rows = [json.loads(l) for l in open(INSTANCES)]
    with cf.ThreadPoolExecutor(WORKERS) as ex, open(OUT, "w") as f:
        for r in ex.map(check, rows):
            f.write(json.dumps(r) + "\n")
            f.flush()
            print(("OK  " if r["ok"] else "BAD ") + r["split"] + " " + r["instance_id"], flush=True)
