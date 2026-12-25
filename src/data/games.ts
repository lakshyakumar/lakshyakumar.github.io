export const GAMES: { slug: string; name: string; time: string; emoji: string; desc: string; wide?: boolean }[] = [
  {
    slug: 'play/prompt-to-production/',
    name: 'Prompt to Production',
    time: '5 min',
    emoji: '🤖',
    desc: 'Ship one feature with AI past twelve real problems, from forgetful sessions to invented packages. Pick Claude, GPT, Gemini, Cursor or a local model, and build your AI stack as you go.',
    wide: true,
  },
  {
    slug: 'play/mjolnir/',
    name: 'Can your service lift Mjolnir?',
    time: '2 min',
    emoji: '⚒',
    desc: 'Twelve questions from my production-audit checklist. Get a WORTHY or NOT WORTHY verdict and your five most urgent fixes.',
  },
  {
    slug: 'play/on-call/',
    name: 'On-Call at 3 AM',
    time: '10 min',
    emoji: '📟',
    desc: 'The pager goes off. Read the logs, metrics and traces, find the root cause and pick the fix before your time-to-resolve climbs. Every incident really happened.',
  },
  {
    slug: 'play/hold-the-line/',
    name: 'Hold the Line',
    time: '3 min',
    emoji: '📈',
    desc: 'It’s launch day for a payments API. Traffic ramps and things go wrong. Spend your budget on replicas, queues, circuit breakers and leader election to keep p95 inside the SLO.',
  },
  {
    slug: 'play/which-outage/',
    name: 'Which outage are you?',
    time: '1 min',
    emoji: '🔥',
    desc: 'A personality quiz for engineers. Find the outage that is secretly you, and the real fix for it.',
  },
]
