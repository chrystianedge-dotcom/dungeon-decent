// Lightweight ES-module bridge for patch-gg/pixelfx (MIT)
// Renders curated pixel-art VFX + authentic Sprite Fusion Fireflies & Day/Night PixelFX lighting
// onto an offscreen 2x pixel-art buffer with additive glow.
import {
  createFrame,
  clearFrame,
  createFx,
  composite,
  painterFor,
  fit,
  rand,
  mix,
  TAU,
  WHITE,
  loopNoise
} from "./vendor/pixelfx/core/index.js";

import * as doubleSlash from "./vendor/pixelfx/fx/melee/double-slash.js";
import * as heavyCleave from "./vendor/pixelfx/fx/melee/heavy-cleave.js";
import * as hammerSmash from "./vendor/pixelfx/fx/melee/hammer-smash.js";
import * as groundSlam from "./vendor/pixelfx/fx/impacts/ground-slam.js";
import * as critHit from "./vendor/pixelfx/fx/impacts/crit-hit.js";
import * as bluntHit from "./vendor/pixelfx/fx/impacts/blunt-hit.js";
import * as shieldBlock from "./vendor/pixelfx/fx/impacts/shield-block.js";
import * as hitSpark from "./vendor/pixelfx/fx/impacts/hit-spark.js";
import * as frostNova from "./vendor/pixelfx/fx/ice/frost-nova.js";
import * as lightningStrike from "./vendor/pixelfx/fx/lightning/lightning-strike.js";
import * as fireRing from "./vendor/pixelfx/fx/fire/fire-ring.js";
import * as arcaneOrb from "./vendor/pixelfx/fx/arcane/arcane-orb.js";
import * as magicCircleCast from "./vendor/pixelfx/fx/arcane/magic-circle-cast.js";
import * as heal from "./vendor/pixelfx/fx/holy/heal.js";
import * as coinDrop from "./vendor/pixelfx/fx/spawn/coin-drop.js";
import * as poof from "./vendor/pixelfx/fx/spawn/poof.js";
import * as chestOpen from "./vendor/pixelfx/fx/pickups/chest-open.js";
import * as darkExplosion from "./vendor/pixelfx/fx/shadow/dark-explosion.js";
import * as fireflies from "./vendor/pixelfx/fx/weather/fireflies.js";

const REGISTRY = {
  "double-slash": doubleSlash,
  "heavy-cleave": heavyCleave,
  "hammer-smash": hammerSmash,
  "ground-slam": groundSlam,
  "crit-hit": critHit,
  "blunt-hit": bluntHit,
  "shield-block": shieldBlock,
  "hit-spark": hitSpark,
  "frost-nova": frostNova,
  "lightning-strike": lightningStrike,
  "fire-ring": fireRing,
  "arcane-orb": arcaneOrb,
  "magic-circle-cast": magicCircleCast,
  "heal": heal,
  "coin-drop": coinDrop,
  "poof": poof,
  "chest-open": chestOpen,
  "dark-explosion": darkExplosion,
  "fireflies": fireflies
};

const SCALE = 0.5; // 2x chunky pixel art buffer matching dynamic VIEW_W x VIEW_H
let W = 400;
let H = 270;
const MAX_ACTIVE = 12;

let frame = createFrame(W, H, 0, 0);
const offCanvas = document.createElement("canvas");
offCanvas.width = W;
offCanvas.height = H;
const offCtx = offCanvas.getContext("2d");
let imgData = offCtx.createImageData(W, H);

