// Deterministic escape generator: builds a complete room blueprint from seed 1..2592.
// Combines 36 named rooms x 8 gimbal houses x 9 clue sets + seeded prop variations.

import { createRng, normalizeSeed, seedToCoords } from './random.js';
import { CLUE_SETS, HOUSES, KEEPSAKES, ROOMS, SYMBOLS } from './catalog.js';

const BOOK_PALETTE = [
  '#6e2226', '#214736', '#263a52', '#7a4b26', '#4c2b3c',
  '#8c5c2b', '#2f5241', '#5a2024', '#3d3354', '#6d502d',
  '#7d3528', '#2c4a4c', '#5e3c23', '#8a6832',
];

const JAR_TINCTURES = [
  { name: 'Verbena Oil', color: '#458b66', fill: 0.72 },
  { name: 'Cinnabar Salts', color: '#a83c32', fill: 0.58 },
  { name: 'Amber Resin', color: '#d48d36', fill: 0.80 },
  { name: 'Cobalt Nitrate', color: '#396b96', fill: 0.65 },
  { name: 'Saffron Extract', color: '#d8ab44', fill: 0.76 },
  { name: 'Nightshade Ink', color: '#4d365e', fill: 0.54 },
  { name: 'Sage Essence', color: '#5c8a53', fill: 0.68 },
  { name: 'Sardine Biscuits', color: '#c99357', fill: 0.84, isTreat: true },
];

const DRAWER_LABELS = ['I · OPT', 'II · HOR', 'III · AST', 'IV · HERB', 'V · WAX', 'VI · KEY'];

