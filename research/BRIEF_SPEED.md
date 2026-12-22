# Brief for the speed and architecture reviews

The project owner, word for word: "i want them to critique and question EVERYTHIGN! from the structure, parts, animations... maybe html isnt the best way to show it, maybe
there are better tools and things that could be setup in some particular way that the model and everything runs super smooth and fast. maybe techniques from rendering games and
or whatever can be borrowed... we need to make it very smooth yet snappy and usable"

What it is: an interactive 3D teardown of the Mazda MX-5 1.6 engine. 166 parts, ~1000 instances, 45 animated steps both ways, run mode, x-ray, cutaway, ghosting, exploded view,
seven pages. three.js 0.188, solids built in Node with manifold-3d, packed into one index.html of 14.4 MB that must (original spec) open by double-click, offline, with libraries inlined.
Source: src/app (page), src/*.mjs (kinematics, steps), tools/build-page.mjs, tools/lod.mjs, src/app/pack.mjs. Read PROGRESS.md "Phase 3 state" and src/app/{stage,pool,post,material,studio,running,schedule,main}.js first:
levels of detail, one buffer pool, multi-draw, dynamic quality and shadow caching exist already. Do not propose what is there; say if it is badly done.
Coming soon: an engine switch (other engine variants, some with their own shapes), swap and tuning pages, light and dark mode.
Target users: gaming PC, ordinary laptop with integrated graphics, tablet, phone. The test PC has a GTX 1070 Ti and 12 threads.

Rules
- Every claim about speed carries a measurement on this page or a working prototype, or is marked "not measured". Say what you measured with, at which size, and how often. Give the median and the worst.
- Other agents run browsers and builds on this PC at the same time. Take GPU times with timer queries where possible, compare A and B alternately in one run, repeat. Before a timing run create `.shots/speed.lock`
  (wait up to 3 minutes if it exists, take over if it is older than 5 minutes) and delete it afterwards. One browser at a time per agent, always closed. Use tools/browser.mjs and tools/perf.mjs.
- Weak machines can be imitated: Emulation.setCPUThrottlingRate (4x, 6x), swiftshader, bigger canvas or devicePixelRatio 2-3. Say that these are imitations.
- Prototypes go in `.shots/p_<you>/`. Do not edit src, tools, tests or index.html. npm packages may be installed only inside your prototype folder. No system-wide installs, accounts or purchases. No git commands.
- Keep each command to about a minute. Look things up in current documentation instead of trusting memory; cite the page.
- Rank findings by (gain a user would feel) / (work and risk). Say plainly what is already good and should be left alone. "Leave it" is a valid finding.
Each finding: what, evidence, gain, cost, risk, exact place in the code, how to prove it worked.
