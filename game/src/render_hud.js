// Slim Chrome HUD renderer:
// 1. Slim top bar (44px): Title, Room/Seed pill, 3 Lock orientation readouts, live angle, Lamp Oil timer, buttons.
// 2. One-line caption ribbon right above the bottom strip.
// 3. Compact mid-game Decision Card (322px wide <= 340px, bottom-right above inventory, never covers room centre).
// 4. Slim bottom strip (84px <= 90px): 7 custom-drawn inventory item slots + 6 small round brass gauges + controls line.

import { FONTS, GAME_RULES, GAUGE_SPECS, LAYOUT, PALETTE, VIEW } from './config.js';
import { ITEMS } from './catalog.js';
import { countDiscoveredClues, countUnlockedLocks, getTargetDegrees } from './state.js';
import { sound } from './audio.js';
import { dot, line, ring, roundRect } from './render_props.js';

/** Render the slim top bar, caption ribbon, optional decision card, and slim bottom strip. */
export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  if (state.screen === 'play' || state.screen === 'dial') {
    drawCaptionBar(ctx, state);
    if (state.screen === 'play' && state.decision.visible && !state.decision.resolved) {
      drawDecisionCard(ctx, state);
    }
    drawBottomStrip(ctx, state);
  }
  if (state.toast) {
    drawToastBanner(ctx, state.toast);
  }
}