const MARBLE_PATHS = [
  // Each maze is normalized in 0..1 coordinates inside the wall-maze box.
  // Player rotates room so gravity rolls marble along connected segments to the pressure plate!
  {
    nodes: [
      { x: 0.14, y: 0.18 }, // 0: start (top-left)
      { x: 0.84, y: 0.18 }, // 1: top-right (reach via 270° or tilt)
      { x: 0.84, y: 0.54 }, // 2: mid-right (reach via 0°)
      { x: 0.36, y: 0.54 }, // 3: mid-left (reach via 90°)
      { x: 0.36, y: 0.84 }, // 4: bottom-mid (reach via 0°)
      { x: 0.82, y: 0.84 }, // 5: plate (bottom-right, reach via 270°)
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
    goalNode: 5,
    hintSeq: '270° → 0° → 90° → 0° → 270°',
  },
  {
    nodes: [
      { x: 0.16, y: 0.20 }, // 0: start
      { x: 0.16, y: 0.82 }, // 1: bottom-left (0°)
      { x: 0.56, y: 0.82 }, // 2: bottom-mid (270°)
      { x: 0.56, y: 0.34 }, // 3: upper-mid (180°)
      { x: 0.84, y: 0.34 }, // 4: upper-right (270°)
      { x: 0.84, y: 0.80 }, // 5: plate (0°)
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
    goalNode: 5,
    hintSeq: '0° → 270° → 180° → 270° → 0°',
  },
  {
    nodes: [
      { x: 0.82, y: 0.20 }, // 0: start (top-right)
      { x: 0.18, y: 0.20 }, // 1: top-left (90°)
      { x: 0.18, y: 0.60 }, // 2: mid-left (0°)
      { x: 0.66, y: 0.60 }, // 3: mid-right (270°)
      { x: 0.66, y: 0.84 }, // 4: lower-right (0°)
      { x: 0.20, y: 0.84 }, // 5: plate (bottom-left, 90°)
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
    goalNode: 5,
    hintSeq: '90° → 0° → 270° → 0° → 90°',
  },
];

const CONSTELLATIONS = [
  { name: 'Corona Borealis', stars: [[0.18, 0.62], [0.28, 0.42], [0.44, 0.32], [0.60, 0.36], [0.74, 0.50], [0.84, 0.66]] },
  { name: 'Cygnus Meridiana', stars: [[0.50, 0.18], [0.50, 0.46], [0.50, 0.78], [0.22, 0.44], [0.78, 0.48]] },
  { name: 'Draco Aurum', stars: [[0.18, 0.30], [0.34, 0.22], [0.46, 0.42], [0.62, 0.38], [0.76, 0.60], [0.62, 0.78], [0.38, 0.74]] },
  { name: 'Cassiopeia Arc', stars: [[0.16, 0.44], [0.32, 0.66], [0.50, 0.46], [0.68, 0.68], [0.84, 0.34]] },
  { name: 'Orionis Clavis', stars: [[0.26, 0.22], [0.72, 0.24], [0.40, 0.50], [0.50, 0.48], [0.60, 0.46], [0.30, 0.80], [0.70, 0.78]] },
  { name: 'Lyra Nocturna', stars: [[0.48, 0.20], [0.34, 0.44], [0.64, 0.42], [0.38, 0.74], [0.66, 0.72]] },
];

/** Generate the full deterministic room configuration for a seed (1..2592). */
export function generateEscape(rawSeed) {
  const seed = normalizeSeed(rawSeed);
  const { roomIdx, houseIdx, clueIdx } = seedToCoords(seed);
  const room = ROOMS[roomIdx];
  const house = HOUSES[houseIdx];
  const clueSet = CLUE_SETS[clueIdx];
  const rng = createRng(seed * 7919 + 131);

  // Deterministic 4-digit keypad code (non-trivial digits, no all-zeros)
  const d1 = rng.int(1, 9);
  const d2 = rng.int(0, 9);
  const d3 = rng.int(1, 9);
  const d4 = rng.int(0, 9);
  const keypadCode = `${d1}${d2}${d3}${d4}`;

  // Clock hands encode the last 2 digits (d3, d4) clearly in brass Roman / Arabic pair,
  // while gilded spine volumes encode the first 2 digits (d1, d2).
  // Also brass floor plate under the rug confirms digits d2-d3 as a helpful cross-check.
  const clockHour = d3 === 0 ? 12 : d3;
  const clockMinute = d4 * 5;

  // Celestial 3-symbol dial target from clue set, gently permuted by seed
  const baseDial = clueSet.dialIndices.slice();
  const shift = (roomIdx + houseIdx) % 8;
  const dialTarget = baseDial.map((idx, slot) => (idx + (slot === 1 ? shift : 0)) % SYMBOLS.length);
  const dialSymbols = dialTarget.map((idx) => SYMBOLS[idx]);

  // Build readable gold-leaf ceiling inscription reflecting the actual target dial symbols!
  const ceilingLead = clueSet.ceilingText.split('·')[0].trim();
  const ceilingInscription = `${ceilingLead} · ${dialSymbols[0].name.toUpperCase()} · ${dialSymbols[1].name.toUpperCase()} · ${dialSymbols[2].name.toUpperCase()}`;

  // Lock required orientations (3 distinct orientations from [0, 90, 180, 270])
  const lockAngles = {
    key: clueSet.orientations[0],
    keypad: clueSet.orientations[1],
    dial: clueSet.orientations[2],
  };

  // Key hiding spot: 'hollow_book', 'aquarium', or 'maze'
  const keySource = clueSet.keySource;
  const keyAngle = keySource === 'aquarium' ? (lockAngles.key === 270 ? 270 : 90) : 90;

  // Build 4 shelves of individually drawn books (~38 books total)
  const shelves = buildShelves(rng, clueSet.acrostic, d1, d2);

  // Build 8 apothecary jars (one is always the Sardine Treat jar)
  const jarOrder = rng.shuffle(JAR_TINCTURES.map((j, idx) => ({ ...j, idx })));
  const jars = jarOrder.map((j, slot) => ({
    ...j,
    slot,
    height: 28 + ((slot * 7 + roomIdx) % 10),
    width: 14 + ((slot * 3 + houseIdx) % 4),
    collected: false,
  }));

  // Pigeonhole curios (6 slots in upper right cabinet)
  const pigeonholes = [
    { kind: 'armillary', label: 'Brass Armillary' },
    { kind: 'scrolls', label: 'Star Scrolls' },
    { kind: 'mortar', label: 'Mortar & Pestle' },
    { kind: 'specimen', label: 'Lunar Moth Jar' },
    { kind: 'globe', label: 'Pocket Globe' },
    { kind: 'compass_box', label: 'Brass Dividers' },
  ];
  const drawers = DRAWER_LABELS.map((label, i) => ({
    label,
    index: i,
    hasOilFlask: i === (seed % 6),
    opened: false,
  }));

  // Constellation chart with seed-specific stars & 3 highlighted glyph markers
  const constellation = CONSTELLATIONS[(roomIdx + clueIdx) % CONSTELLATIONS.length];

  // Wall marble maze selection
  const maze = MARBLE_PATHS[(seed + clueIdx) % MARBLE_PATHS.length];

  // Keepsake rewarded upon escaping this seed
  const keepsake = KEEPSAKES[(seed - 1) % KEEPSAKES.length];

  // Weather stars/flakes seeded array for deterministic window art
  const skyParticles = [];
  for (let i = 0; i < 28; i++) {
    skyParticles.push({
      x: rng.range(0.06, 0.94),
      y: rng.range(0.06, 0.88),
      size: rng.range(1.0, 2.6),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.4, 1.3),
    });
  }

  // Dust motes inside the rotating room
  const dustMotes = [];
  for (let i = 0; i < 34; i++) {
    dustMotes.push({
      x: rng.range(-245, 245),
      y: rng.range(-220, 220),
      r: rng.range(1.0, 2.3),
      alpha: rng.range(0.22, 0.58),
      speed: rng.range(10, 24),
      sway: rng.range(0, Math.PI * 2),
    });
  }

  // Stationary outer bay bookshelf books (left alcove & right threshold)
  const outerLeftBooks = buildOuterBooks(rng.fork(11), 22);
  const outerRightJars = buildOuterJars(rng.fork(19), 9);

  return {
    seed,
    roomIdx,
    houseIdx,
    clueIdx,
    codeId: `#${String(seed).padStart(4, '0')}`,
    room,
    house,
    clueSet,
    keypadCode,
    digits: [d1, d2, d3, d4],
    clockHour,
    clockMinute,
    dialTarget,
    dialSymbols,
    ceilingInscription,
    lockAngles,
    keySource,
    keyAngle,
    shelves,
    jars,
    pigeonholes,
    drawers,
    constellation,
    maze,
    keepsake,
    skyParticles,
    dustMotes,
    outerLeftBooks,
    outerRightJars,
    rugMotif: roomIdx % 4,
    aquariumKeyBuoyant: keySource === 'aquarium' ? (seed % 2 === 0) : true,
  };
}

function buildShelves(rng, acrostic, d1, d2) {
  const shelves = [];
  // 4 shelves inside left bookcase: x spans -252..-94 (width 158px)
  const shelfYs = [-176, -118, -60, -2];
  for (let s = 0; s < 4; s++) {
    const books = [];
    let cursor = -250;
    const maxX = s === 1 ? -114 : -96; // leave sliding gap on shelf 1 (hollow book shelf!)
    let bIndex = 0;
    while (cursor < maxX - 11) {
      const w = rng.int(10, 16);
      if (cursor + w > maxX) break;
      const h = rng.int(34, 48);
      const color = BOOK_PALETTE[(bIndex * 3 + s * 5 + rng.int(0, 4)) % BOOK_PALETTE.length];
      const isHollow = s === 1 && bIndex === 3;
      const isLoose = s === 1 || (s === 3 && bIndex >= 4);
      let letter = '';
      if (s === 0 && bIndex < acrostic.length) letter = acrostic[bIndex];
      let giltDigit = null;
      if (s === 2 && bIndex === 2) giltDigit = d1;
      if (s === 2 && bIndex === 6) giltDigit = d2;
      books.push({
        id: `b_${s}_${bIndex}`,
        baseX: cursor,
        w,
        h,
        color: isHollow ? '#7b2428' : color,
        bandColor: isHollow || giltDigit !== null ? '#f0cf7b' : '#c69a47',
        bands: rng.int(1, 3),
        tilt: rng.range(-0.04, 0.04),
        isHollow,
        isLoose,
        letter,
        giltDigit,
        slideLimit: s === 1 ? 26 : 14,
      });
      cursor += w + 1;
      bIndex++;
    }
    shelves.push({ y: shelfYs[s], books });
  }
  return shelves;
}

function buildOuterBooks(rng, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      w: rng.int(10, 16),
      h: rng.int(30, 44),
      color: BOOK_PALETTE[rng.int(0, BOOK_PALETTE.length - 1)],
      bands: rng.int(1, 2),
      tilt: rng.range(-0.05, 0.05),
    });
  }
  return list;
}

function buildOuterJars(rng, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const t = JAR_TINCTURES[i % JAR_TINCTURES.length];
    list.push({
      w: rng.int(12, 17),
      h: rng.int(22, 34),
      color: t.color,
      fill: rng.range(0.45, 0.85),
    });
  }
  return list;
}
