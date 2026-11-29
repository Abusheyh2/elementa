// Shared, reusable topic text for vertebrates. Each function returns a topic object;
// organism files pass the part ids to highlight, child topic ids and optional extra facts.
import { T } from './kit.js';

const F = (base, extra) => [...base, ...(extra || [])].slice(0, 4);

// ---------- birds ----------
export const birdFeathers = (parts, children = [], extra) => T('Feathers',
  'Feathers are made of beta-keratin and grow from follicles in the skin, like hair does in mammals. A flight feather has a central shaft with a vane on each side; the vane is built from barbs, and tiny hooked barbules zip neighbouring barbs together into a smooth airfoil. Birds keep this zipper working by preening, and they replace worn feathers by moulting.',
  F(['Only birds (and their dinosaur ancestors) have feathers.', 'A split vane can be re-zipped just by running it through the beak.', 'Down feathers lack hooks, so they stay fluffy and trap warm air.'], extra),
  parts, children, 'vert-feather');

export const birdAirSacs = (parts, children = [], extra) => T('Air sacs and one-way breathing',
  'Birds have small, rigid lungs plus a set of balloon-like air sacs (usually nine) that act as bellows. Fresh air goes first to the rear air sacs, then flows through the lungs in one direction, then into the front sacs and out, so it takes two breaths for one parcel of air to pass through. Because air in the gas-exchange tubes (parabronchi) is always fresh, birds extract oxygen far better than mammals.',
  F(['Bird lungs do not inflate and deflate; only the air sacs change volume.', 'Some air sacs extend into hollow bones such as the humerus.', 'Flow-through breathing lets birds stay active at altitudes where mammals struggle.'], extra),
  parts, children, 'vert-air-sacs');

export const birdHollowBones = (parts, children = [], extra) => T('Hollow (pneumatic) bones',
  'Many bird bones are hollow tubes reinforced inside by thin crossing struts, like the trusses in a bridge. Some are pneumatised: connected to the air sacs and filled with air. This saves weight without losing much strength, and many bones are also fused together to make a rigid flying frame.',
  F(['Bird bones are often denser than mammal bones, so hollow does not mean flimsy.', 'The pygostyle is a fused tail bone that anchors the tail feathers.', 'The wishbone (furcula) is two collarbones fused together; it flexes like a spring in flight.'], extra),
  parts, children, 'vert-hollow-bone');

export const birdKeel = (parts, children = [], extra) => T('Keel and flight muscles',
  'Flying birds have a deep keel on the breastbone that anchors the huge flight muscles. The pectoralis pulls the wing down (the power stroke), while the smaller supracoracoideus lifts it using a tendon that runs over the shoulder like a rope over a pulley. Together these muscles can make up a large share of a flying bird\'s body weight.',
  F(['The upstroke muscle sits below the wing yet raises it, thanks to the pulley-like triosseal canal.', 'Flightless birds such as ostriches have no keel.'], extra),
  parts, children, null);

export const birdHeart = (parts, children = [], extra) => T('Four-chambered heart',
  'Like mammals, birds have a four-chambered heart that keeps oxygen-rich and oxygen-poor blood completely separate. This double circulation supports a high, warm-blooded metabolism. Bird hearts are large for their body size and the main aorta curves to the right, whereas in mammals it curves to the left.',
  F(['Birds and mammals evolved four-chambered hearts independently.', 'Smaller birds generally have faster heartbeats.'], extra),
  parts, children, null);

export const birdCropGizzard = (parts, children = [], extra) => T('Crop, stomach and gizzard',
  'Birds have no teeth. Many store food in a crop, a pouch in the throat, and then pass it to the proventriculus, which adds acid and enzymes. The muscular gizzard then grinds the food, sometimes helped by swallowed grit, before the intestines absorb nutrients.',
  F(['Waste leaves through the cloaca, a single opening shared by the gut, kidneys and reproductive tract.', 'Birds excrete nitrogen mostly as uric acid, the white part of bird droppings, which saves water.'], extra),
  parts, children, null);

export const birdSyrinx = (parts, children = [], extra) => T('Syrinx: the bird voice box',
  'Birds sing with a syrinx, located where the windpipe splits into the two bronchi, rather than with a larynx. Membranes in the syrinx vibrate as air passes, and many songbirds can control each side separately, producing two notes at once.',
  F(['The syrinx is unique to birds.', 'Some songbirds can sing while inhaling and exhaling in rapid mini-breaths.'], extra),
  parts, children, null);

// ---------- fish ----------
export const fishGills = (parts, children = [], extra) => T('Gills',
  'Water flows in through the mouth and out over the gills, where thin gill filaments carry rows of even thinner plates called lamellae. Blood in the lamellae flows opposite to the water (countercurrent exchange), so it always meets water that holds a bit more oxygen than itself. This lets fish extract most of the oxygen dissolved in the water.',
  F(['Water holds about 30 times less oxygen than the same volume of air.', 'Countercurrent gills can remove roughly 80% of the oxygen from water.', 'Gills also excrete ammonia and help balance salt.'], extra),
  parts, children, 'vert-gill-filament');

export const fishHeart = (parts, children = [], extra) => T('Two-chambered heart',
  'A fish heart has one atrium and one ventricle in series, plus a collecting chamber (sinus venosus) and an elastic outflow chamber. It pumps oxygen-poor blood forward to the gills; from there oxygen-rich blood flows on to the body without returning to the heart. This is called a single circulation.',
  F(['Fish blood passes through two capillary beds (gills, then body) per heartbeat loop.', 'The heart only ever contains oxygen-poor blood.'], extra),
  parts, children, null);

