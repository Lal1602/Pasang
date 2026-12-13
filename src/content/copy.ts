/**
 * All words on the page. English copy, Indonesian zone names.
 * Ocean facts checked against NOAA Ocean Service / NOAA Ocean Exploration:
 * light zones (200 m / 1,000 m), 1 atm per 10.06 m, Challenger Deep ≈ 10,935 m,
 * diel vertical migration as "the greatest migration on Earth", colour loss
 * with depth (red first; a red fish looks black by 100 m; light ÷10 per 75 m),
 * and the WWII "false bottom" of the deep scattering layer (300–500 m by day).
 * Trench floor life: Scripps (xenophyophores at 10,641 m, 2011) and studies of
 * Hirondellea gigas collected at 10,929 m in the Challenger Deep.
 */

export const site = {
  name: "Pasang",
  title: "Pasang — a living almanac of the sea",
  description:
    "A sea that follows your sky. Light, moon and tide computed for your hour, and a dive from the shore to 10,935 metres.",
  author: "Bilal",
  email: "bilalsanayumajid@gmail.com",
  github: "https://github.com/Lal1602",
};

export const zones = [
  { id: "now", id_name: "Sekarang", en: "Now", depth: "0 m" },
  { id: "pull", id_name: "Tarikan", en: "The pull", depth: "0 m" },
  { id: "shore", id_name: "Pantai", en: "Shore", depth: "0 m" },
  { id: "dive", id_name: "Selam", en: "The dive", depth: "5 m" },
  { id: "sunlight", id_name: "Zona Cahaya", en: "Sunlight", depth: "0–200 m" },
  { id: "twilight", id_name: "Zona Senja", en: "Twilight", depth: "200–1,000 m" },
  { id: "midnight", id_name: "Zona Tengah Malam", en: "Midnight", depth: "1,000–4,000 m" },
  { id: "abyss", id_name: "Abisal", en: "Abyss", depth: "4,000–10,935 m" },
  { id: "return", id_name: "Kembali", en: "Return", depth: "↑" },
] as const;

export const now = {
  eyebrow: "A living almanac of the sea",
  issue: "Nº 01",
  lede: "This sea follows your hour — live light, drifting clouds, moonlit swells, and tide. Drag the celestial orb across the arc, stir the wind, or touch the water.",
  estimate: "Tide is a lunar estimate. Real coasts keep their own time.",
  scroll: "Scroll to dive",
};

export const pull = {
  kicker: "Why the water moves",
  title: ["Twice a day,", "the sea leans", "toward the moon."],
  body: [
    "The moon pulls hardest on the water facing it, and least on the water across the planet. The ocean stretches into two bulges — one under the moon, one opposite — and the Earth turns beneath them. Two highs, two lows, a little later every day.",
    "The sun pulls too, at about half the strength. When sun and moon line up, at new and full moon, their bulges add: spring tides, the biggest range. At the quarters they work against each other: neap tides, the quiet ones.",
  ],
  hint: "Drag the moon around the Earth",
  spring: "Spring tide",
  neap: "Neap tide",
  between: "Between tides",
};

export const shore = {
  kicker: "Where the sea lets go",
  title: ["Twice a day the sea", "gives the shore back."],
  body: "Between the highest wave and the lowest ebb lives a strip of the planet that is ocean half the time and land the other half. Everything here has learned to wait.",
  bands: [
    { name: "Splash", note: "Spray only" },
    { name: "High", note: "Covered at high water" },
    { name: "Middle", note: "In and out, twice a day" },
    { name: "Low", note: "Uncovered at the lowest ebb" },
  ],
  tideMark: "The sea is here now",
  tideAt: "The sea is here at",
  poolTitle: "Tide pool",
  poolHint: "Drag, throw, tap to read",
  footprintsHint: "Walk on the sand",
  lapse: "Watch a day of tides",
  lapseStop: "Back to now",
  rising: "Rising",
  falling: "Falling",
  zoneCaption: "Intertidal zone",
};

export type Creature = {
  id: string;
  name: string;
  latin: string;
  note: string;
};

