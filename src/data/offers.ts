// The two ways people work with me, and the failure patterns that usually prompt the call.

export const OFFERS = [
  {
    id: 'scale',
    name: 'Scale it',
    when: 'Traffic is growing and the system is starting to buckle: queues back up, p95 creeps, deploys get scary.',
    what: [
      'Find the real bottleneck with traces and load tests, not guesses',
      'Queues, worker pools and async settlement to decouple the hot path',
      'Sharding and scatter-gather reads when one database stops being enough',
      'Rate limits, idempotency and exactly-once jobs that hold across replicas',
    ],
    proof: [
      ['25,000+/day', 'per wallet, up from one transaction at a time (Quadrant)'],
      ['1,200 rps', 'verified on 6 instances behind one shared limit (Payram)'],
      ['< 1 min', 'cross-chain settlement, down from hours (Xalts)'],
    ],
  },
  {
    id: 'audit',
    name: 'Audit it',
    when: 'You’re about to go live, or just had an incident, and want to know what else will break before your customers find out.',
    what: [
      'A walk through code and infrastructure against the Mjolnir checklist (19 items)',
      'Every finding tied to a file and line, ranked by blast radius',
      'Observability, failure isolation, deploy safety, data correctness',
      'Optionally, I stay on and fix the top findings with your team',
    ],
    proof: [
      ['45 → 12 min', 'median incident triage over two quarters (Formidium)'],
      ['< 4 min', 'incident detection with OpenTelemetry (ZepaPay)'],
      ['~1/month → 0', 'schema-mismatch incidents after migration pre-hooks'],
    ],
  },
] as const

export const BREAKPOINTS = [
  {
    title: 'The cron job that runs on every replica',
    body: 'Scale to three pods and settlement runs three times. I fixed a first-week duplicate-charge race this way with leader election on Postgres advisory locks.',
  },
  {
    title: 'Charged, but no order',
    body: 'A gateway timeout lands between “payment captured” and “order created”. A saga with compensating actions means every order ends activated or refunded.',
  },
  {
    title: 'The webhook that never arrived',
    body: 'The commit succeeded and the send failed. A transactional outbox for senders and an idempotent inbox for receivers close the gap in both directions.',
  },
  {
    title: 'Deploys that drop requests',
    body: 'Connection-pool panics in every rollout log. A bounded graceful drain and reverse-order teardown made them disappear.',
  },
  {
    title: 'A rate limit that isn’t',
    body: 'Each replica enforces “200 rps” on its own, so six replicas allow 1,200. One shared Redis token bucket, with a deliberate fail-open or fail-closed choice.',
  },
  {
    title: 'Is it the bank or is it us?',
    body: 'Nobody can tell a decline from an outage, so on-call gets paged for both. Payment metrics with a decline mix mean pages go out only for real faults.',
  },
]

export type Stat = {
  value: string
  label: string
  /** Optional hover/tap card: rows of [label, value], e.g. infrastructure behind the number. */
  detail?: { title: string; rows: [string, string][] }
}

export const STATS: Stat[] = [
  { value: '8 yrs', label: 'payments, AI and Web3 in production' },
  // TODO(lakshya): replace with the real D2C scale number and its infra (cores, processes, DB replication, IOPS).
  { value: '25K+', label: 'daily transactions per wallet, scaled' },
  { value: '35', label: 'engineers in my org at Hoora, 5 leads under me' },
  {
    value: '< 4 min',
    label: 'incident detection',
    detail: {
      title: 'How it’s wired',
      rows: [
        ['Tracing', 'OpenTelemetry, W3C trace context'],
        ['Covers', 'HTTP, Postgres, Redis'],
        ['Logs', 'Structured JSON with trace IDs'],
        ['Isolation', 'Circuit breakers on every outbound call'],
      ],
    },
  },
]
