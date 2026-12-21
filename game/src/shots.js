// Deterministic screenshot staging (?shot=cover|title|storm|grade|cockpit&seed=N).
// Each state is a real game state rendered by the normal renderer — no compositing.
import { createGame } from './world.js';

export function stageShot(name, seed = 7) {
  if (name === 'title') {
    const s = createGame(seed, 0);
    Object.assign(s, { phase: 'flying', x: 60, y: 235, z: -760, heading: 0.62, pitch: 0.04, roll: 0.22,
      speed: 71, throttle: 0.74, timeOfDay: 0.3, objectiveIndex: 1, ringsHit: 1, score: 400, message: '', messageTime: 0 });
    return { state: s, screen: 'title', selectedLeg: 3,
      badges: ['first-post', 'ring-master', 'bullseye', 'smooth', 'storm-rider', 'fuel-sipper', 'untouched'],
      best: { score: 5102, grade: 'A', leg: 3 } };
  }
  if (name === 'storm') {
    // Night Lantern Run in a storm cell: moon, stars, lit windows, rain streaks.
    const s = createGame(seed, 3);
    Object.assign(s, { phase: 'flying', x: -880, y: 175, z: -560, heading: -0.35, pitch: 0.05, roll: -0.3,
      speed: 66, throttle: 0.82, time: 58, objectiveIndex: 3, ringsHit: 2, dropsHit: 1, score: 1980, legScore: 1980,
      fuel: 71, hull: 84, inStorm: true, shake: 0.35, windSpeed: 7, gust: 4,
      message: '⚠ Storm cell off Moth Island — hull taking a beating', messageTime: 4 });
    if (s.storms[0]) Object.assign(s.storms[0], { x: -1150, z: -80, r: 380 });
    return { state: s, screen: 'playing', selectedLeg: 3 };
  }
  if (name === 'grade') {
    // Leg 6 delivered: numbers from the measured seed-7 autopilot run.
    const s = createGame(seed, 5);
    Object.assign(s, { phase: 'landed', x: 0, y: 8, z: -1500, heading: 0, pitch: 0, roll: 0,
      speed: 0, throttle: 0, time: 175, timeOfDay: 0.52, objectiveIndex: s.objectives.length,
      ringsHit: 10, dropsHit: 2, cargo: 0, fuel: 28, hull: 84, score: 5138, legScore: 5138, message: '', messageTime: 0,
      landingGrade: { sink: 1.6, gentle: true, landingPts: 800, timeBonus: 500, hullBonus: 504, fuelBonus: 84,
        total: 5138, rings: 10, drops: 2, grade: 'A' } });
    s.objectives.forEach((o) => { o.done = true; });
    return { state: s, screen: 'grade', selectedLeg: 5,
      badges: ['first-post', 'ring-master', 'bullseye', 'smooth', 'storm-rider', 'fuel-sipper', 'untouched', 'night-owl', 'fog-runner', 'thermal', 'grand-circuit'],
      freshBadges: ['thermal', 'grand-circuit'],
      best: { score: 5138, grade: 'A', leg: 6 } };
  }
  if (name === 'cockpit') {
    // Pilot's seat at dusk, ring ahead over Gullspire: lit gauges, banked yoke.
    const s = createGame(seed, 0);
    Object.assign(s, { phase: 'flying', x: 505, y: 188, z: -575, heading: 0.66, pitch: 0.05, roll: 0.2,
      speed: 72, throttle: 0.78, time: 43, timeOfDay: 0.8, objectiveIndex: 2, ringsHit: 2,
      score: 950, legScore: 950, fuel: 84, hull: 96, vspeed: 2.4,
      message: '', messageTime: 0 });
    return { state: s, screen: 'playing', selectedLeg: 0, camera: 'cockpit' };
  }
  // cover (default): chase view threading toward a ring over Gullspire at first light.
  const s = createGame(seed, 0);
  Object.assign(s, { phase: 'flying', x: 505, y: 188, z: -575, heading: 0.66, pitch: 0.05, roll: 0.2,
    speed: 72, throttle: 0.78, time: 43, timeOfDay: 0.32, objectiveIndex: 2, ringsHit: 2,
    score: 950, legScore: 950, fuel: 84, hull: 96, vspeed: 2.4,
    message: 'Ring threaded +250 — Gullspire beacon drop next', messageTime: 4 });
  return { state: s, screen: 'playing', selectedLeg: 0 };
}
