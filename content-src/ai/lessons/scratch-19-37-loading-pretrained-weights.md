---
id: scratch-19-37-loading-pretrained-weights
chapter: ai-capstone-projects
title: Loading Pretrained Weights
minutes: 0
---
> Training a 124 million parameter model from scratch is a budget decision; loading a published checkpoint is a Tuesday. This lesson loads pretrained GPT-2 style weights from a safetensors file into the exact architecture from lesson 35, walks the parameter name mapping piece by piece, and sanity generates a continuation to prove the load worked. No network, no third party loaders, no opaque magic.

**Prerequisites:** The Capstone Projects chapter lessons 30 to 36

## Learning Objectives

- Read a safetensors file with the `safetensors` Python library and inspect the tensor names and shapes.
- Map each pretrained parameter name onto a parameter inside the lesson 35 GPT model.
- Handle the two name conventions that differ between published GPT-2 weights and the model in this track: `wte/wpe/h.N.attn.c_attn/c_proj` and `mlp.c_fc/c_proj` versus the locally named `tok_embed/pos_embed/blocks.N.attn.qkv/out_proj` and `mlp.fc1/fc2`.
- Detect and refuse a shape mismatch with a clear error before any weight assignment happens.
- Generate a short continuation with the loaded weights and confirm the tokens come from the loaded distribution, not the randomly initialized one.

## The Problem

Published weights are not packaged for your architecture. They carry the names the original implementation used. The pretrained file has `h.0.attn.c_attn.weight` of shape `(768, 2304)` (no `transformer.` prefix in the published `model.safetensors`); your model expects `blocks.0.attn.qkv.weight`, and because it uses `nn.Linear`, which stores the matrix as `(out_features, in_features)`, it expects `(2304, 768)`: the same matrix, transposed. The same parameter shows up with three subtly different identities (name, shape, byte layout) and the loader has to reconcile all three.

A loader that copies blindly puts the right tensor in the wrong place and you get a model that generates nonsense. A loader that refuses to copy when the shape differs but logs nothing leaves you guessing which tensor failed to land. The loader in this lesson is explicit: every assignment is logged, every shape is checked, and a `LoadReport` summarizes hits, misses, and shape mismatches so you can read what happened.

## The Concept

1. **safetensors file** (`gpt2-stub.safetensors`).
2. **Reader** (`safe_open`).
3. **Parameter name iterator.**
4. **Name mapper** (pretrained -> local).
5. **Shape check.** Match -> step 6. Mismatch -> step 7.
6. **Assign tensor** under `torch.no_grad`, then go to step 8.
7. **Log mismatch, do not assign,** then go to step 8.
8. **LoadReport.**
9. **Generate sanity sample.**

The name mapper is just a function from string to string. The shape check is one if. The assignment happens inside `torch.no_grad()` so autograd does not track the load. The report holds the outcome of every name.

### The GPT-2 naming convention

