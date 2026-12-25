// Capstok (my learning platform) tracks and the courses that pair with this site's games and fixes.
const BASE = 'https://www.capstok.com/tracks/'

export const CAPSTOK_TRACKS: { name: string; slug: string; desc?: string }[] = [
  { name: 'Engineering', slug: 'engineering', desc: 'Distributed systems, databases and concurrency at the level they actually break.' },
  { name: 'Agentic and Applied AI', slug: 'agentic-applied-ai', desc: 'Context, RAG, agents, serving and the production lifecycle.' },
  { name: 'DevOps & Cloud Infrastructure', slug: 'devops', desc: 'Build and scale multi-cloud infrastructure like a senior SRE.' },
  { name: 'Security', slug: 'security', desc: 'Web, system and device: defend and test like a senior.' },
  { name: 'Blockchain', slug: 'blockchain', desc: 'Smart contracts, ZK cryptography and high-performance chains.' },
  { name: 'Machine Learning', slug: 'machine-learning' },
  { name: 'Open Models', slug: 'open-models' },
  { name: 'Creative AI', slug: 'creative-ai' },
  { name: 'Mathematics', slug: 'mathematics' },
  { name: 'Quality Analysis', slug: 'quality-analysis' },
  { name: 'Product Management', slug: 'product-management' },
  { name: 'Entrepreneurship', slug: 'entrepreneurship' },
  { name: 'Marketing', slug: 'marketing' },
  { name: 'IoT', slug: 'iot' },
  { name: 'Electronics', slug: 'electronics' },
  { name: '3D Printing', slug: '3d-printing' },
].map((t) => ({ ...t, url: BASE + t.slug }))

export type Course = { title: string; desc: string; url: string }
const c = (path: string, title: string, desc: string): Course => ({ title, desc, url: BASE + path })

export const COURSES = {
  scale100k: c('engineering/scaling-to-100k-users', 'Scale Your App to 100,000 Users', 'Fix what’s actually breaking at 100 users, then 1k, then 10k, in the order real teams hit it.'),
  millionRps: c('engineering/million-requests-per-second', 'Handle a Million Requests per Second', 'Cores, packets, handshakes, sockets and blast radius: the machine underneath is not infinite.'),
  queries: c('engineering/query-performance', 'Fix Slow Database Queries in Postgres and MongoDB', 'Stop guessing which index to add. Learn to read what the planner prints.'),
  apis: c('engineering/api-performance', 'Find and Fix Slow APIs', 'From “it feels slow” to a named cause and a measured before and after.'),
  telemetry: c('engineering/telemetry-instrumentation', 'Add Tracing and Metrics to Your App (OpenTelemetry)', 'Span kinds, cardinality, and the browser half nobody instruments.'),
  dbInternals: c('engineering/databases-storage-internals', 'How Databases Store, Find and Protect Your Data', 'Name the cause of “the database is slow”, prove it with numbers, fix it.'),
  scalable: c('engineering/scalable-systems', 'Scalable Systems: From One Server to Ten Thousand', 'Which scaling primitive fixes your bottleneck, and which one adds machinery you’ll get paged about.'),
  pipelines: c('engineering/data-intensive-systems', 'Build Data Pipelines That Never Lose Data', 'Node failures, replays and replication lag: which designs survive them.'),
  concurrency: c('engineering/concurrency', 'Concurrency and Distributed Systems', 'Code that stays correct when threads interleave and the box you depended on dies mid-request.'),
  systemDesign: c('engineering/system-design', 'System Design: Design 10 Real Systems', 'Find six ways each design breaks, then defend what you would change.'),
  k8s: c('devops/docker-kubernetes', 'Docker and Kubernetes: From Laptop to Production', 'A self-healing, autoscaling, GitOps-driven platform you’d carry a pager for.'),
  agents: c('agentic-applied-ai/building-production-agents', 'Build an AI Agent Ready for Real Users', 'Survive real traffic, real attackers and a real bill.'),
  evals: c('agentic-applied-ai/ai-evaluation', 'Test and Measure Your AI App', 'Datasets, scorers and CI gates that catch damage before users do.'),
  rag: c('agentic-applied-ai/rag-systems', 'Build an AI That Answers From Your Documents (RAG)', 'Make it right often enough that people stop double-checking it.'),
  scaleAgents: c('agentic-applied-ai/scaling-agentic-systems', 'Scale AI Agents to Millions of Users', 'Each move before you need it, from ten users to ten thousand.'),
  fintechSec: c('security/product-financial-security', 'Fintech Security: Stop Fraud, Account Takeover & Payment Abuse', 'Fraud rules, KYC checks and breach playbooks for money-moving products.'),
  aiSec: c('security/llm-ai-security', 'AI Security: Break Your Own LLM App', 'Find the holes in your agent before someone else does.'),
  protocols: c('blockchain/protocol-engineering', 'Rebuild 10 Famous Blockchain Protocols', 'The protocols that shaped Ethereum and Solana, small enough to write and break.'),
  zkp: c('blockchain/zkp', 'Zero-Knowledge Proofs', 'The privacy tech behind rollups and hidden-amount payments.'),
} satisfies Record<string, Course>

/** Courses that pair with each game. */
export const GAME_COURSES: Record<string, Course[]> = {
  mjolnir: [COURSES.telemetry, COURSES.scalable, COURSES.k8s],
  'on-call': [COURSES.queries, COURSES.telemetry, COURSES.apis],
  'hold-the-line': [COURSES.scale100k, COURSES.millionRps, COURSES.concurrency],
  'which-outage': [COURSES.scale100k, COURSES.dbInternals, COURSES.pipelines],
  'prompt-to-production': [COURSES.agents, COURSES.evals, COURSES.aiSec],
}

/** Courses that pair with each area on the production-fixes page. */
export const AREA_COURSES: Record<string, Course[]> = {
  'Database & queries': [COURSES.queries, COURSES.dbInternals],
  'Failure isolation': [COURSES.scalable, COURSES.apis],
  'Correctness': [COURSES.concurrency, COURSES.pipelines],
  'Scale & throughput': [COURSES.scale100k, COURSES.millionRps],
  'Deploys': [COURSES.k8s],
  'Observability': [COURSES.telemetry],
}

/** "If you only take a few" picks for the profile. */
export const STARTER_PATH: Course[] = [
  COURSES.scale100k, COURSES.queries, COURSES.telemetry, COURSES.scalable,
  COURSES.agents, COURSES.evals, COURSES.fintechSec, COURSES.millionRps,
]
