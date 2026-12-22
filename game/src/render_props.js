// Architectural room-interior illustration helpers and back-wall props:
// back wall & wainscot, 180° gold-leaf ceiling inscription, arched observatory window
// (8 weather scenes + dawn), floor-to-ceiling bookshelves (36+ books + sliding hollow book),
// pigeonholes + 8 apothecary jars + 6 drawers, constellation star chart,
// world-level tilted glass aquarium with floating key, brass marble maze, and grandfather clock.

import { FONTS, PALETTE } from './config.js';
import { drawMiniBottle, drawMiniCandle, drawMiniGlobe, drawMiniHourglass, drawMiniPlant, drawMiniScrolls, drawMiniTelescope, drawPigeonholeCurio } from './render_furnishings.js';

export function dot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function ring(ctx, x, y, r, stroke, lw = 1.5) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

export function line(ctx, x1, y1, x2, y2, stroke, lw = 1.5) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function parseHex(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lightenHex(hex, amt) {
  const c = parseHex(hex);
  return `rgb(${Math.min(255, c[0] + amt)}, ${Math.min(255, c[1] + amt)}, ${Math.min(255, c[2] + amt)})`;
}

export function shadeHex(hex, amt) {
  const c = parseHex(hex);
  return `rgb(${Math.max(0, c[0] + amt)}, ${Math.max(0, c[1] + amt)}, ${Math.max(0, c[2] + amt)})`;
}

export function lerpColor(hexA, hexB, t) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)}, ${Math.round(a[1] + (b[1] - a[1]) * t)}, ${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

/** Warm walnut wainscot back wall, plank floor, carved ceiling cornice & inverted ceiling verse. */
export function drawRoomBackWall(ctx, state) {
  const esc = state.escape;
  const wallGrad = ctx.createRadialGradient(0, -20, 40, 0, 0, 315);
  wallGrad.addColorStop(0, lightenHex(esc.room.wall, 24));
  wallGrad.addColorStop(0.65, esc.room.wall);
  wallGrad.addColorStop(1, '#1d120c');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-306, -306, 612, 612);

  for (let x = -270; x <= 270; x += 24) {
    line(ctx, x, -236, x, 244, 'rgba(20, 11, 6, 0.28)', 1);
  }
  ctx.fillStyle = PALETTE.walnutDeep;
  ctx.fillRect(-280, 46, 560, 10);
  ctx.fillStyle = PALETTE.brassAged;
  ctx.fillRect(-280, 46, 560, 2);

  const floorGrad = ctx.createLinearGradient(0, 244, 0, 304);
  floorGrad.addColorStop(0, esc.room.wood);
  floorGrad.addColorStop(1, PALETTE.walnutDark);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(-304, 244, 608, 64);
  for (let y = 252; y < 304; y += 11) {
    line(ctx, -300, y, 300, y, 'rgba(20, 10, 5, 0.45)', 1);
  }

  const ceilGrad = ctx.createLinearGradient(0, -304, 0, -232);
  ceilGrad.addColorStop(0, PALETTE.walnutDark);
  ceilGrad.addColorStop(1, esc.room.wood);
  ctx.fillStyle = ceilGrad;
  ctx.fillRect(-304, -304, 608, 72);
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(-276, -235, 552, 3);
  ctx.fillStyle = PALETTE.brassAged;
  ctx.fillRect(-276, -274, 552, 2);

  for (const side of [-1, 1]) {
    const px = side < 0 ? -304 : 262;
    const pGrad = ctx.createLinearGradient(px, 0, px + 42, 0);
    pGrad.addColorStop(0, PALETTE.walnutDark);
    pGrad.addColorStop(0.5, esc.room.wood);
    pGrad.addColorStop(1, PALETTE.walnutDark);
    ctx.fillStyle = pGrad;
    ctx.fillRect(px, -240, 42, 488);
    for (const by of [-220, -60, 100, 224]) {
      dot(ctx, side < 0 ? -268 : 268, by, 3.5, PALETTE.brassGold);
    }
  }

  drawCeilingInscription(ctx, state);
}

