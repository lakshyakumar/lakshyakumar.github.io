// Agent skills I've published, and the technical toolbox (mirrors the CV's Core Skills).

export const AGENT_SKILLS = [
  {
    name: 'Mjolnir',
    tagline: 'Is this service production-worthy?',
    desc: 'Audits a backend repository against a 19-item production-readiness checklist. It detects the stack, marks each item present, partial or missing with file evidence, recommends the idiomatic library for what’s missing, and ends with one verdict: WORTHY or NOT WORTHY.',
    triggers: ['“Is this service production-ready?”', '“Audit this backend.”', '“What’s missing before I ship?”'],
    works: 'Claude Code, Cowork, or any agent that can read files. It also works as a plain human checklist.',
    url: 'https://github.com/lakshyakumar/mjolnir',
    play: 'play/mjolnir/',
  },
  {
    name: 'Prism Canvas',
    tagline: 'Market intelligence for founders',
    desc: 'A Claude Code skill that turns a startup idea into a source-backed market report: the 9-section Lean Canvas by default, and 12 more sections in extended mode, including why now, riskiest assumptions, rising and failed competitors, Mom Test questions and a marketing hook. It confirms the problem, solution and customer with you before it researches anything.',
    triggers: ['/prism your idea here', '/prism your idea here --extended'],
    works: 'Claude Code. A PROMPT.md version works in any LLM with web search.',
    url: 'https://github.com/lakshyakumar/prism-canvas',
  },
]

export const MCP_SERVERS = [
  { name: 'RepoMind', desc: 'Repository intelligence for coding agents: structured context, semantic search and file-level queries over a whole codebase.', url: 'https://github.com/lakshyakumar/repomind' },
  { name: 'TypeScript MCP', desc: 'An MCP server over JSON-RPC 2.0 with modular tool registration.', url: 'https://github.com/lakshyakumar/typescript-mcp' },
  { name: 'Capstok', desc: 'A read-only MCP API so any assistant can teach and quiz from 7,500+ challenges.', url: 'https://www.capstok.com/' },
]

export const TOOLBOX = [
  { group: 'Production-readiness', items: ['OpenTelemetry', 'Structured & masked logging', 'RED + business metrics', 'Circuit breakers', 'Timeouts & retries with jitter', 'Distributed rate limiting', 'Leader election', 'Graceful shutdown', 'Chaos testing with simulators', 'Fuzz testing', 'Benchmarks', 'Schema migrations', 'Distroless images'] },
  { group: 'Databases & scaling', items: ['Postgres', 'Redis', 'MongoDB', 'Query plans & indexing', 'Keyset pagination', 'Connection-pool sizing', 'Read replicas', 'Sharding & scatter-gather', 'Archiving & retention', 'Caching (stampede-safe)', 'Vector databases'] },
  { group: 'Payments & compliance', items: ['Multi-gateway orchestration', 'Payment intents', 'UPI / QR', 'WhatsApp payments', 'Recurring mandates', 'Reason-aware retries', 'KYC', 'PII tokenization vaults', 'Ledgers', 'Payment metrics'] },
  { group: 'Distributed systems', items: ['Microservices', 'Event-driven architecture', 'AWS SQS', 'Saga orchestration', 'Transactional outbox / inbox', 'Idempotency keys', 'Worker pools', 'Distributed locks', 'ACID & BASE'] },
  { group: 'AI & agents', items: ['LangChain', 'LangGraph', 'PydanticAI', 'CrewAI', 'RAG', 'Hybrid retrieval & reranking', 'MCP servers', 'Agent gateways', 'Intent routing', 'Guardrails', 'Model routing', 'LLM-as-judge', 'Trajectory evals', 'CI eval gates'] },
  { group: 'Blockchain', items: ['EVM', 'Ethereum', 'Polygon', 'Avalanche', 'Hyperledger Fabric', 'Besu', 'Provenance', 'Ripple', 'ERC-1400', 'ERC-4337', 'EIP-7702', 'Cross-chain bridges', 'Tokenization'] },
  { group: 'Cloud & DevOps', items: ['AWS ECS', 'EC2', 'Lambda', 'S3', 'SQS', 'CodePipeline', 'Secrets Manager', 'Docker', 'Kubernetes', 'GitHub Actions', 'GitOps', 'Blue-green & canary releases'] },
  { group: 'Code health', items: ['SOLID principles', 'Clean / layered architecture', 'Interfaces at the boundaries', 'TDD', 'TDD with AI agents', 'Testcontainers', 'Fuzz & property tests', 'Code review standards'] },
  { group: 'Languages', items: ['Go', 'TypeScript', 'JavaScript', 'Python', 'Solidity', 'Rust'] },
  { group: 'Leadership', items: ['Orgs of up to 35 (5 leads)', 'Hiring', 'Architecture review', 'Delivery', 'Mentoring', 'Blameless post-mortems', 'Incident command'] },
]
