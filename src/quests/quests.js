// Quest content. Each step is predict -> do -> compare:
//   ask + options   a prediction, asked before the player sees what happens (never marked right or wrong up front)
//   task            what to do; `go` opens the right lab, `when(signal, data)` recognises that it was done
//   answer          id of the option that matches what the player will have seen
//   result          what happened and why
// Labs report what the player did with ctx.state.signal(name, data); see CONTRACT.md.
export const QUESTS = [
  {
    id: 'ore-to-rainbow',
    title: 'From ore to rainbow',
    blurb: 'Smelt copper, wire it into a circuit, and turn the light it makes into a rainbow. About 5 minutes.',
    steps: [
      {
        title: 'Smelt the copper',
        ask: 'In the furnace, the waste rock melts into a liquid called slag. When you pour out the molten copper, where will the slag end up?',
        options: [
          { id: 'top', text: 'Floating on top of the copper' },
          { id: 'bottom', text: 'Sinking under the copper' },
          { id: 'mixed', text: 'Mixed all through the copper' },
        ],
        answer: 'top',
        task: 'Press Start and smelt the copper. Watch the slag when you get to the mould.',
        go: ['chem/refinery', { symbol: 'Cu' }],
        when: (name, d) => name === 'refined' && d.symbol === 'Cu',
        result: 'The slag floated. Molten copper is about three times as dense as slag, and the two do not mix, so the slag sits on top and can be skimmed off. Smelters have used this trick for thousands of years.',
      },
      {
        title: 'Wire the circuit',
        ask: 'Your copper is now wire. A bulb is joined to a battery by one wire only. What will the bulb do?',
        options: [
          { id: 'bright', text: 'Light up: one wire is enough to reach it' },
          { id: 'dim', text: 'Glow dimly: it gets half the current' },
          { id: 'off', text: 'Stay dark' },
        ],
        answer: 'off',
        task: 'See what the bulb does, then light it: drag from the free end of the bulb to the free end of the battery.',
        go: ['physics/lab', { experiment: 'quest-circuit' }],
        when: (name, d) => name === 'bulb-lit' && d.circuit === 'Copper circuit',
        result: 'With one wire the bulb stayed dark. Current needs a complete loop, out of the battery and back again. Your second wire closed the loop, and the bulb lit at once. Copper is used for wire because its outer electrons move so easily.',
      },
      {
        title: 'Split the light',
        ask: 'Now your bulb shines a beam of white light across the bench. If the beam goes through a glass prism, which color will bend the most?',
        options: [
          { id: 'red', text: 'Red' },
          { id: 'violet', text: 'Violet' },
          { id: 'same', text: 'They all bend the same' },
        ],
        answer: 'violet',
        task: 'Drag the prism into the beam and look at the order of the colors on the screen.',
        go: ['physics/lab', { experiment: 'quest-prism' }],
        when: (name, d) => name === 'rainbow' && d.bench === 'quest-prism',
        result: 'Violet bent the most and red the least. Glass slows violet light slightly more than red, so each color leaves the prism at its own angle. White light was a mixture all along, and the prism just sorted it.',
      },
    ],
    ending: 'Rock became metal, metal became a circuit, and the circuit made light that you took apart. That is chemistry and physics in one chain.',
  },
];

export const questById = (id) => QUESTS.find((q) => q.id === id) || null;

// ---------------------------------------------------------------- progress (pure, node-tested)
// progress = { id, step, phase: 'predict' | 'do' | 'review', answers: [optionId], paused }
export const begin = (id) => ({ id, step: 0, phase: 'predict', answers: [], paused: false });

export function predict(p, optionId) {
  const step = questById(p.id).steps[p.step];
  if (p.phase !== 'predict' || !step.options.some((o) => o.id === optionId)) return p;
  return { ...p, phase: 'do', answers: [...p.answers.slice(0, p.step), optionId] };
}

export function observe(p, name, data = {}) {
  if (!p || p.paused || p.phase !== 'do') return p;
  return questById(p.id).steps[p.step].when(name, data) ? { ...p, phase: 'review' } : p;
}

/** After reading the result: the next step, or null when the quest is finished. */
export function advance(p) {
  if (p.phase !== 'review') return p;
  return p.step + 1 < questById(p.id).steps.length ? { ...p, step: p.step + 1, phase: 'predict' } : null;
}

/** Saved progress may be from an older version of a quest; drop it if it no longer fits. */
export function validProgress(p) {
  const q = p && questById(p.id);
  return !!q && Number.isInteger(p.step) && p.step >= 0 && p.step < q.steps.length &&
    ['predict', 'do', 'review'].includes(p.phase) && Array.isArray(p.answers);
}
