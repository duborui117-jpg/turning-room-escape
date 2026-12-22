// Deterministic ?shot= & ?seed= harness for automated 1280x800 screenshot capture
// and direct seed launching. Every shot state renders deterministically without interaction.

import { FEATS, KEEPSAKES } from './catalog.js';
import { createEmptyCampaign, createGameState } from './state.js';
import { normalizeSeed } from './random.js';

/** Parse ?shot= and ?seed= query parameters safely. */
export function parseLaunchParams() {
  try {
    const params = new URLSearchParams(window.location.search || '');
    const shot = (params.get('shot') || '').trim().toLowerCase();
    const rawSeed = params.get('seed');
    const seed = rawSeed ? normalizeSeed(rawSeed) : null;
    return { shot: shot || null, seed };
  } catch {
    return { shot: null, seed: null };
  }
}

/** Build a completely deterministic game state for a requested ?shot= key. */
export function buildShotState(shot, seed = 1) {
  const campaign = createEmptyCampaign();
  const state = createGameState(seed, campaign, { isShotMode: true });
  const esc = state.escape;

  if (shot === 'play') {
    // Shot 1: Room at 90 degrees mid-rotation effect with all gravity physics vividly visible,
    // Lock I unlocked (1/3), compact Decision Card at bottom-right, rich inventory, readable seed.
    state.screen = 'play';
    state.time = 42.6;
    state.oilLeft = 368;
    state.turns = 2;
    state.targetStep = 1;
    state.angle = Math.PI / 2;
    state.angularVel = 0;
    state.wheelAngle = state.angle * 2.5;
    state.visitedOrientations = { 0: true, 90: true };

    state.locks.key = true;
    state.inventory = ['cipher', 'lens', 'marble', 'treat', 'crank'];
    state.collected.lens = true;
    state.collected.marble = true;
    state.collected.treat = true;
    state.collected.crank = true;
    state.clues.books = true;
    state.clues.rug = true;

    // Gravity-shifted room physics fully expressed at 90°!
    state.phys.chandelierAngle = -Math.PI / 2 + 0.08;
    state.phys.waterAngle = -Math.PI / 2;
    state.phys.waterSlosh = 0.04;
    state.phys.aquariumKeyPos = 0.84;
    state.phys.bookSlide = 1;
    state.phys.hollowOpen = 1;
    state.phys.rugFlop = 0.96;
    state.phys.clockPendulum = -Math.PI / 2 + 0.12;
    state.phys.marbleInserted = true;
    state.phys.marbleNode = 1;
    state.phys.marblePos = { ...esc.maze.nodes[1] };
    state.phys.catPos = { x: 214, y: 124 };
    state.phys.catTarget = { x: 214, y: 124 };
    state.phys.catAnnoyed = 0.72;

    state.decision.visible = true;
    state.decision.resolved = false;
    state.plaqueTimer = 3.0;
    state.caption = 'Room turned to 90° — Loose books slide open, aquarium tilts level with the world, chandelier swings sideways.';
    return state;
  }

  if (shot === 'dial') {
    // Shot 2: Room inverted at 180° (ceiling inscription right-side-up!) with Keypad + Rotating Dial
    // close-up panel over the right edge and readable Observatory Clue Folio on the left.
    state.screen = 'dial';
    state.time = 88.2;
    state.oilLeft = 314;
    state.turns = 4;
    state.targetStep = 2;
    state.angle = Math.PI;
    state.angularVel = 0;
    state.wheelAngle = state.angle * 2.5;
    state.visitedOrientations = { 0: true, 90: true, 180: true };

    state.locks.key = true;
    state.keypadInput = esc.keypadCode.slice(0, 2);
    state.dialCurrent = [esc.dialTarget[0], esc.dialTarget[1], (esc.dialTarget[2] + 2) % 8];

    state.inventory = ['cipher', 'lens', 'crank', 'treat'];
    state.collected.lens = true;
    state.collected.crank = true;
    state.collected.treat = true;
    state.clues.books = true;
    state.clues.clock = true;
    state.clues.rug = true;
    state.clues.ceiling = true;
    state.clues.chart = true;
    state.showClueCard = true;

    state.phys.chandelierAngle = -Math.PI;
    state.phys.waterAngle = -Math.PI;
    state.phys.bookSlide = 0.85;
    state.phys.hollowOpen = 1;
    state.phys.rugFlop = 1;
    state.phys.catPos = { x: -158, y: -222 };
    state.caption = `Inverted at 180° — Match the Clue Folio digits (${esc.keypadCode}) and celestial symbols on Locks II & III.`;
    return state;
  }

  if (shot === 'atlas') {
    // Shot 3: 2,592-Room Atlas grid with richly illustrated brass observatory header and sample campaign seals.
    state.screen = 'atlas';
    state.time = 15.0;
    const sampleEscapes = [
      [1, 2480, 114, 7],
      [2, 2310, 136, 8],
      [4, 2610, 98, 6],
      [7, 2190, 152, 9],
      [11, 2540, 108, 7],
      [15, 2240, 141, 8],
    ];
    for (const [s, score, timeSec, turns] of sampleEscapes) {
      campaign.escapedSeeds[s] = { score, timeSec, turns };
      campaign.totalScore += score;
      campaign.keepsakes[KEEPSAKES[(s - 1) % KEEPSAKES.length].id] = true;
    }
    campaign.bestScore = 2610;
    campaign.streak = 6;
    for (let i = 0; i < 14; i++) {
      campaign.feats[FEATS[i].id] = true;
    }
    state.atlas.houseFilter = -1;
    state.atlas.page = 0;
    return state;
  }

  if (shot === 'escape') {
    // Shot 4: Escaped debrief ledger framed over the sunlit dawn observatory room with open oak door!
    state.screen = 'escape';
    state.time = 108.4;
    state.oilLeft = 286;
    state.turns = 6;
    state.hintsUsed = 0;
    state.targetStep = 0;
    state.angle = 0;
    state.angularVel = 0;

    state.locks.key = true;
    state.locks.keypad = true;
    state.locks.dial = true;
    state.phys.dawnFactor = 1;
    state.phys.doorOpenProgress = 1;
    state.phys.chandelierAngle = 0.03;
    state.phys.waterAngle = 0;
    state.phys.catPos = { x: -18, y: 202 };
    state.phys.catAnnoyed = 0;

    // Populate representative feats and keepsake for rich debrief display
    const awardedFeats = [FEATS[17], FEATS[22], FEATS[25]];
    state.newFeatsThisRun = awardedFeats;
    for (let i = 0; i < 9; i++) campaign.feats[FEATS[i].id] = true;
    for (const f of awardedFeats) campaign.feats[f.id] = true;
    for (let i = 0; i < 4; i++) campaign.keepsakes[KEEPSAKES[i].id] = true;
    campaign.escapedSeeds[state.seed] = { score: 2694, timeSec: 108, turns: 6 };
    campaign.streak = 3;
    campaign.bestScore = 2694;

    state.debrief = {
      baseScore: 1000,
      oilBonus: 1144,
      hintBonus: 300,
      turnBonus: 250,
      totalScore: 2694,
      elapsed: 108,
      oilSec: 286,
      turns: 6,
      hintsUsed: 0,
      keepsake: esc.keepsake,
      nextSeed: normalizeSeed(state.seed + 1),
    };
    return state;
  }

  return state;
}
