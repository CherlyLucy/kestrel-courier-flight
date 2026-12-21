// Kestrel Courier simulation: pure, deterministic, DOM-free. The renderer and the
// Node test both drive this same step function, so what is tested is what is played.
import { WORLD, LEGS, SCORE, REFITS } from './config.js';
import { makeRng, clamp, angleWrap, dist2d } from './random.js';

// The archipelago: x east, z north, y altitude in metres. Heading 0 = north, clockwise.
export const ISLANDS = [
  { name: 'Ternfield',    x: 0,     z: -1500, r: 520, h: 46,  kind: 'airfield' },
  { name: 'Gullspire',    x: 620,   z: -420,  r: 380, h: 128, kind: 'peak' },
  { name: 'Port Saffron', x: 1550,  z: 760,   r: 560, h: 58,  kind: 'harbour' },
  { name: 'Brine Cay',    x: 420,   z: 1250,  r: 300, h: 34,  kind: 'cay' },
  { name: 'Lantern Rock', x: -1050, z: 2050,  r: 460, h: 96, kind: 'lighthouse' },
  { name: 'Ember Isle',   x: -1650, z: 350,   r: 600, h: 182, kind: 'volcano' },
  { name: 'Moth Island',  x: -700,  z: -850,  r: 340, h: 70,  kind: 'forest' },
  { name: 'Kelp Shallows',x: 1150,  z: -1250, r: 420, h: 16,  kind: 'cay' },
  { name: 'Widow Peak',   x: 2100,  z: 2050,  r: 520, h: 208, kind: 'peak' },
  { name: 'Little Anvil', x: -2100, z: -300,  r: 380, h: 95,  kind: 'forest' },
];

// Runways sit on flat aprons at elevation 6 m. heading = direction of take-off/landing run.
export const RUNWAYS = {
  Ternfield:    { island: 'Ternfield',    x: 0,     z: -1500, heading: 0,            len: 460, wid: 34, elev: 6 },
  'Port Saffron': { island: 'Port Saffron', x: 1550, z: 760,   heading: -0.5,         len: 460, wid: 34, elev: 6 },
  'Lantern Rock': { island: 'Lantern Rock', x: -1050, z: 2050, heading: 2.35,         len: 440, wid: 34, elev: 6 },
};

