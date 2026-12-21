// Kestrel Courier renderer: chase + cockpit pseudo-3D canvas (C toggles camera). World points are projected
// through a pinhole camera aligned with the aircraft heading; scenery is layered
// far-to-near (sky, sea, islands, rings, aircraft) with a lit instrument HUD on top.
import { ISLANDS, RUNWAYS, terrainHeight, currentObjective, landingGuidance } from './world.js';
import { LEGS, KEYS_HELP, REFITS } from './config.js';
import { BADGES, badgeName } from './badges.js';
import { makeRng, clamp, lerp, angleWrap } from './random.js';

// ---- deterministic decoration -------------------------------------------------
const DECOR = ISLANDS.map((isl, idx) => {
  const rng = makeRng(9000 + idx * 131);
  const trees = [], houses = [];
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * isl.r * 0.78;
    const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
    const y = terrainHeight(x, z);
    if (y > 7) trees.push({ x, y, z, s: 7 + rng() * 9, tone: rng() });
  }
  if (isl.kind === 'harbour' || isl.kind === 'airfield') {
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2, d = isl.r * (0.3 + rng() * 0.45);
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      if (y > 5 && y < 40) houses.push({ x, y, z, w: 14 + rng() * 16, h: 9 + rng() * 12, hue: rng() });
    }
  }
  return { trees, houses };
});
const CLOUDS = (() => {
  const rng = makeRng(4242); const out = [];
  for (let i = 0; i < 64; i++) out.push({ x: (rng() - 0.5) * 9000, z: (rng() - 0.5) * 9000, y: 300 + rng() * 170, s: 130 + rng() * 240, tone: rng() });
  return out;
})();

// ---- palette by time of day ---------------------------------------------------
const STOPS = [
  { t: 0.0, skyTop: '#1c2a52', skyMid: '#7a5a8c', skyLow: '#f2a56b', sea: '#274b6d', seaHi: '#e8956d', sun: '#ffd9a0', land: '#3d6b4f', landDark: '#2a4d38', sand: '#e8cf9e', fog: 'rgba(242,165,107,' },
  { t: 0.3, skyTop: '#2e6fb7', skyMid: '#7db8dd', skyLow: '#dff0f2', sea: '#1f6f8b', seaHi: '#bfe8ef', sun: '#fff3c4', land: '#4c8a58', landDark: '#33603e', sand: '#f0dcab', fog: 'rgba(210,235,240,' },
  { t: 0.62, skyTop: '#2b7ac2', skyMid: '#8ec9e8', skyLow: '#eaf6f4', sea: '#207a96', seaHi: '#d2f2f2', sun: '#fff8d8', land: '#52945e', landDark: '#386845', sand: '#f2e0ae', fog: 'rgba(220,240,244,' },
  { t: 0.88, skyTop: '#2a2f63', skyMid: '#9c5a7d', skyLow: '#ff9e5e', sea: '#2c4a73', seaHi: '#ffb37a', sun: '#ffbe78', land: '#3a6248', landDark: '#274434', sand: '#e6c491', fog: 'rgba(255,158,94,' },
  { t: 1.0, skyTop: '#060b24', skyMid: '#16224a', skyLow: '#2c3a63', sea: '#10233f', seaHi: '#33507a', sun: '#e8efff', land: '#1d3529', landDark: '#12241b', sand: '#8a7a5c', fog: 'rgba(44,58,99,' },
];
function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
function palette(tod) {
  let i = 0;
  while (i < STOPS.length - 2 && tod > STOPS[i + 1].t) i++;
  const a = STOPS[i], b = STOPS[i + 1], t = clamp((tod - a.t) / (b.t - a.t), 0, 1);
  const out = { fog: a.fog };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'sea', 'seaHi', 'sun', 'land', 'landDark', 'sand']) out[k] = mix(a[k], b[k], t);
  return out;
}

// ---- projection ----------------------------------------------------------------
function makeCamera(s, w, h) {
  const focal = h * 0.92;
  const horizon = h * 0.52 + s.pitch * h * 0.55;
  const sinH = Math.sin(s.heading), cosH = Math.cos(s.heading);
  return {
    horizon, focal,
    project(x, y, z) {
      const dx = x - s.x, dz = z - s.z;
      const fwd = dx * sinH + dz * cosH;
      if (fwd < 6) return null;
      const right = dx * cosH - dz * sinH;
      const scale = focal / fwd;
      return { x: w / 2 + right * scale, y: horizon - (y - s.y) * scale, scale, dist: fwd };
    },
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.62) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = `rgba(10,22,38,${alpha})`; ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#eaf6ff', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

// ---- scenery -------------------------------------------------------------------
function drawSky(ctx, w, h, s, pal, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, cam.horizon + h * 0.1);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.55, pal.skyMid); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Night: deterministic stars (parallax by heading) and a pale moon.
  if (s.timeOfDay > 0.9) {
    const night = clamp((s.timeOfDay - 0.9) / 0.07, 0, 1);
    const rng = makeRng(31337);
    for (let i = 0; i < 170; i++) {
      const a = rng() * Math.PI * 2, el = 0.06 + rng() * 0.85, tw = 0.35 + rng() * 0.65;
      const rel = angleWrap(a - s.heading);
      if (Math.abs(rel) > 1.35) continue;
      const x = w / 2 + Math.tan(rel) * cam.focal, y = cam.horizon - Math.tan(el) * cam.focal * 0.8;
      if (y < 4) continue;
      ctx.globalAlpha = night * tw; ctx.fillStyle = '#eaf2ff';
      ctx.fillRect(x, y, tw > 0.85 ? 2.4 : 1.4, tw > 0.85 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
    const mrel = angleWrap(0.7 - s.heading);
    if (Math.abs(mrel) < 1.3) {
      const mx = w / 2 + Math.tan(mrel) * cam.focal, my = cam.horizon - h * 0.34;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, h * 0.2);
      mg.addColorStop(0, 'rgba(232,239,255,0.85)'); mg.addColorStop(0.18, 'rgba(180,200,255,0.28)'); mg.addColorStop(1, 'rgba(180,200,255,0)');
      ctx.fillStyle = mg; ctx.fillRect(mx - h * 0.2, my - h * 0.2, h * 0.4, h * 0.4);
      ctx.beginPath(); ctx.arc(mx, my, h * 0.032, 0, 7); ctx.fillStyle = '#eef3ff'; ctx.fill();
      ctx.beginPath(); ctx.arc(mx + h * 0.014, my - h * 0.008, h * 0.027, 0, 7); ctx.fillStyle = pal.skyTop; ctx.fill();
    }
  }
  // Sun: azimuth fixed in the west, height follows time of day.
  const sunAz = -1.9, sunEl = Math.sin(clamp(s.timeOfDay, 0.02, 0.98) * Math.PI) * 0.62 + 0.04;
  const rel = angleWrap(sunAz - s.heading);
  if (Math.abs(rel) < 1.5 && s.timeOfDay < 0.93) {
    const sx = w / 2 + Math.tan(rel) * cam.focal, sy = cam.horizon - Math.tan(sunEl) * cam.focal * 0.72;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, h * 0.42);
    glow.addColorStop(0, pal.sun); glow.addColorStop(0.12, pal.fog + '0.55)'); glow.addColorStop(1, pal.fog + '0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - h * 0.42, sy - h * 0.42, h * 0.84, h * 0.84);
    ctx.beginPath(); ctx.arc(sx, sy, h * 0.035, 0, 7); ctx.fillStyle = pal.sun; ctx.fill();
  }
  // Distant ridge silhouettes (parallax by heading).
  for (const [par, alpha, amp] of [[0.35, 0.28, 0.05], [0.6, 0.42, 0.085]]) {
    ctx.beginPath(); ctx.moveTo(0, cam.horizon);
    for (let x = 0; x <= w; x += 24) {
      const a = s.heading * par + x / w * 2.4;
      const y = cam.horizon - (Math.abs(Math.sin(a * 3.1)) * 0.7 + Math.abs(Math.sin(a * 7.3)) * 0.3) * h * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, cam.horizon); ctx.closePath();
    ctx.fillStyle = pal.landDark; ctx.globalAlpha = alpha; ctx.fill(); ctx.globalAlpha = 1;
  }
}

function drawSea(ctx, w, h, s, pal, cam, time) {
  const g = ctx.createLinearGradient(0, cam.horizon, 0, h);
  g.addColorStop(0, pal.seaHi); g.addColorStop(0.14, pal.sea); g.addColorStop(1, pal.skyTop);
  ctx.fillStyle = g; ctx.fillRect(0, cam.horizon, w, h - cam.horizon);
  // Sparkle: world-anchored glints on a jittered grid around the aircraft.
  const cell = 90, rng = makeRng(777);
  const ox = Math.round(s.x / cell) * cell, oz = Math.round(s.z / cell) * cell;
  ctx.lineWidth = 1.4;
  for (let i = -14; i <= 14; i++) for (let j = -2; j <= 16; j++) {
    const jx = (rng() - 0.5) * cell, jz = (rng() - 0.5) * cell, tw = rng();
    const x = ox + i * cell + jx, z = oz + j * cell + jz;
    if (terrainHeight(x, z) > 3) continue;
    const p = cam.project(x, 0, z);
    if (!p || p.x < -30 || p.x > w + 30 || p.y > h + 10) continue;
    const a = 0.1 + 0.5 * Math.abs(Math.sin(time * 1.7 + tw * 20));
    ctx.strokeStyle = `rgba(255,255,255,${a * clamp(p.scale * 2.2, 0, 1)})`;
    const len = clamp(16 * p.scale, 2, 26);
    ctx.beginPath(); ctx.moveTo(p.x - len / 2, p.y); ctx.lineTo(p.x + len / 2, p.y); ctx.stroke();
  }
}

