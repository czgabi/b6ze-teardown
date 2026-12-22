// Builds the exhibit into one self-contained index.html (works from file://, no network). Usage: npm run page
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild'; import { encode } from '../src/app/pack.mjs'; import { lods } from './lod.mjs';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), at = (...p) => path.join(root, ...p), t0 = Date.now();
const common = { bundle: true, minify: !process.argv.includes('--debug'), write: false, legalComments: 'none', absWorkingDir: root, logLevel: 'warning' };
// pages beside the engine: every src/app/views/<id>.js that builds on its own goes in, the rest is left out with a warning
const vi = process.argv.indexOf('--views'), vdir = vi > 0 ? path.resolve(process.argv[vi + 1]) : at('src/app/views'), views = [], vcss = [];
for (const f of fs.existsSync(vdir) ? fs.readdirSync(vdir).filter(f => f.endsWith('.js') && f !== 'index.js').sort() : []) { const id = f.slice(0, -3); try { await esbuild.build({ ...common, logLevel: 'silent', entryPoints: [path.join(vdir, f)], format: 'esm' }); if (!/export\s+(const|let|var)\s+view\b|export\s*\{[^}]*\bview\b/.test(fs.readFileSync(path.join(vdir, f), 'utf8'))) continue; views.push(id); } catch (e) { console.warn(`left out page ${id}: ${e.errors?.[0]?.text || e.message}`); continue; }
  const c = path.join(vdir, id + '.css'); if (fs.existsSync(c)) try { vcss.push((await esbuild.build({ ...common, logLevel: 'silent', entryPoints: [c] })).outputFiles[0].text); } catch (e) { console.warn(`left out ${id}.css: ${e.errors?.[0]?.text || e.message}`); } }
common.plugins = [{ name: 'found-views', setup(b) { b.onResolve({ filter: /^found-views$/ }, () => ({ path: 'found-views', namespace: 'found' })); b.onLoad({ filter: /.*/, namespace: 'found' }, () => ({ contents: `export default { ${views.map(v => `${v}: () => import('./${v}.js')`).join(', ')} };`, resolveDir: vdir })); } }];
const js = (await esbuild.build({ ...common, entryPoints: ['src/app/main.js'], format: 'iife', target: 'es2022' })).outputFiles[0].text;
const css = (await esbuild.build({ ...common, entryPoints: ['src/app/style.css'], loader: { '.woff2': 'dataurl' } })).outputFiles[0].text;
const block = (name, bytes) => `<script type="application/octet-stream" data-pack="${name}">${zlib.gzipSync(bytes, { level: 9 }).toString('base64')}</script>`;
const blocks = [block('parts', Buffer.from(JSON.stringify(JSON.parse(fs.readFileSync(at('parts.json'), 'utf8'))))), ...(fs.existsSync(at('more.json')) ? [block('more', fs.readFileSync(at('more.json')))] : [])];
const dir = at('build/geo'), names = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)) : [], sizes = [];
const { readDims } = await import('../src/dims.mjs'), { makeKin, timingDrive } = await import('../src/kin.mjs'), { makePose } = await import('../src/pose.mjs'), P = JSON.parse(fs.readFileSync(at('parts.json'), 'utf8')), D = readDims(P), K = makeKin(D), pose = makePose(D, K, timingDrive(D)), have = new Set();
for (const n of names) {
  try { // a module may be half written by a running build: leave it out rather than fail
    const man = JSON.parse(fs.readFileSync(path.join(dir, n + '.json'), 'utf8')), bin = fs.readFileSync(path.join(dir, n + '.bin'));
    for (const [id, rows] of Object.entries(man.parts)) { have.add(id); for (const r of rows) try { pose(r, 0); } catch (e) { console.warn(`WARNING ${n}, ${id}: ${e.message} is unknown to src/pose.mjs; the page will show that piece standing still`); } }
    const ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length), b = block('geo:' + n, encode(man, ab, process.argv.includes('--full') ? {} : await lods(man, ab))); blocks.push(b); sizes.push(`${n} ${(b.length / 1e6).toFixed(1)}`);
  } catch (e) { console.warn(`left out ${n}: ${e.message}`); }
}
const lost = P.parts.filter(p => !have.has(p.id)).map(p => p.id); if (lost.length) console.warn(`WARNING ${lost.length} parts have no shape in this build: ${lost.join(' ')}`);
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = fs.readFileSync(at('src/app/page.html'), 'utf8').replace('/*CSS*/', () => [css, ...vcss].join('\n').replace(/<\/style/gi, '<\\/style')).replace('<!--DATA-->', () => blocks.join('\n')).replace('/*JS*/', () => safe(js));
const oi = process.argv.indexOf('--out'), out = oi > 0 ? process.argv[oi + 1] : 'index.html'; fs.writeFileSync(at(out), html);
if (lost.length && process.argv.includes('--strict')) process.exitCode = 3;
console.log(`${out} ${(html.length / 1e6).toFixed(1)} MB (script ${(js.length / 1e3).toFixed(0)} kB; geometry MB: ${sizes.join(', ') || 'none'}) in ${Date.now() - t0} ms`);