const ROUTES = [
  { start: 'Ternfield', end: 'Port Saffron',
    via: [[120, -1050, 90], [430, -700, 150], [700, -330, 190], [980, 60, 170], [1620, 300, 125], [1605, 545, 80]],
    drops: [{ x: 620, z: -420, label: 'Gullspire beacon', after: 2 }] },
  { start: 'Port Saffron', end: 'Lantern Rock',
    via: [[1250, 1050, 110], [820, 1180, 150], [430, 1240, 120], [60, 1450, 170], [-330, 1620, 190], [-640, 1820, 150], [-860, 1960, 105], [-980, 2020, 70]],
    drops: [{ x: 420, z: 1250, label: 'Brine Cay jetty', after: 2 }, { x: -1050, z: 2050, label: 'Lantern Rock light', after: 5 }] },
  { start: 'Lantern Rock', end: 'Ternfield',
    via: [[-1330, 1600, 140], [-1560, 1050, 200], [-1680, 430, 240], [-1500, -180, 210], [-1120, -620, 175], [-720, -860, 150], [-430, -1080, 120], [-230, -1280, 95], [-110, -1400, 70], [-40, -1460, 45]],
    drops: [{ x: -1650, z: 350, label: 'Ember Isle forge', after: 2 }, { x: -700, z: -850, label: 'Moth Island post', after: 7 }] },
  { start: 'Ternfield', end: 'Lantern Rock',
    via: [[-350, -1250, 110], [-700, -850, 160], [-1050, -350, 150], [-1350, 250, 185], [-1400, 900, 170], [-1250, 1500, 140], [-1120, 1850, 100], [-1060, 1980, 72]],
    drops: [{ x: -700, z: -850, label: 'Moth Island lanterns', after: 1 }, { x: -1050, z: 2050, label: 'Lantern Rock light', after: 5 }] },
  { start: 'Lantern Rock', end: 'Port Saffron',
    via: [[-650, 1900, 130], [-200, 1650, 115], [200, 1400, 100], [650, 1250, 110], [1050, 1050, 120], [1350, 900, 100], [1480, 820, 78], [1530, 775, 62]],
    drops: [{ x: 420, z: 1250, label: 'Brine Cay rescue supplies', after: 2 }, { x: 1550, z: 760, label: 'Port Saffron harbour mail', after: 5 }] },
  { start: 'Port Saffron', end: 'Ternfield',
    via: [[1750, 1200, 145], [2050, 1750, 235], [1750, 2150, 245], [1100, 1900, 205], [600, 1400, 185], [350, 800, 165], [620, 100, 175], [700, -330, 195], [430, -800, 145], [120, -1200, 95]],
    drops: [{ x: 2100, z: 2050, label: 'Widow Peak lookout', after: 1 }, { x: 620, z: -420, label: 'Gullspire beacon', after: 7 }] },
  { start: 'Ternfield', end: 'Port Saffron',
    via: [[260, -1240, 92], [620, -1120, 118], [980, -1210, 100], [1240, -1245, 88], [1500, -920, 118], [1620, -480, 142], [1460, -60, 128], [1660, 300, 108], [1780, 520, 88], [1685, 625, 68]],
    drops: [{ x: 1150, z: -1250, label: 'Kelp Shallows buoy', after: 3 }, { x: 1550, z: 760, label: 'Port Saffron harbour mail', after: 8 }] },
  { start: 'Ternfield', end: 'Lantern Rock',
    via: [[-380, -1220, 110], [-720, -880, 150], [-1180, -720, 170], [-1650, -520, 185], [-2050, -320, 175], [-1980, 120, 205], [-1680, 380, 245], [-1450, 850, 200], [-1280, 1350, 165], [-1180, 1720, 125], [-1120, 1920, 88]],
    drops: [{ x: -700, z: -850, label: 'Moth Island post', after: 1 }, { x: -2100, z: -300, label: 'Little Anvil forge', after: 4 }, { x: -1650, z: 350, label: 'Ember Isle forge', after: 6 }] },
  { start: 'Lantern Rock', end: 'Ternfield',
    via: [[-1320, 1620, 145], [-1580, 1080, 205], [-1720, 620, 250], [-1620, 300, 245], [-1380, -80, 205], [-1020, -420, 175], [-720, -840, 150], [-430, -1080, 120], [-220, -1300, 92], [-90, -1430, 62]],
    drops: [{ x: -1650, z: 350, label: 'Ember Isle forge', after: 3 }, { x: -700, z: -850, label: 'Moth Island post', after: 6 }, { x: 0, z: -1500, label: 'Ternfield post office', after: 8 }] },
  { start: 'Port Saffron', end: 'Lantern Rock',
    via: [[1720, 1120, 130], [1980, 1580, 205], [2080, 2020, 250], [1680, 2220, 225], [1150, 2080, 190], [620, 1780, 160], [300, 1400, 125], [-80, 1580, 150], [-520, 1820, 130], [-850, 1980, 95], [-990, 2030, 70]],
    drops: [{ x: 2100, z: 2050, label: 'Widow Peak lookout', after: 2 }, { x: 420, z: 1250, label: 'Brine Cay jetty', after: 6 }, { x: -1050, z: 2050, label: 'Lantern Rock light', after: 9 }] },
  { start: 'Ternfield', end: 'Port Saffron',
    via: [[180, -1080, 95], [420, -720, 140], [700, -330, 185], [760, 180, 165], [620, 760, 140], [430, 1220, 115], [820, 1180, 125], [1220, 1020, 110], [1520, 900, 88], [1600, 800, 66]],
    drops: [{ x: 620, z: -420, label: 'Gullspire beacon', after: 2 }, { x: 420, z: 1250, label: 'Brine Cay jetty', after: 5 }, { x: 1550, z: 760, label: 'Port Saffron harbour mail', after: 8 }] },
  { start: 'Lantern Rock', end: 'Ternfield',
    via: [[-620, 2080, 150], [-80, 2200, 180], [520, 2180, 210], [1250, 2140, 235], [1980, 2060, 255], [1750, 1500, 220], [1200, 1050, 195], [700, 620, 175], [620, 60, 180], [660, -380, 195], [430, -820, 145], [140, -1200, 98]],
    drops: [{ x: 2100, z: 2050, label: 'Widow Peak lookout', after: 4 }, { x: 620, z: -420, label: 'Gullspire beacon', after: 9 }] },
];

