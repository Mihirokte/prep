---
id: lld-concurrency-types
chapter: lld-concurrency-api
title: Three kinds of concurrency problem
minutes: 4
---
LLD concurrency is single-process, shared-memory, multi-threaded — threads racing over an in-memory object (a `Seat`, a `ParkingSpot`, a counter). It's *not* distributed-systems concurrency; if an interviewer asks "and across multiple machines?", name that as a system-design pivot.

Recognising which of three types you face tells you which primitive to reach for:

| Type | What breaks | Fix |
|---|---|---|
| **Correctness** | shared state corrupted by concurrent read-modify-write | locks, atomics, immutability |
| **Coordination** | threads must hand off work or wait on each other | blocking queues, condition variables |
| **Scarcity** | a limited resource is contended | semaphores, resource pools |

Most problems *start* as Correctness and grow Coordination/Scarcity as follow-ups.

The classic Correctness bug is **check-then-act**: "check if the seat is free" then "book it" as two separate steps lets two threads both pass the check before either acts. The fix is making check-and-act *one* atomic operation under a single lock — not two separate locked operations. This exact shape recurs in Parking Lot, Movie Booking, Amazon Locker, and Library ("two members borrow the last copy").

```mermaid
sequenceDiagram
    participant T1 as Thread 1
    participant T2 as Thread 2
    participant Check as Seat free?
    participant Book as Book seat
    T1->>Check: reads free
    T2->>Check: reads free
    Note over T1,Check: both pass the check
    T1->>Book: books it
    T2->>Book: double-books
```

```check
Q: In a package locker system, two users concurrently attempt to reserve the last available locker compartment. To prevent double-booking, how should the reservation logic be implemented?
- Lock to check the locker is free, release, then take a second lock to reserve it.
* Enclose both checking locker availability and updating its reservation state within a single atomic lock boundary.
- Replace locks entirely with a Semaphore initialized to the total count of all lockers in the system.
- Store the locker status in an immutable data structure so readers never block writers.
Why: The check-and-act must be executed as a single atomic operation under one lock so that another thread cannot interleave between checking availability and reserving the compartment. Using two separate locked operations is the classic check-then-act mistake where both threads can pass the check before either reserves. A raw semaphore tracks count rather than preventing races over the specific compartment's state.
```

```recall
Q: What are the three kinds of LLD concurrency problem, and the primitive each points to?
A: Correctness (shared state corrupted by concurrent read-modify-write) -> locks, atomics, or immutability. Coordination (threads must hand off or wait) -> blocking queues or condition variables. Scarcity (a limited resource is contended) -> semaphores or resource pools.
Q: Why does the check-then-act pattern double-book a seat, and what is the fix?
A: Checking "is the seat free" and then booking it as two steps lets two threads both pass the check before either books. The fix is making check-and-act one atomic operation under a single lock, not two separately locked operations.
Q: How is LLD concurrency different from distributed-systems concurrency?
A: LLD concurrency is single-process, shared-memory, multi-threaded (threads racing over an in-memory object). Coordinating across multiple machines is a system-design concern; name that pivot if the interviewer asks about it rather than answering with locks.
```
