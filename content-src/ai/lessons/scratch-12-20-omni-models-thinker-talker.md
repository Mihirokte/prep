---
id: scratch-12-20-omni-models-thinker-talker
chapter: ai-multimodal-ai
title: Omni Models: Qwen2.5-Omni and the Thinker-Talker Split
minutes: 0
---
> GPT-4o's product demo in May 2024 was disruptive not because of the underlying model but because of the product shape — a voice interface where you talk, the model sees what the camera sees, and it talks back in under 250ms. The open ecosystem spent the rest of 2024 and 2025 racing to reach that product surface. Qwen2.5-Omni (March 2025) is the reference open design: a Thinker (large text-generating transformer) plus a Talker (parallel speech-generating transformer), linked by streaming speech tokens. Mini-Omni simplified it, Moshi matched its latency, GLM-4-Voice extended it to Chinese. This lesson reads the Thinker-Talker architecture and the latency budget that makes streaming real-time dialogue work.

**Prerequisites:** [Audio-Language Models: Qwen2.5-Omni, Audio Flamingo, GPT-4o Audio](#/study/ai/scratch-06-10-audio-language-models), [MIO and Any-to-Any Streaming Multimodal Models](#/study/ai/scratch-12-16-mio-any-to-any-streaming)

## Learning Objectives

- Split the inference pipeline into Thinker (text reasoning) and Talker (speech synthesis) and explain why parallel streaming works.
- Compute the time-to-first-audio-byte (TTFAB) budget for a conversational interaction, component by component.
- Describe TMRoPE's time-aligned position encoding across vision, audio, and text within the Thinker.
- Name the two real-time conversational patterns, half-duplex and full-duplex, and explain how VAD turn-taking drives the half-duplex handoff.

## The Problem

A real-time voice assistant has to do a lot, fast:

1. Hear the user. Real-time speech tokenization, voice activity detection (VAD) to know when they're done speaking.
2. Optionally see. Camera input at 2-4 FPS, streamed into the Thinker alongside audio.
3. Think. Compose a response conditioned on the conversation history.
4. Speak. Synthesize audio tokens, decode to waveform, stream to the user's speakers.

Each step adds latency. Conversational-feel requires total round-trip < 500ms — below that, the user stops noticing the lag. GPT-4o claims ~250ms. Moshi ~160ms. Qwen2.5-Omni ~350-500ms.

Every component needs to stream. Nothing can be "batch everything then decode."

## The Concept

### Thinker and Talker

Qwen2.5-Omni's decomposition:

- Thinker: a 7B-80B text-generating transformer. Consumes interleaved text + image + audio tokens. Outputs text tokens representing what to say.
- Talker: a smaller speech-generating transformer (200M-1B). Consumes Thinker's text output tokens plus recent speech-context tokens. Outputs discrete speech tokens (residual-VQ indices).
- Speech decoder: a streaming waveform decoder (SNAC, MoVQGAN family) that takes speech tokens to audio samples in real time.

The separation matters. Thinker has to be big for good reasoning. Talker can be small because its job is local — convert text to speech tokens. Bigger Talker is not more expressive; it's slower.

Running both in parallel:

1. Thinker emits text token $t_i$.
2. Talker consumes $t_i$ (via streaming) and emits speech tokens $s_i, s_{i+1}, \ldots, s_{i+k}$.
3. Speech decoder consumes speech tokens as they come and emits audio samples.
4. By the time Thinker is at text token $t_{i+3}$, Talker has already streamed audio for $t_0, \ldots, t_{i+2}$.

### TMRoPE — time-aligned multimodal positions

Thinker needs to integrate image frames (arriving at, say, 4 FPS), audio frames (arriving at 50 frames/second), and text from conversation history. A naive sequence order (all images, then all audio, then text) loses temporal alignment.

TMRoPE assigns absolute timestamps to every token. Vision token at t=2.3s. Audio token at t=2.32s. Text token from the user "stop" at t=2.35s. RoPE rotates attention by timestamp; the model sees them as temporally concurrent.

This is the infrastructure for "he waved while saying hello" to work — the model sees the video frame and the audio at the same conceptual moment.

### Streaming speech synthesis

Speech tokens must stream. Mini-Omni (Xie & Wu, 2024) introduced "language models can hear, talk while thinking in streaming": Thinker output tokens and Talker output tokens interleave in the same sequence. Talker fires as soon as Thinker commits the next text token. No batch boundaries.

Moshi (Défossez et al., October 2024) is the fastest open implementation. 160ms TTFAB on a single A100. Architecture: a single 7B transformer that emits text and speech tokens on alternating positions, with an "inner monologue" that separates the thinking stream from the speaking stream. This is effectively Thinker + Talker fused into one model with careful training.

### VAD and turn-taking

Voice activity detection runs on the input side. Two patterns:

- Half-duplex: user speaks, model listens. Model speaks, user listens. Clear handoff via VAD silence detection (~200ms).
- Full-duplex: both can speak simultaneously. Model can backchannel ("uh-huh") or interrupt. Much harder. Moshi supports this.

Qwen2.5-Omni supports half-duplex by default, with turn-taking via silence threshold. Full-duplex requires application-layer handling.

### Qwen3-Omni (November 2025)

The successor. Qwen3-80B Thinker, larger Talker, improved TMRoPE-v2. Latency close to GPT-4o's 250ms. Open weights. Benchmarks on OmniBench competitive with Gemini 2.0 Live.

### Production latency budget

For a typical streaming interaction:

- Mic -> audio tokens: 40-80ms.
- Prefill (prompt + history): 100-200ms at 7B, much more at 70B.
- First Thinker text token: 40ms.
- Talker processes first text token: 20ms.
- First speech tokens commit: 40ms.
- Residual-VQ decode: 30ms.
- Speech waveform decode: 50-80ms.

Total TTFAB: 320-490ms at 7B, 600-900ms at 70B. Frontier quality usually means 70B+; hence the frontier latency gap.

### Token-rate math

At 16kHz speech with 50 Hz base speech tokens, you need 50 speech tokens per second of output. Talker must emit ≥50 tok/s to keep up. At a typical LLM throughput of 30-80 tok/s on an H100, a small (200-300M) Talker is fast enough; a 7B Talker would fall behind.

This is why small dedicated Talker models exist rather than "just use the main model."

## Use It

`code/main.py`:

- Simulates a Thinker-Talker pipeline with mock token-emission rates.
- Computes TTFAB for configurable model sizes and mic sample rates.
- Demonstrates half-duplex turn-taking with VAD silence threshold.

## Ship It

This lesson produces `outputs/skill-omni-streaming-budget.md`. Given a real-time voice product's target TTFAB and feature set (vision-in, bilingual, full-duplex), picks Qwen2.5-Omni, Qwen3-Omni, Moshi, or Mini-Omni and sizes the Thinker/Talker.

Source: [AI Engineering from Scratch, phase 12, 20-omni-models-thinker-talker](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/12-multimodal-ai/20-omni-models-thinker-talker), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why does Qwen2.5-Omni split speech output into a large Thinker and a small Talker?
A: Good reasoning needs a big model, but converting text into speech tokens is a local job. A bigger Talker is not more expressive, only slower, so the Talker stays at 200M-1B.
Q: Why would a 7B Talker fall behind in real time?
A: With 50 Hz base speech tokens, the Talker must emit at least 50 tokens per second of output audio. Typical LLM throughput is 30-80 tok/s on an H100, which a 200-300M Talker can beat but a 7B Talker cannot.
Q: How do the Thinker and Talker run in parallel during a reply?
A: The Talker consumes each text token as the Thinker emits it and streams speech tokens to the decoder. By the time the Thinker reaches text token t(i+3), audio for earlier tokens is already playing.
Q: What goes wrong without TMRoPE when video, audio and text arrive together?
A: A naive order such as all images, then audio, then text loses temporal alignment. TMRoPE gives every token an absolute timestamp, so a frame at 2.3s and audio at 2.32s are seen as concurrent, which "he waved while saying hello" needs.
Q: Why is there a latency gap between 7B and 70B omni models?
A: Prefill grows with model size, so total time-to-first-audio-byte is 320-490ms at 7B but 600-900ms at 70B. Frontier quality usually needs 70B+, which pushes past the 500ms conversational threshold.
```

===DEEPER===
## Exercises

1. Your target TTFAB is 300ms. On a 7B Thinker and 300M Talker, write out every component's latency.

2. Qwen2.5-Omni uses TMRoPE. Describe what the model sees for a prompt where the user starts speaking at t=1s and the camera catches a gesture at t=1.2s.

3. Full-duplex support requires the model to emit audio while listening. Propose a training data format that teaches this.

4. Read Moshi's paper Section 4. Describe the "inner monologue" separation and why it avoids the Thinker-Talker split.

5. Compute the throughput budget: how fast must a Talker emit tokens to keep up with 16kHz speech at 50 base-layer tokens/sec?

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Thinker | "Reasoning brain" | Large text-generating transformer producing what to say |
| Talker | "Speech-generating mouth" | Small transformer producing discrete speech tokens from Thinker's text |
| TTFAB | "Latency budget" | Time-to-first-audio-byte: from user speech end to first audio sample out |
| TMRoPE | "Time-aligned RoPE" | Position encoding using absolute timestamps across vision, audio, text |
| Half-duplex | "Turn-taking" | User and model alternate; VAD silence detects user-done |
| Full-duplex | "Simultaneous" | Model can speak and listen at the same time; backchannel capable |
| Inner monologue | "Moshi separation" | Single-model design where thinking-stream and speaking-stream interleave |

## Further Reading

- [Xu et al. — Qwen2.5-Omni (arXiv:2503.20215)](https://arxiv.org/abs/2503.20215)
- [Qwen Team — Qwen3-Omni (arXiv:2509.17765)](https://arxiv.org/html/2509.17765v1)
- [Xie & Wu — Mini-Omni (arXiv:2408.16725)](https://arxiv.org/abs/2408.16725)
- [Défossez et al. — Moshi (arXiv:2410.00037)](https://arxiv.org/abs/2410.00037)
- [Zeng et al. — GLM-4-Voice (arXiv:2412.02612)](https://arxiv.org/abs/2412.02612)
