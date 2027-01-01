// Biology organism registry.
//
// Organism data files live next to this file: data/human.js, data/vertebrates/*.js, data/life/*.js.
// Their paths are listed in data/manifest.js, which is GENERATED. After adding/removing data files run:
//
//     node src/screens/biology/engine/build-manifest.mjs
//
// (idempotent; safe to run any time). Helper modules are skipped: `lib/` folders and `_*.js` files.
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

let cache = null;

/**
 * Loads, validates and returns all organisms. Cached after the first call.
 * -> { organisms: [...normalized], warnings: [], errors: [], files: [] }
 */
export async function loadOrganisms() {
  if (cache) return cache;
  const files = manifest;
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