/** Gold-leaf cornice inscription: upside down at 0°, right-side-up and legible at 180°. */
function drawCeilingInscription(ctx, state) {
  ctx.save();
  ctx.translate(0, -254);
  ctx.rotate(Math.PI);
  ctx.fillStyle = '#291711';
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 1.6;
  roundRect(ctx, -188, -14, 376, 28, 4);
  ctx.fill();
  ctx.stroke();
  for (const sx of [-180, 180]) {
    dot(ctx, sx, -8, 2, PALETTE.brassBright);
    dot(ctx, sx, 8, 2, PALETTE.brassBright);
  }
  ctx.fillStyle = state.clues.ceiling ? PALETTE.brassBright : '#e4c475';
  ctx.font = `bold 11.5px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.escape.ceilingInscription, 0, 1);
  ctx.restore();
}

/** Arched observatory window with moon, 8 weather scenes, or golden dawn sunrise. */
export function drawObservatoryWindow(ctx, state) {
  const esc = state.escape;
  const dawn = state.phys.dawnFactor;
  const x = -72, y = -224, w = 144, h = 158;
  const archR = w / 2, archCy = y + archR;

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, archCy, archR - 4, Math.PI, 0, false);
  ctx.lineTo(x + w - 4, y + h - 4);
  ctx.lineTo(x + 4, y + h - 4);
  ctx.closePath();

  const skyGrad = ctx.createLinearGradient(0, y, 0, y + h);
  if (dawn > 0.1) {
    skyGrad.addColorStop(0, lerpColor(PALETTE.nightSky, PALETTE.dawnTop, dawn));
    skyGrad.addColorStop(0.55, lerpColor(PALETTE.nightMid, PALETTE.dawnMid, dawn));
    skyGrad.addColorStop(1, lerpColor('#2d435e', PALETTE.dawnGold, dawn));
  } else {
    skyGrad.addColorStop(0, '#121b2d');
    skyGrad.addColorStop(0.58, '#1e304a');
    skyGrad.addColorStop(1, '#31445c');
  }
  ctx.fillStyle = skyGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  const weather = esc.house.weather;
  for (let i = 0; i < esc.skyParticles.length; i++) {
    const p = esc.skyParticles[i];
    const px = x + p.x * w, py = y + p.y * h;
    if (dawn < 0.7) {
      const tw = 0.5 + 0.5 * Math.sin(state.time * 2.2 * p.speed + p.phase);
      dot(ctx, px, py, p.size * 0.75, `rgba(246, 238, 210, ${(1 - dawn) * (0.35 + tw * 0.6)})`);
    }
    if (weather === 'snow') {
      const sy = y + ((p.y * h + state.time * 18 * p.speed) % h);
      const sx = x + ((p.x * w + Math.sin(state.time + p.phase) * 8 + w) % w);
      dot(ctx, sx, sy, 1.8, 'rgba(240, 245, 255, 0.75)');
    } else if (weather === 'rain') {
      const ry = y + ((p.y * h + state.time * 75 * p.speed) % h);
      line(ctx, px, ry, px - 3, ry + 11, 'rgba(180, 214, 230, 0.42)', 1);
    }
  }

  if (dawn > 0.3) {
    const sunGrad = ctx.createRadialGradient(0, y + h - 18, 4, 0, y + h - 18, 64);
    sunGrad.addColorStop(0, '#fff4cf');
    sunGrad.addColorStop(0.45, 'rgba(247, 208, 138, 0.85)');
    sunGrad.addColorStop(1, 'rgba(247, 208, 138, 0)');
    dot(ctx, 0, y + h - 18, 64, sunGrad);
  } else {
    if (weather === 'aurora') {
      const au = ctx.createLinearGradient(x, y + 25, x + w, y + 90);
      au.addColorStop(0, 'rgba(102, 200, 152, 0)');
      au.addColorStop(0.45, 'rgba(116, 208, 166, 0.34)');
      au.addColorStop(0.75, 'rgba(218, 178, 132, 0.25)');
      au.addColorStop(1, 'rgba(102, 200, 152, 0)');
      ctx.fillStyle = au;
      ctx.fillRect(x, y + 20, w, 82);
    }
    if (weather === 'comet' || weather === 'meteors') {
      line(ctx, -42, y + 48, 14, y + 32, 'rgba(248, 224, 168, 0.72)', 2);
      dot(ctx, 14, y + 32, 3.2, '#fff5d8');
    }
    const moonX = 20, moonY = y + 54;
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 36);
    halo.addColorStop(0, weather === 'eclipse' ? 'rgba(218, 122, 62, 0.55)' : 'rgba(246, 238, 210, 0.42)');
    halo.addColorStop(1, 'rgba(246, 238, 210, 0)');
    dot(ctx, moonX, moonY, 36, halo);
    dot(ctx, moonX, moonY, 16, weather === 'eclipse' ? '#c96838' : PALETTE.moonCream);
    if (weather === 'crescent') dot(ctx, moonX + 6, moonY - 3, 14, '#1b2b43');
    else if (weather === 'eclipse') dot(ctx, moonX + 1.5, moonY, 13.5, '#171c2b');
    if (weather === 'fog') {
      ctx.fillStyle = 'rgba(222, 198, 155, 0.22)';
      ctx.fillRect(x, y + 105, w, 55);
    }
  }

  ctx.fillStyle = dawn > 0.3 ? 'rgba(56, 40, 48, 0.62)' : 'rgba(13, 18, 28, 0.78)';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h - 22);
  ctx.arc(-32, y + h - 18, 22, Math.PI, 0);
  ctx.lineTo(24, y + h - 26);
  ctx.lineTo(38, y + h - 42);
  ctx.lineTo(54, y + h - 24);
  ctx.lineTo(x + w, y + h - 18);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  line(ctx, 0, y + 4, 0, y + h - 4, PALETTE.walnutDark, 4);
  line(ctx, x + 4, y + 86, x + w - 4, y + 86, PALETTE.walnutDark, 4);
  line(ctx, x + 4, y + 122, x + w - 4, y + 122, PALETTE.walnutDark, 4);
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, archCy, archR - 14, Math.PI, 0);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.walnutWarm;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, archCy, archR - 2, Math.PI, 0, false);
  ctx.lineTo(x + w - 2, y + h - 2);
  ctx.lineTo(x + 2, y + h - 2);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = PALETTE.walnutDeep;
  ctx.fillRect(x - 6, y + h - 5, w + 12, 10);
  ctx.fillStyle = PALETTE.brassGold;
  ctx.fillRect(x - 6, y + h - 5, w + 12, 2);
  drawMiniPlant(ctx, -44, y + h - 6, 0.9);
  drawMiniTelescope(ctx, 36, y + h - 6);
  ctx.restore();
}

/** Floor-to-ceiling left bookshelves with 36+ varied books, sliding loose books & open hollow book. */
export function drawBookshelves(ctx, state) {
  const esc = state.escape, phys = state.phys;
  const bx = -256, by = -226, bw = 166, bh = 274;

  ctx.fillStyle = '#1b110b';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = esc.room.wood;
  ctx.lineWidth = 6;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(bx - 2, by - 2, 14, 4);
  ctx.fillRect(bx + bw - 12, by - 2, 14, 4);

  for (let s = 0; s < esc.shelves.length; s++) {
    const shelf = esc.shelves[s], sy = shelf.y;
    ctx.fillStyle = PALETTE.walnutWarm;
    ctx.fillRect(bx + 3, sy, bw - 6, 8);
    ctx.fillStyle = PALETTE.oakHighlight;
    ctx.fillRect(bx + 3, sy, bw - 6, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(bx + 3, sy + 8, bw - 6, 4);

    for (let i = 0; i < shelf.books.length; i++) {
      const b = shelf.books[i];
      const slidePx = b.isLoose ? phys.bookSlide * b.slideLimit : 0;
      ctx.save();
      ctx.translate(b.baseX + slidePx + b.w / 2, sy);
      ctx.rotate(b.isLoose ? b.tilt + phys.bookSlide * 0.12 : b.tilt);

      const g = ctx.createLinearGradient(-b.w / 2, 0, b.w / 2, 0);
      g.addColorStop(0, shadeHex(b.color, -26));
      g.addColorStop(0.35, lightenHex(b.color, 18));
      g.addColorStop(1, shadeHex(b.color, -34));
      ctx.fillStyle = g;
      ctx.fillRect(-b.w / 2, -b.h, b.w, b.h);
      ctx.strokeStyle = 'rgba(15, 8, 4, 0.55)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-b.w / 2, -b.h, b.w, b.h);

      ctx.fillStyle = b.bandColor;
      ctx.fillRect(-b.w / 2 + 1, -b.h + 5, b.w - 2, 2);
      ctx.fillRect(-b.w / 2 + 1, -9, b.w - 2, 2);
      if (b.bands >= 2) ctx.fillRect(-b.w / 2 + 1, -b.h + 10, b.w - 2, 1.2);

      if (b.letter) {
        ctx.fillStyle = PALETTE.creamBright;
        ctx.font = `bold 9px ${FONTS.serif}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.letter, 0, -b.h * 0.52);
      }
      if (b.giltDigit !== null) {
        ctx.fillStyle = '#24140d';
        ctx.fillRect(-b.w / 2 + 1.5, -b.h * 0.64, b.w - 3, 14);
        ctx.fillStyle = PALETTE.brassBright;
        ctx.font = `bold 11px ${FONTS.serif}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.giltDigit), 0, -b.h * 0.5);
      }
      if (b.isHollow && phys.hollowOpen > 0.2) {
        const openAmt = phys.hollowOpen;
        ctx.save();
        ctx.translate(b.w / 2, -b.h * 0.25);
        ctx.rotate(openAmt * 0.56);
        ctx.fillStyle = PALETTE.creamWarm;
        ctx.fillRect(0, -b.h * 0.74, 20 * openAmt, b.h * 0.74);
        ctx.fillStyle = PALETTE.oxbloodDark;
        ctx.fillRect(3, -b.h * 0.6, 14 * openAmt, b.h * 0.48);
        const needsItem = (esc.keySource === 'hollow_book' && !state.collected.vault_key) || (esc.keySource !== 'hollow_book' && !state.collected.marble);
        if (needsItem) {
          dot(ctx, 10 * openAmt, -b.h * 0.36, 10 * openAmt, 'rgba(255, 228, 138, 0.35)');
          dot(ctx, 10 * openAmt, -b.h * 0.38, 4.4, esc.keySource === 'hollow_book' ? PALETTE.brassBright : '#79b8e3');
          if (esc.keySource === 'hollow_book') {
            ctx.fillRect(8.8 * openAmt, -b.h * 0.34, 2.4, 12);
            ctx.fillRect(11 * openAmt, -b.h * 0.14, 3.2, 2);
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    if (s === 0) drawMiniPlant(ctx, -104, sy, 0.85);
    if (s === 2) drawMiniHourglass(ctx, -103, sy);
    if (s === 3) drawMiniScrolls(ctx, -108, sy);
  }

  ctx.fillStyle = PALETTE.walnutWarm;
  ctx.fillRect(bx + 3, 42, bw - 6, 8);
  drawMiniGlobe(ctx, -224, 42, 13);
  drawMiniBottle(ctx, -184, 42, '#3a7a62');
  drawMiniCandle(ctx, -148, 42);
}

/** Pigeonhole curio cabinet, 8 colored apothecary jars, and 6 labeled drawers. */
export function drawApothecaryCabinet(ctx, state) {
  const esc = state.escape;
  const ax = 90, ay = -226, aw = 168, ah = 208;

  ctx.fillStyle = '#20140d';
  ctx.fillRect(ax, ay, aw, ah);
  ctx.strokeStyle = esc.room.wood;
  ctx.lineWidth = 5;
  ctx.strokeRect(ax, ay, aw, ah);

  const cw = (aw - 12) / 3, ch = 34;
  for (let i = 0; i < 6; i++) {
    const px = ax + 6 + (i % 3) * cw, py = ay + 6 + Math.floor(i / 3) * ch;
    ctx.fillStyle = '#180f0a';
    ctx.fillRect(px + 1, py + 1, cw - 2, ch - 2);
    ctx.strokeStyle = PALETTE.walnutWarm;
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, cw, ch);
    drawPigeonholeCurio(ctx, px + cw / 2, py + ch - 4, esc.pigeonholes[i].kind);
  }

  const jarShelfY = ay + 128;
  ctx.fillStyle = '#19100b';
  ctx.fillRect(ax + 4, ay + 78, aw - 8, 52);
  ctx.fillStyle = PALETTE.walnutWarm;
  ctx.fillRect(ax + 3, jarShelfY, aw - 6, 7);
  ctx.fillStyle = PALETTE.oakHighlight;
  ctx.fillRect(ax + 3, jarShelfY, aw - 6, 2);

  for (let i = 0; i < esc.jars.length; i++) {
    const j = esc.jars[i], jx = ax + 14 + i * 19.5;
    const collectedTreat = j.isTreat && state.collected.treat;
    ctx.save();
    ctx.globalAlpha = collectedTreat ? 0.45 : 1;
    ctx.fillStyle = 'rgba(210, 232, 230, 0.22)';
    roundRect(ctx, jx - j.width / 2, jarShelfY - j.height, j.width, j.height, 3);
    ctx.fill();
    const liqH = (j.height - 6) * j.fill;
    ctx.fillStyle = j.color;
    roundRect(ctx, jx - j.width / 2 + 2, jarShelfY - liqH - 1, j.width - 4, liqH, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 235, 0.45)';
    ctx.fillRect(jx - j.width / 2 + 2, jarShelfY - j.height + 4, 2, j.height - 8);
    ctx.fillStyle = j.isTreat ? PALETTE.creamBright : PALETTE.parchment;
    ctx.fillRect(jx - j.width / 2 + 1, jarShelfY - j.height * 0.55, j.width - 2, 7);
    if (j.isTreat && !collectedTreat) {
      ctx.strokeStyle = PALETTE.brassBright;
      ctx.lineWidth = 1;
      ctx.strokeRect(jx - j.width / 2 + 1, jarShelfY - j.height * 0.55, j.width - 2, 7);
    }
    ctx.fillStyle = '#9c6e42';
    ctx.fillRect(jx - 4, jarShelfY - j.height - 4, 8, 5);
    ctx.restore();
  }

  const dw = (aw - 14) / 3, dh = 30;
  for (let i = 0; i < 6; i++) {
    const dx = ax + 7 + (i % 3) * dw, dy = ay + 140 + Math.floor(i / 3) * (dh + 3);
    const dg = ctx.createLinearGradient(dx, dy, dx, dy + dh);
    dg.addColorStop(0, PALETTE.walnutWarm);
    dg.addColorStop(1, PALETTE.walnutDeep);
    ctx.fillStyle = dg;
    ctx.fillRect(dx + 1, dy + 1, dw - 2, dh - 2);
    ctx.strokeStyle = PALETTE.walnutDark;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(dx + 1, dy + 1, dw - 2, dh - 2);
    ctx.fillStyle = PALETTE.creamWarm;
    ctx.fillRect(dx + 7, dy + 5, dw - 14, 9);
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = `bold 6.5px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(esc.drawers[i].label, dx + dw / 2, dy + 9.5);
    ctx.fillStyle = PALETTE.brassGold;
    ctx.beginPath();
    ctx.arc(dx + dw / 2, dy + 22, 4.5, 0, Math.PI);
    ctx.fill();
  }
}

