// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh world with a fixed seed, steered by the
// autopilot (always spell the best word on the board), so the frame is
// what a short game really looks like and the same seed always gives the
// same frame. The start scene shows the how-to-play title; play shows a
// round in progress with words found and feedback; end plays a whole
// round out and shows the game-over screen.
import { PHASE_OVER, PHASE_PLAY, PHASE_ROUND_END, World } from './world.js';

/** Stage `world` into the named scene and return the seed's best word. */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    return { phase: world.phase, best: null };
  }
  world.phase = PHASE_PLAY;
  // Play scene: 40 seconds of autopilot play, mid-round.
  const playSeconds = name === 'play' ? 40 : 90;
  const step = name === 'play' ? 0.5 : 1.0;
  if (name === 'play') {
    for (let t = 0; t < playSeconds; t += step) {
      if (world.phase !== PHASE_PLAY) break;
      world.autopilotMove();
      world.tick(step);
    }
    // Leave a word half-spelled on the board so the frame shows the
    // in-progress word as well as the feedback of the last one.
    const best = world.findBestWord();
    if (best) world.selection = best.cells.slice(0, Math.min(3, best.cells.length));
    return { phase: PHASE_PLAY, best };
  }
  // End scene: play all three rounds out, so the game-over screen shows
  // a real final score, then stop on it.
  let guard = 0;
  while (world.phase !== PHASE_OVER && guard < 1000) {
    guard += 1;
    if (world.phase === PHASE_PLAY) {
      world.autopilotMove();
      world.tick(step);
    } else if (world.phase === PHASE_ROUND_END) {
      world.nextRound();
    }
  }
  return { phase: PHASE_OVER, best: null };
}

export { PHASE_OVER, PHASE_PLAY, PHASE_ROUND_END, World };
