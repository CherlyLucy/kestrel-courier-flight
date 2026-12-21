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
    timeOfDay: 0.22, windBase: 2.5, stormCount: 0, birdCount: 3, fuel: 100,
    blurb: 'First light over the lagoon. Thread 6 sky-rings, drop one parcel on the Gullspire beacon, then put her down at Port Saffron.',
  },
  {
    id: 2, name: 'Leg 2 · Squall Line', route: 'Port Saffron → Brine Cay → Lantern Rock',
    timeOfDay: 0.52, windBase: 6, stormCount: 2, birdCount: 5, fuel: 92,
    blurb: 'A squall line is crossing the channel. 8 rings, two parcel drops, gusting crosswind — keep the hull whole.',
  },
  {
    id: 3, name: 'Leg 3 · Dusk Express', route: 'Lantern Rock → Ember Isle → Ternfield',
    timeOfDay: 0.86, windBase: 8, stormCount: 3, birdCount: 7, fuel: 86,
    blurb: 'Last light, longest route home. 10 rings, two drops, storm cells on the ridge. Land before dark for the express bonus.',
  },
  {
    id: 4, name: 'Leg 4 · Night Lantern Run', route: 'Ternfield → Moth Island → Lantern Rock',
    timeOfDay: 0.96, windBase: 5, stormCount: 1, birdCount: 2, fuel: 90, night: true,
    blurb: 'Full dark. 8 rings by moonlight, lantern-lit drops at Moth Island and the light, one storm cell offshore. Trust the instruments.',
  },
  {
    id: 5, name: 'Leg 5 · Fogbound Rescue', route: 'Lantern Rock → Brine Cay → Port Saffron',
    timeOfDay: 0.4, windBase: 3, stormCount: 0, birdCount: 4, fuel: 88, fog: 0.85,
    blurb: 'Sea fog swallows the channel. 8 rings, rescue supplies for Brine Cay, harbour mail for Port Saffron. Fly the compass and chart.',
  },
  {
    id: 6, name: 'Leg 6 · Thermal Ridge Circuit', route: 'Port Saffron → Widow Peak → Ternfield',
    timeOfDay: 0.45, windBase: 7, stormCount: 2, birdCount: 6, fuel: 84, thermalCount: 3,
    blurb: 'The grand circuit: 10 rings over Widow Peak, drops at the lookout and Gullspire, rising thermals on the ridge. Ride the lift, save fuel.',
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
  ['1–6', 'pick a leg (title)'], ['Q', 'cycle airframe refit (title)'],
  ['C', 'cockpit / chase camera'], ['P / Esc', 'pause'], ['H', 'help'], ['M', 'mute'], ['R', 'restart leg'], ['Enter', 'start / confirm'],
];
