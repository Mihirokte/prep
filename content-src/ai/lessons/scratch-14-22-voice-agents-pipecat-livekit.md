---
id: scratch-14-22-voice-agents-pipecat-livekit
chapter: ai-agent-engineering
title: Voice Agents: Pipecat and LiveKit
minutes: 0
---
> Voice agents are a first-class production category in 2026. Pipecat gives you a Python frame-based pipeline (VAD → STT → LLM → TTS → transport). LiveKit Agents bridges AI models to users over WebRTC. Hosted voice platforms advertise roughly 500–600ms end-to-end latency on their fastest stacks.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [The five workflow patterns](#/study/ai/ai-workflow-patterns)

## Learning Objectives

- Describe Pipecat's frame-based pipeline: DOWNSTREAM (source→sink) and UPSTREAM (control).
- Name the canonical voice pipeline stages and which transports Pipecat supports.
- Explain how LiveKit Agents' `AgentSession` runs either a speech-to-speech (realtime) model or an STT → LLM → TTS pipeline, and when each fits.
- Summarize 2026 production latency expectations and how they drive architecture choices.

## The Problem

Voice agents are not a text loop with TTS bolted on. Latency budgets are brutal (~600ms), partial audio is the default, turn detection is a model, and transports range from telephony SIP to WebRTC. Either you build a frame-based pipeline (Pipecat) or you lean on a platform (LiveKit).

## The Concept

### Pipecat (pipecat-ai/pipecat)

- Python frame-based pipeline framework.
- `Frame` → `FrameProcessor` chain.
- Two flow directions:
  - **DOWNSTREAM** — source → sink (audio in, TTS out).
  - **UPSTREAM** — feedback and control (cancellation, metrics, barge-in).
- `PipelineWorker` (formerly `PipelineTask`, now a deprecated alias) manages lifecycle with events (`on_pipeline_started`, `on_pipeline_finished`, `on_idle_timeout`) and observers for metrics/tracing/RTVI ([PipelineWorker docs](https://docs.pipecat.ai/api-reference/server/pipeline/pipeline-worker), as of December 2026).

Typical pipeline:
```
VAD (Silero) → STT → LLM (context alternates user/assistant) → TTS → transport
```
Transports include Daily, LiveKit, SmallWebRTCTransport, FastAPI WebSocket, WhatsApp, and native SIP.

Pipecat Flows adds structured conversations (state machines). Pipecat Cloud is the managed runtime.

### LiveKit Agents (livekit/agents)

- Bridges AI models to users over WebRTC.
- Key concepts: `Agent`, `AgentSession`, `entrypoint`, `AgentServer`.
- One orchestrator, `AgentSession`, since Agents 1.0. It replaced the 0.x classes `MultimodalAgent` and `VoicePipelineAgent` (now deprecated) and runs either shape without changing app logic ([v0 to v1 migration guide](https://docs.livekit.io/reference/migration-guides/v0-migration/python)):
  - **Realtime (speech-to-speech) model** — direct audio via OpenAI Realtime or equivalent.
  - **STT → LLM → TTS pipeline** — cascade that gives text-level control.
- Semantic turn detection via a transformer model.
- Native MCP integration.
- Telephony via SIP.
- LiveKit Inference gives STT, LLM, TTS and realtime models through LiveKit Cloud credentials, with no per-provider API keys; open-source plugins cover a wider range of providers.

### Commercial platforms

Vapi (advertises responses under 500ms, [Vapi platform](https://vapi.ai/platform)) and Retell (latency "as low as 600ms" from end of user speech to agent response, [Retell docs](https://docs.retellai.com/reliability/check-estimated-latency)) are hosted voice platforms (both as of December 2026). Pick a platform when you want a managed voice stack without a WebRTC team.

### Where this pattern goes wrong

- **No barge-in handling.** User interrupts; agent keeps talking. Requires UPSTREAM cancel frames in Pipecat, equivalent in LiveKit.
- **STT confidence ignored.** Low-confidence transcripts fed to the LLM as if gospel. Gate on confidence or request confirmation.
- **TTS mid-sentence cutoff.** When the pipeline cancels mid-utterance, TTS needs to know or cut audio.
- **Latency budget ignored.** Every component adds 50–200ms. Sum your chain before shipping.

### Illustrative latency budget

Rough planning ranges per stage, not measured benchmarks; measure your own stack:

- VAD: 20–60ms
- STT partial: 100–250ms
- LLM first token: 150–400ms
- TTS first audio: 100–200ms
- Transport RTT: 30–80ms

Vendor anchors: Vapi and Retell advertise about 500–600ms on their fastest stacks; Vapi's own build playbook plans around a total budget of roughly 1,000ms ([Vapi playbook](https://vapi.ai/playbook/build)), and its engineering blog says conversational flow breaks above 1,200ms ([How we solved latency at Vapi](https://vapi.ai/blog/how-we-solved-latency-at-vapi)).

## Build It

`code/main.py` is a frame-based toy pipeline with:

- `Frame` types (audio, transcript, text, tts_audio, control).
- `Processor` interface with `process(frame)`.
- A five-stage pipeline (VAD → STT → LLM → TTS → transport) as scripted processors.
- An UPSTREAM cancel frame to demonstrate barge-in.

Run it:
```
python3 code/main.py
```
The trace shows normal flow and a barge-in cancel that stops TTS mid-utterance.

## Use It

- **Pipecat** for full control — custom processors, Python-first, pluggable providers.
- **LiveKit Agents** for WebRTC-first deployments and telephony.
- **Vapi / Retell** for hosted voice agents without a WebRTC team.
- **OpenAI Realtime / Gemini Live** for direct audio-in/audio-out (a realtime model inside LiveKit's `AgentSession`).

## Ship It

`outputs/skill-voice-pipeline.md` scaffolds a Pipecat-shaped voice pipeline with VAD + STT + LLM + TTS + transport plus barge-in handling.

Source: [AI Engineering from Scratch, phase 14, 22-voice-agents-pipecat-livekit](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/22-voice-agents-pipecat-livekit), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which two flow directions does a Pipecat pipeline use?
A: DOWNSTREAM (source to sink) and UPSTREAM (feedback, cancel, barge-in). Frames flow downstream source-to-sink and upstream for control and cancellation.
Q: What is the canonical Pipecat voice pipeline?
A: VAD -> STT -> LLM -> TTS -> transport. VAD detects voice activity, STT transcribes, LLM responds, TTS speaks, transport delivers.
Q: What replaced LiveKit's MultimodalAgent and VoicePipelineAgent in Agents 1.0?
A: AgentSession, one orchestrator that runs either a realtime speech-to-speech model or an STT->LLM->TTS pipeline. The pipeline gives text-level control; the realtime model gives direct audio.
Q: What is barge-in and how is it handled?
A: The user interrupts while the agent is speaking; UPSTREAM cancel frames stop TTS mid-utterance. Barge-in is user interruption; UPSTREAM cancellation is how Pipecat handles it cleanly.
Q: What end-to-end latency do hosted voice platforms advertise?
A: About 500-600 ms. Vapi advertises under 500 ms and Retell as low as 600 ms; Vapi's playbook budgets about 1,000 ms total and says flow breaks above 1,200 ms.
Q: What goes wrong if STT confidence is ignored?
A: Low-confidence transcripts feed the LLM as if gospel, producing wrong answers; gate on confidence or ask for confirmation. Treating low-confidence STT as truth is a top voice-agent failure mode.
Q: Why does the lesson recommend summing component latencies before shipping?
A: Every component adds 50-200 ms; the sum determines whether the experience feels broken. Sum the chain (VAD + STT + LLM + TTS + transport) before shipping; targets are tight.
```

===DEEPER===
## Exercises

1. Add a metrics observer to your toy pipeline: count frames per stage per second. Where does latency accumulate?
2. Implement confidence-gated STT: below threshold, request "could you repeat that?"
3. Add semantic turn detection: simple rule — if transcript ends with "?", end of turn.
4. Read Pipecat's transport docs. Swap the stdlib transport for the SmallWebRTCTransport config (stub).
5. Measure an OpenAI Realtime vs STT+LLM+TTS cascade on the same query. What latency cost does text-level control carry?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Frame | "Event" | Typed unit of data in the pipeline (audio, transcript, text, control) |
| Processor | "Pipeline stage" | Handler with process(frame) |
| DOWNSTREAM | "Forward flow" | Source to sink: audio in, speech out |
| UPSTREAM | "Feedback flow" | Control: cancel, metrics, barge-in |
| VAD | "Voice activity detection" | Detects when user is speaking |
| Semantic turn detection | "Smart end-of-turn" | Model-based decision that the user is done |
| AgentSession | "LiveKit orchestrator" | Runs a realtime model or an STT + LLM + TTS pipeline; replaced the 0.x agent classes |
| MultimodalAgent | "Direct audio agent" | Deprecated LiveKit 0.x class: audio in, audio out |
| VoicePipelineAgent | "Cascade agent" | Deprecated LiveKit 0.x class: STT + LLM + TTS cascade |

## Further Reading

- [Pipecat docs](https://docs.pipecat.ai/getting-started/introduction) — frame-based pipeline, processors, transports
- [LiveKit Agents docs](https://docs.livekit.io/agents/) — WebRTC + voice primitives
- [Vapi](https://vapi.ai/) — managed voice platform
- [Retell AI](https://www.retellai.com/) — managed voice, latency-benchmarked
