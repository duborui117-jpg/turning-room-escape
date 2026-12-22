// Main room stage renderer (1280x672, 100% width & 84% height — NO side HUD panels):
// Outer observatory bookshelves & apothecary bays, Great Brass Gimbal Ring with degree marks,
// rotated inner chamber (all 60+ props), Great Turning Wheel, brass torque shafts,
// and the BIG foreground escape door with 3 chunky lock mechanisms at the right edge.

import { FONTS, LAYOUT, PALETTE, VIEW } from './config.js';
import { SYMBOLS } from './catalog.js';
import { countUnlockedLocks, getTargetDegrees } from './state.js';
import { ROOM_HOTSPOTS } from './interactions.js';
import {
  dot,
  drawApothecaryCabinet,
  drawAquarium,
  drawBookshelves,
  drawConstellationChart,
  drawGrandfatherClock,
  drawMarbleMaze,
  drawObservatoryWindow,
  drawRoomBackWall,
  line,
  ring,
  roundRect,
} from './render_props.js';
import {
  drawArmchairAndGlobe,
  drawCat,
  drawChandelier,
  drawDustMotes,
  drawFireplace,
  drawRollingLadder,
  drawRug,
  drawWritingDesk,
} from './render_furnishings.js';

/** Render the entire 1280x672 illustrated observatory-library stage. */
export function drawRoomStage(ctx, state) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, VIEW.STAGE_Y, VIEW.W, VIEW.STAGE_H);
  ctx.clip();

  // 1. Stationary outer observatory timber rotunda + left/right architectural bays
  drawOuterObservatory(ctx, state);

  // 2. Meshing brass torque-coupling shafts between gimbal ring & foreground door
  drawDoorCouplingShafts(ctx, state);

  // 3. Great Brass Gimbal Ring (outer gear teeth + House-finished brass bezel + degree ticks)
  drawGimbalRingBack(ctx, state);

  // 4. Clipped, smoothly rotated inner observatory-library chamber (60+ objects!)
  drawRotatedInnerRoom(ctx, state);

  // 5. Gimbal foreground brass rim lip, cardinal plaques & fixed top vernier pointer
  drawGimbalRingFront(ctx, state);

  // 6. Bottom-left Great Brass Turning Wheel & in-world brass instruction plaque
  drawTurningWheel(ctx, state);

  // 7. Right-edge BIG Foreground Escape Door (18% width, full height, 3 chunky locks)
  drawForegroundDoor(ctx, state);

  // 8. Warm dawn sunbeams sweeping across the entire room when escaped!
  if (state.phys.dawnFactor > 0.05) {
    drawDawnSunbeams(ctx, state.phys.dawnFactor);
  }

  ctx.restore();
}

