// Eighteen mail-run badges. Pure and DOM-free: evaluateBadges reads a finished
// leg's state, records.js persists the earned set. Every badge is earnable in
// normal play and checked by the headless tests against real autopilot legs.
export const BADGES = [
  { id: 'first-post', name: 'First Post', how: 'Land any leg' },
  { id: 'ring-master', name: 'Ring Master', how: 'Thread every ring in a leg' },
  { id: 'dead-centre', name: 'Dead Centre ×3', how: 'Three centre hits in one leg' },
  { id: 'bullseye', name: 'Bullseye', how: 'Drop a parcel within 32 m' },
  { id: 'smooth', name: 'Smooth Operator', how: 'Land with sink under 2 m/s' },
  { id: 'untouched', name: 'Untouched', how: 'Land with 95%+ hull' },
  { id: 'fuel-sipper', name: 'Fuel Sipper', how: 'Land with 40+ fuel left' },
  { id: 'storm-rider', name: 'Storm Rider', how: 'Finish a 2+ storm leg, hull 50%+' },
  { id: 'night-owl', name: 'Night Owl', how: 'Finish the Night Lantern Run' },
  { id: 'fog-runner', name: 'Fog Runner', how: 'Finish the Fogbound Rescue' },
  { id: 'thermal', name: 'Thermal Surfer', how: 'Ride thermals 3 s+ in a leg' },
  { id: 'grand-circuit', name: 'Grand Circuit', how: 'Finish Leg 6, the Thermal Ridge' },
  { id: 'triple-drop', name: 'Triple Drop', how: 'Deliver 3 parcels in one flight' },
  { id: 'gale-rider', name: 'Gale Rider', how: 'Finish a gale leg (wind 8+), hull 50%+' },
  { id: 'all-weather', name: 'All-Weather Post', how: 'Finish a fog + storm flight' },
  { id: 'express', name: 'Express Post', how: 'Earn a 400+ time bonus' },
  { id: 'contract-pilot', name: 'Contract Pilot', how: 'Finish any seeded contract' },
  { id: 'archipelago-ace', name: 'Archipelago Ace', how: 'Finish Leg 12, the Finale' },
];

/** Badge ids earned by a landed leg state (empty unless phase is 'landed'). */
export function evaluateBadges(s) {
  if (!s || s.phase !== 'landed' || !s.landingGrade) return [];
  const g = s.landingGrade;
  const earned = ['first-post'];
  if (s.ringsHit >= s.route.via.length) earned.push('ring-master');
  if ((s.centreRings || 0) >= 3) earned.push('dead-centre');
  if ((s.bullseyes || 0) >= 1) earned.push('bullseye');
  if (g.sink < 2) earned.push('smooth');
  if (s.hull >= 95) earned.push('untouched');
  if (s.fuel >= 40) earned.push('fuel-sipper');
  if (s.leg.stormCount >= 2 && s.hull >= 50) earned.push('storm-rider');
  if (s.leg.night) earned.push('night-owl');
  if (s.leg.fog) earned.push('fog-runner');
  if ((s.thermalTime || 0) >= 3) earned.push('thermal');
  if (s.legIndex === 5) earned.push('grand-circuit');
  if (s.dropsHit >= 3) earned.push('triple-drop');
  if ((s.leg.windBase || 0) >= 8 && s.hull >= 50) earned.push('gale-rider');
  if (s.leg.fog && s.leg.stormCount >= 1) earned.push('all-weather');
  if ((g.timeBonus || 0) >= 400) earned.push('express');
  if (s.contract) earned.push('contract-pilot');
  if (s.legIndex === 11) earned.push('archipelago-ace');
  return earned;
}

export const badgeName = (id) => (BADGES.find((b) => b.id === id) || {}).name || id;