// ---- seeded contracts -----------------------------------------------------------
// 36 playable contracts per seed, generated deterministically: a departure gate,
// ring route detouring via two islands, 2-3 parcel drops, an approach gate, and one
// of six weather profiles (dawn / squall / dusk / night / fog / thermal, six each).
// Same seed + index always yields the same contract, so ?seed=N reshuffles the board.
export const CONTRACT_COUNT = 36;
const CARGO = ['Vaccine crates', 'Chart tubes', 'Lighthouse oil', 'Seed sacks', 'Radio valves',
  'Harbour ledgers', 'Medicine chest', 'Sailcloth bolts', 'Tea chests', 'Instrument cases',
  'Rescue flares', 'Wedding mail'];
const PROFILES = [
  { key: 'dawn', timeOfDay: 0.24, windBase: 3, stormCount: 0, birdCount: 5 },
  { key: 'squall', timeOfDay: 0.55, windBase: 8, stormCount: 3, birdCount: 4 },
  { key: 'dusk', timeOfDay: 0.85, windBase: 6, stormCount: 1, birdCount: 6 },
  { key: 'night', timeOfDay: 0.97, windBase: 5, stormCount: 1, birdCount: 2, night: true },
  { key: 'fog', timeOfDay: 0.44, windBase: 4, stormCount: 1, birdCount: 4, fog: 0.8 },
  { key: 'thermal', timeOfDay: 0.48, windBase: 6, stormCount: 1, birdCount: 5, thermalCount: 3 },
];

export function generateContract(seed = 7, index = 0) {
  const idx = ((index % CONTRACT_COUNT) + CONTRACT_COUNT) % CONTRACT_COUNT;
  const rng = makeRng(seed * 7919 + idx * 104729 + 17);
  const runwayNames = Object.keys(RUNWAYS);
  const startName = runwayNames[Math.floor(rng() * runwayNames.length)];
  const ends = runwayNames.filter((n) => n !== startName);
  const endName = ends[Math.floor(rng() * ends.length)];
  const pool = ISLANDS.filter((i) => i.name !== startName && i.name !== endName);
  const pick = () => pool.splice(Math.floor(rng() * pool.length), 1)[0];
  const viaIslands = [pick(), pick()];
  const start = RUNWAYS[startName], end = RUNWAYS[endName];
  // Waypoints: departure gate along the take-off heading, the two islands, then
  // the approach gate on the extended centreline, so every contract is flyable
  // with the same take-off and landing geometry as the campaign legs.
  const gates = [
    { x: start.x + Math.sin(start.heading) * 680, z: start.z + Math.cos(start.heading) * 680 },
    ...viaIslands.map((i) => ({ x: i.x, z: i.z })),
    { x: end.x - Math.sin(end.heading) * 780, z: end.z - Math.cos(end.heading) * 780 },
  ];
  const via = [];
  let length = 0;
  for (let g = 0; g < gates.length - 1; g++) {
    const a = gates[g], b = gates[g + 1];
    const d = dist2d(a.x, a.z, b.x, b.z); length += d;
    const n = Math.max(1, Math.round(d / 640));
    const px = -(b.z - a.z) / (d || 1), pz = (b.x - a.x) / (d || 1);
    for (let j = g === 0 ? 0 : 1; j <= n; j++) {
      const t = j / n;
      const off = (rng() - 0.5) * 340 * Math.sin(Math.PI * t);
      const x = Math.round(a.x + (b.x - a.x) * t + px * off);
      const z = Math.round(a.z + (b.z - a.z) * t + pz * off);
      const y = Math.round(clamp(terrainHeight(x, z) + 78 + rng() * 42, 88, 262));
      via.push([x, z, y]);
    }
  }
  // Final ring sits on the approach gate, low enough to start the glide.
  via[via.length - 1] = [gates.at(-1).x, gates.at(-1).z, 82];
  const nearestRing = (x, z) => via.reduce((best, p, i) =>
    dist2d(p[0], p[1], x, z) < dist2d(via[best][0], via[best][1], x, z) ? i : best, 0);
  const drops = viaIslands.map((i) => ({ x: i.x, z: i.z, label: `${i.name} drop`, after: nearestRing(i.x, i.z) }));
  if (rng() < 0.5) drops.push({ x: end.x, z: end.z, label: `${endName} delivery`, after: Math.max(0, via.length - 2) });
  drops.sort((a, b) => a.after - b.after);
  const profile = PROFILES[(idx + Math.abs(seed)) % PROFILES.length];
  const cargo = CARGO[Math.floor(rng() * CARGO.length)];
  const leg = {
    id: `C${idx + 1}`, name: `Contract ${String(idx + 1).padStart(2, '0')} · ${cargo}`,
    route: `${startName} → ${viaIslands[0].name} → ${viaIslands[1].name} → ${endName}`,
    fuel: 100, par: Math.round(length / 52) + 110,
    blurb: `${cargo} for ${endName}: ${via.length} rings, ${drops.length} drops, ${profile.key} weather.`,
    ...profile,
  };
  return { index: idx, cargo, profile: profile.key, leg, route: { start: startName, end: endName, via, drops } };
}

