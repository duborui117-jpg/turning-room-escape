// Game state, campaign persistence (try/catch guarded for file://),
// hint progression, decision card resolution, 60 feats, and 48 keepsakes.

import { GAME_RULES, STORAGE_KEY } from './config.js';
import { FEATS, ITEMS } from './catalog.js';
import { generateEscape } from './generator.js';
import { normalizeSeed, TOTAL_ESCAPES } from './random.js';
import { sound } from './audio.js';

export function createEmptyCampaign() {
  return {
    currentSeed: 1,
    totalScore: 0,
    streak: 0,
    bestScore: 0,
    escapedSeeds: {}, // seed -> { score, timeSec, turns }
    feats: {}, // featId -> true
    keepsakes: {}, // keepsakeId -> true
    housesEscaped: {}, // houseId -> true
    wingsEscaped: {}, // wing -> true
  };
}

export function loadCampaign(skipStorage = false) {
  if (skipStorage) return createEmptyCampaign();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyCampaign();
    const parsed = JSON.parse(raw);
    return {
      ...createEmptyCampaign(),
      ...parsed,
      escapedSeeds: parsed.escapedSeeds || {},
      feats: parsed.feats || {},
      keepsakes: parsed.keepsakes || {},
      housesEscaped: parsed.housesEscaped || {},
      wingsEscaped: parsed.wingsEscaped || {},
    };
  } catch {
    return createEmptyCampaign();
  }
}

export function saveCampaign(campaign, skipStorage = false) {
  if (skipStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(campaign));
  } catch {
    // file:// or restricted storage: silently stay in memory
  }
}

/** Build a fresh live game state for a given seed and campaign. */
export function createGameState(seed, campaign, options = {}) {
  const escape = generateEscape(seed);
  const state = {
    seed: escape.seed,
    escape,
    campaign,
    isShotMode: Boolean(options.isShotMode),
    // Active screen: 'play' | 'dial' | 'atlas' | 'escape' | 'pause' | 'out_of_oil'
    screen: 'play',
    time: 0,
    oilLeft: GAME_RULES.INITIAL_OIL_SECONDS,
    turns: 0,
    hintsUsed: 0,
    maxHints: GAME_RULES.MAX_HINTS,
    // Gimbal rotation state (radians, targetStep in 0..3 -> 0/90/180/270 deg)
    targetStep: 0,
    angle: -0.055, // tiny initial shudder so mechanism is visibly alive at first frame
    angularVel: 0.42,
    wheelAngle: 0,
    wheelDragActive: false,
    wheelDragStartAngle: 0,
    wheelDragPreviewDelta: 0,
    visitedOrientations: { 0: true },
    usedWheelDrag: false,

    // Physics sub-state (updated smoothly every frame in physics.js)
    phys: {
      chandelierAngle: 0.14,
      chandelierVel: -0.3,
      waterAngle: 0,
      waterVel: 0,
      waterSlosh: 0,
      aquariumKeyPos: 0.25, // 0..1 along tank width; >= 0.72 is reachable at tilted rim
      bookSlide: 0, // 0..1 slide amount on loose shelves
      hollowOpen: 0, // 0..1 hollow book tipped open
      rugFlop: 0, // 0..1 rug corner flopped back
      clockPendulum: 0,
      clockPendulumVel: 0,
      marbleNode: 0,
      marblePos: { x: escape.maze.nodes[0].x, y: escape.maze.nodes[0].y },
      marbleTargetNode: 0,
      marbleT: 0,
      marbleInserted: false,
      marbleSolved: false,
      catPos: { x: -18, y: 196 },
      catTarget: { x: -18, y: 196 },
      catAnnoyed: 0, // 0..1
      catRelocations: 0,
      catBlockingLadder: false,
      catFed: false,
      oilSpilled: false,
      oilSpillProgress: 0,
      doorOpenProgress: 0,
      dawnFactor: 0,
      flameSeed: 0,
      motes: escape.dustMotes.map((m) => ({ ...m })),
    },

    // Interactive puzzle & object states
    locks: {
      key: false,
      keypad: false,
      dial: false,
    },
    keypadInput: '',
    keypadWrongAttempts: 0,
    keypadFlash: 0, // >0 green, <0 red
    dialCurrent: [0, 3, 5], // starting symbols on the 3 concentric rings
    dialFlash: 0,

    // Inventory & selected slot
    inventory: ['cipher'],
    selectedItem: null,
    collected: {
      vault_key: false,
      lens: false,
      marble: false,
      crank: false,
      treat: false,
      oil_flask: false,
    },

    // Discovered clues (populated as player inspects objects & reads ceiling)
    clues: {
      books: false, // discovers digits 1 & 2 + acrostic
      clock: false, // discovers digits 3 & 4
      rug: false, // confirms middle digits + reveals crank
      ceiling: false, // discovers ceiling inscription & dial symbols (requires 180°)
      chart: false, // inspects constellation chart (enhanced with lens)
      maze: false, // marble pressure plate triggered
    },

    // Compact mid-game Decision Card (appears after first turn until resolved)
    decision: {
      visible: false,
      resolved: false,
      choice: null, // 1 or 2
    },

    // Clue Folio card toggle (can view alongside play or automatically in 'dial' screen)
    showClueCard: false,

    // Caption bar & floating toasts
    caption: `${escape.room.name} (${escape.codeId}) — Drag the great brass wheel or press Q/E to rotate the room.`,
    captionTimer: 8,
    plaqueTimer: 6.5, // in-world brass plaque highlight during opening seconds
    toast: null, // { text, timer }

    // Hover tracking & interactive hitboxes rebuilt each frame
    hoverId: null,
    pointer: { x: -100, y: -100, down: false },

    // Atlas view state
    atlas: {
      houseFilter: -1, // -1 = All Houses, 0..7 = specific house
      page: 0,
      pageSize: 18,
    },

    // Escape debrief summary
    debrief: null,
    newFeatsThisRun: [],
    newKeepsakeThisRun: null,
  };

  return state;
}

