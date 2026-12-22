// Foreground room furnishings, gravity-responsive elements & shelf curios:
// hearth fireplace with world-up flames, tufted armchair & standing globe,
// walnut writing desk with emerald banker's lamp & oil spill, flopping Persian rug,
// rolling library ladder bridge, articulated observatory cat (8 coat patterns),
// swinging brass chandelier, dust motes, and miniature shelf curios.

import { FONTS, PALETTE } from './config.js';
import { getRoomGravity } from './physics.js';
import { dot, line, ring, roundRect } from './render_props.js';

/** Stone & walnut fireplace with mantel clock, framed planet portrait, and flames bending toward WORLD-UP! */
export function drawFireplace(ctx, state) {
  const x = -176, y = 86, w = 96, h = 158, cx = x + w / 2;

  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(cx - 24, y - 2, 48, 36);
  ctx.fillStyle = '#2b2430';
  ctx.fillRect(cx - 20, y + 2, 40, 28);
  dot(ctx, cx, y + 16, 7, '#d49d56');
  ctx.strokeStyle = PALETTE.creamWarm;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(cx, y + 16, 13, 3.5, -0.3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.walnutDeep;
  ctx.fillRect(x, y + 44, w, h - 44);
  ctx.fillStyle = PALETTE.walnutWarm;
  ctx.fillRect(x - 5, y + 38, w + 10, 10);
  ctx.fillStyle = PALETTE.oakHighlight;
  ctx.fillRect(x - 5, y + 38, w + 10, 2);
  drawMantelClock(ctx, cx, y + 38);
  drawMiniCandle(ctx, x + 12, y + 38);
  drawMiniCandle(ctx, x + w - 12, y + 38);

  ctx.fillStyle = '#47362e';
  ctx.fillRect(x + 8, y + 54, w - 16, h - 54);
  ctx.fillStyle = '#180f0c';
  roundRect(ctx, x + 16, y + 66, w - 32, h - 66, 8);
  ctx.fill();

  const fireCx = cx, fireCy = y + h - 22;
  const glow = ctx.createRadialGradient(fireCx, fireCy, 4, fireCx, fireCy, 66);
  glow.addColorStop(0, 'rgba(255, 198, 96, 0.52)');
  glow.addColorStop(0.55, 'rgba(220, 102, 42, 0.22)');
  glow.addColorStop(1, 'rgba(220, 102, 42, 0)');
  dot(ctx, fireCx, fireCy, 66, glow);

  ctx.fillStyle = '#3b2013';
  ctx.fillRect(fireCx - 22, fireCy + 6, 44, 8);
  ctx.fillStyle = '#5c2d19';
  ctx.fillRect(fireCx - 16, fireCy + 2, 32, 7);

  const { gx, gy } = getRoomGravity(state.angle);
  const upX = -gx, upY = -gy;
  const layers = [
    { len: 34, w: 15, color: 'rgba(224, 84, 34, 0.85)', phase: 0 },
    { len: 26, w: 10, color: 'rgba(244, 152, 48, 0.92)', phase: 1.7 },
    { len: 16, w: 6, color: 'rgba(255, 232, 148, 0.96)', phase: 3.1 },
  ];
  for (const fl of layers) {
    const sway = Math.sin(state.time * 7.5 + fl.phase) * 4;
    const tipX = fireCx + upX * fl.len - upY * sway;
    const tipY = fireCy + upY * fl.len + upX * sway;
    ctx.fillStyle = fl.color;
    ctx.beginPath();
    ctx.moveTo(fireCx - fl.w, fireCy + 4);
    ctx.quadraticCurveTo(fireCx - fl.w * 0.6 + upX * fl.len * 0.5, fireCy + upY * fl.len * 0.5, tipX, tipY);
    ctx.quadraticCurveTo(fireCx + fl.w * 0.6 + upX * fl.len * 0.5, fireCy + upY * fl.len * 0.5, fireCx + fl.w, fireCy + 4);
    ctx.closePath();
    ctx.fill();
  }

  for (let gxBar = x + 22; gxBar <= x + w - 22; gxBar += 10) {
    line(ctx, gxBar, y + h - 18, gxBar, y + h, PALETTE.brassAged, 2);
  }
}

/** Cozy tufted leather armchair + brass standing floor globe & potted fern. */
export function drawArmchairAndGlobe(ctx) {
  const x = -66, y = 166, w = 86, h = 78;
  const cg = ctx.createLinearGradient(x, y, x, y + h);
  cg.addColorStop(0, PALETTE.oxbloodBright);
  cg.addColorStop(0.55, PALETTE.oxblood);
  cg.addColorStop(1, PALETTE.oxbloodDark);
  ctx.fillStyle = cg;
  roundRect(ctx, x + 8, y, w - 16, 48, 12);
  ctx.fill();

  ctx.fillStyle = PALETTE.oxblood;
  roundRect(ctx, x, y + 28, 18, 36, 8);
  ctx.fill();
  roundRect(ctx, x + w - 18, y + 28, 18, 36, 8);
  ctx.fill();

  ctx.fillStyle = '#82282d';
  roundRect(ctx, x + 12, y + 40, w - 24, 24, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.walnutDark;
  ctx.fillRect(x + 12, y + 64, 8, 14);
  ctx.fillRect(x + w - 20, y + 64, 8, 14);

  for (const [tx, ty] of [[x + 28, y + 16], [x + 58, y + 16], [x + 43, y + 28]]) {
    dot(ctx, tx, ty, 2.2, PALETTE.brassAged);
  }
  drawStandingGlobe(ctx, 52, 244);
  drawMiniPlant(ctx, 30, 244, 1.3);
}

/** Walnut writing desk with glowing green banker's lamp, Crystal Lens, open journal & oil spill. */
export function drawWritingDesk(ctx, state) {
  const phys = state.phys;
  const x = 86, y = 160, w = 166, h = 84;
  const lampX = x + 124, lampY = y - 22;

  const oilScale = Math.max(0.35, state.oilLeft / 420);
  const pool = ctx.createRadialGradient(lampX, lampY + 14, 6, lampX, lampY + 14, 108 * oilScale);
  pool.addColorStop(0, 'rgba(255, 224, 134, 0.44)');
  pool.addColorStop(0.5, 'rgba(138, 206, 152, 0.14)');
  pool.addColorStop(1, 'rgba(255, 212, 128, 0)');
  dot(ctx, lampX, lampY + 14, 108 * oilScale, pool);

  ctx.fillStyle = '#180f0a';
  ctx.fillRect(x + 42, y + 14, w - 84, h - 14);
  for (const px of [x + 4, x + w - 44]) {
    ctx.fillStyle = PALETTE.walnutDeep;
    ctx.fillRect(px, y + 12, 40, h - 12);
    ctx.strokeStyle = PALETTE.walnutDark;
    ctx.lineWidth = 1.5;
    for (let d = 0; d < 3; d++) {
      ctx.strokeRect(px + 3, y + 16 + d * 21, 34, 18);
      dot(ctx, px + 20, y + 25 + d * 21, 2.5, PALETTE.brassGold);
    }
  }

  ctx.fillStyle = PALETTE.walnutWarm;
  ctx.fillRect(x - 2, y, w + 4, 14);
  ctx.fillStyle = PALETTE.greenDeep;
  ctx.fillRect(x + 14, y + 2, w - 28, 5);
  ctx.fillStyle = PALETTE.oakHighlight;
  ctx.fillRect(x - 2, y, w + 4, 2);

  ctx.fillStyle = PALETTE.creamWarm;
  ctx.fillRect(x + 26, y - 5, 42, 7);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillRect(x + 46, y - 5, 2, 7);
  ctx.strokeStyle = PALETTE.creamBright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 74, y - 3);
  ctx.quadraticCurveTo(x + 84, y - 24, x + 90, y - 28);
  ctx.stroke();

  if (!state.collected.lens) {
    dot(ctx, x + 14, y - 10, 7, 'rgba(180, 232, 238, 0.72)');
    ring(ctx, x + 14, y - 10, 7, PALETTE.brassBright, 2.2);
    line(ctx, x + 19, y - 5, x + 25, y + 1, PALETTE.brassBright, 2.2);
  }
  if (!state.collected.marble) {
    dot(ctx, x + 88, y - 4, 4.5, '#6db6e8');
    dot(ctx, x + 86.5, y - 5.5, 1.4, '#ffffff');
  }

  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(lampX - 11, y - 4, 22, 5);
  ctx.fillRect(lampX - 2.5, lampY + 2, 5, 20);
  dot(ctx, lampX, lampY + 4, 7, PALETTE.lampGlow);

  const sg = ctx.createLinearGradient(lampX - 18, lampY - 8, lampX + 18, lampY + 4);
  sg.addColorStop(0, PALETTE.greenDeep);
  sg.addColorStop(0.45, PALETTE.greenLamp);
  sg.addColorStop(1, PALETTE.greenDeep);
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(lampX - 18, lampY + 4);
  ctx.quadraticCurveTo(lampX, lampY - 14, lampX + 18, lampY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (phys.oilSpilled && phys.oilSpillProgress > 0.05) {
    const p = phys.oilSpillProgress;
    ctx.fillStyle = 'rgba(218, 148, 42, 0.78)';
    ctx.beginPath();
    ctx.ellipse(lampX - 8, y + 2, 18 * p, 4 * p, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(lampX - 16, y + 2, 4, 34 * p);
    dot(ctx, lampX - 14, y + 36 * p, 3.2, 'rgba(218, 148, 42, 0.85)');
  }
}

/** Woven Persian rug with gravity-flopping corner revealing the engraved brass floor plate. */
export function drawRug(ctx, state) {
  const esc = state.escape, flop = state.phys.rugFlop;
  const x = -172, y = 244, w = 344, h = 16;

  if (flop > 0.15) {
    ctx.fillStyle = PALETTE.brassMid;
    ctx.fillRect(x + w - 76, y + 2, 64, 14);
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + w - 76, y + 2, 64, 14);
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = `bold 9.5px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${esc.digits[1]}-${esc.digits[2]}`, x + w - 44, y + 9);
  }

  const mainW = w - flop * 74;
  ctx.fillStyle = esc.room.rug;
  ctx.fillRect(x, y, mainW, h);
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 4, y + 3, mainW - 8, h - 6);

  ctx.fillStyle = PALETTE.creamWarm;
  for (let mx = x + 18; mx < x + mainW - 18; mx += 26) {
    ctx.beginPath();
    ctx.moveTo(mx, y + 4);
    ctx.lineTo(mx + 6, y + 8);
    ctx.lineTo(mx, y + 12);
    ctx.lineTo(mx - 6, y + 8);
    ctx.closePath();
    ctx.fill();
  }
  for (let fy = y + 2; fy <= y + h - 2; fy += 3.5) {
    line(ctx, x - 6, fy, x, fy, PALETTE.creamWarm, 1.2);
  }

  if (flop > 0.12) {
    const foldX = x + mainW;
    ctx.fillStyle = PALETTE.parchmentMid;
    ctx.beginPath();
    ctx.moveTo(foldX, y);
    ctx.lineTo(foldX - 24 * flop, y - 28 * flop);
    ctx.lineTo(foldX - 8 * flop, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.oxbloodDark;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

/** Rolling oak library ladder on brass track (becomes a horizontal bridge at 90° and 270°). */
export function drawRollingLadder(ctx) {
  const lx = -102, topY = -212, botY = 244;
  ctx.fillStyle = PALETTE.brassGold;
  ctx.fillRect(-254, topY - 4, 168, 4);
  line(ctx, lx - 10, topY, lx - 10, botY, PALETTE.walnutWarm, 4.5);
  line(ctx, lx + 10, topY, lx + 10, botY, PALETTE.walnutWarm, 4.5);
  line(ctx, lx - 11, topY, lx - 11, botY, PALETTE.oakHighlight, 1.3);
  line(ctx, lx + 9, topY, lx + 9, botY, PALETTE.oakHighlight, 1.3);
  for (let ry = topY + 20; ry < botY - 8; ry += 24) {
    ctx.fillStyle = PALETTE.walnutLight;
    ctx.fillRect(lx - 10, ry, 20, 4);
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(lx - 10, ry + 4, 20, 1.5);
  }
  dot(ctx, lx - 10, topY - 2, 4, PALETTE.brassBright);
  dot(ctx, lx + 10, topY - 2, 4, PALETTE.brassBright);
}

/** Articulated illustrated Observatory Cat in 8 coat patterns, relocating & flicking tail annoyed. */
export function drawCat(ctx, state) {
  const coat = state.escape.house.catCoat;
  const phys = state.phys;
  const coats = {
    marmalade: { body: '#c87132', belly: '#f0cfa0', stripe: '#8f4418', eye: '#73b357' },
    tuxedo: { body: '#27262a', belly: '#f0eadc', stripe: '#171619', eye: '#d9b54c' },
    tortoise: { body: '#452b20', belly: '#c97e42', stripe: '#22140f', eye: '#d9a441' },
    midnight: { body: '#1f2029', belly: '#323544', stripe: '#12131a', eye: '#e3c059' },
    calico: { body: '#f0e4ce', belly: '#ffffff', stripe: '#ba5e2b', eye: '#6ba867' },
    smoky: { body: '#676d75', belly: '#c6cbd1', stripe: '#42464d', eye: '#d8b454' },
    russet: { body: '#8c3b28', belly: '#dca578', stripe: '#592014', eye: '#8dc46a' },
    cream: { body: '#e6d3b3', belly: '#f7efe0', stripe: '#7a5c44', eye: '#659ec7' },
  };
  const pal = coats[coat] || coats.marmalade;

  ctx.save();
  ctx.translate(phys.catPos.x, phys.catPos.y);
  ctx.rotate(-state.angle);

  const breathe = Math.sin(state.time * 2.4) * 1.1;
  const annoyed = phys.catAnnoyed > 0.3 || phys.catBlockingLadder;
  const tailWag = Math.sin(state.time * (annoyed ? 8.5 : 2.2)) * (annoyed ? 11 : 4);

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 11, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = pal.body;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(13, 4);
  ctx.quadraticCurveTo(24, -4 + tailWag * 0.5, 22 + tailWag * 0.4, -14);
  ctx.stroke();

  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 10 + breathe * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(-2, 5, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const sx of [-4, 2, 8]) line(ctx, sx, -7, sx + 1, -1, pal.stripe, 2);

  const earPin = annoyed ? 3 : 0;
  dot(ctx, -12, -5, 8.5, pal.body);
  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.moveTo(-18, -10);
  ctx.lineTo(-20 - earPin, -19 + earPin);
  ctx.lineTo(-12, -13);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, -13);
  ctx.lineTo(-6 + earPin, -19 + earPin);
  ctx.lineTo(-4, -10);
  ctx.closePath();
  ctx.fill();

  if (annoyed) {
    ctx.fillStyle = pal.eye;
    ctx.fillRect(-17, -7, 4, 2.6);
    ctx.fillRect(-11, -7, 4, 2.6);
    ctx.fillStyle = '#140d09';
    ctx.fillRect(-15.5, -7, 1.3, 2.6);
    ctx.fillRect(-9.5, -7, 1.3, 2.6);
  } else {
    ctx.strokeStyle = '#1b120c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-15, -5, 2.3, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-9, -5, 2.3, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  dot(ctx, -12, -2.5, 1.5, '#d98a82');

  if (phys.catBlockingLadder && !phys.catFed) {
    ctx.fillStyle = PALETTE.creamBright;
    ctx.strokeStyle = PALETTE.oxblood;
    ctx.lineWidth = 1.4;
    roundRect(ctx, -28, -32, 56, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.oxbloodDark;
    ctx.font = `bold 8px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FEED ME!', 0, -25);
  }
  ctx.restore();
}

/** Brass Chandelier hanging from ceiling rosette, swinging dynamically to world-DOWN! */
export function drawChandelier(ctx, state) {
  ctx.save();
  ctx.translate(0, -236);
  dot(ctx, 0, 0, 11, PALETTE.brassGold);
  ring(ctx, 0, 0, 11, PALETTE.brassShadow, 2);

  ctx.rotate(state.phys.chandelierAngle);
  const chainLen = 84;
  line(ctx, 0, 4, 0, chainLen, PALETTE.brassMid, 3);
  for (let cy = 12; cy < chainLen; cy += 10) {
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, cy, 3, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const chGlow = ctx.createRadialGradient(0, chainLen + 10, 8, 0, chainLen + 10, 130);
  chGlow.addColorStop(0, 'rgba(255, 218, 128, 0.36)');
  chGlow.addColorStop(0.55, 'rgba(242, 168, 72, 0.12)');
  chGlow.addColorStop(1, 'rgba(242, 168, 72, 0)');
  dot(ctx, 0, chainLen + 10, 130, chGlow);

  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 3.2;
  for (const armX of [-42, -22, 22, 42]) {
    ctx.beginPath();
    ctx.moveTo(0, chainLen + 14);
    ctx.quadraticCurveTo(armX * 0.65, chainLen + 26, armX, chainLen + 8);
    ctx.stroke();
  }
  dot(ctx, 0, chainLen + 14, 7, PALETTE.brassGold);
  ctx.fillStyle = PALETTE.brassGold;
  ctx.beginPath();
  ctx.moveTo(-4, chainLen + 20);
  ctx.lineTo(0, chainLen + 31);
  ctx.lineTo(4, chainLen + 20);
  ctx.closePath();
  ctx.fill();

  for (const cx of [-42, -22, 0, 22, 42]) {
    const cy = cx === 0 ? chainLen + 2 : chainLen + 8;
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fillRect(cx - 5, cy, 10, 3);
    ctx.fillStyle = PALETTE.creamBright;
    ctx.fillRect(cx - 2.2, cy - 11, 4.4, 11);
    const flick = Math.sin(state.time * 9 + cx) * 1.2;
    ctx.fillStyle = '#ffdf88';
    ctx.beginPath();
    ctx.ellipse(cx + flick * 0.4, cy - 16, 2.8, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Dust motes drifting downward in world space (falling sideways at 90°/270°). */
export function drawDustMotes(ctx, state) {
  for (const m of state.phys.motes) {
    dot(ctx, m.x, m.y, m.r, `rgba(252, 232, 178, ${m.alpha})`);
  }
}

// ---- Miniature illustrated shelf & pigeonhole curios ----

export function drawPigeonholeCurio(ctx, cx, by, kind) {
  if (kind === 'armillary') {
    ring(ctx, cx, by - 13, 9, PALETTE.brassGold, 1.4);
    ctx.beginPath();
    ctx.ellipse(cx, by - 13, 9, 3.5, 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassAged;
    ctx.fillRect(cx - 5, by - 3, 10, 3);
  } else if (kind === 'scrolls') {
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = PALETTE.creamWarm;
      ctx.fillRect(cx + i * 7 - 2.5, by - 22, 5, 21);
      ctx.fillStyle = PALETTE.oxblood;
      ctx.fillRect(cx + i * 7 - 2.5, by - 13, 5, 2.5);
    }
  } else if (kind === 'mortar') {
    ctx.fillStyle = '#8e8474';
    ctx.beginPath();
    ctx.arc(cx, by - 9, 9, 0, Math.PI);
    ctx.fill();
    line(ctx, cx + 2, by - 10, cx + 8, by - 21, PALETTE.creamWarm, 2.5);
  } else if (kind === 'specimen') {
    ctx.fillStyle = 'rgba(186, 224, 214, 0.32)';
    ctx.fillRect(cx - 7, by - 22, 14, 21);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.ellipse(cx - 3, by - 12, 3, 5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + 3, by - 12, 3, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'globe') {
    drawMiniGlobe(ctx, cx, by, 9);
  } else {
    line(ctx, cx, by - 22, cx - 7, by - 3, PALETTE.brassBright, 1.8);
    line(ctx, cx, by - 22, cx + 7, by - 3, PALETTE.brassBright, 1.8);
  }
}

export function drawMiniPlant(ctx, cx, by, scale = 1) {
  ctx.save();
  ctx.translate(cx, by);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.terracotta;
  ctx.beginPath();
  ctx.moveTo(-7, -11);
  ctx.lineTo(7, -11);
  ctx.lineTo(5, 0);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.greenLamp;
  ctx.lineWidth = 2;
  for (const ang of [-1.1, -0.5, 0, 0.5, 1.1]) {
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(Math.sin(ang) * 9, -20, Math.sin(ang) * 13, -15 - Math.cos(ang) * 8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMiniTelescope(ctx, cx, by) {
  line(ctx, cx - 12, by - 11, cx + 12, by - 17, PALETTE.brassGold, 3.2);
  line(ctx, cx, by - 13, cx - 6, by, PALETTE.walnutDark, 1.6);
  line(ctx, cx, by - 13, cx + 6, by, PALETTE.walnutDark, 1.6);
}

export function drawMiniHourglass(ctx, cx, by) {
  ctx.fillStyle = PALETTE.brassGold;
  ctx.fillRect(cx - 6, by - 22, 12, 2.5);
  ctx.fillRect(cx - 6, by - 2.5, 12, 2.5);
  ctx.fillStyle = 'rgba(220, 238, 238, 0.45)';
  ctx.beginPath();
  ctx.moveTo(cx - 5, by - 20);
  ctx.lineTo(cx + 5, by - 20);
  ctx.lineTo(cx, by - 11);
  ctx.lineTo(cx + 5, by - 3);
  ctx.lineTo(cx - 5, by - 3);
  ctx.lineTo(cx, by - 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  ctx.beginPath();
  ctx.moveTo(cx - 4, by - 3);
  ctx.lineTo(cx + 4, by - 3);
  ctx.lineTo(cx, by - 9);
  ctx.closePath();
  ctx.fill();
}

export function drawMiniScrolls(ctx, cx, by) {
  for (let i = 0; i < 3; i++) {
    dot(ctx, cx - 5 + i * 5, by - 4 - (i === 1 ? 4 : 0), 3.2, PALETTE.creamWarm);
    ring(ctx, cx - 5 + i * 5, by - 4 - (i === 1 ? 4 : 0), 3.2, PALETTE.parchmentEdge, 0.8);
  }
}

export function drawMiniGlobe(ctx, cx, by, r) {
  dot(ctx, cx, by - r - 5, r, '#38646e');
  dot(ctx, cx - r * 0.25, by - r - 6, r * 0.45, '#8b9963');
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, by - r - 5, r + 2, -Math.PI * 0.7, Math.PI * 0.6);
  ctx.stroke();
  ctx.fillStyle = PALETTE.walnutDark;
  ctx.fillRect(cx - 6, by - 4, 12, 4);
}

export function drawStandingGlobe(ctx, cx, by) {
  line(ctx, cx, by - 26, cx - 9, by, PALETTE.walnutMid, 3);
  line(ctx, cx, by - 26, cx + 9, by, PALETTE.walnutMid, 3);
  drawMiniGlobe(ctx, cx, by - 22, 13);
}

export function drawMiniBottle(ctx, cx, by, color) {
  ctx.fillStyle = color;
  ctx.fillRect(cx - 5, by - 16, 10, 16);
  ctx.fillRect(cx - 2.5, by - 22, 5, 6);
  ctx.fillStyle = PALETTE.creamBright;
  ctx.fillRect(cx - 4, by - 11, 8, 5);
}

export function drawMiniCandle(ctx, cx, by) {
  ctx.fillStyle = PALETTE.brassGold;
  ctx.fillRect(cx - 5, by - 3, 10, 3);
  ctx.fillStyle = PALETTE.creamBright;
  ctx.fillRect(cx - 2, by - 15, 4, 12);
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.beginPath();
  ctx.ellipse(cx, by - 18, 2.2, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMantelClock(ctx, cx, by) {
  ctx.fillStyle = PALETTE.walnutDark;
  ctx.beginPath();
  ctx.arc(cx, by - 10, 11, Math.PI, 0);
  ctx.lineTo(cx + 12, by);
  ctx.lineTo(cx - 12, by);
  ctx.closePath();
  ctx.fill();
  dot(ctx, cx, by - 10, 6.5, PALETTE.creamBright);
}
