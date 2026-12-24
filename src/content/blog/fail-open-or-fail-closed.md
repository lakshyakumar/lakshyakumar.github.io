---
title: "Fail open or fail closed? Two rate limiters, two right answers"
description: I built the same Redis rate limiter twice. One fails closed when Redis is down; the other fails open. Both were the right call, and the reason is the workload.
date: 2026-12-20
tags: [Reliability, Redis, Rate Limiting]
draft: true
---

Every distributed rate limiter depends on something shared, usually Redis. So every distributed rate limiter has to answer an awkward question: **when Redis is unavailable, do you let the request through or turn it away?**

I’ve built this limiter twice, and I answered that question differently each time.

## First, why per-pod limits lie

The naive version keeps a counter in memory on each instance. Configure “200 requests per second”, run six replicas, and you’re really allowing **1,200**. Autoscale to ten and it’s 2,000. The limit you wrote down isn’t the one you enforce.

The fix is a shared token bucket in Redis: one bucket per key, refilled at the configured rate, with the check-and-decrement done atomically in a Lua script so concurrent replicas can’t both spend the last token. On a payments platform I ran this under load at **1,200 rps across 6 instances** and it held the **200 rps** cap.

Then you have to decide what happens when that Redis call fails.

## Case 1: payments. Fail closed.

On the payments platform the limit protected downstream rails and merchant quotas. Going over them had real consequences: provider penalties, throttling of every merchant, and in the worst case money moving faster than the risk checks could keep up.

If Redis was unreachable, the limiter **refused the request** with a clear, retryable error.

The reasoning: a payment that’s rejected can be retried by the client, which already has to handle retries anyway. A burst of payments that should have been limited can’t be taken back. When the cost of letting too much through is far higher than the cost of a retry, fail closed.

## Case 2: a read-heavy document API. Fail open.

At Formidium the same pattern protected the document API behind an internal RAG assistant during an analyst pilot. Peak was around **480 rps across 6 replicas**. The limit was there to stop one runaway client from starving everyone else, not to protect anything that cost money.

If Redis blipped, the limiter **let the request through**.

The reasoning: the workload was read-only, the backend had headroom, and the users were analysts in the middle of their work. Turning away every request because a cache server restarted would have caused a real outage to prevent a theoretical one. When the cost of a few seconds without limits is lower than the cost of refusing everyone, fail open.

## How to decide

| Ask | Fail closed if… | Fail open if… |
|---|---|---|
| What does the limit protect? | Money, third-party quotas, safety | Fairness, internal capacity with headroom |
| Can excess traffic be undone? | No | Doesn’t need to be |
| Can callers retry? | Yes, safely (idempotent) | Retrying would itself be the outage |

Two more things matter more than which way you choose:

- **Make it explicit.** The worst limiter is one whose failure mode is whatever the Redis client library does by default. Write the branch, name it, and test it.
- **Make it visible.** Count the times the limiter fell back, and alert on it. A limiter that has silently failed open for three days is just a counter.

And keep your health probes out of the limiter entirely. Otherwise, during a traffic spike your orchestrator’s probes run out of quota, the pods get marked unhealthy and restarted, and that makes the spike worse.

---

This is one of the 19 items in [Mjolnir](https://github.com/lakshyakumar/mjolnir). If you want to know where your own service stands, [take the two-minute check](/lakshyakumar/play/mjolnir/).
