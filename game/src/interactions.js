// Unified hotspot hit-testing (with inverse rotation into gimbal room space)
// and full gameplay interaction logic for room objects, door locks, keypad, dial,
// decision card, inventory, atlas, and overlays.

import { GAME_RULES, LAYOUT } from './config.js';
import { HOUSES, ITEMS, SYMBOLS } from './catalog.js';
import {
  completeEscape,
  consumeItem,
  countUnlockedLocks,
  createGameState,
  getTargetDegrees,
  grantItem,
  requestHint,
  resolveDecision,
  setCaption,
  turnRoom,
  unlockFeat,
} from './state.js';
import { sound } from './audio.js';
import { normalizeSeed, seedToCoords, TOTAL_ESCAPES } from './random.js';

// Room-local interactive regions (centered at 0,0 inside the rotating gimbal chamber)
export const ROOM_HOTSPOTS = [
  { id: 'ceiling', label: 'Gold-Leaf Ceiling Inscription', x: -200, y: -272, w: 400, h: 42 },
  { id: 'window', label: 'Arched Observatory Window', x: -76, y: -228, w: 152, h: 164 },
  { id: 'hollow_book', label: 'Hollow Folio on Bookshelf', x: -254, y: -162, w: 162, h: 52 },
  { id: 'books_acrostic', label: 'Floor-to-Ceiling Bookshelves', x: -254, y: -226, w: 164, h: 274 },
  { id: 'pigeonholes', label: 'Pigeonholes & Apothecary Jars', x: 90, y: -226, w: 168, h: 138 },
  { id: 'drawers', label: 'Apothecary Drawers', x: 90, y: -88, w: 168, h: 70 },
  { id: 'constellation', label: 'Constellation Star Chart', x: -72, y: -52, w: 144, h: 96 },
  { id: 'aquarium', label: 'Glass Aquarium Tank', x: -68, y: 54, w: 136, h: 96 },
  { id: 'marble_maze', label: 'Brass Wall Marble Maze', x: 92, y: -12, w: 162, h: 116 },
  { id: 'clock', label: 'Grandfather Clock', x: -256, y: 56, w: 72, h: 188 },
  { id: 'fireplace', label: 'Observatory Hearth', x: -178, y: 80, w: 98, h: 164 },
  { id: 'desk', label: 'Walnut Desk & Banker’s Lamp', x: 84, y: 122, w: 170, h: 122 },
  { id: 'ladder', label: 'Rolling Library Ladder', x: -116, y: -170, w: 30, h: 390 },
  { id: 'rug', label: 'Woven Persian Rug', x: -174, y: 234, w: 348, h: 34 },
  { id: 'cat', label: 'Observatory Cat', dynamic: true, r: 28 },
];

/** Transform screen virtual coords (1280x800) into rotating room-local coords. */
export function screenToRoomLocal(sx, sy, state) {
  const dx = sx - LAYOUT.GIMBAL.cx;
  const dy = sy - LAYOUT.GIMBAL.cy;
  const c = Math.cos(-state.angle);
  const s = Math.sin(-state.angle);
  return {
    x: dx * c - dy * s,
    y: dx * s + dy * c,
    distFromCenter: Math.hypot(dx, dy),
  };
}

