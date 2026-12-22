// Layout geometry, warm illustrated palette, typography, and mechanics constants.
// Virtual canvas is 1280x800. Room stage occupies 100% width and 84% height (672px).

export const VIEW = {
  W: 1280,
  H: 800,
  TOP_H: 44,
  BOT_H: 84, // <= 90px bottom strip containing inventory + 6 small round gauges + controls line
  STAGE_Y: 44,
  STAGE_H: 672, // 84% of 800px height, 100% of 1280px width
};

// Core architectural regions inside the 1280x672 room stage (no side HUD panels!)
export const LAYOUT = {
  // Center rotating observatory-library framed by the Great Brass Gimbal Ring
  GIMBAL: {
    cx: 538,
    cy: 380,
    outerR: 332,
    bezelW: 28,
    innerR: 304,
    roomHalf: 274, // square chamber walls at +/-274 inside the 304 circular vault
  },
  // Left observatory alcove and bottom-left Great Brass Turning Wheel
  LEFT_BAY: { x: 0, y: 44, w: 206, h: 672 },
  WHEEL: { cx: 104, cy: 584, r: 84, innerR: 22 },
  PLAQUE: { x: 14, y: 462, w: 184, h: 32 },
  // Right threshold bay (stationary apothecary cabinet + torque linkage gears)
  RIGHT_BAY: { x: 870, y: 44, w: 180, h: 672 },
  // Big foreground escape door occupying right ~18% of frame, full stage height
  DOOR: {
    x: 1050,
    y: 44,
    w: 230,
    h: 672,
    locks: [
      { id: 'key', cx: 1166, cy: 172, w: 176, h: 124, label: 'LOCK I · VAULT KEY' },
      { id: 'keypad', cx: 1166, cy: 350, w: 176, h: 148, label: 'LOCK II · CIPHER PAD' },
      { id: 'dial', cx: 1166, cy: 536, w: 176, h: 144, label: 'LOCK III · CELESTIAL DIAL' },
    ],
    handle: { cx: 1084, cy: 644, r: 28 },
  },
  // Compact mid-game Decision Card (max 340px wide, bottom-right above inventory, never covers room centre or door)
  DECISION_CARD: { x: 718, y: 568, w: 322, h: 138 },
  // Subtle one-line caption bar right above the bottom inventory strip
  CAPTION_BAR: { x: 214, y: 682, w: 494, h: 28 },
  // Bottom strip: 7 inventory slots (left) + 6 small round gauges (right) + tiny controls line
  INVENTORY: { x: 16, y: 722, slotW: 92, slotH: 54, gap: 8, count: 7 },
  GAUGES: { startX: 766, y: 747, step: 86, r: 21, count: 6 },
  // Close-up Keypad + Rotating Dial panel (docked over right edge so inverted room & 180° ceiling text remain visible!)
  DIAL_PANEL: { x: 706, y: 62, w: 560, h: 634 },
  CLUE_CARD: { x: 26, y: 66, w: 318, h: 352 },
  // Top bar buttons
  TOP_BUTTONS: {
    atlas: { x: 966, y: 8, w: 86, h: 28, label: 'Atlas (A)' },
    hint: { x: 1058, y: 8, w: 84, h: 28, label: 'Hint (H)' },
    pause: { x: 1148, y: 8, w: 68, h: 28, label: 'Pause' },
    mute: { x: 1222, y: 8, w: 46, h: 28, label: 'Sfx' },
  },
};

// Warm illustrated observatory-library palette (warm cream, walnut, brass, deep green, oxblood red)
// NO neon, NO stark black dashboards.
export const PALETTE = {
  // Wood & structural walnut tones
  walnutDark: '#23160f',
  walnutDeep: '#322015',
  walnutMid: '#4c3221',
  walnutWarm: '#69462d',
  walnutLight: '#8a5f3e',
  oakHighlight: '#ab7b52',

  // Cream & aged parchment tones
  creamBright: '#f6ecd8',
  creamWarm: '#ead8b8',
  parchment: '#dec69b',
  parchmentMid: '#c8ac7d',
  parchmentEdge: '#9b7d52',
  inkDark: '#241811',
  inkMid: '#463224',
  inkSoft: '#6d533d',

  // Brass & gilded highlights
  brassBright: '#f4d98c',
  brassGold: '#d8ab4c',
  brassMid: '#b58431',
  brassAged: '#875f21',
  brassShadow: '#4f3612',

  // Deep botanical green & banker's lamp glow
  greenDeep: '#1b3c2d',
  greenRich: '#265842',
  greenLamp: '#3c855e',
  greenMint: '#7cc294',

  // Oxblood crimson & velvet accents
  oxbloodDark: '#471518',
  oxblood: '#6e2126',
  oxbloodBright: '#963236',
  terracotta: '#b3573b',

  // Warm candlelight, aquarium glass, night sky & dawn
  lampGlow: '#ffd480',
  amberFlame: '#f29f3d',
  aquaDeep: '#1d4d57',
  aquaMid: '#377c85',
  aquaLight: '#87c5c2',
  nightSky: '#182438',
  nightMid: '#243752',
  moonCream: '#f6eed2',
  dawnTop: '#56648b',
  dawnMid: '#d58c68',
  dawnGold: '#f7d08a',
};

export const FONTS = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  mono: '"Courier New", Consolas, monospace',
};

export const ORIENTATIONS = [0, 90, 180, 270];

export const ORIENTATION_LABELS = {
  0: '0° UPRIGHT',
  90: '90° EAST-DOWN',
  180: '180° INVERTED',
  270: '270° WEST-DOWN',
};

export const GAME_RULES = {
  INITIAL_OIL_SECONDS: 420, // 7 minutes of lamp oil
  FAST_TURN_OIL_PENALTY: 48, // Decision 1 trade-off: spills lamp oil
  OIL_FLASK_BONUS: 45,
  MAX_HINTS: 3,
  GIMBAL_STIFFNESS: 24,
  GIMBAL_DAMPING: 7.4,
  BASE_ESCAPE_SCORE: 1000,
  OIL_SCORE_PER_SEC: 4,
  NO_HINT_BONUS: 300,
  EFFICIENT_TURN_BONUS: 250,
  EFFICIENT_TURN_LIMIT: 10,
};

export const GAUGE_SPECS = [
  { id: 'angle', label: 'GIMBAL', unit: '°' },
  { id: 'oil', label: 'LAMP OIL', unit: '%' },
  { id: 'torque', label: 'TORQUE', unit: '' },
  { id: 'gravity', label: 'GRAVITY', unit: '' },
  { id: 'clues', label: 'CLUES', unit: '' },
  { id: 'locks', label: 'LOCKS', unit: '' },
];

export const STORAGE_KEY = 'turning_room_save_v1';
