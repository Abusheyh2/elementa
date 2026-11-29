// Biology "Life explorer" screen entry. Route: bio/explorer.
// params: { organism, topic } preselect, e.g. ctx.go('bio/explorer', { organism: 'human', topic: 'villi' }).
// Engine lives in ./engine/, organism data in ./data/ (see data/index.js), micro scenes in ./micro/.
import { createExplorer } from './engine/explorer.js';

let inst = null;

export default {
  id: 'explorer',
  mount(root, ctx, params = {}) {
    if (inst) { inst.destroy(); inst = null; }
    inst = createExplorer(root, ctx, params || {});
  },
  unmount() {
    if (inst) { inst.destroy(); inst = null; }
  },
};