function islandPolygon(ctx, cam, isl, radiusScale, yBase) {
  let started = false;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const x = isl.x + Math.cos(a) * isl.r * radiusScale, z = isl.z + Math.sin(a) * isl.r * radiusScale;
    const p = cam.project(x, yBase, z);
    if (!p) { started = false; continue; }
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  return started;
}

function drawIsland(ctx, w, h, s, pal, cam, isl, idx, time) {
  const centre = cam.project(isl.x, 0, isl.z);
  const dist = Math.hypot(isl.x - s.x, isl.z - s.z);
  if (dist > 5200) return;
  const fogA = clamp((dist - 1800) / 3400, 0, 0.72);
  // Sand rim then green body.
  if (islandPolygon(ctx, cam, isl, 1.02, 1.5)) { ctx.fillStyle = pal.sand; ctx.fill(); }
  if (islandPolygon(ctx, cam, isl, 0.88, 4)) { ctx.fillStyle = pal.land; ctx.fill(); }
  // Peak cone with alternating lit/shaded facets.
  if (isl.h > 55 && centre) {
    const apex = cam.project(isl.x, isl.h, isl.z);
    if (apex) {
      for (let i = 0; i < 14; i++) {
        const a1 = (i / 14) * Math.PI * 2, a2 = ((i + 1) / 14) * Math.PI * 2;
        const p1 = cam.project(isl.x + Math.cos(a1) * isl.r * 0.72, 3, isl.z + Math.sin(a1) * isl.r * 0.72);
        const p2 = cam.project(isl.x + Math.cos(a2) * isl.r * 0.72, 3, isl.z + Math.sin(a2) * isl.r * 0.72);
        if (!p1 || !p2) continue;
        ctx.beginPath(); ctx.moveTo(apex.x, apex.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.closePath();
        ctx.fillStyle = i % 2 ? pal.landDark : pal.land; ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
      }
      if (isl.kind === 'volcano') { // ember crater + drifting smoke
        ctx.beginPath(); ctx.ellipse(apex.x, apex.y, Math.max(3, 26 * apex.scale), Math.max(1.5, 8 * apex.scale), 0, 0, 7);
        ctx.fillStyle = '#ff7a3c'; ctx.fill();
        for (let i = 0; i < 5; i++) {
          const t = (time * 0.08 + i / 5) % 1;
          ctx.beginPath();
          ctx.arc(apex.x + t * 90 * apex.scale * 3, apex.y - t * 120 * apex.scale * 3, (8 + t * 34) * apex.scale * 2.2, 0, 7);
          ctx.fillStyle = `rgba(230,230,235,${0.34 * (1 - t)})`; ctx.fill();
        }
      }
    }
  }
  const decor = DECOR[idx];
  if (dist < 3000) {
    for (const tr of decor.trees) {
      const p = cam.project(tr.x, tr.y, tr.z);
      if (!p || p.x < -20 || p.x > w + 20) continue;
      const th = clamp(tr.s * p.scale * 2.4, 1.5, 46);
      ctx.fillStyle = tr.tone > 0.5 ? pal.landDark : '#2f6b3e';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - th); ctx.lineTo(p.x - th * 0.32, p.y); ctx.lineTo(p.x + th * 0.32, p.y); ctx.closePath(); ctx.fill();
    }
    for (const hs of decor.houses) {
      const p = cam.project(hs.x, hs.y, hs.z);
      if (!p || p.x < -30 || p.x > w + 30) continue;
      const hw = clamp(hs.w * p.scale * 2.2, 2, 60), hh = clamp(hs.h * p.scale * 2.2, 2, 44);
      ctx.fillStyle = ['#f3e3c2', '#e8b4a0', '#cfe0ea', '#f6d8a8'][Math.floor(hs.hue * 4)];
      ctx.fillRect(p.x - hw / 2, p.y - hh, hw, hh);
      ctx.fillStyle = '#a34a3a';
      ctx.beginPath(); ctx.moveTo(p.x - hw * 0.62, p.y - hh); ctx.lineTo(p.x, p.y - hh * 1.45); ctx.lineTo(p.x + hw * 0.62, p.y - hh); ctx.closePath(); ctx.fill();
      if (s.timeOfDay > 0.72 || s.timeOfDay < 0.28) { ctx.fillStyle = 'rgba(255,210,110,0.95)'; ctx.fillRect(p.x - hw * 0.18, p.y - hh * 0.62, hw * 0.16, hh * 0.22); }
    }
  }
  if (isl.kind === 'lighthouse') {
    const base = cam.project(isl.x + 130, terrainHeight(isl.x + 130, isl.z + 60), isl.z + 60);
    if (base) {
      const th = clamp(64 * base.scale * 2.2, 6, 190), tw = th * 0.2;
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#e8e4da' : '#c8402f';
        ctx.fillRect(base.x - tw / 2 + i * tw * 0.03, base.y - th * (i + 1) / 5, tw - i * tw * 0.06, th / 5);
      }
      ctx.fillStyle = '#22303f'; ctx.fillRect(base.x - tw * 0.42, base.y - th - th * 0.1, tw * 0.84, th * 0.1);
      const beamA = time * 0.7;
      const grad = ctx.createLinearGradient(base.x, base.y - th, base.x + Math.cos(beamA) * th * 4, base.y - th + Math.sin(beamA) * th * 0.7);
      grad.addColorStop(0, 'rgba(255,240,170,0.5)'); grad.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(base.x, base.y - th);
      ctx.lineTo(base.x + Math.cos(beamA) * th * 4, base.y - th + Math.sin(beamA) * th * 0.7 - th * 0.16);
      ctx.lineTo(base.x + Math.cos(beamA) * th * 4, base.y - th + Math.sin(beamA) * th * 0.7 + th * 0.16);
      ctx.closePath(); ctx.fill();
    }
  }
  if (isl.kind === 'harbour' && centre && dist < 3200) { // moored boats + crane silhouettes
    const rng = makeRng(55);
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2, d = isl.r * (1.04 + rng() * 0.22);
      const p = cam.project(isl.x + Math.cos(a) * d, 1, isl.z + Math.sin(a) * d);
      if (!p) continue;
      const bw = clamp(30 * p.scale * 2.2, 3, 70);
      ctx.fillStyle = ['#b84a38', '#38618c', '#e3dcc8'][i % 3];
      ctx.beginPath(); ctx.moveTo(p.x - bw / 2, p.y); ctx.lineTo(p.x + bw / 2, p.y); ctx.lineTo(p.x + bw * 0.32, p.y + bw * 0.16); ctx.lineTo(p.x - bw * 0.32, p.y + bw * 0.16); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,55,0.8)'; ctx.lineWidth = Math.max(1, bw * 0.03);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - bw * 0.55); ctx.stroke();
      ctx.fillStyle = 'rgba(250,248,240,0.92)';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - bw * 0.55); ctx.lineTo(p.x, p.y - bw * 0.05); ctx.lineTo(p.x + bw * 0.3, p.y - bw * 0.05); ctx.closePath(); ctx.fill();
    }
  }
  if (fogA > 0.02 && centre) {
    // Soft-edged haze: a radial gradient squashed to the island's silhouette,
    // so distant islands fade instead of showing a translucent rectangle.
    const fw = isl.r * 1.25 * centre.scale, fh = Math.max(14, (isl.h + 70) * centre.scale);
    ctx.save();
    ctx.translate(centre.x, centre.y - fh * 0.45); ctx.scale(1, fh / Math.max(1, fw));
    const fg = ctx.createRadialGradient(0, 0, fw * 0.15, 0, 0, fw);
    fg.addColorStop(0, pal.fog + (fogA * 0.5) + ')');
    fg.addColorStop(1, pal.fog + '0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(0, 0, fw, 0, 7); ctx.fill();
    ctx.restore();
  }
  if (centre && dist < 3400 && centre.x > 0 && centre.x < w) {
    text(ctx, isl.name, centre.x, centre.y - (isl.h + 34) * centre.scale, clamp(15 * centre.scale * 2, 10, 17), 'rgba(255,255,255,0.85)', 'center', 700);
  }
}