export const generateContracts = (seed = 7) =>
  Array.from({ length: CONTRACT_COUNT }, (_, i) => generateContract(seed, i));


export function terrainHeight(x, z) {
  for (const rw of Object.values(RUNWAYS)) {
    const dx = x - rw.x, dz = z - rw.z;
    const along = dx * Math.sin(rw.heading) + dz * Math.cos(rw.heading);
    const across = dx * Math.cos(rw.heading) - dz * Math.sin(rw.heading);
    if (Math.abs(along) < rw.len / 2 + 280 && Math.abs(across) < rw.wid / 2 + 150) return rw.elev;
  }
  let h = 0;
  for (const isl of ISLANDS) {
    const d = dist2d(x, z, isl.x, isl.z);
    if (d < isl.r * 1.6) { const q = d / (isl.r * 0.62); h = Math.max(h, isl.h * Math.exp(-(q * q))); }
  }
  return h;
}

export function createGame(seed = 7, legIndex = 0, carryScore = 0, refitId = 'standard', contractIndex = null) {
  const contract = contractIndex === null || contractIndex === undefined ? null : generateContract(seed, contractIndex);
  const leg = contract ? contract.leg : LEGS[legIndex];
  const route = contract ? contract.route : ROUTES[legIndex];
  const rng = makeRng(seed * 1000 + (contract ? 5000 + contract.index * 131 : legIndex * 77) + 13);
  const start = RUNWAYS[route.start];
  const end = RUNWAYS[route.end];

  const objectives = [];
  route.via.forEach(([x, z, y], i) => {
    objectives.push({ type: 'ring', x, y, z, r: 34, label: `Ring ${i + 1}/${route.via.length}`, done: false });
    for (const d of route.drops) if (d.after === i) objectives.push({ type: 'drop', ...d, y: 0, r: 95, done: false });
  });
  objectives.push({ type: 'land', x: end.x, y: end.elev, z: end.z, r: 60, label: `Land at ${route.end}`, done: false });

  const storms = [];
  for (let i = 0; i < leg.stormCount; i++) {
    const p = route.via[Math.min(route.via.length - 1, 2 + i * 3)];
    storms.push({ x: p[0] + (rng() - 0.5) * 500, z: p[1] + (rng() - 0.5) * 500, r: 330 + rng() * 160, drift: rng() * Math.PI * 2 });
  }
  const birds = [];
  for (let i = 0; i < leg.birdCount; i++) {
    const p = route.via[Math.floor(rng() * route.via.length)];
    birds.push({ x: p[0] + (rng() - 0.5) * 600, y: p[2] + (rng() - 0.5) * 60, z: p[1] + (rng() - 0.5) * 600,
      heading: rng() * Math.PI * 2, speed: 13 + rng() * 8, phase: rng() * 9, hit: false });
  }

  // Ridge thermals (Legs 6/9/12 and thermal contracts): rising-air columns.
  const thermals = [];
  for (let i = 0; i < (leg.thermalCount || 0); i++) {
    const p = route.via[Math.min(route.via.length - 1, 1 + i * 3)];
    thermals.push({ x: p[0], z: p[1], r: 300, strength: 5.5 });
  }
  const refit = REFITS.find((r) => r.id === refitId) || REFITS[0];

  const back = 150;
  return {
    seed, legIndex: contract ? -1 : legIndex, contract, leg, route, objectives, storms, birds, thermals, refit, fog: leg.fog || 0,
    phase: 'takeoff',           // takeoff | flying | landed | crashed
    x: start.x - Math.sin(start.heading) * back,
    z: start.z - Math.cos(start.heading) * back,
    y: start.elev + 2,
    heading: start.heading, pitch: 0, roll: 0,
    speed: 0, throttle: 0, vspeed: 0,
    fuel: Math.min(WORLD.fuelCapacity, leg.fuel + refit.fuel), hull: WORLD.hullMax,
    cargo: route.drops.length, parcels: [],
    score: carryScore, legScore: 0, ringsHit: 0, dropsHit: 0,
    time: 0, timeOfDay: leg.timeOfDay,
    windDir: rng() * Math.PI * 2, windSpeed: leg.windBase, gust: 0,
    objectiveIndex: 0, stall: false, inStorm: false, shake: 0,
    message: `Throttle up (Shift) — take off from ${route.start}`, messageTime: 6,
    landingGrade: null, endReason: null, propAngle: 0, dropCooldown: 0, goAround: false,
    centreRings: 0, bullseyes: 0, thermalTime: 0, stormTime: 0, inThermal: false,
  };
}

