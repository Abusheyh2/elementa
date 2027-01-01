// Player-facing texts for the Structure lab.
// Style: plain short sentences, second person, American spelling.

export const MATERIAL_INFO = {
  wood: 'Pine wood is light, cheap and easy to cut. It is strong along the grain (about 24 MPa) but weak across it, and it can rot, burn and vary from piece to piece.',
  steel: 'Steel is very stiff (210 GPa) and strong (250 MPa), so it works well in both pulling and pushing. It is heavy at 7850 kg/m³, so long steel bars add a lot of load to the structure itself.',
  aluminium: 'Aluminium is light at 2700 kg/m³, about a third of the weight of steel, and it resists rust. It is also only about a third as stiff as steel (69 GPa), so long aluminium bars bend and buckle more easily.',
  concrete: 'Concrete is very strong when squeezed, about 30 MPa, but only about 3 MPa when pulled apart. Use it for parts that are pushed, and use steel or cable where they are pulled.',
  cable: 'A cable only pulls. It is light and good for holding a mast or a bridge up, but it goes slack as soon as you push on it.',
  panel: 'A panel is a light wall or roof sheet, 3 m deep. It catches wind and snow, so it adds load to the frame that holds it.',
  deck: 'The deck is the road the truck drives on. It is heavy, and it breaks if it has to span more than about 5 m without help.',
};

export const TEST_INFO = {
  gravity: {
    title: 'Gravity',
    text: 'Gravity pulls down on the weight of every bar and on the deck. Watch for sagging, and for bars that change color as they get close to their limit.',
    equation: 'W = m·g',
  },
  truck: {
    title: 'Truck',
    text: 'A truck drives slowly across the deck. Watch what happens as it passes the middle, because a load there bends a beam more than the same load near the ends.',
    equation: 'M = F·L / 4',
  },
  wind: {
    title: 'Wind',
    text: 'Wind pushes on walls and panels, and the force grows quickly with speed. Watch for frames that lean or fold, because doubling the wind speed makes the force four times as large.',
    equation: 'F = ½·ρ·v²·C·A',
  },
  snow: {
    title: 'Snow',
    text: 'Snow lies on the roof and presses down on it. Watch the sloping bars and the walls, because a heavy roof pushes outward on the walls.',
    equation: 'F = p·A',
  },
  quake: {
    title: 'Earthquake',
    text: 'The ground shakes from side to side, and the force on each part is its mass times its acceleration. Watch how far the top sways, because a tower is in most danger when the shaking matches its natural sway.',
    equation: 'F = m·a',
  },
};

export const FAILURE_INFO = {
  tension: {
    title: 'Pulled apart (tension)',
    text: 'A bar fails in tension when the pull on it is greater than its strength. In this lab a bar snaps at its limit. Real steel would stretch first.',
    fix: 'Add a cable or a bar that carries the pull, or use a thicker or stronger bar in that place.',
  },
  compression: {
    title: 'Crushed (compression)',
    text: 'A bar fails in compression when the push on it is greater than its strength, and it is crushed. Wood and concrete handle pushing well, but concrete is weak when pulled.',
    fix: 'Use a thicker or stronger bar, or add a triangle that shares the push across more bars.',
  },
  bending: {
    title: 'Bent (bending)',
    text: 'A bar bends when a load presses on it between its ends, and the stress is highest at the middle. In this lab welded joints pass bending from one bar to the next, so a frame can fail by bending even when no bar is pulled or pushed too hard.',
    fix: 'Shorten the span with an extra joint or support, or use a deeper or stronger bar.',
  },
  buckling: {
    title: 'Bowed sideways (buckling)',
    text: 'A long, thin bar under compression can bow sideways long before it is crushed. The load at which this happens falls quickly as the bar gets longer and thinner.',
    fix: 'Make the bar shorter, add a brace that cuts its free length, or use a thicker bar.',
  },
};

export const TIPS = [
  'Use triangles. A triangle cannot change shape unless one of its bars changes length, so it stays stiff.',
  'Keep compression bars short. A short bar is much less likely to buckle.',
  'Make the base wide. A wide base makes the frame harder to tip over in the wind.',
  'Use cables for tension. A cable is light and carries pull well, but it must never be pushed.',
  'Keep the top light. Heavy parts high up make the structure sway more in an earthquake.',
  'Put strong bars where the load is. The middle of a bridge needs more strength than its ends.',
  'Watch the colors. A bar that changes color is close to its limit, so strengthen it or move the load away from it.',
  'Test often. Change one thing at a time and test again, so you know which change helped.',
];