/** Point-in-rect helper. */
export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Hit-test top bar, bottom strip, overlays, door, wheel, and room props. */
export function hitTest(state, x, y) {
  // 1. Top bar buttons (always clickable)
  for (const [key, rect] of Object.entries(LAYOUT.TOP_BUTTONS)) {
    if (inRect(x, y, rect)) return { zone: 'top', id: key, label: rect.label };
  }

  // 2. Full-screen or modal overlays
  if (state.screen === 'atlas') {
    return hitTestAtlas(state, x, y);
  }
  if (state.screen === 'escape') {
    return hitTestEscape(x, y);
  }
  if (state.screen === 'pause' || state.screen === 'out_of_oil') {
    return hitTestPause(state, x, y);
  }

  // 3. Dial + Keypad Close-Up Panel (overlaid over right edge)
  if (state.screen === 'dial') {
    const dialHit = hitTestDialPanel(state, x, y);
    if (dialHit) return dialHit;
    // Clicking outside panel closes it back to play unless clicking bottom inventory or wheel
    if (inRect(x, y, LAYOUT.CLUE_CARD)) return { zone: 'clue_card', id: 'clue_card', label: 'Clue Folio' };
  }

  // 4. Bottom strip inventory slots
  const inv = LAYOUT.INVENTORY;
  for (let i = 0; i < inv.count; i++) {
    const sx = inv.x + i * (inv.slotW + inv.gap);
    if (x >= sx && x <= sx + inv.slotW && y >= inv.y && y <= inv.y + inv.slotH) {
      const itemId = state.inventory[i] || null;
      return { zone: 'inventory', id: itemId || `slot_${i}`, index: i, label: itemId ? ITEMS[itemId].name : 'Empty Slot' };
    }
  }

  // 5. Compact Decision Card (bottom-right above inventory)
  if (state.screen === 'play' && state.decision.visible && !state.decision.resolved) {
    const dc = LAYOUT.DECISION_CARD;
    if (inRect(x, y, dc)) {
      const opt1 = { x: dc.x + 10, y: dc.y + 34, w: dc.w - 20, h: 44 };
      const opt2 = { x: dc.x + 10, y: dc.y + 84, w: dc.w - 20, h: 44 };
      if (inRect(x, y, opt1)) return { zone: 'decision', id: 'choice_1', choice: 1, label: 'Turn past vertical fast' };
      if (inRect(x, y, opt2)) return { zone: 'decision', id: 'choice_2', choice: 2, label: 'Creep one notch' };
      return { zone: 'decision', id: 'card', label: 'Decision Card' };
    }
  }

  // 6. Clue Folio floating card (when toggled in play mode)
  if (state.screen === 'play' && state.showClueCard && inRect(x, y, LAYOUT.CLUE_CARD)) {
    const closeBtn = { x: LAYOUT.CLUE_CARD.x + LAYOUT.CLUE_CARD.w - 30, y: LAYOUT.CLUE_CARD.y + 8, w: 22, h: 22 };
    if (inRect(x, y, closeBtn)) return { zone: 'clue_card', id: 'close_clue', label: 'Close Clue Folio' };
    return { zone: 'clue_card', id: 'clue_card', label: 'Clue Folio' };
  }

  // 7. Great Brass Turning Wheel (bottom-left)
  const wh = LAYOUT.WHEEL;
  if (Math.hypot(x - wh.cx, y - wh.cy) <= wh.r + 12) {
    return { zone: 'wheel', id: 'wheel', label: 'Great Brass Turning Wheel (Drag or Click Left/Right)' };
  }

  // 8. Foreground Vault Door & 3 Locks (right edge)
  if (state.screen === 'play') {
    for (const lock of LAYOUT.DOOR.locks) {
      const r = { x: lock.cx - lock.w / 2, y: lock.cy - lock.h / 2, w: lock.w, h: lock.h };
      if (inRect(x, y, r)) return { zone: 'door', id: `lock_${lock.id}`, lockId: lock.id, label: lock.label };
    }
    const dh = LAYOUT.DOOR.handle;
    if (Math.hypot(x - dh.cx, y - dh.cy) <= dh.r + 10) {
      return { zone: 'door', id: 'door_handle', label: 'Brass Escape Door Handle' };
    }
  }

  // 9. Rotating Room Interior Hotspots
  const local = screenToRoomLocal(x, y, state);
  if (local.distFromCenter <= LAYOUT.GIMBAL.innerR - 4) {
    // Check cat first (small foreground target)
    const cat = state.phys.catPos;
    if (Math.hypot(local.x - cat.x, local.y - cat.y) <= 28) {
      return { zone: 'room', id: 'cat', label: `${state.escape.house.catName} the Observatory Cat` };
    }
    // Check specific smaller props before broad shelves
    const orderedIds = [
      'ceiling', 'hollow_book', 'constellation', 'aquarium', 'marble_maze',
      'clock', 'fireplace', 'desk', 'rug', 'pigeonholes', 'drawers',
      'window', 'ladder', 'books_acrostic',
    ];
    for (const hid of orderedIds) {
      const h = ROOM_HOTSPOTS.find((item) => item.id === hid);
      if (!h || h.dynamic) continue;
      if (inRect(local.x, local.y, h)) {
        return { zone: 'room', id: h.id, label: h.label };
      }
    }
  }

  // 10. If in dial screen and clicked outside the dial panel, return outside marker
  if (state.screen === 'dial') {
    return { zone: 'dial_outside', id: 'close_dial', label: 'Return to Room' };
  }

  return null;
}

