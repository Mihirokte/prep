---
id: sd-queues
chapter: sd-fundamentals
title: Message queues and streams
minutes: 4
---
A queue decouples a producer from a consumer so slow or bursty work doesn't block the request path. The classic use: return to the user immediately, do the heavy work asynchronously.

```mermaid
sequenceDiagram
    participant User
    participant API
    participant Queue
    participant Worker
    User->>API: upload video
    API->>Queue: enqueue "transcode job"
    API-->>User: 202 Accepted (fast)
    Worker->>Queue: dequeue job
    Worker->>Worker: transcode (slow)
    Worker->>User: notify when done
```

Two flavours:

- **Task queue** (SQS, RabbitMQ) — a job is consumed once and removed. Good for work distribution: send email, resize image, process payment.
- **Log/stream** (Kafka, Kinesis) — an append-only log many consumers read independently at their own offset. Good for event pipelines, analytics, and fan-out to multiple systems.

```mermaid
sequenceDiagram
    participant Prod as Producer
    participant Log as Append-only log
    participant C1 as Analytics
    participant C2 as Search indexer
    participant C3 as Audit
    Prod->>Log: append event
    Log->>C1: offset A
    Log->>C2: offset B
    Log->>C3: offset C
```

The properties to reason about: **delivery** (at-least-once is normal → your consumer must be **idempotent**), **ordering** (global ordering is expensive; per-key ordering via partitions is usually enough), and **backpressure** (what happens when producers outpace consumers — the queue absorbs the burst, which is the point).

```check
Q: A photo-sharing service experiences high latency and HTTP gateway timeouts during traffic spikes because profile images are resized directly inside the web request handler. How should this workflow be redesigned to keep the API responsive?
* Enqueue a resizing task and immediately return an HTTP response to the client, processing the image asynchronously with background workers.
- Keep the resizing work inside the request handler while increasing web server thread pools to handle incoming bursts.
- Switch to an append-only log stream that forces the client to wait until every consumer reads the event.
- Process image resizing synchronously over multiple parallel database connections to eliminate the need for idempotent workers.
Why: A queue decouples the producer from the consumer so heavy or bursty tasks run asynchronously, allowing the API to return immediately to the user. Simply increasing server threads or timeouts in the request handler is a common mistake that still leaves worker threads blocked by slow operations during traffic surges. Asynchronous background processing absorbs the burst while keeping the user request path fast.
```

```recall
Q: What does a queue decouple, and why does that help the request path?
A: It decouples a slow or bursty producer from the consumer, so heavy work runs asynchronously. The API can return immediately, for example 202 Accepted, instead of blocking the user while the work completes.
Q: Task queue versus log/stream, when do you pick each?
A: A task queue consumes each job once and removes it, good for distributing work like sending email. A log/stream is append-only and lets many consumers read independently at their own offset, good for event pipelines and fan-out.
Q: Why must a consumer be idempotent?
A: Delivery is normally at-least-once, so the same message can be delivered more than once. An idempotent consumer produces the same result on a repeat, so a redelivery does not double-charge or double-process.
Q: Why is per-key ordering usually enough instead of global ordering?
A: Global ordering across all messages is expensive to maintain. Partitioning by key preserves order within each key, which is what most systems actually need, like all events for one user staying in order.
```