export const creatures: Creature[] = [
  { id: "star", name: "Sea star", latin: "Asteroidea", note: "Can regrow a lost arm, and eats by pushing its stomach out of its body." },
  { id: "anemone", name: "Sea anemone", latin: "Actiniaria", note: "At low tide it folds into a soft blob to keep the water in." },
  { id: "crab", name: "Hermit crab", latin: "Paguroidea", note: "Lives in borrowed shells, and moves house as it grows." },
  { id: "limpet", name: "Limpet", latin: "Patellidae", note: "After grazing, it returns to the exact same spot on its rock." },
  { id: "urchin", name: "Sea urchin", latin: "Echinoidea", note: "Walks on hundreds of tiny tube feet between its spines." },
  { id: "snail", name: "Periwinkle", latin: "Littorinidae", note: "Shuts its shell with a little door to survive hours in the air." },
];

export const dive = {
  breath: "Hold your breath.",
  under: "Selam",
  underEn: "— and under.",
  telemetry: "Surface crossed · 5 m · 1.5 atm",
};

export const sunlight = {
  range: "0 – 200 m",
  title: ["Nearly all the light", "lives in the first", "two hundred metres."],
  body: "Below 200 metres there is rarely any significant sunlight. Up here it is enough to grow the food that feeds almost everything else in the sea.",
  facts: [
    { k: "Light", v: "Enough for photosynthesis" },
    { k: "Pressure", v: "1 → 21 atm" },
    { k: "Rule", v: "+1 atm every 10.06 m" },
  ],
  colour: {
    kicker: "Fig. 1 — Where the colours go",
    title: ["Red is the first", "colour the sea takes."],
    body: "Water swallows light by wavelength. Red goes first, then orange and yellow; green holds on, and blue reaches deepest. By ten metres a red fish is already turning dark, and at a hundred it looks black — which is why so many animals down there are red. In the deep, red is camouflage.",
    lamp: "We only ever see them red because submersibles carry white lamps. Tap the fish to switch one on.",
    hint: "Drag the fish deeper",
    slider: "Depth of the red fish",
    depth: "Fish at",
    light: "Light left",
    looks: "Looks like",
    lampOn: "Lamp on",
    surface: "Surface",
    light10: "10% of the light",
    light1: "1% of the light",
    scale: "Square-root depth scale. Each shaft ends where about 1% of that colour is left, in clear ocean water.",
    bands: [
      { name: "Red", hex: "#C9503F" },
      { name: "Orange", hex: "#D98A43" },
      { name: "Yellow", hex: "#E0C25E" },
      { name: "Green", hex: "#74AE8C" },
      { name: "Blue", hex: "#5A8FC8" },
    ],
  },
};

export const twilight = {
  range: "200 – 1,000 m",
  title: ["Every night,", "the deep comes up", "to eat."],
  body: "At dusk, billions of small animals — fish, shrimp, jellies — swim up from the twilight zone to feed near the surface, and sink back before sunrise. NOAA calls it the greatest migration on Earth.",
  nightLine: "It's night where you are. The migration is up, right now.",
  dayLine: "It's daytime where you are. They're waiting down here for dark.",
  facts: [
    { k: "Light", v: "Fading blue, gone by 1,000 m" },
    { k: "Pressure", v: "21 → 100 atm" },
    { k: "Traffic", v: "Up at dusk, down by dawn" },
  ],
  sonar: {
    kicker: "Fig. 2 — The false bottom",
    trace: "Echogram · last 24 hours · your clock",
    title: "In 1942, sonar found a seafloor that rose every night.",
    body: "It wasn't rock. It was a layer of fish, squid and jellies so dense that their swim bladders echoed like the bottom — the deep scattering layer, usually 300 to 500 metres down by day. Part of it still climbs toward the surface after dark.",
    note: "Traced from your local sunset and sunrise, not a live sonar feed.",
    layer: "Layer",
    now: "Now",
    rising: "rising",
    sinking: "sinking",
    holdingHigh: "up for the night",
    holdingDeep: "hiding deep",
    hint: "Hover or drag along the trace",
  },
};

