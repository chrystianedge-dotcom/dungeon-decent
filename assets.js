// Sprite sheet loader and pixel-art renderer
// Primary Hero & Slime character animations: OboroPixel "Characters Animations Asset Pack" (96x96 No_Shadows sheets)
// with cached offscreen pixel-palette swaps for Archer & Mage classes + 1-2 frame Pure White Hit-Flash & Tilt!
(function () {
  const OX = "assets/0x72/0x72_DungeonTilesetII_v1.7/frames/";
  const fSeq = (prefix, count = 4) => Array.from({ length: count }, (_, i) => `${OX}${prefix}_f${i}.png`);

  const SD_NPC = "assets/superdark_npcs/Fantasy RPG NPCs - Individuel Frames/";
  const sdIdle = (folder, prefix) => [1, 2, 3, 4].map((i) => `${SD_NPC}${folder}/${prefix}_Idle_${i}.png`);

  const OBORO_HERO = "assets/hero/no_shadow/Human_Soldier_Sword_Shield";
  const OBORO_SLIME = "assets/slime/no_shadow/Monster_Slime";

  function makeOboroHeroAnims(paletteSwap) {
    return {
      idle:    { src: `${OBORO_HERO}_Idle-Sheet.png`,    frames: 6,  fps: 9,  w: 96, h: 96, row: 0, scaleAdj: 1.72, pivotRatio: 0.60, paletteSwap },
      walk:    { src: `${OBORO_HERO}_Walk-Sheet.png`,    frames: 8,  fps: 13, w: 96, h: 96, row: 0, scaleAdj: 1.72, pivotRatio: 0.60, paletteSwap },
      attack1: { src: `${OBORO_HERO}_Attack1-Sheet.png`, frames: 8,  fps: 20, w: 96, h: 96, row: 0, scaleAdj: 1.72, pivotRatio: 0.60, paletteSwap },
      attack2: { src: `${OBORO_HERO}_Attack2-Sheet.png`, frames: 8,  fps: 20, w: 96, h: 96, row: 0, scaleAdj: 1.72, pivotRatio: 0.60, paletteSwap },
      block:   { src: `${OBORO_HERO}_Block-Sheet.png`,   frames: 6,  fps: 12, w: 96, h: 96, row: 0, scaleAdj: 1.72, pivotRatio: 0.60, paletteSwap },
      hurt:    { src: `${OBORO_HERO}_Hurt-Sheet.png`,    frames: 4,  fps: 14, w: 96, h: 96, row: 0, scaleAdj: 1.72, pivotRatio: 0.60, paletteSwap },
      death:   { src: `${OBORO_HERO}_Death-Sheet.png`,   frames: 10, fps: 11, w: 96, h: 96, row: 0, scaleAdj: 1.72, pivotRatio: 0.60, paletteSwap }
    };
  }

  // Exact OboroPixel pixel-art palette remaps (keeps skin #F4CCA1/#EEA160 and outline #302C2E crisp!)
  const ARCHER_PALETTE_MAP = {
    "9badb7": [134, 214, 126], // hood/tunic highlight (emerald ranger)
    "6f828d": [68, 148, 82],   // hood/tunic mid
    "425c6b": [38, 92, 54],    // hood/tunic shadow
    "564064": [146, 98, 52],   // leather quiver/buckler mid
    "39314b": [92, 58, 30],    // leather shadow
    "dff6f5": [238, 248, 198]  // blade/feather gleam
  };

  const MAGE_PALETTE_MAP = {
    "9badb7": [192, 132, 252], // arcane hood/robe highlight (violet)
    "6f828d": [126, 58, 212],  // arcane robe mid
    "425c6b": [76, 29, 149],   // arcane robe shadow
    "564064": [56, 189, 248],  // crystal tome/orb mid
    "39314b": [3, 105, 161],   // crystal shadow
    "dff6f5": [254, 240, 138]  // golden rune gleam
  };

  const manifest = {
    hero_warrior: {
      size: 96,
      anims: makeOboroHeroAnims(null)
    },
    hero_archer: {
      size: 96,
      anims: makeOboroHeroAnims("archer")
    },
    hero_mage: {
      size: 96,
      anims: makeOboroHeroAnims("mage")
    },
    slime: {
      size: 96,
      anims: {
        idle:   { src: `${OBORO_SLIME}_Idle-Sheet.png`,    frames: 6,  fps: 8,  w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 },
        walk:   { src: `${OBORO_SLIME}_Walk-Sheet.png`,    frames: 8,  fps: 12, w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 },
        attack: { src: `${OBORO_SLIME}_Attack1-Sheet.png`, frames: 8,  fps: 15, w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 },
        hurt:   { src: `${OBORO_SLIME}_Hurt-Sheet.png`,    frames: 4,  fps: 14, w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 },
        death:  { src: `${OBORO_SLIME}_Death-Sheet.png`,   frames: 10, fps: 11, w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 }
      }
    },
    blood_monster: {
      size: 24,
      anims: {
        idle: { srcs: fSeq("chort_idle_anim", 4), fps: 8, scaleAdj: 1.55 },
        walk: { srcs: fSeq("chort_run_anim", 4), fps: 11, scaleAdj: 1.55 },
        attack: { srcs: fSeq("chort_run_anim", 4), fps: 15, scaleAdj: 1.55 },
        hurt: { srcs: fSeq("chort_idle_anim", 4), fps: 12, scaleAdj: 1.55 },
        death: { srcs: fSeq("chort_idle_anim", 4), fps: 8, scaleAdj: 1.55 }
      }
    },
    demon: {
      size: 36,
      anims: {
        idle: { srcs: fSeq("big_demon_idle_anim", 4), fps: 8, scaleAdj: 1.55 },
        walk: { srcs: fSeq("big_demon_run_anim", 4), fps: 11, scaleAdj: 1.55 },
        attack: { srcs: fSeq("big_demon_run_anim", 4), fps: 14, scaleAdj: 1.55 },
        attack2: { srcs: fSeq("big_demon_run_anim", 4), fps: 14, scaleAdj: 1.55 },
        hurt: { srcs: fSeq("big_demon_idle_anim", 4), fps: 12, scaleAdj: 1.55 },
        death: { srcs: fSeq("big_demon_idle_anim", 4), fps: 8, scaleAdj: 1.55 }
      }
    },
    orc: {
      size: 24,
      anims: {
        idle: { srcs: fSeq("orc_warrior_idle_anim", 4), fps: 8, scaleAdj: 1.55 },
        walk: { srcs: fSeq("orc_warrior_run_anim", 4), fps: 11, scaleAdj: 1.55 },
        attack: { srcs: fSeq("orc_warrior_run_anim", 4), fps: 14, scaleAdj: 1.55 },
        hurt: { srcs: fSeq("orc_warrior_idle_anim", 4), fps: 12, scaleAdj: 1.55 },
        death: { srcs: fSeq("orc_warrior_idle_anim", 4), fps: 8, scaleAdj: 1.55 }
      }
    },
    skeleton: {
      size: 16,
      anims: {
        idle: { srcs: fSeq("skelet_idle_anim", 4), fps: 7, scaleAdj: 1.65 },
        walk: { srcs: fSeq("skelet_run_anim", 4), fps: 10, scaleAdj: 1.65 },
        attack: { srcs: fSeq("skelet_run_anim", 4), fps: 14, scaleAdj: 1.65 },
        hurt: { srcs: fSeq("skelet_idle_anim", 4), fps: 12, scaleAdj: 1.65 },
        death: { srcs: fSeq("skelet_idle_anim", 4), fps: 8, scaleAdj: 1.65 }
      }
    },
    skeleton_mage: {
      size: 24,
      anims: {
        idle: { srcs: fSeq("necromancer_anim", 4), fps: 7, scaleAdj: 1.55 },
        walk: { srcs: fSeq("necromancer_anim", 4), fps: 10, scaleAdj: 1.55 },
        attack: { srcs: fSeq("necromancer_anim", 4), fps: 14, scaleAdj: 1.55 },
        hurt: { srcs: fSeq("necromancer_anim", 4), fps: 12, scaleAdj: 1.55 },
        death: { srcs: fSeq("necromancer_anim", 4), fps: 8, scaleAdj: 1.55 }
      }
    },
    npc1: {
      size: 32,
      anims: { idle: { srcs: sdIdle("Knight - Standard", "Knight"), fps: 6, scaleAdj: 1.15 } }
    },
    npc2: {
      size: 32,
      anims: { idle: { srcs: sdIdle("Alchemist", "Alchemist"), fps: 6, scaleAdj: 1.15 } }
    },
    npc3: {
      size: 32,
      anims: { idle: { srcs: sdIdle("Merchant", "Merchant"), fps: 6, scaleAdj: 1.15 } }
    },
    npc4: {
      size: 32,
      anims: { idle: { srcs: sdIdle("Archer", "Archer"), fps: 6, scaleAdj: 1.15 } }
    },
    npc5: {
      size: 32,
      anims: { idle: { srcs: sdIdle("Blacksmith", "Blacksmith"), fps: 6, scaleAdj: 1.15 } }
    }
  };
  manifest.hero = manifest.hero_warrior;

  const loaded = { items: null, entities: {} };
  const sharedImgPool = {};
  let totalToLoad = 0;
  let loadedCount = 0;

  function loadImg(src, onDone, track = true) {
    if (sharedImgPool[src]) return sharedImgPool[src];
    if (track) totalToLoad++;
    const img = new Image();
    img.onload = () => { if (track) loadedCount++; if (onDone) onDone(img); };
    img.onerror = () => { if (track) loadedCount++; if (onDone) onDone(null); };
    img.src = src;
    sharedImgPool[src] = img;
    return img;
  }

  for (const key of Object.keys(manifest)) {
    const spec = manifest[key];
    loaded.entities[key] = { size: spec.size, anims: {} };
    for (const animKey of Object.keys(spec.anims)) {
      const a = spec.anims[animKey];
      if (a.srcs) {
        loaded.entities[key].anims[animKey] = {
          frames: a.srcs.length,
          fps: a.fps,
          scaleAdj: a.scaleAdj || 1,
          framesArr: a.srcs.map((s) => loadImg(s, () => {}))
        };
      } else {
        loaded.entities[key].anims[animKey] = {
          frames: a.frames,
          fps: a.fps,
          w: a.w || spec.size,
          h: a.h || spec.size,
          row: a.row || 0,
          scaleAdj: a.scaleAdj || 1,
          pivotRatio: a.pivotRatio || 0.62,
          paletteSwap: a.paletteSwap || null,
          srcKey: a.src,
          img: loadImg(a.src, () => {})
        };
      }
    }
  }

  loaded.items = loadImg("assets/items_sheet.png", () => {});
  loaded.equip = loadImg("assets/equip_sheet.png", () => {});
  loaded.arrow = loadImg(`${OX}weapon_arrow.png`, () => {});
  loaded.gloves = [0, 1, 2, 3].map((i) => loadImg(`assets/gloves_v2/gloves_${i}.png`, () => {}));
  loaded.uniqueIcons = {};
  function getUniqueImg(src) {
    if (!loaded.uniqueIcons[src]) {
      loaded.uniqueIcons[src] = loadImg(src, () => {}, false);
    }
    return loaded.uniqueIcons[src];
  }

  // Offscreen cache for OboroPixel class palette variants & pure-white 1-2 frame Hit-Flash silhouettes
  const _recolorCache = new Map();
  const _whiteFlashCanvas = document.createElement("canvas");
  _whiteFlashCanvas.width = 128;
  _whiteFlashCanvas.height = 128;
  const _whiteFlashCtx = _whiteFlashCanvas.getContext("2d");

  function getRecoloredSheet(img, srcKey, swapName) {
    if (!swapName || !img || !img.complete || img.naturalWidth === 0) return img;
    const cacheKey = `${srcKey}|${swapName}`;
    if (_recolorCache.has(cacheKey)) return _recolorCache.get(cacheKey);
    const map = swapName === "archer" ? ARCHER_PALETTE_MAP : swapName === "mage" ? MAGE_PALETTE_MAP : null;
    if (!map) return img;
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const cg = c.getContext("2d");
    cg.imageSmoothingEnabled = false;
    cg.drawImage(img, 0, 0);
    try {
      const id = cg.getImageData(0, 0, c.width, c.height);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        const hex = ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).padStart(6, "0");
        const rep = map[hex];
        if (rep) {
          d[i] = rep[0];
          d[i + 1] = rep[1];
          d[i + 2] = rep[2];
        }
      }
      cg.putImageData(id, 0, 0);
      _recolorCache.set(cacheKey, c);
      return c;
    } catch (_) {
      return img;
    }
  }

  function drawWithHitFlash(ctx, sourceImg, sx, sy, sw, sh, dx, dy, dw, dh, tint) {
    if (tint === "hitflash") {
      // Crisp 1-2 frame pure white pixel-art flash (zero expensive CSS filter blur!)
      const rw = Math.max(1, Math.ceil(sw));
      const rh = Math.max(1, Math.ceil(sh));
      if (_whiteFlashCanvas.width < rw || _whiteFlashCanvas.height < rh) {
        _whiteFlashCanvas.width = Math.max(128, rw);
        _whiteFlashCanvas.height = Math.max(128, rh);
      }
      _whiteFlashCtx.clearRect(0, 0, rw, rh);
      _whiteFlashCtx.imageSmoothingEnabled = false;
      _whiteFlashCtx.globalCompositeOperation = "source-over";
      _whiteFlashCtx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, rw, rh);
      _whiteFlashCtx.globalCompositeOperation = "source-in";
      _whiteFlashCtx.fillStyle = "#ffffff";
      _whiteFlashCtx.fillRect(0, 0, rw, rh);
      _whiteFlashCtx.globalCompositeOperation = "source-over";

      ctx.drawImage(sourceImg, sx, sy, sw, sh, dx, dy, dw, dh);
      ctx.save();
      ctx.globalAlpha = 0.86;
      ctx.drawImage(_whiteFlashCanvas, 0, 0, rw, rh, dx, dy, dw, dh);
      ctx.restore();
      return;
    }
    if (tint) ctx.filter = tint;
    ctx.drawImage(sourceImg, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  const VFX_META = {
    "ambient_portal-idle": { fw: 64, fh: 80, cols: 8, count: 24, pivotY: 76 },
    "melee_heavy-cleave": { fw: 96, fh: 80, cols: 8, count: 14, pivotY: 46 },
    "melee_whirlwind-cyclone-slash": { fw: 96, fh: 64, cols: 8, count: 12, pivotY: 34 },
    "melee_shield-bash": { fw: 72, fh: 52, cols: 8, count: 16, pivotY: 28 },
    "holy_shield-bubble": { fw: 72, fh: 88, cols: 8, count: 16, pivotY: 84 },
    "status_berserk": { fw: 56, fh: 64, cols: 8, count: 16, pivotY: 61 },
    "projectiles_arrow-impact": { fw: 64, fh: 32, cols: 8, count: 17, pivotY: 17 },
    "wind_wind-slash-wave": { fw: 84, fh: 64, cols: 8, count: 14, pivotY: 32 },
    "wind_sonic-boom": { fw: 128, fh: 96, cols: 8, count: 16, pivotY: 48 },
    "movement_dodge-roll-whoosh": { fw: 78, fh: 58, cols: 8, count: 10, pivotY: 46 },
    "arcane_arcane-rain": { fw: 128, fh: 118, cols: 8, count: 24, pivotY: 94 },
    "projectiles_arcane-bolt-impact": { fw: 66, fh: 64, cols: 8, count: 15, pivotY: 32 },
    "explosions_arcane-burst": { fw: 72, fh: 72, cols: 8, count: 20, pivotY: 38 },
    "ice_frost-nova": { fw: 120, fh: 76, cols: 8, count: 18, pivotY: 50 },
    "arcane_mana-shield": { fw: 80, fh: 76, cols: 8, count: 20, pivotY: 66 },
    "fire_meteor-strike": { fw: 96, fh: 96, cols: 8, count: 26, pivotY: 82 }
  };
  loaded.vfx = {};
  for (const k of Object.keys(VFX_META)) {
    loaded.vfx[k] = loadImg(`assets/vfx_v2/${k}.png`, () => {});
  }

  window.GameAssets = {
    isReady() {
      return loadedCount >= totalToLoad;
    },
    progress() {
      return totalToLoad > 0 ? loadedCount / totalToLoad : 1;
    },
    drawArrow(ctx, x, y, angle) {
      const img = loaded.arrow;
      if (!img || !img.complete || img.naturalWidth === 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle + Math.PI / 2);
      ctx.drawImage(img, -5, -14, 10, 28);
      ctx.restore();
    },
    drawSprite(ctx, entityKey, animKey, timeSec, x, y, scale, flipX, tint, tiltRad = 0) {
      const ent = loaded.entities[entityKey];
      if (!ent) return;
      const anim = ent.anims[animKey] || ent.anims.idle;
      if (!anim) return;

      const frame = Math.floor(Math.max(0, timeSec) * anim.fps) % anim.frames;
      const sAdj = anim.scaleAdj || 1;

      if (anim.framesArr) {
        const fImg = anim.framesArr[frame] || anim.framesArr[0];
        if (!fImg || !fImg.complete || fImg.naturalWidth === 0) return;
        const sw = fImg.naturalWidth;
        const sh = fImg.naturalHeight;
        const drawW = sw * scale * sAdj;
        const drawH = sh * scale * sAdj;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(x), Math.round(y));
        if (flipX) ctx.scale(-1, 1);
        if (tiltRad) ctx.rotate(tiltRad);

        if (animKey === "block") {
          ctx.translate(-2, 1);
          ctx.scale(1.04, 0.94);
        } else if (animKey === "death") {
          ctx.globalAlpha = 0.72;
          ctx.translate(0, 6);
          ctx.rotate(-Math.PI / 2);
        }

        drawWithHitFlash(ctx, fImg, 0, 0, sw, sh, -drawW / 2, -drawH * 0.72, drawW, drawH, tint);
        ctx.restore();
        return;
      }

      if (!anim.img || !anim.img.complete || anim.img.naturalWidth === 0) return;

      const srcSheet = anim.paletteSwap ? getRecoloredSheet(anim.img, anim.srcKey, anim.paletteSwap) : anim.img;
      const sw = anim.w;
      const sh = anim.h;
      const drawW = sw * scale * sAdj;
      const drawH = sh * scale * sAdj;
      const pivotY = anim.pivotRatio || 0.62;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(x), Math.round(y));
      if (flipX) ctx.scale(-1, 1);
      if (tiltRad) ctx.rotate(tiltRad);

      drawWithHitFlash(
        ctx,
        srcSheet,
        frame * sw,
        (anim.row || 0) * sh,
        sw,
        sh,
        -drawW / 2,
        -drawH * pivotY,
        drawW,
        drawH,
        tint
      );
      ctx.restore();
    },
    drawItemIcon(ctx, col, row, x, y, size, sheet, iconSrc) {
      if (iconSrc) {
        const uImg = getUniqueImg(iconSrc);
        if (!uImg || !uImg.complete || uImg.naturalWidth === 0) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(uImg, 0, 0, uImg.naturalWidth, uImg.naturalHeight, Math.round(x), Math.round(y), size, size);
        ctx.restore();
        return;
      }
      if (sheet === "gloves") {
        const gImg = loaded.gloves[col % 4];
        if (!gImg || !gImg.complete || gImg.naturalWidth === 0) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(gImg, 0, 0, 32, 32, Math.round(x), Math.round(y), size, size);
        ctx.restore();
        return;
      }
      const img = sheet === "equip" ? loaded.equip : loaded.items;
      const cell = sheet === "equip" ? 32 : 16;
      if (!img || !img.complete || img.naturalWidth === 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, col * cell, row * cell, cell, cell, Math.round(x), Math.round(y), size, size);
      ctx.restore();
    },
    getItemDataUrl(col, row, sheet, iconSrc) {
      if (iconSrc) return iconSrc;
      if (sheet === "gloves") {
        return `assets/gloves_v2/gloves_${col % 4}.png`;
      }
      const img = sheet === "equip" ? loaded.equip : loaded.items;
      const cell = sheet === "equip" ? 32 : 16;
      if (!img || !img.complete || img.naturalWidth === 0) return "";
      const c = document.createElement("canvas");
      c.width = 32;
      c.height = 32;
      const cctx = c.getContext("2d");
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(img, col * cell, row * cell, cell, cell, 0, 0, 32, 32);
      return c.toDataURL();
    },
    drawVfx(ctx, key, progress01, x, y, scale = 1.2, flipX = false) {
      const meta = VFX_META[key];
      const img = loaded.vfx[key];
      if (!meta || !img || !img.complete || img.naturalWidth === 0) return false;
      const p = Math.max(0, Math.min(0.999, progress01));
      const frame = Math.floor(p * meta.count);
      const col = frame % meta.cols;
      const row = Math.floor(frame / meta.cols);
      const s = scale * 0.78;
      const dw = meta.fw * s;
      const dh = meta.fh * s;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.56;
      ctx.translate(Math.round(x), Math.round(y));
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(
        img,
        col * meta.fw, row * meta.fh, meta.fw, meta.fh,
        -dw / 2, -meta.pivotY * s + (meta.fh * s * 0.15), dw, dh
      );
      ctx.restore();
      return true;
    },
    drawPortal(ctx, x, y, timeSec) {
      const meta = VFX_META["ambient_portal-idle"];
      const img = loaded.vfx["ambient_portal-idle"];
      if (!meta || !img || !img.complete || img.naturalWidth === 0) return false;
      const frame = Math.floor(timeSec * 12) % meta.count;
      const col = frame % meta.cols;
      const row = Math.floor(frame / meta.cols);
      const scale = 1.05;
      const dw = meta.fw * scale;
      const dh = meta.fh * scale;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const grad = ctx.createRadialGradient(x, y, 6, x, y, 42);
      grad.addColorStop(0, "rgba(139, 92, 246, 0.45)");
      grad.addColorStop(1, "rgba(139, 92, 246, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, 42, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(img, col * meta.fw, row * meta.fh, meta.fw, meta.fh, Math.round(x - dw / 2), Math.round(y - dh * 0.65), dw, dh);
      ctx.restore();
      return true;
    }
  };
})();