function hitTestDialPanel(state, x, y) {
  const p = LAYOUT.DIAL_PANEL;
  if (!inRect(x, y, p)) return null;

  // Close button
  if (inRect(x, y, { x: p.x + p.w - 36, y: p.y + 10, w: 26, h: 26 })) {
    return { zone: 'dial_ui', id: 'close', label: 'Close Mechanism' };
  }
  // Quick-rotate buttons on the panel header so player can align angles smoothly
  if (inRect(x, y, { x: p.x + 18, y: p.y + 48, w: 72, h: 26 })) {
    return { zone: 'dial_ui', id: 'turn_ccw', label: 'Turn Room -90°' };
  }
  if (inRect(x, y, { x: p.x + 98, y: p.y + 48, w: 72, h: 26 })) {
    return { zone: 'dial_ui', id: 'turn_cw', label: 'Turn Room +90°' };
  }

  // Left half of panel: 4-Digit Mechanical Keypad (x: p.x + 18..p.x + 258)
  const kx = p.x + 24;
  const ky = p.y + 196;
  const bw = 66;
  const bh = 52;
  const gap = 8;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];
  for (let i = 0; i < keys.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const rx = kx + col * (bw + gap);
    const ry = ky + row * (bh + gap);
    if (inRect(x, y, { x: rx, y: ry, w: bw, h: bh })) {
      return { zone: 'dial_ui', id: `key_${keys[i]}`, key: keys[i], label: `Keypad ${keys[i]}` };
    }
  }

  // Right half of panel: Rotating Celestial Symbol Dial Ring (center at p.x + 416, p.y + 304)
  const dcx = p.x + 416;
  const dcy = p.y + 306;
  // 3 ring stepper pairs below the dial for exact intuitive control
  for (let ring = 0; ring < 3; ring++) {
    const ry = p.y + 448 + ring * 38;
    if (inRect(x, y, { x: p.x + 286, y: ry, w: 34, h: 30 })) {
      return { zone: 'dial_ui', id: `ring_${ring}_prev`, ring, delta: -1, label: `Rotate Ring ${ring + 1} Left` };
    }
    if (inRect(x, y, { x: p.x + 510, y: ry, w: 34, h: 30 })) {
      return { zone: 'dial_ui', id: `ring_${ring}_next`, ring, delta: 1, label: `Rotate Ring ${ring + 1} Right` };
    }
  }
  // Engage dial lever button
  if (inRect(x, y, { x: p.x + 286, y: p.y + 568, w: 258, h: 42 })) {
    return { zone: 'dial_ui', id: 'dial_engage', label: 'Engage Celestial Dial' };
  }
  // Clicking directly on the concentric dial rings rotates outer/middle/inner ring!
  const dist = Math.hypot(x - dcx, y - dcy);
  if (dist <= 116) {
    const ring = dist > 80 ? 0 : (dist > 48 ? 1 : 2);
    return { zone: 'dial_ui', id: `ring_${ring}_next`, ring, delta: 1, label: `Turn Celestial Ring ${ring + 1}` };
  }

  return { zone: 'dial_ui', id: 'panel', label: 'Lock Mechanism Panel' };
}

function hitTestAtlas(state, x, y) {
  // Back to room button
  if (inRect(x, y, { x: 1126, y: 66, w: 126, h: 34 })) {
    return { zone: 'atlas', id: 'close_atlas', label: 'Return to Room' };
  }
  // House filter tabs (All + 8 Houses)
  const tabY = 172;
  if (inRect(x, y, { x: 32, y: tabY, w: 88, h: 30 })) {
    return { zone: 'atlas', id: 'filter_-1', house: -1, label: 'All 2,592 Escapes' };
  }
  for (let h = 0; h < HOUSES.length; h++) {
    const tx = 128 + h * 138;
    if (inRect(x, y, { x: tx, y: tabY, w: 130, h: 30 })) {
      return { zone: 'atlas', id: `filter_${h}`, house: h, label: HOUSES[h].name };
    }
  }
  // Room cards grid (6 cols x 3 rows = 18 per page)
  const seeds = getAtlasPageSeeds(state);
  const startX = 32;
  const startY = 216;
  const cardW = 194;
  const cardH = 148;
  const gapX = 10;
  const gapY = 12;
  for (let i = 0; i < seeds.length; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const rx = startX + col * (cardW + gapX);
    const ry = startY + row * (cardH + gapY);
    if (inRect(x, y, { x: rx, y: ry, w: cardW, h: cardH })) {
      return { zone: 'atlas', id: `seed_${seeds[i]}`, seed: seeds[i], label: `Enter Room #${seeds[i]}` };
    }
  }
  // Pagination
  if (inRect(x, y, { x: 486, y: 706, w: 112, h: 34 })) return { zone: 'atlas', id: 'prev_page', label: 'Previous Page' };
  if (inRect(x, y, { x: 682, y: 706, w: 112, h: 34 })) return { zone: 'atlas', id: 'next_page', label: 'Next Page' };
  if (inRect(x, y, { x: 830, y: 706, w: 150, h: 34 })) return { zone: 'atlas', id: 'random_seed', label: 'Random Unsolved' };
  return null;
}

