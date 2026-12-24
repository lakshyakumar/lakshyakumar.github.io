// Mirrors the CV (Dec 2026). Bullets lead with the problem, then the fix.
export type Role = {
  role: string
  company: string
  date: string
  current?: boolean
  context?: string
  stack: string[]
  bullets: string[]
}

export const EXPERIENCE: Role[] = [
  {
    role: 'Engineering Consultant (Contract)',
    company: 'Hoora',
    date: 'Oct 2026 – Present',
    current: true,
    context: 'Engineering org of 35: five leads report to me, each running their own team.',
    stack: ['Microservices', 'AWS SQS', 'Sagas', 'Outbox / Inbox', 'UPI / QR', 'Mandates', 'Payment Metrics'],
    bullets: [
      'Split payments and ordering out of a shared service where <strong>one gateway timeout could leave a customer charged with no order</strong>. Both now run as microservices behind a gateway-agnostic layer covering payment intents, QR, WhatsApp payments and mandates.',
      'Ended <strong>paid-but-not-activated orders</strong> by running payment-to-activation as an orchestrated saga with compensating actions. Every order ends activated or refunded.',
      'Stopped <strong>lost and double-processed webhooks</strong> with an SQS-backed transactional outbox for senders and an idempotent inbox for receivers.',
      'Architected mandate compliance (consent, pre-debit notice, revocation) as an audited state machine, replacing <strong>rules scattered across the code</strong>.',
      'Replaced <strong>flaky gateway sandboxes</strong> with payment simulators that inject timeouts, declines and duplicate webhooks for chaos tests in CI.',
      'Added payment metrics (authorization rate, first-attempt success, decline mix, latency) because <strong>no one could tell a bank decline from a system failure</strong>. On-call is now paged only for real faults.',
    ],
  },
  {
    role: 'Tech Lead (Full-time Contract)',
    company: 'Payram',
    date: 'Nov 2025 – Sep 2026',
    context: 'Self-hosted crypto payments platform in Go. Led a team of 12.',
    stack: ['Go', 'Postgres', 'Redis', 'EIP-7702', 'Event-driven Queues', 'Distroless', 'Blue-Green'],
    bullets: [
      'Architected the stablecoin confirmation module for merchants who <strong>couldn’t tell when a stablecoin payment was safe to fulfil</strong>. It tracks each payment to finality. Also delivered the loyalty module.',
      'Stopped <strong>payments stalling halfway on RPC timeouts</strong> with orchestration built on idempotent steps and backoff retries. Each payment resumes from its last confirmed step.',
      'Removed the need to <strong>pre-fund every deposit address with gas</strong> using EIP-7702 smart-contract wallets for sponsored gas and batched sweeps.',
      'Decoupled payment initiation from dispatch, which <strong>slowed down under concurrent load</strong>, with event-driven queues and horizontally scaled worker pools. Blue-green releases give zero downtime and sub-second dispatch.',
      'Enforced one 200 rps cap across all replicas with a Redis token-bucket limiter that fails closed; <strong>verified at 1,200 rps on 6 instances</strong>.',
      'Ended <strong>connection-pool panics on every deploy</strong> with a bounded 30-second graceful drain. Cut the image from ~410 MB to ~26 MB and CI from ~8 minutes to 110 seconds.',
    ],
  },
  {
    role: 'Tech Lead',
    company: 'ZepaPay (on Payram, for Consult Now)',
    date: 'Nov 2025 – Sep 2026',
    context: 'Fiat on/off-ramp, architected and built from scratch with a team of 4.',
    stack: ['Distributed Ledger', 'Sharding', 'PII Vault', 'AI Agents', 'Evals', 'OpenTelemetry', 'Circuit Breakers'],
    bullets: [
      'Architected a <strong>distributed ledger</strong> as the system of record to meet compliance requirements in the UK and other countries, giving regulators a tamper-evident audit trail of every transaction.',
      'Moved PII into a separate tokenized vault because <strong>right-to-erasure rules clashed with an immutable ledger</strong>. Customer data can be erased without breaking the audit trail.',
      'Fixed a <strong>first-week duplicate-charge race</strong>, caused by the settlement job running on every replica, with worker election on Postgres advisory locks.',
      'Built AI agents to absorb support and operations load, with strict tool schemas, prompt-injection guardrails and model routing. Nothing ships without passing trajectory evals and an LLM judge.',
      'Brought incident detection <strong>under 4 minutes</strong> with OpenTelemetry across HTTP, Postgres and Redis. Circuit breakers kept a partial Redis outage away from the API.',
    ],
  },
  {
    role: 'VP, Web3 & AI Solutions',
    company: 'Formidium',
    date: 'Feb 2024 – Oct 2025',
    context: 'Managed 16 engineers across Web3, AI and backend.',
    stack: ['ERC-1400', 'Provenance', 'LangGraph', 'RAG', 'MCP', 'SSO', 'OpenTelemetry'],
    bullets: [
      'Owned hiring, architecture review and delivery for 16 engineers while still writing code. Led the AI initiative (12 engineers) and architected SSO from scratch (8 engineers).',
      'Architected an institutional <strong>fund tokenization platform</strong> on EVM and Provenance (ERC-1400). An oracle pipeline cut <strong>NAV update lag from minutes to seconds</strong>.',
      'Unified logging and tracing across products. <strong>Median incident triage fell from about 45 to 12 minutes</strong> over two quarters.',
      'Built an enterprise RAG assistant for analysts who spent hours digging through fund documents; cited answers <strong>cut research time by 60%</strong>. Golden-set evals in CI catch regressions.',
      'Replaced per-product agents with a unified agent gateway that routes by intent across each product’s MCP servers.',
      'Removed a <strong>single point of failure in custody</strong> with a wallet layer on sharded keys and AWS Secrets Manager.',
    ],
  },
  {
    role: 'Backend Engineer',
    company: 'Xalts',
    date: 'Apr 2023 – Dec 2023',
    context: 'Led a product team of 4.',
    stack: ['ERC-4337', 'Avalanche', 'Besu', 'AWS', 'Testcontainers'],
    bullets: [
      'Built ERC-4337 smart-contract wallets created from an email login, so <strong>bank customers never had to handle seed phrases</strong>.',
      'Cut <strong>hours-long Besu-to-Avalanche settlement to under a minute</strong> with a cross-chain bridge and indexer.',
      'Split a monolith that made every change risky into separate services. About 340 unit tests run in under 10 seconds.',
      'A profiling endpoint caught a <strong>relayer heap leak about 20 minutes</strong> after it hit production.',
    ],
  },
  {
    role: 'Blockchain Lead',
    company: 'Quadrant.io',
    date: 'Dec 2021 – Mar 2023',
    context: 'Led a team of 3.',
    stack: ['Go', 'Polygon', 'Ethereum', 'Message Queues', 'Worker Pools'],
    bullets: [
      'Scaled an EVM transaction pipeline that could push <strong>one transaction at a time per wallet to 25,000+ a day</strong> per wallet with zero downtime, using message queues, Go worker pools and retry-and-recovery.',
      'Added graceful shutdown that drains queues and workers, so deploys stopped <strong>killing in-flight transactions</strong>.',
      'Architected the blockchain payment module, eQUAD tokenomics and NFT incentives, plus a private EVM chain for multi-region consistency.',
    ],
  },
  {
    role: 'Concept Engineer',
    company: 'Everledger',
    date: 'Feb 2021 – Oct 2021',
    stack: ['React', 'Hyperledger Fabric', 'Besu', 'WeChat API'],
    bullets: [
      'Built React provenance widgets that embed on retailers’ sites so buyers could verify a diamond’s provenance where they shopped.',
      'Opened the Chinese market through a WeChat integration and Fabric extensions for local compliance; delivered the Fabric-to-Besu proof of concept that shaped the chain strategy.',
    ],
  },
  {
    role: 'Software Engineer',
    company: 'Accenture',
    date: 'Sep 2018 – Jan 2021',
    stack: ['Node.js', 'Ripple', 'Hyperledger Bevel', 'Kubernetes', 'GitOps'],
    bullets: [
      'Built Node.js services and Ripple APIs connecting Kotak Mahindra Bank to the Ripple network for cross-border transfers.',
      'As a core contributor to <strong>Hyperledger Bevel</strong>, built GitOps pipelines that turned days of manual Fabric, Besu and Quorum setup per client into automated Kubernetes rollouts.',
    ],
  },
]

export const EDUCATION = [
  { degree: 'M.Tech, Computational Mathematics', school: 'NIT Surathkal', date: '2016 – 2018' },
  { degree: 'B.Tech', school: 'Delhi Technological University', date: '2011 – 2015' },
]
