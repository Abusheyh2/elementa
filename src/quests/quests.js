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
  {
    id: 'build-a-world',
    title: 'Build a world',
    blurb: 'Launch a planet, open its first ocean, bring life to an island, and watch that life change. About 15 minutes.',
    steps: [
      {
        title: 'Give it an orbit',
        ask: 'You are about to launch a planet sideways, past a star. If it goes round and round, what keeps it from falling into the star?',
        options: [
          { id: 'falls', text: 'Nothing. It falls all the time, but it keeps missing' },
          { id: 'ends', text: 'The pull of the star does not reach that far' },
          { id: 'push', text: 'Something pushes it outward' },
        ],
        answer: 'falls',
        task: 'Drag to launch a planet into a nearly round orbit, and let it go round once.',
        go: ['space/orbits', { challenge: 'circle' }],
        when: (name, d) => name === 'lab-challenge' && d.lab === 'elementa.orbits.v1' && d.id === 'circle',
        result: 'The star pulled on your planet the whole time, and the planet really fell. But it also moved sideways, so the star was never where it fell to. Stop the sideways motion, and it drops straight in.',
      },
      {
        title: 'Open an ocean',
        ask: 'Your planet has cooled, and there is one big continent. You pull it apart. What fills the gap between the two halves?',
        options: [
          { id: 'rock', text: 'New rock that rises from below' },
          { id: 'water', text: 'Only water, in a very deep hole' },
          { id: 'sand', text: 'Sand and mud from the land' },
        ],
        answer: 'rock',
        task: 'Pull the plates apart until the new sea floor is 400 km wide.',
        go: ['space/plates', { challenge: 'open' }],
        when: (name, d) => name === 'lab-challenge' && d.lab === 'elementa.plates.v1' && d.id === 'open',
        result: 'Hot rock rose at the ridge in the middle and became new sea floor, stripe after stripe. The water only fills the low place on top of it. All the sea floor of Earth was made this way, and none of it is older than about 200 million years.',
      },
      {
        title: 'Bring life',
        ask: 'An island in the new sea is green with grass. You will bring rabbits and foxes. Once they have lived there for years, how many will there be?',
        options: [
          { id: 'rabbits', text: 'Many more rabbits than foxes' },
          { id: 'same', text: 'About the same number of both' },
          { id: 'foxes', text: 'More foxes, because they are stronger' },
        ],
        answer: 'rabbits',
        task: 'Settle the empty island so that both herds live for 4 years. Who should come first?',
        go: ['bio/ecology', { challenge: 'settle' }],
        when: (name, d) => name === 'lab-challenge' && d.lab === 'elementa.ecology.v1' && d.id === 'settle',
        result: 'There were many rabbits for every fox. A fox needs a whole herd to live from, and the herd needs a whole meadow. At every step of a food chain most of the energy is used up for moving and keeping warm, so little is left for the next one.',
      },
      {
        title: 'Let it change',
        ask: 'The climate turns cold, and snow covers the ground. Years later most rabbits are light or white. How did that happen?',
        options: [
          { id: 'select', text: 'The lighter ones were caught less often and had more young' },
          { id: 'turn', text: 'Every rabbit slowly turned whiter' },
          { id: 'need', text: 'They grew white fur because they needed it' },
        ],
        answer: 'select',
        task: 'Get the herd through the long winter, and watch the chart of the fur.',
        go: ['bio/ecology', { challenge: 'white' }],
        when: (name, d) => name === 'lab-challenge' && d.lab === 'elementa.ecology.v1' && d.id === 'white',
        result: 'No rabbit ever changed its color. But the young ones differed a little, and the foxes caught those that stood out. So each generation was a bit lighter than the last. Nobody planned it. Charles Darwin called it natural selection.',
      },
    ],
    ending: 'A falling planet, an ocean of new rock, a meadow with hunters and prey, and a herd that changed its color. It took your world a few minutes. Ours needed 4.5 billion years.',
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