function drawRunway(ctx, s, cam, rw, time) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
    const along = a * rw.len / 2, across = b * rw.wid / 2;
    return cam.project(
      rw.x + Math.sin(rw.heading) * along + Math.cos(rw.heading) * across, rw.elev + 0.4,
      rw.z + Math.cos(rw.heading) * along - Math.sin(rw.heading) * across);
  });
  if (corners.some((c) => !c)) return;
  ctx.beginPath(); corners.forEach((c, i) => i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)); ctx.closePath();
  ctx.fillStyle = '#39424e'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.stroke();
  // Centreline dashes + threshold bars + edge lights.
  for (let i = -5; i <= 5; i++) {
    const along = i * rw.len / 11;
    const p1 = cam.project(rw.x + Math.sin(rw.heading) * along, rw.elev + 0.6, rw.z + Math.cos(rw.heading) * along);
    const p2 = cam.project(rw.x + Math.sin(rw.heading) * (along + 16), rw.elev + 0.6, rw.z + Math.cos(rw.heading) * (along + 16));
    if (!p1 || !p2) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = clamp(3.4 * p1.scale * 2, 1, 9);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  }
  for (const side of [-1, 1]) for (let i = -4; i <= 4; i++) {
    const along = i * rw.len / 9, across = side * (rw.wid / 2 + 3);
    const p = cam.project(rw.x + Math.sin(rw.heading) * along + Math.cos(rw.heading) * across, rw.elev + 1.2,
      rw.z + Math.cos(rw.heading) * along - Math.sin(rw.heading) * across);
    if (!p) continue;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(2.6 * p.scale * 2, 1.2, 6), 0, 7);
    ctx.fillStyle = Math.sin(time * 3 + i) > 0 ? '#ffd76a' : '#c9962e'; ctx.fill();
  }
}

