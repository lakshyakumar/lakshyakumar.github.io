---
title: The cron job that ran on every replica
description: How scaling a payments service from one pod to three quietly tripled our settlement runs, and the twenty lines of Postgres that fixed it.
date: 2026-12-24
tags: [Payments, Postgres, Distributed Systems]
draft: true
---

In the first week of a payments rollout we hit a duplicate charge. The code was correct, the tests were green, and the settlement job did exactly what it was written to do. It just did it three times.

## What happened

Settlement ran on a cron schedule inside the service. On a laptop there is one process, so there is one cron. In production we had scaled to several replicas for throughput, and **every replica had its own scheduler**. Each one woke up on the tick, picked up the same pending batch, and settled it.

Nothing in the job was wrong. The assumption *“this code runs once”* was wrong, and nothing enforced it.

This is one of the most common breakpoints I see when a service first scales horizontally. It hides well, because:

- it never shows up locally or in single-replica staging,
- it’s intermittent in production (replicas drift by milliseconds, so sometimes one wins cleanly), and
- the symptom, a duplicate charge, looks like a payments bug rather than a deployment bug.

## The options

There are a few ways to make a scheduled job run exactly once across replicas:

1. **Run the scheduler somewhere else.** A Kubernetes CronJob or a cloud scheduler fires once and calls the service. This works, but it splits your logic across two deploy surfaces.
2. **A distributed lock in Redis.** Popular, but you now need to think carefully about lock expiry, clock drift and what happens when Redis blips.
3. **Leader election on the database you already trust.** We were already on Postgres, and Postgres has advisory locks.

We picked the third.

## Postgres advisory locks

An advisory lock is a lock on an arbitrary number, owned by a database session. Postgres doesn’t attach any meaning to it; your application does. The useful variant is `pg_try_advisory_lock`, which returns immediately with `true` or `false` instead of waiting.

```go
// Each job gets a stable lock ID.
const settlementLockID = 42_001

func (w *Worker) runSettlementTick(ctx context.Context) error {
    conn, err := w.db.Conn(ctx) // pin one session; the lock belongs to it
    if err != nil {
        return err
    }
    defer conn.Close()

    var acquired bool
    err = conn.QueryRowContext(ctx,
        `SELECT pg_try_advisory_lock($1)`, settlementLockID).Scan(&acquired)
    if err != nil {
        return err
    }
    if !acquired {
        return nil // another replica is the leader for this tick
    }
    defer conn.ExecContext(context.Background(),
        `SELECT pg_advisory_unlock($1)`, settlementLockID)

    return w.settlePendingBatch(ctx)
}
```

Every replica still wakes up on the tick. Exactly one gets the lock and does the work; the rest return immediately. If the leader dies mid-run, its session closes, Postgres releases the lock, and the next tick elects someone else. No TTLs to tune, and no extra infrastructure.

## The part people skip

Leader election stops the job from running *concurrently*. It doesn’t make the job *idempotent*. A leader can still crash halfway through a batch and the next leader will pick it up. So the settlement step itself has to be safe to repeat: each item is claimed and marked settled in the same transaction, and anything already settled is skipped.

Exactly-once execution in a distributed system is really two properties:

- **at most one runner at a time** (the lock), and
- **safe to run again** (idempotent work).

You need both.

## The checklist item

This is now item one on my list whenever a service goes from one replica to many: *find every scheduler, every background loop and every “on startup” hook, and ask what happens when there are five of them.* It’s also in [Mjolnir](https://github.com/lakshyakumar/mjolnir), my open-source production-readiness audit, as *leader election*.

If you’re about to scale out, run that check before your customers do.
