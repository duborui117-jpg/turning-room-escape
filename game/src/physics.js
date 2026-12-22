// Real-time room-rotation & world-gravity physics simulation.
// Drives gimbal spring rotation, swinging chandelier, world-level tilted aquarium water,
// sliding hollow book, flopping rug, clock pendulum, wall marble maze, bending flames,
// sideways-drifting dust motes, and annoyed relocating cat.

import { GAME_RULES } from './config.js';
import { getTargetDegrees, grantItem, setCaption, unlockFeat } from './state.js';
import { sound } from './audio.js';

/** Shortest signed angle difference (b - a) wrapped to [-PI, PI]. */
export function shortestAngleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Compute world-DOWN unit vector expressed in room-local coordinates.
 * When canvas draws the room rotated by +state.angle (CW):
 *   world_x = x * cos(a) - y * sin(a)
 *   world_y = x * sin(a) + y * cos(a)
 * So world-DOWN (0, +1) expressed in room-local coords is:
 *   gx = sin(a), gy = cos(a).
 * Verify:
 *   a = 0°   -> (0, +1)  down toward floor
 *   a = 90°  -> (+1, 0)  down toward right wall (which is now at the bottom!)
 *   a = 180° -> (0, -1)  down toward ceiling
 *   a = 270° -> (-1, 0)  down toward left wall
 */
export function getRoomGravity(angle) {
  return {
    gx: Math.sin(angle),
    gy: Math.cos(angle),
  };
}

