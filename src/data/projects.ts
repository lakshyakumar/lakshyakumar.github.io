// Every project lives here. The CV only has room for a few; this page has room for all of them.
export type Project = {
  name: string
  desc: string
  tags: string[]
  url?: string
  linkLabel?: string
  featured?: boolean
  /** Longer write-up shown on featured cards. */
  long?: string
  highlights?: string[]
}

export type ProjectGroup = { id: string; title: string; blurb: string; projects: Project[] }

export const PROJECT_GROUPS: ProjectGroup[] = [
  {
    id: 'payments',
    title: 'Payments, ledgers & Web3',
    blurb: 'Systems that move money and have to be right every time.',
    projects: [
      {
        name: 'Distributed Ledger',
        featured: true,
        desc: 'A sharded, tamper-evident distributed ledger I designed and built as the system of record for a regulated fiat/crypto payments platform.',
        long: 'Payments platforms that operate across jurisdictions need a ledger that regulators can trust and that keeps growing without a schema rewrite. I designed and built one from scratch. It is the system of record for every balance and settlement at ZepaPay.',
        highlights: [
          'Sharded store: balance and settlement reads fan out across shards and are aggregated on the way back (scatter-gather). Adding capacity means adding a shard, not rewriting the schema.',
          'Tamper-evident audit trail of every transaction, built to meet compliance requirements in the UK and other countries.',
          'PII is kept out of the ledger entirely. It lives in a separate tokenized vault, so right-to-erasure requests never break the immutable history.',
          'Exactly-once settlement: worker election on Postgres advisory locks, so only one replica runs the settlement job per tick.',
        ],
        tags: ['Postgres', 'Sharding', 'Scatter-Gather', 'Compliance', 'PII Vault'],
        url: 'https://app.zepapay.com/',
        linkLabel: 'Running in production at ZepaPay',
      },
      {
        name: 'ZepaPay',
        featured: true,
        desc: 'Fiat on/off-ramp for crypto, built for Consult Now on Payram’s rails. I was tech lead and architected it from scratch with a team of four.',
        long: 'ZepaPay moves money between fiat and crypto, handles KYC and compliance, and runs settlement end to end on the distributed ledger above. I also built the AI agents behind its support and operations.',
        highlights: [
          'AI agents with strict tool schemas, prompt-injection guardrails and model routing to keep cost down.',
          'Nothing ships without passing trajectory evals and an LLM judge.',
          'Incident detection under 4 minutes with OpenTelemetry across HTTP, Postgres and Redis.',
        ],
        tags: ['Payments', 'On/Off-Ramp', 'KYC', 'AI Agents', 'Evals'],
        url: 'https://app.zepapay.com/',
      },
      {
        name: 'Hyperledger Bevel',
        desc: 'Open-source accelerator for deploying distributed ledgers on Kubernetes. Core contributor to the GitOps pipelines for Hyperledger Fabric, Besu and JP Morgan Quorum.',
        tags: ['Hyperledger', 'Kubernetes', 'GitOps', 'Open Source'],
        url: 'https://github.com/hyperledger/bevel',
      },
      {
        name: 'Fund Tokenization Platform',
        desc: 'End-to-end tokenization of institutional funds across EVM and Provenance: ERC-1400 security tokens, staking and secondary sales. ACID off-chain, BASE on-chain.',
        tags: ['ERC-1400', 'Solidity', 'Provenance'],
        url: 'https://github.com/lakshyakumar/Tokenization-Platform',
      },
      {
        name: 'ERC-4337 Account Abstraction',
        desc: 'A step-by-step Solidity walk-through of smart-contract wallets: UserOperations, bundlers, paymasters and the EntryPoint.',
        tags: ['ERC-4337', 'Solidity', 'Learning'],
        url: 'https://github.com/lakshyakumar/Demistifying-Account-Abstraction-A-Step-by-Step-Exploration',
      },
      {
        name: 'EIP-7702 Proof of Concept',
        desc: 'An example of EIP-7702 smart-contract wallets: the approach behind sponsored gas and batched sweeps, so deposit addresses don’t need pre-funding.',
        tags: ['EIP-7702', 'Solidity', 'Gas Sponsorship'],
        url: 'https://github.com/lakshyakumar/ERC-7702',
      },
      {
        name: 'Wallact',
        desc: 'A small TypeScript wrapper over ethers.js for contract interaction, with a cleaner API, better errors and less boilerplate. Published on npm.',
        tags: ['TypeScript', 'ethers.js', 'npm'],
        url: 'https://github.com/lakshyakumar/wallact',
      },
    ],
  },
  {
    id: 'production',
    title: 'Production-readiness & tooling',
    blurb: 'Tools I built to make services survive production.',
    projects: [
      {
        name: 'Mjolnir',
        featured: true,
        desc: 'Open-source production-readiness audit. It checks any backend against a 19-item checklist and returns WORTHY or NOT WORTHY, with file-level evidence.',
        long: 'Mjolnir is my audit written down as a tool. It is language- and agent-agnostic and ships as a skill for Claude Code and Cowork.',
        highlights: [
          'Covers circuit breakers, distributed rate limiting, leader election, OpenTelemetry tracing, RED metrics, graceful shutdown, distroless images, schema migrations and more.',
          'Every finding points at a file and line, so the report doubles as a fix list.',
        ],
        tags: ['Open Source', 'Production-Readiness', 'Claude Skill'],
        url: 'https://github.com/lakshyakumar/mjolnir',
      },
      {
        name: 'Production-ready URL Shortener',
        desc: 'A 200-line Go tutorial service taken all the way to production: layered architecture, circuit breakers, Redis rate limiting, leader election, OpenTelemetry, graceful shutdown and a distroless image.',
        tags: ['Go', 'Production-Readiness', 'Reference'],
        url: 'https://github.com/lakshyakumar/production-ready-url-shortner-server',
      },
      {
        name: 'Microservice Checklist',
        desc: 'An interactive checklist for building and reviewing microservices, built in Next.js.',
        tags: ['Next.js', 'Checklist'],
        url: 'https://github.com/lakshyakumar/Microservice-checklist',
      },
      {
        name: 'Turbulent',
        desc: 'A Node performance toolkit and React/Next.js hook library for blockchain UIs: wallet state, transaction status, chain switching and balance polling.',
        tags: ['React', 'Web3 Hooks', 'npm'],
        url: 'https://github.com/lakshyakumar/turbulent',
      },
      {
        name: 'XlToDb',
        desc: 'Streams large spreadsheets into Postgres or MySQL with schema inference, batched inserts and clear error reporting. Published on npm.',
        tags: ['Node.js', 'ETL', 'npm'],
        url: 'https://www.npmjs.com/package/xltodb',
      },
      {
        name: 'Next.js Boilerplate',
        desc: 'A Next.js, Tailwind and Mongoose starter with authentication, TypeScript and a clean module layout.',
        tags: ['Next.js', 'TypeScript', 'MongoDB'],
        url: 'https://github.com/lakshyakumar/Nextjs-boilerplate',
      },
    ],
  },
  {
    id: 'ai',
    title: 'AI & agent systems',
    blurb: 'Agents, retrieval and MCP, built to be evaluated rather than demoed.',
    projects: [
      {
        name: 'RepoMind',
        desc: 'An MCP server for coding agents. It ingests a whole codebase and exposes structured context, semantic search and file-level queries as tools.',
        tags: ['MCP', 'Python', 'AI Agents'],
        url: 'https://github.com/lakshyakumar/repomind',
      },
      {
        name: 'Advanced RAG Assistant',
        desc: 'Document Q&A that rewrites and simplifies the user’s query before vector retrieval, which noticeably improves relevance. Built with LangChain and LangGraph.',
        tags: ['RAG', 'LangGraph', 'Python'],
        url: 'https://github.com/lakshyakumar/Advanced-RAG',
      },
      {
        name: 'TypeScript MCP Server',
        desc: 'An MCP server in TypeScript over JSON-RPC 2.0, with modular tool registration and a handler design that scales horizontally.',
        tags: ['MCP', 'TypeScript', 'JSON-RPC'],
        url: 'https://github.com/lakshyakumar/typescript-mcp',
      },
      {
        name: 'ContextWeaver AI',
        desc: 'A context-aware agent on LangGraph and PydanticAI. It searches the web, builds persistent knowledge bases, budgets tokens and switches subgraphs by query type.',
        tags: ['LangGraph', 'PydanticAI', 'FastAPI'],
        url: 'https://github.com/lakshyakumar/ContextWeaver-AI',
      },
      {
        name: 'Knowledge Base AI',
        desc: 'A FastAPI agent that scrapes URLs, chunks and embeds them, and answers natural-language questions over the resulting knowledge base.',
        tags: ['RAG', 'LangGraph', 'Python'],
        url: 'https://github.com/lakshyakumar/Knowledge-Base-AI',
      },
      {
        name: 'Prism Canvas',
        desc: 'A Claude skill for founders that extends the Lean Canvas with competitor analysis, validation frameworks and go-to-market planning.',
        tags: ['Claude Skill', 'Founder Tools'],
        url: 'https://github.com/lakshyakumar/prism-canvas',
      },
      {
        name: 'Filmy Agent',
        desc: 'A Rust agent that writes director-style prompts for image and video models by combining film knowledge retrieval with prompt engineering.',
        tags: ['Rust', 'Generative AI'],
        url: 'https://github.com/lakshyakumar/filmy_agent',
      },
    ],
  },
  {
    id: 'learning',
    title: 'Learning platforms',
    blurb: 'Places to practise the things on this page.',
    projects: [
      {
        name: 'Capstok',
        featured: true,
        desc: 'A hands-on learning platform for builders: 7,500+ challenges across 16 tracks covering engineering, AI, DevOps, security, blockchain and more.',
        long: 'Capstok plugs into AI assistants. Claude, Cursor or any MCP-aware agent can pull the course material over a read-only API to teach and quiz you, in 40+ languages.',
        highlights: [
          '7,500+ challenges across 16 tracks, from AI to systems to security.',
          'MCP-ready: your own AI assistant becomes the tutor.',
          'Available in 40+ languages.',
          'Tracks include Engineering (Scale Your App to 100,000 Users, Handle a Million Requests per Second, Fix Slow Database Queries), Agentic and Applied AI, DevOps, Security and Blockchain.',
        ],
        tags: ['MCP', 'AI Learning', 'Platform'],
        url: 'https://www.capstok.com/',
      },
      {
        name: 'Crucible',
        desc: '100 self-contained challenges across AI, blockchain, scalable systems and concurrency, with progressive difficulty.',
        tags: ['TypeScript', 'Challenges'],
        url: 'https://lakshyakumar.github.io/crucible',
      },
      {
        name: 'LeadPrep',
        desc: 'An interview-prep roadmap covering system design, distributed systems, algorithms and engineering leadership.',
        tags: ['System Design', 'Interview Prep'],
        url: 'https://github.com/lakshyakumar/leadprep',
      },
    ],
  },
]

export const FEATURED = PROJECT_GROUPS.flatMap((g) => g.projects).filter((p) => p.featured)
export const PROJECT_COUNT = PROJECT_GROUPS.reduce((n, g) => n + g.projects.length, 0)