function hitTestEscape(x, y) {
  if (inRect(x, y, { x: 382, y: 616, w: 184, h: 44 })) return { zone: 'escape', id: 'next_room', label: 'Next Room in Campaign' };
  if (inRect(x, y, { x: 582, y: 616, w: 154, h: 44 })) return { zone: 'escape', id: 'open_atlas', label: 'Open 2,592 Atlas' };
  if (inRect(x, y, { x: 752, y: 616, w: 146, h: 44 })) return { zone: 'escape', id: 'replay_seed', label: 'Replay Seed' };
  return null;
}

function hitTestPause(state, x, y) {
  if (state.screen === 'pause' && inRect(x, y, { x: 468, y: 452, w: 160, h: 42 })) {
    return { zone: 'pause', id: 'resume', label: 'Resume' };
  }
  if (inRect(x, y, { x: 644, y: 452, w: 168, h: 42 })) {
    return { zone: 'pause', id: 'restart', label: 'Restart Room' };
  }
  if (inRect(x, y, { x: 528, y: 506, w: 224, h: 38 })) {
    return { zone: 'pause', id: 'open_atlas', label: 'Open 2,592-Room Atlas' };
  }
  return null;
}

/** Return the list of seeds for the current Atlas house filter and page. */
export function getAtlasPageSeeds(state) {
  const { houseFilter, page, pageSize } = state.atlas;
  const startIdx = page * pageSize;
  const out = [];
  if (houseFilter < 0) {
    for (let i = 0; i < pageSize; i++) {
      const s = startIdx + i + 1;
      if (s <= TOTAL_ESCAPES) out.push(s);
    }
    return out;
  }
  let matched = 0;
  for (let s = 1; s <= TOTAL_ESCAPES; s++) {
    if (seedToCoords(s).houseIdx === houseFilter) {
      if (matched >= startIdx && out.length < pageSize) out.push(s);
      matched++;
      if (out.length >= pageSize) break;
    }
  }
  return out;
}

export function getAtlasTotalPages(state) {
  const total = state.atlas.houseFilter < 0 ? TOTAL_ESCAPES : TOTAL_ESCAPES / HOUSES.length;
  return Math.max(1, Math.ceil(total / state.atlas.pageSize));
}