// Pre-fitted authentic Sprite Fusion firefly & Day/Night PixelFX palettes
const FIREFLY_PAL = fit(["#2a3a10", "#5a7a1a", "#9ad02a", "#d6ff5a", "#f4ffb8", "#ffffff"], 6);
const DAWN_RAY_PAL = fit(["#fb7185", "#fda4af", "#fde68a", "#fff1f2"], 4);
const DAY_RAY_PAL = fit(["#facc15", "#fde047", "#fef9c3", "#ffffff"], 4);
const DUSK_RAY_PAL = fit(["#ea580c", "#fb923c", "#fdba74", "#fef08a"], 4);
const NIGHT_MOON_PAL = fit(["#1e3a8a", "#3b82f6", "#93c5fd", "#dbeafe"], 4);
const TORCH_PAL = fit(["#c2410c", "#f97316", "#fbbf24", "#fef3c7"], 4);
const PORTAL_PAL = fit(["#5b21b6", "#8b5cf6", "#c084fc", "#f3e8ff"], 4);
const COOL_ORB_PAL = fit(["#0284c7", "#38bdf8", "#7dd3fc", "#e0f2fe"], 4);

const LOOP_D = 12;
const cycAng = (t, n, ph = 0) => (TAU * n * t) / LOOP_D + ph;

let sceneState = null;

function ensureBufferSize(viewW, viewH) {
  const nw = Math.max(160, Math.round((viewW || 800) * SCALE));
  const nh = Math.max(160, Math.round((viewH || 540) * SCALE));
  if (nw === W && nh === H) return;
  W = nw;
  H = nh;
  frame = createFrame(W, H, 0, 0);
  offCanvas.width = W;
  offCanvas.height = H;
  imgData = offCtx.createImageData(W, H);
}

const active = [];
let ambient = null;
let ambientName = null;

function spawn(name, worldX, worldY, opts = {}) {
  const mod = REGISTRY[name];
  if (!mod) return false;
  if (active.length >= MAX_ACTIVE) active.shift();
  try {
    const inst = createFx(mod, {
      fade: 0.68,
      light: 0.56,
      ...opts,
      x: Math.round(worldX * SCALE),
      y: Math.round(worldY * SCALE)
    });
    active.push(inst);
    return true;
  } catch (_) {
    return false;
  }
}

function setAmbient(name, worldX, worldY, opts = {}) {
  if (ambientName === name) return;
  ambientName = name;
  if (!name || !REGISTRY[name]) {
    ambient = null;
    return;
  }
  try {
    ambient = createFx(REGISTRY[name], {
      light: 0.9,
      ...opts,
      x: Math.round(worldX * SCALE),
      y: Math.round(worldY * SCALE)
    });
  } catch (_) {
    ambient = null;
  }
}

function setSceneState(next) {
  sceneState = next || null;
}

function clear() {
  active.length = 0;
}

function update(dt) {
  const step = Math.min(0.05, Math.max(0, dt || 0));
  if (ambient) {
    try { ambient.update(step); } catch (_) { ambient = null; }
  }
  for (let i = active.length - 1; i >= 0; i--) {
    try {
      active[i].update(step);
      if (active[i].done()) active.splice(i, 1);
    } catch (_) {
      active.splice(i, 1);
    }
  }
}

// Authentic Sprite Fusion firefly path & double-flash rhythm mapped across the entire room (rw x rh)
function computeFirefly(seed, i, t, rw, rh) {
  const R = (n) => rand(seed, i, n);
  const depth = i < 14 ? 0 : i < 25 ? 1 : 2;
  const k = [0.55, 0.82, 1.0][depth];
  const padX = 18;
  const padY = 16;
  const cx = padX + R(1) * Math.max(24, rw - padX * 2);
  const cy = padY + R(2) * Math.max(24, rh - padY * 2);
  const ax = (11 + R(3) * 22) * k;
  const ay = (7 + R(4) * 14) * k;
  const n1 = 1 + Math.floor(R(5) * 2);
  const n2 = 1 + Math.floor(R(6) * 3);
  const pos = (tt) => [
    Math.max(6, Math.min(rw - 6, cx + ax * Math.sin(cycAng(tt, n1, R(7) * TAU)) + 9 * k * loopNoise(tt / LOOP_D, 1.5, i * 3))),
    Math.max(6, Math.min(rh - 6, cy + ay * Math.sin(cycAng(tt, n2, R(8) * TAU)) + 6 * k * loopNoise(tt / LOOP_D, 1.5, i * 3 + 1)))
  ];
  const per = LOOP_D / (3 + Math.floor(R(9) * 4));
  const u = (((t / per + R(10)) % 1) + 1) % 1;
  const two = R(11) < 0.38;
  const pulse = (v) => (v < 0.06 ? v / 0.06 : v < 0.14 ? 1 : v < 0.42 ? 1 - (v - 0.14) / 0.28 : 0);
  const glow = Math.max(pulse(u), two ? pulse(((u - 0.22) % 1 + 1) % 1) * 0.82 : 0);
  return { pos, depth, glow, R };
}

