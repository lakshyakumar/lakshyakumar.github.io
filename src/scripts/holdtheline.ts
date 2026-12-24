// Hold the Line: the simulation model. Pure functions, no DOM, so it can be
// unit-run in Node to balance the game.
//
// The model in one breath:
//   1. Traffic (rps) ramps over 8 waves of 20s; each wave fires one real incident.
//   2. Pods serve PER_POD rps each. Overflow is rejected, or parked in a queue if you have one.
//   3. Every accepted request writes to the ledger DB. DB latency rises with load / capacity,
//      and the per-request cost grows as the ledger table grows (unless archived + indexed).
//   4. Dependencies (payment provider, Redis) degrade during events; breakers and timeouts
//      decide whether that slowness spreads into the API or stays contained.
//   5. Failed requests burn the SLO error budget; ambiguous failures retried without idempotency
//      keys, and settlement crons running on every pod, create double charges.

export type UpgradeId =
  | 'replica' | 'queue' | 'limiter' | 'breaker' | 'leader' | 'idem' | 'graceful' | 'shard' | 'archive'

export interface Upgrade {
  id: UpgradeId
  name: string
  cost: number
  blurb: string
  /** Maps the upgrade to the incident it really saves you from (end-screen debrief). */
  saved: string
  repeatable?: boolean
}

export const UPGRADES: Upgrade[] = [
  { id: 'replica', name: 'Add replica', cost: 60, repeatable: true,
    blurb: 'Another pod: more capacity. Also more copies of every cron and every per-pod limit.',
    saved: 'Replicas carried the ramp. Horizontal scale is the easy part; what it exposes is the hard part.' },
  { id: 'queue', name: 'Worker pool + queue', cost: 120,
    blurb: 'Accept the payment, return 202, dispatch from a queue. Spikes become backlog, not errors.',
    saved: 'The queue split initiation from dispatch, so the flash sale and the slow provider became backlog instead of 5xx.' },
  { id: 'limiter', name: 'Shared rate limiter', cost: 90,
    blurb: 'One Redis token bucket for all pods, so N pods can’t send N× the provider’s quota.',
    saved: 'The shared token bucket kept you under the provider quota once you had several pods.' },
  { id: 'breaker', name: 'Circuit breaker + timeouts', cost: 100,
    blurb: 'Fail fast on a slow provider or Redis instead of letting every thread wait on it.',
    saved: 'Timeouts and breakers stopped the slow provider and the Redis outage from cascading into the API.' },
  { id: 'leader', name: 'Leader election for jobs', cost: 70,
    blurb: 'Only one pod runs the settlement cron. Without it, every replica settles the same batch.',
    saved: 'Leader election meant settlement ran once, not once per replica.' },
  { id: 'idem', name: 'Idempotency keys', cost: 80,
    blurb: 'A retried charge with the same key returns the first result instead of charging again.',
    saved: 'Idempotency keys turned client retries after timeouts and dropped connections into no-ops.' },
  { id: 'graceful', name: 'Graceful shutdown', cost: 60,
    blurb: 'On SIGTERM: stop taking work, drain in-flight requests, then exit. Deploys stop dropping calls.',
    saved: 'Graceful shutdown let the mid-traffic deploy drain pods instead of cutting requests in half.' },
  { id: 'shard', name: 'Read replica / shard ledger', cost: 150,
    blurb: 'Spread reads and ledger writes across more database nodes. More headroom for growth.',
    saved: 'The extra database capacity absorbed the Redis cache misses and the month-end reports.' },
  { id: 'archive', name: 'Archive old rows + index', cost: 110,
    blurb: 'Move settled rows out and index the hot path, so queries stop slowing as the table grows.',
    saved: 'Archiving and indexing kept query cost flat while the ledger kept growing.' },
]

export const byId = Object.fromEntries(UPGRADES.map((u) => [u.id, u])) as Record<UpgradeId, Upgrade>

