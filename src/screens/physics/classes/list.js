// All classes, in the order in which they build on each other.
import { BASICS } from './basics.js';
import { ADVANCED } from './advanced.js';
import { FEYNMAN } from './feynman.js';

export const PARTS = [
  { id: 'basics', name: 'Basics', lead: 'Start here. One picture, one idea.', list: BASICS },
  { id: 'advanced', name: 'Advanced', lead: 'Hard questions that one good idea makes easy.', list: ADVANCED },
  { id: 'feynman', name: 'After Feynman', lead: 'Ideas from Richard Feynman’s famous lectures, in our own words and pictures.', list: FEYNMAN },
];
export const CLASSES = PARTS.flatMap((p) => p.list);