/** Gold-framed Constellation Star Chart below the arched window. */
export function drawConstellationChart(ctx, state) {
  const esc = state.escape;
  const x = -70, y = -50, w = 140, h = 92;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(x + 3, y + 4, w, h);
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = '#18263a';
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(216, 171, 76, 0.25)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(0, y + h / 2, 54, 34, 0, 0, Math.PI * 2);
  ctx.stroke();
  line(ctx, x + 6, y + h / 2, x + w - 6, y + h / 2, 'rgba(216, 171, 76, 0.25)', 0.8);
  line(ctx, 0, y + 6, 0, y + h - 6, 'rgba(216, 171, 76, 0.25)', 0.8);

  const stars = esc.constellation.stars;
  ctx.strokeStyle = 'rgba(244, 217, 140, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < stars.length; i++) {
    const sx = x + 10 + stars[i][0] * (w - 20);
    const sy = y + 10 + stars[i][1] * (h - 24);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  for (let i = 0; i < stars.length; i++) {
    dot(ctx, x + 10 + stars[i][0] * (w - 20), y + 10 + stars[i][1] * (h - 24), i < 3 ? 2.8 : 1.9, i < 3 ? PALETTE.brassBright : PALETTE.creamBright);
  }

  ctx.fillStyle = 'rgba(20, 14, 10, 0.72)';
  ctx.fillRect(x + 2, y + h - 18, w - 4, 16);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 8px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const showAll = state.clues.chart && state.collected.lens;
  ctx.fillText(showAll ? esc.dialSymbols.map((s) => s.short).join(' · ') : esc.constellation.name.toUpperCase(), 0, y + h - 10);
}