/** Step all room physics by dt seconds. */
export function stepPhysics(state, dt) {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  state.time += clampedDt;

  // Countdown lamp oil during active play / dial close-up
  if ((state.screen === 'play' || state.screen === 'dial') && !state.isShotMode) {
    state.oilLeft = Math.max(0, state.oilLeft - clampedDt);
    if (state.oilLeft <= 0) {
      state.screen = 'out_of_oil';
      state.campaign.streak = 0;
      sound.playMismatch();
    }
  }

  if (state.plaqueTimer > 0) state.plaqueTimer = Math.max(0, state.plaqueTimer - clampedDt);
  if (state.captionTimer > 0) state.captionTimer = Math.max(0, state.captionTimer - clampedDt);
  if (state.toast) {
    state.toast.timer -= clampedDt;
    if (state.toast.timer <= 0) state.toast = null;
  }
  if (state.keypadFlash !== 0) {
    state.keypadFlash = Math.sign(state.keypadFlash) * Math.max(0, Math.abs(state.keypadFlash) - clampedDt * 2.2);
  }
  if (state.dialFlash !== 0) {
    state.dialFlash = Math.sign(state.dialFlash) * Math.max(0, Math.abs(state.dialFlash) - clampedDt * 2.2);
  }

  const phys = state.phys;

  // 1. Gimbal spring-damped rotation toward targetStep (or wheel preview drag)
  const targetRad = ((state.targetStep % 4 + 4) % 4) * (Math.PI / 2) + (state.wheelDragActive ? state.wheelDragPreviewDelta : 0);
  const diff = shortestAngleDiff(state.angle, targetRad);
  const prevVel = state.angularVel;
  const accel = diff * GAME_RULES.GIMBAL_STIFFNESS - state.angularVel * GAME_RULES.GIMBAL_DAMPING;
  state.angularVel += accel * clampedDt;
  state.angle += state.angularVel * clampedDt;

  // Subtle detent sound when settling tightly onto target
  if (!state.wheelDragActive && Math.abs(diff) < 0.012 && Math.abs(state.angularVel) < 0.06 && Math.abs(prevVel) >= 0.06) {
    state.angle = targetRad;
    state.angularVel = 0;
    sound.playDetent();
  }
  // Turning wheel rotates 2.5x faster than gimbal ring via pinion gear ratio
  state.wheelAngle = state.angle * 2.5;

  const { gx, gy } = getRoomGravity(state.angle);

  // 2. Brass chandelier pendulum: hangs toward world-DOWN!
  // In room-local coordinates, hanging straight toward world-DOWN means local angle = -state.angle.
  const desiredChandelier = -state.angle + Math.sin(state.time * 1.4) * 0.02;
  const chDiff = shortestAngleDiff(phys.chandelierAngle, desiredChandelier);
  phys.chandelierVel += (chDiff * 15 - phys.chandelierVel * 2.6) * clampedDt;
  phys.chandelierAngle += phys.chandelierVel * clampedDt;

  // 3. Aquarium water surface: ALWAYS level with WORLD (local tilt = -state.angle + slosh)
  const wDiff = shortestAngleDiff(phys.waterAngle, -state.angle);
  phys.waterVel += (wDiff * 28 - phys.waterVel * 4.2) * clampedDt;
  phys.waterAngle += phys.waterVel * clampedDt;
  phys.waterSlosh = Math.max(-0.28, Math.min(0.28, phys.waterVel * 0.08 + Math.sin(state.time * 2.6) * 0.02));

  // Aquarium floating/sinking brass key drifts along tank width based on horizontal gravity gx
  const buoyancySign = state.escape.aquariumKeyBuoyant ? 1 : -1;
  const targetKeyPos = Math.abs(gx) > 0.45
    ? (gx * buoyancySign > 0 ? 0.86 : 0.16)
    : 0.48 + Math.sin(state.time * 1.1) * 0.04;
  phys.aquariumKeyPos += (targetKeyPos - phys.aquariumKeyPos) * Math.min(1, clampedDt * 2.4);

  // 4. Loose books sliding along shelf rail & hollow book tipping open when room tilts sideways
  const slideTarget = gx > 0.35 ? 1 : (gx < -0.35 ? -0.35 : (phys.hollowOpen > 0.5 ? 0.85 : 0));
  phys.bookSlide += (slideTarget - phys.bookSlide) * Math.min(1, clampedDt * 3.8);
  if (Math.abs(gx) > 0.65 || gy < -0.5) {
    phys.hollowOpen = Math.min(1, phys.hollowOpen + clampedDt * 2.2);
  }

  // 5. Woven Persian rug corner flops back whenever rotated off 0°
  const rugTarget = (Math.abs(gx) > 0.4 || gy < -0.3) ? 1 : 0.08;
  phys.rugFlop += (rugTarget - phys.rugFlop) * Math.min(1, clampedDt * 3.2);

  // 6. Grandfather clock brass pendulum (swings toward world-down with gentle tick-tock)
  const clockDesired = -state.angle + Math.sin(state.time * 3.1) * 0.14;
  const cDiff = shortestAngleDiff(phys.clockPendulum, clockDesired);
  phys.clockPendulumVel += (cDiff * 18 - phys.clockPendulumVel * 3.4) * clampedDt;
  phys.clockPendulum += phys.clockPendulumVel * clampedDt;

  // 7. Wall-mounted Brass Marble Maze gravity physics
  stepMarbleMaze(state, gx, gy, clampedDt);

  // 8. Annoyed cat relocates to whichever ledge is currently horizontal/down!
  const deg = getTargetDegrees(state);
  let targetCat = { x: -18, y: 202 }; // 0°: curled on tufted leather armchair
  if (phys.catBlockingLadder && !phys.catFed) {
    targetCat = { x: -104, y: 12 }; // perched stubbornly across the rolling ladder!
  } else if (deg === 90) {
    targetCat = { x: 214, y: 124 }; // 90°: perched on side of walnut desk (now bottom-right floor!)
  } else if (deg === 180) {
    targetCat = { x: -158, y: -222 }; // 180°: indignantly sprawled on ceiling cornice beam
  } else if (deg === 270) {
    targetCat = { x: -178, y: 42 }; // 270°: balanced on top of bookcase ledge
  }
  phys.catTarget = targetCat;
  phys.catPos.x += (targetCat.x - phys.catPos.x) * Math.min(1, clampedDt * 4.5);
  phys.catPos.y += (targetCat.y - phys.catPos.y) * Math.min(1, clampedDt * 4.5);
  phys.catAnnoyed = Math.max(0, phys.catAnnoyed - clampedDt * 0.12);

  // 9. Oil spill animation if Decision 1 was chosen
  if (phys.oilSpilled && phys.oilSpillProgress < 1) {
    phys.oilSpillProgress = Math.min(1, phys.oilSpillProgress + clampedDt * 0.9);
  }

  // 10. Dust motes fall downward in WORLD space (= along (gx, gy) in room-local space!)
  for (let i = 0; i < phys.motes.length; i++) {
    const m = phys.motes[i];
    const drift = Math.sin(state.time * 1.2 + m.sway) * 6;
    m.x += (gx * m.speed + -gy * drift) * clampedDt;
    m.y += (gy * m.speed + gx * drift) * clampedDt;
    if (m.x > 258) m.x -= 516;
    if (m.x < -258) m.x += 516;
    if (m.y > 250) m.y -= 500;
    if (m.y < -250) m.y += 500;
  }

  // 11. Dawn glow & door opening transition
  const dawnTarget = state.screen === 'escape' ? 1 : 0;
  phys.dawnFactor += (dawnTarget - phys.dawnFactor) * Math.min(1, clampedDt * 2.5);
  phys.doorOpenProgress += (dawnTarget - phys.doorOpenProgress) * Math.min(1, clampedDt * 3.0);
}

