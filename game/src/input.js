// Word Cascade's input: mouse clicks on tiles and the keyboard. It only
// talks to the world (select / submit / undo / clear / shuffle) and asks
// the renderer to repaint; the game rules live in world.js.
import { COLS, ROWS } from './config.js';

export class Input {
  constructor(world, renderer, onAction) {
    this.world = world;
    this.renderer = renderer;
    this.onAction = onAction;
    this.cursor = { r: 2, c: 2 };
    renderer.boardEl.addEventListener('click', (event) => {
      const tile = event.target.closest('.tile');
      if (!tile) return;
      const r = Number(tile.dataset.r);
      const c = Number(tile.dataset.c);
      this.cursor = { r, c };
      if (this.world.select(r, c)) this.after('select');
    });
    renderer.spellBtn.addEventListener('click', () => {
      if (this.world.submit().ok) this.after('submit');
      else this.after('reject');
    });
    renderer.clearBtn.addEventListener('click', () => {
      this.world.clearSelection();
      this.after('clear');
    });
    renderer.shuffleBtn.addEventListener('click', () => {
      if (this.world.phase !== 'play') return;
      this.world.shuffle();
      this.after('shuffle');
    });
    renderer.helpBtn.addEventListener('click', () => {
      this.onAction('help');
    });
    renderer.root.addEventListener('click', (event) => {
      const target = event.target.closest('button');
      if (!target) return;
      if (target.id === 'start-btn' || target.id === 'again-btn') {
        this.world.startGame();
        this.after('start');
      } else if (target.id === 'next-btn') {
        this.world.nextRound();
        this.after('next');
      }
    });
    document.addEventListener('keydown', (event) => {
      if (this.world.phase !== 'play') {
        if ((event.key === 'Enter' || event.key === ' ') && this.world.phase !== 'play') {
          const btn = document.querySelector('#start-btn, #next-btn, #again-btn');
          if (btn) {
            btn.click();
            event.preventDefault();
          }
        }
        return;
      }
      const { r, c } = this.cursor;
      if (event.key === 'ArrowUp') this.cursor = { r: Math.max(0, r - 1), c };
      else if (event.key === 'ArrowDown') this.cursor = { r: Math.min(ROWS - 1, r + 1), c };
      else if (event.key === 'ArrowLeft') this.cursor = { r, c: Math.max(0, c - 1) };
      else if (event.key === 'ArrowRight') this.cursor = { r, c: Math.min(COLS - 1, c + 1) };
      else if (event.key === 'Enter') {
        if (this.world.select(this.cursor.r, this.cursor.c)) this.after('select');
        event.preventDefault();
        return;
      } else if (event.key === ' ') {
        if (this.world.submit().ok) this.after('submit');
        else this.after('reject');
        event.preventDefault();
        return;
      } else if (event.key === 'Backspace') {
        this.world.undo();
        this.after('undo');
        event.preventDefault();
        return;
      } else if (event.key === 'Escape') {
        this.world.clearSelection();
        this.after('clear');
        return;
      } else {
        return;
      }
      this.highlightCursor();
      this.after('move');
    });
  }

  after(kind) {
    this.highlightCursor();
    this.renderer.render();
    this.onAction(kind);
  }

  highlightCursor() {
    for (const tile of this.renderer.cells) {
      tile.classList.toggle(
        'cursor',
        Number(tile.dataset.r) === this.cursor.r && Number(tile.dataset.c) === this.cursor.c,
      );
    }
  }
}