Published GPT-2 weights live under names like the following (checked against the header of [`openai-community/gpt2` model.safetensors](https://huggingface.co/openai-community/gpt2/tree/main), December 2026):

| Pretrained name | Shape | Meaning |
|-----------------|-------|---------|
| `wte.weight` | (50257, 768) | Token embedding |
| `wpe.weight` | (1024, 768) | Position embedding |
| `h.N.ln_1.weight` | (768,) | LayerNorm 1 scale at block N |
| `h.N.ln_1.bias` | (768,) | LayerNorm 1 shift at block N |
| `h.N.attn.c_attn.weight` | (768, 2304) | Fused QKV linear weight |
| `h.N.attn.c_attn.bias` | (2304,) | Fused QKV linear bias |
| `h.N.attn.c_proj.weight` | (768, 768) | Attention output projection |
| `h.N.attn.c_proj.bias` | (768,) | Attention output projection bias |
| `h.N.ln_2.weight` | (768,) | LayerNorm 2 scale |
| `h.N.ln_2.bias` | (768,) | LayerNorm 2 shift |
| `h.N.mlp.c_fc.weight` | (768, 3072) | MLP fc1 weight |
| `h.N.mlp.c_fc.bias` | (3072,) | MLP fc1 bias |
| `h.N.mlp.c_proj.weight` | (3072, 768) | MLP fc2 weight |
| `h.N.mlp.c_proj.bias` | (768,) | MLP fc2 bias |
| `ln_f.weight` | (768,) | Final LayerNorm scale |
| `ln_f.bias` | (768,) | Final LayerNorm shift |

Three surprises to plan for. The `c_attn`, `c_proj`, `c_fc` linears are stored with the matrix transposed relative to what `nn.Linear.weight` expects. The loader transposes during assignment. The LM head is not in the file at all; the model relies on weight tying with `wte`, so the head is set by aliasing once `wte` lands. The real file also carries one tensor per block that is not a weight, `h.N.attn.bias` of shape `(1, 1, 1024, 1024)`, the causal-mask buffer; the loader should report it as unexpected and skip it.

### The local naming convention

The model in this track uses descriptive names:

| Local name | Meaning |
|------------|---------|
| `tok_embed.weight` | Token embedding |
| `pos_embed.weight` | Position embedding |
| `blocks.N.ln1.scale` | LayerNorm 1 scale at block N |
| `blocks.N.ln1.shift` | LayerNorm 1 shift |
| `blocks.N.attn.qkv.weight` | Fused QKV |
| `blocks.N.attn.qkv.bias` | Fused QKV bias |
| `blocks.N.attn.out_proj.weight` | Attention output projection |
| `blocks.N.attn.out_proj.bias` | Output projection bias |
| `blocks.N.ln2.scale` | LayerNorm 2 scale |
| `blocks.N.ln2.shift` | LayerNorm 2 shift |
| `blocks.N.mlp.fc1.weight` | MLP fc1 |
| `blocks.N.mlp.fc1.bias` | MLP fc1 bias |
| `blocks.N.mlp.fc2.weight` | MLP fc2 |
| `blocks.N.mlp.fc2.bias` | MLP fc2 bias |
| `final_ln.scale` | Final LayerNorm scale |
| `final_ln.shift` | Final LayerNorm shift |

The mapping is a fixed function. The lesson ships it as a dict that the loader iterates.

### The stub fixture

Real GPT-2 small weights are about 0.5 GB (548 MB for `model.safetensors`). The demo does not download them; it generates a small safetensors fixture at first run, with the exact GPT-2 naming convention and shapes for a 4-block model at d_model 192 with a 256-token vocabulary instead of GPT-2's 12 blocks, d_model 768 and 50,257 tokens. The fixture has the right structure to exercise every code path in the loader. Swap the fixture for the real file and the loader works without modification.

## Build It

`code/main.py` implements:

- A small replica of the lesson 35 `GPTModel` so this lesson is self contained.
- `make_pretrained_to_local(num_layers)` which expands the per-layer entries.
- `load_safetensors(model, path)` which iterates names, maps them, checks shape, transposes the conv1d-style weights, and assigns under `torch.no_grad()`. Returns a `LoadReport`.
- `make_stub_safetensors(path, cfg)` which generates a fixture file with the exact pretrained naming convention.
- A demo that creates `outputs/gpt2-stub.safetensors` on first run, builds a fresh model, captures one generated continuation from random init, loads the stub, captures another continuation, prints both, and verifies the two are different (the load actually changed the model).

Run it:
```bash
python3 code/main.py
```
Output: the fixture path, a per-name load log, a `LoadReport` summary, a continuation before the load, a continuation after the load, and a shape mismatch on a single intentionally bad tensor injected into the fixture so the failure path is exercised.

## Stack

- `safetensors` for the on disk format and a streaming reader.
- `torch` for the model and the assignment math.
- No `transformers`, no `huggingface_hub`, no network calls.

## Production patterns in the wild

Three patterns make the loader survive contact with weights you did not create.

**Always validate the file before any assignment.** Open the file, list every tensor name with its dtype and shape, run the full mapping with shape checks, and only on success start assigning. Half-loaded models are silent failure machines.

**Log every assignment with the source name and the destination name.** When something looks wrong, the log tells you which tensor landed where; the alternative is reading hexdumps. The `LoadReport` dataclass in this lesson tracks `loaded`, `missing`, `unexpected`, and `shape_mismatch` lists and prints a summary at the end.

**The LM head is a weight tying alias, not a separate copy.** Setting `model.lm_head.weight = model.tok_embed.weight` after loading `tok_embed` is the canonical pattern. Copying the embedding matrix into a fresh `lm_head.weight` parameter breaks tying and quietly doubles your parameter count.

## Use It

- The loader works for any safetensors file that uses the pretrained naming convention. Real GPT-2 files (small / medium / large / xl) work without code changes; only the model config differs.
- The same pattern extends to LLaMA, Mistral, Qwen weights once you update the name map. The shape checks and the report stay identical.
- Sanity generation after a load is a quick gate: if the post-load samples look like the pre-load samples, the load did not change the model, which means the mapping silently missed every tensor.

Source: [AI Engineering from Scratch, phase 19, 37-loading-pretrained-weights](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/37-loading-pretrained-weights), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why does the loader need a name map?
A: Published GPT-2 weights use names like wte, wpe, h.N.attn.c_attn; the local model uses tok_embed, pos_embed, blocks.N.attn.qkv; the loader translates one onto the other. The two naming conventions are different histories; the map is a literal dict expanded per layer.
Q: What is the conv1d transpose, and which tensors need it?
A: Published GPT-2 stores c_attn, c_proj, and c_fc weights in tensorflow conv1d layout, which is the transpose of what nn.Linear.weight expects; the loader calls .t() on those during assignment. Three suffixes need transposing; biases and LayerNorms are already shaped correctly.
Q: Why is the LM head not in the safetensors file?
A: Weight tying: the LM head shares storage with the token embedding (wte), so loading wte and aliasing lm_head.weight = tok_embed.weight after the load reconstructs the head. Setting lm_head.weight = tok_embed.weight after wte lands restores the alias; copying instead doubles the parameter count.
Q: What does the loader do on a shape mismatch?
A: Records the mismatch in LoadReport.shape_mismatch and refuses to assign, leaving the local parameter untouched. Half loaded models are silent failure machines; refusing to assign keeps the report honest.
Q: Why is the demo's stub fixture not a real GPT-2 download?
A: The demo must run offline and quickly; the stub uses the exact pretrained naming convention so the loader code path is identical, and swapping in a real file changes nothing about the loader. Same code path, smaller payload; the loader works on either.
Q: Why generate a sample before and after the load?
A: If the post-load samples are identical to the pre-load samples, the load did not change the model, which means the mapping silently missed every tensor. Sanity generation is the cheapest gate: a sample fingerprint that fails to change exposes a broken load that the LoadReport summary would not catch on its own.
```

===DEEPER===
## Exercises

1. Add a `dtype` argument to the loader that casts each tensor to a target dtype (`bfloat16`, `float16`, `float32`) during assignment. Confirm a `float32` model can be downcast to `bfloat16` and still generate.
2. Add an `expected_layers` argument that refuses to load a checkpoint whose `h.N` indices do not match the model's `num_layers`.
3. Plug the loader into the lesson 35 generation function and produce two side by side samples: one from random init, one from the loaded fixture.
4. Add an export path: write the current model state into a fresh safetensors file using the pretrained naming convention. Round trip the loader and confirm the report has zero shape mismatches.
5. Extend `NAME_MAP` to handle the LLaMA naming convention (no biases, RMSNorm, fused qkv layout) and re-run the loader on a stub LLaMA fixture you generate.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Name map | "Key remapping" | The function from pretrained tensor names to local parameter names; usually a literal dict with one entry per layer index expanded over a loop |
| Shape mismatch | "Bad shape" | The pretrained tensor exists under the mapped name but its dimensions disagree with the local parameter; the loader refuses to assign and logs the pair |
| Transpose-on-load | "Conv1d layout" | Published GPT-2 stores attention and MLP projections in the transpose of what nn.Linear expects; the loader transposes during assignment |
| Weight tying alias | "Shared LM head" | Setting model.lm_head.weight = model.tok_embed.weight so the head and embedding share storage; the head is not in the file because of this |
| Load report | "Coverage summary" | A small dataclass that tracks loaded, missing, unexpected, and shape_mismatch lists; printing it is how you tell whether the load succeeded |

## Further Reading

- The Capstone Projects chapter lesson 35 for the architecture that receives the weights.
- The Capstone Projects chapter lesson 36 for the training loop that produces a checkpoint of the same shape.
- The LLMs from Scratch chapter lesson 11 (quantization) for what to do with the loaded weights when memory is tight.
- The LLMs from Scratch chapter lesson 13 (building a complete LLM pipeline) for the full lifecycle around load and inference.
