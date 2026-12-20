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
  ['P / Esc', 'pause'], ['H', 'help'], ['M', 'mute'], ['R', 'restart leg'], ['Enter', 'start / confirm'],
];