export const MISSIONS_TEXT = {
  square: {
    title: 'Stand up in the wind',
    brief: 'Build a square frame with pinned joints that stands in a 25 m/s wind. Pinned joints can turn, so a plain square can lean over.',
    ask: 'A pinned square frame is pushed sideways by the wind. What happens to it?',
    options: [
      { id: 'stands', text: 'It stands' },
      { id: 'folds', text: 'It folds flat' },
      { id: 'slides', text: 'It slides away' },
    ],
    answer: 'folds',
    result: 'A square with pinned corners folds flat into a parallelogram under sideways wind. A diagonal bar makes two triangles, and a triangle cannot change shape unless one of its bars changes length.',
    hint: 'Add a diagonal bar across the square, then test again.',
  },
  bridge: {
    title: 'Cross the gap',
    brief: 'Build a bridge across a 12 m gap. A 10 tonne truck must cross it, and your budget is limited, so use material with care.',
    ask: 'In a simple beam bridge, where is the bending greatest when the truck is in the middle?',
    options: [
      { id: 'ends', text: 'At the ends' },
      { id: 'middle', text: 'In the middle' },
      { id: 'same', text: 'The same everywhere' },
    ],
    answer: 'middle',
    result: 'A load in the middle of a simple beam makes the largest bending moment at mid-span, right under the load. The moment is M = F·L / 4, so the bars there need the most strength.',
    hint: 'Put a joint in the deck every few metres and hold each one up with a row of triangles.',
  },
  tower: {
    title: 'Hold the sign',
    brief: 'Hold a sign panel 10 m up in a 45 m/s storm. The tower must stay standing, and the panel must stay in place.',
    ask: 'The wind speed doubles. What happens to the force on the panel?',
    options: [
      { id: 'double', text: 'It doubles' },
      { id: 'four', text: 'It becomes four times bigger' },
      { id: 'same', text: 'It stays the same' },
    ],
    answer: 'four',
    result: 'Wind force depends on the square of the speed, so F = ½·ρ·v²·C·A. Doubling the speed makes the force four times as large.',
    hint: 'Brace the tower with triangles and cables, and make the base wide.',
  },
  roof: {
    title: 'Hold the snow',
    brief: 'Build a house frame 6 m wide that must hold heavy snow on its roof. The walls must not be pushed apart.',
    ask: 'Under heavy snow, what do the sloping roof bars do to the walls?',
    options: [
      { id: 'outward', text: 'Push them outward' },
      { id: 'inward', text: 'Pull them inward' },
      { id: 'nothing', text: 'Nothing' },
    ],
    answer: 'outward',
    result: 'Sloping roof bars push down and out on the walls, so the walls are pushed apart. A tie bar across the bottom of the roof pulls back on the walls and stops them from moving apart.',
    hint: 'Add a horizontal tie bar across the bottom of the roof, joining the two walls.',
  },
  quake: {
    title: 'Survive the shaking',
    brief: 'Build a 9 m tower with a heavy top that must survive an earthquake. Watch how far the top sways during the test.',
    ask: 'Which shaking is the most dangerous for this tower?',
    options: [
      { id: 'fast', text: 'The fastest shaking' },
      { id: 'slow', text: 'The slowest shaking' },
      { id: 'match', text: 'The shaking that matches its sway' },
    ],
    answer: 'match',
    result: 'When the shaking matches the natural frequency of the tower, each push adds to the last one and the sway builds up. This is resonance, and the sway can grow far larger than the ground movement.',
    hint: 'Make the top lighter, or add bracing to change how fast the tower sways.',
  },
};

export const DISCOVERIES = {
  triangle: {
    id: 'phys-str-triangle',
    title: 'The triangle',
    subtitle: 'The first braced frame',
    text: 'Your frame stood in the wind because it is made of triangles. A triangle cannot change shape unless one of its bars changes length, so it holds its form.',
    equation: '',
    color: '#7fd0ff',
  },
  buckled: {
    id: 'phys-str-buckled',
    title: 'Bowed sideways',
    subtitle: 'A thin bar under push',
    text: 'A long, thin bar under compression bowed sideways before it was crushed. Halving its length raises the load it can carry four times.',
    equation: 'F = π²·E·I / L²',
    color: '#ffb454',
  },
  resonance: {
    id: 'phys-str-resonance',
    title: 'Resonance',
    subtitle: 'Shaking in time',
    text: 'Shaking at a structure’s natural frequency builds up sway, because each push adds to the last. A small shake at the right speed can do more harm than a larger shake at the wrong speed.',
    equation: '',
    color: '#c59bff',
  },
  bridge: {
    id: 'phys-str-bridge',
    title: 'The bridge’s weak point',
    subtitle: 'Bending peaks at mid-span',
    text: 'A load in the middle of a beam bends it more than the same load near the ends. Strong bars belong where the bending is greatest.',
    equation: 'M = F·L / 4',
    color: '#7ee787',
  },
  storm: {
    id: 'phys-str-storm',
    title: 'The storm force',
    subtitle: 'Speed matters most',
    text: 'Wind force grows with the square of its speed. Double the wind speed and the force on a sign or wall is four times as large.',
    equation: 'F = ½·ρ·v²·C·A',
    color: '#ff8fa3',
  },
  first_collapse: {
    id: 'phys-str-first-collapse',
    title: 'The first collapse',
    subtitle: 'Learn from failure',
    text: 'Your first structure broke. Engineers learn from failures like this one, because a collapse shows which bar or joint was the weakest. Look at the bar that failed, then change the design.',
    equation: '',
    color: '#ffd866',
  },
};