/** Handle a resolved click hit. Returns a replacement game state if seed changed, else null. */
export function handleClick(state, hit, x) {
  if (!hit) return null;

  // Top bar actions
  if (hit.zone === 'top') {
    if (hit.id === 'atlas') {
      state.screen = state.screen === 'atlas' ? 'play' : 'atlas';
      sound.playPaper();
    } else if (hit.id === 'hint') {
      requestHint(state);
    } else if (hit.id === 'pause') {
      if (state.screen === 'play' || state.screen === 'dial') state.screen = 'pause';
      else if (state.screen === 'pause') state.screen = 'play';
      sound.playKeyTap(2);
    } else if (hit.id === 'mute') {
      const muted = sound.toggleMute();
      setCaption(state, muted ? 'Audio muted (press M to restore).' : 'Warm foley audio enabled.');
    }
    return null;
  }

  // Atlas interactions
  if (hit.zone === 'atlas') {
    if (hit.id === 'close_atlas') {
      state.screen = 'play';
      sound.playPaper();
    } else if (hit.id.startsWith('filter_')) {
      state.atlas.houseFilter = hit.house;
      state.atlas.page = 0;
      sound.playKeyTap(1);
    } else if (hit.id === 'prev_page') {
      state.atlas.page = Math.max(0, state.atlas.page - 1);
      sound.playPaper();
    } else if (hit.id === 'next_page') {
      state.atlas.page = Math.min(getAtlasTotalPages(state) - 1, state.atlas.page + 1);
      sound.playPaper();
    } else if (hit.id === 'random_seed') {
      const pick = normalizeSeed(1 + Math.floor((state.time * 97 + state.seed * 31) % TOTAL_ESCAPES));
      const next = createGameState(pick, state.campaign);
      unlockFeat(next, 'atlas_explorer');
      sound.playChime(true);
      return next;
    } else if (hit.seed) {
      const next = createGameState(hit.seed, state.campaign);
      unlockFeat(next, 'atlas_explorer');
      sound.playChime(true);
      return next;
    }
    return null;
  }

  // Escape debrief buttons
  if (hit.zone === 'escape') {
    if (hit.id === 'next_room') {
      const nextSeed = state.debrief ? state.debrief.nextSeed : normalizeSeed(state.seed + 1);
      sound.playChime(true);
      return createGameState(nextSeed, state.campaign);
    }
    if (hit.id === 'open_atlas') {
      state.screen = 'atlas';
      sound.playPaper();
    } else if (hit.id === 'replay_seed') {
      sound.playKeyTap(0);
      return createGameState(state.seed, state.campaign);
    }
    return null;
  }

  // Pause / out-of-oil buttons
  if (hit.zone === 'pause') {
    if (hit.id === 'resume') {
      state.screen = 'play';
      sound.playKeyTap(2);
    } else if (hit.id === 'restart') {
      sound.playKeyTap(0);
      return createGameState(state.seed, state.campaign);
    } else if (hit.id === 'open_atlas') {
      state.screen = 'atlas';
      sound.playPaper();
    }
    return null;
  }

  // Decision Card choices
  if (hit.zone === 'decision') {
    if (hit.choice === 1 || hit.choice === 2) {
      resolveDecision(state, hit.choice);
    }
    return null;
  }

  // Clue Folio close
  if (hit.zone === 'clue_card') {
    if (hit.id === 'close_clue') {
      state.showClueCard = false;
      sound.playPaper();
    }
    return null;
  }

  // Dial + Keypad panel UI
  if (hit.zone === 'dial_outside') {
    state.screen = 'play';
    sound.playPaper();
    return null;
  }
  if (hit.zone === 'dial_ui') {
    handleDialPanelClick(state, hit);
    return null;
  }

  // Inventory slots
  if (hit.zone === 'inventory') {
    const itemId = state.inventory[hit.index];
    if (!itemId) return null;
    if (itemId === 'cipher') {
      state.showClueCard = !state.showClueCard;
      sound.playPaper();
      setCaption(state, state.showClueCard ? 'Clue Folio opened — review gathered numbers and ceiling verses.' : 'Clue Folio tucked away.');
      return null;
    }
    if (itemId === 'oil_flask') {
      state.oilLeft = Math.min(GAME_RULES.INITIAL_OIL_SECONDS, state.oilLeft + GAME_RULES.OIL_FLASK_BONUS);
      consumeItem(state, 'oil_flask');
      unlockFeat(state, 'oil_saver');
      sound.playChime(true);
      setCaption(state, `Refilled the banker’s lamp (+${GAME_RULES.OIL_FLASK_BONUS}s of warm oil).`);
      return null;
    }
    state.selectedItem = state.selectedItem === itemId ? null : itemId;
    sound.playKeyTap(1);
    setCaption(state, state.selectedItem ? `Holding ${ITEMS[itemId].name}: ${ITEMS[itemId].desc}` : 'Item returned to satchel.');
    return null;
  }

  // Great Turning Wheel click (when not dragged)
  if (hit.zone === 'wheel') {
    const dir = x >= LAYOUT.WHEEL.cx ? 1 : -1;
    turnRoom(state, dir, { viaWheel: true });
    return null;
  }

  // Foreground Door Locks & Handle
  if (hit.zone === 'door') {
    handleDoorClick(state, hit.id);
    return null;
  }

  // Rotating Room Interior Props
  if (hit.zone === 'room') {
    handleRoomPropClick(state, hit.id);
  }
  return null;
}

function handleDoorClick(state, id) {
  const deg = getTargetDegrees(state);
  const esc = state.escape;

  if (id === 'lock_key') {
    if (state.locks.key) {
      setCaption(state, 'Lock I (Brass Vault Bolt) is already disengaged.');
      return;
    }
    if (deg !== esc.lockAngles.key) {
      sound.playMismatch();
      setCaption(state, `Lock I gear coupling is misaligned! Rotate the room to ${esc.lockAngles.key}° first (currently ${deg}°).`);
      return;
    }
    if (state.inventory.includes('vault_key')) {
      state.locks.key = true;
      consumeItem(state, 'vault_key');
      sound.playBoltOpen();
      unlockFeat(state, 'first_lock');
      setCaption(state, `Lock I unlocked at ${deg}°! The heavy brass bolt slides clear (${countUnlockedLocks(state)}/3).`);
    } else {
      sound.playMismatch();
      setCaption(state, `Lock I is aligned at ${deg}°, but requires the Brass Vault Key.`);
    }
    return;
  }

  if (id === 'lock_keypad' || id === 'lock_dial') {
    state.screen = 'dial';
    state.showClueCard = true;
    sound.playPaper();
    setCaption(state, `Inspecting Locks II & III — Lock II aligns at ${esc.lockAngles.keypad}°, Lock III aligns at ${esc.lockAngles.dial}°.`);
    return;
  }

  if (id === 'door_handle') {
    if (countUnlockedLocks(state) >= 3) {
      completeEscape(state);
    } else {
      sound.playMismatch();
      setCaption(state, `The great oak door stays fast — ${3 - countUnlockedLocks(state)} lock${countUnlockedLocks(state) === 2 ? '' : 's'} remain engaged.`);
    }
  }
}

