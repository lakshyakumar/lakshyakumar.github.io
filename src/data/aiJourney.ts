// The AI-stack journey: each stop is a problem you hit when building with AI, and what you add to fix it.
// Used by the journey on /how-i-build/ and by the "Prompt to Production" game.

export type Verdict = 'best' | 'good' | 'ok' | 'bad'
export type Choice = { text: string; tool: string; verdict: Verdict; why: string; bugs: number; tokens: number; hours: number }
export type Stage = {
  id: string
  problem: string
  story: string
  add: string
  addDetail: string
  tools: string[]
  choices: Choice[]
}

export const STAGES: Stage[] = [
  {
    id: 'memory',
    problem: 'Every session starts from zero',
    story: 'New session. The agent guesses `npm test`; your repo uses pnpm and a custom script. It forgets the same rules every morning.',
    add: 'A short CLAUDE.md',
    addDetail: 'Under 200 lines: build, test and lint commands, plus the hard rules. Loaded every session, so it stays small.',
    tools: ['CLAUDE.md'],
    choices: [
      { text: 'Write a CLAUDE.md under 200 lines: commands and hard rules only', tool: 'Claude Code', verdict: 'best', why: 'The agent starts every session knowing how to build, test and lint, for a few hundred tokens.', bugs: 0, tokens: 1, hours: 0.5 },
      { text: 'Paste the commands into every prompt', tool: 'Any model', verdict: 'ok', why: 'It works, but you pay for it in typing and tokens every single time, and you’ll forget one day.', bugs: 0, tokens: 3, hours: 1 },
      { text: 'Dump the whole 3,000-line wiki into CLAUDE.md', tool: 'Claude Code', verdict: 'bad', why: 'Every session pays for 3,000 lines, and the rules that matter get lost in the noise.', bugs: 1, tokens: 8, hours: 0.5 },
      { text: 'Switch to another model and hope it guesses better', tool: 'GPT / Gemini', verdict: 'bad', why: 'Every model starts from zero without project context. The fix is context, not a different vendor.', bugs: 1, tokens: 2, hours: 1 },
    ],
  },
  {
    id: 'skills',
    problem: 'The rules file keeps growing',
    story: 'Migration rules, event-driven rules, a review checklist… CLAUDE.md is now 900 lines. Every session loads all of it, and the agent starts skipping rules.',
    add: 'Rules in skills',
    addDetail: 'Spec, review, migration and event-driven rules each live in their own skill, loaded only when the task needs it.',
    tools: ['Agent skills'],
    choices: [
      { text: 'Move each rule set into its own skill that loads only when needed', tool: 'Claude Code skills', verdict: 'best', why: 'A migration task loads the migration rules. Nothing else pays for them.', bugs: 0, tokens: 1, hours: 1 },
      { text: 'Keep it all and use a model with a bigger context window', tool: 'Long-context model', verdict: 'ok', why: 'It fits, but you still pay for 900 lines every session, and a long context doesn’t mean it follows rule 412.', bugs: 1, tokens: 6, hours: 0 },
      { text: 'Delete the rules it seems to ignore', tool: '—', verdict: 'bad', why: 'The rules existed because something broke without them. Now it will break again.', bugs: 2, tokens: 0, hours: 0 },
    ],
  },
  {
    id: 'spec',
    problem: 'It built the wrong thing, beautifully',
    story: 'You asked for “refunds”. You got full refunds only: no partial refunds, no idempotency, and amounts stored in a 32-bit int.',
    add: 'A spec skill',
    addDetail: 'My spec skill with Claude Opus: numbered requirement IDs, assumptions, unknowns marked UNKNOWN, data size now / 10× / 100×, failure behaviour and config defaults.',
    tools: ['Spec skill', 'Claude Opus'],
    choices: [
      { text: 'Spec first: requirement IDs, assumptions, UNKNOWNs, data at 10× and 100×, failure behaviour', tool: 'Spec skill + Claude Opus', verdict: 'best', why: 'Partial refunds, idempotency and amount size all surface as requirements or open questions before any code exists.', bugs: 0, tokens: 3, hours: 1 },
      { text: 'Let the agent ask clarifying questions while it codes', tool: 'Claude Code', verdict: 'ok', why: 'Better than nothing, but the questions arrive after half the code is written around the wrong answer.', bugs: 1, tokens: 4, hours: 2 },
      { text: 'Write a longer prompt with stronger words', tool: 'Any model', verdict: 'bad', why: '“Robust, production-grade refunds” is not a requirement. The model fills every gap with a guess.', bugs: 3, tokens: 3, hours: 2 },
    ],
  },
  {
    id: 'challenge',
    problem: 'The spec has its author’s blind spots',
    story: 'The spec looks complete. It was written by one model with your prompt. Who checks it?',
    add: 'A second vendor challenges the spec',
    addDetail: 'A model from a different vendor, such as GPT or Gemini, attacks the spec for gaps, edge cases and scaling limits. Each gap is fixed or accepted.',
    tools: ['GPT', 'Gemini'],
    choices: [
      { text: 'Give it to a different vendor’s model: find gaps, edge cases and scaling limits', tool: 'GPT / Gemini', verdict: 'best', why: 'A model trained differently has different blind spots. It finds what the first one confidently skipped.', bugs: 0, tokens: 2, hours: 0.5 },
      { text: 'Book an hour with two teammates to review it', tool: 'Humans', verdict: 'good', why: 'Works well, and you should still approve it yourself. It just costs more time for every spec.', bugs: 0, tokens: 0, hours: 3 },
      { text: 'Ask the same session: “Is this spec complete?”', tool: 'Claude', verdict: 'bad', why: 'It will mostly agree with itself. Nothing should grade its own work.', bugs: 2, tokens: 1, hours: 0 },
    ],
  },
  {
    id: 'plan',
    problem: 'One giant session wanders',
    story: 'The agent has been going for 90 minutes. The diff touches 41 files, half of them unrelated, and the context is full of dead ends.',
    add: 'Plan mode, then one task per session',
    addDetail: 'Claude Code plan mode breaks the work into small tasks with files touched, migrations and rollback. The plan is saved to plan.md, the session is cleared, and each task gets a fresh session.',
    tools: ['Plan mode', 'plan.md', '/clear'],
    choices: [
      { text: 'Plan mode: small tasks, files, migrations, rollback. Save plan.md, /clear, one task per session', tool: 'Claude Code plan mode', verdict: 'best', why: 'Each session starts from the plan, not 90 minutes of dead ends. Diffs stay small and reviewable.', bugs: 0, tokens: 2, hours: 1 },
      { text: 'Run /compact and keep going', tool: 'Claude Code', verdict: 'ok', why: 'Less context, same wandering. Compacting shrinks the history; it doesn’t give the work a shape.', bugs: 1, tokens: 4, hours: 2 },
      { text: 'Finish it file by file with editor autocomplete', tool: 'Copilot / Cursor Tab', verdict: 'bad', why: 'Autocomplete is great inside a function. It can’t hold a 41-file plan in its head.', bugs: 2, tokens: 2, hours: 4 },
    ],
  },
  {
    id: 'tests',
    problem: 'Green tests, broken feature',
    story: 'Every test passes. You look closer: the agent “fixed” a failing assertion by changing the expected value.',
    add: 'Tests first, never edited by the agent',
    addDetail: 'One or more tests per requirement ID, written before the code and checked to fail for the right reason. Code must pass them unedited; test changes need my approval.',
    tools: ['TDD', 'Requirement IDs'],
    choices: [
      { text: 'Tests first from requirement IDs, check they fail for the right reason, and forbid editing them', tool: 'Claude Code', verdict: 'best', why: 'The tests become the spec the agent can’t argue with. Passing means something again.', bugs: 0, tokens: 2, hours: 1 },
      { text: 'Raise the coverage target to 95%', tool: 'CI', verdict: 'bad', why: 'Coverage counts lines run, not behaviour checked. The agent will hit 95% and still be wrong.', bugs: 2, tokens: 2, hours: 1 },
      { text: 'Ask the agent to promise not to do that again', tool: 'Any model', verdict: 'bad', why: 'A promise in a chat is not a control. Next session, it won’t remember making it.', bugs: 2, tokens: 0, hours: 0 },
    ],
  },
  {
    id: 'hallucination',
    problem: 'It imported a package that doesn’t exist',
    story: '`import { retryWithJitter } from "payments-retry-utils"`. It compiles in the model’s head, not in yours. Worse, anyone could publish a package with that name tomorrow.',
    add: 'Verify every API and package; show real output',
    addDetail: 'The code prompt makes the agent read the files first, verify that every API and package exists, and run the tests showing real output. New dependencies need my approval.',
    tools: ['Code prompt', 'Dependency approval'],
    choices: [
      { text: 'Make it read the files, verify every API and package exists, and show real test output', tool: 'Claude Code', verdict: 'best', why: 'Invented APIs fail at the check, not in production. New dependencies stop at your approval.', bugs: 0, tokens: 2, hours: 0.5 },
      { text: 'Ask another model whether the package exists', tool: 'GPT / Gemini', verdict: 'ok', why: 'Another model can be confidently wrong too. Check the registry and the lockfile, not an opinion.', bugs: 1, tokens: 1, hours: 0.5 },
      { text: 'Trust it; it sounded very sure', tool: 'Any model', verdict: 'bad', why: 'Confidence isn’t evidence. A made-up package name is also an open door for a malicious one.', bugs: 3, tokens: 0, hours: 0 },
    ],
  },
  {
    id: 'loop',
    problem: 'Attempt number nine',
    story: 'The fix failed. Then failed again. The agent is on attempt nine, each patch more creative than the last, and the bill is climbing.',
    add: 'Two strikes and stop',
    addDetail: 'If coding fails twice, stop. Clear the session and fix the spec or plan. Repeated patching burns tokens and invites invented fixes.',
    tools: ['/clear', 'Spec', 'Plan'],
    choices: [
      { text: 'Stop after two failures: /clear, fix the spec or plan, restart the task', tool: 'Claude Code', verdict: 'best', why: 'Two failures mean the task is wrong, not the typing. Fixing the input is cheaper than a tenth retry.', bugs: 0, tokens: 1, hours: 1 },
      { text: 'Switch to the most expensive model and keep patching', tool: 'Biggest model', verdict: 'bad', why: 'A smarter model patching a wrong plan is a more expensive way to be wrong.', bugs: 2, tokens: 10, hours: 2 },
      { text: 'Keep going, it feels close', tool: 'Any model', verdict: 'bad', why: 'Patch loops are where invented fixes come from: silenced errors, skipped checks, weakened tests.', bugs: 3, tokens: 8, hours: 3 },
    ],
  },
  {
    id: 'logs',
    problem: 'Logs eat the context',
    story: 'A failing build prints 6,000 lines of output. The three lines that matter are somewhere in the middle.',
    add: 'Trimmed logs and a small model for summaries',
    addDetail: 'A hook trims long test and build logs before they reach the model, and Claude Haiku handles log summaries and simple searches.',
    tools: ['Hooks', 'Claude Haiku'],
    choices: [
      { text: 'A hook trims logs before they reach the model; Haiku summarises the rest', tool: 'Claude Code hooks + Haiku', verdict: 'best', why: 'The expensive model only ever sees the lines that matter. Cheap work goes to the cheap model.', bugs: 0, tokens: 1, hours: 0.5 },
      { text: 'Summarise it with a small open model running locally', tool: 'Ollama / Llama', verdict: 'good', why: 'Cheap, and the logs never leave your machine. Slightly more setup to keep running.', bugs: 0, tokens: 0, hours: 1 },
      { text: 'Give all 6,000 lines to a long-context model', tool: 'Gemini', verdict: 'ok', why: 'It can read it all, and you pay to send all of it, on every failed build.', bugs: 0, tokens: 6, hours: 0 },
      { text: 'Paste everything into Opus', tool: 'Claude Opus', verdict: 'bad', why: 'Your most expensive model, reading 5,997 lines of noise.', bugs: 0, tokens: 9, hours: 0 },
    ],
  },
  {
    id: 'review',
    problem: 'The author approved its own pull request',
    story: 'Payment code, written by Claude, reviewed by… the same Claude session. It found nothing.',
    add: 'Independent review',
    addDetail: 'CodeRabbit reviews locally in Claude Code and on the pull request. Risky changes get a second vendor’s model. I approve last, reading only the spec and the diff.',
    tools: ['CodeRabbit', 'Second model', 'Me'],
    choices: [
      { text: 'CodeRabbit locally and on the PR, a second vendor for risky code, then you approve', tool: 'CodeRabbit + GPT / Gemini', verdict: 'best', why: 'Each requirement is marked met, not met or unclear with file:line, by reviewers that didn’t write it.', bugs: 0, tokens: 2, hours: 1 },
      { text: 'Have a fresh Claude session review the spec and diff', tool: 'Claude', verdict: 'ok', why: 'Better than the same session, but it shares the author’s training. Fine for low-risk code, not for payments.', bugs: 1, tokens: 2, hours: 0.5 },
      { text: 'Skip review; CI is green', tool: '—', verdict: 'bad', why: 'CI checks what you wrote tests for. Review catches what you didn’t think to test.', bugs: 3, tokens: 0, hours: 0 },
    ],
  },
  {
    id: 'gates',
    problem: 'A secret made it to main',
    story: 'An API key in a test fixture, a vulnerable base image, and an injection the model didn’t flag. All merged on Tuesday.',
    add: 'Deterministic gates',
    addDetail: 'pre-commit (format, lint, Gitleaks), pre-push (types, unit tests, build) and PR checks (Testcontainers, Semgrep, Trivy), required on main. Tools decide, whatever a model believes.',
    tools: ['pre-commit', 'Gitleaks', 'Semgrep', 'Trivy', 'Testcontainers'],
    choices: [
      { text: 'pre-commit, pre-push and required PR checks: Gitleaks, Semgrep, Trivy, Testcontainers', tool: 'Git hooks + GitHub Actions', verdict: 'best', why: 'These pass or fail the same way every time. No model gets a vote.', bugs: 0, tokens: 0, hours: 1 },
      { text: 'Run security scans once a week', tool: 'Scanners', verdict: 'ok', why: 'You’ll find it, about six days after it shipped.', bugs: 1, tokens: 0, hours: 0.5 },
      { text: 'Tell the AI to always check for secrets', tool: 'Any model', verdict: 'bad', why: 'A model “usually” checking is not a gate. Gitleaks always checks.', bugs: 2, tokens: 1, hours: 0 },
    ],
  },
  {
    id: 'release',
    problem: 'Works in CI, breaks for real users',
    story: 'Everything is green. It’s Friday afternoon. Ship it to everyone?',
    add: 'Careful release and a feedback loop',
    addDetail: 'Staging, then a feature flag and a canary to a small share of users, watched with OpenTelemetry and Sentry. Every escaped bug becomes a test and a rule.',
    tools: ['Feature flags', 'Canary', 'OpenTelemetry', 'Sentry'],
    choices: [
      { text: 'Staging, then a flagged canary; watch errors and latency; escaped bugs become tests and rules', tool: 'Flags + OTel + Sentry', verdict: 'best', why: 'A bad change reaches a few users for a few minutes, and the same bug can’t ship twice.', bugs: 0, tokens: 0, hours: 1 },
      { text: 'Ask the AI whether it’s safe to release', tool: 'Any model', verdict: 'bad', why: 'Production release always needs a human. The model has never seen your traffic.', bugs: 2, tokens: 1, hours: 0 },
      { text: 'Ship to 100% and watch Slack', tool: '—', verdict: 'bad', why: 'Your users become the canary, and Slack becomes the alerting.', bugs: 3, tokens: 0, hours: 0 },
    ],
  },
]

/** Where Claude and the alternatives fit. General guidance, not a ranking. */
export const TOOL_FIT: [string, string][] = [
  ['Claude Code', 'Multi-file work in the repo: plan mode, skills, hooks, subagents and MCP.'],
  ['Claude Opus / Sonnet / Haiku', 'Opus for specs, plans and hard bugs; Sonnet for well-defined tasks; Haiku for summaries and searches.'],
  ['GPT / Gemini', 'A second opinion from a different vendor: challenging specs and reviewing risky changes. Long-context models for very large inputs.'],
  ['Cursor / Copilot', 'Fast in-editor completions and small edits inside one file or function.'],
  ['Open models (Ollama, Llama, Qwen)', 'Local and private: summaries, classification and anything that shouldn’t leave the machine.'],
  ['CodeRabbit', 'Automated review on local changes and pull requests, never the only reviewer for risky code.'],
]