/** Glass Aquarium Tank: water surface stays strictly horizontal to WORLD as the room rotates! */
export function drawAquarium(ctx, state) {
  const phys = state.phys, esc = state.escape;
  const x = -66, y = 56, w = 132, h = 88;
  const cx = x + w / 2, cy = y + h / 2;

  ctx.fillStyle = PALETTE.walnutDeep;
  ctx.fillRect(x - 6, y + h - 2, w + 12, 12);
  ctx.fillStyle = PALETTE.brassAged;
  ctx.fillRect(x - 6, y + h - 2, w + 12, 2);
  ctx.fillStyle = '#122930';
  ctx.fillRect(x, y, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 3, y + 3, w - 6, h - 6);
  ctx.clip();

  ctx.fillStyle = '#5c4b38';
  ctx.fillRect(x + 3, y + h - 12, w - 6, 10);
  for (let i = 0; i < 6; i++) {
    const fx = x + 16 + i * 20;
    ctx.strokeStyle = '#2d7a58';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(fx, y + h - 10);
    ctx.quadraticCurveTo(fx + Math.sin(state.time * 2 + i) * 5, y + h - 28, fx - 3, y + h - 42);
    ctx.stroke();
  }

  // World-level tilted water body!
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(phys.waterAngle + phys.waterSlosh);

  const waterGrad = ctx.createLinearGradient(0, -14, 0, 110);
  waterGrad.addColorStop(0, 'rgba(120, 198, 198, 0.78)');
  waterGrad.addColorStop(0.2, 'rgba(54, 134, 144, 0.72)');
  waterGrad.addColorStop(1, 'rgba(22, 68, 78, 0.85)');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.moveTo(-140, 140);
  ctx.lineTo(-140, -6);
  for (let wx = -140; wx <= 140; wx += 14) {
    ctx.lineTo(wx, -6 + Math.sin(wx * 0.08 + state.time * 3.5) * 2.2);
  }
  ctx.lineTo(140, 140);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#d9f6f2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let wx = -140; wx <= 140; wx += 14) {
    const wy = -6 + Math.sin(wx * 0.08 + state.time * 3.5) * 2.2;
    if (wx === -140) ctx.moveTo(wx, wy);
    else ctx.lineTo(wx, wy);
  }
  ctx.stroke();

  for (let b = 0; b < 7; b++) {
    const by = 46 - ((state.time * 22 + b * 19) % 52);
    if (by > -4) dot(ctx, -44 + b * 15, by, 1.6 + (b % 2), 'rgba(225, 250, 248, 0.65)');
  }

  const showKey = esc.keySource === 'aquarium' && !state.collected.vault_key;
  const showMarble = esc.keySource !== 'aquarium' && !state.collected.marble;
  if (showKey || showMarble) {
    const kx = -44 + phys.aquariumKeyPos * 88;
    const ky = esc.aquariumKeyBuoyant ? -2 + Math.sin(state.time * 3) * 2 : 24;
    ctx.save();
    ctx.translate(kx, ky);
    const glint = ctx.createRadialGradient(0, 4, 2, 0, 4, 18);
    glint.addColorStop(0, 'rgba(255, 232, 152, 0.55)');
    glint.addColorStop(1, 'rgba(255, 232, 152, 0)');
    dot(ctx, 0, 4, 18, glint);
    if (showKey) {
      ctx.fillStyle = '#c48b4b';
      ctx.fillRect(-6, -7, 12, 6);
      ring(ctx, 0, 3, 5, PALETTE.brassBright, 2.2);
      ctx.fillStyle = PALETTE.brassGold;
      ctx.fillRect(-1.5, 7, 3, 12);
      ctx.fillRect(1.5, 13, 4, 2.2);
      ctx.fillRect(1.5, 17, 3, 2.2);
    } else {
      dot(ctx, 0, 2, 5.5, '#6db6e8');
      dot(ctx, -1.8, 0.2, 1.8, '#e5f5ff');
    }
    ctx.restore();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 250, 238, 0.09)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 3);
  ctx.lineTo(x + 36, y + 3);
  ctx.lineTo(x + 14, y + h - 3);
  ctx.lineTo(x + 3, y + h - 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  for (const [rx, ry] of [[x + 3, y + 3], [x + w - 3, y + 3], [x + 3, y + h - 3], [x + w - 3, y + h - 3]]) {
    dot(ctx, rx, ry, 2.6, PALETTE.brassBright);
  }
}