export function handleDialPanelClick(state, hit) {
  const deg = getTargetDegrees(state);
  const esc = state.escape;

  if (hit.id === 'close') {
    state.screen = 'play';
    sound.playPaper();
    return;
  }
  if (hit.id === 'turn_ccw') {
    turnRoom(state, -1);
    return;
  }
  if (hit.id === 'turn_cw') {
    turnRoom(state, 1);
    return;
  }

  // Keypad keys
  if (hit.key) {
    if (state.locks.keypad) {
      setCaption(state, 'Lock II (4-Digit Keypad) is already unlocked.');
      return;
    }
    if (hit.key === 'CLR') {
      state.keypadInput = '';
      sound.playKeyTap(-1);
    } else if (hit.key === 'OK') {
      submitKeypad(state);
    } else if (state.keypadInput.length < 4) {
      state.keypadInput += hit.key;
      sound.playKeyTap(Number(hit.key));
      if (state.keypadInput.length === 4) {
        submitKeypad(state);
      }
    }
    return;
  }

  // Celestial Dial ring steppers
  if (typeof hit.ring === 'number') {
    if (state.locks.dial) {
      setCaption(state, 'Lock III (Celestial Dial) is already aligned and disengaged.');
      return;
    }
    state.dialCurrent[hit.ring] = (state.dialCurrent[hit.ring] + hit.delta + SYMBOLS.length) % SYMBOLS.length;
    sound.playKeyTap(hit.ring * 2 + 1);
    return;
  }

  if (hit.id === 'dial_engage') {
    if (state.locks.dial) {
      setCaption(state, 'Lock III is already open.');
      return;
    }
    if (deg !== esc.lockAngles.dial) {
      state.dialFlash = -1;
      sound.playMismatch();
      setCaption(state, `Celestial Dial gear tooth disengaged! Rotate room to ${esc.lockAngles.dial}° (currently ${deg}°).`);
      return;
    }
    const ok = state.dialCurrent.every((val, i) => val === esc.dialTarget[i]);
    if (ok) {
      state.locks.dial = true;
      state.dialFlash = 1;
      sound.playBoltOpen();
      unlockFeat(state, 'first_lock');
      unlockFeat(state, 'dial_savant');
      setCaption(state, `Lock III celestial rings chime in harmony at ${deg}°! (${countUnlockedLocks(state)}/3 locks open)`);
      if (countUnlockedLocks(state) >= 3) {
        state.screen = 'play';
        setCaption(state, 'All 3 locks disengaged! Click the glowing brass door handle to step into the dawn!');
      }
    } else {
      state.dialFlash = -1;
      sound.playMismatch();
      setCaption(state, 'The brass ring resists — check the 180° ceiling inscription and star chart for the 3 glyphs.');
    }
  }
}

export function submitKeypad(state) {
  const deg = getTargetDegrees(state);
  const esc = state.escape;
  if (state.locks.keypad) return;
  if (deg !== esc.lockAngles.keypad) {
    state.keypadFlash = -1;
    sound.playMismatch();
    setCaption(state, `Keypad tumbler disengaged! Turn the room to ${esc.lockAngles.keypad}° (currently ${deg}°) before submitting.`);
    return;
  }
  if (state.keypadInput === esc.keypadCode) {
    state.locks.keypad = true;
    state.keypadFlash = 1;
    sound.playBoltOpen();
    unlockFeat(state, 'first_lock');
    if (state.keypadWrongAttempts === 0) unlockFeat(state, 'keypad_ace');
    setCaption(state, `Code ${esc.keypadCode} accepted at ${deg}°! Lock II slides open (${countUnlockedLocks(state)}/3).`);
    if (countUnlockedLocks(state) >= 3) {
      state.screen = 'play';
      setCaption(state, 'All 3 locks disengaged! Click the glowing brass door handle to escape into dawn!');
    }
  } else {
    state.keypadWrongAttempts += 1;
    state.keypadFlash = -1;
    state.keypadInput = '';
    sound.playMismatch();
    setCaption(state, 'Incorrect 4-digit cipher — inspect the gilt shelf spines and grandfather clock face.');
  }
}

