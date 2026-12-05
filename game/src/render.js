// Word Cascade's renderer: the world is plain data, this file turns it into
// DOM. One render() per frame paints the board, the word in progress, the
// score, the timer, the keystone meter and the message — and swaps the
// title / round-end / game-over overlays.
import { COLS, ROWS } from './config.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_ROUND_END, PHASE_TITLE } from './world.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class Renderer {
  constructor(root, world) {
    this.world = world;
    this.root = root;
    this.root.innerHTML = '';
    this.root.append(
      this.buildHeader(),
      this.buildBoard(),
      this.buildWordBar(),
      this.buildControls(),
    );
    this.overlay = el('div', 'overlay hidden');
    this.root.append(this.overlay);
    this.cells = [];
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const tile = el('button', 'tile', this.world.at(r, c).letter);
        tile.dataset.r = String(r);
        tile.dataset.c = String(c);
        tile.type = 'button';
        this.boardEl.append(tile);
        this.cells.push(tile);
      }
    }
  }

  buildHeader() {
    const header = el('header', 'hud');
    this.titleEl = el('h1', 'game-title', 'WORD CASCADE');
    this.roundEl = el('div', 'hud-item');
    this.scoreEl = el('div', 'hud-item');
    this.targetEl = el('div', 'hud-item');
    this.timerEl = el('div', 'hud-item timer');
    this.keystoneEl = el('div', 'hud-item keystone');
    header.append(this.titleEl, this.roundEl, this.scoreEl, this.targetEl, this.timerEl, this.keystoneEl);
    return header;
  }

  buildBoard() {
    this.boardEl = el('div', 'board');
    this.boardEl.style.setProperty('--cols', String(COLS));
    return this.boardEl;
  }

  buildWordBar() {
    const bar = el('div', 'wordbar');
    this.wordEl = el('div', 'word');
    this.messageEl = el('div', 'message');
    this.meterEl = el('div', 'meter');
    bar.append(this.wordEl, this.messageEl, this.meterEl);
    return bar;
  }

  buildControls() {
    const row = el('div', 'controls');
    this.spellBtn = el('button', 'btn primary', 'Spell it! ⏎');
    this.spellBtn.type = 'button';
    this.clearBtn = el('button', 'btn', 'Clear ✕');
    this.clearBtn.type = 'button';
    this.shuffleBtn = el('button', 'btn', 'Shuffle ⟳');
    this.shuffleBtn.type = 'button';
    this.helpBtn = el('button', 'btn', 'How to play ?');
    this.helpBtn.type = 'button';
    row.append(this.spellBtn, this.clearBtn, this.shuffleBtn, this.helpBtn);
    return row;
  }

  render() {
    const w = this.world;
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const tile = this.cells[r * COLS + c];
        const data = w.at(r, c);
        tile.textContent = data.letter;
        tile.classList.toggle('keystone', data.keystone);
        tile.classList.toggle('selected', w.inSelection(r, c));
        const order = w.selection.findIndex((p) => p.r === r && p.c === c);
        tile.dataset.order = order >= 0 ? String(order + 1) : '';
        const val = tile.querySelector('.val');
        if (val) val.textContent = String(data.value);
        else tile.append(el('span', 'val', String(data.value)));
      }
    }
    this.roundEl.textContent = `Round ${w.round}/3`;
    this.scoreEl.textContent = `Score ${w.score}`;
    this.targetEl.textContent = `Target ${w.target}`;
    const seconds = Math.ceil(w.timeLeft);
    this.timerEl.textContent = `⏱ ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    this.timerEl.classList.toggle('low', w.timeLeft <= 15 && w.phase === PHASE_PLAY);
    this.keystoneEl.textContent = `★ Keystone ${w.keystone} (×2)`;
    this.wordEl.textContent = w.selectedWord() || '— click letters to spell —';
    this.wordEl.classList.toggle('empty', w.selection.length === 0);
    this.messageEl.textContent = w.message;
    this.messageEl.className = `message ${w.messageKind}`;
    this.meterEl.textContent = `Cascade ${'●'.repeat(w.cascadeMeter)}${'○'.repeat(3 - w.cascadeMeter)} — keystone words charge it`;
    this.spellBtn.disabled = w.phase !== PHASE_PLAY || w.selection.length < 3;
    this.renderOverlay();
  }

  renderOverlay() {
    const w = this.world;
    const overlay = this.overlay;
    if (w.phase === PHASE_PLAY) {
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
      return;
    }
    overlay.classList.remove('hidden');
    if (w.phase === PHASE_TITLE) {
      overlay.innerHTML = '';
      overlay.append(
        el('h2', 'overlay-title', 'WORD CASCADE'),
        el('p', 'tagline', 'Letters rain down. You dig words out.'),
        this.howTo(),
        el('p', 'tagline', 'Press Start — 3 rounds, 90 seconds each. Reach the target to clear the round!'),
      );
      const start = el('button', 'btn primary big', '▶ Start playing');
      start.type = 'button';
      start.id = 'start-btn';
      overlay.append(start);
      return;
    }
    if (w.phase === PHASE_ROUND_END) {
      const gained = w.score - w.roundStartScore;
      overlay.innerHTML = '';
      overlay.append(
        el('h2', 'overlay-title', w.roundCleared ? `Round ${w.round} cleared! 🎉` : `Round ${w.round} over`),
        el('p', 'tagline', `You scored ${gained} (target ${w.target})${w.roundCleared ? ` — clear bonus +50!` : ''}. Total: ${w.score}.`),
        el('p', 'tagline', `Best word so far: ${w.bestWord ?? '—'} (+${w.bestScore}). Words found: ${w.wordsFound.length}.`),
      );
      const next = el('button', 'btn primary big', `▶ Round ${w.round + 1} — keystone ${KEYSTONE_NEXT[w.round] ?? ''}`);
      next.type = 'button';
      next.id = 'next-btn';
      overlay.append(next);
      return;
    }
    // PHASE_OVER
    overlay.innerHTML = '';
    overlay.append(
      el('h2', 'overlay-title', 'Game over! 🏆'),
      el('p', 'tagline', `Final score: ${w.score} — ${w.wordsFound.length} words spelled.`),
      el('p', 'tagline', `Best word: ${w.bestWord ?? '—'} (+${w.bestScore}).`),
      el('p', 'tagline', w.wordsFound.slice(-5).map((e) => `${e.word} +${e.points}`).join(' · ') || 'No words yet — try again!'),
    );
    const again = el('button', 'btn primary big', '↻ Play again');
    again.type = 'button';
    again.id = 'again-btn';
    overlay.append(again);
  }

  howTo() {
    const box = el('div', 'howto');
    const lines = [
      ['1. Link letters', 'Click tiles next to each other (any direction) to spell a word of 3+ letters.'],
      ['2. Words burst', 'A real word pops its tiles: letters above cascade down and fresh ones rain in.'],
      ['3. Keystone ★', `Gold tiles show this round's keystone letter (${this.world.keystone}). Use one: the word scores ×2 and charges the cascade meter.`],
      ['4. Cascade', 'Charge the meter 3 times and the whole bottom row clears for +25.'],
      ['Controls', 'Mouse: click tiles, then Spell it! (or Enter). Keys: arrows move, Enter picks, Backspace undoes, Esc clears.'],
    ];
    for (const [head, body] of lines) {
      const row = el('div', 'howto-row');
      row.append(el('strong', '', `${head} — `), document.createTextNode(body));
      box.append(row);
    }
    return box;
  }
}

const KEYSTONE_NEXT = { 1: 'T', 2: 'R', 3: 'S' };
