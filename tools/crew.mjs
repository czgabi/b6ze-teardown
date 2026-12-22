// Shares jobs out over a few processes: each worker takes the next job when it is done, so none waits on a slow neighbour.
// The number of workers follows the processors and the free memory, so the computer stays usable. B6_WORKERS=n sets it by hand.
import { fork } from 'node:child_process'; import os from 'node:os'; import { polite } from './polite.mjs';
export const crewSize = (jobs, gb = 1.3) => Math.max(1, Math.min(jobs, +process.env.B6_WORKERS || Math.min(4, os.cpus().length - 3, Math.floor((os.freemem() / 2 ** 30 - 3) / gb))));
export function crew(file, args, jobs) { polite(); const out = new Array(jobs.length); let next = 0;
  return Promise.all(Array.from({ length: crewSize(jobs.length) }, () => new Promise((ok, no) => { const c = fork(file, ['--worker', '1', ...args]); let at = -1; const give = () => { if (next >= jobs.length) { at = -1; return c.send({ stop: true }); } at = next++; c.send({ job: jobs[at] }); };
    c.on('message', m => { if (m.ready) return give(); out[at] = m.result; give(); }); c.on('exit', (code, sig) => at >= 0 ? no(new Error(`worker failed, code ${code} ${sig || ''}, job ${JSON.stringify(jobs[at])}`)) : ok()); c.on('error', no); }))).then(() => out); }
export function work(run) { process.on('message', async m => { if (m.stop) process.exit(); try { const result = await run(m.job); process.send({ result }); } catch (e) { console.error(e); process.exit(1); } }); process.send({ ready: true }); }
