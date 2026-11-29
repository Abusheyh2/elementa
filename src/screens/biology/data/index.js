// Biology organism registry.
//
// Organism data files live next to this file: data/human.js, data/vertebrates/*.js, data/life/*.js.
// Their paths are listed in data/manifest.js, which is GENERATED. After adding/removing data files run:
//
//     node src/screens/biology/engine/build-manifest.mjs
//
// (idempotent; safe to run any time). Helper modules are skipped: `lib/` folders and `_*.js` files.
// As a safety net, when the dev server serves directory listings
// (python http.server does), loadOrganisms() also scans those folders at runtime and picks up files
// that are missing from a stale manifest.
//
// Every file default-exports one organism or an array of organisms (see CONTRACT.md "Biology organism
// spec"). Files that fail to import are skipped with a console warning; organisms are validated and
// normalized by engine/spec.js (bad parts are dropped, bad topic links pruned).
import manifest, * as manifestMod from './manifest.js';

// Only offer "Look closer" for microscope scenes that exist, so the demo never hits a dead end.
const MICRO_AVAILABLE = Array.isArray(manifestMod.MICRO) ? new Set(manifestMod.MICRO) : null;
function hideMissingMicro(org) {
  if (!MICRO_AVAILABLE) return;
  for (const t of Object.values(org.topics || {})) if (t && t.micro && !MICRO_AVAILABLE.has(t.micro)) t.micro = null;
}
import { validateOrganism } from '../engine/spec.js';

const FOLDERS = ['', 'vertebrates/', 'life/'];
let cache = null;

async function listFolder(folder) {
  try {
    const res = await fetch(new URL(`./${folder}`, import.meta.url), { cache: 'no-store' });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('html')) return [];
    const html = await res.text();
    const out = [];
    for (const m of html.matchAll(/href="([^"?#/]+\.js)"/g)) {
      const name = decodeURIComponent(m[1]);
      if (name.startsWith('_') || /\.test\./.test(name)) continue;
      if (!folder && (name === 'index.js' || name === 'manifest.js')) continue;
      out.push(folder + name);
    }
    return out;
  } catch (_) {
    return [];
  }
}

/**
 * Loads, validates and returns all organisms. Cached after the first call (pass { reload:true } to refresh).
 * -> { organisms: [...normalized], warnings: [], errors: [], files: [] }
 */
export async function loadOrganisms({ reload = false } = {}) {
  if (cache && !reload) return cache;
  const listed = Array.isArray(manifest) ? manifest.filter((f) => typeof f === 'string') : [];
  let extra = [];
  if (typeof fetch === 'function' && typeof location !== 'undefined') {
    const found = (await Promise.all(FOLDERS.map(listFolder))).flat();
    extra = found.filter((f) => !listed.includes(f));
    if (extra.length) console.info(`[bio] files not in manifest (rerun build-manifest.mjs): ${extra.join(', ')}`);
  }
  const files = [...listed, ...extra];
  const results = await Promise.allSettled(files.map((f) => import(`./${f}`)));
  const organisms = []; const warnings = []; const errors = [];
  const ids = new Set();
  results.forEach((r, i) => {
    const file = files[i];
    if (r.status === 'rejected') {
      errors.push(`${file}: failed to load (${r.reason?.message || r.reason})`);
      console.warn(`[bio] skipped ${file}:`, r.reason);
      return;
    }
    const exp = r.value?.default;
    if (exp == null) { console.info(`[bio] ${file} has no default export, skipped`); return; }
    const list = Array.isArray(exp) ? exp : [exp];
    list.forEach((raw, j) => {
      const v = validateOrganism(raw, list.length > 1 ? `${file}[${j}]` : file);
      warnings.push(...v.warnings);
      if (!v.ok) { errors.push(...v.errors); return; }
      if (ids.has(v.organism.id)) { errors.push(`${file}: duplicate organism id "${v.organism.id}" skipped`); return; }
      ids.add(v.organism.id);
      hideMissingMicro(v.organism);
      organisms.push(v.organism);
    });
  });
  if (warnings.length) console.warn(`[bio] ${warnings.length} data warnings:\n` + warnings.join('\n'));
  if (errors.length) console.warn(`[bio] ${errors.length} data errors:\n` + errors.join('\n'));
  cache = { organisms, warnings, errors, files };
  return cache;
}

export default loadOrganisms;