/** Wall-mounted Brass Marble Maze with recessed channels, pressure plate, and rolling marble. */
export function drawMarbleMaze(ctx, state) {
  const maze = state.escape.maze, phys = state.phys;
  const x = 94, y = -10, w = 158, h = 112;

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 3, y + 4, w, h);
  ctx.fillStyle = PALETTE.walnutDeep;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#251a14';
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);

  const mapX = (nx) => x + 14 + nx * (w - 28);
  const mapY = (ny) => y + 16 + ny * (h - 28);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [u, v] of maze.edges) {
    const a = maze.nodes[u], b = maze.nodes[v];
    line(ctx, mapX(a.x), mapY(a.y), mapX(b.x), mapY(b.y), PALETTE.brassAged, 14);
    line(ctx, mapX(a.x), mapY(a.y), mapX(b.x), mapY(b.y), '#140d09', 9.5);
  }

  ring(ctx, mapX(maze.nodes[0].x), mapY(maze.nodes[0].y), 6.5, PALETTE.brassMid, 1.5);
  const goal = maze.nodes[maze.goalNode];
  dot(ctx, mapX(goal.x), mapY(goal.y), 8.5, phys.marbleSolved ? PALETTE.greenLamp : PALETTE.brassGold);
  ring(ctx, mapX(goal.x), mapY(goal.y), 8.5, PALETTE.brassBright, 1.6);

  if (phys.marbleInserted) {
    const mx = mapX(phys.marblePos.x), my = mapY(phys.marblePos.y);
    const mg = ctx.createRadialGradient(mx - 2, my - 2, 1, mx, my, 6.5);
    mg.addColorStop(0, '#eaf7ff');
    mg.addColorStop(0.4, '#5fa8de');
    mg.addColorStop(1, '#1c4063');
    dot(ctx, mx, my, 6, mg);
  }

  ctx.fillStyle = PALETTE.brassGold;
  ctx.font = `bold 7.5px ${FONTS.sans}`;
  ctx.textAlign = 'center';
  ctx.fillText(phys.marbleSolved ? 'PRESSURE PLATE · OPEN' : 'GRAVITY LABYRINTH', x + w / 2, y + 11);
}

