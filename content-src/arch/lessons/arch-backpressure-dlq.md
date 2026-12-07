---
id: arch-backpressure-dlq
chapter: arch-messaging
title: Backpressure & dead letter queues
minutes: 4
---
Async messaging introduces two failure modes you must answer for.

**Backpressure** — what happens when producers outpace consumers? Messages pile up. A little buffering is the *point* of a queue (it absorbs bursts), but unbounded growth means rising latency and eventual memory/disk exhaustion. Handling it: let the queue buffer bursts, **scale consumers** when depth grows (autoscale on queue length), and if the source is synchronous, **shed load** — reject or slow producers rather than fall over. The anti-pattern is pretending the queue is infinite.

1. **Producers** enqueue messages, and queue depth grows.
2. **Depth rising?** If yes, autoscale consumers.
3. **Still growing?** Shed load: reject or slow the producers.

**Dead letter queue (DLQ)** — what happens to a message that keeps failing? A consumer that can't process a message (bad data, downstream is down) shouldn't retry it forever and block the queue, nor drop it silently. After N failed attempts the message is moved to a **dead letter queue** — a side queue for poison messages.

```mermaid
sequenceDiagram
    participant Q as Main queue
    participant W as Worker
    participant DLQ as Dead letter queue
    loop attempts 1 to N, while processing fails
        Q->>W: message (attempt n)
        W-->>Q: fail, requeue
    end
    W-->>DLQ: still failing after N attempts, move to DLQ
    Note over DLQ: inspect, fix, replay later
```

The DLQ turns "a bad message silently wedges the pipeline" into "a bad message is set aside for a human to inspect and replay" — which is why it's a standard part of any serious queue design. Pair it with idempotent consumers, since at-least-once delivery means the same message can arrive twice.

```check
Q: A message queue consumer encounters malformed payloads and occasional downstream outages, causing message processing to stall and queue depth to build up. Which design addresses both backpressure and failing messages properly?
* Retry 3 times, then move it to a dead letter queue, and autoscale on queue depth.
- Increase queue storage capacity so the queue buffers all unprocessable messages indefinitely until a fix ships.
- Have consumers retry each unprocessable message continuously, with no attempt limit, until the downstream service recovers.
- Have consumers immediately drop any message that gets a downstream 500 error to prevent backlog.
Why: Moving repeatedly failing messages to a DLQ after N attempts prevents poison messages from wedging the queue, while autoscaling on depth handles backpressure. Retrying endlessly blocks processing capacity, while buffering indefinitely without consumer scaling or dropping messages silently loses data or exhausts memory/disk.
```

```recall
Q: Why is "the queue will buffer it" an unsafe answer to backpressure?
A: Buffering absorbs bursts, but unbounded growth raises latency and eventually exhausts memory or disk; you must scale consumers on depth and, for synchronous sources, shed load rather than treat the queue as infinite.
Q: What problem does a dead letter queue solve that endless retries do not?
A: A poison message retried forever blocks the queue and burns capacity; moving it to a DLQ after N attempts sets it aside for inspection and replay without wedging the pipeline or dropping it silently.
Q: Why must DLQ-based designs pair with idempotent consumers?
A: At-least-once delivery and retries mean the same message can be processed more than once, so consumers must produce the same effect on a duplicate as on the first delivery.
```
