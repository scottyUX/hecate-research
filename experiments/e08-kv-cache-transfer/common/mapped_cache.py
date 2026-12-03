"""Part 3 (reused in 8b and 8c): the mapping path. See 8a-data-prep/part3_identity_plan.md.

Scripts in the stage folders import it with:
    sys.path.insert(0, str(ROOT / "common")); from mapped_cache import ...

Prefill a prompt, map every layer's K and V, and build a cache the model accepts.

The mapper acts on one token at a time. That token's K from every layer and KV
head is flattened in (layer, head, dim) order: 36 x 8 x 128 = 36,864 numbers for
Qwen3-8B. It is multiplied by a (36864, 36864) matrix; V is done the same way.
K is mapped before RoPE (the k_norm output, the same thing capture.py saves),
and RoPE is applied afterwards with the model's own function.
"""
import torch
from transformers import DynamicCache
from transformers.models.qwen3.modeling_qwen3 import apply_rotary_pos_emb


def add_k_hooks(model):
    """Hook every layer's k_norm, as capture.py does. On each forward pass the
    returned dict fills with layer -> K before RoPE, shape (1, T, H, D)."""
    grab = {}
    for l, layer in enumerate(model.model.layers):
        layer.self_attn.k_norm.register_forward_hook(lambda m, i, o, l=l: grab.__setitem__(l, o))
    return grab


def prefill(model, grab, ids):
    """One forward pass over ids (1, T). Returns K before RoPE and V, each
    (L, H, T, D), plus the model's own cache."""
    grab.clear()
    cache = model(ids, use_cache=True).past_key_values
    k = torch.stack([grab[l][0].transpose(0, 1) for l in range(len(cache.layers))]) #stack 36 layers
    v = torch.stack([layer.values[0] for layer in cache.layers])
    return k, v, cache


def apply_mapper(x, W):
    """x (L, H, T, D) -> (L, H, T, D): each token's L*H*D numbers times W, in fp32."""
    L, H, T, D = x.shape
    flat = x.permute(2, 0, 1, 3).reshape(T, L * H * D).float()   # one row per token
    return (flat @ W.T).reshape(T, L, H, D).permute(1, 2, 0, 3).to(x.dtype)


def to_cache(model, k, v):
    """K before RoPE and V, each (L, H, T, D), at positions 0..T-1 -> a DynamicCache.
    RoPE goes back on K exactly as the model applies it."""
    pos = torch.arange(k.shape[2], device=k.device)[None] #0 to T-1
    cos, sin = model.model.rotary_emb(v, pos) #v is passed only so the tables come out with right number type and on right device
    cache = DynamicCache()
    for l in range(k.shape[0]): 
        k_rope, _ = apply_rotary_pos_emb(k[l][None], k[l][None], cos, sin)
        cache.update(k_rope.contiguous(), v[l][None].contiguous(), l)
    return cache