/** Return current snapped degree orientation (0, 90, 180, 270). */
export function getTargetDegrees(state) {
  return ((state.targetStep % 4) + 4) % 4 * 90;
}

/** Count unlocked locks (0..3). */
export function countUnlockedLocks(state) {
  return (state.locks.key ? 1 : 0) + (state.locks.keypad ? 1 : 0) + (state.locks.dial ? 1 : 0);
}

/** Count discovered core clue sources (0..4). */
export function countDiscoveredClues(state) {
  const c = state.clues;
  return (c.books ? 1 : 0) + (c.clock ? 1 : 0) + (c.ceiling ? 1 : 0) + (c.chart ? 1 : 0);
}

/** Set one-line caption above inventory strip. */
export function setCaption(state, text, duration = 6.5) {
  state.caption = text;
  state.captionTimer = duration;
}

/** Show a brief gilded toast banner for feat unlocks or major events. */
export function pushToast(state, text) {
  state.toast = { text, timer: 3.4 };
}

/** Add an item to inventory if not already held. */
export function grantItem(state, itemId) {
  if (!ITEMS[itemId]) return false;
  if (!state.inventory.includes(itemId)) {
    state.inventory.push(itemId);
  }
  state.collected[itemId] = true;
  if (state.inventory.length >= 5) {
    unlockFeat(state, 'full_pack');
  }
  sound.playChime(true);
  return true;
}

/** Remove an item from inventory when consumed. */
export function consumeItem(state, itemId) {
  const idx = state.inventory.indexOf(itemId);
  if (idx !== -1) state.inventory.splice(idx, 1);
  if (state.selectedItem === itemId) state.selectedItem = null;
}

/** Unlock one of the 60 feats if not already unlocked. */
export function unlockFeat(state, featId) {
  if (state.campaign.feats[featId]) return false;
  const spec = FEATS.find((f) => f.id === featId);
  if (!spec) return false;
  state.campaign.feats[featId] = true;
  state.newFeatsThisRun.push(spec);
  pushToast(state, `Feat Earned: ${spec.title}`);
  saveCampaign(state.campaign, state.isShotMode);
  return true;
}

