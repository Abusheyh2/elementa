// Run:  node --test src/screens/biology/engine/spec.test.mjs   (or plain `node <file>`)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateOrganism, normalizePart, checkTopicTree, topicDepths, findTopicPath, findTopicForPart,
  buildBreadcrumb, partsForPath, searchOrganisms, layersPresent, basePartId, mirrorIds,
} from './spec.js';
import sample from './sample-organism.js';

const mini = () => ({
  id: 'human', name: 'Human', latin: 'Homo sapiens', group: 'mammals', icon: '#e0b48a',
  model: { parts: [
    { id: 'skin', layer: 'skin', shape: 'capsule', pos: [0, 1, 0], size: [0.3, 1.2] },
    { id: 'stomach', name: 'Stomach', layer: 'digestive', shape: 'ellipsoid', pos: [0.05, 1.1, 0.05], size: [0.15, 0.12, 0.1], color: '#e17055' },
    { id: 'small-intestine', name: 'Small intestine', layer: 'digestive', shape: 'tube', radius: 0.03,
      points: [[0, 1, 0], [0.1, 0.95, 0], [0, 0.9, 0]], flow: 'food' },
    { id: 'lung', name: 'Lung', layer: 'respiratory', shape: 'ellipsoid', pos: [-0.1, 1.35, 0], size: [0.12, 0.25, 0.12], mirror: true },
    { id: 'heart', layer: 'circulatory', shape: 'sphere', pos: [0, 1.3, 0.04], size: [0.12] },
  ] },
  systems: [{ id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestive' }],
  topics: {
    digestive: { title: 'Digestive system', text: 'x', facts: ['a'], parts: [], children: ['stomach', 'small-intestine'] },
    stomach: { title: 'Stomach', parts: ['stomach'], children: [] },
    'small-intestine': { title: 'Small intestine', parts: ['small-intestine', 'stomach'], children: ['villi'] },
    villi: { title: 'Villi', parts: ['small-intestine'], micro: 'human-villi' },
    breathing: { title: 'Breathing', parts: ['lung-L', 'lung'], children: [] },
  },
  rootTopics: ['digestive', 'breathing'],
});

test('valid organism normalizes', () => {
  const v = validateOrganism(mini(), 'human.js');
  assert.equal(v.ok, true);
  assert.deepEqual(v.errors, []);
  const o = v.organism;
  assert.equal(o.model.parts.length, 5);
  assert.equal(o.model.parts[0].name, 'Skin');            // prettified default
  assert.equal(o.model.parts[4].size.length, 1);
  assert.equal(o.topics.villi.micro, 'human-villi');
  assert.deepEqual(layersPresent(o), ['skin', 'circulatory', 'respiratory', 'digestive']);
});

test('bad parts are skipped with warnings, not fatal', () => {
  const raw = mini();
  raw.model.parts.push(
    { id: 'blob', shape: 'hexagon', pos: [0, 0, 0], size: [1, 1, 1] },
    { id: 'tube1', shape: 'tube', points: [[0, 0, 0]] },
    { shape: 'box', pos: [0, 0, 0], size: [1, 1, 1] },
    { id: 'box2', shape: 'box', pos: [0, 'a', 0], size: [1, 1, 1] },
    { id: 'box3', shape: 'box', layer: 'weird', pos: [0, 0, 0], size: [1, 2] },
    { id: 'box4', shape: 'box', layer: 'weird', pos: [0, 0, 0], size: 0.5, color: 'red' },
  );
  const v = validateOrganism(raw, 'x.js');
  assert.equal(v.ok, true);
  const ids = v.organism.model.parts.map((p) => p.id);
  assert.ok(!ids.includes('blob') && !ids.includes('tube1') && !ids.includes('box2') && !ids.includes('box3'));
  const b4 = v.organism.model.parts.find((p) => p.id === 'box4');
  assert.deepEqual(b4.size, [0.5, 0.5, 0.5]);
  assert.equal(b4.layer, 'other');
  assert.equal(b4.color, '#b0b4c8');
  assert.ok(v.warnings.length >= 6);
});

test('normalizePart shapes', () => {
  assert.ok(normalizePart({ id: 't', shape: 'torus', pos: [0, 0, 0], size: [0.3, 0.05] }).part);
  assert.ok(normalizePart({ id: 'c', shape: 'cone', pos: [0, 0, 0], size: [0.3] }).error);
  assert.equal(normalizePart({ id: 't', shape: 'tube', points: [[0, 0, 0], [1, 1, 1]], flow: 'lava' }).part.flow, null);
  assert.ok(normalizePart(null).error);
});

test('fatal organism errors', () => {
  assert.equal(validateOrganism(null).ok, false);
  assert.equal(validateOrganism([]).ok, false);
  assert.equal(validateOrganism({ name: 'No id' }).ok, false);
  const g = validateOrganism({ id: 'a', group: 'Mammal', model: { parts: [] } });
  assert.equal(g.ok, true);
  assert.equal(g.organism.group, 'mammals');
});

test('missing children and unknown parts are pruned', () => {
  const raw = mini();
  raw.topics.digestive.children.push('liver');
  raw.topics.stomach.parts.push('pancreas');
  raw.rootTopics.push('nope');
  const v = validateOrganism(raw);
  assert.deepEqual(v.organism.topics.digestive.children, ['stomach', 'small-intestine']);
  assert.deepEqual(v.organism.topics.stomach.parts, ['stomach']);
  assert.deepEqual(v.organism.rootTopics, ['digestive', 'breathing']);
  assert.ok(v.warnings.some((w) => w.includes('liver')));
  assert.ok(v.warnings.some((w) => w.includes('pancreas')));
});

test('checkTopicTree detects cycles, missing and unreachable', () => {
  const topics = {
    a: { children: ['b'] }, b: { children: ['c', 'zz'] }, c: { children: ['a'] }, lonely: { children: [] },
  };
  const r = checkTopicTree(topics, ['a']);
  assert.equal(r.cycles.length, 1);
  assert.deepEqual(r.cycles[0], ['a', 'b', 'c', 'a']);
  assert.deepEqual(r.missing, [{ topic: 'b', child: 'zz' }]);
  assert.deepEqual(r.unreachable, ['lonely']);
  const d = topicDepths(topics, ['a']);
  assert.equal(d.get('c'), 2);
});

test('cyclic topics validate and paths terminate', () => {
  const raw = mini();
  raw.topics.villi.children = ['digestive'];
  const v = validateOrganism(raw);
  assert.ok(v.warnings.some((w) => w.includes('cycle')));
  assert.deepEqual(findTopicPath(v.organism, 'villi'), ['digestive', 'small-intestine', 'villi']);
});

test('rootTopics are derived when missing', () => {
  const raw = mini();
  delete raw.rootTopics;
  const v = validateOrganism(raw);
  assert.deepEqual(v.organism.rootTopics.sort(), ['breathing', 'digestive']);
});

test('findTopicPath and breadcrumb', () => {
  const o = validateOrganism(mini()).organism;
  const path = findTopicPath(o, 'villi');
  assert.deepEqual(path, ['digestive', 'small-intestine', 'villi']);
  assert.equal(findTopicPath(o, 'nope'), null);
  const bc = buildBreadcrumb(o, path).map((b) => b.label);
  assert.deepEqual(bc, ['Life', 'Mammals', 'Human', 'Digestive system', 'Small intestine', 'Villi']);
  assert.deepEqual(buildBreadcrumb(null).map((b) => b.label), ['Life']);
});

test('findTopicForPart picks the deepest topic', () => {
  const o = validateOrganism(mini()).organism;
  assert.deepEqual(findTopicForPart(o, 'small-intestine'), ['digestive', 'small-intestine', 'villi']);
  // stomach is listed by 'stomach' (depth 1, 1 part) and 'small-intestine' (depth 1, 2 parts) -> more specific wins
  assert.deepEqual(findTopicForPart(o, 'stomach'), ['digestive', 'stomach']);
  // mirrored mesh ids resolve to the base id
  assert.deepEqual(findTopicForPart(o, 'lung-R'), ['breathing']);
  assert.equal(findTopicForPart(o, 'heart'), null);
  // prefers topics inside the currently open subtree
  assert.deepEqual(findTopicForPart(o, 'stomach', ['digestive', 'small-intestine']), ['digestive', 'small-intestine']);
});

test('partsForPath uses topic parts, then system layers', () => {
  const o = validateOrganism(mini()).organism;
  assert.deepEqual([...partsForPath(o, ['digestive'])].sort(), ['small-intestine', 'stomach']);
  assert.deepEqual([...partsForPath(o, ['digestive', 'stomach'])], ['stomach']);
  assert.deepEqual([...partsForPath(o, ['breathing'])].sort(), ['lung', 'lung-L']);
  assert.equal(partsForPath(o, []), null);
});

test('mirror ids and search', () => {
  assert.equal(basePartId('lung-L'), 'lung');
  assert.equal(basePartId('left-arm'), 'left-arm');
  assert.deepEqual(mirrorIds({ id: 'lung', shape: 'ellipsoid', pos: [-0.1, 0, 0] }), ['lung-L', 'lung-R']);
  const list = [{ name: 'Human', latin: 'Homo sapiens', id: 'human', group: 'mammals' }, { name: 'Oak', latin: 'Quercus', id: 'oak', group: 'plants' }];
  assert.equal(searchOrganisms(list, 'homo').length, 1);
  assert.equal(searchOrganisms(list, 'plants')[0].id, 'oak');
  assert.equal(searchOrganisms(list, '  ').length, 2);
});

test('built-in sample organism is valid', () => {
  const v = validateOrganism(sample, 'sample');
  assert.equal(v.ok, true);
  assert.deepEqual(v.warnings, []);
  assert.equal(v.organism.model.parts.length, sample.model.parts.length);
});