function drawClouds(ctx, w, s, cam, time, dark = false) {
  const list = CLOUDS.map((c) => {
    // Wrap clouds around the aircraft so the sky never empties.
    const x = s.x + ((c.x - s.x + 4500) % 9000 + 9000) % 9000 - 4500;
    const z = s.z + ((c.z - s.z + 4500) % 9000 + 9000) % 9000 - 4500;
    return { ...c, x, z, dist: Math.hypot(x - s.x, z - s.z) };
  }).filter((c) => c.dist < 4600).sort((a, b) => b.dist - a.dist);
  for (const c of list) {
    const p = cam.project(c.x, c.y, c.z);
    if (!p || p.x < -w * 0.35 || p.x > w * 1.35) continue;
    const cw = clamp(c.s * p.scale * 2.4, 10, w * 0.5), ch = cw * 0.3;
    const drift = Math.sin(time * 0.05 + c.tone * 20) * cw * 0.02;
    // Layered puffs with radial falloff: bright tops, shaded bellies, soft rims.
    const puff = (ox, oy, rx, ry, rgb, a) => {
      ctx.save();
      ctx.translate(p.x + ox + drift, p.y + oy); ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(-rx * 0.25, -rx * 0.3, rx * 0.1, 0, 0, rx);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(0.62, `rgba(${rgb},${a * 0.55})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill();
      ctx.restore();
    };
    const top = dark ? '86,94,120' : '255,253,249';
    const belly = dark ? '44,50,72' : '178,196,220';
    const baseA = dark ? 0.85 : 0.42 + c.tone * 0.3;
    puff(0, ch * 0.34, cw * 0.52, ch * 0.52, belly, baseA * 0.8);
    for (let i = 0; i < 5; i++) {
      const k = 1 - Math.abs(i - 2) * 0.16;
      puff((i - 2) * cw * 0.23, Math.sin(i * 2.1 + c.tone * 9) * ch * 0.2 - ch * 0.08,
        cw * 0.3 * k, ch * 0.66 * k, top, baseA);
    }
    puff(-cw * 0.08, -ch * 0.3, cw * 0.3, ch * 0.55, top, baseA * 0.9);
  }
}

function drawStorm(ctx, w, h, s, cam, cell, time) {
  const p = cam.project(cell.x, 300, cell.z);
  if (!p) return;
  const cw = clamp(cell.r * 2.1 * p.scale, 30, w * 0.85);
  // Rain first (behind the cloud base): slanted streaks that fade with depth,
  // denser near the centre — no translucent shaft rectangle.
  const rainTop = p.y + cw * 0.05, rainBot = p.y + cw * 0.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const f = ((i * 0.618) % 1) * 2 - 1;                    // deterministic spread
    const fall = (i * 0.37 + time * 0.55) % 1;
    const x = p.x + f * cw * (0.34 + fall * 0.14) - fall * cw * 0.05;
    const y = rainTop + fall * (rainBot - rainTop);
    const a = 0.34 * (1 - Math.abs(f)) * (1 - fall * 0.55);
    if (a < 0.02) continue;
    ctx.strokeStyle = `rgba(190,214,240,${a})`;
    ctx.lineWidth = clamp(cw * 0.006, 1, 2.6);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - cw * 0.018, y + cw * 0.055); ctx.stroke();
  }
  // Cloud mass: overlapping soft puffs, darker bellies under lit tops.
  const puff = (ox, oy, rx, ry, rgb, a) => {
    ctx.save();
    ctx.translate(p.x + ox, p.y + oy); ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(-rx * 0.2, -rx * 0.35, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.65, `rgba(${rgb},${a * 0.6})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill();
    ctx.restore();
  };
  for (let i = 0; i < 7; i++) {
    const k = 1 - Math.abs(i - 3) * 0.13;
    puff((i - 3) * cw * 0.16, Math.sin(i * 1.7 + time * 0.4) * cw * 0.025 + cw * 0.03,
      cw * 0.27 * k, cw * 0.15 * k, '40,46,68', 0.92);
  }
  for (let i = 0; i < 5; i++) {
    const k = 1 - Math.abs(i - 2) * 0.18;
    puff((i - 2) * cw * 0.19, -cw * 0.07 + Math.sin(i * 2.3 + time * 0.3) * cw * 0.02,
      cw * 0.26 * k, cw * 0.14 * k, i % 2 ? '74,84,112' : '92,102,130', 0.9);
  }
  if (Math.sin(time * 2.3 + cell.x) > 0.965) { // lightning flicker
    ctx.strokeStyle = 'rgba(255,250,200,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); let lx = p.x, ly = p.y + cw * 0.08; ctx.moveTo(lx, ly);
    for (let i = 0; i < 5; i++) { lx += (Math.sin(time * 40 + i * 7) * cw * 0.05); ly += cw * 0.13; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
}

function drawObjectives(ctx, w, h, s, cam, time) {
  const sorted = s.objectives.map((o, i) => ({ o, i, d: Math.hypot(o.x - s.x, o.z - s.z) }))
    .filter(({ o }) => !o.done).sort((a, b) => b.d - a.d);
  for (const { o, i } of sorted) {
    const active = i === s.objectiveIndex;
    if (o.type === 'ring') {
      const p = cam.project(o.x, o.y, o.z);
      if (!p) continue;
      const r = clamp(o.r * p.scale, 3, h * 0.46);
      const pulse = active ? 1 + Math.sin(time * 4.5) * 0.05 : 1;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r * pulse, r * 0.94 * pulse, 0, 0, 7);
      ctx.strokeStyle = active ? '#ffd76a' : 'rgba(140,230,255,0.55)';
      ctx.lineWidth = clamp(7 * p.scale, 2, 15); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.86 * pulse, r * 0.8 * pulse, 0, 0, 7);
      ctx.strokeStyle = active ? 'rgba(255,160,60,0.95)' : 'rgba(140,230,255,0.3)';
      ctx.lineWidth = clamp(3 * p.scale, 1, 7); ctx.stroke();
      // Ring posts glow dots around the hoop.
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2 + time * (active ? 0.9 : 0.2);
        ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r * pulse, p.y + Math.sin(a) * r * 0.94 * pulse, clamp(3.4 * p.scale, 1.4, 7), 0, 7);
        ctx.fillStyle = active ? '#fff2b0' : 'rgba(180,240,255,0.7)'; ctx.fill();
      }
      if (active) text(ctx, o.label, p.x, p.y - r - 16, 15, '#ffe9a8', 'center', 800);
    } else if (o.type === 'drop') {
      const gy = terrainHeight(o.x, o.z);
      const base = cam.project(o.x, gy, o.z), top = cam.project(o.x, gy + 190, o.z);
      if (!base || !top) continue;
      const bw = clamp(o.r * 0.62 * base.scale, 4, w * 0.3);
      const g = ctx.createLinearGradient(0, top.y, 0, base.y);
      g.addColorStop(0, active ? 'rgba(255,190,80,0)' : 'rgba(140,230,255,0)');
      g.addColorStop(1, active ? 'rgba(255,190,80,0.4)' : 'rgba(140,230,255,0.22)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(base.x - bw * 0.16, top.y); ctx.lineTo(base.x + bw * 0.16, top.y);
      ctx.lineTo(base.x + bw * 0.62, base.y); ctx.lineTo(base.x - bw * 0.62, base.y);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(base.x, base.y, bw, bw * 0.3, 0, 0, 7);
      ctx.strokeStyle = active ? '#ffb84d' : 'rgba(140,230,255,0.6)'; ctx.lineWidth = clamp(5 * base.scale, 2, 10); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(base.x, base.y, bw * 0.34, bw * 0.1, 0, 0, 7);
      ctx.strokeStyle = active ? '#ffe9a8' : 'rgba(140,230,255,0.5)'; ctx.lineWidth = 2.5; ctx.stroke();
      if (active) text(ctx, `DROP · ${o.label}`, base.x, top.y - 8, 15, '#ffd9a0', 'center', 800);
    } else if (o.type === 'land' && active) {
      const p = cam.project(o.x, o.y + 60, o.z);
      if (p) {
        const bob = Math.sin(time * 3) * 6;
        ctx.fillStyle = '#7dffb0';
        ctx.beginPath(); ctx.moveTo(p.x, p.y + bob + 16); ctx.lineTo(p.x - 13, p.y + bob - 8); ctx.lineTo(p.x + 13, p.y + bob - 8); ctx.closePath(); ctx.fill();
        text(ctx, o.label, p.x, p.y + bob - 24, 15, '#c8ffd9', 'center', 800);
      }
    }
  }
  // Parcels in flight, with a little parachute.
  for (const p of s.parcels) {
    if (p.done) continue;
    const q = cam.project(p.x, p.y, p.z);
    if (!q) continue;
    const sz = clamp(9 * q.scale, 3, 30);
    ctx.fillStyle = '#e8f2ff';
    ctx.beginPath(); ctx.arc(q.x, q.y - sz * 0.9, sz * 0.95, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,70,0.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(q.x - sz * 0.9, q.y - sz * 0.9); ctx.lineTo(q.x, q.y); ctx.moveTo(q.x + sz * 0.9, q.y - sz * 0.9); ctx.lineTo(q.x, q.y); ctx.stroke();
    ctx.fillStyle = '#b97a3f'; ctx.fillRect(q.x - sz * 0.42, q.y, sz * 0.84, sz * 0.7);
    ctx.fillStyle = '#8a5527'; ctx.fillRect(q.x - sz * 0.42, q.y + sz * 0.28, sz * 0.84, sz * 0.12);
  }
  // Birds.
  for (const b of s.birds) {
    if (b.hit) continue;
    const p = cam.project(b.x, b.y, b.z);
    if (!p || p.x < -40 || p.x > w + 40) continue;
    const sz = clamp(11 * p.scale, 2, 34), flap = Math.sin(time * 11 + b.phase * 6) * sz * 0.55;
    ctx.strokeStyle = 'rgba(28,38,54,0.92)'; ctx.lineWidth = clamp(2.6 * p.scale, 1, 5); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - sz, p.y - flap); ctx.quadraticCurveTo(p.x - sz * 0.4, p.y + sz * 0.25, p.x, p.y);
    ctx.quadraticCurveTo(p.x + sz * 0.4, p.y + sz * 0.25, p.x + sz, p.y - flap);
    ctx.stroke();
  }
}

function drawPlane(ctx, w, h, s, cam, time) {
  const cx = w / 2, cy = h * 0.685;
  const size = Math.min(w, h) * 0.155;
  // Ground shadow.
  const gy = terrainHeight(s.x, s.z);
  const shadow = cam.project(s.x, gy + 0.5, s.z);
  if (shadow && s.y - gy < 260) {
    const sw = size * 1.5 * clamp(1 - (s.y - gy) / 340, 0.25, 1);
    ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y, sw, sw * 0.2, 0, 0, 7);
    ctx.fillStyle = `rgba(8,20,34,${0.34 * clamp(1 - (s.y - gy) / 300, 0, 1)})`; ctx.fill();
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-s.roll * 0.82);
  ctx.scale(1, 0.8); // chase-view foreshortening: seen from behind-above, not top-down
  const u = size / 100;
  // Exhaust puffs.
  for (let i = 0; i < 4; i++) {
    const t = (time * 2.2 + i / 4) % 1;
    ctx.beginPath(); ctx.arc((i % 2 ? 14 : -14) * u, (34 + t * 44) * u, (5 + t * 13) * u, 0, 7);
    ctx.fillStyle = `rgba(235,240,245,${0.2 * (1 - t) * (0.3 + s.throttle)})`; ctx.fill();
  }
  // Main wing (swept, dihedral, striped tips).
  const wing = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 8 * u, -10 * u);
    ctx.lineTo(side * 118 * u, 2 * u);
    ctx.lineTo(side * 124 * u, 13 * u);
    ctx.lineTo(side * 30 * u, 18 * u);
    ctx.lineTo(side * 8 * u, 14 * u);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -12 * u, 0, 20 * u);
    g.addColorStop(0, '#f4f7fa'); g.addColorStop(1, '#b9c9d8');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(40,60,85,0.55)'; ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#d94f35';
    ctx.fillRect(side > 0 ? 96 * u : -124 * u, -6 * u, 28 * u, 26 * u);
    ctx.fillStyle = '#2e7fa8';
    ctx.fillRect(side > 0 ? 84 * u : -96 * u, -6 * u, 12 * u, 26 * u);
    ctx.restore();
  };
  wing(-1); wing(1);
  // Tailplane + fin.
  ctx.beginPath();
  ctx.moveTo(-46 * u, 52 * u); ctx.lineTo(46 * u, 52 * u); ctx.lineTo(38 * u, 64 * u); ctx.lineTo(-38 * u, 64 * u); ctx.closePath();
  ctx.fillStyle = '#d94f35'; ctx.fill(); ctx.strokeStyle = 'rgba(40,60,85,0.5)'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4 * u, 26 * u); ctx.lineTo(0, -2 * u); ctx.lineTo(5 * u, 26 * u); ctx.lineTo(5 * u, 58 * u); ctx.lineTo(-5 * u, 58 * u); ctx.closePath();
  ctx.fillStyle = '#2e7fa8'; ctx.fill();
  // Fuselage.
  const fg = ctx.createLinearGradient(-20 * u, 0, 20 * u, 0);
  fg.addColorStop(0, '#9fb4c8'); fg.addColorStop(0.42, '#f7fafc'); fg.addColorStop(1, '#8ba3ba');
  ctx.beginPath(); ctx.ellipse(0, 10 * u, 18 * u, 47 * u, 0, 0, 7);
  ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = 'rgba(40,60,85,0.55)'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 30 * u, 19 * u, 12 * u, 0, 0, Math.PI);
  ctx.fillStyle = '#d94f35'; ctx.fill();
  // Canopy glass with sky reflection.
  const cg = ctx.createLinearGradient(0, -40 * u, 0, 4 * u);
  cg.addColorStop(0, '#bfe9ff'); cg.addColorStop(0.55, '#3d7ea6'); cg.addColorStop(1, '#1d4a68');
  ctx.beginPath(); ctx.ellipse(0, -13 * u, 11.5 * u, 20 * u, 0, 0, 7);
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = 'rgba(20,40,60,0.7)'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-4.5 * u, -23 * u, 3.6 * u, 9 * u, -0.35, 0, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  // Propeller disc (front, seen over the nose) with blurred blades.
  ctx.save(); ctx.translate(0, -40 * u);
  ctx.beginPath(); ctx.ellipse(0, 0, 34 * u, 13 * u, 0, 0, 7);
  ctx.fillStyle = `rgba(220,235,245,${0.1 + s.throttle * 0.16})`; ctx.fill();
  ctx.strokeStyle = `rgba(240,248,255,${0.25 + s.throttle * 0.4})`; ctx.lineWidth = 2 * u; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = s.propAngle + i * Math.PI * 2 / 3;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 33 * u, Math.sin(a) * 12.5 * u);
    ctx.strokeStyle = 'rgba(50,60,75,0.5)'; ctx.lineWidth = 4.5 * u; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, 5.5 * u, 0, 7); ctx.fillStyle = '#d94f35'; ctx.fill();
  ctx.restore();
  // Registration + nav lights.
  text(ctx, 'KC-7', 0, 44 * u, 11 * u, '#ffffff', 'center', 800);
  const blink = Math.sin(time * 6) > 0.4;
  ctx.beginPath(); ctx.arc(-122 * u, 8 * u, 3.6 * u, 0, 7); ctx.fillStyle = blink ? '#ff4d4d' : '#8c2b2b'; ctx.fill();
  ctx.beginPath(); ctx.arc(122 * u, 8 * u, 3.6 * u, 0, 7); ctx.fillStyle = blink ? '#4dff88' : '#2b8c4d'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 62 * u, 3.2 * u, 0, 7); ctx.fillStyle = blink ? '#ffffff' : '#9aa7b5'; ctx.fill();
  ctx.restore();
}

