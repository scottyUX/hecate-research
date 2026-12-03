import argparse, copy, os, sys, torch
from pathlib import Path
import pyarrow.parquet as pq
from huggingface_hub import HfFileSystem
from transformers import AutoModelForCausalLM, AutoTokenizer

ROOT = Path(__file__).resolve().parents[1]  # experiments/e08-kv-cache-transfer
sys.path.insert(0, str(ROOT / "common"))
from mapped_cache import add_k_hooks, prefill, apply_mapper, to_cache

ap = argparse.ArgumentParser()
ap.add_argument("--smoke", action="store_true", help="smoke test: 3 prompts, 10 HellaSwag items")
ap.add_argument("--model", default="Qwen/Qwen3-8B")
a = ap.parse_args()

MODEL = a.model
N_PROMPTS, PROMPT_LEN, NEW_TOKENS, N_HS = 50, 256, 32, 200
if a.smoke:
    N_PROMPTS, N_HS = 3, 10
HS_FILES = "datasets/Rowan/hellaswag/data/validation-*.parquet"   # HellaSwag validation set on Hugging Face
dev = "cuda" if torch.cuda.is_available() else "cpu"

# fp32 with TF32 off, so "identical" can mean exactly identical (plan, 2.1)
assert os.environ.get("TORCH_ALLOW_TF32_CUBLAS_OVERRIDE") != "1", "unset TORCH_ALLOW_TF32_CUBLAS_OVERRIDE"
torch.backends.cuda.matmul.allow_tf32 = False

tok = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, device_map=dev).eval()  # straight onto the GPU
c = model.config
eye = torch.eye(c.num_hidden_layers * c.num_key_value_heads * c.head_dim, device=dev)  # identity mapper; torch.eye(n) is an n × n grid with 1s on the diagonal and 0s elsewhere
grab = add_k_hooks(model)


def caches(ids):
    """Cache of every token but the last: the model's own, and after the identity mapper."""
    k, v, own = prefill(model, grab, ids[:, :-1])
    return own, to_cache(model, apply_mapper(k, eye), apply_mapper(v, eye))


with torch.no_grad():
    # 1. Greedy generation: normal vs own cache vs mapped cache
    ids = torch.load(ROOT / "data" / "input_ids.pt")
    change, same_own, same_mapped = 0.0, 0, 0
    for i in range(N_PROMPTS):
        p = ids[i : i + 1, :PROMPT_LEN].to(dev)
        own, mapped = caches(p)
        for x, y in zip(own.layers, mapped.layers):
            change = max(change, (x.keys - y.keys).abs().max().item(), (x.values - y.values).abs().max().item())
        gen = lambda cache=None: model.generate(p, attention_mask=torch.ones_like(p), past_key_values=cache,
                                                max_new_tokens=NEW_TOKENS, do_sample=False)[0, PROMPT_LEN:] #generate returns the prompt followed by the new tokens, we olnly want new ones
        normal = gen()
        same_own += torch.equal(gen(own), normal)
        same_mapped += torch.equal(gen(mapped), normal)
        print(f"prompt {i}: own {same_own}/{i + 1}, mapped {same_mapped}/{i + 1} identical so far", flush=True)

    # 2. HellaSwag: pick the most likely ending, three ways
    fs = HfFileSystem()
    items = pq.read_table(fs.open(sorted(fs.glob(HS_FILES))[0])).to_pylist()[:N_HS]

    def score(ctx, end, cache=None):
        """Sum of the log-probabilities of the ending's tokens."""
        if cache is None:   # normal: context + ending in one pass
            logits = model(torch.cat([ctx, end], 1)).logits[0, ctx.shape[1] - 1 : -1]
        else:               # from a cache of ctx[:-1]: only the last context token + the ending
            logits = model(torch.cat([ctx[:, -1:], end], 1), past_key_values=copy.deepcopy(cache)).logits[0, :-1]
        return torch.log_softmax(logits.float(), -1).gather(-1, end[0][:, None]).sum().item()

    right = {"normal": 0, "own": 0, "mapped": 0}
    for it in items:
        ctx = tok(it["ctx"], return_tensors="pt", add_special_tokens=False).input_ids.to(dev)
        ends = [tok(" " + e, return_tensors="pt", add_special_tokens=False).input_ids.to(dev) for e in it["endings"]] #4 endings
        own, mapped = caches(ctx) #built once per question and reused for the 4 endings
        for way, cache in (("normal", None), ("own", own), ("mapped", mapped)):
            s = [score(ctx, e, cache) / len(text) for e, text in zip(ends, it["endings"])] #list of 4 numbers
            right[way] += s.index(max(s)) == int(it["label"])

acc = {way: 100 * n / len(items) for way, n in right.items()}
print(f"\nlargest change to the cache from the identity mapper: {change:g} (want 0)")
print(f"greedy, own cache:    {same_own}/{N_PROMPTS} identical to normal (want {N_PROMPTS})")
print(f"greedy, mapped cache: {same_mapped}/{N_PROMPTS} identical to normal (want {N_PROMPTS})")
print(f"HellaSwag ({len(items)} items): normal {acc['normal']:.1f}%, own {acc['own']:.1f}%, "
      f"mapped {acc['mapped']:.1f}% (want all three within 0.1 pp)")