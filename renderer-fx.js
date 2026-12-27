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

  // Soft 2-layer directional shadow (feathered penumbra + contact core) for vegetation & objects
  function drawSoftShadow(ctx, x, y, rx, ry, alpha = 0.36, offsetX = 5, offsetY = 4) {
    ctx.save();
    // Outer soft penumbra shifted along light direction (upper-left -> bottom-right)
    const cx = x + offsetX;
    const cy = y + offsetY;
    const maxR = Math.max(rx, ry, 1);
    ctx.translate(cx, cy);
    ctx.scale(1, ry / maxR);
    const g = ctx.createRadialGradient(0, 0, maxR * 0.15, 0, 0, maxR * 1.18);
    g.addColorStop(0, `rgba(10, 14, 18, ${alpha})`);
    g.addColorStop(0.6, `rgba(10, 14, 18, ${alpha * 0.45})`);
    g.addColorStop(1, "rgba(10, 14, 18, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tighter contact AO right beneath object base
    ctx.save();
    ctx.translate(x, y + 1);
    ctx.scale(1, (ry * 0.72) / maxR);
    const g2 = ctx.createRadialGradient(0, 0, 1, 0, 0, maxR * 0.68);
    g2.addColorStop(0, `rgba(8, 10, 14, ${alpha * 0.75})`);
    g2.addColorStop(1, "rgba(8, 10, 14, 0)");
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.68, 0, Math.PI * 2);
    ctx.fill();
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

  // Subtle Volumetric Light Shafts (diagonal sunbeams in Town, soft shafts in Dungeon/Chest)
  function drawVolumetricLight(ctx, w, h, env, timeSec) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const shift = Math.sin(timeSec * 0.38) * 8;
    let rgb = "255, 238, 185";
    let rays = [[40, 74, 0.062], [220, 62, 0.052], [380, 82, 0.048]];
    if (env === "forge") {
      rgb = "255, 196, 120";
      rays = [[95, 76, 0.055], [275, 68, 0.048]];
    } else if (env === "dungeon") {
      rgb = "150, 175, 255";
      rays = [[110, 64, 0.042], [330, 70, 0.038]];
    } else if (env === "boss") {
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

  // Final Post-Processing Color Grading + gentle cinematic vignette
  function applyColorGrading(ctx, viewW, viewH, env) {
    ctx.save();

    // 1. Environment-aware subtle color grade (warm golden in town, cool contrast in dungeon, crimson in boss)
    const grade = {
      town: { comp: "soft-light", style: "rgba(255, 224, 168, 0.10)" },
      forge: { comp: "soft-light", style: "rgba(255, 165, 92, 0.12)" },
      dungeon: { comp: "soft-light", style: "rgba(110, 130, 210, 0.11)" },
      boss: { comp: "soft-light", style: "rgba(215, 72, 72, 0.12)" },
      chest: { comp: "soft-light", style: "rgba(255, 215, 120, 0.11)" }
    }[env] || { comp: "soft-light", style: "rgba(255, 224, 168, 0.09)" };

    ctx.globalCompositeOperation = grade.comp;
    ctx.fillStyle = grade.style;
    ctx.fillRect(0, 0, viewW, viewH);

    // 2. Subtle contrast lift (warm highlights)
    ctx.globalCompositeOperation = "screen";
    const lift = ctx.createRadialGradient(viewW * 0.5, viewH * 0.42, 40, viewW * 0.5, viewH * 0.5, viewW * 0.65);
    lift.addColorStop(0, env === "dungeon" ? "rgba(95, 115, 185, 0.045)" : "rgba(255, 232, 185, 0.045)");
    lift.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lift;
    ctx.fillRect(0, 0, viewW, viewH);

    // 3. Soft cinematic edge vignette (frames the arena cleanly without darkening the center)
    ctx.globalCompositeOperation = "source-over";
    const vig = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewH * 0.38, viewW * 0.5, viewH * 0.5, viewW * 0.66);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, env === "dungeon" || env === "boss" ? "rgba(6, 8, 16, 0.30)" : "rgba(10, 12, 18, 0.20)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.restore();
  }

  window.RenderFX = {
    fbm2D,
    applySurfacePBR,
    drawSoftShadow,
    drawLightScatter,
    drawSoftParticles,
    drawVolumetricLight,
    drawProjectileMotionBlur,
    applyColorGrading
  };
})();
