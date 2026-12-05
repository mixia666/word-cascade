// Word Cascade's world: the letter grid, its gravity, the score, the
// keystone twist and the round clock. Pure state and rules — no DOM here,
// so the same file drives the live game and the screenshot scenes.
import {
  CASCADE_BONUS, CASCADE_CHARGES, COLS, KEYSTONES, LETTER_VALUES,
  MAX_WORD, MIN_WORD, ROUND_CLEAR_BONUS, ROUND_SECONDS, ROUND_TARGETS,
  ROUNDS, TILE_BAG,
} from './config.js';
import { intBelow, makeRng, pick } from './random.js';
import { isWord, PREFIXES, WORDS } from './words.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_ROUND_END = 'round-end';
export const PHASE_OVER = 'over';

/** A tile: its letter, its point value, and whether it is a keystone tile. */
export function makeTile(letter, keystone) {
  return { letter, value: LETTER_VALUES[letter] ?? 1, keystone: letter === keystone };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.round = 1;
    this.score = 0;
    this.wordsFound = [];
    this.bestWord = null;
    this.bestScore = 0;
    this.cascadeMeter = 0;
    this.phase = PHASE_TITLE;
    this.timeLeft = ROUND_SECONDS;
    this.message = '';
    this.messageKind = '';
    this.roundCleared = false;
    this.startRound();
  }

  get keystone() {
    return KEYSTONES[(this.round - 1) % KEYSTONES.length];
  }

  get target() {
    return ROUND_TARGETS[this.round - 1];
  }

  get roundStartScore() {
    return this.roundStartScores[this.round - 1];
  }

  startRound() {
    this.roundStartScores = this.roundStartScores ?? [];
    this.roundStartScores[this.round - 1] = this.score;
    this.timeLeft = ROUND_SECONDS;
    this.cascadeMeter = 0;
    this.selection = [];
    this.grid = [];
    for (let r = 0; r < 6; r += 1) {
      const row = [];
      for (let c = 0; c < 6; c += 1) row.push(makeTile(pick(this.rng, TILE_BAG), this.keystone));
      this.grid.push(row);
    }
    this.ensureWord();
  }

  /** Re-roll the grid until it holds at least one spellable word. */
  ensureWord() {
    for (let tries = 0; tries < 40 && !this.findBestWord(); tries += 1) {
      for (let r = 0; r < 6; r += 1) {
        for (let c = 0; c < 6; c += 1) this.grid[r][c] = makeTile(pick(this.rng, TILE_BAG), this.keystone);
      }
    }
  }

  at(r, c) {
    return this.grid[r][c];
  }

  static adjacent(a, b) {
    return Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1 && !(a.r === b.r && a.c === b.c);
  }

  inSelection(r, c) {
    return this.selection.some((p) => p.r === r && p.c === c);
  }

  /** Click (or arrow-key + Enter) a tile: extend the chain, or step back. */
  select(r, c) {
    if (this.phase !== PHASE_PLAY) return false;
    const last = this.selection[this.selection.length - 1];
    if (last && last.r === r && last.c === c) {
      this.selection.pop();
      return true;
    }
    if (this.inSelection(r, c)) return false;
    if (this.selection.length === 0) {
      this.selection = [{ r, c }];
      return true;
    }
    if (this.selection.length >= MAX_WORD) return false;
    if (World.adjacent(last, { r, c })) {
      this.selection.push({ r, c });
      return true;
    }
    return false;
  }

  undo() {
    this.selection.pop();
  }

  clearSelection() {
    this.selection = [];
  }

  selectedWord() {
    return this.selection.map((p) => this.grid[p.r][p.c].letter).join('');
  }

  /** Score a word before it is played: values + length bonus, doubled on keystone. */
  scoreWord(cells) {
    let sum = 0;
    let keystoneUsed = false;
    for (const p of cells) {
      const tile = this.grid[p.r][p.c];
      sum += tile.value;
      if (tile.keystone) keystoneUsed = true;
    }
    let points = sum + (cells.length - 2) * 2;
    if (keystoneUsed) points *= 2;
    return { points, keystoneUsed };
  }

  /** Submit the current chain. Returns {ok, word, points, ...} and mutates. */
  submit() {
    const word = this.selectedWord();
    if (word.length < MIN_WORD) {
      this.setMessage(`"${word || '…'}" is too short — spell ${MIN_WORD}+ letters`, 'bad');
      return { ok: false, reason: 'short' };
    }
    if (!isWord(word)) {
      this.setMessage(`"${word}" is not in the word list`, 'bad');
      this.clearSelection();
      return { ok: false, reason: 'not-a-word' };
    }
    const cells = [...this.selection];
    const { points, keystoneUsed } = this.scoreWord(cells);
    this.score += points;
    this.wordsFound.push({ word, points });
    if (points > this.bestScore) {
      this.bestScore = points;
      this.bestWord = word;
    }
    if (keystoneUsed) {
      this.cascadeMeter += 1;
      if (this.cascadeMeter >= CASCADE_CHARGES) {
        this.cascadeMeter = 0;
        this.score += CASCADE_BONUS;
        this.clearBottomRow();
        this.setMessage(`CASCADE! Bottom row cleared, +${CASCADE_BONUS}`, 'cascade');
      } else {
        this.setMessage(`"${word}" +${points} — keystone! ${this.cascadeMeter}/${CASCADE_CHARGES} to cascade`, 'good');
      }
    } else {
      this.setMessage(`"${word}" +${points}`, 'good');
    }
    this.removeCells(cells);
    this.clearSelection();
    this.ensureWord();
    return { ok: true, word, points, keystoneUsed };
  }

  setMessage(text, kind) {
    this.message = text;
    this.messageKind = kind;
  }

  /** Remove cells, let the letters above fall, rain new ones in on top. */
  removeCells(cells) {
    const removed = new Set(cells.map((p) => `${p.r},${p.c}`));
    for (let c = 0; c < COLS; c += 1) {
      const kept = [];
      for (let r = 5; r >= 0; r -= 1) {
        if (!removed.has(`${r},${c}`)) kept.push(this.grid[r][c]);
      }
      let r = 5;
      for (const tile of kept) this.grid[r][c] = tile, r -= 1;
      while (r >= 0) {
        this.grid[r][c] = makeTile(pick(this.rng, TILE_BAG), this.keystone);
        r -= 1;
      }
    }
  }

  clearBottomRow() {
    const cells = [];
    for (let c = 0; c < COLS; c += 1) cells.push({ r: 5, c });
    this.removeCells(cells);
  }

  shuffle() {
    const letters = [];
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 6; c += 1) letters.push(this.grid[r][c].letter);
    }
    for (let i = letters.length - 1; i > 0; i -= 1) {
      const j = intBelow(this.rng, i + 1);
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    let i = 0;
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 6; c += 1) this.grid[r][c] = makeTile(letters[i], this.keystone), i += 1;
    }
    this.clearSelection();
    this.ensureWord();
    this.setMessage('Board shuffled — fresh letters, same round', 'info');
  }

  /** Advance the clock by dt seconds; ends the round at zero. */
  tick(dt) {
    if (this.phase !== PHASE_PLAY) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) this.endRound();
  }

  endRound() {
    this.clearSelection();
    const gained = this.score - this.roundStartScore;
    this.roundCleared = gained >= this.target;
    if (this.roundCleared) this.score += ROUND_CLEAR_BONUS;
    this.phase = this.round >= ROUNDS ? PHASE_OVER : PHASE_ROUND_END;
  }

  nextRound() {
    this.round += 1;
    this.phase = PHASE_PLAY;
    this.startRound();
  }

  startGame() {
    this.reset();
    this.phase = PHASE_PLAY;
  }

  /** Depth-first search for the best word on the board (autopilot + hints). */
  findBestWord() {
    let best = null;
    const seen = new Set();
    const walk = (r, c, path, text) => {
      const key = `${r},${c}`;
      if (seen.has(key)) return;
      const next = text + this.grid[r][c].letter;
      const lower = next.toLowerCase();
      if (lower.length > 2 && !PREFIXES.has(lower) && !WORDS.has(lower)) return;
      seen.add(key);
      path.push({ r, c });
      if (lower.length >= MIN_WORD && WORDS.has(lower)) {
        const { points } = this.scoreWord(path);
        if (!best || points > best.points) best = { word: next, cells: [...path], points };
      }
      if (next.length < MAX_WORD) {
        for (let dr = -1; dr <= 1; dr += 1) {
          for (let dc = -1; dc <= 1; dc += 1) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < 6 && nc >= 0 && nc < 6) walk(nr, nc, path, next);
          }
        }
      }
      path.pop();
      seen.delete(key);
    };
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 6; c += 1) walk(r, c, [], '');
    }
    return best;
  }

  /** One autopilot move: spell the best word on the board, if any. */
  autopilotMove() {
    const best = this.findBestWord();
    if (!best) {
      this.shuffle();
      return false;
    }
    this.selection = best.cells;
    this.submit();
    return true;
  }
}
