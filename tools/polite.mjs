// Keeps the PC usable while checks run: this process and everything it starts get low priority,
// and only so many browsers run at once over all scripts (they share the graphics chip). B6_FULL=1 lifts all of it.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const full = !!process.env.B6_FULL, dir = path.join(os.tmpdir(), 'b6-slots'); let done = false, held = null;
export function polite() { if (full || done) return; done = true; try { os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { } }
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
export async function browserSlot(max = +process.env.B6_BROWSERS || 2) { if (full || held) return; fs.mkdirSync(dir, { recursive: true });
  for (let t = Date.now(), said = false; ; ) { for (let i = 0; i < max; i++) { const f = path.join(dir, String(i)); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); held = f; } catch { let pid = 0; try { pid = +fs.readFileSync(f, 'utf8'); } catch { } if (pid && !alive(pid)) try { fs.unlinkSync(f); } catch { } } if (held) break; }
    if (held) { process.once('exit', freeSlot); return; } if (!said) { said = true; console.error('waiting for a free browser slot'); } if (Date.now() - t > 6e5) throw new Error('no free browser slot in 10 minutes'); await new Promise(r => setTimeout(r, 500 + Math.random() * 700)); } }
export function freeSlot() { if (held) { try { if (+fs.readFileSync(held, 'utf8') === process.pid) fs.unlinkSync(held); } catch { } held = null; } }
