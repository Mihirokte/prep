---
id: scratch-16-02-fipa-acl-heritage
chapter: ai-multi-agent-and-swarms
title: Heritage of FIPA-ACL and Speech Acts
minutes: 0
---
> Before MCP, before A2A, there was FIPA-ACL. The Foundation for Intelligent Physical Agents (FIPA, which became an IEEE Computer Society standards committee in 2005) standardized an agent communication language with twenty-two communicative acts (performatives), the SL content language, and a set of interaction protocols — contract net, subscribe/notify, request-when. Its core ACL specifications reached Standard status in December 2002. It faded from industry because the ontology overhead was too heavy for the web, but the LLM revival of multi-agent systems is quietly reimplementing the same ideas without the formal semantics: JSON contracts stand in for performatives, natural language stands in for ontologies. This lesson reads FIPA-ACL seriously so you can see which 2026 protocol decisions are reinvention, which are novelty, and where the current wave is going to rediscover problems the 2000s already solved.

**Prerequisites:** [Single versus multi-agent](#/study/ai/ai-single-vs-multi-agent)

## Problem

The 2026 agent-protocol landscape is busy: MCP for tools, A2A for agents, ACP for enterprise audit (merged into A2A in August 2025), ANP for decentralized trust, NLIP for natural-language content, plus CA-MCP and many research proposals. Each spec announces itself as foundational.

The honest read is that most of them are rediscovering a very specific twenty-year-old decision tree. Speech-act theory from Austin (1962) and Searle (1969) gave us "utterances are actions." KQML (1993) turned that into a wire protocol. FIPA-ACL (Standard status in 2002) produced the reference standardization: twenty-two communicative acts, the SL content language with its SL0, SL1 and SL2 subsets, interaction protocols for contract-net and subscribe-notify. JADE and JACK were the Java reference platforms. The effort faded around 2010 because the ontology overhead was too heavy and the web was winning.

When you look at MCP's `tools/call`, A2A's task lifecycle, or CA-MCP's shared context store, you are looking at a softer, JSON-native rehash of FIPA decisions. Knowing the heritage tells you two things: which new "innovations" are actually reinventions, and which old failure modes the new specs will rediscover.

## Concept

### Speech acts, in one paragraph

Austin noticed that some sentences do not describe the world — they change it. "I promise." "I request." "I declare." He called these performative utterances. Searle formalized five categories: assertive, directive, commissive, expressive, declarative. KQML (Finin et al., 1993) made this operational for software agents: a message is a performative (the action) plus content (what the action is about). FIPA-ACL cleaned up KQML's gaps and standardized around twenty-two communicative acts.

### The twenty-two FIPA performatives (partial list)

| Performative | Intent |
|---|---|
| `inform` | "I tell you P is true" |
| `request` | "I ask you to do X" |
| `query-if` | "Is P true?" |
| `query-ref` | "What is the value of X?" |
| `propose` | "I propose we do X" |
| `accept-proposal` | "I accept the proposal" |
| `reject-proposal` | "I reject the proposal" |
| `agree` | "I agree to do X" |
| `refuse` | "I refuse to do X" |
| `confirm` | "I confirm P is true" |
| `disconfirm` | "I deny P" |
| `not-understood` | "Your message did not parse" |
| `cfp` | "Call for proposals on X" |
| `subscribe` | "Notify me when X changes" |
| `cancel` | "Cancel the ongoing X" |
| `failure` | "I tried X and failed" |

The full list is in FIPA00037 (FIPA Communicative Act Library Specification); the message envelope is in FIPA00061 (FIPA ACL Message Structure Specification). The point is not to memorize it — the point is that every one of these corresponds to a primitive an LLM protocol eventually re-adds.

### Canonical FIPA-ACL message
```
(inform
  :sender       agent1@platform
  :receiver     agent2@platform
  :content      "((price IBM 83))"
  :language     SL0
  :ontology     finance
  :protocol     fipa-request
  :conversation-id   conv-42
  :reply-with   msg-17
)
```
Seven fields carry the protocol envelope; one field (`content`) carries the payload. The rest of the fields are exactly what you reinvent every time you bolt retries, threading, and ontology onto a JSON protocol.

### The two legacy platforms

**JADE** (Java Agent DEvelopment framework, 1999–2020s) was the most-used FIPA-compliant runtime. Agents extended a base class, exchanged ACL messages, ran inside containers, and coordinated using "behaviors." The interaction-protocol library shipped with contract-net, subscribe-notify, request-when, and propose-accept.

**JACK** (Agent Oriented Software, commercial) emphasized BDI (Belief-Desire-Intention) reasoning on top of FIPA messages. More formal, less adopted.

Both declined once the web stack ate multi-agent use cases. MCP and A2A are the runtime "containers" of 2026.

### Why FIPA faded

- **Ontology overhead.** FIPA required a shared ontology to parse `content`. Agreeing on ontologies is a years-long standards process. The web just used HTTP + JSON.
- **Formal semantics nobody used.** SL (Semantic Language) gave rigorous truth conditions, but most production systems used free-form content and ignored the formalism.
- **Tooling lock-in.** JADE was Java-only; JACK was commercial. Polyglot teams routed around both.
- **The internet won the stack.** REST, then JSON-RPC, then gRPC replaced ACL's transport.

### The LLM revival is FIPA-lite

Compare a FIPA `request` to an MCP `tools/call`:
```
(request                                {
  :sender  agent1                         "jsonrpc": "2.0",
  :receiver tool-server                   "method":  "tools/call",
  :content "(lookup stock IBM)"           "params":  {"name":"lookup_stock",
  :ontology finance                                   "arguments":{"symbol":"IBM"}},
  :conversation-id c42                    "id": 42
)                                        }
```
Same envelope, different syntax. Both carry: who, whom, intent, payload, correlation id. Neither is a revolution over the other — they are different trade-offs on the same design.

The 2025 survey by Ehtesham et al. ("A Survey of Agent Interoperability Protocols: MCP, ACP, A2A, ANP", arXiv:2505.02279) opens its background section with KQML and FIPA-ACL before covering the four modern protocols. Read with that lineage in mind, MCP lines up with tool-use requests, A2A with agent-peer exchanges, ACP with audit trails, and ANP with decentralized-identity extensions. The new specs are ACL descendants with JSON syntax and looser semantics.

### The trade-off, stated plainly

**What FIPA gave you and modern specs drop:**

- Formal semantics — you can prove `inform` implies the sender believes the content.
- A canonical catalog of performatives — you do not have to re-argue "should we have a `cancel`?".
- Decades of interaction-protocol patterns — contract-net, subscribe-notify, propose-accept — with known correctness properties.

**What modern specs give you and FIPA did not:**

- JSON-native payloads compatible with every modern tool.
- Natural-language content that LLMs can interpret without a hand-coded ontology.
- Web-stack transport (HTTP, SSE, WebSocket).
- Capability discovery via live MCP `server/discover` and A2A Agent Cards.

Looser intent semantics for easier implementation. That is the exact trade.

### Interaction protocols worth porting

FIPA took nine interaction protocols to Standard status (request, query, request-when, contract net, iterated contract net, brokering, recruiting, subscribe, propose). Three are worth carrying forward into LLM multi-agent systems:

1. **Contract Net Protocol (CNP).** Manager issues `cfp` (call for proposals); bidders respond with `propose`; manager accepts/rejects. This is the canonical task-market pattern ([Negotiation and Bargaining](#/study/ai/scratch-16-16-negotiation-bargaining) Negotiation).
2. **Subscribe/Notify.** Subscriber sends `subscribe`; publisher sends `inform` whenever the topic changes. This is every event-bus in 2026.
3. **Request-When.** "Do X when condition Y holds." Delayed-action with pre-conditions. The 2026 analog is deferred tasks in durable workflow engines ([Production Runtimes: Queue, Event, Cron](#/study/ai/scratch-14-29-production-runtimes) Production Scaling).

Each maps cleanly onto modern message queues, HTTP + polling, or SSE streaming.

### What breaks when you drop the ontology

Without a shared ontology, agents infer meaning from natural-language content. The documented 2026 failure mode is **semantic drift**: two agents use the same word (`"customer"`) for subtly different concepts, the receiver's agent acts on the wrong interpretation, no schema validator catches it. FIPA's ontology requirement would have rejected the message at parse time.

Mitigations without going full ontology:

- JSON Schema on `content` — rejects structural errors at the wire.
- Typed artifacts (A2A) — rejects wrong modality.
- Explicit performative in the envelope — makes intent unambiguous even when content is natural language.

### The 2026 specs, mapped to speech-act heritage

| Modern spec | FIPA analog | What it keeps | What it drops |
|---|---|---|---|
| MCP `tools/call` | `request` | explicit intent, correlation id | formal semantics, ontology |
| MCP `resources/read` | `query-ref` | explicit intent, correlation id | formal semantics |
| A2A Task lifecycle | contract-net + request-when | async lifecycle, state transitions | formal completeness guarantees |
| A2A streaming events | subscribe/notify | async push | typed-predicate subscription |
| CA-MCP shared context | blackboard (Hayes-Roth 1985) | multi-writer shared memory | logical consistency model |
| NLIP | natural-language content | LLM-native | schema |

Reading the table top to bottom, the pattern is: keep the structural primitive, drop the formalism, let LLMs paper over the ambiguity.

## Build It

`code/main.py` implements a pure-stdlib FIPA-ACL translator. It encodes and decodes the canonical ACL envelope and shows how every MCP / A2A message shape reduces to the same seven fields. The demo:

- Encodes five MCP-style and A2A-style messages as FIPA-ACL.
- Decodes FIPA-ACL back to the modern equivalent.
- Runs a toy Contract Net negotiation between one manager and three bidders using `cfp`, `propose`, `accept-proposal`, `reject-proposal`.

Run:
```
python3 code/main.py
```
The output is a side-by-side trace showing each modern message in both its 2026 JSON form and its FIPA-ACL form, then a round-trip of a contract-net bid. The same protocol primitives survive the round-trip; only the syntax differs.

## Use It

`outputs/skill-fipa-mapper.md` is a skill that reads any agent-protocol spec and produces the FIPA-ACL mapping. Use it before adopting a new protocol to answer: "Is this genuinely new, or is it `inform` with JSON syntax?"

## Ship It

Do not bring FIPA-ACL back. Bring back its checklist:

- What is the intent primitive (performative) of each message?
- Is there a correlation id for request-response and cancellation?
- Is there an explicit content language (JSON-RPC, plain text, structured typed artifact)?
- Are interaction protocols first-class, or are you re-implementing contract-net from scratch?
- What happens when two agents disagree about content meaning (semantic drift)?

Document these five questions for any new protocol before you ship it into production.

Source: [AI Engineering from Scratch, phase 16, 02-fipa-acl-heritage](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/02-fipa-acl-heritage), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why did FIPA-ACL fade from industry even though its design was sound?
A: Parsing content required a shared ontology, and agreeing on ontologies is a years-long standards process while the web just used HTTP and JSON. The formal SL semantics went mostly unused, and JADE being Java-only and JACK commercial pushed polyglot teams around both.
Q: How is an MCP tools/call the same as a FIPA request, and what does it give up?
A: Both carry who, whom, intent, payload and a correlation id, so the envelope is the same with different syntax. MCP drops the formal semantics and the ontology in exchange for JSON-native, web-transport messages that are easier to implement.
Q: What is semantic drift, and why would FIPA have caught it when a modern JSON protocol does not?
A: Two agents use the same word, such as "customer", for subtly different concepts, and the receiver acts on the wrong meaning with no validator noticing. FIPA's required ontology would have rejected the message at parse time.
Q: Without going back to full ontologies, how can you reduce semantic drift?
A: Put JSON Schema on the content to reject structural errors at the wire, use typed artifacts as in A2A to reject the wrong modality, and keep an explicit performative in the envelope so intent stays unambiguous even when content is natural language.
Q: How does the Contract Net Protocol work, and what modern pattern does it correspond to?
A: A manager issues a cfp, bidders respond with propose, and the manager sends accept-proposal or reject-proposal. It is the canonical task-market pattern, and A2A's task lifecycle maps to contract-net plus request-when.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Observe the round-trip encoding. Identify which FIPA performative corresponds to `tools/call`, `resources/read`, and A2A task creation.
2. Extend the contract-net demo with a `cancel` performative that lets the manager withdraw the task mid-bid. What failure case does `cancel` solve that retries alone do not?
3. Read the FIPA Communicative Act Library (http://www.fipa.org/specs/fipa00037/), section 3. Pick one performative not covered in this lesson and describe its modern JSON-RPC analog.
4. Read Ehtesham et al., arXiv:2505.02279. For each of MCP, A2A, ACP, ANP, list the FIPA performative families they keep and drop.
5. Design a minimal JSON-Schema for the `content` field of a `request` performative in your own system. What does that schema give you that pure natural-language does not, and what does it cost?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Speech act | "An utterance that does something" | Austin/Searle: utterances as actions. The theoretical parent of ACL. |
| FIPA | "That old XML thing" | Foundation for Intelligent Physical Agents. Its ACL specifications reached Standard status in 2002; it became an IEEE Computer Society standards committee in 2005. |
| ACL | "Agent Communication Language" | FIPA's envelope format: performative + content + metadata. |
| Performative | "The verb" | The intent class of a message: `inform`, `request`, `propose`, `cfp`, etc. |
| KQML | "FIPA's predecessor" | Knowledge Query and Manipulation Language (1993). Simpler, narrower. |
| Ontology | "Shared vocabulary" | A formal definition of the concepts the content language talks about. |
| SL0 / SL1 | "FIPA content languages" | Subsets (profiles) of FIPA SL, the Semantic Language. SL0, SL1 and SL2 trade expressivity for simplicity. |
| Contract Net | "Task market" | Manager issues cfp; bidders propose; manager accepts. The canonical interaction protocol. |
| Interaction protocol | "Pattern of messages" | A sequence of performatives with known correctness: request-when, subscribe-notify, etc. |

## Further Reading

- [Ehtesham et al. — A Survey of Agent Interoperability Protocols: MCP, ACP, A2A, ANP](https://arxiv.org/abs/2505.02279) — 2025 survey of the four protocols, with a background section on KQML and FIPA-ACL
- [FIPA ACL Message Structure Specification (fipa00061)](http://www.fipa.org/specs/fipa00061/SC00061G.html) — the envelope format, Standard status since December 2002
- [FIPA Communicative Act Library Specification (fipa00037)](http://www.fipa.org/specs/fipa00037/) — the full performative catalog
- [MCP specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) — the current stateless tool-use equivalent of `request`/`query-ref` (current revision as of December 2026, [MCP versioning](https://modelcontextprotocol.io/specification/versioning))
- [A2A specification](https://a2a-protocol.org/latest/specification/) — the modern agent-peer equivalent of contract-net and subscribe-notify