// ---- HUD -----------------------------------------------------------------------
function bar(ctx, x, y, w, frac, color, label, value) {
  text(ctx, label, x, y, 11, 'rgba(200,230,255,0.85)', 'left', 700);
  rr(ctx, x + 52, y - 6, w, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  rr(ctx, x + 52, y - 6, Math.max(0, w * clamp(frac, 0, 1)), 12, 6); ctx.fillStyle = color; ctx.fill();
  text(ctx, value, x + 60 + w, y, 12, '#eaf6ff', 'left', 700);
}
// ---- cockpit camera -------------------------------------------------------------
// Pilot's seat: windshield frame, engine cowling + prop blur, and a lit six-pack
// panel (airspeed, attitude, altimeter, heading, VSI, fuel/hull) with a yoke that
// banks with the aircraft. Every gauge reads the live sim state.
function gauge(ctx, cx, cy, r, label, value, frac, color) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
  ctx.fillStyle = '#0d1a2c'; ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = i % 5 === 0 ? '#ffe9a8' : 'rgba(200,230,255,0.6)';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    ctx.lineTo(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * r * 0.78, cy + Math.sin(na) * r * 0.78); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, 7); ctx.fillStyle = '#ffd76a'; ctx.fill();
  text(ctx, label, cx, cy + r * 0.52, 11, '#9fd0f2', 'center', 800);
  text(ctx, value, cx, cy - r * 0.42, 15, '#ffffff', 'center', 800);
}
function drawCockpit(ctx, w, h, s, time) {
  const dashH = Math.min(218, h * 0.3), dashY = h - dashH;
  // Windshield frame: pillars + header, glass glare.
  ctx.fillStyle = '#13273f';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.085, 0); ctx.lineTo(w * 0.16, dashY); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.915, 0); ctx.lineTo(w * 0.84, dashY); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.045);
  ctx.fillStyle = 'rgba(190,230,255,0.07)';
  ctx.beginPath(); ctx.moveTo(w * 0.2, 0); ctx.lineTo(w * 0.42, 0); ctx.lineTo(w * 0.3, dashY); ctx.lineTo(w * 0.14, dashY); ctx.closePath(); ctx.fill();
  // Engine cowling + spinning prop blur ahead of the panel.
  const noseY = dashY + 4;
  ctx.fillStyle = '#274b6d';
  ctx.beginPath(); ctx.ellipse(w / 2, noseY + 26, w * 0.13, 44, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(w / 2 - w * 0.13, noseY + 22, w * 0.26, 5);
  ctx.save(); ctx.translate(w / 2, noseY - 6);
  ctx.fillStyle = 'rgba(230,245,255,0.13)';
  ctx.beginPath(); ctx.ellipse(0, 0, 16, Math.min(120, h * 0.17), 0, 0, 7); ctx.fill();
  ctx.rotate(time * 40 % (Math.PI * 2));
  ctx.fillStyle = 'rgba(20,34,52,0.28)';
  ctx.fillRect(-5, -Math.min(118, h * 0.165), 10, Math.min(236, h * 0.33));
  ctx.restore();
  ctx.beginPath(); ctx.arc(w / 2, noseY - 6, 11, 0, 7); ctx.fillStyle = '#e8f4ff'; ctx.fill();
  ctx.strokeStyle = '#274b6d'; ctx.lineWidth = 3; ctx.stroke();
  // Dashboard.
  const g = ctx.createLinearGradient(0, dashY, 0, h);
  g.addColorStop(0, '#1b3350'); g.addColorStop(1, '#0a1828');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.06, h); ctx.lineTo(w * 0.1, dashY + 18);
  ctx.quadraticCurveTo(w / 2, dashY - 26, w * 0.9, dashY + 18);
  ctx.lineTo(w * 0.94, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'KESTREL KC-7 · COCKPIT — C for chase', w / 2, dashY + 16, 12.5, '#ffd76a', 'center', 800);
  // Six-pack gauges.
  const r = Math.min(52, dashH * 0.27), cy = dashY + dashH * 0.52;
  const headingDeg = ((s.heading * 180 / Math.PI) % 360 + 360) % 360;
  gauge(ctx, w * 0.2, cy, r, 'AIRSPEED km/h', `${Math.round(s.speed * 3.6)}`, s.speed * 3.6 / 400, '#5ec8e8');
  // Attitude ball.
  const ax = w * 0.335, ay = cy;
  ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, r, 0, 7); ctx.clip();
  ctx.translate(ax, ay); ctx.rotate(-s.roll * 0.8);
  ctx.fillStyle = '#3d7ab8'; ctx.fillRect(-r * 1.4, -r * 1.4 + s.pitch * r * 1.6, r * 2.8, r * 1.4);
  ctx.fillStyle = '#7a5a38'; ctx.fillRect(-r * 1.4, s.pitch * r * 1.6, r * 2.8, r * 1.4);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 1.4, s.pitch * r * 1.6); ctx.lineTo(r * 1.4, s.pitch * r * 1.6); ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.arc(ax, ay, r, 0, 7);
  ctx.strokeStyle = 'rgba(160,220,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax - r * 0.62, ay); ctx.lineTo(ax - r * 0.2, ay); ctx.lineTo(ax, ay + 7);
  ctx.lineTo(ax + r * 0.2, ay); ctx.lineTo(ax + r * 0.62, ay); ctx.stroke();
  text(ctx, 'ATTITUDE', ax, ay + r * 0.52, 11, '#9fd0f2', 'center', 800);
  gauge(ctx, w * 0.47, cy, r, 'ALTITUDE m', `${Math.max(0, Math.round(s.y))}`, s.y / 600, '#7dffb0');
  gauge(ctx, w * 0.6, cy, r, 'HEADING °', `${String(Math.round(headingDeg)).padStart(3, '0')}`, headingDeg / 360, '#ffd76a');
  gauge(ctx, w * 0.73, cy, r, 'VERT SPEED', `${s.vspeed >= 0 ? '+' : ''}${s.vspeed.toFixed(1)}`, (s.vspeed + 12) / 24, s.vspeed < -6 ? '#ff7a5e' : '#bfe9ff');
  gauge(ctx, w * 0.85, cy, r * 0.82, 'FUEL', `${Math.round(s.fuel)}`, s.fuel / 100, s.fuel < 22 ? '#ff6a55' : '#6ad67a');
  // Throttle quadrant + hull lamp row.
  const qx = w * 0.115, qy = dashY + dashH * 0.34, qh = dashH * 0.44;
  panel(ctx, qx - 26, qy - 12, 52, qh + 34, 0.55);
  ctx.fillStyle = 'rgba(255,215,106,0.25)'; ctx.fillRect(qx - 4, qy, 8, qh);
  const ty = qy + qh * (1 - s.throttle);
  ctx.fillStyle = '#ffd76a'; rr(ctx, qx - 17, ty - 8, 34, 16, 6); ctx.fill();
  text(ctx, 'THR', qx, qy + qh + 14, 11, '#9fd0f2', 'center', 800);
  text(ctx, `${Math.round(s.throttle * 100)}%`, qx, qy - 22, 13, '#ffffff', 'center', 800);
  const lamps = [['HULL', s.hull, s.hull, s.hull < 35 ? '#ff6a55' : '#5ec8e8'], ['CARGO', s.cargo, s.cargo * 50, '#ffd76a']];
  lamps.forEach(([label, shown, val, color], i) => {
    const lx = w * 0.9, ly = dashY + dashH * (0.36 + i * 0.24);
    ctx.beginPath(); ctx.arc(lx, ly, 9, 0, 7);
    ctx.fillStyle = color; ctx.globalAlpha = 0.35 + 0.65 * clamp(val / 100, 0, 1); ctx.fill(); ctx.globalAlpha = 1;
    text(ctx, `${label} ${Math.round(shown)}`, lx + 16, ly, 12, '#d9f1ff', 'left', 800);
  });
  // Yoke: banks with roll, pushes/pulls with pitch.
  const yx = w / 2, yy = h - dashH * 0.1 + s.pitch * 26;
  ctx.save(); ctx.translate(yx, yy); ctx.rotate(s.roll * 0.85);
  ctx.strokeStyle = '#0d1a2c'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, Math.min(86, w * 0.07), Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.strokeStyle = '#3d6b96'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(0, 0, Math.min(86, w * 0.07), Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.fillStyle = '#13273f'; rr(ctx, -30, -16, 60, 34, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, '✉', 0, 1, 19, '#ffd76a', 'center', 900);
  ctx.restore();
  ctx.fillStyle = '#0d1a2c'; ctx.fillRect(yx - 7, yy + 12, 14, h - yy);
}

