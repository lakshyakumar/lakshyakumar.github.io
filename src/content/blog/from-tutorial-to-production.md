---
title: "From Tutorial to Production: How I Turned a 200-line URL Shortener into a Service I'd Actually Deploy"
description: "Taking a 200-line Go URL shortener to something I would actually deploy: circuit breakers, distributed rate limits, leader election, observability, graceful shutdown and more."
date: 2026-05-03
tags: ["Go", "Production-Readiness", "Mjolnir"]
medium: https://medium.com/@lklsquare/from-tutorial-to-production-how-i-turned-a-200-line-url-shortener-into-a-service-id-actually-c8cd135d70d1
---

_A walkthrough of every change that took a tutorial-grade Go service and made it pageable, scalable, and boring — in the best way._

![](https://cdn-images-1.medium.com/max/1024/1*Q8_B18WV_SGNQvKUHK9HgA.jpeg)

> TL;DR
>
> I turned a 200-line URL shortener into a production-grade Go service. The 19 things I had to add are universal — same checklist works for Node, Python, Java, Rust, anything. I packaged the whole audit as a language-agnostic skill called **mjolnir** that points an AI agent at any backend repo, walks the checklist, and renders a WORTHY / NOT WORTHY verdict with stack-specific recommendations for whatever's missing.
>
> **Repo:** [github.com/lakshyakumar/mjolnir](https://github.com/lakshyakumar/mjolnir)
>
> **Install for Claude Code / Cowork:**
>
> git clone https://github.com/lakshyakumar/mjolnir.git ~/.claude/skills/mjolnir
>
> Restart your session, then ask any agent: _“audit this repo with mjolnir.”_
>
> **Use with any other agent (Cursor, Aider, Continue, your own):** point it at the audit.md file in the repo — the instructions are written in generic verbs (_"read the manifest file"_, _"search the source tree for…"_) so any agent with file-read and search tools can execute it. Or just open checklist.md and walk it yourself; it's a normal markdown checklist.
>
> If you’d rather see the full reasoning before reaching for the tool, read on.

### The starting point

A URL shortener is the “hello world” of backend interview prep. Take a long URL, return a short key, redirect on lookup. Two endpoints. A hash function. A map\[string\]string. You can write it in an afternoon.

I wrote that version. It worked. curl returned 301s. I felt clever for about ten minutes.

Then I asked myself an uncomfortable question: **what would it actually take to deploy this?** Not “what would impress an interviewer,” but what would I want in place before I let real traffic touch it, before I gave somebody else the pager, before I trusted it to not silently lose data on the third Tuesday of the month.

The answer turned out to be a checklist. Sixteen items. Most of them are not glamorous. None of them are optional.

This article is the diff between those two versions. The repo is [here](https://github.com/lakshyakumar/production-ready-url-shortner-server) if you’d rather read code than prose.

### What “basic” looked like

The starting service was about as bare as it gets:

-   One main.go with handlers, business logic, and a SQL query mashed together.
-   A single \*sql.DB passed around as a global.
-   No timeouts. Anywhere.
-   A log.Println here, a fmt.Printf there.
-   Errors returned as c.JSON(500, gin.H{"error": err.Error()}) — leaking internals to the client and giving the client no stable code to match on.
-   Run with go run. Deploy by… well, I hadn't thought that far.

It is a perfectly fine sketch. It is not a service.

### The changes, in the order I made them

I’m going to walk through this in roughly the order I made the changes, because the order matters more than people admit. You can’t add tracing on top of a service that has no context discipline. You can’t add a circuit breaker if your DB calls aren’t going through a single seam. Each change unlocks the next.

### 1\. Layered architecture, with interfaces at the boundaries

The first move was the most boring and the highest-leverage. I broke the monolithic main.go into layers:

```
cmd/api/main.go              # composition root
internal/api/                # HTTP — Gin router, handlers, middleware
internal/service/            # business logic
internal/repository/         # SQL
internal/model/              # plain data
internal/platform/           # cross-cutting infra (db, redis, logger, observability)
```

The trap I almost walked into: importing the database package from service, then noticing the breaker needed to log via slog, and then realizing slog needed config, and suddenly I had a circular import I couldn't unwind without a refactor.

The cure is a one-liner you’ll find in every clean-architecture book but rarely take seriously until it bites you: **define interfaces where they’re consumed, not where they’re implemented.**

```
// internal/repository/url_repo.go
type URLRepository interface {
    GetByShortKey(ctx context.Context, key string) (*model.URL, error)
    Create(ctx context.Context, u *model.URL) error
    // ...
}
```

The service depends on repository.URLRepository. The implementation lives in the same package. The database package implements repository.Router — but repository doesn't import database. Imports flow one direction: cmd → api → service → repository → model, and platform/\* is leaf-level infrastructure that satisfies interfaces from inner rings.

You don’t _feel_ the value of this until you write your first unit test. Then you feel it forever.

### 2\. Context everywhere, with discipline

Go’s context.Context is the single most important type in any production service, and it's the one most tutorials hand-wave away.

I added three rules and enforced them everywhere:

1.  **Every handler has a deadline.** Not the request’s natural lifetime — an explicit one.

```
ctx, cancel := context.WithTimeout(c.Request.Context(), 10*time.Second)
   defer cancel()
```

1.  **Every DB call has a deadline.**

```
const dbCallTimeout = 5 * time.Second
```

context.WithTimeout only _shortens_ a deadline, so the handler's tighter ctx still wins when it should. 3. **Detached background work uses a fresh context.** When I needed to log a redirect _after_ sending the response, I deliberately did not inherit the request context — it's already canceled by the time the goroutine runs:

```
go func() {
       bgCtx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
       defer cancel()
       repo.UpdateLastUsed(bgCtx, id)
   }()
```

Context **values** got the same hygiene. No more c.Set("ip", ip) and c.Get("ip") with stringly-typed keys. Typed helpers, in one file:

```
type contextKey string
const clientIPKey contextKey = "client_ip"

func WithClientIP(ctx context.Context, ip string) context.Context { ... }
func GetClientIP(ctx context.Context) string                       { ... }
```

This sounds pedantic until two packages collide on "user" as a key in production and you spend an afternoon figuring out why.

### 3\. A real connection pool — with a circuit breaker

The basic version called sql.Open and prayed. The production version uses pgx, two pools (primary + optional replica), and a circuit breaker on each pool.

```
// router.go
func (r *poolRouter) Reader() repository.DBTX {
    if r.replica != nil && r.replica.cb.State() != gobreaker.StateOpen {
        return r.replica
    }
    return r.primary
}
```

The interesting part isn’t the breaker library. It’s deciding **which errors should count as failures**. A unique\_violation is the caller's fault, not the database's — counting it would trip the breaker on perfectly healthy traffic. A connection refused is real. A context cancellation from a client who hung up is neither.

I ended up classifying by SQLSTATE prefix:

```
func shouldCount(err error) bool {
    if err == nil { return false }
    if errors.Is(err, repository.ErrNotFound) { return false }
    if errors.Is(err, context.Canceled)       { return false }
    if errors.Is(err, context.DeadlineExceeded) { return true }
    var pgErr *pgconn.PgError
    if errors.As(err, &pgErr) {
        switch pgErr.Code[:2] {
        case "23", "42": return false                     // constraint / syntax
        case "53", "57", "58", "08", "XX": return true    // resource / system
        }
    }
    return true
}
```

This is the kind of code that looks trivial in a blog post and saves your weekend in production.

### 4\. Distributed rate limiting via Redis

In-process rate limiting is a lie if you ever run more than one replica — and you will. The basic version had a golang.org/x/time/rate limiter per process. Behind a load balancer with three replicas, that's a 3× quota. Behind ten replicas, 10×.

The fix: Redis fixed-window counters keyed by client IP.

```
INCR rl:<ip>:<window_bucket>
EXPIRE rl:<ip>:<window_bucket> <window_seconds>   # only on first hit
```

Every replica hits the same Redis. The cap holds regardless of replica count. Two more decisions paid off later:

-   **Bounded Redis timeout.** A 100ms RedisOpTimeout per call, so a Redis blip doesn't cascade into API latency.
-   **Fail-open.** If Redis is unreachable, the limiter logs a warning and lets the request through. Availability of the API beats strict rate limiting during a Redis incident. Whether you agree depends on your threat model — but make the choice consciously, don’t let it be an accident of how if err != nil falls.

### 5\. Leader election for the cleanup cron

The shortener has a cleanup job that purges URLs unused beyond a threshold. With one replica, you call it from a time.Ticker. With many replicas, every replica fires the ticker, and you race to delete the same rows.

You don’t need ZooKeeper for this. You need pg\_try\_advisory\_lock:

```
func (l *Locker) Run(ctx context.Context, key int64, fn func(context.Context) error) error {
    conn, _ := l.pool.Acquire(ctx); defer conn.Release()
    var got bool
    _ = conn.QueryRow(ctx, "SELECT pg_try_advisory_lock($1)", key).Scan(&got)
    if !got { return nil }
    defer conn.Exec(context.Background(), "SELECT pg_advisory_unlock($1)", key)
    return fn(ctx)
}
```

Every replica’s ticker fires. Exactly one wins the lock per tick. The lock is session-scoped — if the leader crashes, Postgres releases it on connection close. No stuck-leader scenario, even on kill -9.

I love this primitive. It’s free, it ships with a database I already trust, and it’s six lines of code.

### 6\. The full observability triangle

Logs, traces, metrics. They answer different questions, and once I’d wired them up I never wanted to write a service without them again.

**slog for "what happened."** Stdlib, JSON to stdout, slog.InfoContext(ctx, ...) so the request context flows. Every fmt.Printf and log.Println got deleted with prejudice.

**OpenTelemetry for “where was time spent.”** The trick I’m proudest of here: tracing is _optional but always wired_. If OtelExporterEndpoint is empty, a no-op TracerProvider is installed:

```
if cfg.ExporterEndpoint == "" {
    otel.SetTracerProvider(noop.NewTracerProvider())
    return func(context.Context) error { return nil }, nil
}
```

That means otelgin, otelpgx, and redisotel are _always_ in the request path — no if cfg.TracingEnabled branches anywhere — they just become near-zero-cost calls when no exporter is configured. Dev environments don't need a collector. Prod just sets the env var.

**Prometheus for “is anything trending the wrong way.”** A custom prometheus.Registry (not the global default), HTTP RED metrics, rate-limit decisions, Go runtime collectors. The discipline that matters: **bounded cardinality.** The route label is always the Gin route template (/:key, /shorten) — never the raw URL. Otherwise your metrics backend dies and takes your wallet with it.

### 7\. pprof, on a private port

\_ "net/http/pprof" is one line. The catch is that the default registration puts it on http.DefaultServeMux, which is also where most people serve their API. That's a security incident waiting to happen — /debug/pprof/profile?seconds=300 will pin a CPU and leak symbol tables to anyone who can reach it.

The fix: a _separate_ HTTP server on a private port, hosting both pprof and /metrics:

```
debugMux := http.NewServeMux()
debugMux.Handle("/debug/pprof/", http.DefaultServeMux)  // pprof registers on the default mux
debugMux.Handle("/metrics", observability.Handler(metricsReg))
```

Two surfaces, one firewall rule. Plus runtime.SetBlockProfileRate(1) and runtime.SetMutexProfileFraction(1) at startup so block and mutex profiles return data without extra setup.

### 8\. Graceful shutdown, in the right order

This is the one almost every basic service gets wrong. You catch a SIGTERM, you call srv.Shutdown(ctx), you call it a day. Then you discover that:

-   Your last requests’ traces never made it to the exporter, because you closed the tracer before the in-flight requests finished.
-   Your DB pool closed while a goroutine was still using it, panicking the binary.
-   A second Ctrl+C aborted the drain on the first one, killing requests mid-flight.

The right order is the **inverse of startup**, with a _detached_ shutdown context:

```
shutdownCtx, cancel := context.WithTimeout(context.Background(), shutdownTimeout)
defer cancel()

srv.Shutdown(shutdownCtx)        // 1. drain HTTP — handlers complete spans
tracerShutdown(shutdownCtx)      // 2. flush spans — last requests get exported
debugSrv.Shutdown(shutdownCtx)   // 3. close /debug/pprof and /metrics
// 4. defers run in LIFO: redisClient.Close() → db pool close
```

Detached from rootCtx, so a second Ctrl+C cancels the second wait — not the drain.

### 9\. Distroless multistage Docker

The basic version’s Dockerfile was FROM golang:latest. 1.2 GB. Full shell. Root user. Apt sitting there waiting to install whatever a compromised process wants.

The production version is a two-stage build:

```
# Dockerfile
FROM golang:1.26.1-alpine AS builder
# module + build caches via --mount=type=cache
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/url-shortener ./cmd/api

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /out/url-shortener /url-shortener
USER nonroot:nonroot
ENTRYPOINT ["/url-shortener"]
```

~15 MB final image. No shell, no package manager, no glibc, runs as UID 65532. If an attacker pops the binary, they get the binary. Not bash. Not apt. Not curl. The binary.

### 10\. CI that fails for the same reasons locally and remotely

A pre-commit hook that runs the same six stages as GitHub Actions: gofmt, swag (for Swagger annotations), go vet, golangci-lint, go build, make test-coverage. Coverage has a floor (60%, ratcheting up); below it the build fails.

The thing that surprised me most: **a coverage gate is more useful for what it forces you to _not_ do** than what it forces you to do. It quietly kills “I’ll add tests later” PRs.

CI also builds the Docker image on every push and pushes vX.Y.Z + latest to GHCR on tag pushes. The docker-build job has needs: lint+test, so an image whose tests just failed never reaches the registry.

### 11\. Health probes, fuzzers, benchmarks, migrations

A grab-bag of small things, each one a few hours of work, each one paying back forever:

-   **/liveness and** **/readiness** — Kubernetes-shaped probes. Liveness always 200, readiness pings the DB with a 2s timeout. Both bypass the rate limiter so probes don't burn quota.
-   **A fuzzer for the short-key generator** (make test-fuzz). Failing inputs auto-save into testdata/fuzz/..., so they become regression tests forever after.
-   **Benchmarks** for the same generator (make test-bench), so a refactor that quietly made it 4× slower fails the next CI run.
-   **golang-migrate** for schema, with up/down pairs. Compose runs migrations as a one-shot service before the API starts. No "I'll just run the SQL by hand" — that's how you get a dirty schema version: true at 3 AM.

### What it actually feels like

Here is the part nobody writes: this stuff is _less_ fun to code than the toy version. Building the shortener was a Saturday afternoon. Building everything around the shortener took weeks of evenings.

But the resulting service has a quality the toy version didn’t have, and the word for it is **boring**. I can run multiple replicas and the rate limiter still works. I can kubectl rollout restart and not lose requests. I can SSH into a problem and have traces, metrics, logs, and a flame graph waiting. I can add a test and the coverage gate tells me whether I just made things better or worse.

The basic version was 200 lines and impressive to a junior engineer. The production version is 5,000 lines and impressive to nobody — until it’s the one that’s still up at 3 AM.

That’s the trade. That’s the article.

### The checklist, one more time

If you’re staring at a service of your own and wondering where to start, this is the order I’d do it in. Each one unlocks the next:

1.  Layered architecture with interfaces at the boundaries
2.  Context discipline — timeouts, typed values, no string keys
3.  A real connection pool with a circuit breaker
4.  Distributed rate limiting (Redis or equivalent)
5.  Leader election for periodic work (pg\_try\_advisory\_lock is plenty)
6.  OpenTelemetry tracing — wired always-on, exporter optional
7.  Prometheus metrics — own registry, bounded cardinality
8.  Structured logging via slog
9.  pprof on a private debug port
10.  Graceful shutdown in inverse-startup order, with a detached context
11.  Distroless multistage Docker, nonroot, static binary
12.  CI with a pre-commit hook that mirrors it exactly
13.  Coverage gate, fuzz, benchmarks
14.  Liveness + readiness probes
15.  Schema migrations via a real tool, run as a one-shot before the API
16.  A README that maps every one of these to the file that implements it

Code is at [github.com/lakshyakumar/production-ready-url-shortner-server](https://github.com/lakshyakumar/production-ready-url-shortner-server). The README walks each step with file links and snippets. Steal whatever’s useful.

If there’s a section you want me to go deeper on — the breaker error classification, the always-on noop tracer, the leader lock — let me know and I’ll write that one next.