function drawFireflySprite(q, t, f, C, vis) {
  const [x, y] = f.pos(t);
  const g = f.glow * vis;
  const X = Math.round(x);
  const Y = Math.round(y);
  if (f.depth === 0) {
    if (g < 0.06) return;
    q.dot(X, Y, g > 0.58 ? C[4] : C[3], Math.min(1, g * 1.65));
    q.glow(x, y, 7, C[2], 0.52 * g);
    return;
  }
  // Short Bayer-dithered trail of light where it has just been
  if (g > 0.26) {
    for (let j = 1; j <= 4; j++) {
      const [tx, ty] = f.pos(t - j * 0.05);
      q.dot(tx, ty, C[2], Math.min(1, (g - 0.26) * (1 - j / 5) * 1.35));
    }
  }
  if (f.depth === 1) {
    q.px(X, Y, g > 0.5 ? C[5] : g > 0.14 ? C[3] : C[1]);
    if (g > 0.38) q.px(X, Y + 1, C[2]);
    q.glow(x, y, 11, C[2], 0.56 * g);
    q.glow(x, y, 4, C[4], 0.56 * g);
    return;
  }
  // Depth 2 (close firefly): dark pixel body, 30fps beating wings, glowing tail lantern & peak cross-glint
  if (vis < 0.18 && g < 0.1) return;
  const [nx] = f.pos(t + 0.05);
  const dir = nx >= x ? 1 : -1;
  const beat = Math.floor(t * 30) % 2;
  q.dot(X + dir, Y, C[0], Math.min(1, vis * 1.25));
  q.dot(X + dir * 2, Y, C[0], Math.min(1, vis * 1.25));
  q.dot(X, Y - 1 - beat, mix(C[1], WHITE, 0.42), 0.72 * vis);
  q.dot(X + dir, Y - 1 - beat, mix(C[1], WHITE, 0.42), 0.72 * vis);
  q.dot(X, Y, g > 0.3 ? C[5] : C[1], Math.min(1, vis * 1.3));
  q.dot(X - dir, Y, g > 0.5 ? C[4] : g > 0.15 ? C[3] : C[1], Math.min(1, vis * 1.3));
  if (g > 0.58) q.dot(X - dir, Y + 1, C[3], Math.min(1, g * 1.2));
  if (g > 0.68) {
    for (const [dx, dy] of [[0, -2], [0, 2], [-2, 0], [2, 0]]) {
      q.dot(X - dir + dx, Y + dy, C[3], Math.min(1, (g - 0.68) * 3.1));
    }
  }
  q.glow(x, y, 26, C[2], 0.50 * g);
  q.glow(x, y, 10, C[4], 0.56 * g);
  q.glow(x, y, 4, C[5], 0.58 * g);
}

