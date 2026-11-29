// Physics engineering lab: 2D optics workbench with circuit boards.
// Entry for route physics/lab. The circuits module is loaded lazily so the lab
// still works (optics only) if it is missing or fails to load.
import { createBench } from './bench/bench.js';

let bench = null;

export default {
  id: 'lab',
  mount(root, ctx, params = {}) {
    const circuitsPromise = import('./circuits/index.js');
    circuitsPromise.catch(() => {}); // handled inside the bench
    bench = createBench(root, ctx, { circuitsPromise, params });
  },
  unmount() {
    try { bench && bench.destroy(); } finally { bench = null; }
  },
};
