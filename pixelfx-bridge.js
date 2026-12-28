// Lightweight ES-module bridge for patch-gg/pixelfx (MIT)
// Renders curated pixel-art VFX onto an offscreen 2x pixel-art buffer with additive glow.
import { createFrame, clearFrame, createFx, composite } from "./vendor/pixelfx/core/index.js";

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
      light: 0.72,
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

function draw(ctx, viewW = 800, viewH = 540) {
  ensureBufferSize(viewW, viewH);
  if (!ambient && active.length === 0) return;
  clearFrame(frame);
  if (ambient) {
    try { ambient.draw(frame); } catch (_) {}
  }
  for (let i = 0; i < active.length; i++) {
    try { active[i].draw(frame); } catch (_) {}
  }
  composite(frame, imgData.data, null, 1.0);
  offCtx.putImageData(imgData, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.52;
  ctx.drawImage(offCanvas, 0, 0, viewW, viewH);
  ctx.restore();
}

window.PixelFX = {
  spawn,
  setAmbient,
  clear,
  update,
  draw,
  has: (name) => !!REGISTRY[name],
  names: () => Object.keys(REGISTRY),
  ready: true
};