/** Rotate the room by +1 (+90° CW) or -1 (-90° CCW). */
export function turnRoom(state, deltaStep, opts = {}) {
  if (state.screen !== 'play' && state.screen !== 'dial') return;
  const steps = deltaStep >= 0 ? 1 : -1;
  state.targetStep = (state.targetStep + steps + 4) % 4;
  state.turns += 1;
  const deg = getTargetDegrees(state);
  state.visitedOrientations[deg] = true;

  // Trigger sound and tactile slosh impulse
  sound.playTurnCreak(Boolean(opts.fast));
  state.phys.waterVel += steps * (opts.fast ? 5.2 : 3.2);
  state.phys.chandelierVel -= steps * (opts.fast ? 4.4 : 2.6);
  state.phys.catAnnoyed = Math.min(1, state.phys.catAnnoyed + 0.55);
  state.phys.catRelocations += 1;

  if (opts.viaWheel) {
    state.usedWheelDrag = true;
    unlockFeat(state, 'wheel_wright');
  }
  unlockFeat(state, 'first_turn');
  if (Object.keys(state.visitedOrientations).length >= 4) {
    unlockFeat(state, 'full_circle');
  }
  if (state.phys.catRelocations >= 3) {
    unlockFeat(state, 'cat_watcher');
  }
  if (state.turns >= 15) {
    unlockFeat(state, 'heavy_turner');
  }

  // Reveal compact Decision Card after the first turn (if not yet resolved)
  if (!state.decision.resolved && state.turns >= 1) {
    state.decision.visible = true;
  }

  // Helpful feedback caption on orientation shift
  if (deg === 90) {
    setCaption(state, 'Room turned to 90° — Loose books slide, the aquarium levels sideways, and the ladder bridges the span.');
  } else if (deg === 180) {
    setCaption(state, 'Room inverted to 180° — The gold-leaf ceiling inscription now reads right-side up!');
  } else if (deg === 270) {
    setCaption(state, 'Room turned to 270° — Furniture tilts west-down; watch the aquarium rim and wall marble maze.');
  } else {
    setCaption(state, 'Room upright at 0° — Check the grandfather clock, desk lamp, and foreground vault door.');
  }
}

/** Resolve mid-game Decision Card: 1 = Turn past vertical fast, 2 = Creep one notch. */
export function resolveDecision(state, choice) {
  if (!state.decision.visible || state.decision.resolved) return;
  state.decision.visible = false;
  state.decision.resolved = true;
  state.decision.choice = choice;

  if (choice === 1) {
    // TURN PAST VERTICAL FAST: immediately shakes loose vault key (or reveals it in reach),
    // but spills lamp oil (-48s oil).
    state.oilLeft = Math.max(25, state.oilLeft - GAME_RULES.FAST_TURN_OIL_PENALTY);
    state.phys.oilSpilled = true;
    state.phys.hollowOpen = 1;
    state.phys.bookSlide = 1;
    state.phys.aquariumKeyPos = 0.88;
    if (!state.collected.vault_key) {
      grantItem(state, 'vault_key');
    }
    unlockFeat(state, 'bold_wrench');
    sound.playTurnCreak(true);
    setCaption(state, 'You heave past vertical! The Brass Vault Key shakes free, but the banker’s lamp spills 48s of oil.');
  } else {
    // CREEP ONE NOTCH: reads ceiling clue cleanly right away,
    // but annoyed cat plants itself across the rolling ladder until fed a Sardine Treat!
    state.clues.ceiling = true;
    state.phys.catBlockingLadder = true;
    state.phys.catAnnoyed = 1;
    unlockFeat(state, 'patient_notch');
    unlockFeat(state, 'inverted_scholar');
    sound.playCatChirp(false);
    setCaption(state, `You creep carefully and record the ceiling verse — annoyed, ${state.escape.house.catName} sits across the ladder until fed!`);
  }
}

/** Contextual 3-hint system tailored to the player's exact current progress. */
export function requestHint(state) {
  if (state.screen !== 'play' && state.screen !== 'dial') return;
  if (state.hintsUsed >= state.maxHints) {
    setCaption(state, 'All 3 hints have been consulted. Open your Clue Folio (C) to review gathered notes.');
    sound.playMismatch();
    return;
  }
  state.hintsUsed += 1;
  const esc = state.escape;
  let msg = '';

  if (!state.locks.key) {
    if (!state.collected.vault_key) {
      msg = `Hint (${state.hintsUsed}/3): ${esc.clueSet.hintKey}`;
    } else {
      msg = `Hint (${state.hintsUsed}/3): Turn the room to ${esc.lockAngles.key}° and use the Brass Vault Key on Lock I.`;
    }
  } else if (!state.locks.keypad) {
    if (!state.clues.books || !state.clues.clock) {
      msg = `Hint (${state.hintsUsed}/3): ${esc.clueSet.hintKeypad}`;
    } else {
      msg = `Hint (${state.hintsUsed}/3): Turn to ${esc.lockAngles.keypad}° and enter code ${esc.keypadCode} on Lock II's keypad.`;
    }
  } else if (!state.locks.dial) {
    if (!state.clues.ceiling) {
      msg = `Hint (${state.hintsUsed}/3): ${esc.clueSet.hintDial}`;
    } else {
      const syms = esc.dialSymbols.map((s) => s.name).join(' · ');
      msg = `Hint (${state.hintsUsed}/3): Turn to ${esc.lockAngles.dial}° and align Lock III's dial to ${syms}.`;
    }
  } else {
    msg = 'Hint: All three locks are disengaged! Click the glowing brass door handle to step into the dawn.';
  }
  setCaption(state, msg, 11);
  sound.playPaper();
}

