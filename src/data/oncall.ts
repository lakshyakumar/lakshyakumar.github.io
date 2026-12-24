// Level data for /play/on-call: "On-Call at 3 AM".
// Every root cause and fix is a real incident I have fixed. Service names, log lines and
// metric values are invented for the scenario.

export type LogLine = { t: string; src: string; lvl: 'INFO' | 'WARN' | 'ERROR'; msg: string; tell?: boolean }
export type Stat = { k: string; v: string; tell?: boolean }
export type Span = { name: string; start: number; dur: number; depth: number; tell?: boolean; err?: boolean }
export type Option = { text: string; correct?: boolean; why?: string }

export type Incident = {
  sev: 'SEV-1' | 'SEV-2' | 'SEV-3'
  service: string
  alert: string
  context: string
  logs: LogLine[]
  metrics: {
    title: string
    points: number[]
    limit?: { value: number; label: string }
    marker?: { at: number; label: string }
    stats: Stat[]
  }
  trace: { title: string; unit: 's' | 'ms'; spans: Span[]; note: string }
  causes: Option[]
  fixes: Option[]
  debrief: { cause: string; fix: string }
}

export const INCIDENTS: Incident[] = [
  // 1 ─ cron on every replica
  {
    sev: 'SEV-1',
    service: 'settlement-svc',
    alert: '214 merchants received their nightly payout three times',
    context: 'Yesterday afternoon settlement-svc was scaled from 1 to 3 replicas for the holiday peak. No code changed.',
    logs: [
      { t: '02:00:00.012', src: 'settlement-7f9c-a', lvl: 'INFO', msg: 'cron: nightly-settlement started batch=2026-12-23' },
      { t: '02:00:00.019', src: 'settlement-7f9c-b', lvl: 'INFO', msg: 'cron: nightly-settlement started batch=2026-12-23', tell: true },
      { t: '02:00:00.023', src: 'settlement-7f9c-c', lvl: 'INFO', msg: 'cron: nightly-settlement started batch=2026-12-23', tell: true },
      { t: '02:00:41.880', src: 'settlement-7f9c-a', lvl: 'INFO', msg: 'payout queued merchant=m_8812 amount=42180.00 INR' },
      { t: '02:00:41.902', src: 'settlement-7f9c-c', lvl: 'INFO', msg: 'payout queued merchant=m_8812 amount=42180.00 INR' },
      { t: '02:03:12.004', src: 'settlement-7f9c-b', lvl: 'INFO', msg: 'nightly-settlement finished payouts=1204' },
    ],
    metrics: {
      title: 'Payouts per nightly batch',
      points: [1180, 1192, 1201, 1188, 1210, 1196, 1204, 3612],
      marker: { at: 7, label: 'scaled to 3' },
      stats: [
        { k: 'Payouts tonight', v: '3,612' },
        { k: 'Unique merchants', v: '1,204' },
        { k: 'Payouts ÷ merchants', v: '3.00 = replica count', tell: true },
      ],
    },
    trace: {
      unit: 's',
      title: 'bank.payout for merchant m_8812, batch 2026-12-23',
      spans: [
        { name: 'cron.settle  pod a', start: 0, dur: 190, depth: 0, tell: true },
        { name: 'bank.payout m_8812', start: 41, dur: 2, depth: 1 },
        { name: 'cron.settle  pod b', start: 0, dur: 188, depth: 0, tell: true },
        { name: 'bank.payout m_8812', start: 43, dur: 2, depth: 1 },
        { name: 'cron.settle  pod c', start: 0, dur: 192, depth: 0, tell: true },
        { name: 'bank.payout m_8812', start: 41, dur: 2, depth: 1 },
      ],
      note: 'Three root spans, one per pod, all for the same batch.',
    },
    causes: [
      { text: 'The scheduler runs inside every replica, so the nightly job fired three times', correct: true },
      { text: 'The bank API timed out and our client retried the payouts', why: 'A retry would show one cron run with repeated payout calls. Here there are three cron runs.' },
      { text: 'A Kafka consumer rebalance replayed the payout events', why: 'Settlement is driven by cron, not a consumer. And the logs show three starts, not a replay.' },
      { text: 'Clock skew between pods shifted the batch window', why: 'All three pods picked the same batch id within 11 ms. The clocks agree.' },
    ],
    fixes: [
      { text: 'Elect one leader per job with a Postgres advisory lock, and make settlement idempotent per batch and merchant', correct: true },
      { text: 'Scale back to one replica', why: 'It stops tonight’s duplicates and takes away the capacity you scaled for. The bug comes back on the next scale-out.' },
      { text: 'Add a random sleep before the job so pods don’t collide', why: 'All three still run. You’ve made the duplicates harder to spot.' },
      { text: 'Add an idempotency key to the bank payout call only', why: 'Helps as a second line, but three pods still compute and settle the batch. Only one should run it.' },
    ],
    debrief: {
      cause: 'Cron ran inside the service, so every replica had its own scheduler. On one pod that was fine. On three, each woke on the tick and settled the same batch.',
      fix: 'Before running, each pod tries pg_try_advisory_lock for the job; only the holder runs it, and the lock frees itself if the pod dies. Settlement is also idempotent per batch and merchant, so a duplicate run can’t pay twice.',
    },
  },

  // 2 ─ per-pod rate limit
  {
    sev: 'SEV-2',
    service: 'partner-gateway',
    alert: 'Bank partner returning 429 Too Many Requests on 18% of transfer calls',
    context: 'The partner contract allows 200 requests per second. Our limiter is configured to 200 rps. partner-gateway runs 6 replicas.',
    logs: [
      { t: '03:01:12.204', src: 'partner-gw-1', lvl: 'INFO', msg: 'limiter: window ok allowed=196/200' },
      { t: '03:01:12.211', src: 'partner-gw-4', lvl: 'INFO', msg: 'limiter: window ok allowed=199/200', tell: true },
      { t: '03:01:12.230', src: 'partner-gw-6', lvl: 'INFO', msg: 'limiter: window ok allowed=193/200', tell: true },
      { t: '03:01:12.418', src: 'partner-gw-2', lvl: 'ERROR', msg: 'upstream POST /v2/transfer status=429 retry_after=1s' },
      { t: '03:01:12.502', src: 'partner-gw-5', lvl: 'ERROR', msg: 'upstream POST /v2/transfer status=429 retry_after=1s' },
    ],
    metrics: {
      title: 'Outbound rps to bank partner, all pods',
      points: [420, 510, 640, 820, 990, 1140, 1180, 1120],
      limit: { value: 200, label: 'contract 200 rps' },
      stats: [
        { k: 'Configured limit', v: '200 rps' },
        { k: 'Actual outbound, sum of pods', v: '1,140 rps', tell: true },
        { k: 'Retries', v: '1.2% of calls' },
      ],
    },
    trace: {
      unit: 'ms',
      title: 'POST /transfers',
      spans: [
        { name: 'POST /transfers', start: 0, dur: 92, depth: 0 },
        { name: 'limiter.allow (in-process)', start: 1, dur: 1, depth: 1, tell: true },
        { name: 'bank.POST /v2/transfer  429', start: 3, dur: 86, depth: 1, err: true },
      ],
      note: 'The limiter check never leaves the pod.',
    },
    causes: [
      { text: 'Each pod enforces 200 rps on its own, so six pods allow up to 1,200 rps', correct: true },
      { text: 'The bank lowered its limit without telling us', why: 'We send 1,140 rps against a 200 rps contract. The bank is right to throttle.' },
      { text: 'Retries without backoff are multiplying traffic', why: 'Retries are 1.2% of calls. They aren’t where the extra 940 rps comes from.' },
      { text: 'The load balancer sends all traffic to one pod', why: 'All six pods log about 200 allowed per window. The load is spread evenly.' },
    ],
    fixes: [
      { text: 'Move the limit to a shared Redis token bucket, and fail closed for payments if Redis is unavailable', correct: true },
      { text: 'Set each pod’s limit to 200 ÷ 6', why: 'Breaks the moment the autoscaler changes the replica count, and idle pods waste budget busy pods need.' },
      { text: 'Use a shared Redis token bucket that fails open if Redis is down', why: 'Right bucket, wrong failure mode. If Redis blips, every pod sends unlimited traffic and the bank throttles payments again.' },
      { text: 'Retry 429s immediately so transfers still go through', why: 'More traffic into a limit you’re already over. It makes the throttling worse.' },
    ],
    debrief: {
      cause: 'The limiter kept its counter in memory on each pod. Configure 200 rps, run six replicas, and you’re allowing 1,200. The limit you wrote down isn’t the one you enforce.',
      fix: 'One shared token bucket in Redis, checked and decremented atomically in a Lua script so replicas can’t both spend the last token. For payments it fails closed on purpose: refusing a transfer for a moment is cheaper than breaching the partner contract.',
    },
  },

  // 3 ─ graceful shutdown
  {
    sev: 'SEV-2',
    service: 'checkout-api',
    alert: 'checkout-api 5xx at 2.4% for 90 seconds during deploy v2026.12.23-3',
    context: 'It happens on every deploy, whatever the change. The team now deploys at 3 AM to hide it, which is why you’re awake.',
    logs: [
      { t: '03:04:10.001', src: 'checkout-5d8-x', lvl: 'INFO', msg: 'received signal: terminated (SIGTERM)' },
      { t: '03:04:10.004', src: 'checkout-5d8-x', lvl: 'INFO', msg: 'closing db pool', tell: true },
      { t: '03:04:10.019', src: 'checkout-5d8-x', lvl: 'ERROR', msg: 'panic: sql: database is closed  (handler POST /checkout)', tell: true },
      { t: '03:04:10.020', src: 'checkout-5d8-x', lvl: 'ERROR', msg: 'panic: sql: database is closed  (handler GET /cart)' },
      { t: '03:04:10.301', src: 'checkout-5d8-x', lvl: 'INFO', msg: 'process exited code=2' },
    ],
    metrics: {
      title: '5xx rate, last 6 hours (deploys at the spikes)',
      points: [0.1, 0.1, 2.3, 0.1, 0.1, 0.2, 2.6, 0.1, 0.1, 2.4],
      stats: [
        { k: 'SIGTERM to process exit', v: '0.3 s', tell: true },
        { k: 'terminationGracePeriodSeconds', v: '30' },
        { k: 'In-flight requests at SIGTERM', v: '~140' },
      ],
    },
    trace: {
      unit: 'ms',
      title: 'POST /checkout on the terminating pod',
      spans: [
        { name: 'POST /checkout  500', start: 0, dur: 420, depth: 0, err: true },
        { name: 'auth.verify', start: 5, dur: 20, depth: 1 },
        { name: 'db.insert order', start: 30, dur: 380, depth: 1, err: true, tell: true },
      ],
      note: 'The insert was mid-flight when SIGTERM closed the pool under it.',
    },
    causes: [
      { text: 'On SIGTERM the service closes its DB pool and exits while requests are still in flight', correct: true },
      { text: 'The new release has a bug in the checkout handler', why: 'Every release does this, including ones that didn’t touch checkout.' },
      { text: 'The database restarts during deploys', why: 'The error comes from our own pool being closed, not from Postgres.' },
      { text: 'New pods are OOM-killed while starting', why: 'The failing requests are on the old pod, which exits with code 2, not 137.' },
    ],
    fixes: [
      { text: 'On SIGTERM: stop accepting new work, drain in-flight requests with a bounded 30 s deadline, then tear down in reverse order', correct: true },
      { text: 'Raise terminationGracePeriodSeconds to 300', why: 'The process exits after 0.3 s. A longer grace period it never uses changes nothing.' },
      { text: 'Have clients retry 5xx on checkout', why: 'Retrying a non-idempotent checkout can create two orders, and the deploy still drops requests.' },
      { text: 'Keep deploying at 3 AM', why: 'That’s how you got here.' },
    ],
    debrief: {
      cause: 'There was no graceful shutdown. SIGTERM went straight to closing the pool and exiting, so every request in flight on the old pod hit a closed database and panicked.',
      fix: 'On SIGTERM the service fails readiness and stops accepting work, drains in-flight requests with a 30 s deadline, then tears down in reverse order of startup: HTTP server, workers, then the DB pool. Deploys stopped showing up on the error graph.',
    },
  },

  // 4 ─ declines vs failures
  {
    sev: 'SEV-2',
    service: 'payments-api',
    alert: 'Payment failure rate 11.8%, above the 5% threshold. Fourth page tonight.',
    context: 'No deploys in three days. The gateway status page is green. Holiday shopping is at its peak.',
    logs: [
      { t: '03:07:02.114', src: 'payments-api-2', lvl: 'WARN', msg: 'charge failed id=ch_7Qa http=402 code=card_declined decline=insufficient_funds', tell: true },
      { t: '03:07:02.390', src: 'payments-api-1', lvl: 'WARN', msg: 'charge failed id=ch_7Qb http=402 code=card_declined decline=do_not_honor', tell: true },
      { t: '03:07:02.611', src: 'payments-api-3', lvl: 'INFO', msg: 'charge succeeded id=ch_7Qc' },
      { t: '03:07:02.877', src: 'payments-api-2', lvl: 'WARN', msg: 'charge failed id=ch_7Qd http=402 code=card_declined decline=expired_card' },
      { t: '03:07:03.004', src: 'payments-api-1', lvl: 'INFO', msg: 'metrics: payment_failed_total += 1 (reason=card_declined)' },
    ],
    metrics: {
      title: '“Failed payments” %, last 12 hours',
      points: [6.1, 6.8, 7.4, 8.9, 9.6, 10.4, 11.1, 11.8],
      limit: { value: 5, label: 'alert at 5%' },
      stats: [
        { k: 'payments-api 5xx', v: '0.02%' },
        { k: 'Gateway timeouts', v: '0' },
        { k: 'Issuer declines', v: '11.6% of attempts', tell: true },
      ],
    },
    trace: {
      unit: 'ms',
      title: 'POST /charges  402',
      spans: [
        { name: 'POST /charges  402', start: 0, dur: 640, depth: 0 },
        { name: 'risk.score', start: 4, dur: 18, depth: 1 },
        { name: 'gateway.authorize', start: 26, dur: 600, depth: 1 },
        { name: 'issuer: 05 Do Not Honor', start: 590, dur: 30, depth: 2, tell: true },
      ],
      note: 'Every hop answered quickly and correctly. The bank said no.',
    },
    causes: [
      { text: 'Nothing is broken. The alert counts bank declines as system failures', correct: true },
      { text: 'The payment gateway is degraded', why: 'Zero gateway timeouts and fast authorizations. The gateway is fine.' },
      { text: 'A fraud rule is blocking good customers', why: 'No deploys or rule changes in three days, and the declines come from issuers, not our risk check.' },
      { text: 'Saved card tokens were corrupted in a vault migration', why: 'Token problems would fail before authorization. These cards reach the issuer and get a normal answer.' },
    ],
    fixes: [
      { text: 'Track authorization rate and decline mix as payment metrics, and page only on system faults: 5xx, timeouts, gateway errors', correct: true },
      { text: 'Raise the threshold to 15%', why: 'Then a real outage that fails 10% of payments never pages anyone.' },
      { text: 'Automatically retry declined charges', why: 'A decline retried is usually a decline again, and card networks penalise repeated retries.' },
      { text: 'Mute the alert until morning', why: 'You sleep tonight. The next real outage is muted too.' },
    ],
    debrief: {
      cause: 'The alert treated every non-success as a failure. Insufficient funds and do-not-honor are the bank doing its job, and they rise during holiday peaks. On-call was paged for customer behaviour.',
      fix: 'Payments got their own metrics: authorization rate, decline mix by reason and issuer, and system faults counted separately. Pages fire only on system faults; a shift in the decline mix is a dashboard and a morning review, not a 3 AM call.',
    },
  },

  // 5 ─ dual write
  {
    sev: 'SEV-2',
    service: 'payments-api',
    alert: 'Merchant escalation: 37 paid orders with no payment.succeeded webhook',
    context: 'The payments show as succeeded in our database. The merchants never heard about them, so the goods never shipped.',
    logs: [
      { t: '03:10:44.120', src: 'payments-api-3', lvl: 'INFO', msg: 'tx committed payment=pay_91xK status=succeeded' },
      { t: '03:10:49.124', src: 'payments-api-3', lvl: 'ERROR', msg: 'webhook send failed merchant=m_204 event=payment.succeeded err="context deadline exceeded"', tell: true },
      { t: '03:10:49.125', src: 'payments-api-3', lvl: 'WARN', msg: 'webhook dropped: no retry scheduled (request finished)', tell: true },
      { t: '03:10:49.126', src: 'payments-api-3', lvl: 'INFO', msg: '200 POST /payments/pay_91xK/confirm 5006ms' },
    ],
    metrics: {
      title: 'Succeeded payments minus delivered webhooks (cumulative)',
      points: [0, 0, 4, 4, 11, 19, 19, 30, 37],
      stats: [
        { k: 'Payments succeeded (DB)', v: '18,402' },
        { k: 'Webhooks delivered', v: '18,365' },
        { k: 'Gap', v: '37, never retried', tell: true },
      ],
    },
    trace: {
      unit: 'ms',
      title: 'POST /payments/:id/confirm',
      spans: [
        { name: 'POST /confirm  200', start: 0, dur: 5006, depth: 0 },
        { name: 'db.tx update payment', start: 2, dur: 40, depth: 1 },
        { name: 'db.commit  ok', start: 42, dur: 4, depth: 1 },
        { name: 'http.POST merchant webhook', start: 48, dur: 4950, depth: 1, err: true, tell: true },
      ],
      note: 'The send runs after the commit, in the request. When it fails, nothing remembers it should happen.',
    },
    causes: [
      { text: 'The DB commit and the webhook send are two separate writes; when the send fails after commit, the event is lost', correct: true },
      { text: 'Some merchant endpoints are down', why: 'Some are slow tonight, but that’s normal. Our side should deliver later, and it never tries again.' },
      { text: 'The commit was silently rolled back', why: 'The payments are committed and visible as succeeded.' },
      { text: 'The webhook signing secret was rotated', why: 'A bad signature gets a 401 from the merchant. These sends time out and are never retried.' },
    ],
    fixes: [
      { text: 'Transactional outbox: write the event in the same DB transaction, deliver it from a relay with retries; merchants dedupe with an idempotent inbox keyed on event id', correct: true },
      { text: 'Send the webhook before committing', why: 'Now you can announce a payment that then rolls back. The other half of the same bug.' },
      { text: 'Retry the send three times in-process', why: 'Lost again if the pod restarts mid-retry, and it holds the request open longer.' },
      { text: 'Email merchants a daily reconciliation report', why: 'Useful as a backstop, but merchants still ship a day late.' },
    ],
    debrief: {
      cause: 'A dual write: the service committed the payment, then sent the webhook as a separate step. If the send failed after the commit, the database said “paid” and nothing was left to tell the merchant.',
      fix: 'The event row is written to an outbox table in the same transaction as the payment, so both happen or neither does. A relay delivers outbox rows with retries and backoff. Because retries mean at-least-once, the receiver keeps an inbox keyed on event id and ignores duplicates.',
    },
  },

  // 6 ─ saga
  {
    sev: 'SEV-1',
    service: 'commerce-api',
    alert: 'Support queue: 52 customers charged, no order created, in 2 hours',
    context: 'Payments and orders live in one service, commerce-api. The payment gateway had a slow patch from 01:40.',
    logs: [
      { t: '01:41:07.300', src: 'commerce-api-2', lvl: 'INFO', msg: 'checkout start draft=od_77 amount=2499.00 INR' },
      { t: '01:41:17.302', src: 'commerce-api-2', lvl: 'WARN', msg: 'gateway.capture timeout after 10s draft=od_77', tell: true },
      { t: '01:41:17.305', src: 'commerce-api-2', lvl: 'INFO', msg: 'rollback: order draft od_77 deleted' },
      { t: '01:41:20.911', src: 'commerce-api-1', lvl: 'WARN', msg: 'gateway callback capture.succeeded draft=od_77: draft not found, ignoring', tell: true },
    ],
    metrics: {
      title: 'Gateway capture p99 (seconds)',
      points: [0.8, 0.9, 0.8, 6.5, 12.4, 11.8, 7.2, 1.1],
      limit: { value: 10, label: 'our timeout 10 s' },
      stats: [
        { k: 'Charged with no order', v: '52', tell: true },
        { k: 'Refunds issued', v: '0' },
        { k: 'Orders stuck “pending”', v: '0' },
      ],
    },
    trace: {
      unit: 's',
      title: 'POST /checkout',
      spans: [
        { name: 'POST /checkout  504', start: 0, dur: 10.1, depth: 0, err: true },
        { name: 'db.insert order draft', start: 0.05, dur: 0.05, depth: 1 },
        { name: 'gateway.capture  timeout', start: 0.1, dur: 10, depth: 1, err: true, tell: true },
        { name: 'db.delete draft (rollback)', start: 10.1, dur: 0.02, depth: 1 },
        { name: 'gateway capture actually completes', start: 13.6, dur: 0.1, depth: 1, tell: true },
      ],
      note: 'One local transaction tried to cover a remote call.',
    },
    causes: [
      { text: 'Payment and ordering share one service with no coordination: on a gateway timeout the order is rolled back while the charge still goes through', correct: true },
      { text: 'The gateway captured each payment twice', why: 'Each customer was charged once. The problem is the missing order, not an extra charge.' },
      { text: 'A database deadlock aborted the order inserts', why: 'The draft was inserted fine and deleted on purpose by the rollback.' },
      { text: 'Customers double-clicked Pay', why: 'One checkout per customer in the logs. The order is missing, not duplicated.' },
    ],
    fixes: [
      { text: 'An orchestrated saga: each step has a compensating action, an unknown payment is resolved, and every order ends either activated or refunded', correct: true },
      { text: 'Raise the gateway timeout to 60 s', why: 'Holds connections for a minute, and the same thing happens at 61 s.' },
      { text: 'Two-phase commit across the database and the gateway', why: 'The gateway won’t take part in your transaction. You can’t lock someone else’s API.' },
      { text: 'Support refunds the queue manually each morning', why: 'Customers wait a day for their money, and the queue grows with traffic.' },
    ],
    debrief: {
      cause: 'Charging and ordering were steps in one service with nothing tracking the overall outcome. A timeout meant “unknown”, but the code treated it as “failed”, rolled back the order, and ignored the late success.',
      fix: 'An orchestrated saga owns checkout as a state machine. Each step has a compensating action; an unknown payment is resolved by querying the gateway, then the order is either activated or refunded. No order ends in between.',
    },
  },

  // 7 ─ circuit breakers
  {
    sev: 'SEV-1',
    service: 'pricing-api',
    alert: 'pricing-api p99 8.2 s and 23% 5xx',
    context: 'One of three Redis cache shards is flapping. Postgres is healthy. Redis is a cache here; everything it holds is also in Postgres.',
    logs: [
      { t: '03:15:20.004', src: 'pricing-api-4', lvl: 'WARN', msg: 'redis GET price:sku_4471 took 29.8s', tell: true },
      { t: '03:15:20.118', src: 'pricing-api-2', lvl: 'WARN', msg: 'redis GET price:sku_0920 took 30.0s' },
      { t: '03:15:20.240', src: 'pricing-api-4', lvl: 'ERROR', msg: 'worker pool exhausted 256/256 busy, rejecting request', tell: true },
      { t: '03:15:20.260', src: 'pricing-api-1', lvl: 'ERROR', msg: '503 GET /price/sku_1182 (no free worker)' },
    ],
    metrics: {
      title: 'pricing-api p99 latency (seconds)',
      points: [0.06, 0.05, 0.07, 2.4, 8.2, 7.9, 8.1, 8.2],
      stats: [
        { k: 'Redis shard 2 packet loss', v: '40%' },
        { k: 'Worker pool in use', v: '256 / 256', tell: true },
        { k: 'Postgres p99', v: '12 ms' },
      ],
    },
    trace: {
      unit: 's',
      title: 'GET /price/:sku',
      spans: [
        { name: 'GET /price  200', start: 0, dur: 29.9, depth: 0 },
        { name: 'redis.GET  (no timeout)', start: 0.01, dur: 29.8, depth: 1, err: true, tell: true },
        { name: 'pg.query price', start: 29.82, dur: 0.01, depth: 1 },
      ],
      note: 'The request waits 29.8 s on an optional cache, then gets its answer from Postgres in 12 ms.',
    },
    causes: [
      { text: 'Calls to Redis have no timeout or circuit breaker, so a sick shard holds every worker until the pool runs out', correct: true },
      { text: 'Redis is out of memory and evicting keys', why: 'Evictions cause cache misses, which are fast. These calls hang.' },
      { text: 'A thundering herd of cache misses is overloading Postgres', why: 'Postgres p99 is 12 ms. The database is barely being asked.' },
      { text: 'A bad deploy introduced a slow code path', why: 'No deploy, and the time is all spent waiting on one Redis shard.' },
    ],
    fixes: [
      { text: 'Timeouts and circuit breakers on every outbound call (DB, Redis, third-party APIs), with infra errors classified separately from client errors', correct: true },
      { text: 'Double the worker pool', why: 'A bigger pool fills with the same hung calls, a little later.' },
      { text: 'Retry Redis calls three times', why: 'Triples the load on the shard that’s already struggling, and triples the wait.' },
      { text: 'Restart all pricing-api pods', why: 'The new pods hang on the same shard within seconds.' },
    ],
    debrief: {
      cause: 'Redis calls had no timeout and no breaker. When one shard started dropping packets, each call waited about 30 s, and those waits used up the worker pool. An optional cache took the whole API down.',
      fix: 'Every outbound call (DB, Redis, third-party APIs) got a timeout and a circuit breaker. When Redis trips, pricing reads from Postgres directly. Infra errors (timeouts, resets) count toward tripping; client errors like a 404 don’t, so breakers open for the right reasons.',
    },
  },

  // 8 ─ pool exhaustion
  {
    sev: 'SEV-2',
    service: 'chain-indexer',
    alert: 'chain-indexer p90 latency 4.8 s against a 400 ms SLO',
    context: 'For two sprints the tickets have blamed the blockchain RPC node. Last week the indexer was scaled from 4 to 8 replicas.',
    logs: [
      { t: '03:18:31.410', src: 'indexer-6', lvl: 'INFO', msg: 'rpc eth_getTransactionReceipt ok 172ms' },
      { t: '03:18:31.902', src: 'indexer-3', lvl: 'WARN', msg: 'pgxpool: acquire conn waited 4.3s', tell: true },
      { t: '03:18:32.007', src: 'postgres', lvl: 'ERROR', msg: 'FATAL: sorry, too many clients already', tell: true },
      { t: '03:18:32.011', src: 'indexer-8', lvl: 'WARN', msg: 'pgxpool: connect failed, retrying in 500ms' },
    ],
    metrics: {
      title: 'Indexer p90 latency (seconds)',
      points: [0.3, 0.32, 0.31, 0.3, 2.9, 4.1, 4.6, 4.8],
      marker: { at: 4, label: '4 → 8 replicas' },
      stats: [
        { k: 'Replicas × pool_size', v: '8 × 25 = 200', tell: true },
        { k: 'Postgres max_connections', v: '150', tell: true },
        { k: 'RPC node p90', v: '190 ms' },
      ],
    },
    trace: {
      unit: 'ms',
      title: 'GET /tx/:hash',
      spans: [
        { name: 'GET /tx/:hash  200', start: 0, dur: 4900, depth: 0 },
        { name: 'pool.acquire', start: 2, dur: 4300, depth: 1, err: true, tell: true },
        { name: 'pg.query tx', start: 4305, dur: 11, depth: 1 },
        { name: 'rpc.eth_getTransactionReceipt', start: 4320, dur: 172, depth: 1 },
      ],
      note: 'Most of the request is spent waiting for a database connection.',
    },
    causes: [
      { text: 'Connection pool exhaustion: 8 replicas × 25 connections is more than Postgres allows, so requests queue for a connection', correct: true },
      { text: 'The blockchain RPC node is slow', why: 'The RPC call takes 172 ms. Two sprints of tickets, wrong suspect.' },
      { text: 'A missing index on the transactions table', why: 'The query takes 11 ms once it has a connection.' },
      { text: 'Garbage-collection pauses in the indexer', why: 'GC pauses would show across every span, not only in pool.acquire.' },
    ],
    fixes: [
      { text: 'Size pools so replicas × pool_size ≤ max_connections minus 20% headroom: 8 × 15 = 120 for a limit of 150', correct: true },
      { text: 'Raise Postgres max_connections to 1,000', why: 'Each Postgres connection is a process with its own memory. You move the bottleneck into the database.' },
      { text: 'Switch to a faster RPC provider', why: 'The RPC node was never the problem.' },
      { text: 'Raise pool_size to 50 so requests wait less', why: 'More connections fighting over the same 150 slots. It gets worse.' },
    ],
    debrief: {
      cause: 'Doubling the replicas doubled the connections each pod expected. 8 × 25 = 200 against max_connections of 150, so pods failed to connect, retried, and requests queued in pool.acquire. The trace showed it; the tickets blamed the node.',
      fix: 'Pools are sized from the database down: replicas × pool_size ≤ max_connections minus 20% headroom for migrations, admin and the next scale-out. The rule went into the deploy checklist so scaling a service means re-checking it.',
    },
  },
]