export const midnight = {
  range: "1,000 – 4,000 m",
  title: ["Sunlight", "never gets", "this far."],
  hidden: [
    "Down here, light only comes from the animals that make it.",
    "Lures, flashes, glowing ink.",
    "Move your lantern.",
  ],
  hint: "Your cursor is the only light",
  plankton: "Stir the water. Many plankton flash when they are disturbed — a burglar alarm that can draw bigger predators onto whatever is chasing them.",
  facts: [
    { k: "Light", v: "None from the sun" },
    { k: "Pressure", v: "100 → 400 atm" },
    { k: "Life", v: "Makes its own light" },
  ],
  /** Fig. 3: in the dark you only see the animals' own lights; the lantern shows who they are. */
  guide: {
    kicker: "Fig. 3 — Who's there?",
    note: "Everything that glows down here is alive. Hold your lantern over a light to log who is making it — or press and hold open water to focus the beam.",
    angler: {
      fig: "3a",
      latin: "Melanocetus johnsonii",
      name: "Deep-sea anglerfish",
      note: "Her lure glows with bacteria that live inside it.",
      depth: "1,000–3,000 m",
      length: "~18 cm",
      nm: "470 nm",
      glow: "#9EE8DC",
    },
    atolla: {
      fig: "3b",
      latin: "Atolla wyvillei",
      name: "Atolla jellyfish",
      note: "Attacked, it spins a wheel of blue light — an alarm that can bring something bigger to eat the attacker.",
      action: "Startle",
      label: "Startle the Atolla jellyfish",
      prompt: "Brush or tap the bell to trigger alarm",
      depth: "1,000–4,000 m",
      length: "Ø ~15 cm",
      nm: "475 nm",
      glow: "#8AC4F8",
    },
    gulper: {
      fig: "3c",
      latin: "Eurypharynx pelecanoides",
      name: "Gulper eel",
      note: "The tip of its tail glows pink. Maybe a lure — nobody is quite sure.",
      depth: "1,200–3,000 m",
      length: "~75 cm",
      nm: "~600 nm",
      glow: "#E8A2B6",
    },
    loosejaw: {
      fig: "3d",
      latin: "Malacosteus niger",
      name: "Stoplight loosejaw",
      note: "One of the few fishes that make red light. Most eyes down here can't see red, so it hunts by a lamp only it can see.",
      depth: "1,000–3,800 m",
      length: "~24 cm",
      nm: "705 nm",
      glow: "#DB5C48",
    },
    siphonophore: {
      fig: "3e",
      latin: "Siphonophorae",
      rank: true,
      name: "Siphonophore",
      note: "A colony of tiny animals living as one long string.",
      depth: "1,000–3,600 m",
      length: "up to 40 m",
      nm: "480 nm",
      glow: "#AEE2EE",
    },
  },
  /** Oceanographic plate marginalia & micro-diagrams for Fig. 3. */
  plate: {
    logTitle: "Field log · Specimens",
    logEmpty: "Sweep your lantern over each light",
    logDone: "All five specimens logged",
    unidentified: "Unidentified light",
    datum: [
      { m: "1,500 m", temp: "3.8 °C", atm: "150 atm", pct: 12 },
      { m: "2,000 m", temp: "2.9 °C", atm: "200 atm", pct: 32 },
      { m: "2,500 m", temp: "2.2 °C", atm: "250 atm", pct: 52 },
      { m: "3,000 m", temp: "1.8 °C", atm: "300 atm", pct: 72 },
      { m: "3,500 m", temp: "1.5 °C", atm: "350 atm", pct: 90 },
    ],
    notes: [
      {
        code: "Note 3.1",
        title: "Cold chemical light",
        body: "Roughly 76% of deep-sea animals observed down to 4,000 m make their own light — mixing luciferin and oxygen in a reaction that loses almost no energy to heat.",
      },
      {
        code: "Note 3.2",
        title: "Nowhere to hide",
        body: "In open black water with no rocks or kelp, defence becomes theatre: blinding flashes, glowing decoy clouds, and alarms meant to summon a bigger predator.",
      },
      {
        code: "Note 3.3",
        title: "Colonial drift",
        body: "Siphonophores are not single animals but chains of hundreds of linked zooids — some pump water, some trail stinging filaments, others digest.",
      },
    ],
    spectrum: {
      kicker: "Fig. 3i — Emission spectrum",
      title: "Why almost everything glows blue.",
      body: "Blue wavelengths (~470–490 nm) travel farthest through clear seawater, so deep-sea eyes evolved to see blue alone. Malacosteus niger breaks the rule at 705 nm — a private sniper scope.",
      window: "Blue-cyan window · 470–490 nm",
      privateBand: "Far-red · 705 nm",
    },
    conditions: {
      kicker: "Fig. 3ii — Bathypelagic ledger",
      rows: [
        { k: "Sunlight", v: "0.000%" },
        { k: "Water temp", v: "1.5 – 4.0 °C" },
        { k: "Bioluminescent", v: "~76% of taxa" },
        { k: "Primary food", v: "Marine snow" },
      ],
    },
  },
};

/**
 * 08 · Abisal, drawn as Fig. 4: a measured plate. Everest hangs from the
 * surface on a plumb line; the water left under its summit is dimensioned.
 */