function drawDayNightScene(frameObj, st) {
  if (!st || !st.cycle) return false;
  const cyc = st.cycle;
  const rx = Math.round((st.roomOx || 0) * SCALE);
  const ry = Math.round((st.roomOy || 0) * SCALE);
  const rw = Math.max(80, Math.round((st.roomW || 540) * SCALE));
  const rh = Math.max(80, Math.round((st.roomH || 380) * SCALE));
  const t = st.simTime || 0;

  const p = painterFor(frameObj);
  p.place(rx, ry, false, 0);
  p.fade = 1;
  p.lightK = 1;

  let drewAny = false;
  const dawnF = cyc.dawnFactor || 0;
  const dayF = cyc.dayFactor || 0;
  const duskF = cyc.duskFactor || 0;
  const nightF = cyc.nightFactor || 0;
  const isTown = st.area === "town";

  // 1. PixelFX Volumetric Sunbeams & Bayer-dithered Golden/Rosy/Amber Sun-Motes (Dawn -> Day -> Dusk)
  const sunStrength = isTown ? Math.min(1, dayF * 0.95 + dawnF * 0.80 + duskF * 0.85) : 0;
  if (sunStrength > 0.04) {
    drewAny = true;
    const totalSunW = (dawnF + dayF + duskF) || 1;
    let rayCore = DAY_RAY_PAL[2];
    let rayWarm = DAY_RAY_PAL[0];
    if (dawnF >= dayF && dawnF >= duskF) {
      const k = dayF / Math.max(0.01, dawnF + dayF);
      rayCore = mix(DAWN_RAY_PAL[2], DAY_RAY_PAL[2], k);
      rayWarm = mix(DAWN_RAY_PAL[0], DAY_RAY_PAL[0], k);
    } else if (duskF >= dayF) {
      const k = duskF / Math.max(0.01, duskF + dayF);
      rayCore = mix(DAY_RAY_PAL[2], DUSK_RAY_PAL[2], k);
      rayWarm = mix(DAY_RAY_PAL[0], DUSK_RAY_PAL[0], k);
    } else if (dawnF > 0.05 || duskF > 0.05) {
      rayCore = mix(rayCore, dawnF > duskF ? DAWN_RAY_PAL[2] : DUSK_RAY_PAL[2], (Math.max(dawnF, duskF) / totalSunW) * 0.65);
      rayWarm = mix(rayWarm, dawnF > duskF ? DAWN_RAY_PAL[0] : DUSK_RAY_PAL[0], (Math.max(dawnF, duskF) / totalSunW) * 0.65);
    }

    // Diagonal sun tilt shifts subtly from Dawn (east-angled) -> Noon -> Dusk (west-long)
    const tilt = 42 + duskF * 24 - dawnF * 12;
    const rayCount = 3;
    for (let i = 0; i < rayCount; i++) {
      const drift = Math.sin(t * 0.28 + i * 2.1) * 14;
      const x0 = Math.round(rw * (0.16 + i * 0.31) + drift);
      const pulse = 0.72 + 0.28 * Math.sin(t * 0.65 + i * 1.9);
      const beamR = 16 + (i % 2) * 5;
      p.glowLine(x0, 2, Math.min(rw - 4, x0 + tilt), Math.round(rh * 0.86), beamR, rayWarm, 0.13 * sunStrength * pulse);
      p.glowLine(x0 + 2, 2, Math.min(rw - 4, x0 + tilt * 0.88), Math.round(rh * 0.72), Math.round(beamR * 0.45), rayCore, 0.10 * sunStrength * pulse);
    }

    // Floating sunlit pollen / golden dust motes rendered with PixelFX ordered Bayer dithering
    const moteSeed = st.townRoom === "forge" ? 19 : st.townRoom === "market" ? 13 : st.townRoom === "train" ? 11 : 7;
    for (let i = 0; i < 18; i++) {
      const R = (n) => rand(moteSeed, i, n);
      const mx = 14 + ((R(1) * (rw - 28) + t * (3.5 + R(2) * 4.5)) % Math.max(20, rw - 28));
      const my = 14 + R(3) * (rh - 28) + Math.sin(t * (0.9 + R(4)) + i) * 6;
      const shimmer = Math.max(0, Math.sin(t * (1.8 + R(5) * 1.6) + R(6) * TAU));
      const a = sunStrength * shimmer;
      if (a > 0.12) {
        p.dot(Math.round(mx), Math.round(my), shimmer > 0.75 ? WHITE : rayCore, Math.min(0.95, a * 0.9));
        p.glow(mx, my, 5, rayWarm, 0.22 * a);
      }
    }
  }

  // 2. PixelFX Dynamic Additive Light Pools for Town Lanterns, Windows, Campfire, Forge & Dungeon Torches
  const nightLampK = Math.min(1.25, 0.32 + nightF * 0.88 + duskF * 0.55 + dawnF * 0.25);
  const flick = (spd, ph) => 0.86 + 0.14 * Math.sin(t * spd + ph) + 0.06 * Math.sin(t * (spd * 2.3) + ph * 1.7);

  if (isTown) {
    drewAny = true;
    const tr = st.townRoom || "plaza";
    if (tr === "plaza") {
      // Arcane Portal & Runic Dais glow
      const px = (st.portalX || 270) * SCALE;
      const py = (st.portalY || 175) * SCALE;
      p.glow(px, py, Math.round(38 * (0.85 + nightF * 0.32)), PORTAL_PAL[1], 0.34 * flick(3.4, 0.5));
      p.glow(px, py, 14, PORTAL_PAL[3], 0.28 * flick(5.1, 1.2));
      // 4 Wrought-Iron Plaza Street Lamps (warm additive golden pools)
      const lampPosts = [
        [152 * SCALE, 86 * SCALE, 0.4],
        [388 * SCALE, 86 * SCALE, 1.7],
        [152 * SCALE, 232 * SCALE, 2.3],
        [388 * SCALE, 232 * SCALE, 3.1]
      ];
      for (const [lx, ly, ph] of lampPosts) {
        p.glow(lx, ly, Math.round(32 * nightLampK), TORCH_PAL[1], 0.30 * nightLampK * flick(6.4, ph));
        p.glow(lx, ly, 10, TORCH_PAL[3], 0.28 * nightLampK * flick(9.5, ph));
      }
      // North exit stone gate lanterns ignite warmly at Dusk/Night
      const gateK = Math.max(0.18, nightF + duskF * 0.65 + dawnF * 0.25);
      for (const [tx, ty, ph] of [[224 * SCALE, 22 * SCALE, 0.7], [316 * SCALE, 22 * SCALE, 2.4]]) {
        p.glow(tx, ty, 22, TORCH_PAL[1], 0.28 * gateK * flick(7.8, ph));
        p.glow(tx, ty, 7, TORCH_PAL[3], 0.26 * gateK * flick(11.2, ph));
      }
    } else if (tr === "market") {
      const winK = Math.max(0.15, nightF + duskF * 0.6);
      p.glow(155 * SCALE, 138 * SCALE, 32, TORCH_PAL[1], 0.26 * nightLampK * flick(5.5, 0.4));
      p.glow(385 * SCALE, 138 * SCALE, 32, COOL_ORB_PAL[1], 0.24 * nightLampK * flick(5.0, 1.9));
      if (winK > 0.18) {
        p.glow(155 * SCALE, 78 * SCALE, 26, TORCH_PAL[2], 0.30 * winK * flick(3.0, 0.9));
        p.glow(385 * SCALE, 78 * SCALE, 26, TORCH_PAL[2], 0.30 * winK * flick(3.2, 2.1));
      }
    } else if (tr === "forge") {
      p.glow(192 * SCALE, 194 * SCALE, Math.round(44 * nightLampK), TORCH_PAL[0], 0.38 * nightLampK * flick(9.2, 0.3));
      p.glow(192 * SCALE, 194 * SCALE, 16, TORCH_PAL[2], 0.34 * nightLampK * flick(13.0, 1.1));
      p.glow(270 * SCALE, 195 * SCALE, 26, TORCH_PAL[2], 0.22 * nightLampK * flick(5.5, 2.0));
      // Rising PixelFX forge embers
      for (let i = 0; i < 8; i++) {
        const R = (n) => rand(31, i, n);
        const u = ((t * (0.45 + R(1) * 0.4) + R(2)) % 1);
        const ex = 192 * SCALE + (R(3) - 0.5) * 20 + Math.sin(t * 3 + i) * 3;
        const ey = 196 * SCALE - u * 38;
        const ea = (1 - u) * 0.9;
        p.dot(Math.round(ex), Math.round(ey), u < 0.35 ? TORCH_PAL[3] : TORCH_PAL[1], ea);
        p.glow(ex, ey, 4, TORCH_PAL[1], 0.25 * ea);
      }
    } else if (tr === "train") {
      p.glow(260 * SCALE, 115 * SCALE, 34, TORCH_PAL[2], 0.22 * nightLampK * flick(4.2, 0.6));
      p.glow(165 * SCALE, 195 * SCALE, 22, TORCH_PAL[1], 0.16 * nightLampK);
      p.glow(355 * SCALE, 195 * SCALE, 22, COOL_ORB_PAL[1], 0.16 * nightLampK);
    }

    // Soft silver-blue PixelFX moonbeams at deep Night
    if (nightF > 0.15) {
      for (let i = 0; i < 2; i++) {
        const mx0 = Math.round(rw * (0.24 + i * 0.44) + Math.sin(t * 0.18 + i * 2.5) * 10);
        p.glowLine(mx0, 4, Math.max(6, mx0 - 26), Math.round(rh * 0.78), 15, NIGHT_MOON_PAL[1], 0.09 * nightF);
      }
    }
  } else {
    // Dungeon PixelFX wall torch & treasure chest additive glow
    drewAny = true;
    p.glow(150 * SCALE, 40 * SCALE, 32, TORCH_PAL[1], 0.26 * flick(8.2, 0.4));
    p.glow(rw - 150 * SCALE, 40 * SCALE, 32, TORCH_PAL[1], 0.26 * flick(8.2, 2.1));
    if (st.chestX && st.chestY) {
      p.glow(st.chestX * SCALE, st.chestY * SCALE, 28, DAY_RAY_PAL[0], 0.30 * flick(4.5, 1.0));
    }
  }

  // 3. Authentic Sprite Fusion Pixel-Art Fireflies across the Town at Night & late Dusk!
  // (Rendered directly into PixelFX frame.color + frame.light — NO sky rectangle, NO grass blades!)
  const fireflyVis = isTown ? Math.max(0, Math.min(1, nightF + duskF * 0.28 + dawnF * 0.12)) : 0;
  if (fireflyVis > 0.04) {
    drewAny = true;
    const roomSeed = st.townRoom === "forge" ? 5 : st.townRoom === "market" ? 4 : st.townRoom === "train" ? 3 : 2;
    const count = 34;
    const flies = [];
    for (let i = 0; i < count; i++) {
      flies.push(computeFirefly(roomSeed, i, t, rw, rh));
    }
    for (let i = 0; i < count; i++) {
      if (flies[i].depth < 2) drawFireflySprite(p, t, flies[i], FIREFLY_PAL, fireflyVis);
    }
    for (let i = 0; i < count; i++) {
      if (flies[i].depth === 2) drawFireflySprite(p, t, flies[i], FIREFLY_PAL, fireflyVis);
    }
  }

  return drewAny;
}

function draw(ctx, viewW = 800, viewH = 540) {
  ensureBufferSize(viewW, viewH);
  const hasScene = !!(sceneState && sceneState.enabled !== false);
  if (!hasScene && !ambient && active.length === 0) return;
  clearFrame(frame);
  let drewScene = false;
  if (hasScene) {
    try { drewScene = drawDayNightScene(frame, sceneState); } catch (_) {}
  }
  if (ambient) {
    try { ambient.draw(frame); } catch (_) {}
  }
  for (let i = 0; i < active.length; i++) {
    try { active[i].draw(frame); } catch (_) {}
  }
  if (!drewScene && !ambient && active.length === 0) return;
  composite(frame, imgData.data, null, 1.0);
  offCtx.putImageData(imgData, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.88;
  ctx.drawImage(offCanvas, 0, 0, viewW, viewH);
  ctx.restore();
}

window.PixelFX = {
  spawn,
  setAmbient,
  setSceneState,
  clear,
  update,
  draw,
  has: (name) => !!REGISTRY[name],
  names: () => Object.keys(REGISTRY),
  ready: true
};
