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

  const HERO_W = 80;
  const HERO_H = 96;
  const HERO_ANCHOR_X = 40;
  const HERO_ANCHOR_Y = 84;
  const _tileCache = new Map();
  const _heroFrameCache = new Map();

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
    // Priority: Name Theme -> Rarity finish -> Element/Gems -> Durability 0 (4-5 tone sel-out ramp, zero #000)
    const baseRamp = theme || rarRamp;
    const out = broken
      ? {
          outline: "#222733",
          deepShadow: "#2e3442",
          shadow: "#3e4554",
          base: "#565f70",
          hi: "#7c8596",
          spec: "#949dad",
          accent: null,
          shape: theme ? theme.shape : "rustic",
          themeId: theme ? theme.id : null,
          broken: true,
          rarity: rar
        }
      : {
          outline: baseRamp.outline,
          deepShadow: baseRamp.outline,
          shadow: baseRamp.shadow,
          base: baseRamp.base,
          hi: rar === "unique" && theme && theme.id !== "ice" && theme.id !== "fire" ? "#fbbf24" : baseRamp.hi,
          spec: rar === "unique" ? "#fef9c3" : "#f8fafc",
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

  function drawCrackMark(g, x, y, outlineCol = "#1e2430") {
    g.strokeStyle = outlineCol;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x - 2.5, y - 3);
    g.lineTo(x + 1.0, y);
    g.lineTo(x - 1.0, y + 3.5);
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

  function paintHeroFrame80x96(g, ox, oy, cls, anim, phase01, gear = null) {
    // Paint in 2x detail space (80x96) anchored at (ox, oy) = (40, 84)
    g.save();
    g.translate(ox, oy);
    g.scale(2, 2);

    const isWalk = anim === "walk";
    const isAtk = anim === "attack1" || anim === "attack2";
    const isBlock = anim === "block";
    const tau = Math.PI * 2;
    const ang = phase01 * tau;

    // Resolve equipped slots (each slot keeps its own independent theme/rarity/element palette!)
    const hasGearObj = !!(gear && typeof gear === "object");
    const eqHelm = hasGearObj ? gear.helmet : { rarity: "common" };
    const eqArmor = hasGearObj ? gear.armor : null;
    const eqLegs = hasGearObj ? gear.legs : null;
    const eqBoots = hasGearObj ? gear.boots : null;
    const eqGloves = hasGearObj ? gear.gloves : null;
    const eqShield = hasGearObj ? gear.shield : { rarity: "common" };
    const eqWeapon = hasGearObj ? (gear[cls] || gear.weapon) : null;

    const pHelm = eqHelm ? getGearPalette(eqHelm, RARITY_RAMPS.common) : null;
    const pArmor = getGearPalette(eqArmor, cls === "warrior"
      ? { ...RARITY_RAMPS.common, deepShadow: "#1e293b", spec: "#f8fafc" }
      : cls === "archer"
        ? { outline: "#052e16", deepShadow: "#0b3b1e", shadow: "#14532d", base: "#15803d", hi: "#4ade80", spec: "#bbf7d0", rarity: "common" }
        : { outline: "#1e1b4b", deepShadow: "#2e1065", shadow: "#3b0764", base: "#4c1d95", hi: "#c084fc", spec: "#f3e8ff", rarity: "common" });
    const pLegs = getGearPalette(eqLegs, { outline: "#111827", deepShadow: "#172033", shadow: "#1e293b", base: cls === "mage" ? "#312e81" : "#334155", hi: "#475569", spec: "#94a3b8", rarity: "common" });
    const pBoots = getGearPalette(eqBoots, { outline: "#271409", deepShadow: "#3b1d0d", shadow: "#5c2d16", base: cls === "warrior" ? "#64748b" : "#78350f", hi: "#b45309", spec: "#fde68a", rarity: "common" });
    const pGloves = getGearPalette(eqGloves, { outline: "#111827", deepShadow: "#334155", shadow: "#475569", base: "#94a3b8", hi: "#cbd5e1", spec: "#f8fafc", rarity: "common" });
    const pShield = getGearPalette(eqShield, { outline: "#0f172a", deepShadow: "#172554", shadow: "#1e3a8a", base: "#2563eb", hi: "#cbd5e1", spec: "#f8fafc", rarity: "common" });
    const pWeapon = getGearPalette(eqWeapon, { outline: "#1e293b", deepShadow: "#334155", shadow: "#64748b", base: "#e2e8f0", hi: "#38bdf8", spec: "#ffffff", rarity: "common" });

    // Discrete-frame animation curves
    const breathTorso = (!isWalk && !isAtk) ? Math.sin(ang) * 0.9 : 0;
    const breathHead = (!isWalk && !isAtk) ? Math.sin(ang - 0.55) * 1.0 : 0;
    const stride = isWalk ? Math.sin(ang) : 0;
    const legLiftL = isWalk ? Math.max(0, Math.cos(ang)) * 2.4 : 0;
    const legLiftR = isWalk ? Math.max(0, -Math.cos(ang)) * 2.4 : 0;

    let lungeX = 0;
    let atkTilt = 0;
    if (isAtk) {
      if (phase01 < 0.24) {
        lungeX = -2.2;
        atkTilt = -0.09;
      } else {
        const thrust = Math.sin(((phase01 - 0.24) / 0.76) * Math.PI);
        lungeX = thrust * 4.6;
        atkTilt = thrust * 0.15;
      }
    }

    // Slight 3/4 forward lean & hero center
    const cx = lungeX + 0.5;
    const cy = breathTorso;
    const hy = breathHead;
    const tallOff = cls === "mage" ? -2.2 : 0;
    const eyePulse = 0.80 + Math.sin(ang * 2) * 0.20;

    const speedStretch = isWalk ? 6.0 : isAtk ? 3.8 : 1.0;
    const wave1 = Math.sin(ang - 0.6) * (isWalk ? 2.2 : 1.0);
    const wave2 = Math.sin(ang - 1.5) * (isWalk ? 3.0 : 1.6);

    if (atkTilt) {
      g.translate(cx, -6);
      g.rotate(atkTilt);
      g.translate(-cx, 6);
    }

    // 1. Layered Cape / Cloak behind 3/4 torso (with fold crease & contact shadow)
    const capeBase = cls === "warrior" ? "#991b1b" : pArmor.shadow;
    const capeDeep = cls === "warrior" ? "#5c0f14" : (pArmor.deepShadow || pArmor.outline);
    const capeHi = cls === "warrior" ? (pArmor.rarity === "unique" ? "#fbbf24" : "#f87171") : pArmor.hi;
    g.fillStyle = capeBase;
    g.beginPath();
    g.moveTo(cx - 3.5, cy - 19 + tallOff);
    g.quadraticCurveTo(cx - 11 - speedStretch * 0.65, cy - 14 + wave1, cx - 12.5 - speedStretch, cy - 4 + wave2);
    g.quadraticCurveTo(cx - 7 - speedStretch * 0.35, cy - 2 + wave1 * 0.6, cx - 2, cy - 9);
    g.closePath();
    g.fill();
    // Cape fold shadow + colored outline
    g.strokeStyle = capeDeep;
    g.lineWidth = 0.9;
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 4.5, cy - 16 + tallOff);
    g.quadraticCurveTo(cx - 9 - speedStretch * 0.4, cy - 11 + wave1 * 0.7, cx - 10.5 - speedStretch * 0.7, cy - 5 + wave2 * 0.8);
    g.stroke();
    // Rim highlight on top cape edge
    g.strokeStyle = capeHi;
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(cx - 3.5, cy - 19 + tallOff);
    g.quadraticCurveTo(cx - 10 - speedStretch * 0.55, cy - 15 + wave1, cx - 12 - speedStretch, cy - 6 + wave2);
    g.stroke();

    // 2. Articulated 3/4 Legs (Thigh -> Knee Guard -> Shin -> Cuffed Boot)
    const lx1 = cx - 4.2 + stride * 3.2;
    const ly1 = -legLiftL;
    const lx2 = cx + 3.8 - stride * 3.2;
    const ly2 = -legLiftR;

    const drawLeg = (hipX, footX, footY, isBack) => {
      const kneeX = (hipX + footX) * 0.5 + 0.6;
      const kneeY = -4.2 + footY * 0.5;
      // Sel-out outline
      g.strokeStyle = pLegs.outline;
      g.lineWidth = 4.2;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(hipX, cy - 8); g.lineTo(kneeX, kneeY); g.lineTo(footX, footY - 1.5); g.stroke();
      // Base/shadow fill
      g.strokeStyle = isBack ? pLegs.shadow : pLegs.base;
      g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(hipX, cy - 8); g.lineTo(kneeX, kneeY); g.lineTo(footX, footY - 1.5); g.stroke();
      // Knee guard + highlight
      g.fillStyle = isBack ? pLegs.base : pLegs.hi;
      g.fillRect(kneeX - 1.2, kneeY - 1, 2.4, 1.8);
      // Boot (sel-out + base + specular cuff/buckle)
      g.fillStyle = pBoots.outline;
      g.beginPath(); g.ellipse(footX + 0.9, footY - 1.1, 3.2, 2.0, 0, 0, tau); g.fill();
      g.fillStyle = isBack ? pBoots.shadow : pBoots.base;
      g.beginPath(); g.ellipse(footX + 0.9, footY - 1.2, 2.5, 1.4, 0, 0, tau); g.fill();
      if (pBoots.rarity === "rare" || pBoots.rarity === "epic" || pBoots.rarity === "unique") {
        g.fillStyle = pBoots.hi;
        g.fillRect(footX - 1.2, footY - 3.2, 3.4, 1.4); // cuffed boot top / buckle
      }
      if (pBoots.accent && !isBack) {
        g.fillStyle = pBoots.accent;
        g.fillRect(footX + 1.2, footY - 2.0, 1.4, 1.4);
      }
    };
    drawLeg(cx - 2.6, lx1, ly1, true);
    drawLeg(cx + 2.8, lx2, ly2, false);
    if (pLegs.broken) drawCrackMark(g, lx2, -4.5, pLegs.outline);
    if (pBoots.broken) drawCrackMark(g, lx1, ly1 - 1, pBoots.outline);

    // 3. 3/4 Tapered Torso, Tabard/Belt, Rivets, Contact Shadows & Layered Pauldrons
    // Contact shadow under waist onto thighs
    g.fillStyle = pLegs.outline;
    g.fillRect(cx - 4, cy - 8.5, 8, 1.4);

    if (cls === "warrior") {
      // Tapered 3/4 breastplate (sel-out -> shadow -> base -> specular)
      drawPoly(g, [[cx - 7.2, cy - 19.5], [cx + 7.4, cy - 19.5], [cx + 3.6, cy - 8], [cx - 3.6, cy - 8]], pArmor.shadow, pArmor.outline, 1.0);
      drawPoly(g, [[cx - 5.2, cy - 18.5], [cx + 5.8, cy - 18.5], [cx + 2.8, cy - 11.5], [cx - 2.8, cy - 11.5]], pArmor.base);
      // Diagonal metallic specular gleam
      g.strokeStyle = pArmor.spec || "#f8fafc";
      g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(cx - 1.5, cy - 17.5); g.lineTo(cx + 3.5, cy - 13); g.stroke();
      // Front tabard & gold belt + buckle
      drawPoly(g, [[cx - 1.8, cy - 10], [cx + 2.2, cy - 10], [cx + 1.8, cy - 4.5], [cx - 1.4, cy - 4.5]], "#991b1b", pArmor.outline, 0.7);
      g.fillStyle = pArmor.rarity === "unique" ? "#fbbf24" : "#d97706";
      g.fillRect(cx - 3.8, cy - 10.2, 7.6, 2.0);
      g.fillStyle = pArmor.spec || "#fef9c3";
      g.fillRect(cx - 0.8, cy - 10.2, 2.0, 2.0); // belt buckle
      // Crimson collar + cape clasp brooch
      g.fillStyle = "#b91c1c";
      g.beginPath(); g.ellipse(cx + 0.2, cy - 19.2, 5.4, 2.0, 0, 0, tau); g.fill();
      if (pArmor.rarity === "unique") {
        g.fillStyle = "#fbbf24";
        g.fillRect(cx - 0.8, cy - 20.2, 2.2, 2.0);
      }
      // Contact shadow under pauldrons + layered angled pauldrons + rivets + rim-light
      g.fillStyle = pArmor.outline;
      g.fillRect(cx - 8.5, cy - 16.5, 4, 1.5);
      g.fillRect(cx + 4.5, cy - 16.5, 4.5, 1.5);
      drawPoly(g, [[cx - 9.2, cy - 16], [cx - 5.2, cy - 21.5], [cx - 2.6, cy - 16.2]], pArmor.hi, pArmor.outline, 0.9);
      drawPoly(g, [[cx + 2.8, cy - 16.2], [cx + 5.2, cy - 21.5], [cx + 9.6, cy - 16]], pArmor.hi, pArmor.outline, 0.9);
      g.fillStyle = pArmor.spec || "#f8fafc";
      g.fillRect(cx + 5.8, cy - 19.5, 1.0, 1.0); // pauldron rivet
      g.strokeStyle = pArmor.rarity === "unique" ? "#fde047" : (pArmor.spec || "#f8fafc");
      g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(cx + 5.2, cy - 21.5); g.lineTo(cx + 9.6, cy - 16); g.stroke();
    } else if (cls === "archer") {
      // Quiver with feathered arrows behind shoulder
      drawPoly(g, [[cx - 7.8, cy - 22.5], [cx - 4.6, cy - 21.5], [cx - 5.6, cy - 12], [cx - 8.8, cy - 13]], "#78350f", "#271409", 0.9);
      g.fillStyle = "#fde047";
      g.fillRect(cx - 8.2, cy - 24.5, 1.2, 2.2);
      g.fillRect(cx - 6.2, cy - 23.8, 1.2, 2.2);
      // Tapered ranger tunic + leather cross-strap + buckle
      drawPoly(g, [[cx - 5.8, cy - 19], [cx + 5.8, cy - 19], [cx + 3.6, cy - 8], [cx - 3.6, cy - 8]], pArmor.base, pArmor.outline, 1.0);
      drawPoly(g, [[cx - 3.8, cy - 18], [cx + 4.0, cy - 18], [cx + 2.4, cy - 12], [cx - 2.4, cy - 12]], pArmor.hi);
      g.strokeStyle = "#78350f"; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(cx - 4.6, cy - 18); g.lineTo(cx + 3.6, cy - 10); g.stroke();
      g.fillStyle = pArmor.rarity === "unique" ? "#fbbf24" : "#92400e";
      g.fillRect(cx - 4, cy - 10.2, 8, 2.0);
      g.fillStyle = "#fde047"; g.fillRect(cx - 0.5, cy - 10.2, 1.6, 2.0);
      // Leaf shoulder wraps
      g.fillStyle = pArmor.hi;
      g.beginPath(); g.ellipse(cx + 5.6, cy - 17.5, 3.2, 2.0, -0.35, 0, tau); g.fill();
      g.beginPath(); g.ellipse(cx - 5.6, cy - 17.5, 3.2, 2.0, 0.35, 0, tau); g.fill();
    } else {
      // Taller flared arcane robe + layered sash + rim-light
      drawPoly(g, [[cx - 5.8, cy - 20 + tallOff], [cx + 5.8, cy - 20 + tallOff], [cx + 6.8, cy - 3.5], [cx - 6.8, cy - 3.5]], pArmor.base, pArmor.outline, 1.0);
      drawPoly(g, [[cx - 1.6, cy - 18 + tallOff], [cx + 2.0, cy - 18 + tallOff], [cx + 2.8, cy - 4.5], [cx - 2.0, cy - 4.5]], pArmor.hi);
      g.fillStyle = pArmor.rarity === "unique" ? "#fde047" : "#fbbf24";
      g.fillRect(cx - 4.2, cy - 12 + tallOff, 8.4, 2.0);
      g.strokeStyle = pArmor.spec || "#f3e8ff"; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(cx + 5.8, cy - 20 + tallOff); g.lineTo(cx + 6.8, cy - 5.5); g.stroke();
    }
    if (pArmor.accent) {
      g.fillStyle = pArmor.accent;
      g.fillRect(cx - 0.8, cy - 16 + tallOff, 2.0, 2.0);
    }
    if (pArmor.broken) drawCrackMark(g, cx, cy - 14 + tallOff, pArmor.outline);

    // 4. Head / Helmet (with 1-2px contact shadow over neck/collar!)
    g.fillStyle = pArmor.outline;
    g.fillRect(cx - 3.5, hy - 20 + tallOff, 7, 1.6);

    if (!pHelm) {
      const my = hy + tallOff;
      g.fillStyle = "#f5cba7";
      g.beginPath(); g.arc(cx + 0.3, my - 23.2, 4.6, 0, tau); g.fill();
      g.strokeStyle = "#7c4e31"; g.lineWidth = 0.7; g.stroke();
      g.fillStyle = cls === "warrior" ? "#451a03" : cls === "archer" ? "#92400e" : "#cbd5e1";
      g.beginPath(); g.arc(cx + 0.2, my - 24.6, 4.8, Math.PI, 0); g.fill();
      g.fillStyle = "#1e293b";
      g.fillRect(cx + 1.2, my - 23.2, 1.4, 1.4);
      g.fillRect(cx + 3.4, my - 23.2, 1.2, 1.4);
    } else if (cls === "warrior") {
      // Curved 3/4 knight helm with cheekplates, horns & glowing eyes
      g.fillStyle = pHelm.base;
      g.beginPath();
      g.arc(cx + 0.3, hy - 24.2, 5.8, Math.PI, 0);
      g.lineTo(cx + 5.5, hy - 19);
      g.lineTo(cx - 5.0, hy - 19);
      g.closePath();
      g.fill();
      g.strokeStyle = pHelm.outline; g.lineWidth = 0.9; g.stroke();
      const hornLen = pHelm.rarity === "unique" ? 3 : 0;
      g.strokeStyle = pHelm.hi; g.lineWidth = pHelm.rarity === "unique" ? 2.1 : 1.7;
      g.beginPath(); g.moveTo(cx - 3.8, hy - 27.2); g.quadraticCurveTo(cx - 8 - hornLen * 0.5, hy - 31 - hornLen, cx - 6 - hornLen * 0.3, hy - 34 - hornLen); g.stroke();
      g.beginPath(); g.moveTo(cx + 4.2, hy - 27.2); g.quadraticCurveTo(cx + 8.2 + hornLen * 0.5, hy - 31 - hornLen, cx + 6.2 + hornLen * 0.3, hy - 34 - hornLen); g.stroke();
      drawPoly(g, [[cx - 2.0, hy - 25], [cx + 5.2, hy - 25], [cx + 4.5, hy - 21], [cx - 2.0, hy - 21]], pHelm.outline);
      g.fillStyle = pHelm.accent || `rgba(224, 242, 254, ${eyePulse})`;
      g.fillRect(cx + 0.5, hy - 24, 1.8, 1.8);
      g.fillRect(cx + 3.2, hy - 24, 1.6, 1.8);
      g.strokeStyle = pHelm.spec || pHelm.hi; g.lineWidth = 0.9;
      g.beginPath(); g.arc(cx + 0.3, hy - 24.2, 5.4, -Math.PI * 0.45, 0); g.stroke();
    } else if (cls === "archer") {
      g.fillStyle = pHelm.base;
      g.beginPath();
      g.moveTo(cx - 7.5, hy - 24);
      g.quadraticCurveTo(cx - 0.8, hy - 32 - (pHelm.rarity === "unique" ? 2 : 0), cx + 6.2, hy - 25);
      g.quadraticCurveTo(cx + 5, hy - 19, cx - 5, hy - 19);
      g.closePath();
      g.fill();
      g.strokeStyle = pHelm.outline; g.lineWidth = 0.8; g.stroke();
      g.strokeStyle = pHelm.hi; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(cx - 1, hy - 29); g.quadraticCurveTo(cx + 4, hy - 27, cx + 6.2, hy - 25); g.stroke();
      g.fillStyle = pHelm.outline;
      g.beginPath(); g.ellipse(cx + 1.8, hy - 22.5, 3.6, 2.5, 0, 0, tau); g.fill();
      g.fillStyle = pHelm.accent || `rgba(74, 222, 128, ${eyePulse})`;
      g.fillRect(cx + 1.2, hy - 23, 1.7, 1.5);
      g.fillRect(cx + 3.6, hy - 23, 1.5, 1.5);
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
      g.strokeStyle = pHelm.outline; g.lineWidth = 0.8; g.stroke();
      g.strokeStyle = pHelm.hi; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(cx - 4.5, my - 26); g.lineTo(cx + 4.5, my - 26); g.stroke();
      g.fillStyle = pHelm.outline;
      g.beginPath(); g.ellipse(cx + 1.2, my - 22, 4, 2.8, 0, 0, tau); g.fill();
      g.fillStyle = pHelm.accent || `rgba(56, 189, 248, ${eyePulse})`;
      g.fillRect(cx + 0.6, my - 22.5, 1.7, 1.5);
      g.fillRect(cx + 3.3, my - 22.5, 1.5, 1.5);
    }
    if (pHelm && pHelm.broken) drawCrackMark(g, cx + 2, hy - 26 + tallOff, pHelm.outline);

    // 5. Articulated Forearm, Gloves/Bracers & Weapons (held away from face!)
    const handX = cx + 6.4 + (isAtk ? 2.5 : 0);
    const handY = cy - 13 + (isAtk ? -1.5 : 0);
    // Forearm + gauntlet
    g.strokeStyle = pArmor.shadow;
    g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(cx + 4.5, cy - 17); g.lineTo(handX, handY); g.stroke();
    g.fillStyle = pGloves.outline;
    g.fillRect(handX - 2.0, handY - 2.0, 4.2, 4.2);
    g.fillStyle = pGloves.base;
    g.fillRect(handX - 1.5, handY - 1.5, 3.2, 3.2);
    if (pGloves.accent) {
      g.fillStyle = pGloves.accent;
      g.fillRect(handX - 1, handY - 1, 1.4, 1.4);
    }

    if (cls === "warrior") {
      if (eqShield) {
        const shX = isBlock ? cx + 4.2 : cx - 9.5;
        const shY = cy - 11.5;
        // Contact shadow on cape behind shield
        g.fillStyle = pShield.outline;
        g.fillRect(shX - 3.5, shY - 3, 7, 9);
        drawPoly(g, [[shX - 3.2, shY - 4.2], [shX + 3.2, shY - 4.2], [shX + 3.2, shY + 2], [shX, shY + 6.2], [shX - 3.2, shY + 2]], pShield.base, pShield.hi, pShield.rarity === "unique" ? 1.3 : 1.0);
        g.fillStyle = pShield.accent || (pShield.rarity === "unique" ? "#fbbf24" : "#f59e0b");
        g.fillRect(shX - 1, shY - 2, 2, 4);
        if (pShield.broken) drawCrackMark(g, shX, shY, pShield.outline);
      }

      const swAng = isAtk ? (-0.75 + phase01 * 2.4) : 0.54;
      g.save();
      g.translate(handX + 2.4, handY);
      g.rotate(swAng);
      g.fillStyle = "#5c2d16"; g.fillRect(-1, -1, 2.8, 4.5); // grip
      g.fillStyle = pWeapon.hi; g.fillRect(-1.5, 3.2, 3.5, 1.5); // pommel
      g.fillStyle = pWeapon.rarity === "unique" ? "#fbbf24" : pWeapon.hi; g.fillRect(-3.2, -2, 7.4, 2);
      if (pWeapon.shape === "demon") drawPoly(g, [[-4.2, -2], [-2, -4.2], [2, -4.2], [4.2, -2]], pWeapon.hi);
      const bladeW = pWeapon.shape === "wing" ? 1.4 : (pWeapon.rarity === "unique" || pWeapon.rarity === "epic" ? 2.2 : 1.6);
      drawPoly(g, [[-bladeW, -2], [-1.1, -15.5], [0.5, -18.5], [2.1, -15.5], [bladeW, -2]], pWeapon.base, pWeapon.accent || pWeapon.hi, 0.9);
      // Luminous fuller / specular groove
      g.fillStyle = pWeapon.spec || "#ffffff";
      g.fillRect(0, -15, 0.9, 11);
      if (pWeapon.shape === "flame") {
        g.fillStyle = pWeapon.hi;
        g.fillRect(-3, -8, 1.8, 1.8);
        g.fillRect(2, -12, 1.8, 1.8);
      }
      if (pWeapon.broken) drawCrackMark(g, 0.5, -10, pWeapon.outline);
      g.restore();
    } else if (cls === "archer") {
      const pull = isAtk ? Math.sin(phase01 * Math.PI) * 3.5 : 0;
      g.strokeStyle = pWeapon.outline; g.lineWidth = 3.0;
      g.beginPath(); g.moveTo(handX - 0.5, handY - 9); g.quadraticCurveTo(handX + 6.5, handY, handX - 0.5, handY + 9); g.stroke();
      g.strokeStyle = pWeapon.rarity === "common" ? "#b45309" : pWeapon.base;
      g.lineWidth = pWeapon.rarity === "unique" ? 2.0 : 1.7;
      g.beginPath(); g.moveTo(handX - 0.5, handY - 9); g.quadraticCurveTo(handX + 6.5, handY, handX - 0.5, handY + 9); g.stroke();
      g.strokeStyle = pWeapon.accent || "#e2e8f0"; g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(handX - 0.5, handY - 9);
      g.lineTo(handX - 1.5 - pull, handY);
      g.lineTo(handX - 0.5, handY + 9);
      g.stroke();
      if (isAtk) {
        g.strokeStyle = pWeapon.accent || "#fde047"; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(handX - 1.5 - pull, handY); g.lineTo(handX + 9.5, handY); g.stroke();
      }
      if (pWeapon.broken) drawCrackMark(g, handX + 2, handY, pWeapon.outline);
    } else {
      const stAng = isAtk ? (-0.28 + Math.sin(phase01 * Math.PI) * 0.85) : 0.16;
      g.save();
      g.translate(handX + 0.8, handY);
      g.rotate(stAng);
      g.strokeStyle = pWeapon.outline; g.lineWidth = 3.0;
      g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -13); g.stroke();
      g.strokeStyle = pWeapon.rarity === "unique" ? "#475569" : "#78350f"; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -13); g.stroke();
      g.strokeStyle = pWeapon.hi; g.lineWidth = 1.4;
      g.beginPath(); g.arc(0, -15, 2.6, 0, Math.PI); g.stroke();
      const orbY = -18 + Math.sin(ang) * 1.2;
      const orbCol = pWeapon.accent || (pWeapon.rarity === "unique" ? "#fbbf24" : pWeapon.base === "#64748b" ? "#a855f7" : pWeapon.base);
      g.fillStyle = orbCol;
      g.beginPath(); g.arc(0, orbY, 3.2, 0, tau); g.fill();
      g.fillStyle = "#e0f2fe";
      g.beginPath(); g.arc(-0.6, orbY - 0.6, 1.4, 0, tau); g.fill();
      for (let oi = 0; oi < 2; oi++) {
        const oa = ang + oi * Math.PI;
        g.fillStyle = pWeapon.accent || (oi === 0 ? "#38bdf8" : "#f0abfc");
        g.fillRect(Math.cos(oa) * 5 - 0.6, orbY + Math.sin(oa) * 3 - 0.6, 1.5, 1.5);
      }
      if (pWeapon.broken) drawCrackMark(g, 0, -5, pWeapon.outline);
      g.restore();
    }
    g.restore();
  }

  function buildGearCacheKey(cls, gear) {
    if (!gear || typeof gear !== "object") return "default";
    const slots = ["helmet", "armor", "legs", "boots", "gloves", "shield", cls];
    return slots.map((s) => {
      const it = gear[s];
      if (!it) return "-";
      const brk = typeof it.dur === "number" && it.dur === 0 ? "0" : "1";
      const g = Array.isArray(it.gems) ? it.gems.filter(Boolean).join("") : "";
      return `${it.id || it.name || "x"}.${brk}.${g}`;
    }).join("|");
  }

  function getCachedHeroFrame(cls, anim, timeSec, hitFlash, gear) {
    const fpsMap = { idle: 6, walk: 12, attack1: 14, attack2: 14, block: 4 };
    const countMap = { idle: 6, walk: 8, attack1: 6, attack2: 6, block: 2 };
    const aKey = countMap[anim] ? anim : "idle";
    const count = countMap[aKey];
    const fps = fpsMap[aKey];
    const frameIdx = Math.floor(Math.max(0, timeSec) * fps) % count;
    const isFlash = hitFlash === "hitflash" ? 1 : 0;
    const gearKey = buildGearCacheKey(cls, gear);
    const cacheKey = `${cls}|${aKey}|${frameIdx}|${isFlash}|${gearKey}`;
    if (_heroFrameCache.has(cacheKey)) return _heroFrameCache.get(cacheKey);

    const { c, g } = makeOffscreen(HERO_W, HERO_H);
    paintHeroFrame80x96(g, HERO_ANCHOR_X, HERO_ANCHOR_Y, cls, aKey, frameIdx / count, gear);
    if (isFlash) {
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, HERO_W, HERO_H);
      g.globalCompositeOperation = "source-over";
    }
    if (_heroFrameCache.size > 256) _heroFrameCache.clear();
    _heroFrameCache.set(cacheKey, c);
    return c;
  }

  function drawHero(ctx, cls, anim, timeSec, x, y, scale = 1.15, flipX = false, hitFlash = null, tiltRad = 0, gear = null) {
    // 80x96 internal canvas drawn at 0.59x keeps exact ~44px on-screen height & hitboxes
    const sc = (scale || 1.15) * 0.59;
    const isWalk = anim === "walk";
    const walkTilt = isWalk ? 0.08 + Math.sin(timeSec * 13) * 0.04 : 0;
    const totalTilt = (tiltRad || 0) + walkTilt;
    const squashY = isWalk ? 1 - Math.abs(Math.sin(timeSec * 13)) * 0.04 : 1;
    const squashX = isWalk ? 1 + Math.abs(Math.sin(timeSec * 13)) * 0.03 : 1;

    const frameCanvas = getCachedHeroFrame(cls, anim, timeSec, hitFlash, gear);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (flipX) ctx.scale(-1, 1);
    if (totalTilt) ctx.rotate(totalTilt);
    ctx.scale(sc * squashX, sc * squashY);
    ctx.drawImage(frameCanvas, -HERO_ANCHOR_X, -HERO_ANCHOR_Y);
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
