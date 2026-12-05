// Word Cascade's bootstrap: build the world, paint it, run the clock and
// the screenshot scenes. `?shot=start|play|end&seed=N` stages a fixed
// scene for screenshots; without it, a fresh game waits on the title
// screen. Sounds are tiny WebAudio blips made in code — no audio files.
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 2147483647);
const shot = params.get('shot');

const world = new World(seed);
const renderer = new Renderer(document.getElementById('app'), world);

// --- sounds: two short blips, good word up, bad word down ---------------
let audio = null;
function blip(kind) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.value = kind === 'good' ? 660 : kind === 'cascade' ? 880 : 180;
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.15);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.16);
  } catch {
    // Sound is garnish; a browser without audio still plays.
  }
}

function onAction(kind) {
  if (kind === 'submit') blip(world.messageKind === 'cascade' ? 'cascade' : 'good');
  else if (kind === 'reject') blip('bad');
}

new Input(world, renderer, onAction);

if (shot) {
  stageShot(shot, world);
  renderer.render();
} else {
  renderer.render();
  // The clock: one tick per animation frame while a round is playing.
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const before = world.phase;
    world.tick(dt);
    if (world.phase !== before) renderer.render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  // Repaint the timer twice a second even when nothing else changes.
  setInterval(() => {
    if (world.phase === 'play') renderer.render();
  }, 500);
}
