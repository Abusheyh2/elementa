// Venus flytrap. Real traps ≈ 2–4 cm; the rosette is shown magnified (~2 units across).
import { ell, sph, cone, tube, T, PI, RX, RY, RZ, mm, mv, euler, add, norm, dirRot, ids } from './_kit.js';

const LOBE = [0.34, 0.025, 0.24];
const parts = [];
const leafIds = []; const lobeIds = []; const toothIds = []; const hairIds = [];
let featured = null;
for (let i = 0; i < 5; i++) {
  const a = PI / 2 + (i / 5) * PI * 2;
  const c = Math.cos(a), s = Math.sin(a);
  const isFeat = i === 0; const closed = i === 2;
  parts.push(ell(`petiole-${i + 1}`, 'Leaf stalk (flat, photosynthetic petiole)', 'organs', [0.25 * c, 0.06, 0.25 * s], [0.45, 0.02, 0.14], '#6db33f', { rot: [0, -a, 0.2] }));
  leafIds.push(`petiole-${i + 1}`);
  const Tc = [0.613 * c, 0.16, 0.613 * s];
  const Rb = mm(RY(-a), RZ(0.3));
  [[1, closed ? -0.12 : -0.95], [-1, closed ? 0.12 : 0.95]].forEach(([side, phi], k) => {
    const R = mm(Rb, RX(phi));
    const W = (v) => add(Tc, mv(R, v));
    const id = `trap-${i + 1}-lobe-${k + 1}`;
    parts.push(ell(id, closed ? 'Closed trap (digesting)' : 'Trap lobe', 'organs', W([0, 0, side * 0.12]), LOBE, '#7fbf3a', { rot: euler(R) }));
    lobeIds.push(id);
    if (isFeat) {
      parts.push(ell(`glands-${k + 1}`, 'Digestive glands (red inner surface)', 'digestive', W([0, 0.008, side * 0.12]), [0.31, 0.014, 0.21], '#c0392b', { rot: euler(R) }));
      for (let j = 0; j < 5; j++) {
        const t = PI * (0.12 + 0.19 * j);
        const nl = norm([Math.cos(t) / 0.17, 0, side * Math.sin(t) / 0.12]);
        const m = [0.17 * Math.cos(t), 0, side * (0.12 + 0.12 * Math.sin(t))];
        const tid = `tooth-${k + 1}-${j + 1}`;
        parts.push(cone(tid, 'Marginal teeth (cilia) — the bars of the cage', 'organs', W(add(m, [nl[0] * 0.045, 0, nl[2] * 0.045])), 0.008, 0.09, '#b5d96a', { rot: dirRot(mv(R, nl)) }));
        toothIds.push(tid);
      }
      [-0.06, 0, 0.06].forEach((x, j) => {
        const hid = `trigger-hair-${k + 1}-${j + 1}`;
        parts.push(cone(hid, 'Trigger hair', 'nervous', W([x, 0.045, side * (0.09 + 0.02 * j)]), 0.006, 0.06, '#f4d35e', { rot: dirRot(mv(R, [0, 1, 0])) }));
        hairIds.push(hid);
      });
    }
  });
  if (isFeat) featured = { Tc, Rb };
}
// prey fly sitting in the featured trap
const flyPos = add(featured.Tc, mv(featured.Rb, [0.02, 0.09, 0]));
parts.push(
  ell('fly', 'Fly (prey)', 'other', flyPos, [0.05, 0.05, 0.1], '#2b2b2b'),
  ell('fly-wing', 'Fly wing', 'other', add(flyPos, [0.04, 0.03, -0.02]), [0.07, 0.008, 0.04], '#dfefff', { mirror: true, opacity: 0.5 }),
  tube('midrib', 'Midrib (hinge of the trap)', 'organs', [add(featured.Tc, mv(featured.Rb, [-0.17, 0, 0])), featured.Tc, add(featured.Tc, mv(featured.Rb, [0.17, 0, 0]))], 0.015, '#5f9e3a'),
  tube('xylem', 'Xylem (water to the trap)', 'circulatory', [[0, -0.3, 0], [0, 0.04, 0.04], [0, 0.08, 0.3], add(featured.Tc, [0, -0.01, -0.05])], 0.008, '#5aa0d8', { flow: 'air' }),
  tube('phloem', 'Phloem (sugars and absorbed nutrients)', 'circulatory', [add(featured.Tc, [0.02, -0.02, -0.05]), [0.02, 0.07, 0.3], [0.02, 0.03, 0.04], [0.02, -0.3, 0]], 0.007, '#e0a030', { flow: 'food' }),
  tube('flower-stalk', 'Flower stalk (keeps pollinators away from traps)', 'organs', [[0, 0.02, 0], [0.03, 0.7, -0.05], [0.0, 1.3, -0.1], [0.02, 1.55, -0.1]], 0.016, '#6db33f'),
  sph('flower-1', 'White flower', 'reproductive', [0.02, 1.6, -0.1], 0.12, '#fbfbf5'),
  sph('flower-1-centre', 'Flower centre (stamens and pistil)', 'reproductive', [0.02, 1.62, -0.04], 0.05, '#d6e86a'),
  sph('flower-2', 'White flower', 'reproductive', [0.12, 1.5, -0.12], 0.1, '#fbfbf5'),
  sph('flower-2-centre', 'Flower centre (stamens and pistil)', 'reproductive', [0.15, 1.52, -0.08], 0.04, '#d6e86a'),
  ell('rhizome', 'Bulb-like rhizome', 'other', [0, 0.0, 0], [0.16, 0.12, 0.16], '#e8d9b0'),
  ...[0.3, 1.9, 3.5, 5.0].map((r, i) => tube(`root-${i + 1}`, 'Root (in nutrient-poor bog soil)', 'other', [[0.03 * Math.cos(r), -0.04, 0.03 * Math.sin(r)], [0.12 * Math.cos(r), -0.18, 0.12 * Math.sin(r)], [0.16 * Math.cos(r), -0.38, 0.16 * Math.sin(r)]], 0.012, '#3a2d20')),
);

