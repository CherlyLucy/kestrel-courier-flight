// Kestrel Courier — Archipelago Air Post. Entry point: screens, fixed-step loop,
// input wiring, sound events, touch buttons and screenshot staging.
import { createGame, step, autopilotInput } from './world.js';
import { render, touchButtons } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';
import { loadBest, recordLeg, loadBadges, recordBadges } from './records.js';
import { evaluateBadges } from './badges.js';
import { REFITS, LEGS } from './config.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');

let state, screen = 'title', selectedLeg = 0, campaignScore = 0, refitId = 'standard';
const sound = new SoundBank();
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const ui = { screen, selectedLeg, camera: 'chase', muted: false, best: loadBest(storage), newBest: false, refit: refitId, badges: loadBadges(storage), freshBadges: [], touch: matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window };

function attractState(leg) {
  const s = createGame(seed, leg, 0, refitId);
  const a = s.route.via[0], b = s.route.via[Math.min(2, s.route.via.length - 1)];
  Object.assign(s, { phase: 'flying', x: a[0], y: a[2] + 25, z: a[1], heading: Math.atan2(b[0] - a[0], b[1] - a[1]),
    speed: 70, throttle: 0.74, message: '', messageTime: 0, objectiveIndex: 1 });
  return s;
}
function startLeg(leg, carry = 0) {
  state = createGame(seed, leg, carry, refitId);
  campaignScore = carry;
  ui.newBest = false; ui.freshBadges = [];
  screen = 'playing';
  statusEl.textContent = `${state.leg.name}. ${state.leg.blurb}`;
}
if (shot) {
  const staged = stageShot(shot, seed);
  state = staged.state; screen = staged.screen; selectedLeg = staged.selectedLeg;
  if (staged.badges) ui.badges = staged.badges;
  if (staged.freshBadges) ui.freshBadges = staged.freshBadges;
  if (staged.best) ui.best = staged.best;
  if (staged.camera) ui.camera = staged.camera;
} else {
  state = attractState(0);
}

function onAction(key) {
  sound.ensure();
  if (shot) return;
  if (screen === 'title') {
    if (['1','2','3','4','5','6'].includes(key)) { selectedLeg = Number(key) - 1; state = attractState(selectedLeg); }
    else if (key === 'q') {
      const i = REFITS.findIndex((r) => r.id === refitId);
      refitId = REFITS[(i + 1) % REFITS.length].id; ui.refit = refitId; state = attractState(selectedLeg);
    }
    else if (key === 'enter' || key === ' ') startLeg(selectedLeg, 0);
    else if (key === 'h') screen = 'help';
  } else if (screen === 'playing') {
    if (key === 'c') ui.camera = ui.camera === 'cockpit' ? 'chase' : 'cockpit';
    else if (key === 'p' || key === 'escape') screen = 'paused';
    else if (key === 'h') screen = 'help';
    else if (key === 'r') startLeg(state.legIndex, campaignScore);
    else if (key === 't') { screen = 'title'; state = attractState(selectedLeg); }
  } else if (screen === 'paused') {
    if (key === 'c') ui.camera = ui.camera === 'cockpit' ? 'chase' : 'cockpit';
    else if (key === 'p' || key === 'escape' || key === 'enter') screen = 'playing';
    else if (key === 'r') startLeg(state.legIndex, campaignScore);
    else if (key === 't') { screen = 'title'; state = attractState(selectedLeg); }
  } else if (screen === 'help') {
    if (key === 'h' || key === 'escape' || key === 'enter') screen = state.phase === 'takeoff' && state.time === 0 ? 'title' : 'playing';
  } else if (screen === 'grade') {
    if (key === 'enter') {
      if (state.legIndex < LEGS.length - 1) startLeg(state.legIndex + 1, state.score);
      else startLeg(0, 0);
    } else if (key === 'r') startLeg(state.legIndex, campaignScore);
    else if (key === 't') { screen = 'title'; selectedLeg = 0; state = attractState(0); }
  } else if (screen === 'crashed') {
    if (key === 'enter' || key === 'r') startLeg(state.legIndex, campaignScore);
    else if (key === 't') { screen = 'title'; state = attractState(selectedLeg); }
  }
  if (key === 'm') ui.muted = sound.toggleMute();
}
const input = new Input(canvas, onAction);

// Touch buttons + tap-to-start.
const activeTouches = new Map();
function syncTouch() {
  const ids = new Set(activeTouches.values());
  input.touch.roll = (ids.has('right') ? 1 : 0) - (ids.has('left') ? 1 : 0);
  input.touch.pitch = (ids.has('down') ? 1 : 0) - (ids.has('up') ? 1 : 0);
  input.touch.throttle = (ids.has('thrUp') ? 0.85 : 0) - (ids.has('thrDown') ? 0.85 : 0);
  input.touch.drop = ids.has('drop');
}
canvas.addEventListener('pointerdown', (e) => {
  sound.ensure();
  if (shot) return;
  if (screen === 'title') { startLeg(selectedLeg, 0); return; }
  if (screen === 'grade' || screen === 'crashed') { onAction('enter'); return; }
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  for (const btn of touchButtons(rect.width, rect.height)) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      activeTouches.set(e.pointerId, btn.id); syncTouch(); return;
    }
  }
});
for (const ev of ['pointerup', 'pointercancel']) {
  canvas.addEventListener(ev, (e) => { activeTouches.delete(e.pointerId); syncTouch(); });
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

let last = performance.now(), accumulator = 0, elapsed = 0;
const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) elapsed += dt;
  const time = shot ? 12.35 : elapsed;

  if (!shot && (screen === 'playing' || screen === 'title')) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const inp = screen === 'title' ? autopilotInput(state) : input.read(innerWidth, innerHeight);
      const events = step(state, STEP, inp);
      for (const ev of events) sound.event(ev);
      if (screen === 'title' && (state.phase === 'landed' || state.phase === 'crashed' || state.objectiveIndex > 4)) {
        state = attractState(selectedLeg);
      }
      if (screen === 'playing' && state.phase === 'landed') {
        screen = 'grade';
        const rec = recordLeg(storage, { score: state.legScore, grade: state.landingGrade.grade, leg: state.legIndex + 1 });
        ui.best = rec.best; ui.newBest = rec.isNew;
        const brec = recordBadges(storage, evaluateBadges(state));
        ui.badges = brec.badges; ui.freshBadges = brec.fresh;
        statusEl.textContent = `Mail delivered. Grade ${state.landingGrade.grade}, score ${state.score}.`;
      }
      if (screen === 'playing' && state.phase === 'crashed') {
        screen = 'crashed';
        statusEl.textContent = `Down: ${state.endReason}. Press Enter to retry.`;
      }
    }
  }
  sound.update(state.throttle, state.speed, state.inStorm, screen === 'playing');
  ui.screen = screen; ui.selectedLeg = selectedLeg; ui.refit = refitId;
  render(ctx, innerWidth, innerHeight, state, ui, time);
}
requestAnimationFrame(frame);
// Exposed for local play-testing in devtools; not used by the game itself.
window.__kestrel = { get state() { return state; }, get screen() { return screen; } };