/** Roll the glass marble through wall maze channels under current room gravity. */
function stepMarbleMaze(state, gx, gy, dt) {
  const phys = state.phys;
  const maze = state.escape.maze;
  if (!phys.marbleInserted) {
    const n0 = maze.nodes[0];
    phys.marblePos.x = n0.x;
    phys.marblePos.y = n0.y;
    return;
  }
  if (phys.marbleSolved) {
    const goal = maze.nodes[maze.goalNode];
    phys.marblePos.x = goal.x;
    phys.marblePos.y = goal.y;
    return;
  }

  if (phys.marbleTargetNode !== phys.marbleNode) {
    phys.marbleT = Math.min(1, phys.marbleT + dt * 2.6);
    const a = maze.nodes[phys.marbleNode];
    const b = maze.nodes[phys.marbleTargetNode];
    phys.marblePos.x = a.x + (b.x - a.x) * phys.marbleT;
    phys.marblePos.y = a.y + (b.y - a.y) * phys.marbleT;
    if (phys.marbleT >= 1) {
      phys.marbleNode = phys.marbleTargetNode;
      phys.marbleT = 0;
      sound.playKeyTap(phys.marbleNode);
      if (phys.marbleNode === maze.goalNode) {
        phys.marbleSolved = true;
        state.clues.maze = true;
        unlockFeat(state, 'marble_maestro');
        if (state.escape.keySource === 'maze' && !state.collected.vault_key) {
          grantItem(state, 'vault_key');
          setCaption(state, 'Click! The marble depresses the brass plate and springs out the Brass Vault Key!');
        } else {
          state.clues.books = true;
          state.clues.clock = true;
          setCaption(state, `Click! The marble triggers the brass plate, revealing the full 4-digit cipher: ${state.escape.keypadCode}!`);
        }
        sound.playBoltOpen();
      }
    }
    return;
  }

  // Find connected neighbor best aligned with gravity vector (gx, gy)
  const cur = maze.nodes[phys.marbleNode];
  let bestNeighbor = -1;
  let bestDot = 0.58; // require clear downward slope
  for (let i = 0; i < maze.edges.length; i++) {
    const [u, v] = maze.edges[i];
    const nextIdx = u === phys.marbleNode ? v : (v === phys.marbleNode ? u : -1);
    if (nextIdx === -1) continue;
    const nb = maze.nodes[nextIdx];
    const dx = nb.x - cur.x;
    const dy = nb.y - cur.y;
    const len = Math.hypot(dx, dy) || 1;
    const dot = (dx / len) * gx + (dy / len) * gy;
    if (dot > bestDot) {
      bestDot = dot;
      bestNeighbor = nextIdx;
    }
  }
  if (bestNeighbor !== -1) {
    phys.marbleTargetNode = bestNeighbor;
    phys.marbleT = 0;
  }
}
