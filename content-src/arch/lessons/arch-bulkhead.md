---
id: arch-bulkhead
chapter: arch-cross-cutting
title: Bulkhead and cell-based isolation
minutes: 4
---
Isolate resources — thread pools, connection pools, or whole deployment units — per dependency or per tenant, so one dependency's failure or one tenant's abusive load can't exhaust resources shared by everything else. Named after ship bulkheads that keep a hull breach from sinking the whole vessel.

**When it wins:** multi-tenant systems, or any system calling several downstream dependencies with very different reliability profiles. Without a bulkhead, one flaky dependency's slow calls can consume the entire thread pool and starve calls to healthy dependencies too.

**Bulkhead at scale — cell-based architecture.** AWS's Well-Architected Framework treats cell-based architecture explicitly as a bulkhead pattern applied to whole deployment units: "a cell-based architecture uses multiple isolated instances of a workload... each cell is independent, does not share state with other cells, and handles a subset of the overall workload requests." A request is routed to exactly one cell (via a partition key cached at login), and a failure inside a cell cannot escape it. InfoQ's 2025 trends panel calls it out as a rising resilience technique, connected to a string of 2025 cloud outages where one shared service or config change triggered cascading failures across everything.

1. **Request** -> router, carrying its partition key.
2. **Router** -> one cell per subset: subset A -> Cell 1, subset B -> Cell 2, subset C -> Cell 3.

```check
Q: An API gateway routes checkout traffic to both an essential payment gateway and a secondary fraud scoring API. When the fraud scoring API experiences high latency, the entire gateway becomes unresponsive to all checkout requests. How should this be resolved using the bulkhead pattern?
- Route all downstream API calls through one shared HTTP connection pool with a uniform 30-second timeout.
- Apply cell-based partitioning by routing all requests to a single massive cluster sharing one global database.
- Retry failed calls to the fraud provider indefinitely on the same threads until the provider responds.
* Give each downstream dependency its own isolated connection pool so slow fraud calls cannot starve payments.
Why: Isolating connection or thread pools per dependency ensures that if the fraud service degrades, its queue or pool fills up without exhausting resources allocated to the payment gateway. Sharing a single connection pool across all services allows one slow downstream dependency to consume all connections and starve healthy dependencies. Sharing one global database fails to establish isolated cell boundaries, and retrying indefinitely worsens thread starvation.
```

```recall
Q: What resource exhaustion does a bulkhead prevent that a timeout alone does not?
A: One flaky dependency's slow calls consuming the entire shared thread or connection pool and starving calls to healthy dependencies; isolating a pool per dependency contains that blast radius.
Q: How does cell-based architecture apply the bulkhead idea at deployment scale?
A: Each cell is an independent instance of the whole workload handling a subset of requests with no shared state, so a failure inside one cell cannot escape to the others.
Q: Why is a partition key central to cell-based isolation?
A: It routes each request to exactly one cell deterministically, so a tenant or request stays contained in its cell and a cell failure affects only that subset of traffic.
```
