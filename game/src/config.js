// Word Cascade: tuning for the grid, the rounds and the scoring.
// One small file, one job: every number the game balances on lives here.
export const COLS = 6;
export const ROWS = 6;
export const MIN_WORD = 3;
export const MAX_WORD = 7;
export const ROUND_SECONDS = 90;
export const ROUNDS = 3;
export const ROUND_TARGETS = [150, 300, 500];
export const ROUND_CLEAR_BONUS = 50;
export const CASCADE_CHARGES = 3;
export const CASCADE_BONUS = 25;
export const SHUFFLE_PENALTY = 0;

// Scrabble-like letter values: common letters are cheap, rare ones pay.
export const LETTER_VALUES = {
  A: 1, E: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};

// The tile bag new letters are drawn from: weighted like English text,
// so the grid stays spellable and vowels never run dry.
export const TILE_BAG =
  'EEEEEEEEEEEE' +
  'AAAAAAAAA' +
  'IIIIIIIII' +
  'OOOOOOOO' +
  'NNNNNN' +
  'RRRRRR' +
  'TTTTTT' +
  'LLLL' +
  'SSSS' +
  'UUUU' +
  'DDDD' +
  'GGG' +
  'BB' +
  'CC' +
  'MM' +
  'PP' +
  'FF' +
  'HH' +
  'VV' +
  'WW' +
  'YY' +
  'K' +
  'J' +
  'X' +
  'Q' +
  'Z';

// One keystone letter per round: tiles showing it turn gold. A word that
// uses a keystone tile scores double and charges the cascade meter.
export const KEYSTONES = ['S', 'T', 'R'];

// Colours for the board. Tiles are DOM, so the palette lives in CSS;
// these are only the two accents the canvas-free feedback reuses.
export const GOLD = '#f5b301';
export const INK = '#1d2733';