/** Slim Top Bar (height 44px): title, seed & room, locks 1/3 + target angles, oil timer, buttons. */
function drawTopBar(ctx, state) {
  const esc = state.escape;
  const deg = getTargetDegrees(state);
  const locksOpen = countUnlockedLocks(state);

  // Polished dark walnut bar with bottom brass trim
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.TOP_H);
  grad.addColorStop(0, '#2e1d13');
  grad.addColorStop(1, '#1d120b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.W, VIEW.TOP_H);
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(0, VIEW.TOP_H - 2, VIEW.W, 2);

  // Title + generator magnitude
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 15.5px ${FONTS.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE TURNING ROOM', 14, 15);

  ctx.fillStyle = PALETTE.parchment;
  ctx.font = `10px ${FONTS.sans}`;
  ctx.fillText('2,592 ESCAPES · ROTATE THE ROOM TO ESCAPE IT', 14, 32);

  // Seed & Room Name Brass Pill
  ctx.fillStyle = '#291a11';
  ctx.strokeStyle = esc.house.rimMid;
  ctx.lineWidth = 1.2;
  roundRect(ctx, 290, 7, 256, 30, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = esc.house.rimLight;
  ctx.font = `bold 11px ${FONTS.mono}`;
  ctx.fillText(esc.codeId, 298, 22);
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 11.5px ${FONTS.serif}`;
  ctx.fillText(`${esc.room.name}`, 346, 16);
  ctx.fillStyle = PALETTE.parchmentMid;
  ctx.font = `9.5px ${FONTS.sans}`;
  ctx.fillText(`${esc.house.name} · ${esc.house.weatherLabel}`, 346, 30);

  // Live Orientation Dial + 3 Lock Readouts (center-right)
  ctx.fillStyle = '#26170f';
  ctx.strokeStyle = PALETTE.brassAged;
  roundRect(ctx, 556, 7, 250, 30, 5);
  ctx.fill();
  ctx.stroke();

  // Mini orientation dial icon
  const odx = 574;
  const ody = 22;
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(odx, ody, 10, 0, Math.PI * 2);
  ctx.stroke();
  const needleAng = state.angle - Math.PI / 2;
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(odx, ody);
  ctx.lineTo(odx + Math.cos(needleAng) * 8, ody + Math.sin(needleAng) * 8);
  ctx.stroke();

  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 12px ${FONTS.mono}`;
  ctx.fillText(`${String(deg).padStart(3, ' ')}°`, 590, 22);

  // Locks 1/3 + per-lock target orientation dots
  ctx.fillStyle = PALETTE.creamWarm;
  ctx.font = `bold 10.5px ${FONTS.sans}`;
  ctx.fillText(`LOCKS ${locksOpen}/3`, 634, 22);

  const lockList = [
    { key: 'key', tag: 'I' },
    { key: 'keypad', tag: 'II' },
    { key: 'dial', tag: 'III' },
  ];
  for (let i = 0; i < 3; i++) {
    const lk = lockList[i];
    const open = state.locks[lk.key];
    const req = esc.lockAngles[lk.key];
    const aligned = deg === req;
    const bx = 702 + i * 33;
    ctx.fillStyle = open ? PALETTE.greenLamp : (aligned ? PALETTE.brassGold : '#382418');
    roundRect(ctx, bx, 12, 29, 20, 4);
    ctx.fill();
    ctx.fillStyle = open || aligned ? PALETTE.inkDark : PALETTE.parchment;
    ctx.font = `bold 8.5px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText(open ? '✓' : `${req}°`, bx + 14.5, 22.5);
  }
  ctx.textAlign = 'left';

  // Lamp Oil Timer pill
  const mins = Math.floor(state.oilLeft / 60);
  const secs = Math.floor(state.oilLeft % 60);
  const lowOil = state.oilLeft < 75;
  ctx.fillStyle = lowOil ? '#4d191b' : '#261810';
  ctx.strokeStyle = lowOil ? '#e06b52' : PALETTE.brassMid;
  ctx.lineWidth = 1.3;
  roundRect(ctx, 816, 7, 140, 30, 5);
  ctx.fill();
  ctx.stroke();

  // Tiny glowing flame icon
  ctx.fillStyle = lowOil ? '#ff845e' : PALETTE.lampGlow;
  ctx.beginPath();
  ctx.ellipse(831, 22, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 12px ${FONTS.mono}`;
  ctx.fillText(`OIL ${mins}:${String(secs).padStart(2, '0')}`, 843, 22.5);

  // Top-right Action Buttons (Atlas, Hint, Pause, Mute)
  const hintRem = Math.max(0, state.maxHints - state.hintsUsed);
  const labels = {
    atlas: state.screen === 'atlas' ? 'Room (A)' : 'Atlas (A)',
    hint: `Hint (${hintRem})`,
    pause: state.screen === 'pause' ? 'Resume' : 'Pause',
    mute: sound.muted ? 'Off' : 'Sfx',
  };
  for (const [id, rect] of Object.entries(LAYOUT.TOP_BUTTONS)) {
    const hovered = state.hoverId === id;
    ctx.fillStyle = hovered ? '#593b24' : '#322015';
    ctx.strokeStyle = hovered ? PALETTE.brassBright : PALETTE.brassMid;
    ctx.lineWidth = 1.3;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.creamBright;
    ctx.font = `bold 10.5px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[id], rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
  }
}

/** One-line caption bar right above the bottom strip showing inspection feedback. */
function drawCaptionBar(ctx, state) {
  if (!state.caption) return;
  const r = LAYOUT.CAPTION_BAR;
  ctx.save();
  ctx.fillStyle = 'rgba(30, 19, 13, 0.90)';
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 1.3;
  roundRect(ctx, r.x, r.y, r.w, r.h, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `11px ${FONTS.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Truncate gracefully if very long
  const maxChars = 76;
  const text = state.caption.length > maxChars ? state.caption.slice(0, maxChars - 1) + '…' : state.caption;
  ctx.fillText(text, r.x + 12, r.y + r.h / 2 + 0.5);
  ctx.restore();
}

/**
 * Compact mid-game Decision Card (322px wide <= 340px, bottom-right above inventory strip).
 * Positioned strictly clear of the room centre AND the right-edge foreground door locks!
 */
function drawDecisionCard(ctx, state) {
  const dc = LAYOUT.DECISION_CARD;
  ctx.save();
  // Drop shadow & aged parchment + brass frame
  ctx.fillStyle = 'rgba(0, 0, 0, 0.54)';
  roundRect(ctx, dc.x + 4, dc.y + 5, dc.w, dc.h, 8);
  ctx.fill();

  const bg = ctx.createLinearGradient(dc.x, dc.y, dc.x, dc.y + dc.h);
  bg.addColorStop(0, '#362317');
  bg.addColorStop(1, '#23160f');
  ctx.fillStyle = bg;
  roundRect(ctx, dc.x, dc.y, dc.w, dc.h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header strip
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 11px ${FONTS.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('GIMBAL DECISION · PRESS 1 OR 2', dc.x + 12, dc.y + 17);

  // Choice 1: TURN PAST VERTICAL FAST
  const o1 = { x: dc.x + 10, y: dc.y + 34, w: dc.w - 20, h: 44 };
  const h1 = state.hoverId === 'choice_1';
  ctx.fillStyle = h1 ? '#5e2924' : '#3c1e1b';
  ctx.strokeStyle = h1 ? PALETTE.brassBright : PALETTE.oxbloodBright;
  ctx.lineWidth = 1.4;
  roundRect(ctx, o1.x, o1.y, o1.w, o1.h, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 11px ${FONTS.sans}`;
  ctx.fillText('[1] TURN PAST VERTICAL FAST', o1.x + 10, o1.y + 15);
  ctx.fillStyle = PALETTE.creamWarm;
  ctx.font = `10px ${FONTS.serif}`;
  ctx.fillText('Shake loose vault key now · Lamp oil spills (-48s)', o1.x + 10, o1.y + 31);

  // Choice 2: CREEP ONE NOTCH
  const o2 = { x: dc.x + 10, y: dc.y + 84, w: dc.w - 20, h: 44 };
  const h2 = state.hoverId === 'choice_2';
  ctx.fillStyle = h2 ? '#274d3b' : '#1b3428';
  ctx.strokeStyle = h2 ? PALETTE.brassBright : PALETTE.greenLamp;
  ctx.lineWidth = 1.4;
  roundRect(ctx, o2.x, o2.y, o2.w, o2.h, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.greenMint;
  ctx.font = `bold 11px ${FONTS.sans}`;
  ctx.fillText('[2] CREEP ONE NOTCH', o2.x + 10, o2.y + 15);
  ctx.fillStyle = PALETTE.creamWarm;
  ctx.font = `10px ${FONTS.serif}`;
  ctx.fillText('Read ceiling clue fully · Cat blocks ladder until fed', o2.x + 10, o2.y + 31);

  ctx.restore();
}

/** Slim Bottom Strip (height 84px <= 90px): 7 inventory slots + 6 small round brass gauges + controls line. */
function drawBottomStrip(ctx, state) {
  const y0 = VIEW.H - VIEW.BOT_H;

  // Walnut base strip with brass lip
  const grad = ctx.createLinearGradient(0, y0, 0, VIEW.H);
  grad.addColorStop(0, '#2b1b12');
  grad.addColorStop(1, '#170f0a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y0, VIEW.W, VIEW.BOT_H);
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(0, y0, VIEW.W, 2);

  // ---- 7 Illustrated Inventory Slots (left side) ----
  const inv = LAYOUT.INVENTORY;
  for (let i = 0; i < inv.count; i++) {
    const sx = inv.x + i * (inv.slotW + inv.gap);
    const sy = inv.y;
    const itemId = state.inventory[i] || null;
    const selected = itemId && (state.selectedItem === itemId || (itemId === 'cipher' && state.showClueCard));
    const hovered = state.hoverId === (itemId || `slot_${i}`);

    ctx.fillStyle = selected ? '#4d351d' : (hovered ? '#3b2618' : '#20140d');
    ctx.strokeStyle = selected ? PALETTE.brassBright : (itemId ? PALETTE.brassMid : '#4a3324');
    ctx.lineWidth = selected ? 2.2 : 1.3;
    roundRect(ctx, sx, sy, inv.slotW, inv.slotH, 6);
    ctx.fill();
    ctx.stroke();

    if (itemId) {
      drawItemIcon(ctx, itemId, sx + inv.slotW / 2, sy + 21);
      ctx.fillStyle = PALETTE.creamBright;
      ctx.font = `bold 9.5px ${FONTS.sans}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ITEMS[itemId].short, sx + inv.slotW / 2, sy + 44);
    } else {
      ctx.fillStyle = 'rgba(200, 172, 125, 0.22)';
      ctx.font = `9px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`SLOT ${i + 1}`, sx + inv.slotW / 2, sy + inv.slotH / 2);
    }
  }

  // Subtle brass vertical divider between inventory & 6 gauges
  ctx.fillStyle = PALETTE.brassAged;
  ctx.fillRect(722, y0 + 8, 2, 58);

  // ---- 6 Small Round Brass Gauges (bottom strip ONLY!) ----
  const g = LAYOUT.GAUGES;
  const deg = getTargetDegrees(state);
  const oilPct = Math.max(0, Math.min(1, state.oilLeft / GAME_RULES.INITIAL_OIL_SECONDS));
  const torqueVal = Math.min(1, Math.abs(state.angularVel) / 4.2 + (state.collected.crank ? 0.35 : 0.15));
  const cluesPct = countDiscoveredClues(state) / 4;
  const locksPct = countUnlockedLocks(state) / 3;

  const gaugeValues = [
    { frac: deg / 360, angle: state.angle - Math.PI / 2, text: `${deg}°`, accent: PALETTE.brassBright },
    { frac: oilPct, angle: -Math.PI * 0.75 + oilPct * Math.PI * 1.5, text: `${Math.round(oilPct * 100)}%`, accent: oilPct < 0.2 ? '#e06b52' : PALETTE.lampGlow },
    { frac: torqueVal, angle: -Math.PI * 0.75 + torqueVal * Math.PI * 1.5, text: state.collected.crank ? 'HI' : 'STD', accent: PALETTE.amberFlame },
    { frac: 1, angle: Math.PI / 2 - state.angle, text: deg === 0 ? 'S' : (deg === 90 ? 'E' : (deg === 180 ? 'N' : 'W')), accent: PALETTE.aquaLight },
    { frac: cluesPct, angle: -Math.PI * 0.75 + cluesPct * Math.PI * 1.5, text: `${countDiscoveredClues(state)}/4`, accent: PALETTE.parchment },
    { frac: locksPct, angle: -Math.PI * 0.75 + locksPct * Math.PI * 1.5, text: `${countUnlockedLocks(state)}/3`, accent: PALETTE.greenMint },
  ];

  for (let i = 0; i < GAUGE_SPECS.length; i++) {
    const cx = g.startX + i * g.step, cy = g.y, r = g.r, v = gaugeValues[i];
    const bezel = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, r);
    bezel.addColorStop(0, PALETTE.brassBright);
    bezel.addColorStop(0.75, PALETTE.brassMid);
    bezel.addColorStop(1, PALETTE.brassShadow);
    dot(ctx, cx, cy, r + 2.5, bezel);
    dot(ctx, cx, cy, r - 1.5, '#1e140e');
    ctx.strokeStyle = v.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4.5, -Math.PI * 0.75, -Math.PI * 0.75 + Math.max(0.05, v.frac) * Math.PI * 1.5);
    ctx.stroke();
    line(ctx, cx, cy, cx + Math.cos(v.angle) * (r - 6), cy + Math.sin(v.angle) * (r - 6), PALETTE.creamBright, 1.6);
    dot(ctx, cx, cy, 2.5, PALETTE.brassGold);

    ctx.fillStyle = PALETTE.creamBright;
    ctx.font = `bold 7.5px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(v.text, cx, cy + 8.5);
    ctx.fillStyle = PALETTE.parchmentMid;
    ctx.font = `bold 8px ${FONTS.sans}`;
    ctx.fillText(GAUGE_SPECS[i].label, cx, cy + r + 8);
  }

  ctx.fillStyle = 'rgba(234, 216, 184, 0.72)';
  ctx.font = `9.5px ${FONTS.sans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'Drag Great Wheel or Q / E / Arrows: Rotate Room (90° steps)  ·  Click Objects & Locks: Inspect / Use  ·  1 / 2: Decide  ·  C: Clue Folio  ·  H: Hint  ·  A: 2,592 Atlas  ·  P: Pause  ·  M: Mute',
    VIEW.W / 2,
    VIEW.H - 8,
  );
}

/** Custom-drawn rich illustrated inventory item icons (zero emoji or flat generic squares). */
export function drawItemIcon(ctx, itemId, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (itemId === 'vault_key') {
    ring(ctx, -11, 0, 7, PALETTE.brassBright, 2.4);
    ctx.fillStyle = PALETTE.brassGold;
    ctx.fillRect(-4, -2, 22, 4);
    ctx.fillRect(10, 2, 3, 6);
    ctx.fillRect(15, 2, 3, 5);
  } else if (itemId === 'lens') {
    dot(ctx, -3, -3, 9, 'rgba(176, 232, 238, 0.65)');
    ring(ctx, -3, -3, 9, PALETTE.brassBright, 2.4);
    line(ctx, 4, 4, 13, 13, PALETTE.walnutLight, 3.5);
  } else if (itemId === 'marble') {
    const mg = ctx.createRadialGradient(-3, -3, 1, 0, 0, 10);
    mg.addColorStop(0, '#eef9ff');
    mg.addColorStop(0.45, '#59a4db');
    mg.addColorStop(1, '#1a3c61');
    dot(ctx, 0, 0, 10, mg);
  } else if (itemId === 'crank') {
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 6); ctx.lineTo(2, 6); ctx.lineTo(2, -7); ctx.lineTo(12, -7);
    ctx.stroke();
    ctx.fillStyle = PALETTE.oxbloodBright;
    roundRect(ctx, 8, -11, 9, 8, 3);
    ctx.fill();
  } else if (itemId === 'treat') {
    ctx.fillStyle = '#d49a56';
    ctx.beginPath(); ctx.ellipse(-2, 0, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(15, -6); ctx.lineTo(15, 6); ctx.closePath(); ctx.fill();
    dot(ctx, -7, -1, 1.4, PALETTE.inkDark);
  } else if (itemId === 'cipher') {
    ctx.fillStyle = PALETTE.creamWarm;
    roundRect(ctx, -11, -11, 22, 22, 3);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassMid;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (const ly of [-5, 0, 5]) line(ctx, -7, ly, 7, ly, PALETTE.inkSoft, 1.2);
    dot(ctx, 6, 6, 3.5, PALETTE.oxblood);
  } else if (itemId === 'oil_flask') {
    dot(ctx, 0, 3, 9, 'rgba(218, 236, 232, 0.35)');
    ctx.fillStyle = PALETTE.amberFlame;
    ctx.beginPath(); ctx.arc(0, 4, 7, 0.1, Math.PI - 0.1); ctx.fill();
    ctx.fillStyle = PALETTE.brassGold;
    ctx.fillRect(-3.5, -11, 7, 6);
  }
  ctx.restore();
}

function drawToastBanner(ctx, toast) {
  const alpha = Math.min(1, toast.timer);
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = 320;
  const x = (VIEW.W - w) / 2;
  const y = 56;
  ctx.fillStyle = '#2d1c12';
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 32, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 12px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`★  ${toast.text}`, VIEW.W / 2, y + 16.5);
  ctx.restore();
}
