// The site's copy of the page: the same app, but a small index.html with the heavy parts in files beside it. The preview bots of chat apps give up on a page of 12 MB.
// node tools/split-page.mjs [index.html] [folder]   the one-file app goes along as b6ze-teardown.html, to download
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
const [file = 'index.html', dir = 'site'] = process.argv.slice(2), whole = fs.readFileSync(file, 'utf8'); let n = 0; fs.mkdirSync(dir, { recursive: true });
// the stamp keeps a visitor from getting an old part with a new page
const put = (name, text) => { fs.writeFileSync(path.join(dir, name), text); n++; return `${name}?v=${crypto.createHash('sha1').update(text).digest('hex').slice(0, 8)}`; };
let html = whole.replace(/<style>([\s\S]*?)<\/style>/, (_, css) => `<link rel="stylesheet" href="${put('style.css', css)}">`)
  .replace(/<script type="application\/octet-stream" data-pack="([^"]+)">([^<]*)<\/script>/g, (_, name, data) => `<script src="${put(name.replace(':', '-') + '.js', `B6D(${JSON.stringify(name)},"${data}")`)}"></script>`);
let k = 0; html = html.replace(/<script>([\s\S]*?)<\/script>/g, (all, js) => js.length < 5000 ? all : `<script src="${put(['still.js', 'app.js'][k++], js)}"></script>`);
// puts a part where the one-file page has it from the start
html = html.replace('<script>function B6P(', () => `<script>function B6D(n, t) { var s = document.createElement('script'); s.type = 'application/octet-stream'; s.dataset.pack = n; s.textContent = t; document.body.append(s); }</script>\n<script>function B6P(`);
if (k !== 2 || !html.includes('function B6D(') || html.length > 1e5) throw new Error(`the page did not come apart as expected: ${k} scripts, ${html.length} characters left`);
fs.writeFileSync(path.join(dir, 'index.html'), html); fs.copyFileSync(file, path.join(dir, 'b6ze-teardown.html')); console.log(`${dir}/index.html ${(html.length / 1e3).toFixed(0)} kB, ${n} files beside it`);
