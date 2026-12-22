// Entry point for The Turning Room — 2,592 escapes, rotate the room to escape it.
// Wires DPR-scaled 1280x800 Canvas 2D rendering, fixed-step physics, input, and ?shot= capture mode.

import { VIEW } from './config.js';
import { createGameState, getTargetDegrees, loadCampaign, countUnlockedLocks } from './state.js';
import { stepPhysics } from './physics.js';
import { drawRoomStage } from './render_room.js';
import { drawHud } from './render_hud.js';
import { drawOverlays } from './render_screens.js';
import { bindInput } from './input.js';
import { buildShotState, parseLaunchParams } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const launch = parseLaunchParams();
let state = launch.shot
  ? buildShotState(launch.shot, launch.seed || 1)
  : createGameState(launch.seed || loadCampaign().currentSeed || 1, loadCampaign());

const transform = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const vw = window.innerWidth || VIEW.W;
  const vh = window.innerHeight || VIEW.H;
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  const scale = Math.min(vw / VIEW.W, vh / VIEW.H);
  transform.scale = scale;
  transform.offsetX = (vw - VIEW.W * scale) / 2;
  transform.offsetY = (vh - VIEW.H * scale) / 2;
  transform.dpr = dpr;
}

function renderFrame() {
  const { scale, offsetX, offsetY, dpr } = transform;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Warm dark walnut letterbox margin if aspect differs from 16:10 (exact fit at 1280x800!)
  ctx.fillStyle = '#140d09';
  ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  // Clip cleanly to the 1280x800 virtual stage
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.W, VIEW.H);
  ctx.clip();

  // 1. Always render the illustrated observatory room behind everything (except full Atlas)
  if (state.screen !== 'atlas') {
    drawRoomStage(ctx, state);
  }
  // 2. Slim top bar, caption ribbon, decision card & slim bottom strip
  drawHud(ctx, state);
  // 3. Active secondary screen or close-up overlay (Clue Folio, Keypad+Dial, Atlas, Escape Debrief, Pause)
  drawOverlays(ctx, state);

  ctx.restore();
}

let lastAnnounced = '';
function syncAriaStatus() {
  if (!statusEl) return;
  const msg = `${state.escape.room.name} (${state.escape.codeId}), ${getTargetDegrees(state)} degrees, ${countUnlockedLocks(state)} of 3 locks unlocked. ${state.caption}`;
  if (msg !== lastAnnounced) {
    lastAnnounced = msg;
    statusEl.textContent = msg;
  }
}

resize();
window.addEventListener('resize', () => {
  resize();
  if (state.isShotMode) renderFrame();
});

bindInput(
  canvas,
  () => state,
  (next) => {
    state = next;
    syncAriaStatus();
  },
  () => transform,
);

// In deterministic ?shot= mode, render immediately without drifting timers or animation jitter!
if (state.isShotMode) {
  renderFrame();
  syncAriaStatus();
} else {
  let prevTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - prevTs) / 1000));
    prevTs = ts;
    stepPhysics(state, dt);
    renderFrame();
    syncAriaStatus();
    requestAnimationFrame(frame);
  }
  renderFrame();
  syncAriaStatus();
  requestAnimationFrame(frame);
}
