// The licences of what is inside the finished page: our own, and those of the libraries and fonts packed into it. Their terms ask that the notice travels with every copy.
// build-page.mjs puts the text into the page (About, Licences) and into THIRD_PARTY_NOTICES.md.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const INSIDE = [['three', 'three.js, draws the picture'], ['three-mesh-bvh', 'finds the part under the pointer'], ['meshoptimizer', 'unpacks the shapes'], ['@fontsource-variable/archivo', 'Archivo, the typeface'], ['@fontsource/michroma', 'Michroma, lettering on the engine']];
export const own = () => fs.readFileSync(path.join(root, 'LICENSE'), 'utf8').replace(/\r\n/g, '\n').trim();
export const others = () => INSIDE.map(([id, what]) => { const dir = path.join(root, 'node_modules', id), file = fs.readdirSync(dir).find(f => /^licen[sc]e/i.test(f)); return { id, what, licence: JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).license, text: fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n').trim() }; });
export const markdown = () => `# What is inside the page and belongs to others\n\nWritten by \`npm run page\`. Used for building only, and not in the page: esbuild (MIT), manifold-3d (Apache-2.0), opentype.js (MIT).\n\n${others().map(o => `## ${o.id}\n\n${o.what[0].toUpperCase() + o.what.slice(1)}. ${o.licence}.\n\n\`\`\`text\n${o.text}\n\`\`\`\n`).join('\n')}`;
