// Kestrel Courier — Archipelago Air Post: shared tuning constants.
export const WORLD = {
  seaLevel: 0,
  ceiling: 420,          // metres; soft ceiling pushes the nose down gently
  stallSpeed: 26,        // m/s indicated below which lift fades
  maxSpeed: 92,          // m/s at full throttle, level flight
  cruiseThrottle: 0.62,
  fuelCapacity: 100,
  hullMax: 100,
  gravity: 9.8,
};

export const LEGS = [
  {
    id: 1, name: 'Leg 1 · Dawn Post', route: 'Ternfield → Gullspire → Port Saffron',
    timeOfDay: 0.22, windBase: 2.5, stormCount: 0, birdCount: 3, fuel: 100, par: 150,
    blurb: 'First light over the lagoon. 6 rings, 1 drop at Gullspire, land at Port Saffron.',
  },
  {
    id: 2, name: 'Leg 2 · Squall Line', route: 'Port Saffron → Brine Cay → Lantern Rock',
    timeOfDay: 0.52, windBase: 6, stormCount: 2, birdCount: 5, fuel: 92, par: 210,
    blurb: 'Squall line crossing the channel. 8 rings, 2 drops, gusting crosswind.',
  },
  {
    id: 3, name: 'Leg 3 · Dusk Express', route: 'Lantern Rock → Ember Isle → Ternfield',
    timeOfDay: 0.86, windBase: 8, stormCount: 3, birdCount: 7, fuel: 86, par: 270,
    blurb: 'Last light, long route home. 10 rings, 2 drops, 3 storm cells.',
  },
  {
    id: 4, name: 'Leg 4 · Night Lantern Run', route: 'Ternfield → Moth Island → Lantern Rock',
    timeOfDay: 0.96, windBase: 5, stormCount: 1, birdCount: 2, fuel: 90, par: 230, night: true,
    blurb: 'Full dark. 8 rings by moonlight, 2 lantern-lit drops, 1 storm cell.',
  },
  {
    id: 5, name: 'Leg 5 · Fogbound Rescue', route: 'Lantern Rock → Brine Cay → Port Saffron',
    timeOfDay: 0.4, windBase: 3, stormCount: 0, birdCount: 4, fuel: 88, par: 220, fog: 0.85,
    blurb: 'Sea fog swallows the channel. 8 rings, 2 drops. Fly compass + chart.',
  },
  {
    id: 6, name: 'Leg 6 · Thermal Ridge Circuit', route: 'Port Saffron → Widow Peak → Ternfield',
    timeOfDay: 0.45, windBase: 7, stormCount: 2, birdCount: 6, fuel: 84, par: 300, thermalCount: 3,
    blurb: 'Grand circuit: 10 rings over Widow Peak, 2 drops, 3 ridge thermals.',
  },
  {
    id: 7, name: 'Leg 7 · Kelp Shallows Run', route: 'Ternfield → Kelp Shallows → Port Saffron',
    timeOfDay: 0.34, windBase: 4, stormCount: 0, birdCount: 6, fuel: 94, par: 185,
    blurb: 'East-coast run over the shallows. 10 rings, 2 drops, seabird traffic.',
  },
  {
    id: 8, name: 'Leg 8 · Anvil Gale', route: 'Ternfield → Little Anvil → Lantern Rock',
    timeOfDay: 0.58, windBase: 9, stormCount: 3, birdCount: 5, fuel: 96, par: 225,
    blurb: 'Gale off the Anvil. 11 rings, 3 drops, 3 storm cells, hard crosswind.',
  },
  {
    id: 9, name: 'Leg 9 · Volcano Ash Circuit', route: 'Lantern Rock → Ember Isle → Ternfield',
    timeOfDay: 0.8, windBase: 6, stormCount: 2, birdCount: 7, fuel: 94, par: 205, thermalCount: 2,
    blurb: 'Ash and thermals over Ember Isle. 10 rings, 3 drops at dusk.',
  },
  {
    id: 10, name: 'Leg 10 · Midnight Widow', route: 'Port Saffron → Widow Peak → Lantern Rock',
    timeOfDay: 0.97, windBase: 5, stormCount: 1, birdCount: 2, fuel: 96, par: 210, night: true,
    blurb: 'Midnight over Widow Peak. 11 rings, 3 drops, stars and edge lights.',
  },
  {
    id: 11, name: 'Leg 11 · Foghorn Return', route: 'Ternfield → Brine Cay → Port Saffron',
    timeOfDay: 0.46, windBase: 4, stormCount: 1, birdCount: 4, fuel: 94, par: 265, fog: 0.75,
    blurb: 'Fog plus a storm cell. 10 rings, 3 drops, fly the chart home.',
  },
  {
    id: 12, name: 'Leg 12 · Archipelago Finale', route: 'Lantern Rock → Widow Peak → Ternfield',
    timeOfDay: 0.88, windBase: 8, stormCount: 3, birdCount: 6, fuel: 100, par: 270, thermalCount: 3,
    blurb: 'The finale: 12 rings, 2 drops, 3 storms and 3 thermals at last light.',
  },
];

// Airframe refits, picked on the title screen with Q. Real trade-offs in the sim:
// speed = top-speed delta, fuel = extra starting fuel, burn = fuel-burn multiplier,
// storm = storm/bird hull-damage multiplier.
export const REFITS = [
  { id: 'standard', name: 'Standard Kestrel', desc: 'as she left the factory', speed: 0, fuel: 0, burn: 1, storm: 1 },
  { id: 'tanks', name: 'Long-Range Tanks', desc: '+14 fuel, −4 top speed', speed: -4, fuel: 14, burn: 1, storm: 1 },
  { id: 'plating', name: 'Storm Plating', desc: 'half storm/bird damage, −3 top speed', speed: -3, fuel: 0, burn: 1, storm: 0.5 },
  { id: 'swift', name: 'Swift Prop', desc: '+8 top speed, +25% fuel burn', speed: 8, fuel: 0, burn: 1.25, storm: 1 },
  { id: 'bush', name: 'Bush Kit', desc: '−6 speed, +6 fuel, −10% burn, tougher', speed: -6, fuel: 6, burn: 0.9, storm: 0.8 },
  { id: 'racer', name: 'Racing Prop', desc: '+10 top speed, +20% burn, fragile', speed: 10, fuel: 0, burn: 1.2, storm: 1.1 },
];

export const SCORE = {
  ring: 250, ringCentre: 150, drop: 600, dropBullseye: 400,
  smoothLanding: 800, firmLanding: 350, timeBonusPerSecond: 4,
  hullPerPoint: 6, fuelPerPoint: 3,
};

export const KEYS_HELP = [
  ['↑ / W', 'nose down (push)'], ['↓ / S', 'nose up (pull) — flight-stick style'],
  ['← → / A D', 'bank left / right'], ['Shift / Ctrl', 'throttle up / down'],
  ['Space', 'drop parcel (or brake on the runway)'], ['Mouse', 'hold & steer toward pointer'],
  ['1–9 0 − =', 'pick leg 1–12 (title)'], ['← →', 'cycle leg (title)'],
  ['G / L', 'seeded contracts / campaign legs (title)'], ['Q', 'cycle airframe refit (title)'],
  ['C', 'cockpit / chase camera'], ['P / Esc', 'pause'], ['H', 'help'], ['M', 'mute'], ['R', 'restart leg'], ['Enter', 'start / confirm'],
];
