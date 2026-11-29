// Timber & Torque — every tuning number and colour in one place.
// The playfield is a fixed 1280x800 logical canvas; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800, groundY: 640 };
export const HUD_H = 52;          // top bar height
export const TOOLBAR_H = 84;      // bottom toolbar height
export const PLAY_TOP = HUD_H;    // play area starts below the HUD
export const PLAY_BOTTOM = FIELD.height - TOOLBAR_H;

export const STEP = 1 / 60;
export const GRAVITY = 1500;      // px / s^2, Earth-normal for this world
export const CONSTRAINT_ITERATIONS = 10;
export const GRID = 20;           // snap-to-grid spacing in px

// The chasm the bridge challenge must span.
export const CHASM = { left: 520, right: 760 };
export const FLAG = { x: 1130, y: FIELD.groundY - 130, w: 60, h: 130 };
export const TOWER_LINE_Y = 330;  // tower challenge: build above this line

export const COLORS = {
  skyTop: '#8ec9ee',
  skyMid: '#cfe9f7',
  skyBottom: '#f6e8c8',
  sun: '#ffd76a',
  cloud: 'rgba(255,255,255,0.85)',
  hillFar: '#9db98a',
  hillNear: '#7ba468',
  groundTop: '#8a6b46',
  groundFill: '#6b4f33',
  groundDark: '#543d26',
  chasm: '#3a2c1e',
  wood: '#b07a3f',
  woodDark: '#8a5a28',
  woodLight: '#d29a5b',
  steel: '#9aa4ae',
  steelDark: '#6e7883',
  steelLight: '#c8d0d8',
  crate: '#c98f4e',
  ball: '#e4572e',
  wheel: '#3a3f4a',
  balloon: '#e85d9e',
  tnt: '#c0392b',
  cart: '#2e86de',
  anchor: '#5b4a68',
  ghost: 'rgba(255,255,255,0.55)',
  hudBg: 'rgba(24,32,44,0.92)',
  hudText: '#f4f1e6',
  hudMuted: '#aab4c0',
  accent: '#ffc53d',
  good: '#7ddc7d',
  bad: '#ff6b5e',
};

// Cost in "parts used" terms is just a count; the score rewards fewer parts.
export const SCORE = {
  base: 1000,
  perPart: 12,
  min: 150,
};

export const CHALLENGES = [
  {
    id: 'bridge',
    name: 'Bridge the Gap',
    hint: 'Span the chasm and get the cart across to the right bank.',
    done: 'Bridge holds! The cart rolled across.',
  },
  {
    id: 'tower',
    name: 'Tallest Tower',
    hint: 'Stack parts above the gold line and hold them there for 5 seconds.',
    done: 'Tower stands tall!',
  },
  {
    id: 'launch',
    name: 'Reach the Flag',
    hint: 'Get the cart (or any ball) to touch the flag on the far right.',
    done: 'Flag reached!',
  },
];