function drawHud(ctx, w, h, s, ui, time) {
  const obj = currentObjective(s);
  const headingDeg = ((s.heading * 180 / Math.PI) % 360 + 360) % 360;
  // Left flight panel (the cockpit dashboard carries these gauges instead).
  if (ui.camera !== 'cockpit') { panel(ctx, 16, 16, 252, 198);
  text(ctx, `✈ KESTREL KC-7 · ${s.refit.name}`, 32, 40, 13.5, '#ffd76a', 'left', 800);
  text(ctx, `ALT  ${Math.max(0, Math.round(s.y))} m`, 32, 68, 21, '#ffffff', 'left', 800);
  text(ctx, `SPD  ${Math.round(s.speed * 3.6)} km/h`, 32, 94, 21, '#ffffff', 'left', 800);
  text(ctx, `HDG ${String(Math.round(headingDeg)).padStart(3, '0')}°`, 32, 118, 15, '#bfe9ff', 'left', 700);
  text(ctx, `V/S ${s.vspeed >= 0 ? '+' : ''}${s.vspeed.toFixed(1)} m/s`, 140, 118, 15, s.vspeed < -6 ? '#ff9a8a' : '#bfe9ff', 'left', 700);
  bar(ctx, 32, 142, 118, s.throttle, '#ffd76a', 'THR', `${Math.round(s.throttle * 100)}%`);
  bar(ctx, 32, 164, 118, s.fuel / 100, s.fuel < 22 ? '#ff6a55' : '#6ad67a', 'FUEL', `${Math.round(s.fuel)}`);
  bar(ctx, 32, 186, 118, s.hull / 100, s.hull < 35 ? '#ff6a55' : '#5ec8e8', 'HULL', `${Math.round(s.hull)}`); }
  // Right score panel.
  panel(ctx, w - 268, 16, 252, 132);
  text(ctx, s.leg.name.toUpperCase(), w - 252, 40, 14, '#ffd76a', 'left', 800);
  text(ctx, `SCORE  ${s.score}`, w - 252, 68, 22, '#ffffff', 'left', 800);
  const mm = String(Math.floor(s.time / 60)), ss = String(Math.floor(s.time % 60)).padStart(2, '0');
  text(ctx, `TIME ${mm}:${ss}   CARGO ${'▣'.repeat(s.cargo)}${'▢'.repeat(Math.max(0, s.route.drops.length - s.cargo))}`, w - 252, 94, 15, '#bfe9ff', 'left', 700);
  const windDeg = Math.round(((s.windDir * 180 / Math.PI) % 360 + 360) % 360);
  text(ctx, `WIND ${String(windDeg).padStart(3, '0')}° ${Math.round(s.windSpeed + s.gust)} m/s${s.inStorm ? '  ⚠ STORM' : ''}`, w - 252, 118, 15, s.inStorm ? '#ffb84d' : '#bfe9ff', 'left', 700);
  text(ctx, `RINGS ${s.ringsHit}/${s.route.via.length}   DROPS ${s.dropsHit}/${s.route.drops.length}`, w - 252, 138, 14, '#bfe9ff', 'left', 700);
  // Compass tape.
  const cw = Math.min(460, w * 0.42), cx = w / 2 - cw / 2;
  panel(ctx, cx, 14, cw, 40, 0.5);
  ctx.save(); rr(ctx, cx, 14, cw, 40, 12); ctx.clip();
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((Math.round(headingDeg / 15) * 15 + d) % 360 + 360) % 360;
    const x = w / 2 + (deg - headingDeg > 180 ? deg - headingDeg - 360 : deg - headingDeg < -180 ? deg - headingDeg + 360 : deg - headingDeg) * (cw / 130);
    const label = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[deg] || String(deg);
    text(ctx, label, x, 34, deg % 90 === 0 ? 17 : 12, deg === 0 ? '#ffd76a' : '#d9f1ff', 'center', 800);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(w / 2, 58); ctx.lineTo(w / 2 - 7, 46); ctx.lineTo(w / 2 + 7, 46); ctx.closePath(); ctx.fill();
  // Objective banner + off-screen arrow.
  if (obj && s.phase !== 'landed' && s.phase !== 'crashed') {
    const dist = Math.round(Math.hypot(obj.x - s.x, obj.z - s.z));
    const label = obj.type === 'ring' ? `◎ ${obj.label}` : obj.type === 'drop' ? `▣ Drop at ${obj.label} — Space over the beacon` : `🛬 ${obj.label}`;
    panel(ctx, w / 2 - 230, 66, 460, 38, 0.55);
    text(ctx, `${label}   ·   ${dist} m`, w / 2, 85, 16, '#ffe9a8', 'center', 800);
    const rel = angleWrap(Math.atan2(obj.x - s.x, obj.z - s.z) - s.heading);
    if (Math.abs(rel) > 0.55) {
      const ax = w / 2 + Math.sign(rel) * (w / 2 - 64), ay = h * 0.42;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(rel > 0 ? 0 : Math.PI);
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, -17); ctx.lineTo(-6, 0); ctx.lineTo(-14, 17); ctx.closePath(); ctx.fill();
      ctx.restore();
      text(ctx, `${dist}m`, ax, ay + 34, 14, '#ffe9a8', 'center', 800);
    }
  }
  // Message toast.
  if (s.messageTime > 0 && s.message) {
    ctx.globalAlpha = clamp(s.messageTime, 0, 1);
    const toastY = ui.camera === 'cockpit' ? h * 0.6 : h - 86;
    panel(ctx, w / 2 - 320, toastY, 640, 42, 0.66);
    text(ctx, s.message, w / 2, toastY + 21, 17, '#ffffff', 'center', 700);
    ctx.globalAlpha = 1;
  }
  if (s.inThermal && s.phase === 'flying') {
    text(ctx, '↑ THERMAL LIFT — free climb', w / 2, h * 0.24, 19, '#ffe296', 'center', 900);
  }
  if (s.stall && s.phase === 'flying' && Math.sin(time * 8) > -0.2) {
    text(ctx, '⚠ STALL — nose down, add throttle', w / 2, h * 0.3, 24, '#ff7a5e', 'center', 900);
  }
  if (s.phase === 'takeoff') {
    text(ctx, s.speed < 40 ? 'Shift = throttle up · pull ↓ at 145 km/h to lift off' : 'Pull ↓ now — rotate!',
      w / 2, h * 0.3, 20, '#ffe9a8', 'center', 800);
  }
  if (obj && obj.type === 'land' && s.phase === 'flying') drawApproach(ctx, w, h, s, time);
  if (ui.camera !== 'cockpit') drawMinimap(ctx, w, h, s, time);
  if (ui.camera !== 'cockpit') drawAttitude(ctx, h, s);
  if (ui.muted) text(ctx, '🔇 M', w - 40, h - 28, 16, '#bfe9ff', 'center', 700);
}
// Final-approach cues from the same landingGuidance() the autopilot flies:
// a centreline needle (metres right/left of the strip) and glide diamonds
// (high/low), green when on centreline / on glide, amber/red when off.
function drawApproach(ctx, w, h, s, time) {
  const g = landingGuidance(s);
  const pw = 300, ph = 86, x0 = w / 2 - pw / 2, y0 = h - 196;
  panel(ctx, x0, y0, pw, ph, 0.66);
  text(ctx, s.goAround ? '↻ GO AROUND' : '🛬 FINAL APPROACH', x0 + 18, y0 + 17, 14,
    s.goAround ? '#ffb84d' : '#c8ffd9', 'left', 800);
  // Centreline needle: scale ±120 m across the panel.
  const nx = w / 2 + clamp(g.across / 120, -1, 1) * (pw / 2 - 34);
  ctx.strokeStyle = 'rgba(200,230,255,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0 + 30, y0 + 44); ctx.lineTo(x0 + pw - 30, y0 + 44); ctx.stroke();
  for (const m of [-60, 0, 60]) {
    const tx = w / 2 + m / 120 * (pw / 2 - 34);
    ctx.beginPath(); ctx.moveTo(tx, y0 + 38); ctx.lineTo(tx, y0 + 50); ctx.stroke();
  }
  ctx.fillStyle = g.onCentreline ? '#7dffb0' : Math.abs(g.across) < 70 ? '#ffd76a' : '#ff8a70';
  ctx.beginPath(); ctx.moveTo(nx, y0 + 56); ctx.lineTo(nx - 8, y0 + 38); ctx.lineTo(nx + 8, y0 + 38); ctx.closePath(); ctx.fill();
  text(ctx, g.onCentreline ? 'CENTRELINE' : `${Math.abs(Math.round(g.across))} m ${g.across > 0 ? 'RIGHT — bank left' : 'LEFT — bank right'}`,
    x0 + 30, y0 + 72, 12.5, '#d9f1ff', 'left', 700);
  // Glide diamonds: 4 lights, white = high/on, red = low (PAPI-style).
  const whites = g.glideErr > 26 ? 4 : g.glideErr > 8 ? 3 : g.glideErr > -8 ? 2 : g.glideErr > -22 ? 1 : 0;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(x0 + pw - 92 + i * 22, y0 + 70, 7, 0, 7);
    ctx.fillStyle = i < whites ? '#ffffff' : '#ff5a4d'; ctx.fill();
    ctx.strokeStyle = 'rgba(10,22,38,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  text(ctx, g.onGlide ? 'ON GLIDE' : g.glideErr > 0 ? 'HIGH' : 'LOW', x0 + pw - 18, y0 + 17, 12.5,
    g.onGlide ? '#7dffb0' : '#ffd76a', 'right', 800);
}
function drawAttitude(ctx, h, s) {
  const cx = 86, cy = h - 92, r = 58;
  panel(ctx, cx - r - 12, cy - r - 12, (r + 12) * 2, (r + 12) * 2, 0.55);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-s.roll);
  const pitchPx = clamp(s.pitch, -0.6, 0.6) * r * 1.5;
  ctx.fillStyle = '#3d7ea6'; ctx.fillRect(-r * 1.6, -r * 1.6 + pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a6a45'; ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 1.6, pitchPx - 1.5, r * 3.2, 3);
  ctx.restore();
  ctx.strokeStyle = 'rgba(160,220,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx, cy + 7); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 30, cy); ctx.stroke();
  text(ctx, 'ATT', cx, cy + r + 2, 10, 'rgba(200,230,255,0.8)', 'center', 700);
}
function drawMinimap(ctx, w, h, s, time) {
  const mw = 218, mh = 218, x0 = w - mw - 16, y0 = h - mh - 16;
  panel(ctx, x0, y0, mw, mh, 0.6);
  const scale = mw / 5600;
  const mx = (x) => x0 + mw / 2 + (x - s.x) * scale;
  const mz = (z) => y0 + mh / 2 - (z - s.z) * scale;
  ctx.save(); rr(ctx, x0, y0, mw, mh, 12); ctx.clip();
  ctx.fillStyle = 'rgba(24,74,104,0.85)'; ctx.fillRect(x0, y0, mw, mh);
  for (const isl of ISLANDS) {
    ctx.beginPath(); ctx.ellipse(mx(isl.x), mz(isl.z), isl.r * scale, isl.r * scale * 0.92, 0, 0, 7);
    ctx.fillStyle = '#4c8a58'; ctx.fill();
    ctx.strokeStyle = 'rgba(240,220,171,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  // Route line through remaining objectives.
  ctx.strokeStyle = 'rgba(255,215,106,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(mx(s.x), mz(s.z));
  for (let i = s.objectiveIndex; i < s.objectives.length; i++) ctx.lineTo(mx(s.objectives[i].x), mz(s.objectives[i].z));
  ctx.stroke(); ctx.setLineDash([]);
  s.objectives.forEach((o, i) => {
    if (o.done) return;
    ctx.beginPath(); ctx.arc(mx(o.x), mz(o.z), i === s.objectiveIndex ? 6 + Math.sin(time * 5) * 1.6 : 4, 0, 7);
    ctx.fillStyle = o.type === 'land' ? '#7dffb0' : o.type === 'drop' ? '#ffb84d' : '#ffd76a'; ctx.fill();
    ctx.strokeStyle = '#12283f'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  for (const c of s.storms) {
    ctx.beginPath(); ctx.arc(mx(c.x), mz(c.z), c.r * scale, 0, 7);
    ctx.fillStyle = 'rgba(90,100,140,0.45)'; ctx.fill();
  }
  // Aircraft arrow.
  ctx.save(); ctx.translate(mx(s.x), mz(s.z)); ctx.rotate(s.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  text(ctx, s.fog > 0 ? 'CHART · FOG' : 'CHART', x0 + 12, y0 + 16, 11, 'rgba(200,230,255,0.85)', 'left', 800);
  text(ctx, 'N ↑', x0 + mw - 24, y0 + 16, 12, '#ffd76a', 'center', 800);
}

function drawThermals(ctx, s, cam, time) {
  for (const t of s.thermals || []) {
    const base = cam.project(t.x, 0, t.z), top = cam.project(t.x, 320, t.z);
    if (!base || !top) continue;
    const rw = Math.max(6, t.r * base.scale * 0.55);
    const g = ctx.createLinearGradient(0, top.y, 0, base.y);
    g.addColorStop(0, 'rgba(255,214,120,0)'); g.addColorStop(0.7, 'rgba(255,214,120,0.13)'); g.addColorStop(1, 'rgba(255,214,120,0.22)');
    ctx.fillStyle = g; ctx.fillRect(base.x - rw, top.y, rw * 2, base.y - top.y);
    // Rising motes show the lift direction.
    ctx.fillStyle = 'rgba(255,226,150,0.75)';
    for (let i = 0; i < 7; i++) {
      const f = ((time * 0.14 + i / 7 + t.x * 0.001) % 1 + 1) % 1;
      const y = base.y - f * (base.y - top.y);
      const x = base.x + Math.sin(f * 9 + i * 2.4) * rw * 0.55;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, 3.2 * base.scale), 0, 7); ctx.fill();
    }
    text(ctx, 'THERMAL ↑', base.x, top.y - 12, Math.max(11, 15 * base.scale), 'rgba(255,226,150,0.95)', 'center', 800);
  }
}

// ---- overlays ------------------------------------------------------------------
function dim(ctx, w, h, a = 0.45) { ctx.fillStyle = `rgba(6,14,28,${a})`; ctx.fillRect(0, 0, w, h); }
function drawTitle(ctx, w, h, s, ui, time) {
  dim(ctx, w, h, 0.34);
  const bob = Math.sin(time * 1.4) * 3;
  text(ctx, 'KESTREL COURIER', w / 2, h * 0.085 + bob, Math.min(64, w * 0.055), '#ffffff', 'center', 900);
  text(ctx, '—  A R C H I P E L A G O   A I R   P O S T  —', w / 2, h * 0.085 + 44 + bob, 18, '#ffd76a', 'center', 800);
  text(ctx, '12 mail legs · 114 sky-rings · 27 parcel drops · 36 seeded contracts · 18 badges · 6 refits', w / 2, h * 0.085 + 72 + bob, 16.5, '#d9f1ff', 'center', 700);
  // Leg cards, 4 x 3.
  const cardW = Math.min(292, w * 0.235), cardH = Math.min(90, h * 0.125), gap = 10;
  const totalW = cardW * 4 + gap * 3, x0 = w / 2 - totalW / 2, y0 = h * 0.225;
  LEGS.forEach((leg, i) => {
    const x = x0 + (i % 4) * (cardW + gap), y = y0 + Math.floor(i / 4) * (cardH + gap);
    const sel = ui.contract === null || ui.contract === undefined ? ui.selectedLeg === i : false;
    panel(ctx, x, y, cardW, cardH, sel ? 0.85 : 0.58);
    if (sel) { rr(ctx, x, y, cardW, cardH, 12); ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke(); }
    text(ctx, leg.name, x + 12, y + 19, 14.5, sel ? '#ffd76a' : '#ffffff', 'left', 800);
    text(ctx, leg.route, x + 12, y + 37, 10.5, '#bfe9ff', 'left', 700);
    const words = leg.blurb.split(' '); let line = '', ly = y + 55;
    ctx.font = '500 11.5px "Segoe UI", system-ui, sans-serif';
    for (const word of words) {
      if (ctx.measureText(line + word).width > cardW - 24) { text(ctx, line, x + 12, ly, 11.5, '#e6f3ff', 'left', 500); ly += 15; line = ''; if (ly > y + cardH - 8) break; }
      line += word + ' ';
    }
    if (line && ly <= y + cardH - 6) text(ctx, line, x + 12, ly, 11.5, '#e6f3ff', 'left', 500);
    text(ctx, `${i + 1}`, x + cardW - 12, y + 19, 14, sel ? '#ffd76a' : 'rgba(200,230,255,0.65)', 'right', 900);
  });
  const below = y0 + cardH * 3 + gap * 2 + 12;
  const refit = REFITS.find((r) => r.id === ui.refit) || REFITS[0];
  panel(ctx, w / 2 - 520, below, 1040, 106, 0.62);
  text(ctx, '↑↓ / WASD fly (pull ↓ to climb)  ·  Shift/Ctrl throttle  ·  Space drop  ·  1–9 0 − = pick leg  ·  ←→ cycle', w / 2, below + 20, 15, '#ffffff', 'center', 700);
  text(ctx, `Q refit: ${refit.name} (${refit.desc})   ·   C cockpit/chase   ·   Mouse hold steer   ·   P pause   ·   H help   ·   M mute`, w / 2, below + 44, 14.5, '#ffd76a', 'center', 700);
  const contractLine = ui.contractInfo
    ? `✉ ${ui.contractInfo.leg.name} · ${ui.contractInfo.leg.route} · ${ui.contractInfo.route.via.length} rings · ${ui.contractInfo.route.drops.length} drops · ${ui.contractInfo.profile} — G next contract · L campaign legs`
    : '✉ 36 seeded contracts on the board — press G to browse contracts (rings, drops + weather by seed), L for campaign legs';
  text(ctx, contractLine, w / 2, below + 68, 14, '#9fe8c0', 'center', 700);
  const badgeCount = (ui.badges || []).length;
  const extras = [
    ui.best ? `★ BEST LEG ${ui.best.score} pts · GRADE ${ui.best.grade} · LEG ${ui.best.leg}` : null,
    `🏅 BADGES ${badgeCount}/${BADGES.length}`,
  ].filter(Boolean).join('    ·    ');
  text(ctx, extras, w / 2, below + 92, 14, '#ffe9a8', 'center', 800);
  const pulse = 0.75 + Math.sin(time * 3.4) * 0.25;
  panel(ctx, w / 2 - 220, below + 112, 440, 44, 0.72);
  ctx.globalAlpha = pulse;
  text(ctx, '▶  Press ENTER to take off', w / 2, below + 134, 25, '#ffd76a', 'center', 900);
  ctx.globalAlpha = 1;
}
function drawHelp(ctx, w, h) {
  dim(ctx, w, h, 0.62);
  panel(ctx, w / 2 - 330, h / 2 - 270, 660, 540, 0.9);
  text(ctx, 'HOW TO FLY THE POST', w / 2, h / 2 - 228, 28, '#ffd76a', 'center', 900);
  const lines = [
    'Take off, thread every glowing ring in order, drop parcels',
    'over the amber beacons (lead the target — parcels drift),',
    'then land on the green-marked strip, slow and shallow.',
    'Storm cells shake the hull apart; birds cost hull;',
    'night, fog and ridge thermals change the flying;',
    'fuel burns with throttle. Smooth landings pay best.',
  ];
  lines.forEach((l, i) => text(ctx, l, w / 2, h / 2 - 186 + i * 24, 16, '#e6f3ff', 'center', 500));
  KEYS_HELP.forEach(([k, v], i) => {
    const y = h / 2 - 74 + i * 20.5;
    text(ctx, k, w / 2 - 40, y, 15, '#ffd76a', 'right', 800);
    text(ctx, v, w / 2 - 18, y, 15, '#ffffff', 'left', 600);
  });
  text(ctx, 'Press H or Esc to return', w / 2, h / 2 + 238, 15, '#bfe9ff', 'center', 700);
}
function drawGrade(ctx, w, h, s, ui) {
  dim(ctx, w, h, 0.42);
  const g = s.landingGrade;
  panel(ctx, w / 2 - 340, h / 2 - 272, 680, 552, 0.9);
  text(ctx, '✉  MAIL DELIVERED', w / 2, h / 2 - 218, 34, '#7dffb0', 'center', 900);
  text(ctx, `${s.leg.name} · ${s.leg.route}`, w / 2, h / 2 - 180, 16, '#bfe9ff', 'center', 700);
  // Grade stamp.
  ctx.save(); ctx.translate(w / 2 + 218, h / 2 - 120); ctx.rotate(-0.16);
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7);
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, g.grade, 0, 2, 58, '#ffd76a', 'center', 900);
  ctx.restore();
  const rows = [
    [`Rings threaded`, `${g.rings}/${s.route.via.length}`],
    [`Parcels delivered`, `${g.drops}/${s.route.drops.length}`],
    [`Landing (${g.gentle ? 'smooth' : 'firm'}, sink ${g.sink} m/s)`, `+${g.landingPts}`],
    [`Time bonus`, `+${g.timeBonus}`],
    [`Hull bonus (${Math.round(s.hull)}% left)`, `+${g.hullBonus}`],
    [`Fuel bonus (${Math.round(s.fuel)} left)`, `+${g.fuelBonus}`],
    [`Leg score`, `${g.total}`],
    [`Campaign total`, `${s.score}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = h / 2 - 128 + i * 36;
    const last = i >= rows.length - 2;
    text(ctx, k, w / 2 - 260, y, last ? 19 : 17, last ? '#ffd76a' : '#e6f3ff', 'left', last ? 800 : 600);
    text(ctx, v, w / 2 + 130, y, last ? 21 : 17, '#ffffff', 'right', 800);
  });
  if (ui.newBest) text(ctx, '★ NEW BEST LEG! ★', w / 2, h / 2 + 162, 19, '#ffd76a', 'center', 900);
  else if (ui.best) text(ctx, `Best leg: ${ui.best.score} pts · grade ${ui.best.grade}`, w / 2, h / 2 + 162, 14, '#bfe9ff', 'center', 700);
  const fresh = ui.freshBadges || [];
  if (fresh.length) text(ctx, `🏅 New badge${fresh.length > 1 ? 's' : ''}: ${fresh.map(badgeName).join(' · ')}  (${(ui.badges || []).length}/${BADGES.length})`, w / 2, h / 2 + 188, 15.5, '#ffe9a8', 'center', 800);
  const next = s.contract ? `Press ENTER for Contract ${String((s.contract.index + 1) % 36 + 1).padStart(2, '0')} · T title for campaign legs`
    : s.legIndex < LEGS.length - 1 ? `Press ENTER for ${LEGS[s.legIndex + 1].name}` : 'All 12 legs flown! Press ENTER to fly the dawn post again';
  text(ctx, next, w / 2, h / 2 + 216, 18, '#ffd76a', 'center', 800);
  text(ctx, 'R replay leg · T title', w / 2, h / 2 + 244, 14, '#bfe9ff', 'center', 600);
}
function drawCrashed(ctx, w, h, s) {
  dim(ctx, w, h, 0.55);
  panel(ctx, w / 2 - 300, h / 2 - 170, 600, 340, 0.9);
  text(ctx, '💥  DOWN IN THE ARCHIPELAGO', w / 2, h / 2 - 112, 30, '#ff8a70', 'center', 900);
  text(ctx, s.endReason || 'The Kestrel is down', w / 2, h / 2 - 66, 19, '#ffffff', 'center', 700);
  text(ctx, `Rings ${s.ringsHit}/${s.route.via.length} · Drops ${s.dropsHit}/${s.route.drops.length} · Score ${s.score}`, w / 2, h / 2 - 24, 17, '#bfe9ff', 'center', 600);
  text(ctx, 'The mail must go through — the harbour crew has already', w / 2, h / 2 + 22, 15, '#e6f3ff', 'center', 500);
  text(ctx, 'patched a spare Kestrel and loaded fresh parcels.', w / 2, h / 2 + 46, 15, '#e6f3ff', 'center', 500);
  text(ctx, 'Press ENTER / R to fly the leg again · T title', w / 2, h / 2 + 104, 18, '#ffd76a', 'center', 800);
}

// Touch buttons (drawn only on touch devices); rects shared with main.js hit-testing.
export function touchButtons(w, h) {
  const b = 74, m = 18;
  return [
    { id: 'left', label: '◀', x: m, y: h - m - b * 2 - 12, w: b, h: b },
    { id: 'right', label: '▶', x: m + b + 12, y: h - m - b * 2 - 12, w: b, h: b },
    { id: 'up', label: '▲', x: m + b / 2, y: h - m - b * 3 - 24, w: b, h: b },
    { id: 'down', label: '▼', x: m + b / 2, y: h - m - b, w: b, h: b },
    { id: 'thrUp', label: 'THR+', x: w - m - b, y: h - m - b * 3 - 24, w: b, h: b },
    { id: 'thrDown', label: 'THR−', x: w - m - b, y: h - m - b * 2 - 12, w: b, h: b },
    { id: 'drop', label: 'DROP', x: w - m - b * 2 - 12, y: h - m - b, w: b, h: b },
  ];
}
function drawTouch(ctx, w, h) {
  for (const btn of touchButtons(w, h)) {
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 16);
    ctx.fillStyle = 'rgba(10,22,38,0.5)'; ctx.fill();
    ctx.strokeStyle = 'rgba(160,220,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2, 20, '#eaf6ff', 'center', 800);
  }
}

// ---- main render -----------------------------------------------------------------
export function render(ctx, w, h, s, ui, time) {
  const pal = palette(s.timeOfDay);
  const cam = makeCamera(s, w, h);
  ctx.save();
  if (s.shake > 0.02) {
    ctx.translate((Math.sin(time * 47) * 7 + Math.sin(time * 31) * 5) * s.shake,
      (Math.cos(time * 53) * 6) * s.shake);
  }
  // Roll the whole world gently around the aircraft.
  ctx.translate(w / 2, h * 0.58); ctx.rotate(s.roll * 0.34); ctx.translate(-w / 2, -h * 0.58);
  drawSky(ctx, w, h, s, pal, cam);
  drawClouds(ctx, w, s, cam, time);
  drawSea(ctx, w, h, s, pal, cam, time);
  const islandsByDist = ISLANDS.map((isl, idx) => ({ isl, idx, d: Math.hypot(isl.x - s.x, isl.z - s.z) }))
    .sort((a, b) => b.d - a.d);
  for (const { isl, idx } of islandsByDist) drawIsland(ctx, w, h, s, pal, cam, isl, idx, time);
  for (const rw of Object.values(RUNWAYS)) drawRunway(ctx, s, cam, rw, time);
  for (const cell of s.storms) drawStorm(ctx, w, h, s, cam, cell, time);
  drawThermals(ctx, s, cam, time);
  drawObjectives(ctx, w, h, s, cam, time);
  if (ui.camera !== 'cockpit' || ui.screen === 'title') drawPlane(ctx, w, h, s, cam, time);
  ctx.restore();
  // Storm rain streaks + vignette (screen space).
  if (s.inStorm) {
    ctx.strokeStyle = 'rgba(200,225,255,0.4)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 173 + time * 900) % (w + 120)) - 60;
      const y = ((i * 291 + time * 1400) % (h + 80)) - 40;
      ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26);
    }
    ctx.stroke();
  }
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,10,22,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  // Sea fog (Leg 5): thickens toward the horizon, thins overhead.
  if (s.fog > 0) {
    const fg = ctx.createLinearGradient(0, h * 0.18, 0, h);
    fg.addColorStop(0, `rgba(214,228,236,${s.fog * 0.34})`);
    fg.addColorStop(0.55, `rgba(214,228,236,${s.fog * 0.52})`);
    fg.addColorStop(1, `rgba(200,218,230,${s.fog * 0.3})`);
    ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h);
  }

  if (ui.camera === 'cockpit' && ui.screen !== 'title') drawCockpit(ctx, w, h, s, time);
  if (ui.screen !== 'title') drawHud(ctx, w, h, s, ui, time);
  if (ui.touch && ui.screen === 'playing') drawTouch(ctx, w, h);
  if (ui.screen === 'title') drawTitle(ctx, w, h, s, ui, time);
  else if (ui.screen === 'help') drawHelp(ctx, w, h);
  else if (ui.screen === 'paused') {
    dim(ctx, w, h, 0.5);
    text(ctx, '⏸  PAUSED', w / 2, h / 2 - 30, 44, '#ffffff', 'center', 900);
    text(ctx, 'P / Esc resume · R restart leg · T title', w / 2, h / 2 + 26, 18, '#bfe9ff', 'center', 700);
  } else if (ui.screen === 'grade') drawGrade(ctx, w, h, s, ui);
  else if (ui.screen === 'crashed') drawCrashed(ctx, w, h, s);
}
