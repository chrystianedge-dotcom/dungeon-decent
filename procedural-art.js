// Procedural Pixel-Art Prototype (Zero PNGs) for Hero (3 classes) & Town Plaza
// Self-contained module controlled by window.ProceduralArt.enabled (persisted in localStorage)
(function () {
  const STORAGE_KEY = "dungeon_decent_proc_art";
  let _enabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "0") _enabled = false;
  } catch (_) {}

  // Closed High-Contrast Stylized Pixel-Art Palette for Plaza
  // Muted/desaturated terrain so hero, portal, fountain & warm lights pop cleanly
  const PAL = {
    grassBase: "#24352e",
    grassMid: "#2d4339",
    grassDark: "#1a2722",
    grassTuft: "#3c5a4b",
    cobbleBase: "#323844",
    cobbleHi: "#444c5c",
    cobbleDark: "#222630",
    cobbleGrout: "#191c24",
    stoneDark: "#262b36",
    stoneMid: "#3e4656",
    stoneLight: "#5d687d",
    stoneEdge: "#7c89a1",
    woodDark: "#3b2314",
    woodMid: "#5c3822",
    woodLight: "#7c4e31",
    waterDeep: "#143852",
    waterMid: "#1e5578",
    waterHi: "#5bc0eb",
    ironDark: "#1b1f27",
    ironMid: "#323947",
    lampWarm: "#fbbf24",
    runeGlow: "#a78bfa"
  };

  const _tileCache = new Map();
  const _flashCanvas = document.createElement("canvas");
  _flashCanvas.width = 72;
  _flashCanvas.height = 72;
  const _flashCtx = _flashCanvas.getContext("2d");

  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function makeOffscreen(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    return { c, g };
  }

  function getGrassTile(variant = 0) {
    const key = "g_" + (variant % 6);
    if (_tileCache.has(key)) return _tileCache.get(key);
    const { c, g } = makeOffscreen(32, 32);
    g.fillStyle = PAL.grassBase;
    g.fillRect(0, 0, 32, 32);

    // Subtle organic fbm noise patches
    const fbm = window.RenderFX && window.RenderFX.fbm2D;
    for (let py = 0; py < 32; py += 2) {
      for (let px = 0; px < 32; px += 2) {
        const n = fbm ? fbm((px + variant * 17) * 0.09, (py + variant * 29) * 0.09, 41 + variant, 2) : hash2(px + variant, py);
        if (n > 0.60) {
          g.fillStyle = PAL.grassMid;
          g.fillRect(px, py, 2, 2);
        } else if (n < 0.34) {
          g.fillStyle = PAL.grassDark;
          g.fillRect(px, py, 2, 2);
        }
      }
    }
    // Stylized pixel grass tufts
    for (let i = 0; i < 4; i++) {
      const tx = Math.floor(hash2(variant * 7 + i, 3) * 26) + 2;
      const ty = Math.floor(hash2(variant * 11 + i, 9) * 26) + 2;
      g.fillStyle = PAL.grassTuft;
      g.fillRect(tx, ty, 1, 2);
      g.fillRect(tx + 2, ty - 1, 1, 3);
    }
    if (window.RenderFX && window.RenderFX.applySurfacePBR) {
      window.RenderFX.applySurfacePBR(g, 32, 32, "grass", 11 + variant);
    }
    _tileCache.set(key, c);
    return c;
  }

  function getCobbleTile(variant = 0) {
    const key = "c_" + (variant % 6);
    if (_tileCache.has(key)) return _tileCache.get(key);
    const { c, g } = makeOffscreen(32, 32);
    g.fillStyle = PAL.cobbleGrout;
    g.fillRect(0, 0, 32, 32);

    // Interlocking beveled cobblestone blocks
    const stones = [
      [1, 1, 14, 13], [17, 1, 14, 13],
      [1, 16, 9, 15], [12, 16, 12, 15], [26, 16, 5, 15]
    ];
    stones.forEach(([sx, sy, sw, sh], idx) => {
      const tone = hash2(variant * 13 + idx, sx + sy);
      g.fillStyle = tone > 0.62 ? PAL.cobbleHi : tone < 0.28 ? PAL.cobbleDark : PAL.cobbleBase;
      g.fillRect(sx, sy, sw, sh);
      // Top-left bevel highlight & bottom-right shadow
      g.fillStyle = "rgba(255,255,255,0.08)";
      g.fillRect(sx, sy, sw - 1, 1);
      g.fillRect(sx, sy, 1, sh - 1);
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.fillRect(sx + 1, sy + sh - 1, sw - 1, 1);
      g.fillRect(sx + sw - 1, sy + 1, 1, sh - 1);
    });

    if (window.RenderFX && window.RenderFX.applySurfacePBR) {
      window.RenderFX.applySurfacePBR(g, 32, 32, "stone", 73 + variant);
    }
    _tileCache.set(key, c);
    return c;
  }

  // ========== Procedural Plaza Props ==========
  function drawTree(ctx, x, y, kind = "green") {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 4, 28, 10, 0.44, 7, 5);
    }
    const rx = Math.round(x);
    const ry = Math.round(y);
    // Trunk
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(rx - 6, ry - 26, 12, 28);
    ctx.fillStyle = PAL.woodMid;
    ctx.fillRect(rx - 4, ry - 24, 6, 24);
    ctx.fillStyle = PAL.woodLight;
    ctx.fillRect(rx - 3, ry - 22, 2, 18);
    // Roots
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(rx - 9, ry - 2, 5, 4);
    ctx.fillRect(rx + 4, ry - 2, 5, 4);

    // Lush layered pixel canopy
    const isAutumn = kind === "autumn";
    const cDark = isAutumn ? "#6e2a17" : "#183328";
    const cMid = isAutumn ? "#a84420" : "#244f3c";
    const cHi = isAutumn ? "#d97724" : "#3a7858";
    const cTop = isAutumn ? "#f59e0b" : "#5ea878";

    const drawCluster = (cx, cy, r) => {
      ctx.fillStyle = cDark;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cMid;
      ctx.beginPath(); ctx.arc(cx - 1, cy - 2, r - 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cHi;
      ctx.beginPath(); ctx.arc(cx - 3, cy - 5, Math.max(4, r - 7), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cTop;
      ctx.fillRect(Math.round(cx - 5), Math.round(cy - r + 4), 6, 3);
    };
    drawCluster(rx - 14, ry - 36, 16);
    drawCluster(rx + 14, ry - 36, 16);
    drawCluster(rx, ry - 48, 20);
    ctx.restore();
  }

  function drawStoneLowWall(ctx, x, y, len = 6, capLeft = true, capRight = true) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const segW = 14;
    const totalW = len * segW;
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx + totalW / 2, ry + 15, totalW * 0.52, 5, 0.34, 4, 2);
    }
    ctx.fillStyle = PAL.stoneDark;
    ctx.fillRect(rx, ry + 4, totalW, 13);
    for (let i = 0; i < len; i++) {
      const sx = rx + i * segW;
      ctx.fillStyle = i % 2 === 0 ? PAL.stoneMid : "#353c4a";
      ctx.fillRect(sx + 1, ry + 5, segW - 2, 10);
      ctx.fillStyle = PAL.stoneLight;
      ctx.fillRect(sx + 1, ry + 5, segW - 2, 3);
      ctx.fillStyle = PAL.stoneEdge;
      ctx.fillRect(sx + 1, ry + 5, segW - 2, 1);
    }
    const drawPillar = (px) => {
      ctx.fillStyle = PAL.stoneDark;
      ctx.fillRect(px - 2, ry - 2, 14, 20);
      ctx.fillStyle = PAL.stoneLight;
      ctx.fillRect(px, ry, 10, 16);
      ctx.fillStyle = PAL.stoneEdge;
      ctx.fillRect(px - 1, ry - 1, 12, 3);
    };
    if (capLeft) drawPillar(rx - 2);
    if (capRight) drawPillar(rx + totalW - 8);
    ctx.restore();
  }

  function drawIronLampPost(ctx, x, y, timeSec = 0, nightStrength = 0.4) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 3, 9, 4, 0.42, 4, 2);
    }
    // Base & wrought-iron pole
    ctx.fillStyle = PAL.ironDark;
    ctx.fillRect(rx - 4, ry - 2, 8, 5);
    ctx.fillRect(rx - 2, ry - 36, 4, 35);
    ctx.fillStyle = PAL.ironMid;
    ctx.fillRect(rx - 1, ry - 35, 2, 32);
    // Lantern head
    ctx.fillStyle = PAL.ironDark;
    ctx.fillRect(rx - 5, ry - 44, 10, 9);
    ctx.fillRect(rx - 3, ry - 47, 6, 3);
    const flick = 0.85 + Math.sin(timeSec * 6.5 + x) * 0.15;
    ctx.fillStyle = PAL.lampWarm;
    ctx.fillRect(rx - 3, ry - 42, 6, 5);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(rx - 1, ry - 41, 2, 3);

    // Warm additive glow halo
    ctx.globalCompositeOperation = "lighter";
    const glowA = Math.min(0.42, (0.14 + nightStrength * 0.28) * flick);
    const grad = ctx.createRadialGradient(rx, ry - 39, 2, rx, ry - 39, 34);
    grad.addColorStop(0, `rgba(251, 191, 36, ${glowA})`);
    grad.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(rx, ry - 39, 34, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPlazaFountain(ctx, x, y, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 8, 28, 11, 0.42, 5, 3);
    }
    // Outer stone basin
    ctx.fillStyle = PAL.stoneDark;
    ctx.beginPath(); ctx.ellipse(rx, ry + 2, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.stoneLight;
    ctx.beginPath(); ctx.ellipse(rx, ry, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
    // Water pool
    ctx.fillStyle = PAL.waterMid;
    ctx.beginPath(); ctx.ellipse(rx, ry, 19, 10, 0, 0, Math.PI * 2); ctx.fill();
    const rip = (Math.sin(timeSec * 4) + 1) * 0.5;
    ctx.strokeStyle = PAL.waterHi;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(rx, ry, 8 + rip * 7, 4 + rip * 3, 0, 0, Math.PI * 2); ctx.stroke();
    // Center pedestal + water spout
    ctx.fillStyle = PAL.stoneMid;
    ctx.fillRect(rx - 4, ry - 16, 8, 16);
    ctx.fillStyle = PAL.stoneEdge;
    ctx.fillRect(rx - 6, ry - 18, 12, 4);
    ctx.fillStyle = PAL.waterHi;
    const drop = Math.round(Math.sin(timeSec * 7) * 2);
    ctx.fillRect(rx - 1, ry - 24 + drop, 2, 7);
    ctx.fillRect(rx - 5, ry - 14 - drop, 2, 3);
    ctx.fillRect(rx + 3, ry - 14 + drop, 2, 3);
    ctx.restore();
  }

  function drawWoodenBench(ctx, x, y) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 5, 19, 6, 0.38, 3, 2);
    }
    ctx.fillStyle = PAL.ironDark;
    ctx.fillRect(rx - 14, ry - 4, 3, 9);
    ctx.fillRect(rx + 11, ry - 4, 3, 9);
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(rx - 16, ry - 10, 32, 11);
    ctx.fillStyle = PAL.woodMid;
    ctx.fillRect(rx - 15, ry - 9, 30, 4);
    ctx.fillStyle = PAL.woodLight;
    ctx.fillRect(rx - 15, ry - 3, 30, 4);
    ctx.restore();
  }

  function drawNoticeBoard(ctx, x, y) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 5, 18, 6, 0.40, 4, 2);
    }
    // Posts
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(rx - 13, ry - 22, 4, 26);
    ctx.fillRect(rx + 9, ry - 22, 4, 26);
    // Board backing
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(rx - 16, ry - 30, 32, 20);
    ctx.fillStyle = PAL.woodMid;
    ctx.fillRect(rx - 14, ry - 28, 28, 16);
    // Parchment notices
    ctx.fillStyle = "#efe2c2";
    ctx.fillRect(rx - 11, ry - 25, 8, 9);
    ctx.fillRect(rx + 1, ry - 24, 9, 10);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(rx - 8, ry - 26, 2, 2);
    ctx.fillRect(rx + 4, ry - 25, 2, 2);
    ctx.restore();
  }

  function drawStonePond(ctx, x, y, w, h, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    // Stone masonry border
    ctx.fillStyle = PAL.stoneDark;
    ctx.fillRect(rx - 4, ry - 4, rw + 8, rh + 8);
    ctx.fillStyle = PAL.stoneLight;
    ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
    // Water fill
    ctx.fillStyle = PAL.waterDeep;
    ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4);
    ctx.fillStyle = PAL.waterMid;
    ctx.fillRect(rx + 5, ry + 5, rw - 10, rh - 10);
    // Animated water glints
    ctx.fillStyle = PAL.waterHi;
    for (let i = 0; i < 4; i++) {
      const gx = rx + 12 + ((i * 23 + Math.floor(timeSec * 8)) % Math.max(12, rw - 24));
      const gy = ry + 12 + ((i * 17) % Math.max(12, rh - 24));
      ctx.fillRect(gx, gy, 6, 2);
    }
    ctx.restore();
  }

  function drawPortalRunePedestal(ctx, x, y, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x);
    const ry = Math.round(y + 10);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 4, 42, 16, 0.45, 4, 2);
    }
    // Stone dais
    ctx.fillStyle = PAL.stoneDark;
    ctx.beginPath(); ctx.ellipse(rx, ry + 2, 40, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.stoneMid;
    ctx.beginPath(); ctx.ellipse(rx, ry, 37, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.stoneEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing arcane runes around dais
    const pulse = 0.55 + Math.sin(timeSec * 3.5) * 0.35;
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `rgba(167, 139, 250, ${pulse})`;
    for (let i = 0; i < 6; i++) {
      const a = timeSec * 0.35 + (i * Math.PI) / 3;
      const px = Math.round(rx + Math.cos(a) * 28);
      const py = Math.round(ry + Math.sin(a) * 10);
      ctx.fillRect(px - 1, py - 1, 3, 3);
    }
    ctx.restore();
  }

  // ========== Procedural Articulated Pixel-Art Hero (3 Classes) ==========
  function paintHeroFrame(g, ox, oy, cls, anim, timeSec) {
    const isWalk = anim === "walk";
    const isAtk = anim === "attack1" || anim === "attack2";
    const isBlock = anim === "block";

    // Mathematical animations
    const breath = (!isWalk && !isAtk) ? Math.round(Math.sin(timeSec * 4.5) * 0.7) : 0;
    const stride = isWalk ? Math.sin(timeSec * 13) : 0;
    const legL = isWalk ? Math.round(stride * 3) : 0;
    const legR = isWalk ? Math.round(-stride * 3) : 0;

    // Attack anticipation & forward lunge
    let atkPhase = 0;
    let lungeX = 0;
    if (isAtk) {
      atkPhase = ((timeSec * 14) % 6) / 6;
      lungeX = atkPhase < 0.25 ? -2 : Math.round(Math.sin(atkPhase * Math.PI) * 4);
    }

    const cx = ox + lungeX;
    const cy = oy + breath;
    const capeWave = Math.round(Math.sin(timeSec * (isWalk ? 12 : 5)) * (isWalk ? 2.2 : 1.0)) - (isWalk ? 2 : 0);

    // 1. Cape / Cloak behind body (distinct silhouette per class)
    if (cls === "warrior") {
      // Short crimson/amber battle cape
      g.fillStyle = "#991b1b";
      g.fillRect(cx - 8 + capeWave, cy - 17, 6, 11);
      g.fillStyle = "#d97706";
      g.fillRect(cx - 7 + capeWave, cy - 16, 2, 8);
    } else if (cls === "archer") {
      // Flowing forest-green ranger cloak
      g.fillStyle = "#14532d";
      g.fillRect(cx - 9 + capeWave, cy - 18, 7, 14);
      g.fillStyle = "#22c55e";
      g.fillRect(cx - 8 + capeWave, cy - 17, 2, 10);
    } else {
      // Tall royal violet/indigo arcane mantle
      g.fillStyle = "#4c1d95";
      g.fillRect(cx - 8 + capeWave, cy - 19, 8, 16);
      g.fillStyle = "#8b5cf6";
      g.fillRect(cx - 7 + capeWave, cy - 18, 3, 13);
    }

    // 2. Legs (articulated stride)
    g.fillStyle = cls === "mage" ? "#312e81" : "#1e293b";
    g.fillRect(cx - 4 + legL, oy - 7, 3, 7);
    g.fillRect(cx + 1 + legR, oy - 7, 3, 7);
    // Boots
    g.fillStyle = cls === "warrior" ? "#64748b" : "#78350f";
    g.fillRect(cx - 4 + legL, oy - 2, 4, 2);
    g.fillRect(cx + 1 + legR, oy - 2, 4, 2);

    // 3. Torso & Armor / Tunic / Robe
    if (cls === "warrior") {
      g.fillStyle = "#475569";
      g.fillRect(cx - 5, cy - 18, 10, 11);
      g.fillStyle = "#94a3b8";
      g.fillRect(cx - 4, cy - 17, 8, 4); // chestplate highlight
      // Angular pauldrons
      g.fillStyle = "#cbd5e1";
      g.fillRect(cx - 7, cy - 18, 3, 4);
      g.fillRect(cx + 4, cy - 18, 3, 4);
      g.fillStyle = "#b45309";
      g.fillRect(cx - 5, cy - 9, 10, 2); // belt
    } else if (cls === "archer") {
      g.fillStyle = "#166534";
      g.fillRect(cx - 4, cy - 17, 8, 10);
      g.fillStyle = "#78350f";
      g.fillRect(cx - 4, cy - 10, 8, 2); // leather belt
      // Quiver on back
      g.fillStyle = "#92400e";
      g.fillRect(cx - 7, cy - 20, 3, 8);
      g.fillStyle = "#fde047";
      g.fillRect(cx - 7, cy - 22, 1, 2);
    } else {
      g.fillStyle = "#5b21b6";
      g.fillRect(cx - 5, cy - 19, 10, 12);
      g.fillStyle = "#38bdf8";
      g.fillRect(cx - 1, cy - 17, 2, 9); // arcane trim
      g.fillStyle = "#f59e0b";
      g.fillRect(cx - 5, cy - 10, 10, 2); // gold sash
    }

    // 4. Head, Helm / Hood / Hat + Glowing Eyes
    if (cls === "warrior") {
      // Angular knight helm
      g.fillStyle = "#64748b";
      g.fillRect(cx - 5, cy - 28, 10, 10);
      g.fillStyle = "#cbd5e1";
      g.fillRect(cx - 4, cy - 27, 8, 4);
      // Plume
      g.fillStyle = "#ef4444";
      g.fillRect(cx - 2, cy - 31, 5, 3);
      // Visor + glowing amber eyes
      g.fillStyle = "#0f172a";
      g.fillRect(cx - 2, cy - 24, 6, 3);
      g.fillStyle = "#fbbf24";
      g.fillRect(cx + 1, cy - 23, 2, 1);
    } else if (cls === "archer") {
      // Pointed ranger hood
      g.fillStyle = "#15803d";
      g.fillRect(cx - 5, cy - 27, 10, 9);
      g.fillRect(cx - 7, cy - 26, 3, 3); // hood tail
      g.fillStyle = "#0f172a";
      g.fillRect(cx - 2, cy - 23, 6, 4);
      g.fillStyle = "#4ade80"; // glowing emerald eyes
      g.fillRect(cx + 1, cy - 22, 2, 1);
    } else {
      // Tall arcane wizard hat
      g.fillStyle = "#4c1d95";
      g.fillRect(cx - 7, cy - 26, 14, 2); // wide brim
      g.fillRect(cx - 4, cy - 33, 8, 7);
      g.fillStyle = "#7c3aed";
      g.fillRect(cx - 2, cy - 36, 4, 4); // pointed tip
      g.fillStyle = "#fbbf24";
      g.fillRect(cx - 4, cy - 27, 8, 1); // gold band
      g.fillStyle = "#0f172a";
      g.fillRect(cx - 3, cy - 24, 7, 5);
      g.fillStyle = "#38bdf8"; // glowing cyan eyes
      g.fillRect(cx + 1, cy - 22, 2, 1);
    }

    // 5. Front Arm & Signature Weapon
    const handY = cy - 13 + (isAtk ? -2 : 0);
    const handX = cx + 5 + (isAtk ? 2 : 0);
    if (cls === "warrior") {
      // Kite shield on off-hand
      const shX = isBlock ? cx + 3 : cx - 8;
      g.fillStyle = "#1e3a8a";
      g.fillRect(shX, cy - 17, 6, 9);
      g.fillStyle = "#cbd5e1";
      g.fillRect(shX + 1, cy - 16, 4, 7);
      g.fillStyle = "#f59e0b";
      g.fillRect(shX + 2, cy - 14, 2, 3);

      // Broadsword
      g.fillStyle = "#78350f";
      g.fillRect(handX, handY, 3, 3);
      g.fillStyle = "#f8fafc";
      if (isAtk && atkPhase > 0.3) {
        // Horizontal cleave pose
        g.fillRect(handX + 2, handY - 1, 13, 3);
        g.fillStyle = "#38bdf8";
        g.fillRect(handX + 4, handY, 10, 1);
      } else {
        // Upright ready pose
        g.fillRect(handX + 1, handY - 13, 3, 13);
        g.fillStyle = "#94a3b8";
        g.fillRect(handX + 2, handY - 12, 1, 11);
      }
    } else if (cls === "archer") {
      // Curved composite bow
      g.fillStyle = "#92400e";
      g.fillRect(handX + 1, handY - 9, 2, 16);
      g.fillRect(handX - 1, handY - 10, 2, 3);
      g.fillRect(handX - 1, handY + 6, 2, 3);
      g.fillStyle = "#e2e8f0";
      g.fillRect(handX - 1, handY - 7, 1, 13); // bowstring
      if (isAtk) {
        g.fillStyle = "#fde047";
        g.fillRect(handX - 1, handY - 1, 8, 1); // nocked glowing arrow
      }
    } else {
      // Arcane staff + floating glowing orb
      g.fillStyle = "#78350f";
      g.fillRect(handX + 1, handY - 10, 2, 18);
      const orbBob = Math.round(Math.sin(timeSec * 6) * 1.5);
      const oxOrb = handX + 2;
      const oyOrb = handY - 14 + orbBob;
      g.fillStyle = "#a855f7";
      g.fillRect(oxOrb - 2, oyOrb - 2, 5, 5);
      g.fillStyle = "#e0f2fe";
      g.fillRect(oxOrb - 1, oyOrb - 1, 3, 3);
    }
  }

  function drawHero(ctx, cls, anim, timeSec, x, y, scale = 1.15, flipX = false, hitFlash = null, tiltRad = 0) {
    const sc = (scale || 1.15) * 1.18;
    const walkTilt = anim === "walk" ? Math.sin(timeSec * 13) * 0.06 : 0;
    const totalTilt = (tiltRad || 0) + walkTilt;

    if (hitFlash === "hitflash") {
      _flashCtx.clearRect(0, 0, 72, 72);
      _flashCtx.imageSmoothingEnabled = false;
      _flashCtx.globalCompositeOperation = "source-over";
      paintHeroFrame(_flashCtx, 36, 62, cls, anim, timeSec);
      _flashCtx.globalCompositeOperation = "source-in";
      _flashCtx.fillStyle = "#ffffff";
      _flashCtx.fillRect(0, 0, 72, 72);
      _flashCtx.globalCompositeOperation = "source-over";
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (flipX) ctx.scale(-1, 1);
    if (totalTilt) ctx.rotate(totalTilt);
    ctx.scale(sc, sc);

    if (hitFlash === "hitflash") {
      ctx.drawImage(_flashCanvas, -36, -62);
    } else {
      paintHeroFrame(ctx, 0, 0, cls, anim, timeSec);
    }
    ctx.restore();
  }

  function setEnabled(val) {
    _enabled = !!val;
    try {
      localStorage.setItem(STORAGE_KEY, _enabled ? "1" : "0");
    } catch (_) {}
    if (window.game && window.game.markViewportDirty) {
      window.game.markViewportDirty();
    }
    return _enabled;
  }

  window.ProceduralArt = {
    get enabled() { return _enabled; },
    set enabled(v) { setEnabled(v); },
    setEnabled,
    toggle() { return setEnabled(!_enabled); },
    PALETTE: PAL,
    getGrassTile,
    getCobbleTile,
    drawHero,
    drawTree,
    drawStoneLowWall,
    drawIronLampPost,
    drawPlazaFountain,
    drawWoodenBench,
    drawNoticeBoard,
    drawStonePond,
    drawPortalRunePedestal
  };
})();
