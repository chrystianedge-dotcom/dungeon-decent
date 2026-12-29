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
  _flashCanvas.width = 88;
  _flashCanvas.height = 88;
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

  // ========== Semantic Name-Theme + Rarity + Element Gear Palette System ==========
  const _gearPalCache = new Map();
  const _iconUrlCache = new Map();
  const ELEM_ACCENTS = {
    fire: "#f97316",
    water: "#38bdf8",
    earth: "#a3e635",
    air: "#e9d5ff"
  };
  const RARITY_RAMPS = {
    common:   { outline: "#0f172a", shadow: "#475569", base: "#64748b", hi: "#94a3b8" },
    uncommon: { outline: "#052e16", shadow: "#166534", base: "#22c55e", hi: "#86efac" },
    rare:     { outline: "#0f172a", shadow: "#1d4ed8", base: "#3b82f6", hi: "#bfdbfe" },
    epic:     { outline: "#1e1b4b", shadow: "#581c87", base: "#9333ea", hi: "#e9d5ff" },
    unique:   { outline: "#090d16", shadow: "#334155", base: "#1e293b", hi: "#fbbf24" }
  };

  function normalizeItemName(name) {
    return String(name || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function parseItemTheme(item) {
    const n = normalizeItemName(item && item.name);
    if (!n) return null;
    if (/(fogo|brasa|pira|cataclisma|magma|lava|sol|solar|flamejante)/.test(n)) {
      return { id: "fire", shape: "flame", outline: "#431407", shadow: "#b91c1c", base: "#f97316", hi: "#fde047" };
    }
    if (/(gelo|glacial|geada|cristal|safira|mare|abissal|agua|lagrima)/.test(n)) {
      return { id: "ice", shape: "crystal", outline: "#082f49", shadow: "#0284c7", base: "#38bdf8", hi: "#e0f2fe" };
    }
    if (/(demoniac|sangue|sanguinar|rubi|corrosiv|espinhos|berserker)/.test(n)) {
      return { id: "demon", shape: "demon", outline: "#2d0710", shadow: "#881337", base: "#e11d48", hi: "#fda4af" };
    }
    if (/(obsidiana|basalto|cinza|vulcanica|sombra|vazio|fantasma|eclipse|noite)/.test(n)) {
      return { id: "shadow", shape: "obsidian", outline: "#090d16", shadow: "#1e1b4b", base: "#334155", hi: "#c084fc" };
    }
    if (/(real|soberan|coroa|guardiao|cidadela|ouro|dourado)/.test(n)) {
      return { id: "royal", shape: "royal", outline: "#172554", shadow: "#1d4ed8", base: "#eab308", hi: "#fef9c3" };
    }
    if (/(elfic|bosque|natureza|pantano|veneno|raiz|seiva)/.test(n)) {
      return { id: "nature", shape: "leaf", outline: "#052e16", shadow: "#15803d", base: "#65a30d", hi: "#bef264" };
    }
    if (/(tempestade|vendaval|relampago|falcao|vento|trov)/.test(n)) {
      return { id: "storm", shape: "wing", outline: "#1e293b", shadow: "#64748b", base: "#93c5fd", hi: "#f5f3ff" };
    }
    if (/(couro|carvalho|madeira)/.test(n)) {
      return { id: "wood_leather", shape: "rustic", outline: "#271409", shadow: "#5c3317", base: "#92400e", hi: "#d97706" };
    }
    if (/(bronze)/.test(n)) {
      return { id: "bronze", shape: "rustic", outline: "#291408", shadow: "#7c2d12", base: "#b45309", hi: "#fdba74" };
    }
    if (/(ferro|aco|simples|inicial)/.test(n)) {
      return { id: "steel", shape: "rustic", outline: "#0f172a", shadow: "#475569", base: "#64748b", hi: "#cbd5e1" };
    }
    return null;
  }

  function getGearPalette(item, fallbackPalette) {
    if (!item) return fallbackPalette;
    const rar = item.rarity || "common";
    const broken = typeof item.dur === "number" && item.dur === 0;
    const gems = Array.isArray(item.gems) ? item.gems.filter(Boolean) : [];
    const el = item.nativeElement || gems[0] || "";
    const key = `${item.id || "x"}|${item.name || ""}|${rar}|${broken ? 1 : 0}|${gems.join(",")}`;
    if (_gearPalCache.has(key)) return _gearPalCache.get(key);

    const theme = parseItemTheme(item);
    const rarRamp = RARITY_RAMPS[rar] || fallbackPalette || RARITY_RAMPS.common;
    // Priority: Name Theme -> Rarity finish -> Element/Gems -> Durability 0
    const baseRamp = theme || rarRamp;
    const out = broken
      ? { outline: "#181c24", shadow: "#383e4a", base: "#525a68", hi: "#7c8596", accent: null, shape: theme ? theme.shape : "rustic", themeId: theme ? theme.id : null, broken: true, rarity: rar }
      : {
          outline: baseRamp.outline,
          shadow: baseRamp.shadow,
          base: baseRamp.base,
          hi: rar === "unique" && theme && theme.id !== "ice" && theme.id !== "fire" ? "#fbbf24" : baseRamp.hi,
          accent: ELEM_ACCENTS[el] || (rar === "unique" ? "#fbbf24" : null),
          shape: theme ? theme.shape : "rustic",
          themeId: theme ? theme.id : null,
          broken: false,
          rarity: rar
        };
    if (_gearPalCache.size > 256) _gearPalCache.clear();
    _gearPalCache.set(key, out);
    return out;
  }

  function drawCrackMark(g, x, y) {
    g.strokeStyle = "#090d16";
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(x - 1.5, y - 2);
    g.lineTo(x + 0.5, y);
    g.lineTo(x - 0.5, y + 2);
    g.stroke();
  }

  // ========== Procedural Organic Articulated Hero (3 Classes) ==========
  function drawPoly(g, pts, fill, stroke = null, lw = 1) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  }

  function paintHeroFrame(g, ox, oy, cls, anim, timeSec, gear = null) {
    const isWalk = anim === "walk";
    const isAtk = anim === "attack1" || anim === "attack2";
    const isBlock = anim === "block";

    // Resolve equipped slots (with safe fallbacks when gear is omitted)
    const hasGearObj = !!(gear && typeof gear === "object");
    const eqHelm = hasGearObj ? gear.helmet : { rarity: "common" };
    const eqArmor = hasGearObj ? gear.armor : null;
    const eqLegs = hasGearObj ? gear.legs : null;
    const eqBoots = hasGearObj ? gear.boots : null;
    const eqGloves = hasGearObj ? gear.gloves : null;
    const eqShield = hasGearObj ? gear.shield : { rarity: "common" };
    const eqWeapon = hasGearObj ? (gear[cls] || gear.weapon) : null;

    const pHelm = eqHelm ? getGearPalette(eqHelm, RARITY_RAMPS.common) : null;
    const pArmor = getGearPalette(eqArmor, cls === "warrior" ? RARITY_RAMPS.common : cls === "archer" ? { outline: "#052e16", shadow: "#14532d", base: "#15803d", hi: "#4ade80", rarity: "common" } : { outline: "#1e1b4b", shadow: "#3b0764", base: "#4c1d95", hi: "#c084fc", rarity: "common" });
    const pLegs = getGearPalette(eqLegs, { outline: "#0f172a", shadow: "#1e293b", base: cls === "mage" ? "#312e81" : "#1e293b", hi: "#475569", rarity: "common" });
    const pBoots = getGearPalette(eqBoots, { outline: "#1e120a", shadow: "#451a03", base: cls === "warrior" ? "#64748b" : "#78350f", hi: "#b45309", rarity: "common" });
    const pGloves = getGearPalette(eqGloves, { outline: "#0f172a", shadow: "#475569", base: "#94a3b8", hi: "#cbd5e1", rarity: "common" });
    const pShield = getGearPalette(eqShield, { outline: "#0f172a", shadow: "#1e3a8a", base: "#1e3a8a", hi: "#cbd5e1", rarity: "common" });
    const pWeapon = getGearPalette(eqWeapon, { outline: "#0f172a", shadow: "#64748b", base: "#e2e8f0", hi: "#38bdf8", rarity: "common" });

    // Smooth breathing (head lags slightly behind torso) & walk stride
    const breathTorso = (!isWalk && !isAtk) ? Math.sin(timeSec * 4.2) * 1.1 : 0;
    const breathHead = (!isWalk && !isAtk) ? Math.sin((timeSec - 0.14) * 4.2) * 1.2 : 0;
    const stride = isWalk ? Math.sin(timeSec * 13) : 0;
    const legLiftL = isWalk ? Math.max(0, Math.cos(timeSec * 13)) * 2.5 : 0;
    const legLiftR = isWalk ? Math.max(0, -Math.cos(timeSec * 13)) * 2.5 : 0;

    // Attack anticipation & expressive forward lunge
    let atkPhase = 0;
    let lungeX = 0;
    let atkTilt = 0;
    if (isAtk) {
      atkPhase = ((timeSec * 14) % 6) / 6;
      if (atkPhase < 0.24) {
        lungeX = -2.5;
        atkTilt = -0.10;
      } else {
        const thrust = Math.sin(((atkPhase - 0.24) / 0.76) * Math.PI);
        lungeX = thrust * 5.0;
        atkTilt = thrust * 0.16;
      }
    }

    const cx = ox + lungeX;
    const cy = oy + breathTorso;
    const hy = oy + breathHead;
    const tallOff = cls === "mage" ? -2.5 : 0;
    const eyePulse = 0.78 + Math.sin(timeSec * 5.5) * 0.22;

    // Multi-segment cape/scarf physics with sinusoidal lag
    const speedStretch = isWalk ? 6.5 : isAtk ? 4.0 : 1.0;
    const wave1 = Math.sin(timeSec * (isWalk ? 12 : 4.5) - 0.6) * (isWalk ? 2.4 : 1.2);
    const wave2 = Math.sin(timeSec * (isWalk ? 12 : 4.5) - 1.5) * (isWalk ? 3.4 : 1.8);

    // 1. Flowing Cape / Cloak (curved bezier segments behind body)
    g.save();
    if (atkTilt) {
      g.translate(cx, oy - 6);
      g.rotate(atkTilt);
      g.translate(-cx, -(oy - 6));
    }

    if (cls === "warrior") {
      g.fillStyle = pArmor.rarity === "unique" ? "#7f1d1d" : "#991b1b";
      g.beginPath();
      g.moveTo(cx - 3, cy - 19);
      g.quadraticCurveTo(cx - 10 - speedStretch * 0.6, cy - 16 + wave1, cx - 13 - speedStretch, cy - 8 + wave2);
      g.quadraticCurveTo(cx - 8 - speedStretch * 0.4, cy - 5 + wave1, cx - 2, cy - 10);
      g.closePath();
      g.fill();
      g.strokeStyle = pArmor.rarity === "unique" ? "#fbbf24" : "#f87171";
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(cx - 3, cy - 19);
      g.quadraticCurveTo(cx - 10 - speedStretch * 0.6, cy - 16 + wave1, cx - 13 - speedStretch, cy - 8 + wave2);
      g.stroke();
    } else if (cls === "archer") {
      g.fillStyle = pArmor.shadow;
      g.beginPath();
      g.moveTo(cx - 3, cy - 19);
      g.quadraticCurveTo(cx - 11 - speedStretch * 0.7, cy - 13 + wave1, cx - 11 - speedStretch, cy - 3 + wave2);
      g.quadraticCurveTo(cx - 6, cy - 4 + wave1 * 0.5, cx - 2, cy - 9);
      g.closePath();
      g.fill();
      g.strokeStyle = pArmor.hi;
      g.lineWidth = 0.9;
      g.stroke();
    } else {
      g.fillStyle = pArmor.shadow;
      g.beginPath();
      g.moveTo(cx - 3, cy - 20 + tallOff);
      g.quadraticCurveTo(cx - 12 - speedStretch * 0.6, cy - 12 + wave1, cx - 12 - speedStretch, cy - 1 + wave2);
      g.quadraticCurveTo(cx - 5, cy - 1, cx - 1, cy - 8);
      g.closePath();
      g.fill();
      g.strokeStyle = pArmor.hi;
      g.lineWidth = 1;
      g.stroke();
    }

    // 2. Articulated Legs (wider heroic stance in idle + curved stride in walk)
    const lx1 = cx - 4.5 + stride * 3.4;
    const ly1 = oy - legLiftL;
    const lx2 = cx + 4.0 - stride * 3.4;
    const ly2 = oy - legLiftR;

    g.strokeStyle = pLegs.base;
    g.lineWidth = 3.2;
    g.lineCap = "round";
    g.beginPath(); g.moveTo(cx - 3.0, cy - 8); g.quadraticCurveTo(cx - 3.8 + stride * 1.5, oy - 4, lx1, ly1 - 1.5); g.stroke();
    g.beginPath(); g.moveTo(cx + 2.8, cy - 8); g.quadraticCurveTo(cx + 3.2 - stride * 1.5, oy - 4, lx2, ly2 - 1.5); g.stroke();
    if (pLegs.accent) {
      g.fillStyle = pLegs.accent;
      g.fillRect(Math.round(lx1), Math.round(oy - 5), 1, 2);
      g.fillRect(Math.round(lx2), Math.round(oy - 5), 1, 2);
    }
    if (pLegs.broken) drawCrackMark(g, lx2, oy - 4);

    // Tapered boots (+ cuffed/buckled detail on rare/epic/unique)
    g.fillStyle = pBoots.base;
    g.beginPath(); g.ellipse(lx1 + 0.8, ly1 - 1, 2.7, 1.6, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(lx2 + 0.8, ly2 - 1, 2.7, 1.6, 0, 0, Math.PI * 2); g.fill();
    if (pBoots.rarity === "rare" || pBoots.rarity === "epic" || pBoots.rarity === "unique") {
      g.fillStyle = pBoots.hi;
      g.fillRect(Math.round(lx1 - 1), Math.round(ly1 - 3), 3, 1.5);
      g.fillRect(Math.round(lx2 - 1), Math.round(ly2 - 3), 3, 1.5);
    }
    if (pBoots.accent) {
      g.fillStyle = pBoots.accent;
      g.fillRect(Math.round(lx2 + 1), Math.round(ly2 - 2), 1.5, 1.5);
    }
    if (pBoots.broken) drawCrackMark(g, lx1, ly1 - 1);

    // 3. Tapered Heroic Torso & Angled Pauldrons
    if (cls === "warrior") {
      drawPoly(g, [[cx - 7.2, cy - 19], [cx + 7.2, cy - 19], [cx + 3.3, cy - 8], [cx - 3.3, cy - 8]], pArmor.shadow, pArmor.outline, 1);
      drawPoly(g, [[cx - 5.5, cy - 18], [cx + 5.5, cy - 18], [cx + 2.6, cy - 12], [cx - 2.6, cy - 12]], pArmor.base);
      g.fillStyle = pArmor.rarity === "unique" ? "#fbbf24" : "#d97706";
      g.fillRect(Math.round(cx - 3.5), Math.round(cy - 10), 7, 2);
      g.fillStyle = "#dc2626";
      g.beginPath(); g.ellipse(cx, cy - 19, 5.5, 2.2, 0, 0, Math.PI * 2); g.fill();
      if (pArmor.rarity === "unique") {
        g.fillStyle = "#fbbf24";
        g.fillRect(Math.round(cx - 1), Math.round(cy - 20), 2, 2); // cape clasp brooch
      }
      drawPoly(g, [[cx - 9, cy - 16], [cx - 5, cy - 21], [cx - 3, cy - 16]], pArmor.hi, pArmor.outline, 0.9);
      drawPoly(g, [[cx + 3, cy - 16], [cx + 5, cy - 21], [cx + 9.5, cy - 16]], pArmor.hi, pArmor.outline, 0.9);
      g.strokeStyle = pArmor.rarity === "unique" ? "#fde047" : "#f8fafc"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx + 5, cy - 21); g.lineTo(cx + 9.5, cy - 16); g.stroke();
    } else if (cls === "archer") {
      drawPoly(g, [[cx - 7.5, cy - 22], [cx - 4.5, cy - 21], [cx - 5.5, cy - 12], [cx - 8.5, cy - 13]], "#78350f", "#0f172a", 0.8);
      g.fillStyle = "#fde047";
      g.fillRect(Math.round(cx - 8), Math.round(cy - 24), 1, 2);
      g.fillRect(Math.round(cx - 6), Math.round(cy - 23), 1, 2);
      drawPoly(g, [[cx - 5.5, cy - 19], [cx + 5.5, cy - 19], [cx + 3.6, cy - 8], [cx - 3.6, cy - 8]], pArmor.base, pArmor.outline, 1);
      g.strokeStyle = "#92400e"; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(cx - 4.5, cy - 18); g.lineTo(cx + 3.5, cy - 10); g.stroke();
      g.fillStyle = pArmor.rarity === "unique" ? "#fbbf24" : "#78350f";
      g.fillRect(Math.round(cx - 4), Math.round(cy - 10), 8, 2);
      g.fillStyle = pArmor.hi;
      g.beginPath(); g.ellipse(cx + 5.5, cy - 17.5, 3, 2, -0.35, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx - 5.5, cy - 17.5, 3, 2, 0.35, 0, Math.PI * 2); g.fill();
    } else {
      drawPoly(g, [[cx - 5.5, cy - 20 + tallOff], [cx + 5.5, cy - 20 + tallOff], [cx + 6.5, cy - 4], [cx - 6.5, cy - 4]], pArmor.base, pArmor.outline, 1);
      drawPoly(g, [[cx - 1.5, cy - 18 + tallOff], [cx + 1.5, cy - 18 + tallOff], [cx + 2.5, cy - 5], [cx - 2.5, cy - 5]], pArmor.hi);
      g.fillStyle = pArmor.rarity === "unique" ? "#fde047" : "#fbbf24";
      g.fillRect(Math.round(cx - 4), Math.round(cy - 12 + tallOff), 8, 2);
      g.strokeStyle = pArmor.hi; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx + 5.5, cy - 20 + tallOff); g.lineTo(cx + 6.5, cy - 6); g.stroke();
    }
    if (pArmor.accent) {
      g.fillStyle = pArmor.accent;
      g.fillRect(Math.round(cx - 1), Math.round(cy - 16 + tallOff), 2, 2);
    }
    if (pArmor.broken) drawCrackMark(g, cx, cy - 14 + tallOff);

    // 4. Head / Helmet (Uncovered head+hair when helmet is unequipped!)
    if (!pHelm) {
      // Uncovered head & hair
      const my = hy + tallOff;
      g.fillStyle = "#f5cba7";
      g.beginPath(); g.arc(cx, my - 23, 4.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = cls === "warrior" ? "#451a03" : cls === "archer" ? "#92400e" : "#cbd5e1";
      g.beginPath(); g.arc(cx, my - 24.5, 4.8, Math.PI, 0); g.fill();
      g.fillStyle = "#0f172a";
      g.fillRect(Math.round(cx + 1), Math.round(my - 23), 1.5, 1.5);
      g.fillRect(Math.round(cx + 3.2), Math.round(my - 23), 1.3, 1.5);
    } else if (cls === "warrior") {
      g.fillStyle = pHelm.base;
      g.beginPath();
      g.arc(cx, hy - 24, 5.8, Math.PI, 0);
      g.lineTo(cx + 5.2, hy - 19);
      g.lineTo(cx - 5.2, hy - 19);
      g.closePath();
      g.fill();
      g.strokeStyle = pHelm.outline; g.lineWidth = 0.9; g.stroke();
      // Larger horns/crest for Unique helm
      const hornLen = pHelm.rarity === "unique" ? 3 : 0;
      g.strokeStyle = pHelm.hi; g.lineWidth = pHelm.rarity === "unique" ? 2.1 : 1.7;
      g.beginPath(); g.moveTo(cx - 4, hy - 27); g.quadraticCurveTo(cx - 8 - hornLen * 0.5, hy - 31 - hornLen, cx - 6 - hornLen * 0.3, hy - 34 - hornLen); g.stroke();
      g.beginPath(); g.moveTo(cx + 4, hy - 27); g.quadraticCurveTo(cx + 8 + hornLen * 0.5, hy - 31 - hornLen, cx + 6 + hornLen * 0.3, hy - 34 - hornLen); g.stroke();
      drawPoly(g, [[cx - 2.5, hy - 25], [cx + 5, hy - 25], [cx + 4.2, hy - 21], [cx - 2.5, hy - 21]], "#090d16");
      g.fillStyle = pHelm.accent || `rgba(224, 242, 254, ${eyePulse})`;
      g.fillRect(Math.round(cx), Math.round(hy - 24), 2, 2);
      g.fillRect(Math.round(cx + 3), Math.round(hy - 24), 2, 2);
      g.strokeStyle = pHelm.hi; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, hy - 24, 5.4, -Math.PI * 0.45, 0); g.stroke();
    } else if (cls === "archer") {
      g.fillStyle = pHelm.base;
      g.beginPath();
      g.moveTo(cx - 7.5, hy - 24);
      g.quadraticCurveTo(cx - 1, hy - 32 - (pHelm.rarity === "unique" ? 2 : 0), cx + 6, hy - 25);
      g.quadraticCurveTo(cx + 5, hy - 19, cx - 5, hy - 19);
      g.closePath();
      g.fill();
      g.strokeStyle = pHelm.hi; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx - 1, hy - 29); g.quadraticCurveTo(cx + 4, hy - 27, cx + 6, hy - 25); g.stroke();
      g.fillStyle = "#090d16";
      g.beginPath(); g.ellipse(cx + 1.5, hy - 22.5, 3.6, 2.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = pHelm.accent || `rgba(74, 222, 128, ${eyePulse})`;
      g.fillRect(Math.round(cx + 1), Math.round(hy - 23), 1.8, 1.5);
      g.fillRect(Math.round(cx + 3.5), Math.round(hy - 23), 1.5, 1.5);
    } else {
      const my = hy + tallOff;
      g.fillStyle = pHelm.base;
      g.beginPath();
      g.moveTo(cx - 8, my - 25);
      g.quadraticCurveTo(cx, my - 27.5, cx + 8, my - 25);
      g.quadraticCurveTo(cx, my - 23.5, cx - 8, my - 25);
      g.fill();
      g.beginPath();
      g.moveTo(cx - 5, my - 25.5);
      g.quadraticCurveTo(cx - 3, my - 35 - (pHelm.rarity === "unique" ? 2 : 0), cx - 6, my - 37 - (pHelm.rarity === "unique" ? 2 : 0));
      g.quadraticCurveTo(cx + 2, my - 34, cx + 5, my - 25.5);
      g.closePath();
      g.fill();
      g.strokeStyle = pHelm.hi; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx - 4.5, my - 26); g.lineTo(cx + 4.5, my - 26); g.stroke();
      g.fillStyle = "#070912";
      g.beginPath(); g.ellipse(cx + 1, my - 22, 4, 2.8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = pHelm.accent || `rgba(56, 189, 248, ${eyePulse})`;
      g.fillRect(Math.round(cx + 0.5), Math.round(my - 22.5), 1.8, 1.5);
      g.fillRect(Math.round(cx + 3.2), Math.round(my - 22.5), 1.5, 1.5);
    }
    if (pHelm && pHelm.broken) drawCrackMark(g, cx + 2, hy - 26 + tallOff);

    // 5. Gloves / Gauntlets + Dynamic Weapons & Offhand Shield
    const handX = cx + 6 + (isAtk ? 2.5 : 0);
    const handY = cy - 13 + (isAtk ? -1.5 : 0);
    // Front gauntlet/glove
    g.fillStyle = pGloves.base;
    g.fillRect(Math.round(handX - 1.5), Math.round(handY - 1.5), 3.5, 3.5);
    if (pGloves.accent) {
      g.fillStyle = pGloves.accent;
      g.fillRect(Math.round(handX - 1), Math.round(handY - 1), 1.5, 1.5);
    }

    if (cls === "warrior") {
      if (eqShield) {
        const shX = isBlock ? cx + 4 : cx - 9.5;
        const shY = cy - 11.5;
        drawPoly(g, [[shX - 3, shY - 4], [shX + 3, shY - 4], [shX + 3, shY + 2], [shX, shY + 6], [shX - 3, shY + 2]], pShield.base, pShield.hi, pShield.rarity === "unique" ? 1.3 : 1);
        g.fillStyle = pShield.accent || (pShield.rarity === "unique" ? "#fbbf24" : "#f59e0b");
        g.fillRect(Math.round(shX - 1), Math.round(shY - 2), 2, 4);
        if (pShield.broken) drawCrackMark(g, shX, shY);
      }

      const swAng = isAtk ? (-0.75 + atkPhase * 2.4) : 0.52;
      g.save();
      g.translate(handX + 2.2, handY);
      g.rotate(swAng);
      g.fillStyle = "#78350f"; g.fillRect(-1, -1, 3, 4);
      g.fillStyle = pWeapon.rarity === "unique" ? "#fbbf24" : pWeapon.hi; g.fillRect(-3, -2, 7, 2);
      if (pWeapon.shape === "demon") {
        // Winged aggressive crossguard
        drawPoly(g, [[-4, -2], [-2, -4], [2, -4], [4, -2]], pWeapon.hi);
      }
      const bladeW = pWeapon.shape === "wing" ? 1.3 : (pWeapon.rarity === "unique" || pWeapon.rarity === "epic" ? 2.2 : 1.5);
      drawPoly(g, [[-bladeW, -2], [-1.1, -15], [0.5, -18], [2.1, -15], [bladeW, -2]], pWeapon.base, pWeapon.accent || pWeapon.hi, 1.0);
      if (pWeapon.shape === "flame") {
        // Flame serration tips
        g.fillStyle = pWeapon.hi;
        g.fillRect(-3, -8, 2, 2);
        g.fillRect(2, -12, 2, 2);
      } else if (pWeapon.shape === "crystal") {
        // Sharp specular facet highlight
        g.fillStyle = "#ffffff";
        g.fillRect(0, -14, 1, 9);
      }
      if (pWeapon.broken) drawCrackMark(g, 0.5, -10);
      g.restore();
    } else if (cls === "archer") {
      const pull = isAtk ? Math.sin(atkPhase * Math.PI) * 3.5 : 0;
      g.strokeStyle = pWeapon.rarity === "common" ? "#b45309" : pWeapon.base;
      g.lineWidth = pWeapon.rarity === "unique" ? 2.4 : 2.0;
      g.beginPath();
      g.moveTo(handX - 1, handY - 9);
      g.quadraticCurveTo(handX + 6, handY, handX - 1, handY + 9);
      g.stroke();
      g.strokeStyle = pWeapon.accent || "#e2e8f0"; g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(handX - 1, handY - 9);
      g.lineTo(handX - 1.5 - pull, handY);
      g.lineTo(handX - 1, handY + 9);
      g.stroke();
      if (isAtk) {
        g.strokeStyle = pWeapon.accent || "#fde047"; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(handX - 1.5 - pull, handY); g.lineTo(handX + 9, handY); g.stroke();
      }
      if (pWeapon.broken) drawCrackMark(g, handX + 2, handY);
    } else {
      const stAng = isAtk ? (-0.3 + Math.sin(atkPhase * Math.PI) * 0.85) : 0.12;
      g.save();
      g.translate(handX, handY);
      g.rotate(stAng);
      g.strokeStyle = pWeapon.rarity === "unique" ? "#475569" : "#78350f"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -13); g.stroke();
      g.strokeStyle = pWeapon.hi; g.lineWidth = 1.5;
      g.beginPath(); g.arc(0, -15, 2.5, 0, Math.PI); g.stroke();
      const orbY = -18 + Math.sin(timeSec * 6) * 1.3;
      const orbCol = pWeapon.accent || (pWeapon.rarity === "unique" ? "#fbbf24" : pWeapon.base === "#64748b" ? "#a855f7" : pWeapon.base);
      g.fillStyle = orbCol;
      g.beginPath(); g.arc(0, orbY, 3.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#e0f2fe";
      g.beginPath(); g.arc(-0.5, orbY - 0.5, 1.5, 0, Math.PI * 2); g.fill();
      for (let oi = 0; oi < 2; oi++) {
        const oa = timeSec * 5 + oi * Math.PI;
        g.fillStyle = pWeapon.accent || (oi === 0 ? "#38bdf8" : "#f0abfc");
        g.fillRect(Math.round(Math.cos(oa) * 5), Math.round(orbY + Math.sin(oa) * 3), 1.6, 1.6);
      }
      if (pWeapon.broken) drawCrackMark(g, 0, -5);
      g.restore();
    }
    g.restore();
  }

  function drawHero(ctx, cls, anim, timeSec, x, y, scale = 1.15, flipX = false, hitFlash = null, tiltRad = 0, gear = null) {
    const sc = (scale || 1.15) * 1.18;
    const isWalk = anim === "walk";
    const walkTilt = isWalk ? 0.08 + Math.sin(timeSec * 13) * 0.04 : 0;
    const totalTilt = (tiltRad || 0) + walkTilt;
    const squashY = isWalk ? 1 - Math.abs(Math.sin(timeSec * 13)) * 0.04 : 1;
    const squashX = isWalk ? 1 + Math.abs(Math.sin(timeSec * 13)) * 0.03 : 1;

    if (hitFlash === "hitflash") {
      _flashCtx.clearRect(0, 0, 88, 88);
      _flashCtx.imageSmoothingEnabled = false;
      _flashCtx.globalCompositeOperation = "source-over";
      paintHeroFrame(_flashCtx, 44, 72, cls, anim, timeSec, gear);
      _flashCtx.globalCompositeOperation = "source-in";
      _flashCtx.fillStyle = "#ffffff";
      _flashCtx.fillRect(0, 0, 88, 88);
      _flashCtx.globalCompositeOperation = "source-over";
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (flipX) ctx.scale(-1, 1);
    if (totalTilt) ctx.rotate(totalTilt);
    ctx.scale(sc * squashX, sc * squashY);

    if (hitFlash === "hitflash") {
      ctx.drawImage(_flashCanvas, -44, -72);
    } else {
      paintHeroFrame(ctx, 0, 0, cls, anim, timeSec, gear);
    }
    ctx.restore();
  }

  // ========== Procedural Item Icon Generator (32x32 Cached) ==========
  function drawItemIcon(ctx, item, x = 0, y = 0, size = 32) {
    if (!item) return;
    const pal = getGearPalette(item, RARITY_RAMPS.common);
    const slot = item.slot || "weapon";
    const wCls = item.weaponClass || "warrior";
    const sc = size / 32;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(sc, sc);

    // Subtle rarity corner aura for Rare / Epic / Unique
    if (!pal.broken && (pal.rarity === "rare" || pal.rarity === "epic" || pal.rarity === "unique")) {
      ctx.fillStyle = pal.rarity === "unique" ? "rgba(251, 191, 36, 0.16)" : pal.rarity === "epic" ? "rgba(168, 85, 247, 0.16)" : "rgba(59, 130, 246, 0.14)";
      ctx.beginPath(); ctx.arc(16, 16, 12, 0, Math.PI * 2); ctx.fill();
    }

    if (slot === "weapon" && wCls === "warrior") {
      // Diagonal themed sword
      ctx.save();
      ctx.translate(16, 16);
      ctx.rotate(0.72);
      ctx.fillStyle = "#78350f"; ctx.fillRect(-1.5, 4, 3, 6);
      ctx.fillStyle = pal.hi; ctx.fillRect(-4.5, 2, 9, 2.5);
      if (pal.shape === "demon") drawPoly(ctx, [[-6, 2], [-3, -1], [3, -1], [6, 2]], pal.hi);
      drawPoly(ctx, [[-2.4, 2], [-2, -10], [0, -14], [2, -10], [2.4, 2]], pal.base, pal.outline, 1.1);
      ctx.fillStyle = pal.hi; ctx.fillRect(-0.5, -11, 1.2, 11);
      if (pal.shape === "flame") { ctx.fillStyle = pal.hi; ctx.fillRect(-4, -5, 2, 2); ctx.fillRect(2, -8, 2, 2); }
      ctx.restore();
    } else if (slot === "weapon" && wCls === "archer") {
      ctx.strokeStyle = pal.base; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(10, 5); ctx.quadraticCurveTo(25, 16, 10, 27); ctx.stroke();
      ctx.strokeStyle = pal.hi; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(10, 5); ctx.lineTo(10, 27); ctx.stroke();
      if (pal.shape === "leaf" || pal.shape === "wing") {
        ctx.fillStyle = pal.hi; ctx.fillRect(19, 14, 3, 4);
      }
    } else if (slot === "weapon" && wCls === "mage") {
      ctx.strokeStyle = pal.shadow; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(9, 27); ctx.lineTo(20, 10); ctx.stroke();
      ctx.fillStyle = pal.base; ctx.beginPath(); ctx.arc(21, 9, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.hi; ctx.beginPath(); ctx.arc(20, 8, 2, 0, Math.PI * 2); ctx.fill();
    } else if (slot === "helmet") {
      drawPoly(ctx, [[8, 23], [8, 13], [16, 7], [24, 13], [24, 23]], pal.base, pal.outline, 1.2);
      ctx.fillStyle = pal.hi; ctx.fillRect(11, 10, 10, 3);
      ctx.fillStyle = "#090d16"; ctx.fillRect(11, 16, 10, 4);
      if (pal.shape === "demon" || pal.rarity === "unique") {
        ctx.strokeStyle = pal.hi; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(9, 12); ctx.lineTo(5, 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(23, 12); ctx.lineTo(27, 6); ctx.stroke();
      }
    } else if (slot === "armor") {
      drawPoly(ctx, [[6, 8], [26, 8], [23, 25], [9, 25]], pal.base, pal.outline, 1.2);
      drawPoly(ctx, [[10, 10], [22, 10], [20, 17], [12, 17]], pal.hi);
    } else if (slot === "shield") {
      drawPoly(ctx, [[8, 6], [24, 6], [24, 18], [16, 27], [8, 18]], pal.base, pal.hi, 1.4);
      ctx.fillStyle = pal.shadow; ctx.fillRect(14, 10, 4, 10);
    } else if (slot === "legs") {
      drawPoly(ctx, [[9, 6], [23, 6], [22, 26], [17, 26], [16, 15], [15, 26], [10, 26]], pal.base, pal.outline, 1.1);
    } else if (slot === "boots") {
      drawPoly(ctx, [[8, 8], [15, 8], [15, 20], [24, 21], [24, 25], [8, 25]], pal.base, pal.outline, 1.1);
      ctx.fillStyle = pal.hi; ctx.fillRect(8, 8, 7, 3);
    } else if (slot === "gloves") {
      drawPoly(ctx, [[9, 11], [21, 11], [23, 22], [11, 24]], pal.base, pal.outline, 1.1);
      ctx.fillStyle = pal.hi; ctx.fillRect(10, 11, 10, 3);
    } else if (slot === "ring") {
      ctx.strokeStyle = pal.base; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(16, 17, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = pal.hi; ctx.beginPath(); ctx.arc(16, 10, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = pal.hi; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(16, 13, 7, 0.2, Math.PI - 0.2); ctx.stroke();
      drawPoly(ctx, [[16, 17], [21, 22], [16, 27], [11, 22]], pal.base, pal.hi, 1);
    }

    // Element / Gem dots
    const gems = Array.isArray(item.gems) ? item.gems.filter(Boolean) : [];
    if (!pal.broken && (gems.length > 0 || item.nativeElement)) {
      const list = gems.length > 0 ? gems.slice(0, 3) : [item.nativeElement];
      list.forEach((el, idx) => {
        ctx.fillStyle = ELEM_ACCENTS[el] || pal.hi;
        ctx.fillRect(4 + idx * 5, 25, 3.5, 3.5);
      });
    }
    if (pal.broken) drawCrackMark(ctx, 16, 16);
    ctx.restore();
  }

  function getItemIconUrl(item) {
    if (!item) return "";
    const broken = typeof item.dur === "number" && item.dur === 0;
    const gems = Array.isArray(item.gems) ? item.gems.filter(Boolean) : [];
    const key = `${item.id || "x"}|${item.name || ""}|${item.rarity || "common"}|${broken ? 1 : 0}|${gems.join(",")}`;
    if (_iconUrlCache.has(key)) return _iconUrlCache.get(key);
    const { c, g } = makeOffscreen(32, 32);
    drawItemIcon(g, item, 0, 0, 32);
    const url = c.toDataURL();
    if (_iconUrlCache.size > 256) _iconUrlCache.clear();
    _iconUrlCache.set(key, url);
    return url;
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
    parseItemTheme,
    getGearPalette,
    drawItemIcon,
    getItemIconUrl,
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