// ── Tunables ────────────────────────────────────────────────────────────────
export const WAVE_LEN = 20            // seconds of game time per wave
export const WAVES = 8
export const DURATION = WAVE_LEN * WAVES
const PER_POD = 130                   // rps one API pod can serve
const DB_CAP = 700                    // ledger query units per second on one primary
const SHARD_MULT = 2.4                // capacity multiplier from read replica + sharding
const PROVIDER_QUOTA = 450            // payment provider's account-wide rps quota
const BASE_LAT = 45                   // ms of app work per request
const PROVIDER_LAT = 160              // ms per provider call when healthy
const PROVIDER_SLOW_LAT = 2600        // ms per provider call when degraded
const MAX_QUEUE_AGE = 40              // seconds; older queued payments expire (count as failed)
export const BUDGET = 2400            // SLO error budget: failed requests you can afford
export const MAX_DOUBLES = 25         // double charges before finance pulls the plug
const START_CREDITS = 140
const CREDITS_PER_REQ = 1 / 30        // earned per successfully served request
const CRON_EVERY = 5                  // settlement job cadence (seconds) from wave 3
const DOUBLE_PER_AMBIGUOUS = 0.018    // retries of ambiguous failures that double-charge (no idempotency)

export interface Wave { name: string; hint: string }
export const WAVE_INFO: Wave[] = [
  { name: 'Soft launch', hint: 'Traffic is climbing. One pod won’t hold it for long.' },
  { name: 'Launch post goes viral', hint: 'Traffic doubles. Add capacity before the error rate climbs.' },
  { name: 'Settlement cron goes live', hint: 'A cron settles payments every few seconds. On how many pods?' },
  { name: 'Flash sale', hint: 'A 2× spike is coming. The provider caps you at 450 rps across all pods.' },
  { name: 'Payment provider goes slow', hint: 'Provider calls now take 2.6s. Do your threads wait for them?' },
  { name: 'Redis partial outage', hint: 'Cache misses pile onto the database, and Redis calls hang.' },
  { name: 'Deploy at peak traffic', hint: 'A rolling deploy restarts every pod. What happens to in-flight requests?' },
  { name: 'Month-end: the ledger is huge', hint: 'Reports run on a table that has grown all game. Queries get slower.' },
]

/** Base traffic curve: a launch-day ramp, with the flash sale on top. */
export function arrivalRps(t: number): number {
  const ramp = 70 + 330 * Math.min(1, t / 130) // 70 → 400 rps
  const sale = t >= 64 && t < 76 ? 1.9 : 1      // flash sale: 12s at ~1.9×
  return ramp * sale
}

/** Which incidents are active at time t. */
export function incidents(t: number) {
  return {
    cron: t >= 40,                      // settlement job runs from wave 3 onwards
    providerSlow: t >= 84 && t < 99,
    redisOut: t >= 104 && t < 118,
    deploy: t >= 124 && t < 136,
    monthEnd: t >= 140,
  }
}

export interface State {
  t: number
  credits: number
  replicas: number
  owned: Partial<Record<UpgradeId, boolean>>
  purchases: { id: UpgradeId; t: number }[]
  backlog: number            // queued payments waiting for dispatch
  ledgerRows: number         // grows with every successful payment
  failed: number             // total failed requests (burns the budget)
  served: number             // total successful requests
  doubles: number            // double charges
  nextCron: number
  lastFailedRps: number      // feeds client retries into next tick's traffic
  // Live metrics (last tick)
  rps: number
  p95: number
  errRate: number
  dbUtil: number
  lag: number                // seconds a newly queued payment waits for dispatch
  // Attribution for the debrief: failures and doubles by cause
  cause: Record<string, number>
  doubleCause: Record<string, number>
  over: null | 'win' | 'budget' | 'doubles'
  messages: string[]         // new log lines since the UI last drained them
}

export function newState(): State {
  return {
    t: 0, credits: START_CREDITS, replicas: 1, owned: {}, purchases: [], backlog: 0, ledgerRows: 0,
    failed: 0, served: 0, doubles: 0, nextCron: 43, lastFailedRps: 0,
    rps: 0, p95: 0, errRate: 0, dbUtil: 0, lag: 0, cause: {}, doubleCause: {}, over: null, messages: [],
  }
}