export const currentObjective = (s) => s.objectives[s.objectiveIndex] || null;

function addScore(s, pts) { s.score += pts; s.legScore += pts; }

function finishLanding(s, events) {
  const sink = -s.vspeed;
  // A hard arrival bends the gear instead of ending the flight outright.
  if (sink > 5.5) s.hull = Math.max(1, s.hull - (sink - 5.5) * 6);
  const gentle = sink < 3.2 && Math.abs(s.roll) < 0.35;
  const pts = gentle ? SCORE.smoothLanding : SCORE.firmLanding;
  addScore(s, pts);
  const par = s.leg.par ?? 240;
  const timeBonus = Math.max(0, Math.round((par - s.time) * SCORE.timeBonusPerSecond));
  const hullBonus = Math.round(s.hull) * SCORE.hullPerPoint;
  const fuelBonus = Math.round(s.fuel) * SCORE.fuelPerPoint;
  addScore(s, timeBonus + hullBonus + fuelBonus);
  s.landingGrade = {
    sink: Math.round(sink * 10) / 10, gentle, landingPts: pts, timeBonus, hullBonus, fuelBonus,
    total: s.legScore, rings: s.ringsHit, drops: s.dropsHit, par, time: Math.round(s.time),
    grade: (() => { const ratio = s.legScore / (s.route.via.length * 350 + s.route.drops.length * 850 + 1600);
      return ratio >= 0.88 ? 'S' : ratio >= 0.72 ? 'A' : ratio >= 0.58 ? 'B' : ratio >= 0.42 ? 'C' : 'D'; })(),
  };
  s.phase = 'landed';
  s.message = `Delivered! Grade ${s.landingGrade.grade} — ${s.legScore} pts this leg`;
  events.push('landed');
}

/**
 * One fixed simulation step. input: {pitch:-1..1 (pull +), roll:-1..1, throttleDelta, drop:boolean}
 * Returns event names for sound/toasts. Deterministic for a given seed + inputs.
 */