/** Trigger escape victory, compute score, unlock feats and keepsake, save campaign. */
export function completeEscape(state) {
  if (state.screen === 'escape') return;
  const esc = state.escape;
  const elapsed = Math.max(1, Math.round(state.time));
  const oilSec = Math.max(0, Math.round(state.oilLeft));

  const baseScore = GAME_RULES.BASE_ESCAPE_SCORE;
  const oilBonus = oilSec * GAME_RULES.OIL_SCORE_PER_SEC;
  const hintBonus = state.hintsUsed === 0 ? GAME_RULES.NO_HINT_BONUS : 0;
  const turnBonus = state.turns <= GAME_RULES.EFFICIENT_TURN_LIMIT ? GAME_RULES.EFFICIENT_TURN_BONUS : 0;
  const totalScore = baseScore + oilBonus + hintBonus + turnBonus;

  const camp = state.campaign;
  const prev = camp.escapedSeeds[state.seed];
  camp.escapedSeeds[state.seed] = {
    score: Math.max(prev ? prev.score : 0, totalScore),
    timeSec: prev ? Math.min(prev.timeSec, elapsed) : elapsed,
    turns: prev ? Math.min(prev.turns, state.turns) : state.turns,
  };
  camp.totalScore += totalScore;
  camp.streak += 1;
  camp.bestScore = Math.max(camp.bestScore, totalScore);
  camp.housesEscaped[esc.house.id] = true;
  camp.wingsEscaped[esc.room.wing] = true;

  // Award keepsake for this room
  if (!camp.keepsakes[esc.keepsake.id]) {
    camp.keepsakes[esc.keepsake.id] = true;
    state.newKeepsakeThisRun = esc.keepsake;
  }

  // Evaluate escape & campaign feats
  unlockFeat(state, 'first_escape');
  const escapedCount = Object.keys(camp.escapedSeeds).length;
  if (escapedCount >= 3) unlockFeat(state, 'three_escapes');
  if (escapedCount >= 5) unlockFeat(state, 'five_escapes');
  if (escapedCount >= 10) unlockFeat(state, 'ten_escapes');
  if (escapedCount >= 20) unlockFeat(state, 'twenty_escapes');
  if (state.hintsUsed === 0) unlockFeat(state, 'no_hints');
  if (oilSec >= 300) unlockFeat(state, 'swift_escape');
  if (elapsed <= 90) unlockFeat(state, 'flash_escape');
  if (oilSec < 60) unlockFeat(state, 'last_drop');
  if (state.turns <= 8) unlockFeat(state, 'low_turns');
  if (state.turns <= 5) unlockFeat(state, 'minimal_turns');
  if (totalScore >= 1800) unlockFeat(state, 'high_score_1800');
  if (totalScore >= 2400) unlockFeat(state, 'high_score_2400');
  if (totalScore >= 2800) unlockFeat(state, 'high_score_2800');
  if (camp.streak >= 3) unlockFeat(state, 'streak_3');
  if (camp.streak >= 5) unlockFeat(state, 'streak_5');
  if (camp.streak >= 10) unlockFeat(state, 'streak_10');

  unlockFeat(state, `house_${esc.house.id}`);
  if (Object.keys(camp.housesEscaped).length >= 8) unlockFeat(state, 'all_houses');
  unlockFeat(state, `wing_${esc.room.wing.toLowerCase()}`);

  const keepsakeCount = Object.keys(camp.keepsakes).length;
  if (keepsakeCount >= 5) unlockFeat(state, 'collector_5');
  if (keepsakeCount >= 15) unlockFeat(state, 'collector_15');
  if (keepsakeCount >= 30) unlockFeat(state, 'collector_30');
  if (countDiscoveredClues(state) >= 4) unlockFeat(state, 'all_clues');

  camp.currentSeed = normalizeSeed((state.seed % TOTAL_ESCAPES) + 1);
  saveCampaign(camp, state.isShotMode);

  state.debrief = {
    baseScore,
    oilBonus,
    hintBonus,
    turnBonus,
    totalScore,
    elapsed,
    oilSec,
    turns: state.turns,
    hintsUsed: state.hintsUsed,
    keepsake: esc.keepsake,
    nextSeed: camp.currentSeed,
  };
  state.screen = 'escape';
  state.phys.doorOpenProgress = 1;
  state.phys.dawnFactor = 1;
  sound.playDawnChord();
}
