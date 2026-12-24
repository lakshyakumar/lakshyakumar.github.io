---
title: "We Took One App From 12 Users to 100,000. Here’s Every Time It Broke."
description: "A build log, in order: every time one small app broke on the way from 12 users to 100,000, why it broke, and the fix."
date: 2026-09-13
tags: ["Scaling", "Postgres", "Reliability"]
medium: https://medium.com/@lklsquare/we-took-one-app-from-12-users-to-100-000-heres-every-time-it-broke-be11aa38610d
---

![](https://cdn-images-1.medium.com/max/1024/0*MfKQThAuT4i2wSXS)
*Photo by [Rahul Mishra](https://unsplash.com/@rahuulmiishra?utm_source=medium&utm_medium=referral) on [Unsplash](https://unsplash.com?utm_source=medium&utm_medium=referral)*

**A build log, in order. The app is a prop. The failures are real, and they arrive in a predictable sequence.**

Most scaling articles show you the finished architecture. Load balancer here, cache there, a queue in the middle, arrows everywhere. It’s tidy, and it’s useless — because you don’t have that app, and you never lived through the problem that made each box on the diagram necessary.

So let’s do it the other way round. We’re going to build one small app, put it on the internet, and grow it. Every time it breaks, we’ll sit with the failure, work out why it happened, and fix it. Nothing gets added to the stack until something forces it.

The app is **Brewlog** — a coffee brewing journal. You log a brew: beans, grind, time, notes, a photo. You follow people. You comment. That’s the whole product. It is deliberately unremarkable, because the failures we’re chasing don’t care what your app does.

One number before we start. At 100,000 users, Brewlog peaks at around **140 requests per second**. That is not big. It is a single modest server’s worth of traffic. And it still took the site down four separate times.

That’s the point of this piece. You do not need Google’s traffic to hit these walls. You need _slightly more traffic than you had last month_.

### Week 0 | Build It

One small virtual machine. One managed database. A reverse proxy in front handling encryption. Deploys are a git pull and a restart.

Four tables: users, brews, comments, follows. Six endpoints. It took a weekend.

And in that weekend we make four decisions without thinking about them at all:

-   **The database connection pool is set to 100**, a number copied from a tutorial.
-   **Login sessions are kept in the app’s own memory**, because that’s the default.
-   **Uploaded photos are written to the server’s local disk.**
-   **Notification emails are sent inside the request**, while the user waits.

Not one of these is wrong at twelve users. Every one of them is a load-bearing bug by thirty thousand. Keep them in mind — they all come back.

### Week 1 | 12 Users — The site is down and nobody deployed anything

Day four. A friend messages: _site’s down?_

It is. I log into the server and the app simply isn’t running. There’s no crash log, because I never set up logging. Nothing restarted it, because nothing was watching it.

What happened is that I’d started the app by hand from my laptop over a remote shell, and left it running in the background. Days later that background process died — killed with the terminal, or out of memory, I genuinely never found out. Not knowing is itself the lesson.

> **_The fix is a process supervisor._** _Every operating system ships one. It starts your app on boot, restarts it when it dies, and captures its output so a crash leaves a body behind. Starting something by hand and hoping it stays up is not deployment, it’s optimism._

### And then, two days later, the one that actually scared me

Cleaning up test accounts. In production. At eleven at night. I deleted one user’s brews and the database reported 847 rows removed.

There weren’t supposed to be 847. I’d used the wrong ID. Those were real brews, from real people who had been using this thing for a week.

We got them back, because the managed database had continuous backups switched on by default. That was luck, not planning. I had never tested a restore. I did not know whether the backups worked, how long a recovery would take, or how much data I’d lose in the process. I found out all three while sweating.

**The fix is a restore drill, and it takes twenty minutes.** Restore yesterday’s backup into a scratch database. Time how long it takes. Look at the newest record in it and see how far behind the live system it is. Those two numbers are your real recovery time and your real data-loss window, and until you’ve measured them, you don’t have backups — you have a _feeling_ that you have backups.

Ours were eight minutes and four minutes. We wrote both on the front page of the README.

**Two other things went in that evening**, neither of which mattered yet:

1.  Database changes moved into version-controlled migration files instead of being typed into a console by hand. The version where you skip this involves reverse-engineering your own schema from production at 2 AM.
2.  We added two health endpoints that look identical and mean completely different things. One says _this process is alive_. The other says _I can actually serve traffic right now — my database connection works, my start-up finished_. Conflating them means your infrastructure sends real users to a server that isn’t ready for them. Useless in week one. Load-bearing in month seven.

### Week 3 | 140 Users — “It was broken this morning”

An email: _tried to post a brew around 9am, got an error page. Works now._

And I have nothing. My logs are a stream of half-sentences from every request at once, with no timestamps, no user, no way to tell which line belongs to which visit. I cannot tell that person what happened. I cannot tell myself either.

**This is the real failure of this stage. Not the outage — the blindness.**

Three things fix it, and together they’re a weekend.

-   **Logs with structure.** The difference between a log you read and a log you can _search_. Instead of scattering sentences, every request emits one record with consistent fields: who, what route, how long, what status, what went wrong. The content barely changes. What changes is that you can now ask questions of it.
-   **A request ID.** A unique tag generated the moment a request arrives, attached to every log line that request produces, and passed along to anything it calls. Show it on your error page. Now a user pastes a code into an email, you paste it into your log search, and the entire story of that request comes back in one result. One extra field, and guesswork stops being part of the job. It’s the best return on effort on this whole list.
-   **Four numbers on one dashboard.** How fast (latency), how much (traffic), how often it fails (errors), how full things are (saturation). Nothing clever. The point is having somewhere to look that isn’t the app itself.

#### Then I made a four-week mistake

I imported a monitoring template. Thirty-one alert rules, all of them sensible-sounding.

Within a fortnight, the alerts channel was firing forty times a day. Disk at 71 percent. A single error from a bot probing for a login page that doesn’t exist. Processor above 60 percent for one minute. I muted the channel. Then everyone muted the channel.

And then a real one fired — the database was unreachable for twenty minutes — and we found out from a user.

An alert is a contract: _I will interrupt you, because a human needs to make a decision now._ Thirty-one alerts is not a stricter contract. It is no contract at all, because the value of an alert is entirely destroyed by the ones next to it that didn’t matter.

We deleted all thirty-one and wrote three:

-   **Error rate:** Above 1% of requests for 5 minutes _(Means something is broken)_
-   **Latency:** Slowest 1% above 2 seconds for 10 minutes _(Means something is slow)_
-   **Dependency:** The readiness check failing for 5 minutes _(Means the database is gone)_

The test is completely literal: **would I want to be woken at three in the morning for this?** If the honest answer is no, it is a ticket, a dashboard, or a Monday problem. It is not an alert.

### Week 7 | 1,100 Users — The Wall

A newsletter links us. Traffic quadruples in an hour, and the site starts failing in bursts — fine, broken, fine, broken. The logs say the database is refusing new connections. There are none left.

#### The diagnosis, and the counter-intuitive fix

Our database allowed a hundred simultaneous connections. Our connection pool was set to a hundred — that number from week zero — and we were running three copies of the app to use the server’s cores. Three hundred wanted, one hundred available.

The obvious move is to raise the limit. That is the wrong move, and understanding why is probably the most useful thing in this article.

A connection to a database like Postgres is not free or lightweight. Each one gets its own operating-system process and its own slice of memory, and the database’s genuinely useful concurrency is bounded by how many processor cores it has — realistically a small multiple of them. On a two-core machine that’s somewhere under a dozen.

So three hundred connections does not buy you capacity. It buys you three hundred queries fighting over two cores, plus all the overhead of switching between them. The work doesn’t get done faster. It gets done in a worse order, with everyone waiting.

We tested in both directions and the result still surprises people:

-   **100 → 300 total connections:** Resulted in failures
-   **30 → 90 total connections:** 240 req/sec _(Slowest 1%: 410 ms)_
-   **8 → 24 total connections:** 255 req/sec _(Slowest 1%: 62 ms)_

A dramatically smaller pool delivered slightly _more_ throughput and cut the slow tail by more than six times.

The reason is that the queueing has to happen somewhere. Too large a pool pushes it inside the database, where it’s expensive and invisible. A small pool keeps it in your app, where it’s cheap, and where you can put a number on it. So the second half of this fix is a metric: how long requests spend waiting for a free connection. That turns a mysterious slowdown into a gauge you can watch.

#### With the fire out, the actual problem became visible

Once the connection errors stopped, the feed was still slow — around 800 milliseconds. Time to stop guessing and ask the database what it was actually doing.

Every serious database can EXPLAIN its own plan for a query: what it read, in what order, how many rows it touched, where the time went. Ours reported that loading the twenty most recent brews involved reading **every single one of the 486,000 rows in the table**, sorting the entire lot by date, and returning the top twenty. Every time anyone loaded the homepage.

No index existed on the column we were sorting by. The database had no way to find recent brews except to look at all of them. Adding one index took that query from 813 milliseconds to under a millisecond.

> _The discipline here is small and permanent:_ **_read the plan, not the query._** _A query that looks reasonable can be doing something catastrophic, and the plan is the only place that shows up._

#### The second bug: one page, twenty-one queries

The feed shows each brew with its author’s name and avatar. Our database library made that lovely to write — fetch the brews, then for each brew, fetch its author.

That’s one query for the list, plus one per row. Twenty brews, twenty-one queries.

Here is why this specific bug reaches production so reliably: **it is fast on your laptop for a reason that does not exist in production.** Locally, the database is on the same machine and answers in a fraction of a millisecond, so twenty-one round trips cost you four milliseconds and you never notice. In production the database is across a network. Every round trip costs twelve milliseconds whether it does any work or not, and the same page now spends a quarter of a second doing nothing but waiting.

The fix is one instruction to fetch the authors alongside the brews rather than after them — twenty-one queries become two.

The fix isn’t the valuable part, though. The detection is. We added a counter that reports how many queries each request made, and a check that fails our build if any page’s query count grows with the number of rows it returns. **If the number of queries is a function of the size of the result, you have this bug.** That rule catches it forever.

#### The third bug: pagination got slower the deeper you scrolled

Infinite scroll. The first page came back in 40 milliseconds. The fiftieth took nearly two seconds.

The standard way to paginate is to tell the database to skip the first N rows and return the next twenty. The problem is that “skip” is not cheap. To skip a thousand rows, the database reads a thousand rows and throws them away. To skip a hundred thousand, it reads a hundred thousand. The cost of page N grows linearly with N — so your most engaged readers, the ones who scroll deepest, get the worst experience you offer.

The alternative is to stop thinking in page numbers. Instead of “give me page 50,” the client says “give me what comes after the last item I saw.” Because the list is ordered and indexed, the database jumps straight to that position and reads twenty rows. It costs the same at any depth.

You give up the ability to jump to page 47, which nobody was doing, in exchange for pagination that never degrades.

#### And the quiet one

A background job was opening a database transaction, updating a record, calling an external service that took the better part of a second, and only then committing.

A transaction is a held claim. For as long as it’s open it locks the rows it touched and prevents the database from cleaning up old versions of data. Wrapping someone else’s network call inside one means your database’s housekeeping is now hostage to a third party’s response time.

At a thousand users that’s a curiosity. At thirty thousand it’s a table growing faster than the database can tidy it. The rule: do the slow external thing first, then open the transaction, and keep transactions to the work that genuinely has to happen together.

**Week 7’s scorecard: the feed went from 2,400 milliseconds to 90. We added no new infrastructure at all.** Four bugs and one configuration number.

### Month 4 | 12,000 Users — We add a cache and make things worse

The trending page — top brews of the week — is an expensive calculation. It takes 180 milliseconds and it runs on every homepage load. An obvious candidate for caching: compute it once, keep the answer in memory for five minutes, serve everyone from that.

We shipped it. Latency dropped. Everybody was pleased.

Then the database’s processor graph started doing something strange: flat at eight percent, flat, flat, then a spike to ninety-four — and then flat again. Every five minutes. On the dot.

The cause, once you see it, is almost funny. When the cached answer expires, it doesn’t expire for one visitor. It expires for everyone at the same instant. Every request in flight at that moment finds nothing in the cache, and every one of them independently decides to recompute it. Around ninety copies of the same expensive calculation, launched simultaneously, at a database that was previously doing nothing.

This is a **cache stampede**, and it’s worth stating plainly: **adding a cache made our worst case worse than having no cache at all.** Without it, the load was steady and modest. With it, the load was a hammer blow every three hundred seconds.

Two fixes, both small:

1.  **Stagger the expiry.** Add a little randomness to every cache lifetime — say plus or minus ten percent. Now your popular entries don’t all expire on the same tick of the clock. It’s the smallest change on this list and it removes an entire class of synchronised failure.
2.  **Let one request do the work.** When the cache misses, the first request through starts rebuilding and every other request for the same thing waits for that result instead of starting its own. One recomputation instead of ninety.

We tested it the way you should: clear the cache, fire a hundred simultaneous requests, count how many reached the database. Before: a hundred. After: one.

We also did something we should have done first — **set a target hit rate (85%) and put it on the dashboard.** A cache you aren’t measuring is a cache you can’t tune, and “we added caching” is not a statement about your system, it’s a statement about your intentions.

#### The read replica bug that generated support tickets

Reads were still the overwhelming majority of our traffic, so we added a read-only copy of the database and sent all read requests to it. A cheap, standard win.

Within a day:

> posted my Ethiopian pourover, page reloaded, it’s gone. posted it again. now there’s two.

The write went to the main database. The page reload immediately afterwards was a read, so it went to the copy — which was a couple of hundred milliseconds behind and didn’t have the new brew yet. The user saw an empty result, concluded it had failed, and posted again.

Replication lag is not a defect. It is precisely what you are buying: **read capacity is paid for in staleness.** Which means “can a user see their own writes immediately” becomes a decision you make deliberately, per page, rather than something that quietly changes underneath you when someone reroutes traffic.

Our fix: for a few seconds after somebody writes something, that person’s reads go to the main database. Everyone else keeps using the copy. The lag stops being visible to the one person guaranteed to notice it, and the replica still absorbs the other ninety-nine percent of reads.

**Also this month, almost free:** photos moved behind a content delivery network, which cut the traffic reaching our own servers by seventy percent. And we taught the feed to answer “nothing has changed since you last asked” with an empty response instead of resending the same data. Bandwidth we simply stopped paying for.

### Month 5 | 18,000 Users — An email provider took us down

Comment notifications had been sent inside the request handler since week zero. You post a comment, the app calls our email provider, waits for it to finish, and only then tells you it worked.

Our email provider had a bad afternoon. Their response time went from a tenth of a second to thirty seconds.

So did ours. Every comment request sat there holding a worker and a database connection, waiting on somebody else’s outage. Those resources are finite. They ran out. **The entire site went down because a third party was slow at sending email.**

The lesson generalises past email: **your slowest response time is the sum of everything on the request path, including the parts you don’t operate.** Every synchronous call to an outside service is a piece of your reliability that you have quietly subcontracted.

**The fix is to get the work off the path.** Anything that takes longer than a couple of hundred milliseconds and isn’t needed to answer the user doesn’t belong in the request. Save the comment, write down that an email needs sending, respond immediately. A separate worker process picks the job up and sends it. Comment posting went back to eighteen milliseconds, and stayed there the next time our provider had a wobble.

You do not need elaborate infrastructure for this at eighteen thousand users. The database you already have can hold the list of pending jobs perfectly well.

#### And then our fix caused a bigger incident

Three weeks later, a worker restarted in the middle of a batch. Jobs that had been picked up but not yet confirmed as finished went back into the queue and ran a second time.

**We sent about four thousand duplicate emails in ten minutes.** It remains our worst day for unsubscribes by a distance.

Here’s the thing nobody tells you before your first queue: **every queue worth using delivers at least once, not exactly once.** Duplicates are not an edge case or a bug in your queue — they are the contract. A job can always run twice, because the alternative is a job that sometimes never runs at all, and that’s worse.

Which means safety has to live in the work itself. Before doing anything with a side effect, the worker checks whether that exact job has already been done, and if so, quietly stops. Do it twice, get the same result as doing it once.

Three more things went in at the same time, each one earned:

-   **Writing the record and queueing the job became a single atomic step.** We’d had comments saved with no email ever sent, and emails sent for comments that were never saved, because those were two separate operations and either could fail alone.
-   **Retries got backoff and randomness.** When the provider recovered, every failed job retried at the same moment and knocked them straight back over. We had accidentally attacked our own supplier’s recovery. Wait progressively longer between attempts, and stagger those waits so everyone doesn’t retry in unison.
-   **Failed jobs got somewhere to go.** One malformed job — a comment on a brew that had since been deleted — crashed the worker. The worker restarted, picked up the same job, and crashed again. A single bad message had stopped the entire queue. Now, after a handful of failures, a job is set aside for a human to look at and the line keeps moving.

### Month 7 | 30,000 Users — We add a second server and everything breaks

One machine is now both a single point of failure and a twenty-second outage every time we deploy. So: two machines, with a load balancer in front. Routine.

Within ten minutes, four things broke at once — and all four are the week-zero decisions coming due.

1.  **People were getting logged out at random.** Sessions lived in the app’s memory. Each server had its own. Requests bouncing between them meant you were logged in about half the time.
2.  **Half of all photos failed to load.** Uploads were written to local disk. The upload landed on server A; the browser then asked server B for the image, and server B had never heard of it.
3.  **Duplicate brews appeared** — this time caused by us. We’d added a guard to stop double-submissions, and it worked by remembering in memory which users were mid-post. Two servers, two separate memories, no mutual exclusion at all.
4.  **Live comment updates stopped working for most people.** A long-lived connection belongs to whichever server accepted it. A comment arriving at the other one had no way to reach those users.

Four different symptoms, one bug: **any state that lives inside a process becomes a bug the moment there is more than one process.**

The audit takes an hour and it’s one question, asked about every piece of information that survives longer than a single request: _would this break if the next request went to a different machine?_

Everything that answers yes has to move somewhere shared. Sessions to a shared store. Uploads to object storage with a delivery network in front. Locks to the shared store as well. Broadcasts to a publish-subscribe channel every server subscribes to.

And the readiness endpoint we wrote in week one, and hadn’t used in seven months, finally earned its place. The load balancer checks it constantly. When we want to shut a server down, we make it report “not ready” first, wait for the load balancer to notice and stop sending it traffic, let the requests already in flight finish, and only then stop the process. That’s the entire difference between a deploy that drops requests and one nobody notices.

Deploys became: take one machine out, update it, put it back, repeat. Zero user-visible errors.

### Month 11 | 100,000 Users — The twenty-two minute outage

The one that actually hurt.

An ordinary Tuesday deploy, carrying an ordinary database change: add an index to speed up a slow page. The instruction was written the straightforward way, which was the wrong way, and it ran at twenty to ten in the morning — our busiest hour.

For twenty-two minutes:

-   **Reads worked perfectly.** The feed loaded. Photos loaded. **The site looked completely fine.**
-   **Nobody could post a brew, leave a comment, or follow anyone.**
-   **All three of our alerts stayed silent.**

Building an index the default way takes a lock that permits reading and blocks writing. On a table with forty million rows, that took twenty-two minutes, and every single write queued up behind it.

Most databases offer a slower, gentler version of the same operation that doesn’t block writes (e.g., CONCURRENTLY in Postgres). It exists precisely for this. We hadn't used it, because the fast-looking option is the one you reach for when you've only ever run it against a development database with nine hundred rows in it.

**The alerts are the part worth dwelling on.** Our error rate sat at 0.4 percent — under our one percent threshold — because writes are a small fraction of total requests. Our latency looked normal, because the blocked writes were being _held_, not failed. A total write outage hid comfortably inside metrics that averaged it away.

> **_Averages hide exactly the failures that matter most._** _A number that mixes your cheap, frequent, healthy requests with your rare, critical, broken ones will tell you everything is fine right up until you read about it on social media. We added a fourth alert watching the write path on its own._

### The twenty-two minutes were mostly not technical

Once somebody thought to ask the database what it was currently doing, finding the stuck operation and cancelling it took about eleven seconds.

We spent the other twenty-two minutes on coordination. Three of us on a call, nobody sure who was deciding anything, two people independently running diagnostic queries against an already-struggling database, and a support inbox filling up that nobody was watching because we were all busy being heroes.

So the following week, while calm, we wrote one page:

1.  **Anyone can declare an incident.** Declaring one unnecessarily costs nothing. Not declaring one cost us twenty-two minutes.
2.  **One person is in charge, and they say so out loud.** They do not debug. They decide, they keep the timeline, and they make sure two people aren’t doing the same thing.
3.  **One person owns communication** — status page, support inbox — and that is their entire job for the duration.
4.  **Everybody else investigates and reports to the person in charge**, rather than into a chat channel nobody is reading.

We also added a rule to our build pipeline that rejects the dangerous form of that database change outright. **The knowledge went into the pipeline instead of into somebody’s memory**, which is the only version of “we’ll be more careful next time” that actually works.

#### The write-up

We wrote a post-mortem, and we wrote it blamelessly — which is a practical choice, not a kind one.

It didn’t conclude “be careful with migrations.” That’s not a finding, it’s a wish. It asked why the failure was _possible_: why a routine change could take the write path down, why nothing stopped it, why nothing told us. Each of those had a structural answer and each answer became a change.

The person who wrote the original change also wrote the post-mortem, presented it, and was thanked in it by name. That isn’t softness. If writing one costs you your standing, the next person stays quiet, investigates alone, and the next outage runs twice as long.

#### After the fire: the arithmetic we should have done a year earlier

Once things were stable, we finally measured instead of estimating.

**Where does one machine actually break?** We load-tested a single production-shaped server with a realistic mix of traffic — weighted to the pages people actually use, not a health check in a loop — and pushed it until it fell over. The curve bends in a very particular way:

-   **50 req/sec:** 28 ms _(Slowest 1%)_
-   **100 req/sec:** 41 ms _(Slowest 1%)_
-   **200 req/sec:** 88 ms _(The knee)_
-   **250 req/sec:** 340 ms _(Broken)_

One machine handles about 200 requests per second for our workload. And the thing that gave out first was the processor, spending its time turning data into JSON — which is not what any of us would have guessed.

**Peak versus average.** Our average was 40 requests per second. Our measured peak was 140 — a ratio of three and a half, driven by the European morning. You provision for the peak, not the average, and you can only know the ratio by looking.

**So the fleet size is arithmetic:** 140 at peak, 200 per machine, plus one spare, equals **two machines**.

We were running five. We had been buying reassurance for about $180 a month and had never once checked the price.

**Cost per request.** Total infrastructure divided by total requests came out at roughly **$3.30 per million requests**. That single number changed how we argued. “Should we cache this?” stopped being a matter of taste and became a sum.

**Targets we could defend.** 99.9 percent availability, and the slowest one percent of feed loads under 300 milliseconds. Both derived from what we’d measured, rather than from what sounded impressive in a meeting.

**And the decision we deliberately did not make: we did not split the database.** Splitting your data across multiple databases is the hardest decision to reverse in this entire article, because the rule you choose for _which data goes where_ is extremely difficult to change once real data is spread across it. A bigger single database, plus a small piece of software in front to manage connections efficiently, carried us past a hundred thousand users with room to spare. The correct move was to not make that move yet.

### The Pattern

Read back over the fixes and almost none of them are clever.

A number changed from 100 to 8. A missing word in a database command. One instruction to fetch related records together. A pinch of randomness on a cache lifetime. A check for whether a job had already run.

None of those are hard to write. **What was hard was knowing which thing was broken.**

Every genuine fix in this log came from the same two steps, in the same order:

1.  **Measure the specific thing.** Ask the database what it’s really doing. Count the queries one page makes. Push one machine until it breaks and note where. Clear the cache and watch what happens next.
2.  **Change the specific thing** — then measure again, to check you were right rather than lucky.

Every failure we had was the inverse: something changed on a hunch, or nothing changed because nobody could see.

That’s a skill, and it’s a doing skill. You can read “beware of making one query per row” ten times and still ship it, because the bug is invisible on your own machine by design. You learn it properly once you’ve watched twenty-one queries scroll past where there should have been two.

### The course this came from

I’ve built exactly this timeline into a course on **Capstok**, the learn-by-doing platform I’m working on: [**Scaling to 100k Users: What Breaks Next and What to Fix**](https://www.capstok.com/tracks/engineering/scaling-to-100k-users)

Ten modules following this article’s milestones: Day 0, your first 100 users, your first 1,000, 10,000, moving slow work off the request path, running more than one machine, the database at scale, capacity and cost and on-call, deploys that don’t drop requests, and your first real incident.

Around a hundred tasks. Each one is a single concrete move with a runnable demo — Go, Python, Node and Rust where code matters — three levels of AI prompt to push further on anything that interests you, and a project at the end of every module. The capstones are the real artifacts: a 100k-user capacity plan with the arithmetic behind it, an on-call runbook pack, and a measured five-times latency improvement with the evidence attached.

It’s the half of this article I can’t write for you — the load test you run yourself, the stampede you cause on purpose, the knee you find on your own machine.

**It’s free to start right now. No card, nothing to cancel.** We’re early and looking for product-market fit, which means I want your opinion considerably more than your money: what landed, what was too shallow, what you’d have written instead.

👉 [**Start the course — free**](https://www.capstok.com/tracks/engineering/scaling-to-100k-users)

_And a real question for the comments, because I’m collecting them:_ **_what broke first for you?_** _Mine was a connection pool setting I copied from a blog post. I doubt I’m alone._
