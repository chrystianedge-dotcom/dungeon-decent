// Procedural PBR Surface & 2D Post-Processing Pipeline for Dungeon Decent
// Features: Procedural FBM Noise, Normal Map, Roughness Map, Soft Shadows,
// Light Scattering, Soft Atmospheric Particles, Volumetric Light, Motion Blur, Color Grading.
(function () {
  // Fast deterministic 2D hash & smooth value noise (FBM)
  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed | 0, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise2D(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm2D(x, y, seed = 13, octaves = 3) {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      val += valueNoise2D(x * freq, y * freq, seed + o * 97) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  }

  // Bake procedural noise + 2D Normal Map diffuse + Roughness Map specular onto a cached tile canvas
  function applySurfacePBR(g, w, h, kind = "grass", seed = 1) {
    let img;
    try {
      img = g.getImageData(0, 0, w, h);
    } catch (_) {
      return; // tainted canvas safety fallback
    }
    const data = img.data;

    // Material presets: scale, bumpStrength, baseRoughness, roughnessVar, noiseTint
    const presets = {
      grass: { scale: 0.22, bump: 1.4, baseRough: 0.86, roughVar: 0.12, tint: 8, specCol: [235, 255, 210] },
      dirt: { scale: 0.26, bump: 1.8, baseRough: 0.82, roughVar: 0.16, tint: 10, specCol: [255, 232, 196] },
      cobble: { scale: 0.28, bump: 2.2, baseRough: 0.58, roughVar: 0.26, tint: 9, specCol: [245, 240, 230] },
      dungeon: { scale: 0.25, bump: 2.4, baseRough: 0.50, roughVar: 0.30, tint: 10, specCol: [210, 215, 255] },
      wall: { scale: 0.30, bump: 2.8, baseRough: 0.62, roughVar: 0.25, tint: 11, specCol: [220, 210, 240] }
    };
    const pr = presets[kind] || presets.grass;

    // Directional key light from upper-left (-0.52, -0.62, 0.59) & half-vector for Blinn-Phong specular
    const lx = -0.52, ly = -0.62, lz = 0.59;
    const hx = -0.28, hy = -0.34, hz = 0.90;

    // Build heightfield + roughness map
    const height = new Float32Array(w * h);
    const rough = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const lum = (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114) / 255;
        const n = fbm2D(x * pr.scale, y * pr.scale, seed * 31 + 7, 3);
        const rN = fbm2D(x * pr.scale * 1.35 + 19, y * pr.scale * 1.35 + 11, seed * 53 + 17, 2);
        height[y * w + x] = lum * 0.55 + n * 0.45;
        rough[y * w + x] = Math.max(0.18, Math.min(0.98, pr.baseRough + (rN - 0.5) * pr.roughVar * 2));
      }
    }

    // Compute Normal Map via Sobel/central differences + apply diffuse & roughness-modulated specular
    for (let y = 0; y < h; y++) {
      const ym = y > 0 ? y - 1 : 0;
      const yp = y < h - 1 ? y + 1 : h - 1;
      for (let x = 0; x < w; x++) {
        const xm = x > 0 ? x - 1 : 0;
        const xp = x < w - 1 ? x + 1 : w - 1;
        const p = y * w + x;
        const idx = p * 4;
        if (data[idx + 3] < 10) continue;

        const dhdx = (height[y * w + xp] - height[y * w + xm]) * pr.bump;
        const dhdy = (height[yp * w + x] - height[ym * w + x]) * pr.bump;
        let nx = -dhdx, ny = -dhdy, nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        nx *= invLen; ny *= invLen; nz *= invLen;

        // Normal-map diffuse modulation centered around neutral 1.0
        const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
        const diffuse = 0.88 + (ndotl - 0.59) * 0.34;

        // Roughness-map specular highlight (smoother spots catch subtle crisp sheen)
        const rVal = rough[p];
        const shininess = 4 + (1 - rVal) * 28;
        const ndoth = Math.max(0, nx * hx + ny * hy + nz * hz);
        const spec = Math.pow(ndoth, shininess) * (1 - rVal) * 0.22;

        // Subtle procedural micro-grain
        const grain = (height[p] - 0.5) * pr.tint;

        data[idx] = Math.max(0, Math.min(255, Math.round(data[idx] * diffuse + grain + pr.specCol[0] * spec)));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(data[idx + 1] * diffuse + grain + pr.specCol[1] * spec)));
        data[idx + 2] = Math.max(0, Math.min(255, Math.round(data[idx + 2] * diffuse + grain + pr.specCol[2] * spec)));
      }
    }

    g.putImageData(img, 0, 0);
  }

  // Pre-baked 64x64 soft radial shadow sprite (avoids allocating dozens of CanvasGradient objects per frame)
  const _shadowCanvas = document.createElement("canvas");
  _shadowCanvas.width = 64;
  _shadowCanvas.height = 64;
  (function bakeShadowSprite() {
    const sctx = _shadowCanvas.getContext("2d");
    const g = sctx.createRadialGradient(32, 32, 3, 32, 32, 31);
    g.addColorStop(0, "rgba(10, 14, 18, 1)");
    g.addColorStop(0.58, "rgba(10, 14, 18, 0.45)");
    g.addColorStop(1, "rgba(10, 14, 18, 0)");
    sctx.fillStyle = g;
    sctx.beginPath();
    sctx.arc(32, 32, 31, 0, Math.PI * 2);
    sctx.fill();
  })();

  // Soft 2-layer directional shadow (feathered penumbra + contact core) using cached GPU sprite
  function drawSoftShadow(ctx, x, y, rx, ry, alpha = 0.36, offsetX = 5, offsetY = 4) {
    const w1 = Math.max(4, rx * 2.36);
    const h1 = Math.max(3, ry * 2.36);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(_shadowCanvas, x + offsetX - w1 * 0.5, y + offsetY - h1 * 0.5, w1, h1);
    const w2 = Math.max(3, rx * 1.36);
    const h2 = Math.max(2, ry * 0.98);
    ctx.globalAlpha = alpha * 0.72;
    ctx.drawImage(_shadowCanvas, x - w2 * 0.5, y + 1 - h2 * 0.5, w2, h2);
    ctx.restore();
  }

  // Dynamic Light Scattering (bloom + soft additive illumination around light sources)
  function drawLightScatter(ctx, lights, timeSec) {
    if (!lights || lights.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const l of lights) {
      const flicker = l.flicker ? Math.sin(timeSec * (l.speed || 8) + l.x * 0.13) * l.flicker : 0;
      const r = Math.max(12, l.r + flicker);
      const a = Math.max(0, Math.min(0.6, (l.alpha || 0.25) + flicker * 0.004));
      const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, r);
      g.addColorStop(0, `rgba(${l.rgb}, ${a})`);
      g.addColorStop(0.42, `rgba(${l.rgb}, ${a * 0.42})`);
      g.addColorStop(1, `rgba(${l.rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft Atmospheric Map Particles (pollen, embers, dungeon dust — always translucent, never opaque)
  const ambientParticles = [];
  let currentEnv = "";

  function syncParticles(env, w, h, dt) {
    if (env !== currentEnv) {
      currentEnv = env;
      ambientParticles.length = 0;
    }
    const targetCount = env === "boss" ? 20 : env === "forge" ? 18 : 16;
    while (ambientParticles.length < targetCount) {
      const isEmber = env === "forge" || env === "boss";
      ambientParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: isEmber ? (Math.random() - 0.5) * 14 : 6 + Math.random() * 10,
        vy: isEmber ? (-14 - Math.random() * 16) : (Math.random() - 0.5) * 8,
        r: isEmber ? (1.2 + Math.random() * 1.4) : (1.4 + Math.random() * 1.8),
        phase: Math.random() * Math.PI * 2,
        life: 2 + Math.random() * 4,
        maxLife: 4 + Math.random() * 2
      });
    }
    for (const pt of ambientParticles) {
      pt.phase += dt * 1.8;
      pt.x += (pt.vx + Math.sin(pt.phase) * 5) * dt;
      pt.y += (pt.vy + Math.cos(pt.phase * 0.8) * 3) * dt;
      pt.life -= dt;
      if (pt.x < -10) pt.x = w + 10;
      if (pt.x > w + 10) pt.x = -10;
      if (pt.y < -10) pt.y = h + 10;
      if (pt.y > h + 10) pt.y = -10;
      if (pt.life <= 0) {
        pt.x = Math.random() * w;
        pt.y = (env === "forge" || env === "boss") ? h - 10 : Math.random() * h;
        pt.life = pt.maxLife;
      }
    }
  }

  function drawSoftParticles(ctx, env, w, h, dt) {
    syncParticles(env, w, h, dt);
    const palette = {
      town: "255, 244, 196",
      forge: "255, 170, 76",
      dungeon: "186, 210, 255",
      boss: "255, 110, 90",
      chest: "255, 224, 120"
    };
    const rgb = palette[env] || palette.town;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const pt of ambientParticles) {
      const pulse = 0.55 + 0.45 * Math.sin(pt.phase * 1.6);
      const fade = Math.min(1, pt.life * 0.9, (pt.maxLife - pt.life + 0.4) * 0.9);
      const alpha = 0.36 * pulse * fade;
      if (alpha <= 0.01) continue;
      const g = ctx.createRadialGradient(pt.x, pt.y, 0.2, pt.x, pt.y, pt.r * 3.2);
      g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      g.addColorStop(0.5, `rgba(${rgb}, ${alpha * 0.4})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Pre-baked organic cloud shadow sprites & bioluminescent firefly sprite (baked once at startup, zero per-frame allocations)
  const _cloudSprites = [0, 1].map((variant) => {
    const c = document.createElement("canvas");
    c.width = 190;
    c.height = 110;
    const gctx = c.getContext("2d");
    const lobes = variant === 0
      ? [[66, 58, 48, 28], [104, 50, 54, 32], [136, 62, 42, 25], [88, 66, 46, 24]]
      : [[58, 56, 44, 26], [96, 48, 58, 30], [132, 56, 46, 27], [106, 68, 42, 22]];
    for (const [lx, ly, rx, ry] of lobes) {
      gctx.save();
      gctx.translate(lx, ly);
      gctx.scale(1, ry / rx);
      const rg = gctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
      rg.addColorStop(0, "rgba(10, 18, 30, 0.55)");
      rg.addColorStop(0.55, "rgba(10, 18, 30, 0.28)");
      rg.addColorStop(1, "rgba(10, 18, 30, 0)");
      gctx.fillStyle = rg;
      gctx.beginPath();
      gctx.arc(0, 0, rx, 0, Math.PI * 2);
      gctx.fill();
      gctx.restore();
    }
    return c;
  });

  const _fireflyCanvas = document.createElement("canvas");
  _fireflyCanvas.width = 28;
  _fireflyCanvas.height = 28;
  (function bakeFireflySprite() {
    const fctx = _fireflyCanvas.getContext("2d");
    const rg = fctx.createRadialGradient(14, 14, 0.8, 14, 14, 13);
    rg.addColorStop(0, "rgba(254, 249, 195, 1)");
    rg.addColorStop(0.22, "rgba(190, 242, 100, 0.85)");
    rg.addColorStop(0.55, "rgba(163, 230, 53, 0.30)");
    rg.addColorStop(1, "rgba(163, 230, 53, 0)");
    fctx.fillStyle = rg;
    fctx.beginPath();
    fctx.arc(14, 14, 13, 0, Math.PI * 2);
    fctx.fill();
  })();

  // Drifting Cloud Shadows passing across Town during daytime
  function drawCloudShadows(ctx, w, h, timeSec, sunFactor = 1) {
    if (sunFactor <= 0.03) return;
    const clouds = [
      { sprite: 0, speedX: 15, speedY: 2.6, ox: 0, oy: 36, scale: 1.28 },
      { sprite: 1, speedX: 11.5, speedY: 2.0, ox: 290, oy: 158, scale: 1.42 },
      { sprite: 0, speedX: 17, speedY: 3.0, ox: 520, oy: 266, scale: 1.15 }
    ];
    const spanW = w + 320;
    const spanH = h + 180;
    ctx.save();
    for (const cl of clouds) {
      const spr = _cloudSprites[cl.sprite];
      const cw = spr.width * cl.scale;
      const ch = spr.height * cl.scale;
      const cx = ((timeSec * cl.speedX + cl.ox) % spanW) - 210;
      const cy = ((timeSec * cl.speedY + cl.oy) % spanH) - 80;
      ctx.globalAlpha = 0.22 * sunFactor;
      ctx.drawImage(spr, cx, cy, cw, ch);
    }
    ctx.restore();
  }

  // Smooth Day / Dawn / Dusk / Night ambient atmosphere tint (always keeps crisp pixel-art readability)
  function drawDayNightAtmosphere(ctx, w, h, cycle, isDungeon = false) {
    if (!cycle) return;
    ctx.save();
    if (cycle.dawnFactor > 0.02) {
      ctx.fillStyle = `rgba(255, 178, 132, ${(isDungeon ? 0.04 : 0.11) * cycle.dawnFactor})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (cycle.duskFactor > 0.02) {
      ctx.fillStyle = `rgba(234, 110, 44, ${(isDungeon ? 0.06 : 0.18) * cycle.duskFactor})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (cycle.nightFactor > 0.02) {
      ctx.fillStyle = `rgba(12, 22, 58, ${(isDungeon ? 0.15 : 0.34) * cycle.nightFactor})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // Drifting Diagonal Sunbeams across Town during the Day (and subtle moonbeams at Night)
  function drawTownSunbeams(ctx, w, h, timeSec, cycle) {
    const sunF = cycle ? Math.max(0, cycle.dayFactor + cycle.dawnFactor * 0.7 + cycle.duskFactor * 0.8) : 1;
    const nightF = cycle ? (cycle.nightFactor || 0) : 0;
    if (sunF <= 0.03 && nightF <= 0.05) return;

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    if (sunF > 0.03) {
      let rgb = "255, 242, 184";
      let slant = 145;
      if (cycle && cycle.duskFactor > 0.35) {
        rgb = "255, 152, 82";
        slant = 185;
      } else if (cycle && cycle.dawnFactor > 0.35) {
        rgb = "255, 204, 156";
        slant = 165;
      }
      const span = w + 280;
      const beams = [
        { off: 0, width: 78, alpha: 0.095, spd: 9.5 },
        { off: 230, width: 62, alpha: 0.078, spd: 8.2 },
        { off: 460, width: 88, alpha: 0.086, spd: 10.4 }
      ];
      for (const b of beams) {
        const rx = ((timeSec * b.spd + b.off) % span) - 180;
        const breathe = 0.82 + 0.18 * Math.sin(timeSec * 0.7 + b.off);
        const a = b.alpha * sunF * breathe;
        const g = ctx.createLinearGradient(rx, 0, rx + slant, h);
        g.addColorStop(0, `rgba(${rgb}, ${a})`);
        g.addColorStop(0.55, `rgba(${rgb}, ${a * 0.52})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + b.width, 0);
        ctx.lineTo(rx + b.width + slant, h);
        ctx.lineTo(rx + slant, h);
        ctx.closePath();
        ctx.fill();
      }
    } else if (nightF > 0.05) {
      const shift = Math.sin(timeSec * 0.25) * 10;
      for (const [rx, rw, baseA] of [[85, 68, 0.04], [340, 74, 0.035]]) {
        const a = baseA * nightF;
        const g = ctx.createLinearGradient(rx + shift, 0, rx + shift + 120, h);
        g.addColorStop(0, `rgba(165, 198, 255, ${a})`);
        g.addColorStop(1, "rgba(165, 198, 255, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(rx + shift, 0);
        ctx.lineTo(rx + rw + shift, 0);
        ctx.lineTo(rx + rw + 120 + shift, h);
        ctx.lineTo(rx + 120 + shift, h);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Bioluminescent Fireflies floating in Town at Night
  const _townFireflies = [];
  function drawTownFireflies(ctx, w, h, timeSec, dt, nightFactor = 0) {
    if (nightFactor <= 0.04) return;
    while (_townFireflies.length < 24) {
      _townFireflies.push({
        x: 34 + Math.random() * (w - 68),
        y: 34 + Math.random() * (h - 68),
        ang: Math.random() * Math.PI * 2,
        spd: 10 + Math.random() * 14,
        blinkSpd: 2.0 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2,
        size: 13 + Math.random() * 7
      });
    }
    const step = Math.min(0.05, Math.max(0.005, dt || 0.016));
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const ff of _townFireflies) {
      ff.phase += step * ff.blinkSpd;
      ff.ang += Math.sin(timeSec * 0.9 + ff.phase) * 1.4 * step;
      ff.x += Math.cos(ff.ang) * ff.spd * step;
      ff.y += Math.sin(ff.ang) * ff.spd * 0.75 * step;
      if (ff.x < 24) { ff.x = 24; ff.ang = Math.PI - ff.ang; }
      if (ff.x > w - 24) { ff.x = w - 24; ff.ang = Math.PI - ff.ang; }
      if (ff.y < 24) { ff.y = 24; ff.ang = -ff.ang; }
      if (ff.y > h - 24) { ff.y = h - 24; ff.ang = -ff.ang; }

      const pulse = 0.20 + 0.80 * Math.pow(0.5 + 0.5 * Math.sin(ff.phase), 1.8);
      const alpha = Math.min(1, nightFactor * 1.15) * pulse;
      if (alpha <= 0.03) continue;
      ctx.globalAlpha = alpha;
      const s = ff.size * (0.85 + 0.25 * pulse);
      ctx.drawImage(_fireflyCanvas, ff.x - s * 0.5, ff.y - s * 0.5, s, s);
    }
    ctx.restore();
  }

  // Subtle Volumetric Light Shafts (diagonal sunbeams in Town, soft shafts in Dungeon/Chest)
  function drawVolumetricLight(ctx, w, h, env, timeSec, cycle) {
    if (env === "town" || env === "forge") {
      drawTownSunbeams(ctx, w, h, timeSec, cycle);
      return;
    }
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const shift = Math.sin(timeSec * 0.38) * 8;
    let rgb = "150, 175, 255";
    let rays = [[110, 64, 0.042], [330, 70, 0.038]];
    if (env === "boss") {
      rgb = "255, 115, 95";
      rays = [[180, 110, 0.055]];
    } else if (env === "chest") {
      rgb = "255, 224, 130";
      rays = [[195, 120, 0.085]];
    }
    for (const [rx, rw, alpha] of rays) {
      const g = ctx.createLinearGradient(rx + shift, 0, rx + shift + 130, h);
      g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      g.addColorStop(0.58, `rgba(${rgb}, ${alpha * 0.45})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(rx + shift, 0);
      ctx.lineTo(rx + rw + shift, 0);
      ctx.lineTo(rx + rw + 135 + shift, h);
      ctx.lineTo(rx + 135 + shift, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Directional Motion Blur helper for fast projectiles
  function drawProjectileMotionBlur(ctx, x, y, vx, vy, color, radius) {
    const spd = Math.hypot(vx, vy);
    if (spd < 60) return;
    const len = Math.min(28, spd * 0.055);
    const nx = vx / spd;
    const ny = vy / spd;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const g = ctx.createLinearGradient(x, y, x - nx * len, y - ny * len);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(2, radius * 1.15);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - nx * len, y - ny * len);
    ctx.stroke();
    ctx.restore();
  }

  // Cached offscreen Color Grading + Vignette overlay (eliminates per-frame "soft-light" CPU framebuffer readback!)
  const _gradeCache = new Map();
  function applyColorGrading(ctx, viewW, viewH, env) {
    const key = `${viewW}x${viewH}|${env || "town"}`;
    let overlay = _gradeCache.get(key);
    if (!overlay) {
      if (_gradeCache.size > 12) _gradeCache.clear();
      overlay = document.createElement("canvas");
      overlay.width = viewW;
      overlay.height = viewH;
      const octx = overlay.getContext("2d");

      const tintStyle = {
        town: "rgba(255, 224, 168, 0.045)",
        forge: "rgba(255, 165, 92, 0.055)",
        dungeon: "rgba(110, 130, 210, 0.05)",
        boss: "rgba(215, 72, 72, 0.06)",
        chest: "rgba(255, 215, 120, 0.055)"
      }[env] || "rgba(255, 224, 168, 0.04)";
      octx.fillStyle = tintStyle;
      octx.fillRect(0, 0, viewW, viewH);

      const lift = octx.createRadialGradient(viewW * 0.5, viewH * 0.42, 40, viewW * 0.5, viewH * 0.5, viewW * 0.65);
      lift.addColorStop(0, env === "dungeon" ? "rgba(95, 115, 185, 0.04)" : "rgba(255, 232, 185, 0.04)");
      lift.addColorStop(1, "rgba(0, 0, 0, 0)");
      octx.fillStyle = lift;
      octx.fillRect(0, 0, viewW, viewH);

      const vig = octx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewH * 0.38, viewW * 0.5, viewH * 0.5, viewW * 0.66);
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, env === "dungeon" || env === "boss" ? "rgba(6, 8, 16, 0.30)" : "rgba(10, 12, 18, 0.20)");
      octx.fillStyle = vig;
      octx.fillRect(0, 0, viewW, viewH);

      _gradeCache.set(key, overlay);
    }
    ctx.drawImage(overlay, 0, 0);
  }

  window.RenderFX = {
    fbm2D,
    applySurfacePBR,
    drawSoftShadow,
    drawLightScatter,
    drawSoftParticles,
    drawVolumetricLight,
    drawCloudShadows,
    drawDayNightAtmosphere,
    drawTownFireflies,
    drawProjectileMotionBlur,
    applyColorGrading
  };
})();