export const fishSwimBladder = (parts, children = [], extra) => T('Swim bladder',
  'Most bony fish have a gas-filled swim bladder that works like a diver\'s buoyancy vest. By adding or removing gas, the fish becomes neutrally buoyant and can hover at a chosen depth without swimming. The swim bladder evolved from the same ancestral structure as lungs.',
  F(['Gas is added by a gas gland that pulls oxygen from the blood.', 'In some fish the swim bladder also helps with hearing or making sounds.'], extra),
  parts, children, null);

export const fishLateralLine = (parts, children = [], extra) => T('Lateral line',
  'The lateral line is a row of pores along each side of the body leading to fluid-filled canals. Inside are neuromasts, clusters of hair cells with a jelly cap that bends with water movement. It lets fish sense currents, nearby movement and the pressure waves of predators or schooling neighbours, even in the dark.',
  F(['Hair cells in the lateral line work like those in our inner ear.', 'Blind cave fish navigate almost entirely with their lateral line.'], extra),
  parts, children, null);

export const fishScales = (parts, children = [], extra) => T('Scales and slime',
  'Bony fish are covered in thin, overlapping bony scales that grow outward in rings, protected by a layer of slimy mucus. The mucus reduces drag and helps keep out parasites and infections.',
  F(['Scales add growth rings like tree rings, so they can reveal a fish\'s age.', 'A fish keeps the same scales for life, growing them as it grows.'], extra),
  parts, children, 'vert-fish-scale');

// ---------- reptiles ----------
export const reptileHeart3 = (parts, children = [], extra) => T('Three-chambered heart',
  'Most reptiles have two atria and one ventricle. The ventricle is partly divided by muscular ridges, so oxygen-rich and oxygen-poor blood stay mostly separate. Reptiles can also deliberately shunt blood past the lungs, which is useful while diving or holding their breath.',
  F(['The partial divider lets the heart act almost like a four-chambered heart when needed.', 'Reptiles are ectotherms: they warm up using the sun rather than burning food.'], extra),
  parts, children, null);

export const reptileScales = (parts, children = [], extra) => T('Scaly, waterproof skin',
  'Reptile skin is covered in scales of tough keratin that greatly reduce water loss, letting reptiles live far from water. The outer layer cannot grow, so reptiles shed it from time to time.',
  F(['Reptile scales are folds of skin, not separate plates like fish scales.', 'Waterproof skin and shelled eggs freed reptiles from needing water to breed.'], extra),
  parts, children, null);

export const reptileLungs = (parts, children = [], extra) => T('Lungs and breathing',
  'Reptiles breathe only with lungs. Without a diaphragm, most expand their chest by moving their ribs with muscles between them.',
  F(['Lizards often cannot breathe well while running fast, because the same muscles bend the body.'], extra),
  parts, children, null);

// ---------- amphibians ----------
export const amphSkin = (parts, children = [], extra) => T('Breathing through the skin',
  'Amphibian skin is thin, moist and full of blood vessels, so oxygen can diffuse straight through it into the blood. Mucous glands keep it wet, and granular glands make defensive chemicals. Because water and chemicals pass through easily, amphibians are very sensitive to pollution and drying out.',
  F(['Many amphibians get a large share of their oxygen through the skin.', 'Amphibians rarely drink: they absorb water through their skin.', 'Thin skin makes amphibians early warning signs of environmental damage.'], extra),
  parts, children, 'vert-amphibian-skin');

export const amphHeart3 = (parts, children = [], extra) => T('Three-chambered heart',
  'Amphibians have two atria and a single ventricle. Oxygen-rich blood from the lungs and skin and oxygen-poor blood from the body mix only partly in the ventricle, because a spiral valve in the outflow tract helps steer each stream to the right place.',
  F(['Blood returning from the skin is already oxygenated, so some mixing costs little.', 'This heart serves two circuits: lungs-and-skin and body.'], extra),
  parts, children, null);

export const amphLungs = (parts, children = [], extra) => T('Simple lungs and throat pumping',
  'Amphibian lungs are simple, sac-like bags with little internal folding. With no ribs to expand the chest, most amphibians push air in by pumping the floor of the mouth: they lower the throat to draw air in through the nostrils, close them, then raise the throat to force air into the lungs.',
  F(['This is called buccal pumping; you can see a frog\'s throat bobbing.', 'Lungs, skin and the mouth lining all exchange gases.'], extra),
  parts, children, null);

// ---------- mammals ----------
export const mammalHeart4 = (parts, children = [], extra) => T('Four-chambered heart',
  'Mammals have a four-chambered heart with two separate circuits: the right side pumps blood to the lungs and the left side pumps it to the body. Keeping oxygen-rich and oxygen-poor blood apart supports a high, warm-blooded metabolism.',
  F(['The mammalian aorta curves to the left (in birds it curves right).', 'Larger mammals have slower heartbeats.'], extra),
  parts, children, null);

export const mammalLungs = (parts, children = [], extra) => T('Lungs and diaphragm',
  'Mammal lungs contain millions of tiny air sacs (alveoli) that give a huge surface for gas exchange. A muscular sheet, the diaphragm, contracts and flattens to pull air in; air flows in and out the same way (tidal breathing).',
  F(['Only mammals have a true muscular diaphragm.', 'Tidal breathing always leaves some stale air in the lungs, unlike bird breathing.'], extra),
  parts, children, null);

export const mammalTraits = (parts, children = [], extra) => T('What makes it a mammal',
  'Mammals have hair or fur, feed their young on milk from mammary glands, and have three tiny middle-ear bones. They are warm-blooded (endothermic), keeping a steady body temperature from the heat of their metabolism.',
  F(['The three middle-ear bones evolved from jaw bones of reptile-like ancestors.', 'Even whales and dolphins have a few hairs, mostly before birth.'], extra),
  parts, children, null);
