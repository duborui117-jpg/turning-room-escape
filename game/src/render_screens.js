// Secondary screen & close-up overlay renderers:
// 1. Keypad + Rotating Celestial Symbol Dial close-up panel (over room right edge) + Illustrated Clue Card
// 2. 2,592-Room Atlas grid screen with illustrated brass observatory header & House filter tabs
// 3. Escaped Debrief card over the dawn-lit room (score ledger, feats, illustrated keepsake medallion)
// 4. Pause & Out-of-Oil brass overlays.

import { FONTS, LAYOUT, PALETTE, VIEW } from './config.js';
import { FEATS, HOUSES, KEEPSAKES, ROOMS, SYMBOLS } from './catalog.js';
import { getAtlasPageSeeds, getAtlasTotalPages } from './interactions.js';
import { getTargetDegrees } from './state.js';
import { seedToCoords } from './random.js';
import { dot, line, ring, roundRect } from './render_props.js';

function drawBox(ctx, x, y, w, h, r, fill, stroke, lw = 1.6) {
  roundRect(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

/** Render whichever active overlay/screen sits above the room stage. */
export function drawOverlays(ctx, state) {
  if (state.screen === 'play' && state.showClueCard) {
    drawClueCard(ctx, state);
  } else if (state.screen === 'dial') {
    drawClueCard(ctx, state);
    drawDialAndKeypadPanel(ctx, state);
  } else if (state.screen === 'atlas') {
    drawAtlasScreen(ctx, state);
  } else if (state.screen === 'escape') {
    drawEscapeDebrief(ctx, state);
  } else if (state.screen === 'pause' || state.screen === 'out_of_oil') {
    drawPauseOverlay(ctx, state);
  }
}

/** Illustrated Parchment Clue Folio Card (docked cleanly at top-left, readable in shot 2-dial!). */
export function drawClueCard(ctx, state) {
  const r = LAYOUT.CLUE_CARD;
  const esc = state.escape;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  roundRect(ctx, r.x + 5, r.y + 6, r.w, r.h, 8);
  ctx.fill();

  // Warm aged parchment card with brass corners
  const pg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  pg.addColorStop(0, PALETTE.creamBright);
  pg.addColorStop(1, PALETTE.parchment);
  ctx.fillStyle = pg;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();

  ctx.strokeStyle = PALETTE.brassAged;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(135, 95, 33, 0.45)';
  ctx.lineWidth = 1;
  roundRect(ctx, r.x + 7, r.y + 7, r.w - 14, r.h - 14, 5);
  ctx.stroke();

  // Header
  ctx.fillStyle = PALETTE.oxbloodDark;
  ctx.font = `bold 14px ${FONTS.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('OBSERVATORY CLUE FOLIO', r.x + 18, r.y + 26);

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `italic 10px ${FONTS.serif}`;
  ctx.fillText(`${esc.codeId} · ${esc.room.name}`, r.x + 18, r.y + 43);

  // Close button when in play mode
  if (state.screen === 'play') {
    ctx.fillStyle = PALETTE.oxblood;
    roundRect(ctx, r.x + r.w - 30, r.y + 10, 20, 20, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.creamBright;
    ctx.font = `bold 11px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.fillText('✕', r.x + r.w - 20, r.y + 20.5);
    ctx.textAlign = 'left';
  }

  // Divider
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(r.x + 16, r.y + 54, r.w - 32, 1.5);

  // 1. Lock Orientations Schedule
  let cy = r.y + 72;
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = `bold 10.5px ${FONTS.sans}`;
  ctx.fillText('REQUIRED GIMBAL ANGLES', r.x + 18, cy);
  cy += 18;
  ctx.font = `bold 11px ${FONTS.mono}`;
  ctx.fillStyle = PALETTE.inkMid;
  ctx.fillText(`Lock I (Key): ${esc.lockAngles.key}°   Lock II (Pad): ${esc.lockAngles.keypad}°`, r.x + 18, cy);
  cy += 16;
  ctx.fillText(`Lock III (Dial): ${esc.lockAngles.dial}°`, r.x + 18, cy);

  // 2. 4-Digit Keypad Clues (Book-Spine Acrostic + Grandfather Clock + Rug Plate)
  cy += 26;
  ctx.fillStyle = PALETTE.oxblood;
  ctx.font = `bold 10.5px ${FONTS.sans}`;
  ctx.fillText('KEYPAD CIPHER (4 DIGITS)', r.x + 18, cy);
  cy += 17;
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = `11px ${FONTS.serif}`;
  const bText = state.clues.books
    ? `• Shelf Spines ("${esc.clueSet.acrostic}"): Digits ${esc.digits[0]} & ${esc.digits[1]}`
    : '• Inspect back bookshelves for gilt numerals';
  ctx.fillText(bText, r.x + 18, cy);
  cy += 17;
  const cText = state.clues.clock
    ? `• Grandfather Clock Hands: Digits ${esc.digits[2]} & ${esc.digits[3]}`
    : '• Inspect grandfather clock face for hands';
  ctx.fillText(cText, r.x + 18, cy);
  cy += 17;
  const rText = state.clues.rug
    ? `• Floor Plate (under rug): Middle pair ${esc.digits[1]}-${esc.digits[2]}`
    : '• Turn room to flop rug corner open';
  ctx.fillText(rText, r.x + 18, cy);

  // 3. Ceiling Inscription & Constellation Chart (3 Celestial Dial Symbols!)
  cy += 26;
  ctx.fillStyle = PALETTE.greenDeep;
  ctx.font = `bold 10.5px ${FONTS.sans}`;
  ctx.fillText('CELESTIAL DIAL SYMBOLS (3 RINGS)', r.x + 18, cy);
  cy += 18;

  // Boxed ceiling inscription readout
  ctx.fillStyle = 'rgba(36, 24, 17, 0.10)';
  roundRect(ctx, r.x + 16, cy - 10, r.w - 32, 34, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = `bold 10px ${FONTS.serif}`;
  if (state.clues.ceiling) {
    ctx.fillText(`Ceiling (180°):`, r.x + 24, cy + 1);
    ctx.fillStyle = PALETTE.oxbloodDark;
    ctx.font = `bold 9.5px ${FONTS.mono}`;
    ctx.fillText(esc.ceilingInscription, r.x + 24, cy + 15, r.w - 48);
  } else {
    ctx.fillText('Turn room to 180° to read the gold-leaf', r.x + 24, cy + 1);
    ctx.fillText('ceiling cornice inscription right-side up.', r.x + 24, cy + 15);
  }

  // Drawn celestial symbol medallions if ceiling or lens-chart discovered!
  cy += 42;
  const revealSymbols = state.clues.ceiling || (state.clues.chart && state.collected.lens);
  for (let i = 0; i < 3; i++) {
    const sx = r.x + 64 + i * 94;
    ctx.fillStyle = '#291a12';
    ctx.strokeStyle = PALETTE.brassGold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, cy + 12, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (revealSymbols) {
      drawCelestialSymbol(ctx, esc.dialSymbols[i].glyph, sx, cy + 12, 11, PALETTE.brassBright);
      ctx.fillStyle = PALETTE.inkDark;
      ctx.font = `bold 9.5px ${FONTS.sans}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1}. ${esc.dialSymbols[i].name}`, sx, cy + 40);
    } else {
      ctx.fillStyle = PALETTE.parchmentMid;
      ctx.font = `bold 14px ${FONTS.serif}`;
      ctx.textAlign = 'center';
      ctx.fillText('?', sx, cy + 13);
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = `9px ${FONTS.sans}`;
      ctx.fillText(`Ring ${i + 1}`, sx, cy + 40);
    }
  }
  ctx.textAlign = 'left';
  ctx.restore();
}

/**
 * Ornate Brass Close-Up Panel for Lock II (4-Digit Keypad) and Lock III (Rotating Celestial Dial Ring).
 * Docked over the right half of the stage so the inverted room & ceiling inscription remain visible!
 */
export function drawDialAndKeypadPanel(ctx, state) {
  const p = LAYOUT.DIAL_PANEL;
  const esc = state.escape;
  const deg = getTargetDegrees(state);

  ctx.save();
  // Heavy shadow & walnut-brass cabinet body
  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  roundRect(ctx, p.x + 6, p.y + 8, p.w, p.h, 12);
  ctx.fill();

  const bg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
  bg.addColorStop(0, '#382418');
  bg.addColorStop(0.5, '#271810');
  bg.addColorStop(1, '#1b110b');
  ctx.fillStyle = bg;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();

  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Header & Close button
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 16px ${FONTS.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('DOOR LOCK MECHANISMS · CLOSE-UP', p.x + 20, p.y + 24);

  const closeHovered = state.hoverId === 'close';
  ctx.fillStyle = closeHovered ? PALETTE.oxbloodBright : PALETTE.oxblood;
  roundRect(ctx, p.x + p.w - 36, p.y + 10, 26, 26, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 13px ${FONTS.sans}`;
  ctx.textAlign = 'center';
  ctx.fillText('✕', p.x + p.w - 23, p.y + 23.5);

  // Quick Gimbal Turn bar so players can align orientations right from the close-up!
  drawSmallBrassBtn(ctx, p.x + 18, p.y + 48, 72, 26, '↺ -90° (Q)', state.hoverId === 'turn_ccw');
  drawSmallBrassBtn(ctx, p.x + 98, p.y + 48, 72, 26, '+90° ↻ (E)', state.hoverId === 'turn_cw');

  ctx.fillStyle = PALETTE.creamWarm;
  ctx.font = `bold 11.5px ${FONTS.mono}`;
  ctx.textAlign = 'left';
  ctx.fillText(`CURRENT ANGLE: ${deg}°`, p.x + 184, p.y + 61);

  // Brass vertical divider splitting Keypad (left) and Celestial Dial Ring (right)
  ctx.fillStyle = PALETTE.brassAged;
  ctx.fillRect(p.x + 266, p.y + 88, 2, p.h - 106);

  // ================= LEFT HALF: 4-DIGIT MECHANICAL KEYPAD =================
  const padAligned = deg === esc.lockAngles.keypad;
  ctx.fillStyle = state.locks.keypad ? PALETTE.greenMint : PALETTE.brassBright;
  ctx.font = `bold 13px ${FONTS.serif}`;
  ctx.fillText('LOCK II · 4-DIGIT KEYPAD', p.x + 24, p.y + 102);

  drawBox(ctx, p.x + 24, p.y + 114, 218, 22, 4, state.locks.keypad ? PALETTE.greenLamp : (padAligned ? PALETTE.brassGold : '#4a211d'));
  ctx.fillStyle = state.locks.keypad || padAligned ? PALETTE.inkDark : PALETTE.creamBright;
  ctx.font = `bold 10px ${FONTS.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.locks.keypad ? 'UNLOCKED · BOLT RETRACTED' : (padAligned ? `ALIGNED AT ${deg}° · READY` : `TURN ROOM TO ${esc.lockAngles.keypad}° TO ENGAGE`), p.x + 133, p.y + 125.5);

  const flashCol = state.keypadFlash > 0 ? PALETTE.greenLamp : (state.keypadFlash < 0 ? '#c94b3b' : PALETTE.brassGold);
  drawBox(ctx, p.x + 24, p.y + 144, 218, 42, 6, '#120c08', state.locks.keypad ? PALETTE.greenMint : flashCol, 2.2);

  const shownCode = state.locks.keypad ? esc.keypadCode : state.keypadInput.padEnd(4, '_');
  for (let i = 0; i < 4; i++) {
    const dx = p.x + 56 + i * 51;
    drawBox(ctx, dx - 18, p.y + 150, 36, 30, 4, '#241811');
    ctx.fillStyle = state.locks.keypad ? PALETTE.greenMint : PALETTE.brassBright;
    ctx.font = `bold 24px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shownCode[i], dx, p.y + 166);
  }

  const kx = p.x + 24, ky = p.y + 196, bw = 66, bh = 52, gap = 8;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];
  for (let i = 0; i < keys.length; i++) {
    const rx = kx + (i % 3) * (bw + gap), ry = ky + Math.floor(i / 3) * (bh + gap), k = keys[i];
    const hov = state.hoverId === `key_${k}`;
    const bgKey = k === 'OK' ? (hov ? PALETTE.greenLamp : PALETTE.greenRich) : (k === 'CLR' ? (hov ? PALETTE.oxbloodBright : PALETTE.oxblood) : (hov ? '#78542a' : '#4a321d'));
    drawBox(ctx, rx, ry, bw, bh, 6, bgKey, hov ? PALETTE.brassBright : PALETTE.brassMid, 1.8);
    ctx.fillStyle = PALETTE.creamBright;
    ctx.font = `bold ${k.length > 1 ? 14 : 22}px ${FONTS.serif}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(k, rx + bw / 2, ry + bh / 2 + 1);
  }

  // ================= RIGHT HALF: ROTATING CELESTIAL SYMBOL DIAL RING =================
  const dialAligned = deg === esc.lockAngles.dial;
  ctx.textAlign = 'left';
  ctx.fillStyle = state.locks.dial ? PALETTE.greenMint : PALETTE.brassBright;
  ctx.font = `bold 13px ${FONTS.serif}`;
  ctx.fillText('LOCK III · CELESTIAL DIAL RING', p.x + 286, p.y + 102);

  ctx.fillStyle = state.locks.dial ? PALETTE.greenLamp : (dialAligned ? PALETTE.brassGold : '#4a211d');
  roundRect(ctx, p.x + 286, p.y + 114, 258, 22, 4);
  ctx.fill();
  ctx.fillStyle = state.locks.dial || dialAligned ? PALETTE.inkDark : PALETTE.creamBright;
  ctx.font = `bold 10px ${FONTS.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    state.locks.dial ? 'UNLOCKED · RINGS ALIGNED' : (dialAligned ? `ALIGNED AT ${deg}° · SET 3 RINGS` : `TURN ROOM TO ${esc.lockAngles.dial}° TO ENGAGE`),
    p.x + 415,
    p.y + 125.5,
  );

  // Concentric 3-ring Rotating Brass Celestial Dial (center at p.x + 416, p.y + 292)
  const dcx = p.x + 416;
  const dcy = p.y + 292;
  const ringRadii = [116, 82, 50];
  const activeVals = state.locks.dial ? esc.dialTarget : state.dialCurrent;

  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const rad = ringRadii[rIdx];
    const rot = -activeVals[rIdx] * ((Math.PI * 2) / SYMBOLS.length);

    ctx.save();
    ctx.translate(dcx, dcy);
    ctx.rotate(rot);

    // Brass ring disc
    const rg = ctx.createRadialGradient(-rad * 0.25, -rad * 0.25, rad * 0.2, 0, 0, rad);
    rg.addColorStop(0, rIdx === 1 ? '#5e3f23' : '#432b19');
    rg.addColorStop(1, '#22150d');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = state.locks.dial ? PALETTE.greenMint : PALETTE.brassGold;
    ctx.lineWidth = rIdx === 0 ? 3.2 : 2;
    ctx.stroke();

    // Draw all 8 celestial symbols around this ring!
    const symR = rad - 16;
    for (let s = 0; s < SYMBOLS.length; s++) {
      const ang = (s / SYMBOLS.length) * Math.PI * 2 - Math.PI / 2;
      const sx = Math.cos(ang) * symR;
      const sy = Math.sin(ang) * symR;
      const isSelected = s === activeVals[rIdx];
      drawCelestialSymbol(ctx, SYMBOLS[s].glyph, sx, sy, rIdx === 2 ? 6.5 : 8.5, isSelected ? PALETTE.brassBright : 'rgba(216, 171, 76, 0.55)');
    }
    ctx.restore();
  }

  // Center brass boss + top alignment pointer window
  ctx.fillStyle = PALETTE.brassGold;
  ctx.beginPath();
  ctx.arc(dcx, dcy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.walnutDark;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Golden top alignment frame highlighting the 3 selected symbols at 12 o'clock
  ctx.strokeStyle = state.locks.dial ? PALETTE.greenMint : PALETTE.brassBright;
  ctx.lineWidth = 2.4;
  roundRect(ctx, dcx - 17, dcy - 122, 34, 108, 6);
  ctx.stroke();

  ctx.fillStyle = PALETTE.oxbloodBright;
  ctx.beginPath();
  ctx.moveTo(dcx, dcy - 122);
  ctx.lineTo(dcx - 8, dcy - 135);
  ctx.lineTo(dcx + 8, dcy - 135);
  ctx.closePath();
  ctx.fill();

  // 3 Ring Stepper Controls below the dial
  const ringNames = ['OUTER RING', 'MIDDLE RING', 'INNER RING'];
  for (let ring = 0; ring < 3; ring++) {
    const ry = p.y + 448 + ring * 38;
    drawSmallBrassBtn(ctx, p.x + 286, ry, 34, 30, '◀', state.hoverId === `ring_${ring}_prev`);
    drawSmallBrassBtn(ctx, p.x + 510, ry, 34, 30, '▶', state.hoverId === `ring_${ring}_next`);

    ctx.fillStyle = '#1b110b';
    roundRect(ctx, p.x + 326, ry, 178, 30, 5);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassAged;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const sym = SYMBOLS[activeVals[ring]];
    ctx.fillStyle = PALETTE.parchmentMid;
    ctx.font = `bold 8.5px ${FONTS.sans}`;
    ctx.textAlign = 'left';
    ctx.fillText(ringNames[ring], p.x + 334, ry + 15.5);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 11.5px ${FONTS.serif}`;
    ctx.textAlign = 'right';
    ctx.fillText(sym.name.toUpperCase(), p.x + 496, ry + 15.5);
  }

  // Big Engage Dial Lever button
  const engHov = state.hoverId === 'dial_engage';
  ctx.fillStyle = state.locks.dial ? PALETTE.greenRich : (engHov ? '#8c6129' : '#66441e');
  ctx.strokeStyle = state.dialFlash < 0 ? '#e06b52' : PALETTE.brassBright;
  ctx.lineWidth = 2;
  roundRect(ctx, p.x + 286, p.y + 568, 258, 42, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 13px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.locks.dial ? 'LOCK III DISENGAGED ✓' : 'ENGAGE CELESTIAL DIAL', p.x + 415, p.y + 589.5);

  ctx.restore();
}

/** 2,592-Room Atlas Screen with richly illustrated brass observatory header and clickable room cards. */
export function drawAtlasScreen(ctx, state) {
  const camp = state.campaign;
  const bg = ctx.createLinearGradient(0, VIEW.STAGE_Y, 0, VIEW.H);
  bg.addColorStop(0, '#2a1a11');
  bg.addColorStop(1, '#180f0a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, VIEW.STAGE_Y, VIEW.W, VIEW.H - VIEW.STAGE_Y);

  const hx = 28, hy = 52, hw = VIEW.W - 56, hh = 110;
  const hg = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
  hg.addColorStop(0, '#3e2618');
  hg.addColorStop(0.5, '#2b1b11');
  hg.addColorStop(1, '#3b2417');
  drawBox(ctx, hx, hy, hw, hh, 10, hg, PALETTE.brassGold, 2.4);

  ctx.save();
  ctx.translate(hx + 58, hy + 55);
  ring(ctx, 0, 0, 38, PALETTE.brassGold, 3);
  ring(ctx, 0, 0, 28, PALETTE.brassBright, 1.4);
  ctx.beginPath(); ctx.ellipse(0, 0, 36, 13, 0.55, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 36, 13, -0.55, 0, Math.PI * 2); ctx.stroke();
  dot(ctx, 0, 0, 6, PALETTE.lampGlow);
  ctx.restore();

  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 24px ${FONTS.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ATLAS OF 2,592 TURNING ROOMS', hx + 114, hy + 30);
  ctx.fillStyle = PALETTE.creamWarm;
  ctx.font = `12.5px ${FONTS.serif}`;
  ctx.fillText('36 Named Observatory-Libraries  ×  8 Gimbal Houses  ×  9 Clue Sets  =  2,592 Deterministic Escapes', hx + 114, hy + 56);

  const stats = [
    { label: 'ESCAPED', val: `${Object.keys(camp.escapedSeeds).length} / 2,592`, col: PALETTE.greenMint },
    { label: 'FEATS', val: `${Object.keys(camp.feats).length} / ${FEATS.length}`, col: PALETTE.brassBright },
    { label: 'KEEPSAKES', val: `${Object.keys(camp.keepsakes).length} / ${KEEPSAKES.length}`, col: PALETTE.amberFlame },
    { label: 'CAMPAIGN SCORE', val: camp.totalScore.toLocaleString('en-US'), col: PALETTE.creamBright },
  ];
  for (let i = 0; i < stats.length; i++) {
    const sx = hx + 114 + i * 212;
    drawBox(ctx, sx, hy + 72, 198, 28, 5, '#1c120c', PALETTE.brassAged, 1.2);
    ctx.fillStyle = PALETTE.parchmentMid;
    ctx.font = `bold 9.5px ${FONTS.sans}`;
    ctx.fillText(stats[i].label, sx + 10, hy + 86.5);
    ctx.fillStyle = stats[i].col;
    ctx.font = `bold 12px ${FONTS.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(stats[i].val, sx + 188, hy + 86.5);
    ctx.textAlign = 'left';
  }
  drawSmallBrassBtn(ctx, 1126, 66, 126, 34, 'Return to Room', state.hoverId === 'close_atlas');

  const tabY = 172;
  drawAtlasTab(ctx, 32, tabY, 88, 30, 'All (2,592)', state.atlas.houseFilter === -1, PALETTE.brassGold, state.hoverId === 'filter_-1');
  for (let h = 0; h < HOUSES.length; h++) {
    const house = HOUSES[h];
    drawAtlasTab(ctx, 128 + h * 138, tabY, 130, 30, house.name.replace('House of ', ''), state.atlas.houseFilter === h, house.accent, state.hoverId === `filter_${h}`);
  }

  const seeds = getAtlasPageSeeds(state);
  const startX = 32, startY = 216, cardW = 194, cardH = 148, gapX = 10, gapY = 12;
  for (let i = 0; i < seeds.length; i++) {
    const s = seeds[i], coords = seedToCoords(s);
    const room = ROOMS[coords.roomIdx], house = HOUSES[coords.houseIdx];
    const rx = startX + (i % 6) * (cardW + gapX), ry = startY + Math.floor(i / 6) * (cardH + gapY);
    const escaped = camp.escapedSeeds[s], active = s === state.seed, hovered = state.hoverId === `seed_${s}`;

    drawBox(ctx, rx, ry, cardW, cardH, 8, hovered ? '#3e291c' : '#281a12', active ? PALETTE.brassBright : (hovered ? house.rimLight : (escaped ? PALETTE.greenLamp : PALETTE.brassAged)), active || hovered ? 2.4 : 1.4);

    ctx.save();
    roundRect(ctx, rx + 5, ry + 5, cardW - 10, 56, 5);
    ctx.clip();
    ctx.fillStyle = room.wall;
    ctx.fillRect(rx + 5, ry + 5, cardW - 10, 56);
    ctx.fillStyle = room.wood;
    ctx.fillRect(rx + 8, ry + 10, 44, 48);
    ctx.fillRect(rx + cardW - 52, ry + 10, 44, 48);
    ctx.fillStyle = '#1b2d45';
    ctx.beginPath();
    ctx.arc(rx + cardW / 2, ry + 28, 17, Math.PI, 0);
    ctx.lineTo(rx + cardW / 2 + 17, ry + 52);
    ctx.lineTo(rx + cardW / 2 - 17, ry + 52);
    ctx.closePath();
    ctx.fill();
    dot(ctx, rx + cardW / 2 + 5, ry + 26, 4.5, PALETTE.moonCream);
    ring(ctx, rx + cardW / 2, ry + 36, 42, house.rimMid, 3);
    ctx.restore();

    drawBox(ctx, rx + 9, ry + 9, 48, 17, 4, 'rgba(20, 13, 9, 0.85)');
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 10px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${String(s).padStart(4, '0')}`, rx + 33, ry + 18);

    if (escaped) {
      dot(ctx, rx + cardW - 22, ry + 22, 12, PALETTE.oxbloodBright);
      ring(ctx, rx + cardW - 22, ry + 22, 12, PALETTE.brassBright, 1.4);
      ctx.fillStyle = PALETTE.creamBright;
      ctx.font = `bold 11px ${FONTS.sans}`;
      ctx.fillText('✓', rx + cardW - 22, ry + 23);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.creamBright;
    ctx.font = `bold 11.5px ${FONTS.serif}`;
    ctx.fillText(room.name.slice(0, 24), rx + 10, ry + 78);
    ctx.fillStyle = house.rimLight;
    ctx.font = `bold 9.5px ${FONTS.sans}`;
    ctx.fillText(`${house.name} · ${room.wing} Wing`, rx + 10, ry + 96);
    ctx.fillStyle = PALETTE.parchmentMid;
    ctx.font = `9.5px ${FONTS.serif}`;
    ctx.fillText(`${house.weatherLabel} · Cat: ${house.catName}`, rx + 10, ry + 114);
    ctx.fillStyle = escaped ? PALETTE.greenMint : (active ? PALETTE.brassBright : PALETTE.parchment);
    ctx.font = `bold 9.5px ${FONTS.mono}`;
    ctx.fillText(escaped ? `ESCAPED · ${escaped.score} PTS` : (active ? 'CURRENTLY INSIDE' : 'CLICK TO ENTER →'), rx + 10, ry + 134);
  }

  const totalPages = getAtlasTotalPages(state);
  drawSmallBrassBtn(ctx, 486, 706, 112, 34, '◀ Previous', state.hoverId === 'prev_page');
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 12px ${FONTS.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`PAGE ${state.atlas.page + 1} / ${totalPages}`, 640, 723);
  drawSmallBrassBtn(ctx, 682, 706, 112, 34, 'Next ▶', state.hoverId === 'next_page');
  drawSmallBrassBtn(ctx, 830, 706, 150, 34, 'Random Seed ✦', state.hoverId === 'random_seed');

  ctx.fillStyle = 'rgba(234, 216, 184, 0.72)';
  ctx.font = `10.5px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.fillText('Click any of the 2,592 rooms to spin the brass gimbal directly to that deterministic seed · Press A or Esc to return', VIEW.W / 2, 774);
}

/** Escaped Debrief card framed elegantly over the warm dawn-lit observatory room! */
export function drawEscapeDebrief(ctx, state) {
  const esc = state.escape;
  const db = state.debrief || {
    baseScore: 1000,
    oilBonus: 980,
    hintBonus: 300,
    turnBonus: 250,
    totalScore: 2530,
    elapsed: 112,
    oilSec: 245,
    turns: 7,
    hintsUsed: 0,
    keepsake: esc.keepsake,
    nextSeed: state.seed + 1,
  };

  // Subtle translucent warm veil leaving the sunlit dawn room & open door vividly visible behind!
  ctx.fillStyle = 'rgba(28, 17, 12, 0.42)';
  ctx.fillRect(0, VIEW.STAGE_Y, VIEW.W, VIEW.H - VIEW.STAGE_Y);

  const w = 560;
  const h = 548;
  const x = (VIEW.W - w) / 2;
  const y = 132;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
  roundRect(ctx, x + 6, y + 8, w, h, 12);
  ctx.fill();

  const cardGrad = ctx.createLinearGradient(x, y, x, y + h);
  cardGrad.addColorStop(0, '#f5ebd6');
  cardGrad.addColorStop(1, '#dfc598');
  ctx.fillStyle = cardGrad;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();

  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.walnutMid;
  ctx.lineWidth = 1.4;
  roundRect(ctx, x + 9, y + 9, w - 18, h - 18, 8);
  ctx.stroke();

  // Golden sunrise header ribbon
  ctx.fillStyle = '#332015';
  roundRect(ctx, x + 22, y + 22, w - 44, 68, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 23px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ESCAPED INTO THE DAWN', x + w / 2, y + 46);

  ctx.fillStyle = PALETTE.creamWarm;
  ctx.font = `12px ${FONTS.serif}`;
  ctx.fillText(`${esc.codeId} · ${esc.room.name} · ${esc.house.name}`, x + w / 2, y + 72);

  // Score Ledger Breakdown
  let ly = y + 118;
  const rows = [
    ['Escape Base Ledger', `+${db.baseScore}`],
    [`Remaining Lamp Oil (${db.oilSec}s × 4)`, `+${db.oilBonus}`],
    [`Rotation Efficiency (${db.turns} turns)`, db.turnBonus > 0 ? `+${db.turnBonus}` : '—'],
    [`Unaided Deduction (${db.hintsUsed} hints)`, db.hintBonus > 0 ? `+${db.hintBonus}` : '—'],
  ];
  for (const [label, val] of rows) {
    ctx.fillStyle = PALETTE.inkMid;
    ctx.font = `13px ${FONTS.serif}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 36, ly);
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = `bold 13.5px ${FONTS.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(val, x + w - 36, ly);
    ly += 27;
  }

  ctx.fillStyle = PALETTE.brassAged;
  ctx.fillRect(x + 34, ly - 8, w - 68, 1.5);
  ly += 14;
  ctx.fillStyle = PALETTE.oxbloodDark;
  ctx.font = `bold 16px ${FONTS.serif}`;
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL ESCAPE SCORE', x + 36, ly);
  ctx.font = `bold 20px ${FONTS.mono}`;
  ctx.textAlign = 'right';
  ctx.fillText(db.totalScore.toLocaleString('en-US'), x + w - 36, ly);

  // Awarded Keepsake Medallion Box
  const ky = ly + 28;
  ctx.fillStyle = 'rgba(42, 26, 17, 0.92)';
  roundRect(ctx, x + 30, ky, w - 60, 82, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Illustrated golden Keepsake Medallion
  ctx.fillStyle = PALETTE.brassMid;
  ctx.beginPath();
  ctx.arc(x + 76, ky + 41, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawCelestialSymbol(ctx, 'star', x + 76, ky + 41, 13, PALETTE.creamBright);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 10px ${FONTS.sans}`;
  ctx.fillText(`KEEPSAKE AWARDED (${Object.keys(state.campaign.keepsakes).length}/${KEEPSAKES.length})`, x + 114, ky + 22);
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 14.5px ${FONTS.serif}`;
  ctx.fillText(`${db.keepsake.name} · ${db.keepsake.material}`, x + 114, ky + 42);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = `italic 11px ${FONTS.serif}`;
  ctx.fillText(db.keepsake.text, x + 114, ky + 62);

  // Newly earned Feats strip
  const fy = ky + 98;
  const shownFeats = state.newFeatsThisRun.slice(0, 3);
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = `bold 10.5px ${FONTS.sans}`;
  ctx.fillText(
    `FEATS UNLOCKED (${Object.keys(state.campaign.feats).length}/${FEATS.length} TOTAL)`,
    x + 34,
    fy,
  );
  if (shownFeats.length > 0) {
    for (let i = 0; i < shownFeats.length; i++) {
      const fx = x + 32 + i * 168;
      ctx.fillStyle = '#362316';
      roundRect(ctx, fx, fy + 12, 160, 42, 6);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brassMid;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.font = `bold 10px ${FONTS.serif}`;
      ctx.fillText(`★ ${shownFeats[i].title.slice(0, 19)}`, fx + 8, fy + 26);
      ctx.fillStyle = PALETTE.parchment;
      ctx.font = `9px ${FONTS.sans}`;
      ctx.fillText(shownFeats[i].cat, fx + 8, fy + 42);
    }
  } else {
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `italic 11.5px ${FONTS.serif}`;
    ctx.fillText(`Campaign Streak: ${state.campaign.streak} Dawn${state.campaign.streak === 1 ? '' : 's'} · Best Score: ${state.campaign.bestScore}`, x + 34, fy + 28);
  }

  // Action Buttons (Next Room / Atlas / Replay)
  drawActionBtn(ctx, 382, 616, 184, 44, 'Next Room →', PALETTE.greenRich, PALETTE.greenMint, state.hoverId === 'next_room');
  drawActionBtn(ctx, 582, 616, 154, 44, '2,592 Atlas', '#5a3a1e', PALETTE.brassBright, state.hoverId === 'open_atlas');
  drawActionBtn(ctx, 752, 616, 146, 44, 'Replay Seed', PALETTE.oxblood, PALETTE.creamBright, state.hoverId === 'replay_seed');

  ctx.restore();
}

/** Pause or Out-of-Oil compact brass overlay. */
function drawPauseOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(18, 11, 7, 0.66)';
  ctx.fillRect(0, VIEW.STAGE_Y, VIEW.W, VIEW.H - VIEW.STAGE_Y);

  const w = 420;
  const h = 320;
  const x = (VIEW.W - w) / 2;
  const y = 240;

  ctx.fillStyle = '#2d1c13';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  const outOfOil = state.screen === 'out_of_oil';
  ctx.fillStyle = outOfOil ? '#f08b65' : PALETTE.brassBright;
  ctx.font = `bold 22px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(outOfOil ? 'THE LAMP OIL RAN DRY' : 'GIMBAL PAUSED', VIEW.W / 2, y + 48);

  ctx.fillStyle = PALETTE.creamWarm;
  ctx.font = `12.5px ${FONTS.serif}`;
  ctx.fillText(`${state.escape.codeId} · ${state.escape.room.name}`, VIEW.W / 2, y + 84);
  ctx.fillStyle = PALETTE.parchmentMid;
  ctx.font = `11.5px ${FONTS.sans}`;
  ctx.fillText(
    `Escaped: ${Object.keys(state.campaign.escapedSeeds).length}/2,592 · Feats: ${Object.keys(state.campaign.feats).length}/60 · Keepsakes: ${Object.keys(state.campaign.keepsakes).length}/48`,
    VIEW.W / 2,
    y + 116,
  );
  ctx.fillText(
    outOfOil ? 'The observatory settles in darkness. Refill and try again!' : 'All gears held steady. Press P or click Resume to continue.',
    VIEW.W / 2,
    y + 154,
  );

  if (!outOfOil) {
    drawActionBtn(ctx, 468, 452, 160, 42, 'Resume (P)', PALETTE.greenRich, PALETTE.greenMint, state.hoverId === 'resume');
  }
  drawActionBtn(ctx, 644, 452, 168, 42, 'Restart Room', PALETTE.oxblood, PALETTE.creamBright, state.hoverId === 'restart');
  drawActionBtn(ctx, 528, 506, 224, 38, 'Open 2,592-Room Atlas', '#5a3a1e', PALETTE.brassBright, state.hoverId === 'open_atlas');
}

/** Draw crisp vector astronomical glyph for the 8 Celestial Dial symbols. */
export function drawCelestialSymbol(ctx, glyph, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  if (glyph === 'sun') {
    dot(ctx, 0, 0, r * 0.45, color);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(ctx, Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65, Math.cos(a) * r, Math.sin(a) * r, color, 1.6);
    }
  } else if (glyph === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0.4, Math.PI * 2 - 0.4);
    ctx.quadraticCurveTo(-r * 0.2, 0, Math.cos(0.4) * r * 0.85, Math.sin(0.4) * r * 0.85);
    ctx.fill();
  } else if (glyph === 'saturn') {
    dot(ctx, 0, 0, r * 0.46, color);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.05, r * 0.34, -0.45, 0, Math.PI * 2);
    ctx.stroke();
  } else if (glyph === 'comet') {
    dot(ctx, r * 0.35, -r * 0.35, r * 0.36, color);
    line(ctx, 0, 0, -r * 0.9, r * 0.85, color, 1.6);
    line(ctx, r * 0.1, -r * 0.25, -r * 0.85, r * 0.3, color, 1.6);
  } else if (glyph === 'compass') {
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.32, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.32, 0);
    ctx.closePath();
    ctx.stroke();
    line(ctx, -r * 0.75, 0, r * 0.75, 0, color, 1.6);
  } else if (glyph === 'owl') {
    ring(ctx, -r * 0.35, -r * 0.15, r * 0.32, color, 1.6);
    ring(ctx, r * 0.35, -r * 0.15, r * 0.32, color, 1.6);
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, r * 0.2); ctx.lineTo(0, r * 0.65); ctx.lineTo(r * 0.2, r * 0.2);
    ctx.closePath();
    ctx.fill();
  } else if (glyph === 'key') {
    ring(ctx, 0, -r * 0.45, r * 0.36, color, 1.6);
    line(ctx, 0, -r * 0.08, 0, r * 0.85, color, 1.6);
    line(ctx, 0, r * 0.85, r * 0.4, r * 0.85, color, 1.6);
    line(ctx, 0, r * 0.5, r * 0.32, r * 0.5, color, 1.6);
  } else {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.34;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSmallBrassBtn(ctx, x, y, w, h, label, hovered) {
  drawBox(ctx, x, y, w, h, 5, hovered ? '#6b4926' : '#3a2517', hovered ? PALETTE.brassBright : PALETTE.brassMid, 1.4);
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 11px ${FONTS.sans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
}

function drawAtlasTab(ctx, x, y, w, h, label, active, accent, hovered) {
  drawBox(ctx, x, y, w, h, 5, active ? '#4a311c' : (hovered ? '#372316' : '#24170f'), active ? accent : (hovered ? PALETTE.brassMid : '#4a3324'), active ? 2 : 1.2);
  ctx.fillStyle = active ? PALETTE.creamBright : PALETTE.parchment;
  ctx.font = `bold 10.5px ${FONTS.sans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
}

function drawActionBtn(ctx, x, y, w, h, label, fill, stroke, hovered) {
  drawBox(ctx, x, y, w, h, 7, hovered ? PALETTE.brassMid : fill, hovered ? PALETTE.creamBright : stroke, 2);
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 13px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
}