export function costOf(s: State, id: UpgradeId): number {
  const u = byId[id]
  return id === 'replica' ? u.cost + 20 * (s.replicas - 1) : u.cost
}

export function canBuy(s: State, id: UpgradeId): boolean {
  if (s.over) return false
  if (id === 'replica' && s.replicas >= 8) return false
  if (!byId[id].repeatable && s.owned[id]) return false
  return s.credits >= costOf(s, id)
}

export function buy(s: State, id: UpgradeId): boolean {
  if (!canBuy(s, id)) return false
  s.credits -= costOf(s, id)
  if (id === 'replica') s.replicas++
  else s.owned[id] = true
  s.purchases.push({ id, t: s.t })
  return true
}

const add = (rec: Record<string, number>, k: string, v: number) => { if (v > 0) rec[k] = (rec[k] ?? 0) + v }

/** Advance the world by dt seconds. */
export function step(s: State, dt: number) {
  if (s.over) return
  const has = (id: UpgradeId) => !!s.owned[id]
  const ev = incidents(s.t)
  const r = s.replicas
  const fails: Record<string, number> = {} // failed rps by cause, this tick
  let ambiguous = 0                        // rps of failures where the charge may have gone through

  // 1. Traffic in: organic demand plus clients retrying what failed last tick.
  const arrival = arrivalRps(s.t) + 0.35 * s.lastFailedRps

  // 2. API capacity.
  let podFactor = 1
  if (ev.deploy) {
    // One pod is always restarting. Without graceful shutdown it also drops its in-flight work.
    podFactor = Math.max(0.5, (r - 1) / r)
    if (!has('graceful')) {
      const dropped = arrival * Math.min(0.5, 0.6 / r + 0.06)
      fails.deploy = dropped
      ambiguous += dropped
    }
  }
  let extraLat = 0
  if (ev.redisOut && !has('breaker')) {
    podFactor *= 0.6    // every request waits on Redis until its (missing) timeout
    extraLat += 900
  } else if (ev.redisOut) extraLat += 20 // breaker open: skip the cache, go straight to DB
  const sync = !has('queue')
  if (ev.providerSlow && !has('breaker')) podFactor *= sync ? 0.3 : 0.75 // threads parked on provider calls
  // With a queue the API only validates, writes the intent and returns 202: much cheaper per request.
  const apiCap = r * PER_POD * podFactor * (sync ? 1 : 1.6)

  const wanted = Math.max(0, arrival - (fails.deploy ?? 0))
  const accepted = Math.min(wanted, apiCap)
  fails.capacity = wanted - accepted
  const util = wanted / Math.max(1, apiCap)

  // 3. Database: every accepted request writes the ledger. Cost per request grows with table size.
  const growth = has('archive') ? 1 : 1 + s.ledgerRows / 50000
  const cacheMiss = ev.redisOut ? 2.0 : 1
  const report = ev.monthEnd ? 260 : 0
  const dbCap = DB_CAP * (has('shard') ? SHARD_MULT : 1)
  const dbLoad = accepted * growth * cacheMiss + report * (has('archive') ? 0.5 : 1)
  const dbUtil = dbLoad / dbCap
  const dbOk = dbUtil > 1 ? 1 / dbUtil : 1
  fails.database = accepted * (1 - dbOk)
  let ok = accepted * dbOk
  const dbLat = 6 * growth / (1 - Math.min(dbUtil, 0.97))

  // 4. Payment provider. Quota is account-wide; per-pod limiters each think they own all of it.
  const provLat = ev.providerSlow ? PROVIDER_SLOW_LAT : PROVIDER_LAT
  let served = 0
  let p95: number
  if (sync) {
    // Synchronous: the request waits for the provider.
    let out = ok
    if (ev.providerSlow) {
      if (has('breaker')) { fails.provider = out * 0.55; out *= 0.45 }       // fail fast, half-open lets some through
      else { const to = out * 0.35; fails.provider = to; ambiguous += to; out -= to } // client timeouts mid-charge
    }
    if (out > PROVIDER_QUOTA) {
      if (has('limiter')) { fails.quota = out - PROVIDER_QUOTA; out = PROVIDER_QUOTA }  // shed cleanly with 429
      else { const over = out - PROVIDER_QUOTA; const pen = Math.min(out * 0.6, over * 2.2); fails.quota = pen; out -= pen } // provider throttles the account
    }
    served = out
    p95 = BASE_LAT + dbLat + (ev.providerSlow && has('breaker') ? 300 : provLat) * 1.4 + extraLat
  } else {
    // Async: accept → 202, workers dispatch from the queue.
    s.backlog += ok * dt
    let dispatch = r * PER_POD * 1.1
    if (has('limiter')) dispatch = Math.min(dispatch, PROVIDER_QUOTA)
    const normalDispatch = dispatch
    if (ev.providerSlow) dispatch *= has('breaker') ? 0 : 0.3 // breaker open: pause dispatch, no hung workers
    let out = Math.min(s.backlog / dt, dispatch)
    s.backlog -= out * dt
    if (ev.providerSlow && !has('breaker')) { const to = out * 0.5; fails.provider = to; ambiguous += to; out -= to }
    if (out > PROVIDER_QUOTA && !has('limiter')) {
      const over = out - PROVIDER_QUOTA; const pen = Math.min(out * 0.6, over * 2.2); fails.quota = pen; out -= pen
    }
    // Payments older than MAX_QUEUE_AGE expire.
    const ageCap = Math.max(MAX_QUEUE_AGE * normalDispatch, 2000)
    if (s.backlog > ageCap) { fails.expired = (s.backlog - ageCap) / dt; s.backlog = ageCap }
    served = out
    ok = served
    p95 = BASE_LAT + dbLat + 25 + extraLat // provider is off the request path
  }
  // Queueing delay at the API when pods run hot.
  p95 += BASE_LAT * Math.min(20, util / Math.max(0.05, 1 - Math.min(util, 0.95)))

  // 5. Settlement cron: runs on every pod unless one leader is elected.
  if (ev.cron && s.t >= s.nextCron) {
    s.nextCron += CRON_EVERY
    if (!has('leader') && r > 1) {
      const d = (r - 1) * 2
      s.doubles += d
      add(s.doubleCause, 'cron', d)
      s.messages.push(`Settlement cron ran on ${r} pods: ${d} payouts settled twice.`)
    }
  }
  // 6. Retries of ambiguous failures double-charge without idempotency keys.
  if (!has('idem') && ambiguous > 0) {
    const d = ambiguous * dt * DOUBLE_PER_AMBIGUOUS
    s.doubles += d
    add(s.doubleCause, 'retry', d)
  }

  // 7. Book-keeping.
  let failedRps = 0
  for (const k in fails) { const v = Math.max(0, fails[k]); failedRps += v; add(s.cause, k, v * dt) }
  // Slow counts too: the SLO is "succeeds in under 2s". Once p95 passes 2s, a slice of
  // even the successful requests is out of SLO.
  const slow = p95 > 2000 ? served * Math.min(0.4, 0.05 * p95 / 2000) : 0
  add(s.cause, 'slow', slow * dt)
  s.failed += (failedRps + slow) * dt
  s.served += served * dt
  s.ledgerRows += served * dt
  s.credits += served * dt * CREDITS_PER_REQ
  s.lastFailedRps = failedRps
  s.rps = arrival
  s.p95 = p95
  s.errRate = failedRps / Math.max(1, arrival)
  s.lag = sync ? 0 : s.backlog / Math.max(1, served)
  s.dbUtil = dbUtil
  s.t += dt

  if (s.failed >= BUDGET) s.over = 'budget'
  else if (s.doubles >= MAX_DOUBLES) s.over = 'doubles'
  else if (s.t >= DURATION) s.over = 'win'
}

export const waveIndex = (t: number) => Math.min(WAVES - 1, Math.floor(t / WAVE_LEN))