export function step(s, dt, input = {}) {
  const events = [];
  if (s.phase === 'landed' || s.phase === 'crashed') return events;
  s.time += dt;
  s.timeOfDay = clamp(s.leg.timeOfDay + s.time / 2400, 0.05, 0.97);
  if (s.messageTime > 0) s.messageTime -= dt;
  s.propAngle += dt * (4 + s.throttle * 55);

  // Weather: slow veering wind + gusts; storm cells drift and churn.
  s.windDir += Math.sin(s.time * 0.05 + s.seed) * 0.02 * dt;
  s.gust = Math.max(0, Math.sin(s.time * 0.7) + Math.sin(s.time * 1.9)) * s.leg.windBase * 0.55;
  const windNow = s.windSpeed + s.gust;
  s.inStorm = s.storms.some((c) => dist2d(s.x, s.z, c.x, c.z) < c.r);
  for (const c of s.storms) { c.x += Math.sin(c.drift) * 3.2 * dt; c.z += Math.cos(c.drift) * 3.2 * dt; }

  // Controls.
  s.throttle = clamp(s.throttle + (input.throttleDelta || 0) * dt, 0, 1);
  if (s.fuel <= 0) s.throttle = Math.max(0, s.throttle - dt * 0.5);
  const rollTarget = clamp(input.roll || 0, -1, 1) * 1.05;
  s.roll += (rollTarget - s.roll) * Math.min(1, dt * 3.2);
  const pitchTarget = clamp(input.pitch || 0, -1, 1) * 0.42;
  s.pitch += (pitchTarget - s.pitch) * Math.min(1, dt * (s.phase === 'takeoff' ? 2.2 : 2.6));

  const ground = terrainHeight(s.x, s.z);

  if (s.phase === 'takeoff') {
    const accel = s.throttle * 15 - s.speed * 0.055 - (input.brake ? 14 : 0);
    s.speed = Math.max(0, s.speed + accel * dt);
    s.heading += s.roll * dt * 0.12 * clamp(s.speed / 30, 0, 1);
    s.x += Math.sin(s.heading) * s.speed * dt;
    s.z += Math.cos(s.heading) * s.speed * dt;
    s.y = ground + 2; s.vspeed = 0;
    if (s.speed > 40 && s.pitch > 0.1) {
      s.phase = 'flying'; s.vspeed = 6; s.y = ground + 5;
      s.message = `Airborne — follow the glowing rings`; s.messageTime = 5;
      events.push('takeoff');
    } else if (dist2d(s.x, s.z, RUNWAYS[s.route.start].x, RUNWAYS[s.route.start].z) > 700 && s.speed > 20) {
      s.phase = 'crashed'; s.endReason = 'Ran off the end of the strip'; events.push('crash');
    }
  } else {
    // Flight model: throttle vs drag vs climb trade, stall, coordinated turn.
    const topSpeed = WORLD.maxSpeed + s.refit.speed;
    const targetSpeed = 14 + s.throttle * (topSpeed - 14) - Math.sin(s.pitch) * 38;
    s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 0.55);
    s.stall = s.speed < WORLD.stallSpeed;
    const liftSink = s.stall ? (WORLD.stallSpeed - s.speed) * 0.55 : 0;
    s.vspeed = Math.sin(s.pitch) * s.speed * 0.82 - liftSink + (s.inStorm ? Math.sin(s.time * 7) * 4.5 : 0);
    // Thermal lift: rising air adds climb without throttle (and saves fuel).
    s.inThermal = false;
    for (const t of s.thermals) {
      const td = dist2d(s.x, s.z, t.x, t.z);
      if (td < t.r && s.y < 340) { s.vspeed += t.strength * (1 - td / t.r); s.inThermal = true; s.thermalTime += dt; }
    }
    s.heading = angleWrap(s.heading + Math.tan(s.roll) * 9.8 / Math.max(24, s.speed) * dt * 2.9);
    const windX = Math.sin(s.windDir) * windNow, windZ = Math.cos(s.windDir) * windNow;
    s.x += (Math.sin(s.heading) * s.speed + windX * 0.55) * dt;
    s.z += (Math.cos(s.heading) * s.speed + windZ * 0.55) * dt;
    s.y += s.vspeed * dt;
    if (s.y > WORLD.ceiling) { s.y = WORLD.ceiling; s.pitch = Math.min(s.pitch, 0); }
    s.fuel = Math.max(0, s.fuel - dt * (0.10 + s.throttle * 0.38) * s.refit.burn);
    if (s.inStorm) { s.stormTime += dt; s.hull = Math.max(0, s.hull - dt * 0.7 * s.refit.storm); s.shake = Math.min(1, s.shake + dt * 2); }
    else s.shake = Math.max(0, s.shake - dt * 1.5);

    // Parcel drop.
    if (s.dropCooldown > 0) s.dropCooldown -= dt;
    if (input.drop && s.cargo > 0 && s.y > ground + 25 && s.dropCooldown <= 0 && !s.parcels.some((q) => !q.done)) {
      s.cargo -= 1; s.dropCooldown = 3;
      s.parcels.push({ x: s.x, y: s.y - 3, z: s.z, vx: Math.sin(s.heading) * s.speed, vz: Math.cos(s.heading) * s.speed, vy: 0, done: false });
      events.push('drop');
      s.message = 'Parcel away!'; s.messageTime = 2.5;
    }

    // Ground contact: a landing only counts on the destination strip, slow and shallow.
    if (s.y <= ground + 2.2 && s.vspeed < 2) {
      const end = RUNWAYS[s.route.end];
      const dx = s.x - end.x, dz = s.z - end.z;
      const along = dx * Math.sin(end.heading) + dz * Math.cos(end.heading);
      const across = dx * Math.cos(end.heading) - dz * Math.sin(end.heading);
      const onStrip = Math.abs(along) < end.len / 2 && Math.abs(across) < end.wid / 2 + 16;
      const aligned = Math.abs(angleWrap(s.heading - end.heading)) < 1.0 || Math.abs(angleWrap(s.heading - end.heading - Math.PI)) < 1.0;
      const obj = currentObjective(s);
      if (onStrip && aligned && s.speed < 62 && s.vspeed > -8.5 && obj && obj.type === 'land') {
        s.y = end.elev + 2;
        finishLanding(s, events);
        return events;
      }
      if (onStrip && s.speed < 62 && s.vspeed > -8.5) {
        s.phase = 'takeoff'; s.y = ground + 2; s.pitch = 0;
        s.route = { ...s.route, start: s.route.end };
        s.message = obj && obj.type !== 'land' ? 'That strip is for later — finish the route first, then land' : 'Touchdown! Roll out and stop';
        s.messageTime = 5; events.push('touchdown');
        return events;
      }
      s.phase = 'crashed';
      s.endReason = ground < 3 ? 'Ditched in the sea' : s.vspeed <= -8.5 ? 'Came down too hard' : 'Flew into terrain';
      s.hull = 0; events.push('crash');
      return events;
    }
  }

  // Parcels fall with drag and wind drift; score against the active drop objective.
  for (const p of s.parcels) {
    if (p.done) continue;
    p.vy -= WORLD.gravity * dt * 0.72;
    p.vx *= (1 - dt * 0.7); p.vz *= (1 - dt * 0.7);
    p.x += (p.vx + Math.sin(s.windDir) * windNow * 0.4) * dt;
    p.z += (p.vz + Math.cos(s.windDir) * windNow * 0.4) * dt;
    p.y += p.vy * dt;
    if (p.y <= terrainHeight(p.x, p.z) + 1) {
      p.done = true;
      const obj = currentObjective(s);
      if (obj && obj.type === 'drop') {
        const d = dist2d(p.x, p.z, obj.x, obj.z);
        if (d < obj.r) {
          const bull = d < 32;
          addScore(s, SCORE.drop + (bull ? SCORE.dropBullseye : 0));
          s.dropsHit += 1; if (bull) s.bullseyes += 1; obj.done = true; s.objectiveIndex += 1;
          s.message = bull ? `Bullseye drop at ${obj.label}! +${SCORE.drop + SCORE.dropBullseye}` : `Delivered to ${obj.label} +${SCORE.drop}`;
          s.messageTime = 4; events.push('dropHit');
        } else {
          s.message = `Parcel missed ${obj.label} by ${Math.round(d)} m — circle back${s.cargo ? '' : ' (no parcels left: land to finish)'}`;
          s.messageTime = 4; events.push('dropMiss');
          if (s.cargo === 0) { obj.done = true; s.objectiveIndex += 1; }
        }
      }
    }
  }

  // Birds: gentle circuits; a strike costs hull and a fright.
  for (const b of s.birds) {
    b.heading += Math.sin(s.time * 0.4 + b.phase) * dt * 0.5;
    b.x += Math.sin(b.heading) * b.speed * dt;
    b.z += Math.cos(b.heading) * b.speed * dt;
    b.y += Math.sin(s.time * 1.3 + b.phase) * dt * 3;
    if (!b.hit && s.phase === 'flying' && Math.hypot(s.x - b.x, s.y - b.y, s.z - b.z) < 13) {
      b.hit = true; s.hull = Math.max(0, s.hull - 14 * s.refit.storm); s.shake = 1;
      s.message = 'Bird strike! Hull damaged'; s.messageTime = 3.5; events.push('birdHit');
    }
  }
  if (s.hull <= 0 && s.phase === 'flying') {
    s.phase = 'crashed'; s.endReason = 'Hull gave out'; events.push('crash');
  }

  // Ring objective: pass through the hoop volume.
  const obj = currentObjective(s);
  if (obj && obj.type === 'ring' && s.phase === 'flying') {
    const d = Math.hypot(s.x - obj.x, s.y - obj.y, s.z - obj.z);
    if (d < obj.r) {
      const centre = d < 15;
      addScore(s, SCORE.ring + (centre ? SCORE.ringCentre : 0));
      s.ringsHit += 1; if (centre) s.centreRings += 1; obj.done = true; s.objectiveIndex += 1;
      const next = currentObjective(s);
      s.message = centre ? `Dead centre! +${SCORE.ring + SCORE.ringCentre}` : `Ring threaded +${SCORE.ring}`;
      if (next && next.type === 'drop') s.message += ` — next: drop at ${next.label} (Space)`;
      if (next && next.type === 'land') s.message += ` — final: ${next.label}`;
      s.messageTime = 4; events.push('ring');
    }
  }
  return events;
}