/** Rich walnut observatory alcoves on left (0..220) and right threshold (855..1055) — zero dead panels! */
function drawOuterObservatory(ctx, state) {
  const esc = state.escape;
  const bg = ctx.createRadialGradient(LAYOUT.GIMBAL.cx, LAYOUT.GIMBAL.cy, 290, LAYOUT.GIMBAL.cx, LAYOUT.GIMBAL.cy, 760);
  bg.addColorStop(0, '#362216');
  bg.addColorStop(0.55, '#251710');
  bg.addColorStop(1, '#180f0a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, VIEW.STAGE_Y, VIEW.W, VIEW.STAGE_H);

  // Subtle vertical oak wainscoting across outer walls
  for (let x = 20; x < 1050; x += 36) {
    line(ctx, x, VIEW.STAGE_Y, x, VIEW.STAGE_Y + VIEW.STAGE_H, 'rgba(138, 95, 62, 0.16)', 1.5);
  }

  // ---- Left Observatory Alcove Bookshelf (x: 12..196, y: 58..444) ----
  const lx = 12, ly = 58, lw = 184, lh = 386;
  ctx.fillStyle = '#1b110b';
  ctx.fillRect(lx, ly, lw, lh);
  ctx.strokeStyle = PALETTE.walnutWarm;
  ctx.lineWidth = 5;
  ctx.strokeRect(lx, ly, lw, lh);

  const sconceGlow = ctx.createRadialGradient(104, 108, 6, 104, 108, 128);
  sconceGlow.addColorStop(0, 'rgba(255, 214, 126, 0.34)');
  sconceGlow.addColorStop(1, 'rgba(255, 214, 126, 0)');
  dot(ctx, 104, 108, 128, sconceGlow);

  const books = esc.outerLeftBooks;
  let bi = 0;
  for (let row = 0; row < 5; row++) {
    const sy = ly + 72 + row * 72;
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(lx + 4, sy, lw - 8, 7);
    ctx.fillStyle = PALETTE.oakHighlight;
    ctx.fillRect(lx + 4, sy, lw - 8, 2);

    if (row === 0) {
      ring(ctx, 104, sy - 34, 22, PALETTE.brassGold, 2);
      ring(ctx, 104, sy - 34, 14, PALETTE.brassGold, 2);
      dot(ctx, 104, sy - 34, 5, PALETTE.lampGlow);
      continue;
    }

    let cx = lx + 10;
    while (cx < lx + lw - 20 && bi < books.length) {
      const b = books[bi++ % books.length];
      ctx.save();
      ctx.translate(cx + b.w / 2, sy);
      ctx.rotate(b.tilt);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.w / 2, -b.h, b.w, b.h);
      ctx.fillStyle = PALETTE.brassMid;
      ctx.fillRect(-b.w / 2 + 1, -b.h + 6, b.w - 2, 2);
      ctx.fillRect(-b.w / 2 + 1, -8, b.w - 2, 1.5);
      ctx.restore();
      cx += b.w + 2;
    }
  }

  // ---- Right Threshold Apothecary Bay (x: 886..1038, y: 58..550) ----
  const rx = 886, ry = 58, rw = 152, rh = 492;
  ctx.fillStyle = '#1d120c';
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = PALETTE.walnutMid;
  ctx.lineWidth = 4;
  ctx.strokeRect(rx, ry, rw, rh);

  ctx.fillStyle = '#291a12';
  ctx.fillRect(rx + 6, ry + 6, rw - 12, 54);
  ctx.strokeStyle = esc.house.rimMid;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx + 6, ry + 6, rw - 12, 54);
  ctx.fillStyle = esc.house.rimLight;
  ctx.font = `bold 10px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.fillText(esc.house.name.toUpperCase(), rx + rw / 2, ry + 26);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = `italic 9.5px ${FONTS.serif}`;
  ctx.fillText(`"${esc.house.motto}"`, rx + rw / 2, ry + 45);

  const jars = esc.outerRightJars;
  for (let s = 0; s < 3; s++) {
    const sy = ry + 132 + s * 86;
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(rx + 6, sy, rw - 12, 6);
    for (let j = 0; j < 3; j++) {
      const jar = jars[(s * 3 + j) % jars.length], jx = rx + 30 + j * 44;
      ctx.fillStyle = 'rgba(210, 232, 230, 0.22)';
      roundRect(ctx, jx - jar.w / 2, sy - jar.h, jar.w, jar.h, 3);
      ctx.fill();
      ctx.fillStyle = jar.color;
      roundRect(ctx, jx - jar.w / 2 + 2, sy - jar.h * jar.fill, jar.w - 4, jar.h * jar.fill - 1, 2);
      ctx.fill();
      ctx.fillStyle = '#8f6239';
      ctx.fillRect(jx - 4, sy - jar.h - 4, 8, 4);
    }
  }

  const bx = rx + rw / 2, by = ry + 408;
  ctx.fillStyle = PALETTE.walnutDeep;
  roundRect(ctx, bx - 38, by - 46, 76, 98, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 2;
  ctx.stroke();
  dot(ctx, bx, by - 8, 25, PALETTE.creamWarm);
  const baroAng = -Math.PI * 0.65 + (state.angle % (Math.PI * 2)) * 0.25;
  line(ctx, bx, by - 8, bx + Math.cos(baroAng) * 18, by - 8 + Math.sin(baroAng) * 18, PALETTE.inkDark, 1.6);
  ctx.fillStyle = PALETTE.brassGold;
  ctx.font = `bold 8px ${FONTS.sans}`;
  ctx.fillText('BAROMETER', bx, by + 32);

  ctx.fillStyle = PALETTE.walnutDark;
  ctx.fillRect(LAYOUT.GIMBAL.cx - 190, VIEW.STAGE_Y + VIEW.STAGE_H - 28, 380, 28);
  ctx.fillStyle = PALETTE.brassAged;
  ctx.fillRect(LAYOUT.GIMBAL.cx - 170, VIEW.STAGE_Y + VIEW.STAGE_H - 28, 340, 4);
}

/** Draw the 3 geared brass coupling shafts connecting the gimbal ring to the 3 door locks. */
function drawDoorCouplingShafts(ctx, state) {
  const deg = getTargetDegrees(state);
  const esc = state.escape;
  const g = LAYOUT.GIMBAL;

  for (const lock of LAYOUT.DOOR.locks) {
    const reqAngle = esc.lockAngles[lock.id];
    const aligned = deg === reqAngle;
    const unlocked = state.locks[lock.id];
    const y = lock.cy;
    const startX = g.cx + Math.sqrt(Math.max(100, g.outerR * g.outerR - (y - g.cy) * (y - g.cy))) - 4;
    const endX = LAYOUT.DOOR.x + 8;

    // Horizontal brass shaft bar
    const sg = ctx.createLinearGradient(0, y - 7, 0, y + 7);
    sg.addColorStop(0, unlocked ? PALETTE.greenLamp : (aligned ? PALETTE.brassBright : PALETTE.brassAged));
    sg.addColorStop(0.5, unlocked ? PALETTE.greenRich : (aligned ? PALETTE.brassGold : PALETTE.brassShadow));
    sg.addColorStop(1, '#26180c');
    ctx.fillStyle = sg;
    ctx.fillRect(startX, y - 6, endX - startX, 12);

    // Meshing coupler gear along shaft
    const gearX = 964;
    drawSmallBrassGear(ctx, gearX, y, 16, state.angle * (aligned ? 3 : -1.5), aligned || unlocked);
  }
}

/** Great Brass Gimbal Ring outer gear teeth and back bronze shadow. */
function drawGimbalRingBack(ctx, state) {
  const g = LAYOUT.GIMBAL;
  const house = state.escape.house;

  ctx.save();
  ctx.translate(g.cx, g.cy);

  // Deep architectural shadow behind ring
  ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
  ctx.beginPath();
  ctx.arc(4, 6, g.outerR + 12, 0, Math.PI * 2);
  ctx.fill();

  // Rotating machined outer gear teeth (72 teeth around the great brass ring!)
  ctx.save();
  ctx.rotate(state.angle);
  const teeth = 72;
  ctx.fillStyle = house.rimDark;
  ctx.strokeStyle = house.rimMid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a1 = (i / teeth) * Math.PI * 2;
    const a2 = ((i + 0.35) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a4 = ((i + 0.85) / teeth) * Math.PI * 2;
    const rOut = g.outerR + 7;
    const rIn = g.outerR - 1;
    if (i === 0) ctx.moveTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
    ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    ctx.lineTo(Math.cos(a3) * rOut, Math.sin(a3) * rOut);
    ctx.lineTo(Math.cos(a4) * rIn, Math.sin(a4) * rIn);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Main beveled House-finished brass gimbal body
  const ringGrad = ctx.createLinearGradient(-g.outerR, -g.outerR, g.outerR, g.outerR);
  ringGrad.addColorStop(0, house.rimLight);
  ringGrad.addColorStop(0.32, house.rimMid);
  ringGrad.addColorStop(0.68, house.rimDark);
  ringGrad.addColorStop(1, house.rimMid);
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(0, 0, g.outerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Clipped & rotated interior room chamber containing all 60+ illustrated props. */
function drawRotatedInnerRoom(ctx, state) {
  const g = LAYOUT.GIMBAL;

  ctx.save();
  ctx.translate(g.cx, g.cy);
  ctx.beginPath();
  ctx.arc(0, 0, g.innerR, 0, Math.PI * 2);
  ctx.clip();

  // Apply the live animated room rotation!
  ctx.save();
  ctx.rotate(state.angle);

  // Back wall, wainscot, ceiling cornice & gold-leaf inscription
  drawRoomBackWall(ctx, state);
  // Arched observatory window (moon / weather / dawn)
  drawObservatoryWindow(ctx, state);
  // Left floor-to-ceiling bookshelves (36+ varied books, sliding loose books & open hollow book)
  drawBookshelves(ctx, state);
  // Right upper pigeonholes, 8 colored apothecary jars & 6 labeled drawers
  drawApothecaryCabinet(ctx, state);
  // Framed Constellation Star Chart
  drawConstellationChart(ctx, state);
  // Brass Wall Marble Maze with rolling marble & pressure plate
  drawMarbleMaze(ctx, state);
  // Grandfather Clock with swinging gravity pendulum & cipher face
  drawGrandfatherClock(ctx, state);
  // Stone & walnut fireplace with world-UP bending flames
  drawFireplace(ctx, state);
  // Glass Aquarium Tank with strictly world-level tilted water & floating brass key
  drawAquarium(ctx, state);
  // Tufted leather armchair, standing globe & potted fern
  drawArmchairAndGlobe(ctx, state);
  // Walnut writing desk with glowing green banker's lamp, Crystal Lens & oil spill
  drawWritingDesk(ctx, state);
  // Woven Persian rug with gravity-flopping corner & engraved floor plate
  drawRug(ctx, state);
  // Rolling library ladder (horizontal bridge at 90°/270°)
  drawRollingLadder(ctx, state);
  // Relocating annoyed Observatory Cat
  drawCat(ctx, state);
  // Swinging Brass Chandelier on jointed chain
  drawChandelier(ctx, state);
  // Sideways-falling dust motes in lamplight
  drawDustMotes(ctx, state);

  // Subtle warm brass hover highlight on active room hotspot
  if (state.hoverId && state.screen === 'play') {
    drawRoomHoverHalo(ctx, state);
  }

  ctx.restore();

  // Soft interior curved brass vignette so the room sits deeply inside the gimbal bezel
  const vig = ctx.createRadialGradient(0, 0, g.innerR - 36, 0, 0, g.innerR);
  vig.addColorStop(0, 'rgba(18, 10, 6, 0)');
  vig.addColorStop(1, 'rgba(18, 10, 6, 0.54)');
  ctx.fillStyle = vig;
  ctx.beginPath();
  ctx.arc(0, 0, g.innerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Foreground brass gimbal degree markings, cardinal plaques, rivets, and fixed top pointer. */
function drawGimbalRingFront(ctx, state) {
  const g = LAYOUT.GIMBAL;
  const house = state.escape.house;

  ctx.save();
  ctx.translate(g.cx, g.cy);

  // Inner brass lip outline
  ctx.strokeStyle = house.rimLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, g.innerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.walnutDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, g.innerR + 2, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating engraved degree scale (every 5° tick, every 15° major tick, every 90° cardinal brass plaque!)
  // Angle convention: degree marks run CCW on the ring so rotating the room +90° CW brings 90° to the top pointer.
  ctx.save();
  ctx.rotate(state.angle);
  for (let deg = 0; deg < 360; deg += 5) {
    const a = (-deg - 90) * (Math.PI / 180);
    const isMajor = deg % 15 === 0;
    const isCardinal = deg % 90 === 0;
    const r0 = g.innerR + 4;
    const r1 = isCardinal ? g.outerR - 3 : (isMajor ? g.innerR + 14 : g.innerR + 9);
    ctx.strokeStyle = isCardinal ? PALETTE.creamBright : (isMajor ? '#24160c' : 'rgba(36, 22, 12, 0.65)');
    ctx.lineWidth = isCardinal ? 2.2 : (isMajor ? 1.5 : 0.9);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();

    // Small engraved intermediate degree numbers every 30°
    if (deg % 30 === 0 && !isCardinal) {
      ctx.save();
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#24160c';
      ctx.font = `bold 9px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${deg}°`, 0, -(g.innerR + 18));
      ctx.restore();
    }
  }

  // 4 Riveted Cardinal Degree Plaques (0°, 90°, 180°, 270°)
  // Note: when the room rotates by +90° CW, the 90° plaque moves to the top pointer!
  // So place plaque for `targetDeg` at angle (-90 - targetDeg) on the ring.
  const cardinals = [
    { deg: 0, text: '0°' },
    { deg: 90, text: '90°' },
    { deg: 180, text: '180°' },
    { deg: 270, text: '270°' },
  ];
  for (const c of cardinals) {
    const ringAng = (-c.deg) * (Math.PI / 180);
    ctx.save();
    ctx.rotate(ringAng);
    ctx.translate(0, -(g.innerR + 14));
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.strokeStyle = house.rimLight;
    ctx.lineWidth = 1.6;
    roundRect(ctx, -20, -10, 40, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 11px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, 0, 0.5);
    ctx.restore();
  }
  ctx.restore();

  // Fixed stationary Top Brass Vernier Pointer (shows active room angle at 12 o'clock!)
  ctx.fillStyle = PALETTE.oxblood;
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -g.innerR + 4);
  ctx.lineTo(-11, -g.outerR - 6);
  ctx.lineTo(11, -g.outerR - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fixed bronze gimbal mounting trunnions at 45° corners
  for (const ang of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    const tx = Math.cos(ang) * (g.outerR + 4);
    const ty = Math.sin(ang) * (g.outerR + 4);
    ctx.fillStyle = PALETTE.brassAged;
    ctx.beginPath();
    ctx.arc(tx, ty, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}

/** Monumental bottom-left Great Brass Turning Wheel + riveted brass plaque ("Drag wheel / Q·E"). */
function drawTurningWheel(ctx, state) {
  const wh = LAYOUT.WHEEL;
  const pl = LAYOUT.PLAQUE;
  const hovered = state.hoverId === 'wheel' || state.wheelDragActive;

  // Connecting brass drive gear between wheel and great gimbal ring
  drawSmallBrassGear(ctx, wh.cx + 96, wh.cy - 44, 24, -state.wheelAngle * 1.15, true);

  // Riveted brass plaque directly above wheel
  const glowPulse = state.plaqueTimer > 0 ? 0.5 + 0.5 * Math.sin(state.time * 4.5) : 0;
  ctx.fillStyle = PALETTE.walnutDark;
  ctx.strokeStyle = glowPulse > 0.1 ? PALETTE.brassBright : PALETTE.brassGold;
  ctx.lineWidth = glowPulse > 0.1 ? 2.2 : 1.5;
  roundRect(ctx, pl.x, pl.y, pl.w, pl.h, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.creamBright;
  ctx.font = `bold 10.5px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Drag wheel / Q·E to turn room', pl.x + pl.w / 2, pl.y + pl.h / 2 + 0.5);

  // Wheel pedestal bracket
  ctx.fillStyle = PALETTE.walnutDark;
  ctx.fillRect(wh.cx - 18, wh.cy + 12, 36, 98);
  ctx.strokeStyle = PALETTE.brassAged;
  ctx.lineWidth = 2;
  ctx.strokeRect(wh.cx - 18, wh.cy + 12, 36, 98);

  ctx.save();
  ctx.translate(wh.cx, wh.cy);

  // Subtle warm hover halo when hovering/dragging wheel
  if (hovered) {
    const hGlow = ctx.createRadialGradient(0, 0, wh.r * 0.5, 0, 0, wh.r + 22);
    hGlow.addColorStop(0, 'rgba(244, 217, 140, 0.28)');
    hGlow.addColorStop(1, 'rgba(244, 217, 140, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(0, 0, wh.r + 22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(state.wheelAngle);

  // 8 spokes + turned mahogany outer ship-wheel handles
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    // Brass spoke
    ctx.fillStyle = PALETTE.brassMid;
    ctx.fillRect(-3.5, -wh.r + 4, 7, wh.r - 12);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fillRect(-1.5, -wh.r + 4, 2, wh.r - 14);
    // Turned mahogany outer handle knob
    ctx.fillStyle = PALETTE.oxblood;
    roundRect(ctx, -5, -wh.r - 15, 10, 18, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassGold;
    ctx.beginPath();
    ctx.arc(0, -wh.r - 15, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Heavy double brass rim
  ctx.strokeStyle = PALETTE.brassShadow;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.arc(0, 0, wh.r - 10, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = hovered ? PALETTE.brassBright : PALETTE.brassGold;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, wh.r - 10, 0, Math.PI * 2);
  ctx.stroke();

  // Central hub cap
  const hub = ctx.createRadialGradient(-4, -4, 3, 0, 0, wh.innerR);
  hub.addColorStop(0, PALETTE.brassBright);
  hub.addColorStop(0.6, PALETTE.brassMid);
  hub.addColorStop(1, PALETTE.brassShadow);
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(0, 0, wh.innerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.walnutDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Left/Right directional turn hints on wheel rim
  ctx.fillStyle = PALETTE.creamWarm;
  ctx.font = `bold 11px ${FONTS.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText('↺ Q', wh.cx - 56, wh.cy + wh.r + 18);
  ctx.fillText('E ↻', wh.cx + 56, wh.cy + wh.r + 18);
}

/** BIG Foreground Escape Door occupying right ~18% of frame, full height, 3 chunky visible locks. */
function drawForegroundDoor(ctx, state) {
  const d = LAYOUT.DOOR;
  const esc = state.escape;
  const deg = getTargetDegrees(state);
  const openAmt = state.phys.doorOpenProgress;

  // Dawn sky revealed behind the swinging door when escaped!
  if (openAmt > 0.02) {
    const sky = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.h);
    sky.addColorStop(0, PALETTE.dawnTop);
    sky.addColorStop(0.5, PALETTE.dawnMid);
    sky.addColorStop(1, PALETTE.dawnGold);
    ctx.fillStyle = sky;
    ctx.fillRect(d.x, d.y, d.w, d.h);
  }

  ctx.save();
  // Slide/swing door gracefully to the right on escape
  ctx.translate(openAmt * 124, 0);

  // Heavy oak door jamb shadow
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.fillRect(d.x - 10, d.y, 12, d.h);

  // Oak door leaf body with rich plank wood grain
  const doorGrad = ctx.createLinearGradient(d.x, 0, d.x + d.w, 0);
  doorGrad.addColorStop(0, '#4f321e');
  doorGrad.addColorStop(0.25, '#664228');
  doorGrad.addColorStop(0.85, '#4c301d');
  doorGrad.addColorStop(1, '#311d11');
  ctx.fillStyle = doorGrad;
  ctx.fillRect(d.x, d.y, d.w, d.h);

  // Vertical tongue-and-groove planks with warm wood grain highlights
  for (let px = d.x + 28; px < d.x + d.w; px += 38) {
    ctx.strokeStyle = 'rgba(22, 12, 7, 0.62)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, d.y);
    ctx.lineTo(px, d.y + d.h);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 134, 86, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 2, d.y);
    ctx.lineTo(px + 2, d.y + d.h);
    ctx.stroke();
  }
  // Subtle horizontal oak crossbars & iron strap bands
  for (const barY of [d.y + 44, d.y + 248, d.y + 436, d.y + 622]) {
    ctx.fillStyle = '#2d1c12';
    ctx.fillRect(d.x, barY, d.w, 16);
    ctx.fillStyle = PALETTE.brassAged;
    ctx.fillRect(d.x, barY, d.w, 2);
    for (let rx = d.x + 18; rx < d.x + d.w - 10; rx += 42) {
      ctx.fillStyle = PALETTE.brassGold;
      ctx.beginPath();
      ctx.arc(rx, barY + 8, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Carved brass door transom header ("ESCAPE DOOR · X/3")
  ctx.fillStyle = PALETTE.walnutDark;
  ctx.fillRect(d.x + 12, d.y + 10, d.w - 24, 28);
  ctx.strokeStyle = PALETTE.brassGold;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(d.x + 12, d.y + 10, d.w - 24, 28);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 11.5px ${FONTS.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`VAULT DOOR · ${countUnlockedLocks(state)}/3`, d.x + d.w / 2, d.y + 24);

  // ---- Draw the 3 chunky visible Lock Mechanisms! ----
  for (const lock of d.locks) {
    const unlocked = state.locks[lock.id];
    const reqAngle = esc.lockAngles[lock.id];
    const aligned = deg === reqAngle;
    const hovered = state.hoverId === `lock_${lock.id}`;
    const lx = lock.cx - lock.w / 2;
    const ly = lock.cy - lock.h / 2;

    // Brass lock escutcheon backplate
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, lx + 3, ly + 4, lock.w, lock.h, 10);
    ctx.fill();

    const plateGrad = ctx.createLinearGradient(lx, ly, lx + lock.w, ly + lock.h);
    plateGrad.addColorStop(0, unlocked ? '#244d38' : (hovered ? '#6b4c26' : '#4a321b'));
    plateGrad.addColorStop(1, unlocked ? '#162f22' : '#26180d');
    ctx.fillStyle = plateGrad;
    roundRect(ctx, lx, ly, lock.w, lock.h, 10);
    ctx.fill();

    ctx.strokeStyle = unlocked ? PALETTE.greenMint : (hovered || aligned ? PALETTE.brassBright : PALETTE.brassMid);
    ctx.lineWidth = hovered ? 2.8 : 2;
    ctx.stroke();

    // Header label + required orientation pill
    ctx.fillStyle = PALETTE.creamBright;
    ctx.font = `bold 9.5px ${FONTS.sans}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(lock.label, lx + 10, ly + 16);

    // Orientation requirement pill (bright gold when aligned, green when open!)
    const pillColor = unlocked ? PALETTE.greenLamp : (aligned ? PALETTE.brassGold : '#3b2419');
    ctx.fillStyle = pillColor;
    roundRect(ctx, lx + lock.w - 48, ly + 7, 38, 18, 4);
    ctx.fill();
    ctx.fillStyle = unlocked || aligned ? PALETTE.inkDark : PALETTE.creamWarm;
    ctx.font = `bold 10px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? 'OPEN' : `${reqAngle}°`, lx + lock.w - 29, ly + 16.5);

    // Chunky lock-specific mechanism artwork
    if (lock.id === 'key') {
      drawDoorKeyLock(ctx, lock.cx, lock.cy + 12, unlocked, aligned);
    } else if (lock.id === 'keypad') {
      drawDoorKeypadPreview(ctx, lock.cx, lock.cy + 14, state, unlocked);
    } else if (lock.id === 'dial') {
      drawDoorDialPreview(ctx, lock.cx, lock.cy + 14, state, unlocked);
    }
  }

  // Heavy Brass Door Handle Lever (glows golden once all 3 locks are open!)
  const allOpen = countUnlockedLocks(state) >= 3;
  const dh = d.handle;
  if (allOpen) {
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 5);
    const hg = ctx.createRadialGradient(dh.cx, dh.cy, 6, dh.cx, dh.cy, 44);
    hg.addColorStop(0, `rgba(255, 224, 128, ${0.75 * pulse})`);
    hg.addColorStop(1, 'rgba(255, 224, 128, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(dh.cx, dh.cy, 44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = allOpen ? PALETTE.brassBright : PALETTE.brassMid;
  ctx.beginPath();
  ctx.arc(dh.cx, dh.cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.walnutDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Lever bar
  ctx.fillStyle = allOpen ? PALETTE.creamBright : PALETTE.brassGold;
  roundRect(ctx, dh.cx - 4, dh.cy - 6, 62, 12, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = allOpen ? PALETTE.brassBright : PALETTE.parchment;
  ctx.font = `bold 10px ${FONTS.sans}`;
  ctx.textAlign = 'left';
  ctx.fillText(allOpen ? 'PULL TO ESCAPE!' : 'BOLTED FAST', dh.cx + 18, dh.cy + 22);

  ctx.restore();
}

function drawDoorKeyLock(ctx, cx, cy, unlocked, aligned) {
  const boltOffset = unlocked ? 26 : 0;
  ctx.fillStyle = unlocked ? PALETTE.greenMint : PALETTE.brassGold;
  roundRect(ctx, cx - 72 + boltOffset, cy - 10, 44, 20, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.walnutDark;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  dot(ctx, cx + 16, cy, 26, aligned ? PALETTE.brassBright : PALETTE.brassMid);
  ring(ctx, cx + 16, cy, 26, PALETTE.brassShadow, 3);
  dot(ctx, cx + 16, cy - 5, 6.5, '#18100a');
  ctx.fillStyle = '#18100a';
  ctx.beginPath();
  ctx.moveTo(cx + 12, cy - 2); ctx.lineTo(cx + 20, cy - 2);
  ctx.lineTo(cx + 22, cy + 14); ctx.lineTo(cx + 10, cy + 14);
  ctx.closePath();
  ctx.fill();
}

function drawDoorKeypadPreview(ctx, cx, cy, state, unlocked) {
  // Big readable 4-digit brass drum display
  const shown = unlocked ? state.escape.keypadCode : (state.keypadInput.padEnd(4, '·'));
  ctx.fillStyle = '#16110c';
  roundRect(ctx, cx - 64, cy - 42, 128, 30, 5);
  ctx.fill();
  ctx.strokeStyle = unlocked ? PALETTE.greenMint : PALETTE.brassGold;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = unlocked ? PALETTE.greenMint : PALETTE.brassBright;
  ctx.font = `bold 20px ${FONTS.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(shown.split('').join(' '), cx, cy - 26);

  // Miniature tactile 3x3 brass keypad grid (click opens full close-up!)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const kx = cx - 58 + c * 30;
      const ky = cy - 4 + r * 17;
      ctx.fillStyle = PALETTE.brassAged;
      roundRect(ctx, kx, ky, 24, 13, 3);
      ctx.fill();
      ctx.fillStyle = PALETTE.creamBright;
      ctx.font = `bold 8.5px ${FONTS.mono}`;
      const ch = r * 4 + c < 10 ? String((r * 4 + c + 1) % 10) : (c === 2 ? 'C' : '✓');
      ctx.fillText(ch, kx + 12, ky + 7);
    }
  }
}

function drawDoorDialPreview(ctx, cx, cy, state, unlocked) {
  dot(ctx, cx, cy + 2, 42, '#1e140e');
  ring(ctx, cx, cy + 2, 42, unlocked ? PALETTE.greenMint : PALETTE.brassGold, 4);
  ring(ctx, cx, cy + 2, 26, PALETTE.brassAged, 1.6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    dot(ctx, cx + Math.cos(a) * 34, cy + 2 + Math.sin(a) * 34, 2.2, PALETTE.brassBright);
  }
  ctx.fillStyle = PALETTE.oxbloodBright;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 34); ctx.lineTo(cx - 5, cy - 45); ctx.lineTo(cx + 5, cy - 45);
  ctx.closePath();
  ctx.fill();
  const cur = (unlocked ? state.escape.dialTarget : state.dialCurrent).map((i) => SYMBOLS[i].short).join('·');
  ctx.fillStyle = unlocked ? PALETTE.greenMint : PALETTE.creamBright;
  ctx.font = `bold 9px ${FONTS.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cur, cx, cy + 2);
}

function drawSmallBrassGear(ctx, cx, cy, r, rot, lit) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = lit ? PALETTE.brassMid : PALETTE.brassShadow;
  ctx.strokeStyle = lit ? PALETTE.brassBright : PALETTE.brassAged;
  ctx.lineWidth = 1.4;
  const teeth = 12;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a1 = (i / teeth) * Math.PI * 2;
    const a2 = ((i + 0.45) / teeth) * Math.PI * 2;
    ctx.lineTo(Math.cos(a1) * (r + 4), Math.sin(a1) * (r + 4));
    ctx.lineTo(Math.cos(a2) * (r - 2), Math.sin(a2) * (r - 2));
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.walnutDark;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoomHoverHalo(ctx, state) {
  if (state.hoverId === 'cat') {
    const c = state.phys.catPos;
    ctx.strokeStyle = 'rgba(244, 217, 140, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  const h = ROOM_HOTSPOTS.find((item) => item.id === state.hoverId);
  if (!h || h.dynamic) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 217, 140, 0.72)';
  ctx.fillStyle = 'rgba(244, 217, 140, 0.08)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  roundRect(ctx, h.x, h.y, h.w, h.h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDawnSunbeams(ctx, factor) {
  ctx.save();
  const beam = ctx.createLinearGradient(VIEW.W, VIEW.STAGE_Y, 240, VIEW.STAGE_Y + VIEW.STAGE_H);
  beam.addColorStop(0, `rgba(255, 224, 152, ${0.46 * factor})`);
  beam.addColorStop(0.55, `rgba(242, 174, 114, ${0.18 * factor})`);
  beam.addColorStop(1, 'rgba(242, 174, 114, 0)');
  ctx.fillStyle = beam;
  ctx.fillRect(0, VIEW.STAGE_Y, VIEW.W, VIEW.STAGE_H);
  ctx.restore();
}
