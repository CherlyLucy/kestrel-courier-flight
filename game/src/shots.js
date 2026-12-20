// Deterministic screenshot staging (?shot=cover|title|storm|grade&seed=N).
// Each state is a real game state rendered by the normal renderer — no compositing.
import { createGame } from './world.js';

export function stageShot(name, seed = 7) {
  if (name === 'title') {
    const s = createGame(seed, 0);
    Object.assign(s, { phase: 'flying', x: 60, y: 235, z: -760, heading: 0.62, pitch: 0.04, roll: 0.22,
      speed: 71, throttle: 0.74, timeOfDay: 0.3, objectiveIndex: 1, ringsHit: 1, score: 400, message: '', messageTime: 0 });
    return { state: s, screen: 'title', selectedLeg: 0 };
  }
  if (name === 'storm') {
    const s = createGame(seed, 2);
    Object.assign(s, { phase: 'flying', x: -1420, y: 205, z: 60, heading: -0.62, pitch: 0.05, roll: -0.34,
      speed: 68, throttle: 0.82, time: 74, objectiveIndex: 2, ringsHit: 2, score: 1450, legScore: 1450,
      fuel: 63, hull: 71, inStorm: true, shake: 0.4, windSpeed: 9, gust: 5,
      message: '⚠ Storm cell on the ridge — hull taking a beating', messageTime: 4 });
    if (s.storms[0]) Object.assign(s.storms[0], { x: -1630, z: 420, r: 380 });
    if (s.storms[1]) Object.assign(s.storms[1], { x: -1150, z: 700, r: 330 });
    return { state: s, screen: 'playing', selectedLeg: 2 };
  }
  if (name === 'grade') {
    const s = createGame(seed, 0);
    Object.assign(s, { phase: 'landed', x: 1550, y: 8, z: 760, heading: -0.5, pitch: 0, roll: 0,
      speed: 0, throttle: 0, time: 96, timeOfDay: 0.36, objectiveIndex: s.objectives.length,
      ringsHit: 6, dropsHit: 1, cargo: 0, fuel: 58, hull: 92, score: 4210, legScore: 4210, message: '', messageTime: 0,
      landingGrade: { sink: 1.8, gentle: true, landingPts: 800, timeBonus: 216, hullBonus: 552, fuelBonus: 174,
        total: 4210, rings: 6, drops: 1, grade: 'A' } });
    s.objectives.forEach((o) => { o.done = true; });
    return { state: s, screen: 'grade', selectedLeg: 0 };
  }
  // cover (default): chase view threading toward a ring over Gullspire at first light.
  const s = createGame(seed, 0);
  Object.assign(s, { phase: 'flying', x: 505, y: 188, z: -575, heading: 0.66, pitch: 0.05, roll: 0.2,
    speed: 72, throttle: 0.78, time: 43, timeOfDay: 0.32, objectiveIndex: 2, ringsHit: 2,
    score: 950, legScore: 950, fuel: 84, hull: 96, vspeed: 2.4,
    message: 'Ring threaded +250 — Gullspire beacon drop next', messageTime: 4 });
  return { state: s, screen: 'playing', selectedLeg: 0 };
}