export const abyss = {
  range: "4,000 – 10,935 m",
  kicker: "Fig. 4 — The weight of water",
  title: ["Challenger", "Deep"],
  place: "Mariana Trench · western Pacific",
  /** Wikipedia, Challenger Deep: 11°22.4′N 142°35.5′E. */
  coords: "11°22′ N  142°35′ E",
  body: "The deepest point we know of: about 10,935 metres. Stack the world's tallest mountain inside it and its peak would still be under more than two kilometres of water.",
  pressure: {
    label: "Pressure",
    at: "at",
    unit: "atm",
    /** 1 atm = 1.0332 kgf/cm². */
    kg: "kg pressing on every square centimetre",
    bottom: "At the bottom: about 1,124 kg on each square centimetre — a small car resting on your thumbnail.",
  },
  /** NOAA Ocean Exploration: named after Hades; 6,000 to 11,000 m. */
  hadal: { m: 6000, title: "Zona Hadal", note: "The trenches. Named after Hades, the Greek god of the underworld." },
  scale: "Depth, metres",
  summit: "Summit",
  measure: {
    caption: "below the summit",
    /** 10,935 − 8,849. */
    full: 2086,
  },
  floor: {
    label: "The bottom",
    depth: "10,935 m · 1,088 atm",
    life: [
      {
        name: "Xenophyophores",
        note: "Single cells, often wider than 10 cm. Seen 10,641 m down in the Sirena Deep of the Mariana Trench.",
      },
      {
        name: "Amphipods",
        note: "Hirondellea gigas, scavengers caught in baited traps 10,929 m down in the Challenger Deep itself.",
      },
    ],
  },
};

export const ret = {
  turnPrefix: "The tide turns at",
  turnSuffix: "Come back then — the sea will have moved.",
  surface: "Back to the surface",
  copy: "Copy email",
  copied: "Copied. Your bottle is in the water.",
  made: "Made by",
  sources:
    "Ocean facts: NOAA Ocean Service & NOAA Ocean Exploration. The tide on this page is a lunar estimate, not a navigational prediction.",
};

export type Landmark = {
  m: number;
  title: string;
  note: string;
  icon: "diver" | "whale" | "wreck" | "snailfish" | "mountain" | "sub";
};

/** Real things at real depths, pinned to the scroll where the gauge reads their depth. */
export const landmarks: Landmark[] = [
  { m: 40, title: "Recreational dive limit", note: "Most scuba training stops here, at 40 m (130 ft).", icon: "diver" },
  { m: 332, title: "Deepest scuba dive", note: "Ahmed Gabr, Red Sea, 2014. The descent took minutes; the slow climb back took most of a day.", icon: "diver" },
  { m: 2992, title: "Cuvier's beaked whale", note: "The deepest dive ever recorded for a mammal, tracked off California in 2014.", icon: "whale" },
  { m: 3800, title: "RMS Titanic", note: "The wreck rests about 3,800 m down in the North Atlantic.", icon: "wreck" },
  { m: 8336, title: "Deepest fish ever filmed", note: "A snailfish, seen in 2022 in the Izu–Ogasawara Trench off Japan.", icon: "snailfish" },
  { m: 8849, title: "Everest, upside down", note: "Hang the highest mountain on Earth from the surface and its summit stops here.", icon: "mountain" },
  { m: 10916, title: "Trieste, 1960", note: "Jacques Piccard and Don Walsh, the first people to reach the bottom.", icon: "sub" },
];

export const cup = {
  kicker: "Before you go under",
  title: ["Send a cup", "down with you."],
  body: "Deep-sea scientists decorate foam cups and tie them to their dives. The pressure squeezes the air out of the foam, and the cups come back small and dense — a souvenir from the bottom of the sea.",
  label: "Write your name on the cup",
  placeholder: "Your name",
  sign: "Sign the cup",
  signed: "Signed. It rides down with you.",
  souvenirKicker: "Souvenir",
  souvenirTitle: "Your cup came back like this.",
  souvenirNote: "Same cup, same name, after 1,088 atmospheres. An illustration — real cups shrink by different amounts.",
  unsigned: "Pasang",
};

/** The lead-line scrollbar down the right edge. */
export const sounding = {
  call: "By the mark",
  bottom: "Bottom",
  haul: "Haul in",
  haulTo: "Back to the surface",
  title: "Lead line",
  note: "Its marks are leather, calico and bunting, so a leadsman could read them by touch in the dark.",
};