export default {
  id: 'venus-flytrap', name: 'Venus flytrap', latin: 'Dionaea muscipula', group: 'plants',
  blurb: 'A carnivorous plant from Carolina bogs whose 2–4 cm leaf traps snap shut on insects in about a tenth of a second.',
  icon: '#7fbf3a',
  model: { parts },
  systems: [
    { id: 'traps', name: 'Traps and leaves', layers: ['organs'], topic: 'trap' },
    { id: 'nervous', name: 'Trigger hairs', layers: ['nervous'], topic: 'trigger-hairs' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive', 'other'], topic: 'digestion' },
    { id: 'transport', name: 'Xylem and phloem', layers: ['circulatory'], topic: 'photosynthesis' },
    { id: 'reproductive', name: 'Flowers', layers: ['reproductive'], topic: 'flowers' },
  ],
  topics: {
    trap: T('A leaf that hunts', 'Each trap is the tip of a leaf, folded into two lobes along a midrib hinge. Stiff teeth on the edges interlock like the bars of a cage when the trap closes, so small insects can escape but worthwhile prey cannot.',
      ['Venus flytraps grow wild only in a small coastal area of North and South Carolina, USA.', 'The flat leaf stalk does most of the photosynthesis.'],
      [...lobeIds, 'midrib', ...leafIds], ['trigger-hairs', 'snap']),
    'trigger-hairs': T('Trigger hairs', 'Three or so sensitive hairs on each lobe act as switches. One touch is not enough: the trap closes only if hairs are touched twice within about 20–30 seconds. This counting avoids wasting energy on raindrops or debris.',
      ['Each touch makes an electrical signal, similar to a nerve impulse, that spreads across the trap.', 'The plant “counts” electrical signals without having any nerves.'],
      hairIds),
    snap: T('The snap', 'When triggered, the lobes flip from bulging outward to curving inward, like a contact lens popping inside-out. This snap-buckling closes the trap in about 0.1 seconds, one of the fastest movements in the plant kingdom.',
      ['Water moving rapidly between cells helps power the shape change.', 'Each trap can only close a limited number of times before it dies.'],
      [...lobeIds, ...toothIds]),
    digestion: T('Digesting prey', 'As the trapped insect struggles it keeps touching the hairs; about five signals seal the trap airtight and switch on digestion. Red glands pour out enzymes that dissolve the soft parts over roughly 5–12 days, then the trap reopens leaving the empty exoskeleton.',
      ['The plant absorbs nitrogen and phosphorus that are scarce in boggy soil.', 'The trap becomes a temporary “stomach”.'],
      ['glands-1', 'glands-2', 'fly', 'fly-wing', 'trap-3-lobe-1', 'trap-3-lobe-2']),
    photosynthesis: T('Still a green plant', 'Despite eating insects, the flytrap makes its sugar by photosynthesis like any plant. Insects provide minerals, not energy. Xylem carries water up from the roots and phloem distributes sugars and the nutrients absorbed from prey.',
      ['Flytraps need bright sun and wet, acidic soil.', 'Fertiliser on the roots can actually harm them.'],
      ['xylem', 'phloem', ...leafIds, 'rhizome', ...ids('root', 4)], [], 'life-chloroplast'),
    flowers: T('Flowers on stilts', 'In spring the plant sends up a tall stalk with white flowers held high above the traps. This separation helps protect pollinating bees and beetles from being eaten by the plant they pollinate.',
      ['The stalk can be about 30 cm tall.', 'Seeds are small and black.'],
      ['flower-stalk', 'flower-1', 'flower-1-centre', 'flower-2', 'flower-2-centre']),
  },
  rootTopics: ['trap', 'digestion', 'photosynthesis', 'flowers'],
};