function handleRoomPropClick(state, id) {
  const deg = getTargetDegrees(state);
  const esc = state.escape;
  const phys = state.phys;

  if (id === 'ceiling') {
    if (deg === 180) {
      state.clues.ceiling = true;
      unlockFeat(state, 'inverted_scholar');
      sound.playChime(false);
      setCaption(state, `Ceiling Inscription (180°): "${esc.ceilingInscription}" — recorded in your Clue Folio!`);
    } else {
      sound.playPaper();
      setCaption(state, `Gold-leaf ceiling text is upside-down at ${deg}°. Invert the room to 180° to read it clearly.`);
    }
    return;
  }

  if (id === 'hollow_book') {
    if (phys.hollowOpen >= 0.45 || deg === 90 || deg === 270) {
      unlockFeat(state, 'hollow_finder');
      if (esc.keySource === 'hollow_book' && !state.collected.vault_key) {
        grantItem(state, 'vault_key');
        setCaption(state, 'The slid-open hollow folio drops the Brass Vault Key straight into your hand!');
      } else if (!state.collected.marble) {
        grantItem(state, 'marble');
        setCaption(state, 'Inside the tipped hollow folio rests a heavy cobalt Glass Marble — fits the wall maze!');
      } else {
        state.clues.books = true;
        setCaption(state, `Inside the hollow folio margin: acrostic "${esc.clueSet.acrostic}" and gilt digits ${esc.digits[0]}-${esc.digits[1]}.`);
      }
    } else {
      sound.playKeyTap(0);
      setCaption(state, 'A red-bound folio feels loose on shelf 2 — rotate the room to 90° so gravity slides it open.');
    }
    return;
  }

  if (id === 'books_acrostic') {
    state.clues.books = true;
    sound.playPaper();
    setCaption(state, `Gilded spines spell "${esc.clueSet.acrostic}" and two embossed volumes shine with digits ${esc.digits[0]} and ${esc.digits[1]}.`);
    return;
  }

  if (id === 'aquarium') {
    if (deg === 90 || deg === 270 || phys.aquariumKeyPos >= 0.72) {
      if (esc.keySource === 'aquarium' && !state.collected.vault_key) {
        if (phys.catBlockingLadder && !phys.catFed && deg === 90) {
          sound.playCatChirp(false);
          setCaption(state, `${esc.house.catName} sits right across the ladder bridge! Give a Sardine Treat from the apothecary jar.`);
          return;
        }
        grantItem(state, 'vault_key');
        unlockFeat(state, 'tidal_hand');
        setCaption(state, 'The tilted waterline carried the Brass Vault Key right to the glass corner — collected!');
      } else if (!state.collected.marble) {
        grantItem(state, 'marble');
        unlockFeat(state, 'tidal_hand');
        setCaption(state, 'At the tilted waterline corner you fish out a gleaming Glass Marble for the wall maze!');
      } else {
        sound.playKeyTap(3);
        setCaption(state, 'The aquarium water holds strictly level with the outside world while small bubbles rise straight up.');
      }
    } else {
      sound.playKeyTap(2);
      setCaption(state, 'A brass glint rests out of reach inside the aquarium — turn to 90° or 270° to tilt the water level!');
    }
    return;
  }

  if (id === 'marble_maze') {
    if (!phys.marbleInserted) {
      if (state.inventory.includes('marble')) {
        consumeItem(state, 'marble');
        phys.marbleInserted = true;
        sound.playChime(false);
        setCaption(state, `Glass Marble dropped into the wall maze! Rotate the room to guide it to the brass plate (${esc.maze.hintSeq}).`);
      } else {
        sound.playKeyTap(1);
        setCaption(state, 'Brass wall labyrinth with a spring-loaded pressure plate — needs a Glass Marble from the desk or hollow book.');
      }
    } else if (phys.marbleSolved) {
      setCaption(state, 'The Glass Marble rests firmly on the brass pressure plate, holding the hidden latch open.');
    } else {
      setCaption(state, `The marble obeys room gravity — turn the gimbal to guide it along the brass channels (${esc.maze.hintSeq}).`);
    }
    return;
  }

  if (id === 'desk') {
    if (!state.collected.lens) {
      grantItem(state, 'lens');
      setCaption(state, 'Collected the Crystal Lens from the walnut desk — ideal for studying the Constellation Chart!');
    } else if (!state.collected.marble) {
      grantItem(state, 'marble');
      setCaption(state, 'You find a cobalt Glass Marble tucked in the desk pen-tray — fits the brass wall maze!');
    } else {
      sound.playPaper();
      setCaption(state, `Banker’s lamp casts a warm emerald pool (${Math.ceil(state.oilLeft)}s oil left). Desk note: "Read the ceiling at 180°."`);
    }
    return;
  }

  if (id === 'constellation') {
    state.clues.chart = true;
    const syms = esc.dialSymbols.map((s) => s.name).join(' · ');
    if (state.inventory.includes('lens') || state.selectedItem === 'lens') {
      unlockFeat(state, 'lens_bearer');
      sound.playChime(true);
      setCaption(state, `Through the Crystal Lens, ${esc.constellation.name} highlights 3 gilded dial glyphs: ${syms}!`);
    } else {
      sound.playPaper();
      setCaption(state, `Star Chart (${esc.constellation.name}) shows faint markings for ${esc.dialSymbols[0].name} — find the Crystal Lens on the desk for all 3.`);
    }
    return;
  }

  if (id === 'clock') {
    state.clues.clock = true;
    unlockFeat(state, 'clock_listener');
    sound.playChime(false);
    setCaption(state, `Grandfather clock pendulum swings toward true down; stopped brass pointers mark digits ${esc.digits[2]} and ${esc.digits[3]}!`);
    return;
  }

  if (id === 'rug') {
    if (phys.rugFlop >= 0.4 || deg !== 0) {
      state.clues.rug = true;
      unlockFeat(state, 'rug_inspector');
      if (!state.collected.crank) {
        grantItem(state, 'crank');
        unlockFeat(state, 'crank_fitted');
        setCaption(state, `Beneath the flopped rug: a Brass Crank and floor plate stamped "${esc.digits[1]}-${esc.digits[2]}"!`);
      } else {
        setCaption(state, `Engraved brass floor plate under the flopped rug confirms middle cipher digits "${esc.digits[1]}-${esc.digits[2]}".`);
      }
    } else {
      sound.playPaper();
      setCaption(state, 'The Persian rug’s right corner is unbolted — turn the room so gravity flops it open!');
    }
    return;
  }

  if (id === 'pigeonholes') {
    if (!state.collected.treat) {
      grantItem(state, 'treat');
      setCaption(state, `Collected a Sardine Treat from the labeled apothecary jar — ${esc.house.catName} will love this.`);
    } else {
      sound.playKeyTap(4);
      setCaption(state, 'Glass tincture phials, brass armillary sphere, and pressed botanicals line the pigeonholes.');
    }
    return;
  }

  if (id === 'drawers') {
    if (!state.collected.oil_flask) {
      grantItem(state, 'oil_flask');
      setCaption(state, 'Inside Apothecary Drawer IV you discover a spare Lamp Oil Flask! Click it in inventory to add +45s oil.');
    } else {
      sound.playKeyTap(2);
      setCaption(state, 'Cedar-scented drawers of wax seals, star slips, and spare gimbal bearings.');
    }
    return;
  }

  if (id === 'fireplace') {
    if (deg === 90 || deg === 270) {
      unlockFeat(state, 'hearth_watcher');
      setCaption(state, 'Even sideways at ' + deg + '°, the hearth flames curve stubbornly upward toward true sky!');
    } else {
      setCaption(state, 'Warm embers crackle behind the bolted brass hearth grate; a mantel clock ticks softly above.');
    }
    sound.playKeyTap(0);
    return;
  }

  if (id === 'ladder') {
    if (phys.catBlockingLadder && !phys.catFed) {
      sound.playCatChirp(false);
      setCaption(state, `${esc.house.catName} refuses to budge from the ladder rail — offer a Sardine Treat from the apothecary jars!`);
    } else if (deg === 90 || deg === 270) {
      unlockFeat(state, 'bridge_walker');
      sound.playKeyTap(3);
      setCaption(state, `At ${deg}° the rolling library ladder forms a sturdy horizontal bridge across the room!`);
    } else {
      setCaption(state, 'The rolling oak library ladder latches to its brass track — sideways at 90° it spans the room like a bridge.');
    }
    return;
  }

  if (id === 'cat') {
    if ((state.selectedItem === 'treat' || state.inventory.includes('treat')) && (phys.catBlockingLadder || !phys.catFed)) {
      consumeItem(state, 'treat');
      phys.catFed = true;
      phys.catBlockingLadder = false;
      phys.catAnnoyed = 0;
      unlockFeat(state, 'cat_whisperer');
      sound.playCatChirp(true);
      setCaption(state, `${esc.house.catName} purrs loudly over the Sardine Treat and trots cleanly off the ladder rail!`);
    } else {
      sound.playCatChirp(false);
      const mood = phys.catBlockingLadder
        ? 'blocking the ladder indignantly (wants a Sardine Treat from the apothecary jar!)'
        : (phys.catAnnoyed > 0.3 ? 'flicking its tail in annoyance after the last rotation' : 'curled warmly wherever gravity settles');
      setCaption(state, `${esc.house.catName} (${esc.house.catCoat} coat) is ${mood}.`);
    }
    return;
  }

  if (id === 'window') {
    sound.playPaper();
    setCaption(state, `Through the arched observatory panes: ${esc.house.weatherLabel} of ${esc.house.name}. "${esc.room.lore}"`);
  }
}
