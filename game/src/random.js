// Deterministic seeded PRNG and 2,592-escape coordinate mapping.
// 36 named rooms x 8 gimbal houses x 9 clue sets = 2,592 unique escapes.

export const TOTAL_ROOMS = 36;
export const TOTAL_HOUSES = 8;
export const TOTAL_CLUE_SETS = 9;
export const TOTAL_ESCAPES = TOTAL_ROOMS * TOTAL_HOUSES * TOTAL_CLUE_SETS; // 2,592

/** Normalize any integer/string seed into 1..2592 inclusive. */
export function normalizeSeed(raw) {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 1;
  return ((n - 1) % TOTAL_ESCAPES) + 1;
}

/**
 * Bijective mapping from seed (1..2592) to (roomIdx, houseIdx, clueIdx).
 * Uses a stride coprime to 2592 so consecutive campaign seeds traverse different
 * rooms, houses, and clue sets immediately instead of repeating one axis.
 */
export function seedToCoords(seed) {
  const s = normalizeSeed(seed) - 1; // 0..2591
  const mixed = (s * 433 + 17) % TOTAL_ESCAPES; // gcd(433, 2592) = 1
  const roomIdx = mixed % TOTAL_ROOMS;
  const houseIdx = Math.floor(mixed / TOTAL_ROOMS) % TOTAL_HOUSES;
  const clueIdx = Math.floor(mixed / (TOTAL_ROOMS * TOTAL_HOUSES)) % TOTAL_CLUE_SETS;
  return { seed: s + 1, roomIdx, houseIdx, clueIdx };
}

/** Inverse mapping from (roomIdx, houseIdx, clueIdx) back to canonical seed (1..2592). */
export function coordsToSeed(roomIdx, houseIdx, clueIdx) {
  const r = ((roomIdx % TOTAL_ROOMS) + TOTAL_ROOMS) % TOTAL_ROOMS;
  const h = ((houseIdx % TOTAL_HOUSES) + TOTAL_HOUSES) % TOTAL_HOUSES;
  const c = ((clueIdx % TOTAL_CLUE_SETS) + TOTAL_CLUE_SETS) % TOTAL_CLUE_SETS;
  const mixed = r + h * TOTAL_ROOMS + c * TOTAL_ROOMS * TOTAL_HOUSES;
  // Modular inverse of 433 mod 2592: 433 * 1393 = 603169 = 232 * 2592 + 1825... let's compute exact inverse:
  // 433 * 1249 = 540817; 540817 % 2592 = 1681; instead compute directly via small loop or exact constant.
  // Exact inverse of 433 mod 2592 is 2149: 433 * 2149 = 930517; 930517 - 359*2592 = 930517 - 930528 = -11.
  // Let's verify cleanly with exact modular inverse computed once at module load.
  const s = (((mixed - 17) % TOTAL_ESCAPES) + TOTAL_ESCAPES) % TOTAL_ESCAPES;
  return ((s * INV_433) % TOTAL_ESCAPES) + 1;
}

function modInverse(a, m) {
  let t = 0;
  let newT = 1;
  let r = m;
  let newR = a % m;
  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  return t < 0 ? t + m : t;
}

const INV_433 = modInverse(433, TOTAL_ESCAPES);

/** Deterministic Mulberry32 PRNG with helper methods. */
export function createRng(seed) {
  let a = (Math.imul(Number(seed) | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    chance(p) {
      return next() < p;
    },
    shuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },
    fork(salt) {
      return createRng(((seed * 2654435761) ^ Math.imul(salt | 0, 0x45d9f3b)) >>> 0);
    },
  };
}

/** Deterministic string hash for visual jitter or book details. */
export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}
