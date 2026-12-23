// The pages beside the engine. tools/build-page.mjs fills 'found-views' with the files that exist here and build on their own.
import found from 'found-views';
const ORDER = ['bolts', 'measure', 'timing', 'circuits', 'wrong', 'jobs', 'faults', 'compare', 'swaps', 'tuning'];
// loads each page's module by itself, so one that throws while loading only loses its own entry
export async function loadViews() {
  const out = [], bad = [];
  for (const [id, get] of Object.entries(found).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]))) try { const { view } = await get(); if (!view?.make || view.id !== id) throw new Error('needs an exported `view` with this id and make()'); out.push(view); } catch (e) { bad.push(`${id}: ${e.message}`); console.warn(`page ${id} left out: ${e.message}`); }
  return { views: out, bad };
}
