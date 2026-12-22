// Unified mouse, wheel-drag, and keyboard input controller mapped to 1280x800 virtual space.

import { LAYOUT } from './config.js';
import {
  handleClick,
  handleDialPanelClick,
  hitTest,
  submitKeypad,
} from './interactions.js';
import {
  createGameState,
  requestHint,
  resolveDecision,
  setCaption,
  turnRoom,
} from './state.js';
import { sound } from './audio.js';

export function bindInput(canvas, getState, setState, getTransform) {
  let dragStartX = 0;
  let dragStartY = 0;
  let draggedWheel = false;

  function toVirtual(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const t = getTransform();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    return {
      x: (px - t.offsetX) / t.scale,
      y: (py - t.offsetY) / t.scale,
    };
  }

  function onPointerDown(ev) {
    const state = getState();
    if (state.isShotMode) return;
    sound.ensureContext();
    const pt = toVirtual(ev.clientX, ev.clientY);
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;
    state.pointer.down = true;
    dragStartX = pt.x;
    dragStartY = pt.y;
    draggedWheel = false;

    const hit = hitTest(state, pt.x, pt.y);
    if (hit && hit.zone === 'wheel' && (state.screen === 'play' || state.screen === 'dial')) {
      state.wheelDragActive = true;
      state.wheelDragStartAngle = Math.atan2(pt.y - LAYOUT.WHEEL.cy, pt.x - LAYOUT.WHEEL.cx);
      state.wheelDragPreviewDelta = 0;
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(ev.pointerId); } catch {}
    }
  }

  function onPointerMove(ev) {
    const state = getState();
    if (state.isShotMode) return;
    const pt = toVirtual(ev.clientX, ev.clientY);
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;

    if (state.wheelDragActive) {
      const curAng = Math.atan2(pt.y - LAYOUT.WHEEL.cy, pt.x - LAYOUT.WHEEL.cx);
      let delta = curAng - state.wheelDragStartAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      if (Math.abs(delta) > 0.14 || Math.hypot(pt.x - dragStartX, pt.y - dragStartY) > 10) {
        draggedWheel = true;
      }
      // Subtle live gimbal preview before committing a full 90° quarter turn!
      state.wheelDragPreviewDelta = Math.max(-0.55, Math.min(0.55, delta * 0.52));
      if (Math.abs(delta) >= 0.62) {
        const dir = delta > 0 ? 1 : -1;
        state.wheelDragStartAngle = curAng;
        state.wheelDragPreviewDelta = 0;
        turnRoom(state, dir, { viaWheel: true });
      }
      return;
    }

    const hit = hitTest(state, pt.x, pt.y);
    state.hoverId = hit ? hit.id : null;
    if (hit && hit.zone === 'wheel') canvas.style.cursor = 'grab';
    else if (hit && hit.zone !== 'dial_outside') canvas.style.cursor = 'pointer';
    else canvas.style.cursor = 'default';
  }

  function onPointerUp(ev) {
    const state = getState();
    if (state.isShotMode) return;
    const pt = toVirtual(ev.clientX, ev.clientY);
    state.pointer.down = false;

    if (state.wheelDragActive) {
      const preview = state.wheelDragPreviewDelta;
      state.wheelDragActive = false;
      state.wheelDragPreviewDelta = 0;
      canvas.style.cursor = 'grab';
      try { canvas.releasePointerCapture(ev.pointerId); } catch {}
      if (draggedWheel) {
        if (Math.abs(preview) >= 0.16) {
          turnRoom(state, preview > 0 ? 1 : -1, { viaWheel: true });
        }
        return;
      }
    }

    const hit = hitTest(state, pt.x, pt.y);
    const nextState = handleClick(state, hit, pt.x, pt.y);
    if (nextState) {
      setState(nextState);
    }
  }

  function onKeyDown(ev) {
    const state = getState();
    if (state.isShotMode) return;
    const key = ev.key;
    const lower = key.toLowerCase();

    if (lower === 'm') {
      const muted = sound.toggleMute();
      setCaption(state, muted ? 'Audio muted (press M to restore).' : 'Warm foley audio enabled.');
      return;
    }

    if (key === 'Escape') {
      if (state.screen === 'dial' || state.screen === 'atlas' || state.screen === 'pause') {
        state.screen = 'play';
        sound.playPaper();
      } else if (state.showClueCard) {
        state.showClueCard = false;
        sound.playPaper();
      }
      return;
    }

    if (lower === 'p') {
      if (state.screen === 'play' || state.screen === 'dial') state.screen = 'pause';
      else if (state.screen === 'pause') state.screen = 'play';
      sound.playKeyTap(2);
      return;
    }

    if (lower === 'a') {
      if (state.screen === 'atlas') state.screen = 'play';
      else if (state.screen === 'play' || state.screen === 'dial' || state.screen === 'escape') state.screen = 'atlas';
      sound.playPaper();
      return;
    }

    if (lower === 'r' && (state.screen === 'pause' || state.screen === 'out_of_oil' || state.screen === 'escape')) {
      setState(createGameState(state.seed, state.campaign));
      return;
    }

    // Room rotation shortcuts (Q/E or ArrowLeft/ArrowRight)
    if (state.screen === 'play' || state.screen === 'dial') {
      if (lower === 'q' || key === 'ArrowLeft') {
        ev.preventDefault();
        turnRoom(state, -1);
        return;
      }
      if (lower === 'e' || key === 'ArrowRight') {
        ev.preventDefault();
        turnRoom(state, 1);
        return;
      }
      if (lower === 'h') {
        requestHint(state);
        return;
      }
      if (lower === 'c') {
        state.showClueCard = !state.showClueCard;
        sound.playPaper();
        return;
      }
    }

    // Mid-game Decision Card shortcuts (1 / 2)
    if (state.screen === 'play' && state.decision.visible && !state.decision.resolved) {
      if (key === '1') {
        resolveDecision(state, 1);
        return;
      }
      if (key === '2') {
        resolveDecision(state, 2);
        return;
      }
    }

    // Direct keyboard entry when Keypad / Dial Close-Up Panel is open!
    if (state.screen === 'dial') {
      if (key >= '0' && key <= '9') {
        handleDialPanelClick(state, { key });
        return;
      }
      if (key === 'Backspace') {
        state.keypadInput = state.keypadInput.slice(0, -1);
        sound.playKeyTap(-1);
        return;
      }
      if (key === 'Enter') {
        submitKeypad(state);
        return;
      }
    }

    // Quick next room on Escape Debrief
    if (state.screen === 'escape' && (key === 'Enter' || key === ' ')) {
      const nextSeed = state.debrief ? state.debrief.nextSeed : state.seed + 1;
      setState(createGameState(nextSeed, state.campaign));
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
  };
}