/**
 * Landing guidance for the destination strip: position in runway coordinates,
 * glide-path deviation and alignment. Shared by the HUD approach indicator and
 * the autopilot, so the cues a human flies by are the ones the tests exercise.
 * along < 0 on approach, across = metres right of centreline, glideErr > 0 high.
 */
export function landingGuidance(s) {
  const end = RUNWAYS[s.route.end];
  const dx = s.x - end.x, dz = s.z - end.z;
  const along = dx * Math.sin(end.heading) + dz * Math.cos(end.heading);
  const across = dx * Math.cos(end.heading) - dz * Math.sin(end.heading);
  const glideAlt = end.elev + 3 + Math.max(0, -along) * 0.16;
  return {
    along, across, glideAlt, glideErr: s.y - glideAlt,
    headingErr: angleWrap(s.heading - end.heading),
    dist: Math.hypot(dx, dz),
    onCentreline: Math.abs(across) < 34,
    onGlide: Math.abs(s.y - glideAlt) < 18,
    aligned: Math.abs(angleWrap(s.heading - end.heading)) < 0.35,
  };
}

/** A competent autopilot used by tests and the title-screen attract flight. */
export function autopilotInput(s) {
  const obj = currentObjective(s);
  if (!obj) return {};
  if (s.phase === 'takeoff') {
    return { throttleDelta: 1, pitch: s.speed > 42 ? 0.75 : 0, roll: 0 };
  }
  let tx = obj.x, tz = obj.z, ty = obj.type === 'ring' ? obj.y : obj.type === 'drop' ? terrainHeight(obj.x, obj.z) + 95 : obj.y + 55;
  let wantThrottle = obj.type === 'drop' && dist2d(s.x, s.z, obj.x, obj.z) < 500 ? 0.5 : 0.78;
  if (obj.type === 'land') {
    const end = RUNWAYS[s.route.end];
    const g = landingGuidance(s);
    // Go around rather than force a bad approach: overshot, or low and well
    // off the centreline / badly misaligned. Rejoin via the approach fix.
    if (!s.goAround && ((g.along > 110 && s.y > 28) ||
        (g.along > -260 && s.y < g.glideAlt + 26 && (Math.abs(g.across) > 52 || Math.abs(g.headingErr) > 0.62)))) {
      s.goAround = true;
    }
    if (s.goAround && g.along < -560 && Math.abs(g.across) < 170) s.goAround = false;
    if (s.goAround) {
      tx = end.x - Math.sin(end.heading) * 860; tz = end.z - Math.cos(end.heading) * 860; ty = 118;
      wantThrottle = 0.72;
    } else {
      // Short-lookahead pursuit of the extended centreline: strong cross-track
      // correction while there is still altitude to use it.
      const aim = Math.min(150, Math.max(-860, g.along + 360));
      tx = end.x + Math.sin(end.heading) * aim; tz = end.z + Math.cos(end.heading) * aim;
      ty = Math.min(126, g.glideAlt);
      wantThrottle = g.dist < 1800 ? 0.19 : 0.62;
    }
  }
  // Crab into the wind: aim the nose upwind so the ground track, not just the
  // heading, points at the target (the sim drifts the aircraft at 0.55 x wind).
  let desired = Math.atan2(tx - s.x, tz - s.z);
  const windNow = (s.windSpeed + s.gust) * 0.55;
  const rightWind = Math.sin(s.windDir) * windNow * Math.cos(desired)
    - Math.cos(s.windDir) * windNow * Math.sin(desired);
  desired -= Math.asin(clamp(rightWind / Math.max(26, s.speed), -0.45, 0.45));
  const err = angleWrap(desired - s.heading);
  const roll = clamp(err * 1.8, -1, 1);
  const altErr = ty - s.y;
  let pitch = clamp(altErr / 90, -0.5, 0.85);
  if (obj.type === 'land' && !s.goAround) {
    // Fly a sink rate, not just an attitude: glide-slope feedforward plus
    // altitude-error correction, flaring to a gentle sink near the ground.
    const maxSink = s.y < 30 ? 3.4 : s.y < 54 ? 5.6 : 8.6;
    const wantVspeed = clamp(altErr * 0.18 - s.speed * 0.16, -maxSink, 5);
    pitch = clamp(Math.asin(clamp(wantVspeed / Math.max(24, s.speed * 0.82), -0.4, 0.4)) / 0.42, -0.85, 0.9);
  }
  const aheadGround = terrainHeight(s.x + Math.sin(s.heading) * 260, s.z + Math.cos(s.heading) * 260);
  if (obj.type !== 'land' && aheadGround > s.y - 42) pitch = Math.max(pitch, 0.55);
  if (obj.type === 'land' && s.goAround) pitch = Math.max(pitch, 0.3);
  if (s.speed < 40) pitch = Math.min(pitch, obj.type === 'land' ? 0.05 : -0.15);
  const dist = dist2d(s.x, s.z, obj.x, obj.z);
  const drop = obj.type === 'drop' && dist < 135 && Math.abs(err) < 0.5 && s.cargo > 0;
  return { roll, pitch, throttleDelta: clamp((wantThrottle - s.throttle) * 3, -1, 1), drop };
}