/** Grandfather Clock with carved hood, stopped cipher digits, and gravity-aware brass pendulum. */
export function drawGrandfatherClock(ctx, state) {
  const esc = state.escape, phys = state.phys;
  const x = -254, y = 58, w = 68, h = 186, cx = x + w / 2;

  const cg = ctx.createLinearGradient(x, 0, x + w, 0);
  cg.addColorStop(0, PALETTE.walnutDark);
  cg.addColorStop(0.5, PALETTE.walnutMid);
  cg.addColorStop(1, PALETTE.walnutDark);
  ctx.fillStyle = cg;
  ctx.fillRect(x + 4, y + 20, w - 8, h - 20);

  ctx.beginPath();
  ctx.arc(cx, y + 26, w / 2 - 2, Math.PI, 0);
  ctx.lineTo(x + w - 2, y + 72);
  ctx.lineTo(x + 2, y + 72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const faceCy = y + 40;
  dot(ctx, cx, faceCy, 22, PALETTE.creamBright);
  ring(ctx, cx, faceCy, 22, PALETTE.brassGold, 2.5);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(ctx, cx + Math.cos(a) * 16, faceCy + Math.sin(a) * 16, cx + Math.cos(a) * 19.5, faceCy + Math.sin(a) * 19.5, PALETTE.inkDark, 1.2);
  }

  const hAng = ((esc.clockHour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  const mAng = (esc.clockMinute / 60) * Math.PI * 2 - Math.PI / 2;
  line(ctx, cx, faceCy, cx + Math.cos(hAng) * 11, faceCy + Math.sin(hAng) * 11, PALETTE.inkDark, 2.4);
  line(ctx, cx, faceCy, cx + Math.cos(mAng) * 15, faceCy + Math.sin(mAng) * 15, PALETTE.inkDark, 1.6);

  ctx.fillStyle = PALETTE.walnutDark;
  ctx.fillRect(cx - 17, y + 66, 34, 14);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 10px ${FONTS.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${esc.digits[2]}:${esc.digits[3]}`, cx, y + 73);

  ctx.fillStyle = '#17100b';
  ctx.fillRect(x + 12, y + 86, w - 24, 86);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 12, y + 86, w - 24, 86);
  ctx.clip();
  ctx.translate(cx, y + 90);
  ctx.rotate(Math.max(-0.34, Math.min(0.34, Math.sin(phys.clockPendulum) * 0.45)));
  line(ctx, 0, 0, 0, 62, PALETTE.brassMid, 2);
  dot(ctx, 0, 64, 9, PALETTE.brassBright);
  ring(ctx, 0, 64, 9, PALETTE.brassAged, 1.5);
  ctx.restore();
  ctx.strokeStyle = PALETTE.brassAged;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 12, y + 86, w - 24, 86);
}
