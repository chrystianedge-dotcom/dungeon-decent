(function () {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const ROOM_W = 540;
  const ROOM_H = 380;
  const TOWN_W = 1440;
  const TOWN_H = 1020;
  const camera = { x: 0, y: 0 };
  let VIEW_W = 960;
  let VIEW_H = 560;
  let _viewportDirty = true;
  let _arenaNorm = { cx: 0.5, cy: 0.5 };
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;

  function markViewportDirty() {
    _viewportDirty = true;
  }

  function syncCanvasViewport(force) {
    if (!force && !_viewportDirty) return;
    _viewportDirty = false;
    const rect = canvas.getBoundingClientRect();
    if (!rect || rect.width < 40 || rect.height < 40) return;
    const aspect = rect.width / rect.height;
    let targetW = 960;
    let targetH = 560;
    if (aspect >= 1.0) {
      const isCompactMobile = Math.min(window.innerWidth, window.innerHeight) <= 540;
      targetH = isCompactMobile ? 420 : 560;
      targetW = Math.max(580, Math.min(1320, Math.round(targetH * aspect)));
    } else {
      targetW = 564;
      targetH = Math.max(620, Math.min(1360, Math.round(targetW / aspect)));
    }
    if (targetW !== VIEW_W || targetH !== VIEW_H) {
      VIEW_W = targetW;
      VIEW_H = targetH;
      canvas.width = VIEW_W;
      canvas.height = VIEW_H;
    }
    const hole = document.getElementById("hudArenaHole");
    if (hole) {
      const hr = hole.getBoundingClientRect();
      if (hr.width > 40 && hr.height > 40) {
        _arenaNorm = {
          cx: Math.max(0.25, Math.min(0.75, ((hr.left + hr.width * 0.5) - rect.left) / rect.width)),
          cy: Math.max(0.22, Math.min(0.78, ((hr.top + hr.height * 0.5) - rect.top) / rect.height))
        };
      }
    } else {
      _arenaNorm = { cx: 0.5, cy: VIEW_H > VIEW_W ? 0.45 : 0.5 };
    }
  }

  function getWorldBounds() {
    if (state.area === "town") {
      if (state.townInterior) return { w: 480, h: 320 };
      return { w: TOWN_W, h: TOWN_H };
    }
    if (state.dungeon) return { w: state.dungeon.worldW || ROOM_W, h: state.dungeon.worldH || ROOM_H };
    return { w: ROOM_W, h: ROOM_H };
  }

  function updateCamera(dt = 0.016, snap = false) {
    const { w, h } = getWorldBounds();
    const p = state.player;
    let tx = p.x - VIEW_W * _arenaNorm.cx;
    let ty = p.y - VIEW_H * _arenaNorm.cy;
    if (w <= VIEW_W) {
      tx = -Math.floor((VIEW_W - w) / 2);
    } else {
      tx = Math.max(0, Math.min(w - VIEW_W, tx));
    }
    if (h <= VIEW_H) {
      ty = -Math.floor((VIEW_H - h) / 2);
    } else {
      ty = Math.max(0, Math.min(h - VIEW_H, ty));
    }
    if (snap) {
      camera.x = tx;
      camera.y = ty;
    } else {
      const k = Math.min(1, Math.max(0.05, dt * 10));
      camera.x += (tx - camera.x) * k;
      camera.y += (ty - camera.y) * k;
    }
  }

  function getRoomOffsets(roomW, roomH) {
    if (state.scene === "play") {
      return { ox: -Math.round(camera.x), oy: -Math.round(camera.y) };
    }
    const rawOx = Math.round(VIEW_W * _arenaNorm.cx - roomW * 0.5);
    const rawOy = Math.round(VIEW_H * _arenaNorm.cy - roomH * 0.5);
    const ox = VIEW_W >= roomW ? Math.max(0, Math.min(VIEW_W - roomW, rawOx)) : Math.floor((VIEW_W - roomW) / 2);
    const oy = VIEW_H >= roomH ? Math.max(0, Math.min(VIEW_H - roomH, rawOy)) : Math.floor((VIEW_H - roomH) / 2);
    return { ox, oy };
  }

  window.addEventListener("resize", markViewportDirty);
  window.addEventListener("orientationchange", () => { markViewportDirty(); setTimeout(markViewportDirty, 140); });
  document.addEventListener("fullscreenchange", () => { markViewportDirty(); setTimeout(markViewportDirty, 80); });
  document.addEventListener("webkitfullscreenchange", () => { markViewportDirty(); setTimeout(markViewportDirty, 80); });

  const urlParams = new URLSearchParams(window.location.search);
  const initialScene = urlParams.get("scene") === "figures" ? "figures" : "title";

  // Retro Web Audio SFX (synthesized, zero external audio files)
  let audioCtx = null;
  let sfxGain = null;
  let muted = false;
  let sfxVolume = 1.0;
  try {
    const savedSfxVol = parseFloat(localStorage.getItem("rucoy_descent_sfx_vol"));
    if (!Number.isNaN(savedSfxVol)) sfxVolume = Math.max(0, Math.min(1, savedSfxVol));
  } catch (_) {}
  function playSfx(type) {
    if (muted || sfxVolume <= 0.001) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      if (!sfxGain) {
        sfxGain = audioCtx.createGain();
        sfxGain.connect(audioCtx.destination);
      }
      sfxGain.gain.value = sfxVolume;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(sfxGain);
      if (type === "hit") {
        osc.type = "square";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now); osc.stop(now + 0.09);
      } else if (type === "shoot") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.09);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now); osc.stop(now + 0.1);
      } else if (type === "levelup" || type === "unique") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.08);
        osc.frequency.setValueAtTime(659, now + 0.16);
        osc.frequency.setValueAtTime(880, now + 0.24);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.start(now); osc.stop(now + 0.42);
      } else if (type === "hurt") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.12);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now); osc.stop(now + 0.13);
      } else if (type === "coin") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.setValueAtTime(1240, now + 0.05);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now); osc.stop(now + 0.14);
      }
    } catch (_) {}
  }

  const keysDown = new Set();
  const keyTimers = {};
  const touchMove = { x: 0, y: 0 };
  let touchAttack = false;
  let simTime = 0;

  const state = {
    scene: initialScene, // 'title' | 'play' | 'figures' | 'gameover'
    paused: false,
    area: "town", // 'town' | 'dungeon'
    townRoom: "plaza", // 'plaza' | 'train' | 'market' | 'forge'
    idleMode: false,
    idleTask: "dungeon", // 'dungeon' | 'train'
    trainTarget: "melee", // 'melee' | 'distance' | 'magic' | 'defense'
    idleFarmTarget: "", // "" | "recipe:<id>" | "gem:<el>" | "combo:<key>"
    idleFarmGemGoal: 0, // 0 = infinito, >0 = parar ao atingir essa quantidade
    idleSpeed: 1,
    idleAutoLoop: true,
    idleOnQuest: false,
    maxUnlockedLevel: 1,
    selectedLevel: 1,
    floorCache: {},
    gold: 40,
    gems: { fire: 0, water: 0, earth: 0, air: 0 },
    bossMaterials: window.CraftingSystem ? window.CraftingSystem.createEmptyMaterials() : {},
    potions: 5,
    mpPotions: 5,
    atkPotions: 0,
    agiPotions: 0,
    intPotions: 0,
    partyCompanions: [],
    lastAttackTarget: null,
    lastAttackTime: 0,
    player: {
      x: 720,
      y: 585,
      vx: 0,
      vy: 0,
      flipX: false,
      cls: "warrior", // 'warrior' | 'archer' | 'mage'
      hp: 120,
      maxHp: 120,
      mp: 60,
      maxMp: 60,
      atkTimer: 0,
      dashTimer: 0,
      dashCd: 0,
      dashDx: 1,
      dashDy: 0,
      hurtTimer: 0,
      anim: "idle",
      baseLevel: { lv: 1, xp: 0, next: 60 },
      attrPoints: 0,
      allocAttrs: { str: 0, dex: 0, con: 0, int: 0, wis: 0, luck: 0 },
      skills: {
        melee: { lv: 1, xp: 0, next: 30 },
        distance: { lv: 1, xp: 0, next: 30 },
        magic: { lv: 1, xp: 0, next: 30 },
        defense: { lv: 1, xp: 0, next: 35 }
      },
      equipped: {
        warrior: { id: "start_sw", slot: "weapon", weaponClass: "warrior", name: "Espada Inicial", col: 0, row: 0, atk: 2, def: 0, dur: 140, maxDur: 140, rarity: "common" },
        archer: { id: "start_bw", slot: "weapon", weaponClass: "archer", name: "Arco Inicial", iconSrc: "assets/bows_v2/bow_0.png", col: 0, row: 4, atk: 2, def: 0, dur: 140, maxDur: 140, rarity: "common" },
        mage: { id: "start_st", slot: "weapon", weaponClass: "mage", name: "Cajado Inicial", col: 15, row: 24, atk: 2, def: 0, dur: 140, maxDur: 140, rarity: "common" },
        helmet: { id: "start_hm", slot: "helmet", weaponClass: null, name: "Elmo Inicial", sheet: "equip", col: 0, row: 0, atk: 0, def: 1, dur: 140, maxDur: 140, rarity: "common" },
        armor: { id: "start_ar", slot: "armor", weaponClass: null, name: "Peitoral Simples", sheet: "equip", col: 6, row: 4, atk: 0, def: 1, dur: 140, maxDur: 140, rarity: "common" },
        legs: { id: "start_lg", slot: "legs", weaponClass: null, name: "Calças Simples", col: 2, row: 7, atk: 0, def: 1, dur: 140, maxDur: 140, rarity: "common" },
        boots: { id: "start_bt", slot: "boots", weaponClass: null, name: "Botas Simples", sheet: "equip", col: 8, row: 2, atk: 0, def: 1, spd: 5, dur: 140, maxDur: 140, rarity: "common" },
        shield: { id: "start_sh", slot: "shield", weaponClass: null, name: "Escudo Simples", col: 16, row: 5, atk: 0, def: 1, dur: 140, maxDur: 140, rarity: "common" },
        gloves: { id: "start_gl", slot: "gloves", weaponClass: null, name: "Luvas Simples", sheet: "gloves", col: 0, row: 0, atk: 1, def: 1, dur: 140, maxDur: 140, rarity: "common" },
        ring: { id: "start_rg", slot: "ring", weaponClass: null, name: "Anel Simples", sheet: "equip", col: 4, row: 3, atk: 1, def: 0, dur: 140, maxDur: 140, rarity: "common" },
        necklace: { id: "start_nk", slot: "necklace", weaponClass: null, name: "Amuleto Simples", sheet: "equip", col: 4, row: 1, atk: 0, def: 1, dur: 140, maxDur: 140, rarity: "common" }
      },
      skillCooldowns: { warrior: [0,0,0,0,0], archer: [0,0,0,0,0], mage: [0,0,0,0,0] },
      buffs: { shieldStance: 0, fury: 0, evasion: 0, atkPotion: 0, agiPotion: 0, intPotion: 0 }
    },
    inventory: [], // banked items in town
    runLoot: [], // items found in current dungeon run (at risk on death!)
    runGold: 0,
    dungeon: null,
    projectiles: [],
    effects: [],
    floatingTexts: [],
    trainMobs: [
      { id: "tm1", kind: "melee", sprite: "orc", name: "Orc de Treino", x: 165, y: 515, homeX: 165, homeY: 515, scale: 1.25, anim: "idle", animClock: 0, flipX: false, hurtTimer: 0, hurtMax: 0.16, hurtDir: 1, atkTimer: 0.8, windupTimer: 0, coneAngle: 0, spd: 56, attackRange: 44, coneRange: 56, coneHalfAngle: 0.58, hp: Infinity, maxHp: Infinity, dead: false, isTraining: true },
      { id: "tm2", kind: "ranged", sprite: "skeleton_mage", name: "Mago de Treino", x: 325, y: 515, homeX: 325, homeY: 515, scale: 1.22, anim: "idle", animClock: 0, flipX: true, hurtTimer: 0, hurtMax: 0.16, hurtDir: 1, atkTimer: 1.1, windupTimer: 0, coneAngle: 0, spd: 48, attackRange: 185, hp: Infinity, maxHp: Infinity, dead: false, isTraining: true }
    ],
    townPortal: { x: 720, y: 490 },
    portalCooldown: 0,
    townInterior: null,
    doorCooldown: 0,
    stairCooldown: 0,
    townNoticeBoard: { x: 566, y: 566 },
    townHealer: { x: 605, y: 142 },
    townSeller: { x: 835, y: 142 },
    npcs: [
      { id: "n_train", room: "train", sprite: "npc4", scale: 1.35, x: 240, y: 425, name: "Mestre de Treino", tip: "Treine Ataque, Defesa e Mobilidade nos Mobs (Vida ∞ · Dano 0 · Sem Drops)!" },
      { id: "n_potion", room: "market", sprite: "npc2", scale: 1.35, x: 605, y: 190, name: "Alquimista", tip: "Poções HP e MP (15g · até 999) — [B]" },
      { id: "n_sell", room: "market", sprite: "npc3", scale: 1.35, x: 835, y: 190, name: "Mercador", tip: "Venda equipamentos por Ouro — [V]" },
      { id: "n_smith", room: "forge", sprite: "npc5", scale: 1.35, x: 1200, y: 440, name: "Ferreiro", tip: "Reparo, Gemas e Forja de Únicos — [R]" },
      { id: "n_portal", room: "plaza", sprite: "npc1", scale: 1.35, x: 644, y: 492, name: "Guardião", tip: "Entre no Portal p/ Masmorras! Oeste=Treino · Norte=Lojas · Leste=Forja." },
      { id: "n_shepherd", room: "plaza", sprite: "npc6", scale: 1.35, x: 356, y: 760, name: "Pastor", tip: "Cuido do rebanho da vila! As ovelhas pastam tranquilas aqui no sul." }
    ],
    lastNotice: "",
    daysPlayed: 1,
    timeOfDayHours: 8.0, // 08:00 do Dia 1 (1 hora do jogo = 1 minuto na vida real)
    _lastCyclePhase: "day",
    milestoneBossKills: 0,
    lastUniqueSlot: null,
    quests: { cycleDay: 1, items: [], completedTotal: 0 },
    appearance: {
      activeColor: "auto",
      dashTrail: "default",
      auraStyle: "none",
      unlockedIds: []
    },
    modal: null // null | 'levelSelect' | 'deathReport' | 'victoryReport' | 'quests' | 'stylist'
  };

  function smoothStep01(t) {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }

  // Smooth periodic window weight on 24h clock [start..end) with soft cross-fade transitionWidth (hours)
  function hourWindowWeight(h, start, end, trans = 0.75) {
    const norm = (x) => ((x % 24) + 24) % 24;
    const dur = norm(end - start);
    const rel = norm(h - start);
    if (rel <= dur) {
      const fadeIn = rel < trans ? smoothStep01(0.5 + (rel / trans) * 0.5) : 1;
      const rem = dur - rel;
      const fadeOut = rem < trans ? smoothStep01(0.5 + (rem / trans) * 0.5) : 1;
      return Math.min(fadeIn, fadeOut);
    }
    const afterEnd = rel - dur;
    if (afterEnd < trans) return smoothStep01(0.5 - (afterEnd / trans) * 0.5);
    const beforeStart = 24 - rel;
    if (beforeStart < trans) return smoothStep01(0.5 - (beforeStart / trans) * 0.5);
    return 0;
  }

  function getDayCycleInfo() {
    const day = Math.max(1, Math.floor(state.daysPlayed || 1));
    const h = (((state.timeOfDayHours ?? 8) % 24) + 24) % 24;
    const hour = Math.floor(h);
    const minute = Math.floor((h - hour) * 60);
    const clockStr = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

    let phase = "night";
    let label = "Noite";
    let icon = "🌙";
    let color = "#93c5fd";
    let bonusDesc = "+15% Água · +10% Esq/Crit Ar · Masmorra: +15% XP & Ouro (+10% Fúria)";

    if (h >= 5 && h < 8) {
      phase = "dawn";
      label = "Amanhecer";
      icon = "🌅";
      color = "#fda4af";
      bonusDesc = "+10% Regen Água · +10% DEF Terra";
    } else if (h >= 8 && h < 17) {
      phase = "day";
      label = "Dia";
      icon = "☀️";
      color = "#fde047";
      bonusDesc = "+15% Dano Fogo · +12% DEF/Res Terra";
    } else if (h >= 17 && h < 20) {
      phase = "dusk";
      label = "Entardecer";
      icon = "🌇";
      color = "#fb923c";
      bonusDesc = "+10% Dano Fogo · +10% VEL & Vel. Ataque Ar";
    }

    const dawnFactor = hourWindowWeight(h, 5, 8, 0.7);
    const dayFactor = hourWindowWeight(h, 8, 17, 0.75);
    const duskFactor = hourWindowWeight(h, 17, 20, 0.7);
    const nightFactor = hourWindowWeight(h, 20, 5, 0.75);

    return {
      day,
      hoursFloat: h,
      hour,
      minute,
      clockStr,
      phase,
      label,
      icon,
      color,
      bonusDesc,
      dawnFactor,
      dayFactor,
      duskFactor,
      nightFactor
    };
  }

  function playerHasElement(gemFx, el) {
    if (!gemFx || !el) return false;
    if (gemFx.weaponElement === el) return true;
    if (gemFx.elemRes && (gemFx.elemRes[el] || 0) > 0) return true;
    if (gemFx.looseGems && (gemFx.looseGems[el] || 0) > 0) return true;
    if (Array.isArray(gemFx.combos)) {
      return gemFx.combos.some((c) => c.core === el || c.dominant === el || c.catalyst === el);
    }
    return false;
  }

  // Load saved progress from localStorage if available
  function saveProgress() {
    try {
      const payload = {
        maxUnlockedLevel: state.maxUnlockedLevel,
        selectedLevel: state.selectedLevel,
        daysPlayed: state.daysPlayed || 1,
        timeOfDayHours: typeof state.timeOfDayHours === "number" ? +state.timeOfDayHours.toFixed(4) : 8.0,
        idleFarmTarget: state.idleFarmTarget || "",
        idleFarmGemGoal: state.idleFarmGemGoal || 0,
        idleOnQuest: !!state.idleOnQuest,
        milestoneBossKills: state.milestoneBossKills,
        lastUniqueSlot: state.lastUniqueSlot,
        gold: state.gold,
        gems: state.gems,
        bossMaterials: state.bossMaterials,
        potions: state.potions,
        mpPotions: state.mpPotions,
        atkPotions: state.atkPotions || 0,
        agiPotions: state.agiPotions || 0,
        intPotions: state.intPotions || 0,
        cls: state.player.cls,
        baseLevel: state.player.baseLevel,
        attrPoints: state.player.attrPoints,
        allocAttrs: state.player.allocAttrs,
        attrSystemV2: true,
        skills: state.player.skills,
        equipped: state.player.equipped,
        inventory: state.inventory,
        quests: state.quests,
        appearance: state.appearance,
        buildPresets: state.buildPresets
      };
      localStorage.setItem("rucoy_descent_save_v1", JSON.stringify(payload));
    } catch (_) {}
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem("rucoy_descent_save_v1");
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p.maxUnlockedLevel) state.maxUnlockedLevel = p.maxUnlockedLevel;
      if (p.selectedLevel) state.selectedLevel = p.selectedLevel;
      if (typeof p.daysPlayed === "number" && p.daysPlayed >= 1) state.daysPlayed = Math.floor(p.daysPlayed);
      if (typeof p.timeOfDayHours === "number" && isFinite(p.timeOfDayHours)) {
        state.timeOfDayHours = ((p.timeOfDayHours % 24) + 24) % 24;
      }
      state._lastCyclePhase = getDayCycleInfo().phase;
      if (typeof p.idleFarmTarget === "string") state.idleFarmTarget = p.idleFarmTarget;
      if (typeof p.idleFarmGemGoal === "number") state.idleFarmGemGoal = Math.max(0, Math.floor(p.idleFarmGemGoal));
      if (typeof p.idleOnQuest === "boolean") state.idleOnQuest = p.idleOnQuest;
      if (typeof p.milestoneBossKills === "number") state.milestoneBossKills = p.milestoneBossKills;
      if (p.lastUniqueSlot) state.lastUniqueSlot = p.lastUniqueSlot;
      if (p.quests && Array.isArray(p.quests.items)) {
        state.quests = {
          cycleDay: Math.max(1, Math.floor(p.quests.cycleDay || 1)),
          items: p.quests.items,
          completedTotal: Math.max(0, Math.floor(p.quests.completedTotal || 0))
        };
      }
      const validColors = ["auto", "blue", "red", "yellow", "purple", "black"];
      const validTrails = ["default", "ember", "frost", "void", "gold"];
      const validAuras = ["none", "subtle_gold", "arcane", "shadow"];
      const ap = (p.appearance && typeof p.appearance === "object") ? p.appearance : {};
      state.appearance = {
        activeColor: validColors.includes(ap.activeColor) ? ap.activeColor : "auto",
        dashTrail: validTrails.includes(ap.dashTrail) ? ap.dashTrail : "default",
        auraStyle: validAuras.includes(ap.auraStyle) ? ap.auraStyle : "none",
        unlockedIds: Array.isArray(ap.unlockedIds) ? ap.unlockedIds.filter((x) => typeof x === "string") : []
      };
      const bp = (p.buildPresets && typeof p.buildPresets === "object") ? p.buildPresets : {};
      state.buildPresets = {
        farm: (bp.farm && typeof bp.farm === "object") ? bp.farm : null,
        boss: (bp.boss && typeof bp.boss === "object") ? bp.boss : null,
        cls: (bp.cls && typeof bp.cls === "object") ? bp.cls : null
      };
      if (typeof p.gold === "number") state.gold = p.gold;
      if (p.gems && typeof p.gems === "object") {
        state.gems = {
          fire: Math.max(0, Number(p.gems.fire) || 0),
          water: Math.max(0, Number(p.gems.water) || 0),
          earth: Math.max(0, Number(p.gems.earth) || 0),
          air: Math.max(0, Number(p.gems.air) || 0)
        };
      } else {
        state.gems = { fire: 0, water: 0, earth: 0, air: 0 };
      }
      if (window.CraftingSystem) {
        const emptyMats = window.CraftingSystem.createEmptyMaterials();
        if (p.bossMaterials && typeof p.bossMaterials === "object") {
          for (const k of window.CraftingSystem.MATERIAL_LIST) {
            emptyMats[k] = Math.max(0, Number(p.bossMaterials[k]) || 0);
          }
        }
        state.bossMaterials = emptyMats;
      }
      if (typeof p.potions === "number") state.potions = p.potions;
      if (typeof p.mpPotions === "number") state.mpPotions = p.mpPotions;
      if (typeof p.atkPotions === "number") state.atkPotions = Math.max(0, Math.floor(p.atkPotions));
      if (typeof p.agiPotions === "number") state.agiPotions = Math.max(0, Math.floor(p.agiPotions));
      if (typeof p.intPotions === "number") state.intPotions = Math.max(0, Math.floor(p.intPotions));
      if (p.cls && (p.cls === "warrior" || p.cls === "archer" || p.cls === "mage")) state.player.cls = p.cls;
      if (p.baseLevel) state.player.baseLevel = p.baseLevel;
      if (p.attrSystemV2) {
        if (typeof p.attrPoints === "number") state.player.attrPoints = p.attrPoints;
        if (p.allocAttrs) state.player.allocAttrs = Object.assign({ str: 0, dex: 0, con: 0, int: 0, wis: 0, luck: 0 }, p.allocAttrs);
      } else {
        // Automatic one-time migration to zero-based attributes (5 pts per Base Level)
        const lv = Math.max(1, (state.player.baseLevel && state.player.baseLevel.lv) || 1);
        state.player.allocAttrs = { str: 0, dex: 0, con: 0, int: 0, wis: 0, luck: 0 };
        state.player.attrPoints = (lv - 1) * 5;
      }
      if (p.skills) state.player.skills = p.skills;
      if (p.equipped) {
        const defaults = Object.assign({}, state.player.equipped);
        state.player.equipped = Object.assign({}, defaults, p.equipped);
        for (const k of Object.keys(defaults)) {
          if (state.player.equipped[k] && state.player.equipped[k].id === defaults[k].id) {
            const savedDur = state.player.equipped[k].dur;
            state.player.equipped[k] = Object.assign({}, defaults[k]);
            if (typeof savedDur === "number") state.player.equipped[k].dur = savedDur;
          }
          if (state.player.equipped[k] && typeof state.player.equipped[k].dur !== "number") {
            state.player.equipped[k].maxDur = 140;
            state.player.equipped[k].dur = 140;
          }
          if (state.player.equipped[k] && !Array.isArray(state.player.equipped[k].gems)) {
            state.player.equipped[k].gems = [];
          }
          if (state.player.equipped[k] && typeof state.player.equipped[k].gemSlots !== "number") {
            const rEq = state.player.equipped[k].rarity;
            state.player.equipped[k].gemSlots = rEq === "unique" ? 3 : rEq === "epic" ? 1 : 0;
          }
        }
      }
      if (Array.isArray(p.inventory)) {
        state.inventory = p.inventory.map(it => ({
          ...it,
          dur: typeof it.dur === "number" ? it.dur : 140,
          maxDur: typeof it.maxDur === "number" ? it.maxDur : 140,
          gems: Array.isArray(it.gems) ? it.gems : [],
          gemSlots: typeof it.gemSlots === "number" ? it.gemSlots : (it.rarity === "unique" ? 3 : it.rarity === "epic" ? 1 : 0)
        }));
      }
      recalcMaxHp();
      state.player.hp = state.player.maxHp;
      state.player.mp = state.player.maxMp;
    } catch (_) {}
  }

  const SK_CP = "assets/craftpix/skill-icons/PNG/";
  const CLASS_SKILLS = {
    warrior: [
      { name: "Corte Pesado", key: "Z", mp: 0, cd: 1.8, col: 16, row: 0, icon: `${SK_CP}5.png`, desc: "Golpe forte 1.5x dano" },
      { name: "Spin Attack", key: "X", mp: 20, cd: 4.0, col: 34, row: 0, icon: `${SK_CP}23.png`, desc: "Giro 360° 1.6x dano" },
      { name: "Investida", key: "C", mp: 12, cd: 5.0, col: 21, row: 7, icon: `${SK_CP}38.png`, desc: "Avança e atordoa" },
      { name: "Postura Escudo", key: "F", mp: 15, cd: 8.0, col: 17, row: 5, icon: `${SK_CP}19.png`, desc: "+40% Bloqueio por 5s" },
      { name: "Fúria de Guerra", key: "G", mp: 25, cd: 12.0, col: 18, row: 2, icon: `${SK_CP}47.png`, desc: "+35% Ataque Duplo por 6s" }
    ],
    archer: [
      { name: "Tiro Preciso", key: "Z", mp: 0, cd: 1.8, col: 2, row: 4, icon: `${SK_CP}27.png`, desc: "Flecha rápida +25% Crítico" },
      { name: "Multi-Shot", key: "X", mp: 20, cd: 4.0, col: 10, row: 4, icon: `${SK_CP}26.png`, desc: "Dispara 3 flechas em leque" },
      { name: "Perfurante", key: "C", mp: 15, cd: 5.0, col: 13, row: 4, icon: `${SK_CP}24.png`, desc: "Atravessa todos na linha" },
      { name: "Salto Evasivo", key: "F", mp: 12, cd: 6.0, col: 12, row: 7, icon: `${SK_CP}44.png`, desc: "+30% Miss (Esquiva) por 4s" },
      { name: "Chuva Flechas", key: "G", mp: 28, cd: 10.0, col: 17, row: 4, icon: `${SK_CP}37.png`, desc: "Chuva em área 1.8x dano" }
    ],
    mage: [
      { name: "Seta Arcana", key: "Z", mp: 0, cd: 1.8, col: 16, row: 24, icon: `${SK_CP}11.png`, desc: "Projétil arcano rápido" },
      { name: "Energy Blast", key: "X", mp: 20, cd: 4.0, col: 24, row: 15, icon: `${SK_CP}8.png`, desc: "Explosão arcana 1.75x" },
      { name: "Prisão Gélida", key: "C", mp: 16, cd: 6.0, col: 25, row: 16, icon: `${SK_CP}34.png`, desc: "Congela monstros ao redor" },
      { name: "Escudo de Mana", key: "F", mp: 15, cd: 9.0, col: 2, row: 25, icon: `${SK_CP}4.png`, desc: "Cura 22% HP com Mana" },
      { name: "Meteoro", key: "G", mp: 30, cd: 11.0, col: 20, row: 14, icon: `${SK_CP}20.png`, desc: "Impacto massivo 2.4x dano" }
    ]
  };

  function getActiveGemEffects() {
    if (!window.GemSystem) {
      return {
        combos: [],
        comboIds: new Set(),
        scopedIds: new Set(),
        looseGems: { fire: 0, water: 0, earth: 0, air: 0 },
        looseByGroup: {
          weapon: { fire: 0, water: 0, earth: 0, air: 0 },
          armor: { fire: 0, water: 0, earth: 0, air: 0 },
          accessory: { fire: 0, water: 0, earth: 0, air: 0 }
        },
        elemRes: { fire: 0, water: 0, earth: 0, air: 0 },
        weaponElement: null
      };
    }
    return window.GemSystem.getActiveCombos(state.player.equipped, state.player.cls);
  }

  function hasGemCombo(gemFx, scopedOrBaseId) {
    if (!gemFx) return false;
    if (scopedOrBaseId.includes(":")) return !!(gemFx.scopedIds && gemFx.scopedIds.has(scopedOrBaseId));
    return !!(gemFx.comboIds && gemFx.comboIds.has(scopedOrBaseId));
  }

  function triggerVaporImpulse(centerX, centerY) {
    if (!state.dungeon) return;
    const room = state.dungeon.rooms.get(state.dungeon.currentKey);
    if (!room) return;
    let hitAny = false;
    for (const m of room.monsters) {
      if (m.dead) continue;
      const dx = m.x - centerX;
      const dy = m.y - centerY;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist <= 95) {
        m.x = Math.max(42, Math.min(ROOM_W - 42, m.x + (dx / dist) * 28));
        m.y = Math.max(42, Math.min(ROOM_H - 42, m.y + (dy / dist) * 28));
        m.stunTimer = Math.max(m.stunTimer || 0, 0.30);
        hitAny = true;
      }
    }
    if (hitAny) {
      spawnPixelFx("hit-spark", centerX, centerY - 6);
      addFloatText(centerX, centerY - 40, "IMPULSO DE VAPOR!", "#e2e8f0");
    }
  }

  function hasClassPassive(passiveId) {
    const eq = state.player.equipped;
    const cls = state.player.cls;
    for (const k of ARMOR_SLOTS) {
      const it = eq[k];
      if (it && it.classPassive === passiveId && (!it.reqClass || it.reqClass === cls)) return true;
    }
    return false;
  }

  function hasElemPassive(passiveId) {
    const eq = state.player.equipped;
    const cls = state.player.cls;
    for (const key of Object.keys(eq)) {
      if ((key === "warrior" || key === "archer" || key === "mage") && key !== cls) continue;
      const it = eq[key];
      if (it && it.elemPassive === passiveId) return true;
    }
    return false;
  }

  function getElementalSetCounts() {
    const eq = state.player.equipped;
    const cls = state.player.cls;
    const counts = { fire: 0, water: 0, earth: 0, air: 0 };
    const nativeRes = { fire: 0, water: 0, earth: 0, air: 0 };
    for (const key of Object.keys(eq)) {
      if ((key === "warrior" || key === "archer" || key === "mage") && key !== cls) continue;
      const it = eq[key];
      if (!it) continue;
      if (it.elemSet && counts[it.elemSet] !== undefined) counts[it.elemSet]++;
      if (it.nativeElement && nativeRes[it.nativeElement] !== undefined) nativeRes[it.nativeElement] += 0.12;
    }
    return { counts, nativeRes };
  }

  function getHybridGemBonuses(gemFx) {
    const out = {
      // Weapon
      dmgMult: 0, atkRate: 0, critBonus: 0, mpOnHit: 0, burn: false, slow: false, stunChance: 0, knockbackHit: 0,
      // Armor
      defMult: 1, rangedDefMult: 1, hpMult: 1, spdMult: 0, missBonus: 0, hpRegenPct: 0,
      potionMult: 0, flatThorns: 0, reflectPct: 0, ccResist: 0, slowResist: 0, dotCleanse: 0,
      // Accessory
      skillDmgMult: 0, mpRegen: 0, manaSave: 0, cdr: 0, goldBonus: 0, xpBonus: 0
    };
    if (!gemFx || !gemFx.combos) return out;
    for (const c of gemFx.combos) {
      if (c.kind !== "hybrid") continue;
      const grp = c.slotGroup || "weapon";
      if (grp === "weapon") {
        if (c.dominant === "fire") { out.dmgMult += 0.15; out.burn = true; }
        else if (c.dominant === "water") { out.mpOnHit += 2.5; out.slow = true; }
        else if (c.dominant === "earth") { out.dmgMult += 0.14; out.stunChance += 0.14; }
        else if (c.dominant === "air") { out.atkRate += 0.15; out.critBonus += 0.08; }

        if (c.catalyst === "fire") out.dmgMult += 0.06;
        else if (c.catalyst === "water") out.mpOnHit += 1.2;
        else if (c.catalyst === "earth") out.knockbackHit += 14;
        else if (c.catalyst === "air") out.critBonus += 0.05;
      } else if (grp === "armor") {
        if (c.dominant === "fire") { out.slowResist += 0.5; out.reflectPct += 0.12; }
        else if (c.dominant === "water") { out.hpRegenPct += 0.014; out.dotCleanse += 0.5; }
        else if (c.dominant === "earth") { out.defMult *= 0.88; out.hpMult += 0.10; out.ccResist += 0.5; }
        else if (c.dominant === "air") { out.spdMult += 0.14; out.missBonus += 0.10; out.rangedDefMult *= 0.82; }

        if (c.catalyst === "fire") out.flatThorns += 8;
        else if (c.catalyst === "water") out.potionMult += 0.12;
        else if (c.catalyst === "earth") out.defMult *= 0.95;
        else if (c.catalyst === "air") out.spdMult += 0.06;
      } else {
        if (c.dominant === "fire") { out.skillDmgMult += 0.15; }
        else if (c.dominant === "water") { out.mpRegen += 2.2; out.manaSave += 0.10; }
        else if (c.dominant === "earth") { out.goldBonus += 0.22; out.xpBonus += 0.10; }
        else if (c.dominant === "air") { out.cdr += 0.14; }

        if (c.catalyst === "fire") out.skillDmgMult += 0.06;
        else if (c.catalyst === "water") out.mpRegen += 1.0;
        else if (c.catalyst === "earth") out.goldBonus += 0.10;
        else if (c.catalyst === "air") out.cdr += 0.06;
      }
    }
    return out;
  }

  function getCombatBonuses() {
    const sk = state.player.skills;
    const b = state.player.buffs;
    const p = state.player;
    const al = state.player.allocAttrs || { wis: 0, luck: 0 };
    const gemFx = getActiveGemEffects();
    const hyb = getHybridGemBonuses(gemFx);
    const lAcc = (gemFx.looseByGroup && gemFx.looseByGroup.accessory) || {};

    const elSet = getElementalSetCounts();
    const gemCdr = hyb.cdr
      + (lAcc.air || 0) * 0.03
      + (hasGemCombo(gemFx, "accessory:storm_lightning") ? 0.18 : 0)
      + (hasGemCombo(gemFx, "accessory:forge_scalding_wind") ? 0.15 : 0)
      + (hasGemCombo(gemFx, "accessory:pure_hurricane") ? 0.24 : 0)
      + (hasElemPassive("air_cdr_evade") ? 0.12 : 0);

    const cycle = getDayCycleInfo();
    const hasAir = playerHasElement(gemFx, "air") || elSet.counts.air > 0;
    const nightAirBonus = (cycle.phase === "night" && hasAir) ? 0.10 : 0;

    const gemCrit = hyb.critBonus
      + nightAirBonus
      + (hasGemCombo(gemFx, "weapon:pure_hurricane") ? 0.18 : 0)
      + (hasGemCombo(gemFx, "weapon:pure_inferno") ? 0.12 : 0)
      + (hasGemCombo(gemFx, "accessory:vapor_plasma_edge") ? 0.12 : 0)
      + (hasElemPassive("fire_scorch_aura") ? 0.15 : 0)
      + (hasElemPassive("air_swift_bolt") ? 0.10 : 0);

    const gemMiss = hyb.missBonus
      + nightAirBonus
      + (hasGemCombo(gemFx, "armor:pure_hurricane") ? 0.20 : 0)
      + (hasGemCombo(gemFx, "armor:storm_lightning") ? 0.12 : 0)
      + ((p.mistEvadeTimer || 0) > 0 ? 0.22 : 0)
      + (hasClassPassive("arc_wind_cloak") ? 0.12 : 0)
      + (hasElemPassive("air_cdr_evade") ? 0.12 : 0)
      + (elSet.counts.air >= 2 ? 0.15 : 0);

    const gemBlock = (hasGemCombo(gemFx, "armor:pure_titan_bastion") ? 0.20 : 0)
      + (hasGemCombo(gemFx, "accessory:magma_obsidian_bark") ? 0.12 : 0)
      + (hasElemPassive("earth_seismic_block") ? 0.12 : 0);

    const gemManaSave = hyb.manaSave
      + (hasGemCombo(gemFx, "accessory:pure_inferno") ? 0.10 : 0)
      + (hasGemCombo(gemFx, "accessory:pure_abyssal_spring") ? 0.18 : 0)
      + (hasGemCombo(gemFx, "accessory:storm_lightning") ? 0.10 : 0)
      + (hasGemCombo(gemFx, "accessory:vapor_blind_mist") ? 0.14 : 0);

    const gemDouble = (hasGemCombo(gemFx, "accessory:pure_hurricane") ? 0.12 : 0)
      + (hasGemCombo(gemFx, "accessory:forge_scalding_wind") ? 0.10 : 0);

    const agiCrit = (b.agiPotion || 0) > 0 ? 0.10 : 0;
    const intCdr = (b.intPotion || 0) > 0 ? 0.10 : 0;
    const critDmgMult = Math.min(2.75, +(1.75 + (elSet.counts.fire >= 2 ? 0.20 : 0) + Math.min(0.40, (al.luck || 0) * 0.006) + ((b.agiPotion || 0) > 0 ? 0.15 : 0)).toFixed(2));
    return {
      critChance: Math.min(0.70, (sk.distance.lv - 1) * 0.008 + (al.luck || 0) * 0.005 + getEnchantBonus("crit") + gemCrit + agiCrit),
      critDmgMult,
      missChance: Math.min(0.55, (sk.distance.lv - 1) * 0.007 + (b.evasion > 0 ? 0.30 : 0) + gemMiss + agiCrit),
      manaSaveChance: Math.min(0.50, (sk.magic.lv - 1) * 0.012 + (al.wis || 0) * 0.006 + gemManaSave),
      cdrPct: Math.min(0.50, (sk.magic.lv - 1) * 0.012 + (al.wis || 0) * 0.005 + gemCdr + intCdr),
      doubleHitChance: Math.min(0.55, (sk.melee.lv - 1) * 0.010 + (b.fury > 0 ? 0.35 : 0) + gemDouble),
      blockChance: Math.min(0.60, (sk.melee.lv - 1) * 0.009 + (b.shieldStance > 0 ? 0.40 : 0) + gemBlock)
    };
  }

  function itemEff(it) {
    if (!it) return 1;
    return (it.dur === undefined || it.dur > 0) ? 1 : 0.25;
  }

  function degradeItem(it) {
    if (!it || typeof it.dur !== "number") return;
    if (it.dur > 0) {
      it.dur = Math.max(0, it.dur - 1);
      if (it.dur === 0) {
        addFloatText(state.player.x, state.player.y - 40, `${it.name} QUEBROU!`, "#ef4444");
      }
    }
  }

  const ARMOR_SLOTS = ["helmet", "armor", "legs", "boots", "shield", "gloves", "ring", "necklace"];
  function getTotalArmorDef() {
    const eq = state.player.equipped;
    return ARMOR_SLOTS.reduce((sum, k) => sum + (eq[k] ? Math.round(eq[k].def * itemEff(eq[k])) : 0), 0);
  }

  function getTotalArmorAtk() {
    const eq = state.player.equipped;
    return ARMOR_SLOTS.reduce((sum, k) => sum + (eq[k] ? Math.round((eq[k].atk || 0) * itemEff(eq[k])) : 0), 0);
  }

  function getTotalArmorSpd() {
    const eq = state.player.equipped;
    return ARMOR_SLOTS.reduce((sum, k) => sum + (eq[k] ? Math.round((eq[k].spd || 0) * itemEff(eq[k])) : 0), 0);
  }

  function getEquipmentStats() {
    const eq = state.player.equipped;
    const wep = eq[state.player.cls];
    const armorAtk = getTotalArmorAtk();
    const armorDef = getTotalArmorDef();
    const armorSpd = getTotalArmorSpd();
    const weaponAtk = wep ? Math.round((wep.atk || 0) * itemEff(wep)) : 0;
    const weaponDef = wep ? Math.round((wep.def || 0) * itemEff(wep)) : 0;
    return {
      armorAtk,
      armorDef,
      armorSpd,
      weaponAtk,
      weaponDef,
      totalAtk: armorAtk + weaponAtk,
      totalDef: armorDef + weaponDef,
      totalSpd: armorSpd,
      lifesteal: getEnchantBonus("lifesteal"),
      crit: getEnchantBonus("crit"),
      manaOnHit: getEnchantBonus("manaOnHit"),
      thorns: getEnchantBonus("thorns"),
      goldBonus: getEnchantBonus("goldBonus")
    };
  }

  function getPlayerAttrs() {
    const al = state.player.allocAttrs || { str: 0, dex: 0, con: 0, int: 0, wis: 0, luck: 0 };
    return {
      str: al.str || 0,
      dex: al.dex || 0,
      con: al.con || 0,
      int: al.int || 0,
      wis: al.wis || 0,
      luck: al.luck || 0
    };
  }

  function allocateAttr(key) {
    if ((state.player.attrPoints || 0) <= 0) return false;
    if (!state.player.allocAttrs) state.player.allocAttrs = { str: 0, dex: 0, con: 0, int: 0, wis: 0, luck: 0 };
    if (typeof state.player.allocAttrs[key] !== "number") return false;
    state.player.attrPoints -= 1;
    state.player.allocAttrs[key] += 1;
    recalcMaxHp();
    saveProgress();
    return true;
  }

  function resetAttrs() {
    const al = state.player.allocAttrs || { str: 0, dex: 0, con: 0, int: 0, wis: 0, luck: 0 };
    const spent = (al.str || 0) + (al.dex || 0) + (al.con || 0) + (al.int || 0) + (al.wis || 0) + (al.luck || 0);
    if (spent <= 0) return false;
    state.player.allocAttrs = { str: 0, dex: 0, con: 0, int: 0, wis: 0, luck: 0 };
    state.player.attrPoints = (state.player.attrPoints || 0) + spent;
    recalcMaxHp();
    addFloatText(state.player.x, state.player.y - 36, `PONTOS RESETADOS (+${spent})!`, "#fde047");
    playSfx("coin");
    saveProgress();
    return true;
  }

  function getEquipBlockReason(item) {
    if (!item) return null;
    const clsLabels = { warrior: "Guerreiro", archer: "Arqueiro", mage: "Mago" };
    if (item.reqClass && item.reqClass !== state.player.cls) {
      return `Exclusivo de ${clsLabels[item.reqClass] || item.reqClass} (classe atual: ${clsLabels[state.player.cls] || state.player.cls}).`;
    }
    if (item.rarity === "unique" && item.reqAttr) {
      const attrs = getPlayerAttrs();
      const curVal = attrs[item.reqAttr.attr] || 0;
      if (curVal < item.reqAttr.val) {
        return `Requer ${item.reqAttr.val} de ${item.reqAttr.label} (você tem ${curVal}).`;
      }
    }
    return null;
  }

  function canEquipItem(item) {
    return !getEquipBlockReason(item);
  }

  function recalcMaxHp() {
    const baseLv = state.player.baseLevel.lv;
    const defLv = state.player.skills.defense.lv;
    const magLv = state.player.skills.magic.lv;
    const al = state.player.allocAttrs || { con: 0, int: 0, wis: 0 };
    const armDef = getTotalArmorDef();
    const gemFx = getActiveGemEffects();
    const hyb = getHybridGemBonuses(gemFx);
    let hpMult = hyb.hpMult;
    if (hasGemCombo(gemFx, "armor:pure_titan_bastion")) hpMult += 0.25;
    if (hasGemCombo(gemFx, "accessory:storm_living_root")) hpMult += 0.12;
    if (hasClassPassive("war_colossus_armor")) hpMult += 0.15;
    const rawHp = 100 + (baseLv - 1) * 15 + (defLv - 1) * 6 + (al.con || 0) * 8 + armDef * 3;
    state.player.maxHp = Math.round(rawHp * hpMult);
    state.player.maxMp = 50 + (baseLv - 1) * 8 + (magLv - 1) * 3 + (al.int || 0) * 4 + (al.wis || 0) * 2;
    if (state.player.hp > state.player.maxHp) state.player.hp = state.player.maxHp;
    if (state.player.mp > state.player.maxMp) state.player.mp = state.player.maxMp;
  }

  function gainBaseXp(amount) {
    const bl = state.player.baseLevel;
    const gemFx = getActiveGemEffects();
    const hyb = getHybridGemBonuses(gemFx);
    const cycle = getDayCycleInfo();
    const nightXpBonus = (state.area === "dungeon" && cycle.phase === "night") ? 0.15 : 0;
    const xpMult = 1
      + hyb.xpBonus
      + nightXpBonus
      + (hasGemCombo(gemFx, "accessory:pure_titan_bastion") ? 0.18 : 0)
      + (hasGemCombo(gemFx, "accessory:storm_living_root") ? 0.15 : 0);
    bl.xp += Math.round(amount * xpMult);
    while (bl.xp >= bl.next) {
      bl.xp -= bl.next;
      bl.lv += 1;
      bl.next = Math.round(bl.next * 1.38);
      state.player.attrPoints = (state.player.attrPoints || 0) + 5;
      recalcMaxHp();
      state.player.hp = state.player.maxHp;
      state.player.mp = state.player.maxMp;
      addFloatText(state.player.x, state.player.y - 46, `NÍVEL BASE ${bl.lv}! (+5 ATR)`, "#38bdf8");
      playSfx("levelup");
      saveProgress();
    }
  }

  function addFloatText(x, y, text, color) {
    const str = String(text || "");
    const isMajor = /CRÍTICO|NÍVEL|NV |BOSS|ÚNICO|FORJADO|TESOURO|MÍMICO|DIA |COMBO/i.test(str);
    // Shift upward & spread horizontally away from the center of combat so sprites stay crisp and visible
    const worldW = Math.max(ROOM_W, getWorldBounds().w);
    const spreadX = (Math.random() - 0.5) * (isMajor ? 28 : 38);
    let spawnX = Math.max(28, Math.min(worldW - 28, x + spreadX));
    let spawnY = y - (isMajor ? 20 : 14);
    // Anti-stacking nudge so rapid hits / AOE crits never pile on top of each other
    for (let pass = 0; pass < 4; pass++) {
      let collided = false;
      for (let i = state.floatingTexts.length - 1; i >= Math.max(0, state.floatingTexts.length - 8); i--) {
        const prev = state.floatingTexts[i];
        if (Math.abs(prev.x - spawnX) < 46 && Math.abs(prev.y - spawnY) < 16) {
          spawnY -= 15;
          spawnX = Math.max(28, Math.min(worldW - 28, spawnX + (pass % 2 === 0 ? 16 : -16)));
          collided = true;
          break;
        }
      }
      if (!collided) break;
    }
    spawnY = Math.max(14, spawnY);
    while (state.floatingTexts.length >= 9) {
      state.floatingTexts.shift();
    }
    const maxLife = isMajor ? 0.72 : 0.58;
    state.floatingTexts.push({
      x: spawnX,
      y: spawnY,
      vx: spreadX * 0.45,
      vy: isMajor ? -38 : -32,
      text: str,
      color: color || "#f8fafc",
      size: isMajor ? 12 : 10.5,
      life: maxLife,
      maxLife
    });
  }

  function gainSkillXp(skillKey, amount) {
    const sk = state.player.skills[skillKey];
    if (!sk) return;
    sk.xp += Math.round(amount * window.tune.skill_xp_rate);
    while (sk.xp >= sk.next) {
      sk.xp -= sk.next;
      sk.lv += 1;
      sk.next = Math.round(sk.next * 1.32);
      recalcMaxHp();
      if (skillKey === "defense") state.player.hp = Math.min(state.player.maxHp, state.player.hp + 15);
      addFloatText(state.player.x, state.player.y - 38, `${skillKey.toUpperCase()} NV ${sk.lv}!`, "#fbbf24");
      playSfx("levelup");
      saveProgress();
    }
  }

  function getPlayerSpeed() {
    const armorSpd = getTotalArmorSpd();
    const al = state.player.allocAttrs || { dex: 0 };
    const gemFx = getActiveGemEffects();
    const hyb = getHybridGemBonuses(gemFx);
    const cycle = getDayCycleInfo();
    const lArm = (gemFx.looseByGroup && gemFx.looseByGroup.armor) || {};
    const duskAirSpd = (cycle.phase === "dusk" && playerHasElement(gemFx, "air")) ? 0.10 : 0;
    const gemSpdMult = 1
      + duskAirSpd
      + (hasGemCombo(gemFx, "armor:forge_scalding_wind") ? 0.18 : 0)
      + (hasGemCombo(gemFx, "armor:pure_hurricane") ? 0.28 : 0)
      + hyb.spdMult
      + (lArm.air || 0) * 0.05;
    const chillMult = (state.player.slowTimer || 0) > 0 ? 0.70 : 1.0;
    const agiBuffSpd = (state.player.buffs && state.player.buffs.agiPotion > 0) ? 25 : 0;
    return Math.round((window.tune.player_speed + Math.min(75, (state.player.baseLevel.lv - 1) * 4) + (al.dex || 0) * 2 + armorSpd + agiBuffSpd) * gemSpdMult * chillMult);
  }

  function getPlayerDefense() {
    const wep = state.player.equipped[state.player.cls];
    const baseDef = Math.floor((state.player.baseLevel.lv - 1) * 0.4);
    const al = state.player.allocAttrs || { con: 0 };
    const gemFx = getActiveGemEffects();
    const cycle = getDayCycleInfo();
    let defMult = hasGemCombo(gemFx, "accessory:forge_cinder_shell") ? 1.15 : 1.0;
    if (playerHasElement(gemFx, "earth")) {
      if (cycle.phase === "day") defMult += 0.12;
      else if (cycle.phase === "dawn") defMult += 0.10;
    }
    const rawDef = (state.player.skills.defense.lv - 1) * 1.8 + baseDef + (al.con || 0) * 0.5 + getTotalArmorDef() + (wep ? wep.def : 0);
    return Math.round(rawDef * defMult);
  }

  function getPlayerDamage() {
    const cls = state.player.cls;
    const wep = state.player.equipped[cls];
    const wepAtk = wep ? Math.round(wep.atk * itemEff(wep)) : 0;
    const armAtk = getTotalArmorAtk();
    const baseBonus = (state.player.baseLevel.lv - 1) * 1.2;
    const al = state.player.allocAttrs || { str: 0, dex: 0, int: 0 };
    let baseDmg = 0;
    if (cls === "warrior") {
      baseDmg = window.tune.warrior_damage + (state.player.skills.melee.lv - 1) * 3.5 + baseBonus + (al.str || 0) * 1.5 + wepAtk * 1.7 + armAtk;
    } else if (cls === "archer") {
      baseDmg = window.tune.archer_damage + (state.player.skills.distance.lv - 1) * 3.3 + baseBonus + (al.dex || 0) * 1.5 + wepAtk * 1.6 + armAtk;
    } else {
      baseDmg = window.tune.mage_damage + (state.player.skills.magic.lv - 1) * 3.8 + baseBonus + (al.int || 0) * 1.6 + wepAtk * 1.8 + armAtk;
    }
    const gemFx = getActiveGemEffects();
    const hyb = getHybridGemBonuses(gemFx);
    const cycle = getDayCycleInfo();
    const lWep = (gemFx.looseByGroup && gemFx.looseByGroup.weapon) || {};
    if (hasGemCombo(gemFx, "weapon:magma_obsidian_bark")) baseDmg += getPlayerDefense() * 0.40;
    if (hasGemCombo(gemFx, "accessory:pure_titan_bastion")) baseDmg += getPlayerDefense() * 0.25;
    let dmgMult = 1 + (lWep.fire || 0) * 0.04 + hyb.dmgMult;
    if (gemFx.weaponElement === "fire") {
      if (cycle.phase === "day") dmgMult += 0.15;
      else if (cycle.phase === "dusk") dmgMult += 0.10;
    } else if (gemFx.weaponElement === "water" && cycle.phase === "night") {
      dmgMult += 0.15;
    }
    if (hasGemCombo(gemFx, "weapon:forge_furnace")) dmgMult += 0.18;
    if (hasGemCombo(gemFx, "weapon:storm_living_root")) dmgMult += 0.12;
    if (hasGemCombo(gemFx, "weapon:vapor_plasma_edge")) dmgMult += 0.22;
    if (hasGemCombo(gemFx, "weapon:pure_titan_bastion")) dmgMult += 0.22;
    if (hasGemCombo(gemFx, "weapon:pure_inferno")) dmgMult += 0.28;
    if (state.player.buffs && state.player.buffs.atkPotion > 0) dmgMult += 0.10;
    if (state.player.buffs && state.player.buffs.intPotion > 0 && cls === "mage") dmgMult += 0.15;
    return Math.round(baseDmg * dmgMult);
  }

  const _lastPixelFxAt = Object.create(null);
  function spawnPixelFx(name, x, y, opts) {
    if (!window.PixelFX) return;
    const now = performance.now();
    const minGap = (name === "crit-hit" || name === "fire-ring" || name === "lightning-strike") ? 200 : 100;
    if (_lastPixelFxAt[name] && (now - _lastPixelFxAt[name]) < minGap) return;
    _lastPixelFxAt[name] = now;
    const { w: worldW, h: worldH } = getWorldBounds();
    const { ox: offsetX, oy: offsetY } = getRoomOffsets(worldW, worldH);
    const sx = offsetX + x;
    const sy = offsetY + y;
    window.PixelFX.spawn(name, sx, sy, opts);
  }

  function cleansePlayerDebuffs() {
    const p = state.player;
    const hadAny = (p.stunTimer || 0) > 0 || (p.slowTimer || 0) > 0 || (p.burnTimer || 0) > 0 || (p.poisonTimer || 0) > 0;
    p.stunTimer = 0;
    p.slowTimer = 0;
    p.burnTimer = 0;
    p.poisonTimer = 0;
    if (hadAny) addFloatText(p.x, p.y - 42, "PURIFICADO!", "#67e8f9");
  }

  function usePotion() {
    if (state.potions <= 0 || state.player.hp >= state.player.maxHp) return false;
    state.potions -= 1;
    const gemFx = getActiveGemEffects();
    const hyb = getHybridGemBonuses(gemFx);
    const healMult = 1.0
      + hyb.potionMult
      + (hasGemCombo(gemFx, "armor:pure_abyssal_spring") ? 0.35 : 0)
      + (hasGemCombo(gemFx, "accessory:pure_abyssal_spring") ? 0.30 : 0)
      + (hasGemCombo(gemFx, "accessory:storm_healing_rain") ? 0.22 : 0);
    const heal = Math.round(state.player.maxHp * 0.48 * healMult);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    if (hasGemCombo(gemFx, "accessory:magma_geyser")) cleansePlayerDebuffs();
    addFloatText(state.player.x, state.player.y - 26, `+${heal} HP`, "#4ade80");
    state.effects.push({ type: "heal_burst", x: state.player.x, y: state.player.y, life: 0.55, maxLife: 0.55, color: "#4ade80", secondary: "#bbf7d0" });
    playSfx("coin");
    return true;
  }

  function useMpPotion() {
    if (state.mpPotions <= 0 || state.player.mp >= state.player.maxMp) return false;
    state.mpPotions -= 1;
    const gemFx = getActiveGemEffects();
    const mpMult = 1.0
      + (hasGemCombo(gemFx, "accessory:pure_abyssal_spring") ? 0.30 : 0)
      + (hasGemCombo(gemFx, "accessory:storm_healing_rain") ? 0.22 : 0);
    const gain = Math.round(state.player.maxMp * 0.55 * mpMult);
    state.player.mp = Math.min(state.player.maxMp, state.player.mp + gain);
    if (hasGemCombo(gemFx, "accessory:magma_geyser")) cleansePlayerDebuffs();
    addFloatText(state.player.x, state.player.y - 26, `+${gain} MP`, "#c084fc");
    state.effects.push({ type: "heal_burst", x: state.player.x, y: state.player.y, life: 0.55, maxLife: 0.55, color: "#c084fc", secondary: "#f3e8ff" });
    playSfx("coin");
    return true;
  }

  function useAtkPotion() {
    if ((state.atkPotions || 0) <= 0) return false;
    state.atkPotions -= 1;
    state.player.buffs.atkPotion = 60.0;
    addFloatText(state.player.x, state.player.y - 30, "+10% ATAQUE (60s)!", "#fb923c");
    state.effects.push({ type: "heal_burst", x: state.player.x, y: state.player.y, life: 0.55, maxLife: 0.55, color: "#f97316", secondary: "#fed7aa" });
    playSfx("levelup");
    saveProgress();
    return true;
  }

  function useAgiPotion() {
    if ((state.agiPotions || 0) <= 0) return false;
    state.agiPotions -= 1;
    state.player.buffs.agiPotion = 60.0;
    addFloatText(state.player.x, state.player.y - 30, "+25 VEL / +10% CRIT (60s)!", "#4ade80");
    state.effects.push({ type: "heal_burst", x: state.player.x, y: state.player.y, life: 0.55, maxLife: 0.55, color: "#22c55e", secondary: "#bbf7d0" });
    playSfx("levelup");
    saveProgress();
    return true;
  }

  function useIntPotion() {
    if ((state.intPotions || 0) <= 0) return false;
    state.intPotions -= 1;
    state.player.buffs.intPotion = 60.0;
    addFloatText(state.player.x, state.player.y - 30, "+15% MAGIA / +10% CDR (60s)!", "#38bdf8");
    state.effects.push({ type: "heal_burst", x: state.player.x, y: state.player.y, life: 0.55, maxLife: 0.55, color: "#38bdf8", secondary: "#bae6fd" });
    playSfx("levelup");
    saveProgress();
    return true;
  }

  function syncPartyCompanions(snap = false) {
    const p = state.player;
    const otherClasses = ["warrior", "archer", "mage"].filter((c) => c !== p.cls);
    if (!Array.isArray(state.partyCompanions) || state.partyCompanions.length !== 2) {
      state.partyCompanions = otherClasses.map((c, idx) => ({
        cls: c,
        x: p.x - 28,
        y: p.y + (idx === 0 ? -16 : 18),
        vx: 0,
        vy: 0,
        flipX: p.flipX,
        anim: "idle",
        animClock: idx * 0.4,
        atkTimer: 0
      }));
      return;
    }
    for (let i = 0; i < 2; i++) {
      state.partyCompanions[i].cls = otherClasses[i];
      if (snap) {
        state.partyCompanions[i].x = p.x + (p.flipX ? 1 : -1) * 26;
        state.partyCompanions[i].y = p.y + (i === 0 ? -16 : 18);
        state.partyCompanions[i].vx = 0;
        state.partyCompanions[i].vy = 0;
        state.partyCompanions[i].anim = "idle";
      }
    }
  }

  function switchClass(cls) {
    if (state.player.cls === cls) return;
    syncPartyCompanions(false);
    const comp = state.partyCompanions.find((c) => c.cls === cls);
    const oldCls = state.player.cls;
    if (comp) {
      const px = state.player.x, py = state.player.y, pf = state.player.flipX;
      state.player.x = comp.x;
      state.player.y = comp.y;
      state.player.flipX = comp.flipX;
      comp.x = px;
      comp.y = py;
      comp.flipX = pf;
      comp.cls = oldCls;
    }
    state.player.cls = cls;
    const labels = { warrior: "Guerreiro", archer: "Arqueiro", mage: "Mago" };
    addFloatText(state.player.x, state.player.y - 30, labels[cls], "#93c5fd");
  }

  function meetsLevelReq(level) {
    const req = window.DungeonGen.getLevelReq(level);
    const baseLv = (state.player.baseLevel && state.player.baseLevel.lv) || 1;
    const def = state.player.skills.defense.lv;
    return {
      ok: baseLv >= req.baseLv && def >= req.def,
      req,
      baseLv,
      def
    };
  }

  function enterDungeon(level) {
    const targetLv = Math.max(1, Math.min(state.maxUnlockedLevel, level));
    const check = meetsLevelReq(targetLv);
    if (!check.ok) {
      state.portalCooldown = 2.0;
      addFloatText(state.player.x, state.player.y - 34, `Requisito Nv${targetLv}: Base Nv ${check.req.baseLv} / Def ${check.req.def}`, "#f87171");
      state.lastNotice = `Masmorra Nível ${targetLv} exige Nível Base ${check.req.baseLv} e Defesa ${check.req.def}.`;
      return false;
    }
    state.portalCooldown = 1.8;
    state.selectedLevel = targetLv;
    state.townInterior = null;
    state.stairCooldown = 0.8;
    state.floorCache = {};
    state.dungeon = window.DungeonGen.generateDungeon(state.selectedLevel, 1);
    state.floorCache[1] = state.dungeon;
    state.area = "dungeon";
    state.runLoot = [];
    state.runGold = 0;
    state.dungeonKeys = 0;
    state.projectiles = [];
    state.effects = [];
    if (window.PixelFX) { window.PixelFX.clear(); window.PixelFX.setAmbient(null); }
    const startR = state.dungeon.rooms.get("0,0") || state.dungeon.rooms.values().next().value;
    state.player.x = (startR ? startR.wx : 0) + state.dungeon.roomW / 2;
    state.player.y = (startR ? startR.wy : 0) + state.dungeon.roomH / 2;
    state.lastAttackTarget = null;
    syncPartyCompanions(true);
    _dungeonFloorCache.canvas = null;
    updateCamera(0, true);
    state.player.hp = state.player.maxHp;
    state.player.mp = state.player.maxMp;
    state.modal = null;
    state.lastNotice = state.dungeon.maxFloors === 1
      ? `Masmorra Nv ${targetLv} (Chefe Único · Andar 1/1) — Derrote o Boss e abra o Baú!`
      : `Masmorra Nv ${targetLv} · Andar 1/${state.dungeon.maxFloors || 3} — Encontre a Escada para descer!`;
    saveProgress();
  }

  function descendFloor() {
    const d = state.dungeon;
    if (!d || d.floor >= 3) return;
    if (!state.floorCache) state.floorCache = {};
    state.floorCache[d.floor] = d;
    const nextFloor = d.floor + 1;
    const cached = state.floorCache[nextFloor];
    state.dungeon = cached || window.DungeonGen.generateDungeon(d.level, nextFloor);
    state.floorCache[nextFloor] = state.dungeon;
    state.dungeon.currentKey = "0,0";
    const startRoom = state.dungeon.rooms.get("0,0");
    if (startRoom) startRoom.visited = true;
    state.projectiles = [];
    state.effects = [];
    if (window.PixelFX) window.PixelFX.clear();
    state.player.x = (startRoom ? startRoom.wx : 0) + state.dungeon.roomW / 2;
    state.player.y = (startRoom ? startRoom.wy : 0) + state.dungeon.roomH / 2;
    state.stairCooldown = 1.2;
    _dungeonFloorCache.canvas = null;
    updateCamera(0, true);
    playSfx("levelup");
    addFloatText(state.player.x, state.player.y - 36, `ANDAR ${nextFloor}/3!`, "#34d399");
    state.lastNotice = nextFloor === 3
      ? `Andar 3/3 (Final) — Encontre e derrote o Boss!`
      : `Andar ${nextFloor}/3 — Encontre a Escada para o Andar 3!`;
  }

  function ascendFloor() {
    const d = state.dungeon;
    if (!d || d.floor <= 1) return;
    if (!state.floorCache) state.floorCache = {};
    state.floorCache[d.floor] = d;
    const prevFloor = d.floor - 1;
    const cached = state.floorCache[prevFloor];
    state.dungeon = cached || window.DungeonGen.generateDungeon(d.level, prevFloor);
    state.floorCache[prevFloor] = state.dungeon;
    // Place player safely below the descending stairs on the previous floor (avoid instant re-trigger)
    let targetRoom = state.dungeon.rooms.get("0,0");
    for (const r of state.dungeon.rooms.values()) {
      if (r.type === "stairs" && r.stairs) {
        targetRoom = r;
        break;
      }
    }
    state.dungeon.currentKey = `${targetRoom.gx},${targetRoom.gy}`;
    targetRoom.visited = true;
    state.projectiles = [];
    state.effects = [];
    if (window.PixelFX) window.PixelFX.clear();
    if (targetRoom.stairs) {
      state.player.x = targetRoom.stairs.x;
      state.player.y = targetRoom.stairs.y + 42;
    } else {
      state.player.x = (targetRoom.wx || 0) + state.dungeon.roomW / 2;
      state.player.y = (targetRoom.wy || 0) + state.dungeon.roomH / 2;
    }
    state.stairCooldown = 1.2;
    _dungeonFloorCache.canvas = null;
    updateCamera(0, true);
    playSfx("levelup");
    addFloatText(state.player.x, state.player.y - 36, `ANDAR ${prevFloor}/3 ▲`, "#38bdf8");
    state.lastNotice = `Voltou ao Andar ${prevFloor}/3.`;
  }

  function returnToTown(bankLoot) {
    if (bankLoot) {
      for (const item of state.runLoot) {
        state.inventory.push(item);
      }
      state.gold += state.runGold;
    }
    state.runLoot = [];
    state.runGold = 0;
    state.area = "town";
    state.townRoom = "plaza";
    state.townInterior = null;
    state.dungeon = null;
    state.floorCache = {};
    state.projectiles = [];
    state.effects = [];
    if (window.PixelFX) window.PixelFX.clear();
    state.player.x = 720;
    state.player.y = 585;
    state.lastAttackTarget = null;
    syncPartyCompanions(true);
    state.portalCooldown = 1.8;
    _dungeonFloorCache.canvas = null;
    updateCamera(0, true);
    state.player.hp = state.player.maxHp;
    state.player.mp = state.player.maxMp;
    saveProgress();
  }

  function handleDeath() {
    playSfx("hurt");
    const goldLossPct = window.tune.death_gold_loss_pct;
    const itemLossChance = window.tune.death_item_loss_chance;

    const totalGoldBefore = state.gold + state.runGold;
    const lostGold = Math.floor(totalGoldBefore * goldLossPct);
    state.gold = Math.max(0, totalGoldBefore - lostGold);
    state.runGold = 0;

    const keptItems = [];
    const lostItems = [];
    for (const item of state.runLoot) {
      if (Math.random() < itemLossChance) {
        lostItems.push(item);
      } else {
        keptItems.push(item);
        state.inventory.push(item);
      }
    }
    state.runLoot = [];

    if (state.idleMode && state.idleAutoLoop) {
      // In Idle auto-loop, show brief notice and respawn in town to recover/re-enter
      returnToTown(false);
      state.lastNotice = `Derrotado! Perdeu ${lostGold} ouro e ${lostItems.length} item(ns). Skills mantidas.`;
      addFloatText(state.player.x, state.player.y - 34, `-${lostGold} Ouro`, "#f87171");
    } else {
      state.modal = {
        type: "deathReport",
        lostGold,
        lostItems,
        keptItems
      };
      returnToTown(false);
    }
    saveProgress();
  }

  function openTreasureChest(room) {
    if (!room.chest || room.chest.opened) return;
    if (room.chest.lockedByKey) {
      if ((state.dungeonKeys || 0) <= 0) {
        if (!room.chest.warnCd || room.chest.warnCd <= 0) {
          room.chest.warnCd = 1.5;
          addFloatText(room.chest.x, room.chest.y - 26, "Trancado! Precisa de 1 Chave", "#fbbf24");
        }
        return;
      }
      state.dungeonKeys -= 1;
    }
    room.chest.opened = true;
    const lv = state.dungeon.level;

    if (room.chest.isMimic) {
      playSfx("hurt");
      spawnPixelFx("crit-hit", room.chest.x, room.chest.y);
      const mimic = window.DungeonGen.makeMonster("mimic", lv, room.chest.x, room.chest.y, false);
      room.monsters.push(mimic);
      room.cleared = false;
      addFloatText(room.chest.x, room.chest.y - 26, "SURPRESA: É UM MÍMICO!", "#ef4444");
      state.lastNotice = "O Baú Surpresa era um Mímico! Derrote-o para pegar o saque!";
    } else {
      playSfx("unique");
      state.effects.push({ type: "chest_open", x: room.chest.x, y: room.chest.y, life: 0.65, maxLife: 0.65, color: "#22d3ee" });
      const gold = (room.chest.lockedByKey ? 55 : 35) + lv * 22;
      state.runGold += gold;
      const item = window.DungeonGen.rollLootItem(lv, false);
      state.runLoot.push(item);
      if (room.chest.lockedByKey) state.potions = Math.min(999, state.potions + 1);
      addFloatText(room.chest.x, room.chest.y - 26, `TESOURO! +${gold} Ouro & ${item.name}`, "#22d3ee");
      state.lastNotice = `Baú aberto: +${gold} Ouro e ${item.name}!`;
    }
  }

  function getDominantClass() {
    const sk = state.player.skills;
    if (sk.distance.lv > sk.melee.lv && sk.distance.lv >= sk.magic.lv) return "archer";
    if (sk.magic.lv > sk.melee.lv && sk.magic.lv > sk.distance.lv) return "mage";
    return "warrior";
  }

  function openBossChest(room) {
    if (room.chest.opened) return;
    room.chest.opened = true;
    state.dungeon.chestOpened = true;
    advanceQuestProgress("boss", 1);
    playSfx("unique");
    state.effects.push({ type: "chest_open", x: room.chest.x, y: room.chest.y, life: 0.65, maxLife: 0.65, color: "#fbbf24" });

    const lv = state.dungeon.level;
    const bonusGold = 45 + lv * 30;
    state.runGold += bonusGold;
    state.potions = Math.min(999, state.potions + 2);

    const domCls = getDominantClass();
    const item1 = window.DungeonGen.rollLootItem(lv, true, { dominantClass: domCls, lastUniqueSlot: state.lastUniqueSlot });
    if (item1.rarity === "unique") state.lastUniqueSlot = item1.slot;
    const item2 = Math.random() < 0.45
      ? window.DungeonGen.rollLootItem(lv, true, { dominantClass: domCls, lastUniqueSlot: state.lastUniqueSlot })
      : null;
    if (item2 && item2.rarity === "unique") state.lastUniqueSlot = item2.slot;
    state.runLoot.push(item1);
    if (item2) state.runLoot.push(item2);

    if (lv >= state.maxUnlockedLevel) {
      state.maxUnlockedLevel = lv + 1;
    }

    const uniqueItem = item1.rarity === "unique" ? item1 : (item2 && item2.rarity === "unique" ? item2 : null);
    addFloatText(room.chest.x, room.chest.y - 25, uniqueItem ? `ÚNICO: ${uniqueItem.name}!` : `${item1.name}!`, uniqueItem ? "#f59e0b" : "#60a5fa");
    state.lastNotice = `Baú aberto! +${bonusGold} ouro, +2 poções, ${item1.name}${item2 ? " e " + item2.name : ""}.`;

    if (!state.idleMode) {
      state.modal = {
        type: "victoryReport",
        level: lv,
        bonusGold,
        items: item2 ? [item1, item2] : [item1],
        unlockedNext: state.maxUnlockedLevel
      };
    }
    saveProgress();
  }

  function spawnDustPuff(x, y, count = 3, baseVx = 0, baseVy = -12, sizeMult = 1) {
    const p = state.player;
    if (!p.stepDust) p.stepDust = [];
    if (window.RenderFX && window.RenderFX.gfxQuality === "low") return;
    const biomeId = (state.area === "dungeon" && state.dungeon && state.dungeon.biome) ? state.dungeon.biome.id : null;
    let rgb = "224, 198, 158";
    if (state.area === "town" && state.townRoom === "plaza") rgb = "194, 200, 212";
    else if (biomeId === "ruins") rgb = "238, 206, 134";
    else if (biomeId === "ash") rgb = "120, 116, 122";
    else if (biomeId === "frost") rgb = "220, 242, 255";
    else if (biomeId === "magma") rgb = "196, 134, 108";
    else if (biomeId === "forest" || biomeId === "swamp") rgb = "158, 186, 146";
    else if (state.area === "dungeon") rgb = "182, 178, 204";

    for (let i = 0; i < count; i++) {
      if (p.stepDust.length >= 22) p.stepDust.shift();
      const life = 0.24 + Math.random() * 0.12;
      p.stepDust.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 4,
        vx: baseVx + (Math.random() - 0.5) * 24,
        vy: baseVy - Math.random() * 12,
        size: (2.2 + Math.random() * 2.0) * sizeMult,
        rgb,
        life,
        maxLife: life
      });
    }
  }

  function performAttack(targetX, targetY) {
    const p = state.player;
    if (p.atkTimer > 0) return;

    const cls = p.cls;
    const dmg = getPlayerDamage();

    if (targetX !== undefined && targetY !== undefined) {
      p.flipX = targetX < p.x;
    }
    state.lastAttackTime = simTime;
    const nearAimTarget = findNearestTarget();
    if (nearAimTarget && !nearAimTarget.dead) {
      state.lastAttackTarget = nearAimTarget;
    }
    const aimAngle = targetX !== undefined ? Math.atan2(targetY - p.y, targetX - p.x) : (p.flipX ? Math.PI : 0);

    if (cls === "warrior") {
      p.atkTimer = 0.38;
      // Alternating slash angle & OboroPixel Attack1 / Attack2 animations
      p._slashParity = ((p._slashParity || 0) + 1) % 2;
      p.anim = p._slashParity === 0 ? "attack1" : "attack2";
      p.animClock = 0;
      playSfx("hit");
      const reach = 74;
      const dir = p.flipX ? -1 : 1;
      state.effects.push({
        type: "slash_smear",
        x: p.x + Math.cos(aimAngle) * 18,
        y: p.y - 6 + Math.sin(aimAngle) * 12,
        angle: aimAngle,
        parity: p._slashParity,
        flipX: p.flipX,
        radius: 30,
        life: 0.19,
        maxLife: 0.19
      });
      // Subtle heavy-swing ghost on alternating attack2 (disabled in Idle 2x/3x)
      const blurOk = !(state.idleMode && state.idleSpeed > 1) && (!window.RenderFX || window.RenderFX.gfxQuality !== "low");
      if (blurOk && p._slashParity === 1) {
        if (!p.dashTrail) p.dashTrail = [];
        p.dashTrail.push({ x: p.x - dir * 5, y: p.y, flipX: p.flipX, anim: "attack2", life: 0.11, maxLife: 0.11 });
      }

      if (state.area === "town") {
        for (const m of state.trainMobs) {
          if (Math.hypot(m.x - p.x, m.y - p.y) <= reach) {
            m.hurtTimer = 0.16;
            m.hurtMax = 0.16;
            m.hurtDir = m.x >= p.x ? 1 : -1;
            spawnPixelFx("hit-spark", m.x, m.y - 10, { fade: 0.42, light: 0.35 });
            spawnDustPuff(m.x, m.y + 10, 2, (m.x - p.x) * 0.25, -8, 0.9);
            addFloatText(m.x, m.y - 28, `${dmg}`, "#f8fafc");
            gainSkillXp("melee", 9);
            gainSkillXp("defense", 3);
          }
        }
      } else if (state.dungeon) {
        for (const m of getAllFloorMonsters(state.dungeon)) {
          if (m.dead) continue;
          if (Math.hypot(m.x - p.x, m.y - p.y) <= reach) {
            damageMonster(m, dmg, "melee");
          }
        }
      }
    } else if (cls === "archer") {
      p.atkTimer = 0.30;
      p.anim = "attack1";
      p.animClock = 0;
      playSfx("shoot");
      const angle = aimAngle;
      // Crisp bowstring snap flash at bow hand
      state.effects.push({
        type: "bow_snap",
        x: p.x + Math.cos(angle) * 16,
        y: p.y - 8 + Math.sin(angle) * 14,
        angle,
        life: 0.13,
        maxLife: 0.13
      });
      const projMult = hasGemCombo(getActiveGemEffects(), "weapon:forge_scalding_wind") ? 1.2 : 1.0;
      state.projectiles.push({
        from: "player",
        kind: "arrow",
        skill: "distance",
        x: p.x + Math.cos(angle) * 10,
        y: p.y - 7 + Math.sin(angle) * 8,
        vx: Math.cos(angle) * 435 * projMult,
        vy: Math.sin(angle) * 435 * projMult,
        angle,
        dmg,
        radius: 9,
        trail: [],
        life: 1.1
      });
    } else {
      p.atkTimer = 0.44;
      p.anim = "attack2";
      p.animClock = 0;
      playSfx("shoot");
      const angle = aimAngle;
      // Arcane staff tip pulse ring when casting basic bolt
      state.effects.push({
        type: "staff_pulse",
        x: p.x + Math.cos(angle) * 17,
        y: p.y - 11 + Math.sin(angle) * 12,
        life: 0.18,
        maxLife: 0.18
      });
      const projMult = hasGemCombo(getActiveGemEffects(), "weapon:forge_scalding_wind") ? 1.2 : 1.0;
      state.projectiles.push({
        from: "player",
        kind: "orb",
        skill: "magic",
        x: p.x + Math.cos(angle) * 12,
        y: p.y - 9 + Math.sin(angle) * 8,
        vx: Math.cos(angle) * 345 * projMult,
        vy: Math.sin(angle) * 345 * projMult,
        angle,
        dmg,
        radius: 14,
        sparks: [],
        life: 1.3
      });
    }
  }

  function getEnchantBonus(stat) {
    const eq = state.player.equipped;
    const activeKeys = [state.player.cls, ...ARMOR_SLOTS];
    let total = 0;
    for (const k of activeKeys) {
      const it = eq[k];
      if (it && it.enchant && it.enchant.stat === stat) total += it.enchant.val;
    }
    return total;
  }

  function pushMonster(m, fromX, fromY, distPx) {
    if (!m || m.dead || distPx <= 0) return;
    const dx = m.x - fromX;
    const dy = m.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    const factor = m.isMilestoneBoss ? 0.35 : m.isBoss ? 0.55 : 1.0;
    m.x = Math.max(42, Math.min(ROOM_W - 42, m.x + (dx / d) * distPx * factor));
    m.y = Math.max(42, Math.min(ROOM_H - 42, m.y + (dy / d) * distPx * factor));
  }

  function damageMonster(m, dmg, skillKey, extraCrit, _isGemProc, _isSkill) {
    if (m.dead) return;
    m.aggro = true;
    state.lastAttackTarget = m;
    state.lastAttackTime = simTime;
    const bonuses = getCombatBonuses();
    const gemFx = getActiveGemEffects();
    const hyb = getHybridGemBonuses(gemFx);
    const lWep = (gemFx.looseByGroup && gemFx.looseByGroup.weapon) || {};
    const lAcc = (gemFx.looseByGroup && gemFx.looseByGroup.accessory) || {};

    const elSet = getElementalSetCounts();
    let scaledDmg = dmg;
    if (m.isBoss && ((lWep.earth || 0) > 0 || hasElemPassive("earth_boss_breaker"))) {
      scaledDmg *= (1 + (lWep.earth || 0) * 0.04 + (hasElemPassive("earth_boss_breaker") ? 0.18 : 0));
    }
    // Skill damage amplification from Accessory Gem Combos & Elemental Unique
    if (_isSkill && !_isGemProc) {
      let skMult = 1 + hyb.skillDmgMult + (lAcc.fire || 0) * 0.04 + (hasElemPassive("fire_skill_amp") ? 0.15 : 0);
      if (hasGemCombo(gemFx, "accessory:pure_inferno")) skMult += 0.25;
      if (hasGemCombo(gemFx, "accessory:forge_furnace")) skMult += 0.20;
      if (hasGemCombo(gemFx, "accessory:magma_fissure")) skMult += 0.18;
      if (hasGemCombo(gemFx, "accessory:vapor_plasma_edge")) skMult += 0.15;
      scaledDmg *= skMult;
    }

    // Elemental Advantage (Water > Fire > Air > Earth > Water) from Weapon Gems OR Native Elemental Weapon
    let elemMult = 1.0;
    const activeWep = state.player.equipped[state.player.cls];
    const effWepElem = gemFx.weaponElement || (activeWep && activeWep.nativeElement) || null;
    if (!_isGemProc && effWepElem && m.element && window.GemSystem && window.GemSystem.getElementAdvantage) {
      elemMult = window.GemSystem.getElementAdvantage(effWepElem, m.element);
      scaledDmg *= elemMult;
    }

    const critChance = bonuses.critChance + (extraCrit || 0);
    const isCrit = critChance > 0 && Math.random() < critChance;
    const critMult = bonuses.critDmgMult || 1.75;
    const finalDmg = Math.max(1, Math.round(isCrit ? scaledDmg * critMult : scaledDmg));
    m.hp -= finalDmg;
    m.hurtTimer = 0.14;
    m.hurtMax = 0.14;
    m.hurtDir = m.x >= state.player.x ? 1 : -1;
    // Compact hit-spark for impacts so combat stays crisp and readable
    if (isCrit) {
      spawnPixelFx("hit-spark", m.x, m.y - 8, { fade: 0.36, light: 0.24 });
    } else {
      spawnPixelFx("hit-spark", m.x, m.y - 8, { fade: 0.30, light: 0.18 });
    }
    if (!_isGemProc) {
      spawnDustPuff(m.x, m.y + 9, isCrit ? 4 : 2, m.hurtDir * 16, -9, isCrit ? 1.05 : 0.85);
    }
    const advTag = elemMult > 1.05 ? " ✦" : "";
    addFloatText(m.x, m.y - 30, isCrit ? `CRÍTICO ${finalDmg}${advTag}!` : `${finalDmg}${advTag}`, isCrit ? "#f97316" : (elemMult > 1.05 ? "#38bdf8" : "#fde047"));
    gainSkillXp(skillKey, m.isBoss ? 14 : 8);

    // Degrade active weapon durability moderately so a weapon lasts ~2.5+ full dungeon runs
    if (!_isGemProc && Math.random() < (_isSkill ? 0.12 : 0.16)) degradeItem(state.player.equipped[state.player.cls]);

    // Melee skill grants Double Hit chance!
    if (!_isGemProc && !m.dead && m.hp > 0 && Math.random() < bonuses.doubleHitChance) {
      const dblDmg = Math.max(1, Math.round(finalDmg * 0.65));
      m.hp -= dblDmg;
      addFloatText(m.x + 12, m.y - 44, `DUPLO ${dblDmg}!`, "#a78bfa");
    }

    const ls = getEnchantBonus("lifesteal")
      + (hasGemCombo(gemFx, "weapon:pure_abyssal_spring") ? 0.07 : 0)
      + (_isSkill && hasGemCombo(gemFx, "accessory:storm_healing_rain") ? 0.06 : 0)
      + (hasElemPassive("water_lifesteal") ? 0.06 : 0);
    if (ls > 0 && state.player.hp < state.player.maxHp) {
      const heal = Math.max(1, Math.round(finalDmg * ls));
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    }
    const manaHit = getEnchantBonus("manaOnHit")
      + (lWep.water || 0) * 1.5
      + (hasGemCombo(gemFx, "accessory:magma_geyser") ? 3 : 0)
      + (hasElemPassive("water_chill_siphon") ? 4 : 0);
    if (manaHit > 0 && state.player.mp < state.player.maxMp) {
      state.player.mp = Math.min(state.player.maxMp, state.player.mp + manaHit);
    }

    // Native Elemental Unique Passives (Combustion 3-hit & Water Chill)
    if (!_isGemProc && m.hp > 0 && state.dungeon) {
      const room = state.dungeon.rooms.get(state.dungeon.currentKey);
      if (hasElemPassive("fire_combustion")) {
        m._fireHits = (m._fireHits || 0) + 1;
        if (m._fireHits >= 3) {
          m._fireHits = 0;
          const expDmg = Math.max(4, Math.round(finalDmg * 0.45));
          addFloatText(m.x, m.y - 46, `COMBUSTÃO ${expDmg}!`, "#f97316");
          spawnPixelFx("fire-ring", m.x, m.y - 8, { fade: 0.55, light: 0.5 });
          for (const om of room.monsters) {
            if (!om.dead && Math.hypot(om.x - m.x, om.y - m.y) <= 78) {
              damageMonster(om, expDmg, skillKey, 0, true, false);
            }
          }
        }
      }
      if (hasElemPassive("water_chill_siphon")) {
        m.slowTimer = Math.max(m.slowTimer || 0, 2.5);
      }
    }

    // Weapon & Skill Elemental Gem Combo Procs
    if (!_isGemProc && m.hp > 0 && state.dungeon) {
      const room = state.dungeon.rooms.get(state.dungeon.currentKey);
      const p = state.player;
      if (hasGemCombo(gemFx, "weapon:forge_furnace") || (_isSkill && hasGemCombo(gemFx, "accessory:forge_furnace"))) {
        m.burnTimer = 3.0;
        m.burnTick = 0.9;
        m.burnDmg = Math.max(2, Math.round(finalDmg * 0.14));
      }
      if (hasGemCombo(gemFx, "weapon:forge_cinder_shell")) {
        m.weakenTimer = 3.0;
      }
      if (hasGemCombo(gemFx, "weapon:storm_healing_rain")) {
        m.slowTimer = 2.0;
        const heal = Math.max(1, Math.round(finalDmg * 0.05));
        if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + heal);
      }
      if (hasGemCombo(gemFx, "weapon:storm_living_root") && Math.random() < 0.22) {
        m.stunTimer = Math.max(m.stunTimer || 0, 0.8);
        addFloatText(m.x, m.y - 46, "ENRAIZADO!", "#a3e635");
      }
      if (hasGemCombo(gemFx, "weapon:vapor_blind_mist") && Math.random() < 0.22) {
        m.blindTimer = 3.0;
        addFloatText(m.x, m.y - 46, "CEGO!", "#38bdf8");
      }
      if (isCrit && hasGemCombo(gemFx, "weapon:vapor_impulse")) {
        pushMonster(m, p.x, p.y, 26);
      }
      if (hasGemCombo(gemFx, "weapon:magma_geyser") && Math.random() < 0.20) {
        m.stunTimer = Math.max(m.stunTimer || 0, 0.75);
        pushMonster(m, p.x, p.y, 22);
        spawnPixelFx("hit-spark", m.x, m.y - 4, { fade: 0.36, light: 0.25 });
        addFloatText(m.x, m.y - 48, "GÊISER!", "#38bdf8");
      }
      if ((hasGemCombo(gemFx, "weapon:storm_lightning") && Math.random() < 0.25 || hasGemCombo(gemFx, "weapon:pure_hurricane") && Math.random() < 0.30) && room) {
        const boltDmg = Math.max(3, Math.round(finalDmg * 0.45));
        addFloatText(m.x, m.y - 52, "RAIO!", "#e2e8f0");
        spawnPixelFx("lightning-strike", m.x, m.y - 10, { fade: 0.42, light: 0.32 });
        for (const m2 of room.monsters) {
          if (!m2.dead && m2 !== m && Math.hypot(m2.x - m.x, m2.y - m.y) <= 95) {
            damageMonster(m2, boltDmg, skillKey, 0, true);
          }
        }
      }
      if (hasGemCombo(gemFx, "weapon:magma_fissure") && Math.random() < 0.22 && room) {
        const lavaDmg = Math.max(3, Math.round(finalDmg * 0.50));
        state.effects.push({ type: "aoe", x: m.x, y: m.y, radius: 52, life: 0.35, color: "#f97316" });
        addFloatText(m.x, m.y - 54, "FISSURA!", "#f97316");
        for (const m2 of room.monsters) {
          if (!m2.dead && Math.hypot(m2.x - m.x, m2.y - m.y) <= 56) {
            damageMonster(m2, lavaDmg, skillKey, 0, true);
          }
        }
      }
      if (hasGemCombo(gemFx, "weapon:pure_inferno")) {
        m.burnTimer = Math.max(m.burnTimer || 0, 3.0);
        m.burnTick = 0.85;
        m.burnDmg = Math.max(m.burnDmg || 0, Math.max(3, Math.round(finalDmg * 0.18)));
        if (Math.random() < 0.25 && room) {
          const waveDmg = Math.max(4, Math.round(finalDmg * 0.55));
          state.effects.push({ type: "aoe", x: m.x, y: m.y, radius: 64, life: 0.36, color: "#f97316" });
          addFloatText(m.x, m.y - 56, "INFERNO PURO!", "#f97316");
          for (const m2 of room.monsters) {
            if (!m2.dead && m2 !== m && Math.hypot(m2.x - m.x, m2.y - m.y) <= 68) {
              damageMonster(m2, waveDmg, skillKey, 0, true);
            }
          }
        }
      }
      if (hasGemCombo(gemFx, "weapon:pure_abyssal_spring")) {
        m.slowTimer = Math.max(m.slowTimer || 0, 2.4);
        p.mp = Math.min(p.maxMp, p.mp + 4);
      }
      if (hasGemCombo(gemFx, "weapon:pure_titan_bastion")) {
        pushMonster(m, p.x, p.y, 18);
        if (Math.random() < 0.25) {
          m.stunTimer = Math.max(m.stunTimer || 0, 0.8);
          addFloatText(m.x, m.y - 48, "SÍSMICO!", "#a3e635");
        }
      }
      if (hyb.burn) {
        m.burnTimer = Math.max(m.burnTimer || 0, 2.2);
        m.burnTick = 0.9;
        m.burnDmg = Math.max(m.burnDmg || 0, Math.max(2, Math.round(finalDmg * 0.10)));
      }
      if (hyb.slow) m.slowTimer = Math.max(m.slowTimer || 0, 1.8);
      if (hyb.mpOnHit > 0) p.mp = Math.min(p.maxMp, p.mp + hyb.mpOnHit);
      if (hyb.stunChance > 0 && Math.random() < hyb.stunChance) {
        m.stunTimer = Math.max(m.stunTimer || 0, 0.6);
      }
      if (hyb.knockbackHit > 0) pushMonster(m, p.x, p.y, hyb.knockbackHit);
    }

    if (m.hp <= 0 && !m.dead) {
      m.dead = true;
      m.deathTimer = 0.65;
      m.anim = "death";
      spawnPixelFx(m.isBoss ? "crit-hit" : "hit-spark", m.x, m.y - 8);
      gainBaseXp(m.xp);
      advanceQuestProgress("kill", 1);
      if (m.isBoss) advanceQuestProgress("boss", 1);
      if (hasGemCombo(gemFx, "accessory:pure_inferno")) {
        state.player.mp = Math.min(state.player.maxMp, state.player.mp + 6);
      }
      const room = state.dungeon.rooms.get(state.dungeon.currentKey);
      // Ressonância Pura Inferno (Arma): explosão ao derrotar inimigos
      if (!_isGemProc && hasGemCombo(gemFx, "weapon:pure_inferno") && room) {
        const expDmg = Math.max(5, Math.round(finalDmg * 0.60));
        state.effects.push({ type: "aoe", x: m.x, y: m.y, radius: 72, life: 0.38, color: "#f97316" });
        addFloatText(m.x, m.y - 58, "EXPLOSÃO INFERNAL!", "#f97316");
        for (const m2 of room.monsters) {
          if (!m2.dead && m2 !== m && Math.hypot(m2.x - m.x, m2.y - m.y) <= 74) {
            damageMonster(m2, expDmg, skillKey, 0, true);
          }
        }
      }
      const alLuck = (state.player.allocAttrs && state.player.allocAttrs.luck) || 0;
      const nightGoldBonus = getDayCycleInfo().phase === "night" ? 0.15 : 0;
      const goldMult = 1
        + nightGoldBonus
        + getEnchantBonus("goldBonus")
        + alLuck * 0.01
        + hyb.goldBonus
        + (lAcc.earth || 0) * 0.06
        + (hasGemCombo(gemFx, "accessory:pure_titan_bastion") ? 0.35 : 0)
        + (hasGemCombo(gemFx, "accessory:forge_cinder_shell") ? 0.22 : 0)
        + (hasGemCombo(gemFx, "accessory:magma_fissure") ? 0.20 : 0);
      room.drops.push({ type: "gold", amount: Math.round(m.gold * goldMult), x: m.x, y: m.y });
      if (Math.random() < (m.isBoss ? 1.0 : 0.11)) {
        const item = window.DungeonGen.rollLootItem(state.dungeon.level, false);
        room.drops.push({ type: "item", item, x: m.x + 14, y: m.y + 8 });
      }
      // Drop de Gemas Elementais (proporção 2:1 em relação aos itens: 0.055 vs 0.11)
      if (window.GemSystem && Math.random() < 0.055) {
        const el = window.GemSystem.getGemElementForBiome(state.dungeon.biome && state.dungeon.biome.id);
        const info = window.GemSystem.getElementInfo(el);
        room.drops.push({ type: "gem", element: el, x: m.x - 14, y: m.y + 8 });
        if (info) {
          addFloatText(m.x, m.y - 52, `Gema de ${info.name}!`, info.color);
        }
      }
      if (m.isBoss) {
        state.dungeon.bossDefeated = true;
        // Material único de Boss vai direto para o estoque seguro (não se perde ao morrer)
        if (window.CraftingSystem) {
          const biomeId = state.dungeon.biome && state.dungeon.biome.id;
          const mat = window.CraftingSystem.getMaterialForBiome(biomeId);
          const qty = window.CraftingSystem.getBossDropQty(state.dungeon.level, m.isMilestoneBoss);
          if (!state.bossMaterials) state.bossMaterials = window.CraftingSystem.createEmptyMaterials();
          state.bossMaterials[mat.id] = (state.bossMaterials[mat.id] || 0) + qty;
          addFloatText(m.x, m.y - 74, `+${qty} ${mat.name} (Seguro)`, mat.color);
          saveProgress();
        }
        if (m.isMilestoneBoss) {
          state.milestoneBossKills = (state.milestoneBossKills || 0) + 1;
          const domCls = getDominantClass();
          const forceEnchant = state.milestoneBossKills % 10 === 0;
          const reward = window.DungeonGen.rollUniqueEnchantedItem(
            state.dungeon.level,
            domCls,
            state.lastUniqueSlot,
            forceEnchant
          );
          state.lastUniqueSlot = reward.slot;
          room.drops.push({ type: "item", item: reward, x: m.x - 16, y: m.y + 12 });
          addFloatText(
            m.x,
            m.y - 64,
            forceEnchant ? "MARCO 10x: ÚNICO + ENCANTADO 100%!" : `DROP ÚNICO: ${reward.name}!`,
            "#fde047"
          );
          saveProgress();
        }
        // Unlock chest room
        for (const r of state.dungeon.rooms.values()) {
          if (r.type === "chest") r.lockedByBoss = false;
        }
        if (!state.idleMode) {
          const mScale = m.isMilestoneBoss ? 1.5 : 1.0;
          const bonusGold = Math.round((25 + state.dungeon.level * 6) * mScale);
          const bonusXp = Math.round((22 + state.dungeon.level * 5) * mScale);
          state.gold += bonusGold;
          gainBaseXp(bonusXp);
          advanceQuestProgress("collect", bonusGold);
          addFloatText(m.x, m.y - 88, `BÔNUS MANUAL: +${bonusGold}g · +${bonusXp} XP!`, "#34d399");
        }
        addFloatText(m.x, m.y - 46, "BOSS DERROTADO! SALA DO BAÚ LIBERADA!", "#f59e0b");
        state.lastNotice = "Boss derrotado! Entre na Sala do Baú (amarela no minimapa).";
        playSfx("levelup");
      }
    }
  }

  const _dungeonFloorCache = { key: "", canvas: null };

  function isDungeonWalkable(d, wx, wy, radius = 10) {
    if (!d || !d.tileGrid) return true;
    const T = d.tileSize || 32;
    const cols = d.tileCols || 0;
    const rows = d.tileRows || 0;
    const pts = [
      [wx - radius, wy - radius],
      [wx + radius, wy - radius],
      [wx - radius, wy + radius],
      [wx + radius, wy + radius]
    ];
    for (const [px, py] of pts) {
      const gx = Math.floor(px / T);
      const gy = Math.floor(py / T);
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return false;
      if (d.tileGrid[gy][gx] !== 1) return false;
    }
    if (!d.bossDefeated && d.bossGates && d.bossGates.length > 0) {
      for (const g of d.bossGates) {
        if (wx + radius > g.x && wx - radius < g.x + g.w && wy + radius > g.y && wy - radius < g.y + g.h) {
          return false;
        }
      }
    }
    return true;
  }

  function moveWithDungeonCollision(d, ent, dx, dy, radius = 10) {
    if (dx !== 0) {
      if (isDungeonWalkable(d, ent.x + dx, ent.y, radius)) {
        ent.x += dx;
      } else {
        // Gentle step-back/slide toward walkable center
        const step = Math.sign(dx) * Math.min(Math.abs(dx), 1.5);
        if (isDungeonWalkable(d, ent.x + step, ent.y, radius)) ent.x += step;
      }
    }
    if (dy !== 0) {
      if (isDungeonWalkable(d, ent.x, ent.y + dy, radius)) {
        ent.y += dy;
      } else {
        const step = Math.sign(dy) * Math.min(Math.abs(dy), 1.5);
        if (isDungeonWalkable(d, ent.x, ent.y + step, radius)) ent.y += step;
      }
    }
  }

  const TOWN_SOLIDS = [
    // Plaza towers
    { x: 622, y: 310, w: 44, h: 48 },
    { x: 774, y: 310, w: 44, h: 48 },
    // North-to-South Town River (open at the 3 bridge crossings: y=190..252, y=462..556, y=742..822)
    { x: 866, y: 0, w: 84, h: 190 },
    { x: 866, y: 252, w: 84, h: 210 },
    { x: 866, y: 556, w: 84, h: 186 },
    { x: 866, y: 822, w: 84, h: 200 },
    // Training buildings (Archery & Barracks)
    { x: 136, y: 332, w: 78, h: 64 },
    { x: 266, y: 332, w: 78, h: 64 },
    // Market houses (Alchemist & Merchant)
    { x: 568, y: 54, w: 74, h: 64 },
    { x: 798, y: 54, w: 74, h: 64 },
    // Forge barracks
    { x: 1156, y: 344, w: 88, h: 68 }
  ];

  function canStandTown(nx, ny, radius = 12) {
    if (state.townInterior) {
      return nx >= 42 && nx <= 438 && ny >= 68 && ny <= 302;
    }
    if (nx < 26 || nx > TOWN_W - 26 || ny < 32 || ny > TOWN_H - 26) return false;
    for (const b of TOWN_SOLIDS) {
      if (nx + radius > b.x && nx - radius < b.x + b.w && ny + radius > b.y && ny - radius < b.y + b.h) {
        return false;
      }
    }
    return true;
  }

  function moveWithTownCollision(ent, dx, dy, radius = 12) {
    if (dx !== 0 && canStandTown(ent.x + dx, ent.y, radius)) ent.x += dx;
    if (dy !== 0 && canStandTown(ent.x, ent.y + dy, radius)) ent.y += dy;
  }

  function updateActiveDungeonRoom(d, p) {
    if (!d || !d.rooms) return;
    let bestRoom = d.rooms.get(d.currentKey) || null;
    let bestDist = Infinity;
    for (const r of d.rooms.values()) {
      if (p.x >= r.wx && p.x <= r.wx + d.roomW && p.y >= r.wy && p.y <= r.wy + d.roomH) {
        d.currentKey = `${r.gx},${r.gy}`;
        r.visited = true;
        return r;
      }
      const cx = r.wx + d.roomW / 2;
      const cy = r.wy + d.roomH / 2;
      const dist = Math.hypot(p.x - cx, p.y - cy);
      if (dist < bestDist) {
        bestDist = dist;
        bestRoom = r;
      }
    }
    if (bestRoom) {
      d.currentKey = `${bestRoom.gx},${bestRoom.gy}`;
      bestRoom.visited = true;
    }
    return bestRoom;
  }

  function getAllFloorMonsters(d) {
    if (!d || !d.rooms) return [];
    const list = [];
    for (const r of d.rooms.values()) {
      if (r.monsters && r.monsters.length > 0) {
        for (const m of r.monsters) list.push(m);
      }
    }
    return list;
  }

  function findNearestTarget() {
    const p = state.player;
    if (state.area === "town") {
      let best = null, bestD = 380;
      for (const m of state.trainMobs) {
        const dist = Math.hypot(m.x - p.x, m.y - p.y);
        if (dist < bestD) { bestD = dist; best = m; }
      }
      return best;
    }
    if (!state.dungeon) return null;
    let best = null, bestD = Infinity;
    for (const m of getAllFloorMonsters(state.dungeon)) {
      if (m.dead) continue;
      const dist = Math.hypot(m.x - p.x, m.y - p.y);
      if (dist < bestD) { bestD = dist; best = m; }
    }
    return best;
  }

  function canOpenRoomChest(r) {
    return !!(r.chest && !r.chest.opened && (!r.chest.lockedByKey || (state.dungeonKeys || 0) > 0));
  }

  function hasPendingRoomWork(r) {
    if (!r || r.lockedByBoss) return false;
    if (!r.visited) return true;
    if (!r.cleared || (r.monsters && r.monsters.some(m => !m.dead))) return true;
    if (r.drops && r.drops.length > 0) return true;
    if (r.type === "treasure" && canOpenRoomChest(r)) return true;
    return false;
  }

  function isFloorSweepComplete(d) {
    if (!d) return false;
    for (const r of d.rooms.values()) {
      if (hasPendingRoomWork(r)) return false;
    }
    return true;
  }

  function findRoomDirectionByGoal(targetGoal) {
    const d = state.dungeon;
    if (!d) return null;
    const cur = d.rooms.get(d.currentKey);
    const queue = [[cur.gx, cur.gy, null]];
    const seen = new Set([d.currentKey]);
    const dirs = [
      { dx: 0, dy: -1, name: "n" },
      { dx: 0, dy: 1, name: "s" },
      { dx: 1, dy: 0, name: "e" },
      { dx: -1, dy: 0, name: "w" }
    ];

    while (queue.length > 0) {
      const [gx, gy, firstDir] = queue.shift();
      const r = d.rooms.get(`${gx},${gy}`);
      if (r && `${gx},${gy}` !== d.currentKey && targetGoal(r)) {
        return firstDir;
      }
      if (!r) continue;
      for (const dir of dirs) {
        if (!r.doors[dir.name]) continue;
        const nk = `${gx + dir.dx},${gy + dir.dy}`;
        if (seen.has(nk)) continue;
        const nr = d.rooms.get(nk);
        if (!nr || nr.lockedByBoss) continue;
        seen.add(nk);
        queue.push([gx + dir.dx, gy + dir.dy, firstDir || dir.name]);
      }
    }
    return null;
  }

  function findNextRoomDirection() {
    const d = state.dungeon;
    if (!d) return null;

    // 1. Sweep all non-stairs / non-boss rooms first (unvisited, uncleared, pending drops, openable treasure).
    const regularDir = findRoomDirectionByGoal(
      (r) => r.type !== "stairs" && r.type !== "boss" && hasPendingRoomWork(r)
    );
    if (regularDir) return regularDir;

    // 2. If boss was defeated and all regular rooms are swept, head to the unopened post-boss chest.
    if (d.bossDefeated) {
      return findRoomDirectionByGoal(
        (r) => (r.type === "chest" || r.type === "boss") && r.chest && !r.chest.opened
      );
    }

    // 3. Any remaining room with pending work (e.g. unvisited/uncleared stairs or boss room).
    const remainingDir = findRoomDirectionByGoal((r) => hasPendingRoomWork(r));
    if (remainingDir) return remainingDir;

    // 4. Floors 1-2 fully swept: now head to the stairs room to descend.
    if (d.floor < d.maxFloors) {
      return findRoomDirectionByGoal((r) => r.type === "stairs" && r.cleared && r.stairs);
    }

    // 5. Floor 3 fully swept: head to the boss room.
    return findRoomDirectionByGoal((r) => r.type === "boss");
  }

  const BIOME_CYCLE = ["crypt", "forest", "flooded", "magma", "frost", "ruins", "swamp", "arcane", "ash", "citadel"];

  function getHighestUnlockedLevelForBiome(biomeId) {
    const idx = BIOME_CYCLE.indexOf(biomeId);
    if (idx < 0) return null;
    const baseLv = idx + 1;
    if (state.maxUnlockedLevel < baseLv) return null;
    return baseLv + Math.floor((state.maxUnlockedLevel - baseLv) / 10) * 10;
  }

  function resolveIdleFarmTarget() {
    const target = state.idleFarmTarget || "";
    if (!target) return { active: false };

    if (target.startsWith("recipe:") && window.CraftingSystem) {
      const recId = target.slice("recipe:".length);
      const rec = window.CraftingSystem.RECIPES.find((r) => r.id === recId);
      if (!rec) {
        state.idleFarmTarget = "";
        return { active: false };
      }
      const stock = state.bossMaterials || {};
      let missingId = null;
      for (const mid of Object.keys(rec.materials)) {
        if ((stock[mid] || 0) < rec.materials[mid]) {
          missingId = mid;
          break;
        }
      }
      if (!missingId) {
        return { active: true, completed: true, recipe: rec };
      }
      const mat = window.CraftingSystem.MATERIALS[missingId];
      const have = stock[missingId] || 0;
      const need = rec.materials[missingId];
      const bestLv = getHighestUnlockedLevelForBiome(mat.biome);
      if (bestLv !== null) {
        return {
          active: true,
          completed: false,
          level: bestLv,
          summary: `Farm [${rec.name}]: ${mat.name} (${have}/${need}) → Nv ${bestLv}`
        };
      }
      return {
        active: true,
        completed: false,
        level: state.maxUnlockedLevel,
        summary: `Avançando Nv ${state.maxUnlockedLevel} p/ liberar ${mat.biomeName} (${mat.name})`
      };
    }

    const GEM_BIOMES = {
      earth: ["crypt", "ruins", "swamp"],
      water: ["flooded", "frost"],
      fire: ["magma", "ash"],
      air: ["forest", "arcane"]
    };
    const pickBestGemLevel = (el) => {
      const list = GEM_BIOMES[el] || ["crypt"];
      let best = null;
      for (const bId of list) {
        const lv = getHighestUnlockedLevelForBiome(bId);
        if (lv !== null && (best === null || lv > best)) best = lv;
      }
      return best;
    };

    if (target.startsWith("gem:") && window.GemSystem) {
      const el = target.slice("gem:".length);
      const info = window.GemSystem.getElementInfo(el);
      if (!info) {
        state.idleFarmTarget = "";
        return { active: false };
      }
      const have = (state.gems && state.gems[el]) || 0;
      const goal = Math.max(0, Math.floor(state.idleFarmGemGoal || 0));
      if (goal > 0 && have >= goal) {
        return {
          active: true,
          completed: true,
          completedLabel: `${goal} Gema(s) de ${info.name}`
        };
      }
      const bestLv = pickBestGemLevel(el);
      const goalTxt = goal > 0 ? `${have}/${goal}` : `${have} (∞)`;
      if (bestLv !== null) {
        return {
          active: true,
          completed: false,
          level: bestLv,
          summary: `Farm Gema [${info.name}] (${goalTxt}) → Nv ${bestLv}`
        };
      }
      return {
        active: true,
        completed: false,
        level: state.maxUnlockedLevel,
        summary: `Avançando Nv ${state.maxUnlockedLevel} p/ liberar bioma de Gema ${info.name}`
      };
    }

    if (target.startsWith("combo:") && window.GemSystem) {
      const famKey = target.slice("combo:".length);
      const fam = window.GemSystem.COMBO_TABLE && window.GemSystem.COMBO_TABLE[famKey];
      if (!fam) {
        state.idleFarmTarget = "";
        return { active: false };
      }
      const neededEls = famKey.split("+");
      const needEach = Math.max(1, Math.floor(state.idleFarmGemGoal || 1));
      let missingEl = null;
      for (const el of neededEls) {
        if (((state.gems && state.gems[el]) || 0) < needEach) {
          missingEl = el;
          break;
        }
      }
      if (!missingEl) {
        return {
          active: true,
          completed: true,
          completedLabel: `Combo ${fam.family} (${needEach}× cada gema)`
        };
      }
      const info = window.GemSystem.getElementInfo(missingEl);
      const have = (state.gems && state.gems[missingEl]) || 0;
      const bestLv = pickBestGemLevel(missingEl);
      if (bestLv !== null) {
        return {
          active: true,
          completed: false,
          level: bestLv,
          summary: `Farm [${fam.family}]: Gema ${info.name} (${have}/${needEach}) → Nv ${bestLv}`
        };
      }
      return {
        active: true,
        completed: false,
        level: state.maxUnlockedLevel,
        summary: `Avançando Nv ${state.maxUnlockedLevel} p/ liberar bioma de ${info.name}`
      };
    }

    return { active: false };
  }

  function runIdleAI(dt) {
    const p = state.player;
    // Heal if below threshold
    if (p.hp < p.maxHp * window.tune.idle_heal_threshold && state.potions > 0) {
      usePotion();
    }
    if (p.mp < p.maxMp * 0.25 && state.mpPotions > 0) {
      useMpPotion();
    }

    const steerClear = (desiredVx, desiredVy, checkFn) => {
      const spd = Math.hypot(desiredVx, desiredVy);
      if (spd < 1) { p.vx = 0; p.vy = 0; return; }
      const baseAng = Math.atan2(desiredVy, desiredVx);
      const probeDist = 16;
      if (checkFn(p.x + Math.cos(baseAng) * probeDist, p.y + Math.sin(baseAng) * probeDist)) {
        p.vx = desiredVx;
        p.vy = desiredVy;
        return;
      }
      const offsets = [0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.75, -1.75];
      for (const off of offsets) {
        const a = baseAng + off;
        if (checkFn(p.x + Math.cos(a) * probeDist, p.y + Math.sin(a) * probeDist)) {
          p.vx = Math.cos(a) * spd;
          p.vy = Math.sin(a) * spd;
          return;
        }
      }
      p.vx = desiredVx;
      p.vy = desiredVy;
    };

    if (state.area === "town") {
      if (state.townInterior) {
        const dx = 240 - p.x, dy = 294 - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const spd = getPlayerSpeed();
        p.vx = (dx / dist) * spd;
        p.vy = (dy / dist) * spd;
        return;
      }
      const walkTo = (tx, ty) => {
        const dx = tx - p.x, dy = ty - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          const spd = getPlayerSpeed();
          steerClear((dx / dist) * spd, (dy / dist) * spd, (nx, ny) => canStandTown(nx, ny, 12));
          return false;
        }
        p.vx = 0; p.vy = 0;
        return true;
      };

      const routeTownTo = (targetRoom) => {
        const targets = {
          train: { x: 240, y: 495 },
          market: { x: 605, y: 195 },
          forge: { x: 1200, y: 495 },
          plaza: { x: 720, y: 495 }
        };
        const t = targets[targetRoom] || targets.plaza;
        if (Math.hypot(t.x - p.x, t.y - p.y) <= 28) return true;
        // Route safely along open town avenues:
        // - Horizontal road at y ~ 495 connects Train (240) <-> Plaza (720) <-> Forge (1200)
        // - Vertical avenue at x ~ 720 connects Plaza (495) <-> Market (195)
        const inNorth = p.y < 370;
        const wantNorth = targetRoom === "market";
        if (inNorth && !wantNorth) {
          if (Math.abs(p.x - 720) > 28) { walkTo(720, p.y); return false; }
          walkTo(720, 495);
          return false;
        }
        if (!inNorth && wantNorth) {
          if (Math.abs(p.x - 720) > 36) { walkTo(720, 495); return false; }
          if (p.y > 240) { walkTo(720, 195); return false; }
        }
        // Avoid cutting diagonally across the expanded pond (x: 812..1014, y: 556..688) when heading to Forge/Train
        if (!wantNorth && p.y > 535 && (targetRoom === "forge" || targetRoom === "train")) {
          walkTo(p.x, 495);
          return false;
        }
        return walkTo(t.x, t.y);
      };

      if (state.idleTask === "train") {
        if (!routeTownTo("train")) return;
        if (state.trainTarget === "defense") {
          const defMob = state.trainMobs[0];
          if (Math.hypot(defMob.x - p.x, defMob.y - p.y) > 36) walkTo(defMob.x, defMob.y);
          else { p.vx = 0; p.vy = 0; p.flipX = defMob.x < p.x; }
        } else {
          const clsMap = { melee: "warrior", distance: "archer", magic: "mage" };
          const wantCls = clsMap[state.trainTarget] || "warrior";
          if (p.cls !== wantCls) switchClass(wantCls);
          const atkMob = state.trainMobs[0];
          const pref = p.cls === "warrior" ? 50 : 130;
          if (Math.hypot(atkMob.x - p.x, atkMob.y - p.y) > pref) walkTo(atkMob.x, atkMob.y);
          else { p.vx = 0; p.vy = 0; performAttack(atkMob.x, atkMob.y); }
        }
        return;
      }

      // Idle On Quest: accept daily/biennial quests and claim completed ones at the Plaza Notice Board
      if (state.idleOnQuest) {
        ensureQuestsInitialized();
        const readyQuests = (state.quests && Array.isArray(state.quests.items))
          ? state.quests.items.filter((q) => !q.claimed && q.progress >= q.target)
          : [];
        if (readyQuests.length > 0) {
          if (!routeTownTo("plaza")) return;
          const bx = state.townNoticeBoard ? state.townNoticeBoard.x : 566;
          const by = (state.townNoticeBoard ? state.townNoticeBoard.y : 566) + 18;
          if (walkTo(bx, by)) {
            for (const q of readyQuests) claimQuest(q.id);
          }
          return;
        }
      }

      // Evaluate Idle Farm / Forge Target filter before checking requirements & entering Portal
      if (state.idleAutoLoop && state.idleFarmTarget) {
        const plan = resolveIdleFarmTarget();
        if (plan.active && plan.completed) {
          state.idleMode = false;
          state.idleFarmTarget = "";
          p.vx = 0; p.vy = 0;
          playSfx("unique");
          const doneTitle = plan.recipe ? `MATERIAIS PRONTOS: ${plan.recipe.name}!` : `META DE GEMAS CONCLUÍDA: ${plan.completedLabel}!`;
          addFloatText(p.x, p.y - 42, doneTitle, "#4ade80");
          state.lastNotice = plan.recipe
            ? `Materiais prontos para forjar: ${plan.recipe.name}! Vá ao Ferreiro (aba Forja).`
            : `Farm concluído: ${plan.completedLabel}! Vá ao Ferreiro (aba Gemas).`;
          saveProgress();
          return;
        }
        if (plan.active && plan.level) {
          if (state.selectedLevel !== plan.level) {
            state.selectedLevel = plan.level;
            saveProgress();
          }
          state.lastNotice = plan.summary;
        }
      }

      // Never enter Milestone Boss levels (10, 20, 30...) automatically in Idle Mode
      if (state.selectedLevel % 10 === 0) {
        state.idleMode = false;
        p.vx = 0; p.vy = 0;
        addFloatText(p.x, p.y - 36, `Nv ${state.selectedLevel} (Boss): entre manualmente!`, "#f59e0b");
        state.lastNotice = `Nível ${state.selectedLevel} é um Chefe Único! Selecione e entre manualmente pelo Portal.`;
        return;
      }

      // Check minimum training requirement before entering selectedLevel in Idle
      const reqCheck = meetsLevelReq(state.selectedLevel);
      if (!reqCheck.ok) {
        if (reqCheck.def < reqCheck.req.def) {
          if (!routeTownTo("train")) return;
          const defMob = state.trainMobs[0];
          if (Math.hypot(defMob.x - p.x, defMob.y - p.y) > 36) walkTo(defMob.x, defMob.y);
          else { p.vx = 0; p.vy = 0; }
          return;
        }
        // If Base Level is still below selectedLevel req, farm the highest eligible floor
        let fallbackLv = 1;
        for (let lv = state.selectedLevel - 1; lv >= 1; lv--) {
          if (meetsLevelReq(lv).ok) { fallbackLv = lv; break; }
        }
        state.selectedLevel = fallbackLv;
        state.lastNotice = `Farmando Nível Base no andar ${fallbackLv} para liberar requisitos.`;
      }

      // Auto-repair low durability gear at Blacksmith in Idle
      const needsRep = state.gold >= 15 && Object.values(state.player.equipped).some(it => it && typeof it.dur === "number" && it.dur < it.maxDur * 0.25);
      if (needsRep) {
        if (!routeTownTo("forge")) return;
        if (walkTo(1200, 515)) window.game.repairAll();
        return;
      }

      // Buy potions if low and has gold
      if ((state.potions < 5 || state.mpPotions < 5) && state.gold >= 15) {
        if (!routeTownTo("market")) return;
        if (walkTo(605, 195)) {
          state.gold -= 15;
          if (state.potions < 5) state.potions += 1;
          else state.mpPotions += 1;
        }
        return;
      }

      // Walk to plaza & portal and enter selectedLevel (never auto-enter Boss levels % 10 === 0)
      if (state.selectedLevel % 10 === 0) {
        state.idleMode = false;
        p.vx = 0; p.vy = 0;
        state.lastNotice = `Nível ${state.selectedLevel} é um Chefe Único! Selecione e entre manualmente pelo Portal.`;
        return;
      }
      if ((state.portalCooldown || 0) > 0 || !meetsLevelReq(state.selectedLevel).ok) {
        p.vx = 0; p.vy = 0;
        return;
      }
      if (!routeTownTo("plaza")) return;
      const distPortal = Math.hypot(p.x - state.townPortal.x, p.y - state.townPortal.y);
      if (distPortal <= 28 || walkTo(state.townPortal.x, state.townPortal.y)) {
        p.vx = 0; p.vy = 0;
        enterDungeon(state.selectedLevel);
      }
      return;
    }

    const d = state.dungeon;
    const room = d.rooms.get(d.currentKey);
    if (!room) { p.vx = 0; p.vy = 0; return; }
    if (room.type === "boss" && d.level % 10 === 0) {
      state.idleMode = false;
      state.lastNotice = `Chefe de Marco (Nv ${d.level}) exige controle manual!`;
      return;
    }

    // Unstuck detector: if trying to move but displaced < 4px for 0.6s, steer back to current room center
    const rcx = room.wx + d.roomW / 2;
    const rcy = room.wy + d.roomH / 2;
    if (typeof p._idleLastX !== "number") {
      p._idleLastX = p.x;
      p._idleLastY = p.y;
      p._idleStuckTimer = 0;
      p._idleUnstuckTimer = 0;
    }
    if (p._idleUnstuckTimer > 0) {
      p._idleUnstuckTimer -= dt;
      const udx = rcx - p.x;
      const udy = rcy - p.y;
      const ud = Math.hypot(udx, udy);
      if (ud > 10) {
        const spd = getPlayerSpeed();
        p.vx = (udx / ud) * spd;
        p.vy = (udy / ud) * spd;
        return;
      }
      p._idleUnstuckTimer = 0;
    } else if (Math.hypot(p.vx, p.vy) > 10) {
      if (Math.hypot(p.x - p._idleLastX, p.y - p._idleLastY) < 4) {
        p._idleStuckTimer = (p._idleStuckTimer || 0) + dt;
        if (p._idleStuckTimer >= 0.6) {
          p._idleStuckTimer = 0;
          p._idleUnstuckTimer = 0.55;
          p._idleLastX = p.x;
          p._idleLastY = p.y;
        }
      } else {
        p._idleStuckTimer = 0;
        p._idleLastX = p.x;
        p._idleLastY = p.y;
      }
    } else {
      p._idleStuckTimer = 0;
      p._idleLastX = p.x;
      p._idleLastY = p.y;
    }

    // Pick up drops in current room first
    if (room.drops.length > 0) {
      const drop = room.drops[0];
      const dx = drop.x - p.x;
      const dy = drop.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) {
        const spd = getPlayerSpeed();
        steerClear((dx / dist) * spd, (dy / dist) * spd, (nx, ny) => isDungeonWalkable(d, nx, ny, 10));
        return;
      }
    }

    // Combat: only pursue target directly if in current room (or close with clear corridor line)
    const rawTarget = findNearestTarget();
    const targetInSameRoom = rawTarget && room.monsters && room.monsters.includes(rawTarget);
    const targetCloseAndClear = rawTarget && Math.hypot(rawTarget.x - p.x, rawTarget.y - p.y) <= 180 &&
      isDungeonWalkable(d, (p.x + rawTarget.x) * 0.5, (p.y + rawTarget.y) * 0.5, 4);
    const target = (targetInSameRoom || targetCloseAndClear) ? rawTarget : null;

    if (target) {
      const spd = getPlayerSpeed();
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const dist = Math.hypot(dx, dy);

      // Idle AI sidesteps laterally out of monster cone attack windups!
      const coneBorrower = room.monsters.find(m => !m.dead && m.windupTimer > 0 && Math.hypot(p.x - m.x, p.y - m.y) <= (m.atkRange || 70) + 18);
      if (coneBorrower) {
        const coneAng = typeof coneBorrower.atkAngle === "number" ? coneBorrower.atkAngle : Math.atan2(p.y - coneBorrower.y, p.x - coneBorrower.x);
        const perpA = coneAng + Math.PI / 2;
        const perpB = coneAng - Math.PI / 2;
        const probeA = { x: p.x + Math.cos(perpA) * 52, y: p.y + Math.sin(perpA) * 52 };
        const probeB = { x: p.x + Math.cos(perpB) * 52, y: p.y + Math.sin(perpB) * 52 };
        const scoreSide = (pt) => (isDungeonWalkable(d, pt.x, pt.y, 12) ? 1000 : -1000) - Math.hypot(pt.x - rcx, pt.y - rcy);
        const dodgeAng = scoreSide(probeA) >= scoreSide(probeB) ? perpA : perpB;
        p.vx = Math.cos(dodgeAng) * spd;
        p.vy = Math.sin(dodgeAng) * spd;
        if (coneBorrower.windupTimer < 0.28 && p.dashCd <= 0) {
          triggerDash();
        }
      } else {
        const preferredRange = p.cls === "warrior" ? 50 : 175;
        if (dist > preferredRange) {
          steerClear((dx / dist) * spd, (dy / dist) * spd, (nx, ny) => isDungeonWalkable(d, nx, ny, 10));
        } else if (p.cls !== "warrior" && dist < 85) {
          // Kite backwards (slide along walls instead of getting pinned)
          steerClear(-(dx / dist) * spd * 0.8, -(dy / dist) * spd * 0.8, (nx, ny) => isDungeonWalkable(d, nx, ny, 10));
        } else {
          p.vx = 0; p.vy = 0;
        }
      }
      if (dist <= (p.cls === "warrior" ? 70 : 250)) {
        const roomMonsters = room.monsters.filter(m => !m.dead);
        const cds = p.skillCooldowns[p.cls];
        let castIdx = -1;
        if (cds[4] <= 0 && p.mp >= 30 && (roomMonsters.length >= 2 || roomMonsters.some(m => m.isBoss))) castIdx = 4;
        else if (cds[1] <= 0 && p.mp >= 20 && (roomMonsters.length >= 2 || roomMonsters.some(m => m.isBoss))) castIdx = 1;
        else if (cds[3] <= 0 && p.mp >= 15 && p.hp < p.maxHp * 0.75) castIdx = 3;
        else if (cds[2] <= 0 && p.mp >= 16) castIdx = 2;
        else if (cds[0] <= 0) castIdx = 0;

        if (castIdx !== -1 && useClassSkill(castIdx, target.x, target.y)) { /* cast skill */ }
        else performAttack(target.x, target.y);
      }
      return;
    }

    // Room cleared! If stairs room on floors 1-2 -> enter stairs from below going up (de baixo para cima)
    const floorSwept = isFloorSweepComplete(d);
    if (room.type === "stairs" && room.cleared && room.stairs && (floorSwept || !findNextRoomDirection())) {
      const approachBelow = p.y > room.stairs.y + 10 || Math.abs(p.x - room.stairs.x) > 22;
      const tx = room.stairs.x;
      const ty = (p.y <= room.stairs.y + 10 && Math.abs(p.x - room.stairs.x) <= 22) ? (room.stairs.y - 4) : (room.stairs.y + 34);
      const dx = tx - p.x;
      const dy = ty - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const spd = getPlayerSpeed();
        steerClear((dx / dist) * spd, (dy / dist) * spd, (nx, ny) => isDungeonWalkable(d, nx, ny, 10));
      } else if (approachBelow) {
        p.vx = 0; p.vy = -getPlayerSpeed();
      } else {
        p.vx = 0; p.vy = 0;
      }
      return;
    }

    // Room cleared! If chest, boss fallback chest, or treasure room and unopened -> open chest
    if ((room.type === "chest" || room.type === "treasure" || (room.type === "boss" && d.bossDefeated)) && room.chest && !room.chest.opened && (!room.chest.lockedByKey || (state.dungeonKeys || 0) > 0)) {
      const dx = room.chest.x - p.x;
      const dy = room.chest.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 28) {
        const spd = getPlayerSpeed();
        steerClear((dx / dist) * spd, (dy / dist) * spd, (nx, ny) => isDungeonWalkable(d, nx, ny, 10));
      } else {
        if (room.type === "treasure") openTreasureChest(room);
        else openBossChest(room);
      }
      return;
    }

    // If chest already opened in Idle -> loop to next or current level!
    if (d.chestOpened) {
      returnToTown(true);
      if (state.idleAutoLoop) {
        if (state.maxUnlockedLevel % 10 === 0) {
          state.selectedLevel = Math.max(1, state.maxUnlockedLevel - 1);
          if (!state.idleFarmTarget) {
            state.idleMode = false;
            state.lastNotice = `Nível ${state.maxUnlockedLevel} (Chefe Único) desbloqueado! Entre manualmente pelo Portal.`;
          } else {
            state.lastNotice = `Nível ${state.maxUnlockedLevel} (Boss) desbloqueado! Mantendo farm no Idle.`;
          }
        } else {
          state.selectedLevel = state.maxUnlockedLevel;
          state.lastNotice = `Masmorra concluída no Idle! Avançando para o Nível ${state.selectedLevel}.`;
        }
      }
      return;
    }

    // Navigate to next room via BFS waypoints in world coordinates (align to corridor axis -> walk straight along corridor)
    const nextDir = findNextRoomDirection();
    if (nextDir) {
      const dirOffsets = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
      const [ox, oy] = dirOffsets[nextDir];
      const nextRoom = d.rooms.get(`${room.gx + ox},${room.gy + oy}`);
      const ncx = nextRoom ? (nextRoom.wx + d.roomW / 2) : (rcx + ox * (d.roomW + (d.corridorLen || 96)));
      const ncy = nextRoom ? (nextRoom.wy + d.roomH / 2) : (rcy + oy * (d.roomH + (d.corridorLen || 96)));
      const isVert = nextDir === "n" || nextDir === "s";
      // Once aligned within 22px of the corridor axis, lock target onto the corridor axis (rcx, ncy) or (ncx, rcy)
      const aligned = isVert ? (Math.abs(p.x - rcx) <= 22) : (Math.abs(p.y - rcy) <= 22);
      const tx = aligned ? (isVert ? rcx : ncx) : rcx;
      const ty = aligned ? (isVert ? ncy : rcy) : rcy;
      let dx = tx - p.x;
      let dy = ty - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        // Steer around stairs when passing through before floor sweep is complete
        if (room.type === "stairs" && room.stairs && !floorSwept) {
          const sx = p.x - room.stairs.x;
          const sy = p.y - room.stairs.y;
          const sDist = Math.hypot(sx, sy);
          if (sDist < 54) {
            const perpX = -dy / dist;
            const perpY = dx / dist;
            const side = (sx * perpX + sy * perpY) >= 0 ? 1 : -1;
            const push = (54 - sDist) / 54;
            dx = (dx / dist) + perpX * side * (1.2 + push);
            dy = (dy / dist) + perpY * side * (1.2 + push);
            const nd = Math.hypot(dx, dy) || 1;
            const spd = getPlayerSpeed();
            steerClear((dx / nd) * spd, (dy / nd) * spd, (nx, ny) => isDungeonWalkable(d, nx, ny, 10));
            return;
          }
        }
        const spd = getPlayerSpeed();
        steerClear((dx / dist) * spd, (dy / dist) * spd, (nx, ny) => isDungeonWalkable(d, nx, ny, 10));
      } else {
        p.vx = 0; p.vy = 0;
      }
    } else {
      p.vx = 0; p.vy = 0;
    }
  }

  function pickQuestMaterial(lv) {
    const mats = window.CraftingSystem && window.CraftingSystem.MATERIALS
      ? Object.values(window.CraftingSystem.MATERIALS)
      : [{ id: "runic_bone", name: "Osso Rúnico", color: "#cbd5e1" }];
    const unlockedCount = Math.max(1, Math.min(mats.length, lv));
    return mats[Math.floor(Math.random() * unlockedCount)] || mats[0];
  }

  function generateQuestBatch(dayNum) {
    const lv = Math.max(1, state.maxUnlockedLevel || 1);
    const m1 = pickQuestMaterial(lv);
    const m2 = pickQuestMaterial(lv);
    const m3 = pickQuestMaterial(lv);
    const killTarget = 10 + Math.min(20, lv * 2);
    const collectTarget = 60 + lv * 40;
    state.quests = {
      cycleDay: dayNum || state.daysPlayed || 1,
      completedTotal: (state.quests && state.quests.completedTotal) || 0,
      items: [
        {
          id: `q_kill_${dayNum}`,
          type: "kill",
          title: `Caçar ${killTarget} Monstros na Masmorra`,
          progress: 0,
          target: killTarget,
          claimed: false,
          reward: { xp: Math.round(45 + lv * 35), material: { id: m1.id, qty: 1 + (lv >= 10 ? 1 : 0) } }
        },
        {
          id: `q_boss_${dayNum}`,
          type: "boss",
          title: `Derrotar 1 Boss ou Abrir Baú Pós-Boss`,
          progress: 0,
          target: 1,
          claimed: false,
          reward: { xp: Math.round(90 + lv * 55), material: { id: m2.id, qty: 2 } }
        },
        {
          id: `q_collect_${dayNum}`,
          type: "collect",
          title: `Coletar ${collectTarget} Ouro/Gemas na Run`,
          progress: 0,
          target: collectTarget,
          claimed: false,
          reward: { xp: Math.round(55 + lv * 38), material: { id: m3.id, qty: 1 + (lv >= 8 ? 1 : 0) } }
        }
      ]
    };
  }

  function ensureQuestsInitialized() {
    if (!state.quests || !Array.isArray(state.quests.items) || state.quests.items.length === 0) {
      generateQuestBatch(state.daysPlayed || 1);
    }
  }

  function advanceQuestProgress(type, amount = 1) {
    ensureQuestsInitialized();
    for (const q of state.quests.items) {
      if (q.type === type && !q.claimed && q.progress < q.target) {
        q.progress = Math.min(q.target, q.progress + amount);
        if (q.progress >= q.target && !q.claimed) {
          claimQuest(q.id);
        }
      }
    }
  }

  function claimQuest(questId) {
    ensureQuestsInitialized();
    const q = state.quests.items.find((it) => it.id === questId);
    if (!q || q.claimed || q.progress < q.target) return false;
    q.claimed = true;
    state.quests.completedTotal = (state.quests.completedTotal || 0) + 1;
    gainBaseXp(q.reward.xp);
    if (!state.bossMaterials) {
      state.bossMaterials = window.CraftingSystem ? window.CraftingSystem.createEmptyMaterials() : {};
    }
    const matId = q.reward.material.id;
    const matQty = q.reward.material.qty || 1;
    state.bossMaterials[matId] = (state.bossMaterials[matId] || 0) + matQty;
    const matInfo = window.CraftingSystem && window.CraftingSystem.MATERIALS && window.CraftingSystem.MATERIALS[matId];
    const matName = matInfo ? matInfo.name : matId;
    playSfx("levelup");
    addFloatText(state.player.x, state.player.y - 36, `+${q.reward.xp} XP · +${matQty}x ${matName}!`, "#fde047");
    state.lastNotice = `Quest resgatada: +${q.reward.xp} XP Base e +${matQty}x ${matName}!`;
    saveProgress();
    return true;
  }

  function openQuestBoard() {
    ensureQuestsInitialized();
    state.modal = { type: "quests" };
  }

  let _clockSaveAccum = 0;
  function advanceWorldClock(rawDt) {
    if (!rawDt || rawDt <= 0) return;
    // 1 hora do jogo = 1 minuto na vida real (60 segundos reais) => 1 dia completo = 24 minutos reais
    state.timeOfDayHours = (typeof state.timeOfDayHours === "number" ? state.timeOfDayHours : 8.0) + (rawDt / 60);
    if (state.timeOfDayHours >= 24) {
      state.timeOfDayHours -= 24;
      state.daysPlayed = Math.max(1, Math.floor(state.daysPlayed || 1)) + 1;
      addFloatText(state.player.x, state.player.y - 48, `DIA ${state.daysPlayed}!`, "#fde047");
      state.lastNotice = `Um novo dia começou! Dias jogados: Dia ${state.daysPlayed}.`;
      saveProgress();
    }
    const curInfo = getDayCycleInfo();
    if (state._lastCyclePhase && state._lastCyclePhase !== curInfo.phase) {
      state._lastCyclePhase = curInfo.phase;
      addFloatText(state.player.x, state.player.y - 42, `${curInfo.icon} ${curInfo.label.toUpperCase()}!`, curInfo.color);
      state.lastNotice = `${curInfo.icon} ${curInfo.label} (${curInfo.clockStr}) — ${curInfo.bonusDesc}`;
      saveProgress();
    } else if (!state._lastCyclePhase) {
      state._lastCyclePhase = curInfo.phase;
    }
    ensureQuestsInitialized();
    const qDay = state.quests ? (state.quests.cycleDay || 1) : 1;
    if ((curInfo.phase === "dawn" || curInfo.hoursFloat >= 5) && (state.daysPlayed - qDay) >= 2) {
      generateQuestBatch(state.daysPlayed);
      addFloatText(state.player.x, state.player.y - 54, "Novas Quests no Mural!", "#fde047");
      state.lastNotice = `Novas Quests disponíveis no Mural da Praça (Dia ${state.daysPlayed})!`;
      saveProgress();
    }
    _clockSaveAccum += rawDt;
    if (_clockSaveAccum >= 30) {
      _clockSaveAccum = 0;
      saveProgress();
    }
  }

  function stepSimulation(rawDt) {
    if (state.scene !== "play" || state.paused || state.modal) return;

    advanceWorldClock(rawDt);

    const mult = (state.idleMode && state.area === "dungeon") ? state.idleSpeed : 1;
    const steps = mult;
    const dt = rawDt;

    for (let s = 0; s < steps; s++) {
      stepOnce(dt);
    }

    if (window.PixelFX) {
      // Do not use weather/fireflies ambient plate (draws opaque dark sky + grass strip across town)
      window.PixelFX.setAmbient(null);
      window.PixelFX.update(rawDt);
    }
  }

  function applyMonsterHitToPlayer(opts) {
    const p = state.player;
    const roomW = state.dungeon ? state.dungeon.roomW : 540;
    const roomH = state.dungeon ? state.dungeon.roomH : 380;
    const room = state.dungeon ? state.dungeon.rooms.get(state.dungeon.currentKey) : null;
    const gemFxDef = getActiveGemEffects();
    const hybDef = getHybridGemBonuses(gemFxDef);
    const lArm = (gemFxDef.looseByGroup && gemFxDef.looseByGroup.armor) || {};
    const bonuses = getCombatBonuses();

    const attacker = opts.attacker || null;
    const isRanged = !!opts.isRanged;
    const isBossHit = !!(opts.isBoss || (attacker && attacker.isBoss));
    const el = opts.element || (attacker && attacker.element) || "earth";
    const cycleDef = getDayCycleInfo();
    let cycleMonsterMult = 1.0;
    if (cycleDef.phase === "night") {
      cycleMonsterMult += 0.10;
      if (el === "water") cycleMonsterMult += 0.05;
    } else if (cycleDef.phase === "day" && el === "fire") {
      cycleMonsterMult += 0.10;
    }
    const rawAtk = Math.round((opts.dmg || 8) * cycleMonsterMult * ((attacker && (attacker.weakenTimer || 0) > 0) ? 0.85 : 1.0));

    // 1. Base Defense + Elemental Resistance (50% of monster damage is elemental!)
    const elSetDef = getElementalSetCounts();
    let reduced = Math.max(1, rawAtk - Math.round(getPlayerDefense() * (elSetDef.counts.earth >= 2 ? 1.25 : 1.0)));
    let elRes = Math.min(0.60, ((gemFxDef.elemRes && gemFxDef.elemRes[el]) || 0) + ((elSetDef.nativeRes && elSetDef.nativeRes[el]) || 0));
    if (el === "earth" && cycleDef.phase === "day" && (playerHasElement(gemFxDef, "earth") || elSetDef.counts.earth > 0)) {
      elRes = Math.min(0.60, elRes + 0.08);
    }
    if (elRes > 0) {
      reduced = Math.max(1, Math.round(reduced * (1 - elRes * 0.65)));
    }

    // 2. Armor & Ranged/Boss Damage Multipliers
    let defMult = (1 - Math.min(0.45, (lArm.earth || 0) * 0.03)) * hybDef.defMult;
    if (hasGemCombo(gemFxDef, "armor:forge_cinder_shell")) defMult *= 0.88;
    if (hasGemCombo(gemFxDef, "armor:magma_obsidian_bark")) defMult *= 0.84;
    if (hasGemCombo(gemFxDef, "armor:pure_titan_bastion")) defMult *= 0.76;
    if (hasClassPassive("war_mountain_shield")) defMult *= 0.90;
    if (hasElemPassive("earth_fortify")) defMult *= 0.86;
    if (isRanged) {
      defMult *= hybDef.rangedDefMult;
      if (hasGemCombo(gemFxDef, "armor:pure_hurricane")) defMult *= 0.70;
      if (hasGemCombo(gemFxDef, "armor:storm_lightning")) defMult *= 0.78;
      if (hasGemCombo(gemFxDef, "armor:vapor_plasma_edge")) defMult *= 0.80;
    } else if (isBossHit && hasGemCombo(gemFxDef, "armor:vapor_plasma_edge")) {
      defMult *= 0.80;
    }
    defMult = Math.max(0.35, defMult);
    reduced = Math.max(1, Math.round(reduced * defMult));

    // 3. Block roll
    const blocked = Math.random() < bonuses.blockChance;
    if (blocked) {
      reduced = Math.max(1, Math.round(reduced * 0.4));
      p.anim = "block";
      spawnPixelFx("shield-block", p.x, p.y - 8);
      if (hasGemCombo(gemFxDef, "armor:vapor_impulse")) triggerVaporImpulse(p.x, p.y);
      if (hasGemCombo(gemFxDef, "accessory:magma_obsidian_bark")) {
        p.mp = Math.min(p.maxMp, p.mp + 5);
      }
    }

    p.hp -= reduced;
    p.hurtTimer = blocked ? 0.08 : 0.16;
    const elColors = { fire: "#fb923c", water: "#38bdf8", earth: "#a3e635", air: "#e2e8f0" };
    addFloatText(p.x, p.y - 28, blocked ? `BLOQUEOU! -${reduced}` : `-${reduced}`, blocked ? "#60a5fa" : (elColors[el] || "#f87171"));
    gainSkillXp("defense", blocked ? 8 : 5);
    playSfx(blocked ? "hit" : "hurt");

    // Degrade 1 random equipped armor slot durability
    const armKey = ARMOR_SLOTS[Math.floor(Math.random() * ARMOR_SLOTS.length)];
    if (Math.random() < 0.40) degradeItem(state.player.equipped[armKey]);

    // 4. Knockback (Empurrão) & Anti-Knockback
    const rawKb = blocked ? Math.round((opts.knockback || 0) * 0.35) : (opts.knockback || 0);
    if (rawKb > 0) {
      const kbImmune = hasGemCombo(gemFxDef, "armor:pure_titan_bastion") || hasGemCombo(gemFxDef, "armor:magma_obsidian_bark");
      if (kbImmune) {
        addFloatText(p.x, p.y - 44, "IMUNE EMPURRÃO!", "#a3e635");
      } else {
        let kbMult = 1 - Math.min(0.85, hybDef.ccResist + (hasGemCombo(gemFxDef, "armor:forge_cinder_shell") ? 0.5 : 0));
        const pushDist = Math.round(rawKb * kbMult);
        if (pushDist >= 6) {
          const srcX = opts.fromX !== undefined ? opts.fromX : (attacker ? attacker.x : p.x);
          const srcY = opts.fromY !== undefined ? opts.fromY : (attacker ? attacker.y : p.y);
          const kdx = p.x - srcX;
          const kdy = p.y - srcY;
          const kd = Math.hypot(kdx, kdy) || 1;
          const kx = (kdx / kd) * pushDist;
          const ky = (kdy / kd) * pushDist;
          if (state.area === "dungeon" && state.dungeon) {
            moveWithDungeonCollision(state.dungeon, p, kx, ky, 10);
          } else if (state.area === "town") {
            moveWithTownCollision(p, kx, ky, 12);
          }
          if (pushDist >= 20) addFloatText(p.x, p.y - 42, "EMPURRÃO!", "#fbbf24");
        }
      }
    }

    // 5. Stun (Atordoamento) & Anti-Stun (with 2.5s post-stun immunity window)
    const stunChance = blocked ? (opts.stunChance || 0) * 0.35 : (opts.stunChance || 0);
    if (stunChance > 0 && Math.random() < stunChance) {
      const stunImmune = (p.stunImmunity || 0) > 0 || hasGemCombo(gemFxDef, "armor:pure_titan_bastion");
      if (stunImmune) {
        if (hasGemCombo(gemFxDef, "armor:pure_titan_bastion")) {
          addFloatText(p.x, p.y - 46, "RESISTIU STUN!", "#a3e635");
        }
      } else {
        const stunRed = Math.min(0.8, hybDef.ccResist + (hasGemCombo(gemFxDef, "armor:storm_living_root") ? 0.6 : 0) + elRes * 0.5);
        const dur = Math.max(0.22, (opts.stunDur || 0.6) * (1 - stunRed));
        p.stunTimer = Math.max(p.stunTimer || 0, dur);
        p.stunImmunity = dur + 2.5;
        p.vx = 0; p.vy = 0;
        addFloatText(p.x, p.y - 48, "ATORDOADO!", "#fde047");
      }
    }

    // 6. Elemental Status on Player (Fire = Burn, Water = Chill/Slow, Earth = Poison)
    if (!blocked && opts.inflictStatus && Math.random() < 0.42) {
      if (el === "water") {
        const slowImmune = hasGemCombo(gemFxDef, "armor:pure_inferno") || hasGemCombo(gemFxDef, "armor:forge_scalding_wind");
        if (slowImmune) {
          addFloatText(p.x, p.y - 42, "IMUNE GELO!", "#fb923c");
        } else {
          const sDur = 2.0 * (1 - Math.min(0.75, hybDef.slowResist + elRes * 0.6));
          p.slowTimer = Math.max(p.slowTimer || 0, sDur);
          addFloatText(p.x, p.y - 42, "LENTO!", "#38bdf8");
        }
      } else if (el === "fire") {
        const bDur = 2.6 * (1 - Math.min(0.75, elRes * 0.7));
        if (bDur > 0.6) {
          p.burnTimer = Math.max(p.burnTimer || 0, bDur);
          p.burnDmg = Math.max(2, Math.round(rawAtk * 0.14 * (1 - elRes * 0.6)));
          addFloatText(p.x, p.y - 42, "QUEIMANDO!", "#fb923c");
        }
      } else if (el === "earth") {
        const pDur = 2.8 * (1 - Math.min(0.75, (hasGemCombo(gemFxDef, "armor:storm_living_root") ? 0.6 : 0) + elRes * 0.6));
        if (pDur > 0.6) {
          p.poisonTimer = Math.max(p.poisonTimer || 0, pDur);
          p.poisonDmg = Math.max(2, Math.round(rawAtk * 0.12 * (1 - elRes * 0.6)));
          addFloatText(p.x, p.y - 42, "VENENO!", "#a3e635");
        }
      }
    }

    // 7. Reactive Armor Combos & Thorns
    if (hasGemCombo(gemFxDef, "armor:storm_healing_rain")) p.rainRegenTimer = 3.0;
    if (hasGemCombo(gemFxDef, "armor:vapor_blind_mist")) p.mistEvadeTimer = 2.5;
    if (hasGemCombo(gemFxDef, "armor:magma_geyser") && p.hp > 0 && p.hp < p.maxHp * 0.45 && (p.geyserCd || 0) <= 0) {
      p.geyserCd = 10.0;
      const gHeal = Math.round(p.maxHp * 0.14);
      p.hp = Math.min(p.maxHp, p.hp + gHeal);
      triggerVaporImpulse(p.x, p.y);
      addFloatText(p.x, p.y - 52, `GÊISER PROTETOR +${gHeal}!`, "#38bdf8");
    }
    if (room && hasGemCombo(gemFxDef, "armor:forge_furnace")) {
      const waveDmg = Math.max(2, Math.round(getPlayerDamage() * 0.30));
      state.effects.push({ type: "aoe", x: p.x, y: p.y, radius: 64, life: 0.28, color: "#f97316" });
      for (const m2 of room.monsters) {
        if (!m2.dead && Math.hypot(m2.x - p.x, m2.y - p.y) <= 68) {
          m2.burnTimer = Math.max(m2.burnTimer || 0, 2.4);
          m2.burnTick = 0.9;
          m2.burnDmg = waveDmg;
        }
      }
    }
    if (room && !isRanged && attacker && !attacker.dead && hasGemCombo(gemFxDef, "armor:magma_fissure")) {
      const fisDmg = Math.max(3, Math.round(getPlayerDamage() * 0.38));
      state.effects.push({ type: "aoe", x: attacker.x, y: attacker.y, radius: 46, life: 0.30, color: "#f97316" });
      damageMonster(attacker, fisDmg, "defense", 0, true);
    }

    const reflectPct = hybDef.reflectPct
      + (hasGemCombo(gemFxDef, "armor:forge_cinder_shell") ? 0.14 : 0)
      + (hasGemCombo(gemFxDef, "armor:pure_inferno") ? 0.22 : 0)
      + (p.buffs.shieldStance > 0 && hasClassPassive("war_colossus_armor") ? 0.25 : 0);
    const thorns = getEnchantBonus("thorns") + hybDef.flatThorns + Math.round(rawAtk * reflectPct);
    if (thorns > 0 && attacker && !attacker.dead) {
      damageMonster(attacker, thorns, "defense", 0, true);
    }

    if (p.hp <= 0) {
      p.hp = 0;
      handleDeath();
      return true;
    }
    return false;
  }

  function stepOnce(dt) {
    simTime += dt;
    const p = state.player;

    // Passive MP & HP regeneration + Armor/Accessory Gem Combos + Day/Night Water affinity
    const _gemFxRegen = getActiveGemEffects();
    const _hybRegen = getHybridGemBonuses(_gemFxRegen);
    const _cycleRegen = getDayCycleInfo();
    const _hasWater = playerHasElement(_gemFxRegen, "water");
    const _waterCycleMult = _hasWater ? (_cycleRegen.phase === "night" ? 1.15 : _cycleRegen.phase === "dawn" ? 1.10 : 1.0) : 1.0;
    const _lAcc = (_gemFxRegen.looseByGroup && _gemFxRegen.looseByGroup.accessory) || {};
    const _alWis = (state.player.allocAttrs && state.player.allocAttrs.wis) || 0;
    const mpRegen = ((state.area === "town" ? 12 : 2.8)
      + _alWis * 0.15
      + _hybRegen.mpRegen
      + (_lAcc.water || 0) * 0.8
      + (hasGemCombo(_gemFxRegen, "accessory:storm_living_root") ? 1.8 : 0)
      + (hasGemCombo(_gemFxRegen, "accessory:pure_abyssal_spring") ? 3.8 : 0)) * _waterCycleMult;
    if (p.mp < p.maxMp) p.mp = Math.min(p.maxMp, p.mp + mpRegen * dt);

    let hpRegenPct = (_hybRegen.hpRegenPct
      + (_hasWater && _cycleRegen.phase === "night" ? 0.006 : _hasWater && _cycleRegen.phase === "dawn" ? 0.004 : 0)
      + (hasGemCombo(_gemFxRegen, "armor:storm_living_root") ? 0.020 : 0)
      + (hasGemCombo(_gemFxRegen, "armor:pure_abyssal_spring") ? 0.025 : 0)
      + ((p.rainRegenTimer || 0) > 0 ? 0.018 : 0)) * _waterCycleMult;
    if (hpRegenPct > 0 && p.hp > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * hpRegenPct * dt);
    }

    // Tick player status & reactive armor timers
    if (p.stunImmunity > 0) p.stunImmunity = Math.max(0, p.stunImmunity - dt);
    if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
    if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);
    if (p.mistEvadeTimer > 0) p.mistEvadeTimer = Math.max(0, p.mistEvadeTimer - dt);
    if (p.rainRegenTimer > 0) p.rainRegenTimer = Math.max(0, p.rainRegenTimer - dt);
    if (p.geyserCd > 0) p.geyserCd = Math.max(0, p.geyserCd - dt);

    const cleanseSpeed = 1 + _hybRegen.dotCleanse + (hasGemCombo(_gemFxRegen, "armor:pure_abyssal_spring") ? 1.0 : 0);
    if (p.burnTimer > 0) {
      p.burnTimer = Math.max(0, p.burnTimer - dt * cleanseSpeed);
      p._burnTick = (p._burnTick || 0) - dt;
      if (p._burnTick <= 0 && state.area === "dungeon" && p.hp > 1) {
        p._burnTick = 0.9;
        const bDmg = Math.min(p.hp - 1, p.burnDmg || 2);
        if (bDmg > 0) { p.hp -= bDmg; addFloatText(p.x, p.y - 24, `-${bDmg}`, "#fb923c"); }
      }
    }
    if (p.poisonTimer > 0) {
      p.poisonTimer = Math.max(0, p.poisonTimer - dt * cleanseSpeed);
      p._poisonTick = (p._poisonTick || 0) - dt;
      if (p._poisonTick <= 0 && state.area === "dungeon" && p.hp > 1) {
        p._poisonTick = 1.0;
        const pDmg = Math.min(p.hp - 1, p.poisonDmg || 2);
        if (pDmg > 0) { p.hp -= pDmg; addFloatText(p.x, p.y - 24, `-${pDmg}`, "#a3e635"); }
      }
    }

    // Manto Ígneo (armor:pure_inferno): burns nearby monsters passively
    if (state.area === "dungeon" && state.dungeon && hasGemCombo(_gemFxRegen, "armor:pure_inferno")) {
      p._auraTick = (p._auraTick || 0) - dt;
      if (p._auraTick <= 0) {
        p._auraTick = 0.95;
        const curRoom = state.dungeon.rooms.get(state.dungeon.currentKey);
        const auraDmg = Math.max(2, Math.round(getPlayerDamage() * 0.22));
        if (curRoom) {
          for (const m of curRoom.monsters) {
            if (!m.dead && Math.hypot(m.x - p.x, m.y - p.y) <= 82) {
              damageMonster(m, auraDmg, "defense", 0, true);
            }
          }
        }
      }
    }

    if (p.atkTimer > 0) {
      const _lWep = (_gemFxRegen.looseByGroup && _gemFxRegen.looseByGroup.weapon) || {};
      const _duskAirAtk = (_cycleRegen.phase === "dusk" && playerHasElement(_gemFxRegen, "air")) ? 0.10 : 0;
      let atkRate = 1.0 + _hybRegen.atkRate + _duskAirAtk + (_lWep.air || 0) * 0.04;
      if (hasGemCombo(_gemFxRegen, "weapon:forge_scalding_wind")) atkRate += 0.20;
      if (hasGemCombo(_gemFxRegen, "weapon:pure_hurricane")) atkRate += 0.25;
      if (hasClassPassive("arc_falcon_gloves")) atkRate += 0.12;
      if ((p.slowTimer || 0) > 0) atkRate *= 0.80;
      p.atkTimer = Math.max(0, p.atkTimer - dt * atkRate);
    }
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    for (const clsKey of ["warrior", "archer", "mage"]) {
      for (let i = 0; i < 5; i++) {
        if (p.skillCooldowns[clsKey][i] > 0) p.skillCooldowns[clsKey][i] = Math.max(0, p.skillCooldowns[clsKey][i] - dt);
      }
    }
    if (p.buffs.shieldStance > 0) p.buffs.shieldStance = Math.max(0, p.buffs.shieldStance - dt);
    if (p.buffs.fury > 0) p.buffs.fury = Math.max(0, p.buffs.fury - dt);
    if (p.buffs.evasion > 0) p.buffs.evasion = Math.max(0, p.buffs.evasion - dt);
    if (p.buffs.atkPotion > 0) p.buffs.atkPotion = Math.max(0, p.buffs.atkPotion - dt);
    if (p.buffs.agiPotion > 0) p.buffs.agiPotion = Math.max(0, p.buffs.agiPotion - dt);
    if (p.buffs.intPotion > 0) p.buffs.intPotion = Math.max(0, p.buffs.intPotion - dt);

    if (!p.dashTrail) p.dashTrail = [];
    if (!p.stepDust) p.stepDust = [];
    if (!p.footprints) p.footprints = [];
    if (typeof p.animClock === "number") p.animClock += dt;
    for (let i = p.dashTrail.length - 1; i >= 0; i--) {
      p.dashTrail[i].life -= dt;
      if (p.dashTrail[i].life <= 0) p.dashTrail.splice(i, 1);
    }
    for (let i = p.stepDust.length - 1; i >= 0; i--) {
      const ds = p.stepDust[i];
      ds.life -= dt;
      ds.x += ds.vx * dt;
      ds.y += ds.vy * dt;
      if (ds.life <= 0) p.stepDust.splice(i, 1);
    }
    for (let i = p.footprints.length - 1; i >= 0; i--) {
      p.footprints[i].life -= dt;
      if (p.footprints[i].life <= 0) p.footprints.splice(i, 1);
    }

    const selectiveBlurScale = (state.idleMode && state.idleSpeed > 1) ? 0 : (window.RenderFX && window.RenderFX.gfxQuality === "low" ? 0 : 1);

    if ((p.stunTimer || 0) > 0) {
      p.vx = 0;
      p.vy = 0;
      p.dashTimer = 0;
    } else if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const dashDur = Math.max(0.05, window.tune.dash_duration || 0.16);
      const t = p.dashTimer / dashDur; // 1 -> 0
      const dashSpd = window.tune.dash_speed * (0.55 + 0.65 * t);
      p.vx = p.dashDx * dashSpd;
      p.vy = p.dashDy * dashSpd;
      if (selectiveBlurScale > 0 && (p.dashTrail.length === 0 || Math.hypot(p.x - p.dashTrail[p.dashTrail.length - 1].x, p.y - p.dashTrail[p.dashTrail.length - 1].y) > 11)) {
        p.dashTrail.push({ x: p.x, y: p.y, flipX: p.flipX, anim: "walk", life: 0.15, maxLife: 0.15 });
      }
    } else if (state.idleMode) {
      runIdleAI(dt);
    } else {
      let mx = touchMove.x, my = touchMove.y;
      if (keysDown.has("KeyW") || keysDown.has("ArrowUp")) my -= 1;
      if (keysDown.has("KeyS") || keysDown.has("ArrowDown")) my += 1;
      if (keysDown.has("KeyA") || keysDown.has("ArrowLeft")) mx -= 1;
      if (keysDown.has("KeyD") || keysDown.has("ArrowRight")) mx += 1;

      const spd = getPlayerSpeed();
      let targetVx = 0, targetVy = 0;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        const mag = Math.min(1, len);
        targetVx = (mx / len) * spd * mag;
        targetVy = (my / len) * spd * mag;
        if (mx < -0.05) p.flipX = true;
        if (mx > 0.05) p.flipX = false;
      }
      // Snappy exponential acceleration & smooth stop (responsive ~40ms feel)
      const rate = (targetVx !== 0 || targetVy !== 0) ? 24 : 28;
      const alpha = 1 - Math.exp(-rate * dt);
      p.vx += (targetVx - p.vx) * alpha;
      p.vy += (targetVy - p.vy) * alpha;
      if (targetVx === 0 && targetVy === 0 && Math.hypot(p.vx, p.vy) < 6) {
        p.vx = 0;
        p.vy = 0;
      }

      if (keysDown.has("Space") || touchAttack) {
        const t = findNearestTarget();
        if (t) performAttack(t.x, t.y);
        else performAttack();
      }
    }

    if (state.area === "town") {
      moveWithTownCollision(p, p.vx * dt, p.vy * dt, 12);
    } else if (state.dungeon) {
      moveWithDungeonCollision(state.dungeon, p, p.vx * dt, p.vy * dt, 10);
      updateActiveDungeonRoom(state.dungeon, p);
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  function updatePartyCompanions(dt) {
    syncPartyCompanions(false);
    const p = state.player;
    const comps = state.partyCompanions;
    if (!comps || comps.length === 0) return;
    let target = state.lastAttackTarget;
    if (target && (target.dead || (typeof target.hp === "number" && target.hp <= 0))) target = null;
    if (target && Math.hypot(target.x - p.x, target.y - p.y) > 250) target = null;
    if (!target) state.lastAttackTarget = null;
    const inCombat = !!(target && (simTime - (state.lastAttackTime || 0) < 2.8));
    const spd = Math.max(95, getPlayerSpeed() * 1.04);
    const dirBehind = p.flipX ? 1 : -1;

    for (let i = 0; i < comps.length; i++) {
      const c = comps[i];
      c.animClock = (c.animClock || 0) + dt;
      if (c.atkTimer > 0) c.atkTimer = Math.max(0, c.atkTimer - dt);
      const formX = p.x + dirBehind * (26 + i * 4);
      const formY = p.y + (i === 0 ? -16 : 18);
      const distPlayer = Math.hypot(c.x - p.x, c.y - p.y);
      if (distPlayer > 175) {
        c.x = formX;
        c.y = formY;
      }

      let destX = formX;
      let destY = formY;
      let attacking = false;

      if (inCombat && target && !state.townInterior) {
        const dT = Math.hypot(target.x - c.x, target.y - c.y);
        const idealR = c.cls === "warrior" ? 48 : 135;
        if (dT > idealR) {
          destX = target.x + (c.x - target.x) * (idealR / Math.max(1, dT));
          destY = target.y + (c.y - target.y) * (idealR / Math.max(1, dT));
        } else {
          destX = c.x;
          destY = c.y;
          attacking = true;
        }
        c.flipX = target.x < c.x;
      }

      const dx = destX - c.x;
      const dy = destY - c.y;
      const dDest = Math.hypot(dx, dy);
      if (dDest > 5) {
        const step = Math.min(dDest, spd * dt);
        const mx = (dx / dDest) * step;
        const my = (dy / dDest) * step;
        if (state.townInterior) {
          c.x = Math.max(24, Math.min(456, c.x + mx));
          c.y = Math.max(48, Math.min(292, c.y + my));
        } else if (state.area === "town") {
          moveWithTownCollision(c, mx, my, 10);
        } else if (state.dungeon) {
          moveWithDungeonCollision(state.dungeon, c, mx, my, 9);
        } else {
          c.x += mx;
          c.y += my;
        }
        if (!inCombat) c.flipX = dx < -1 ? true : (dx > 1 ? false : c.flipX);
        if (c.atkTimer <= 0.2) c.anim = "walk";
      } else if (c.atkTimer <= 0.2) {
        c.anim = "idle";
      }

      if (attacking && target && c.atkTimer <= 0) {
        const ang = Math.atan2(target.y - c.y, target.x - c.x);
        const cDmg = Math.max(1, Math.round(getPlayerDamage() * 0.45));
        if (c.cls === "warrior") {
          c.atkTimer = 0.72;
          c.anim = "attack1";
          c.animClock = 0;
          state.effects.push({ type: "slash_smear", x: c.x + Math.cos(ang) * 16, y: c.y - 6 + Math.sin(ang) * 10, angle: ang, parity: 0, flipX: c.flipX, radius: 24, life: 0.16, maxLife: 0.16 });
          if (target.isTraining) {
            target.hurtTimer = 0.14;
            target.hurtMax = 0.14;
            addFloatText(target.x, target.y - 26, `${cDmg}`, "#fca5a5");
          } else {
            damageMonster(target, cDmg, "melee", 0, true);
          }
        } else if (c.cls === "archer") {
          c.atkTimer = 0.65;
          c.anim = "attack1";
          c.animClock = 0;
          state.projectiles.push({
            from: "player", kind: "arrow", skill: "distance",
            x: c.x + Math.cos(ang) * 10, y: c.y - 7 + Math.sin(ang) * 8,
            vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420,
            angle: ang, dmg: cDmg, radius: 8, trail: [], life: 1.0
          });
        } else {
          c.atkTimer = 0.82;
          c.anim = "attack2";
          c.animClock = 0;
          state.projectiles.push({
            from: "player", kind: "orb", skill: "magic",
            x: c.x + Math.cos(ang) * 10, y: c.y - 9 + Math.sin(ang) * 8,
            vx: Math.cos(ang) * 335, vy: Math.sin(ang) * 335,
            angle: ang, dmg: cDmg, radius: 12, sparks: [], life: 1.1
          });
        }
      }
    }
  }

    updateCamera(dt);
    updatePartyCompanions(dt);

    const moveSpd = Math.hypot(p.vx, p.vy);
    if (moveSpd > 82 && p.dashTimer <= 0) {
      p._dustCd = (p._dustCd || 0) - dt;
      if (p._dustCd <= 0) {
        p._dustCd = 0.14;
        spawnDustPuff(p.x, p.y + 9, 1, -p.vx * 0.08, -9, 0.9);
      }
      // Subtle alternating left/right footprints on organic surfaces
      p._fpCd = (p._fpCd || 0) - dt;
      if (p._fpCd <= 0 && (!window.RenderFX || window.RenderFX.gfxQuality !== "low")) {
        p._fpCd = 0.16;
        p._fpSide = ((p._fpSide || 0) + 1) % 2;
        const moveAng = Math.atan2(p.vy, p.vx);
        const perp = moveAng + Math.PI * 0.5;
        const lat = (p._fpSide === 0 ? -1 : 1) * 3.2;
        const bId = (state.area === "dungeon" && state.dungeon && state.dungeon.biome) ? state.dungeon.biome.id : null;
        let fpCol = "rgba(38, 26, 18, 0.42)";
        let fpRim = "rgba(255, 236, 200, 0.25)";
        let fpAlpha = 0.28;
        if (state.area === "town" && state.townRoom === "plaza") {
          fpCol = "rgba(30, 36, 48, 0.24)";
          fpRim = "rgba(226, 232, 240, 0.18)";
          fpAlpha = 0.18;
        } else if (bId === "frost") {
          fpCol = "rgba(30, 88, 138, 0.38)";
          fpRim = "rgba(240, 249, 255, 0.42)";
          fpAlpha = 0.34;
        } else if (bId === "ruins") {
          fpCol = "rgba(92, 58, 16, 0.42)";
          fpRim = "rgba(254, 240, 138, 0.28)";
          fpAlpha = 0.32;
        } else if (bId === "ash") {
          fpCol = "rgba(10, 10, 14, 0.52)";
          fpRim = "rgba(161, 161, 170, 0.24)";
          fpAlpha = 0.34;
        } else if (bId === "flooded" || bId === "swamp") {
          fpCol = "rgba(12, 42, 56, 0.38)";
          fpRim = "rgba(125, 211, 252, 0.28)";
          fpAlpha = 0.30;
        }
        if (p.footprints.length >= 26) p.footprints.shift();
        p.footprints.push({
          x: p.x + Math.cos(perp) * lat,
          y: p.y + 10 + Math.sin(perp) * lat,
          angle: moveAng,
          color: fpCol,
          rim: fpRim,
          alpha: fpAlpha,
          life: 1.8,
          maxLife: 1.8
        });
      }
    }

    if (p.vx < -8) p.flipX = true;
    if (p.vx > 8) p.flipX = false;

    if ((p.stunTimer || 0) > 0 || p.hurtTimer > 0) p.anim = "hurt";
    else if (p.atkTimer > 0.14) { /* keep attack anim */ }
    else if (moveSpd > 14) p.anim = "walk";
    else p.anim = "idle";

    if (state.area === "town") {
      if (state.portalCooldown > 0) state.portalCooldown = Math.max(0, state.portalCooldown - dt);
      if (state.doorCooldown > 0) state.doorCooldown = Math.max(0, state.doorCooldown - dt);
      if ((p.stunTimer || 0) > 0 || (p.slowTimer || 0) > 0 || (p.burnTimer || 0) > 0 || (p.poisonTimer || 0) > 0) {
        cleansePlayerDebuffs();
      }
      if (state.townInterior) {
        state.townRoom = state.townInterior === "forge" ? "forge" : (state.townInterior === "stylist" ? "plaza" : "market");
        if ((state.doorCooldown || 0) <= 0 && Math.abs(p.x - 240) < 34 && p.y >= 278) {
          const was = state.townInterior;
          state.townInterior = null;
          state.doorCooldown = 1.0;
          if (was === "forge") { p.x = 1200; p.y = 448; }
          else if (was === "alchemist") { p.x = 605; p.y = 178; }
          else if (was === "stylist") { p.x = 494; p.y = 668; }
          else { p.x = 835; p.y = 178; }
          updateCamera(0, true);
        }
        return;
      }
      if (p.x < 450) state.townRoom = "train";
      else if (p.x > 990) state.townRoom = "forge";
      else if (p.y < 310) state.townRoom = "market";
      else state.townRoom = "plaza";

      for (const m of state.trainMobs) {
        m.animClock = (m.animClock || 0) + dt;
        if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
        if (m.atkTimer > 0) m.atkTimer = Math.max(0, m.atkTimer - dt);

        const dx = p.x - m.x;
        const dy = p.y - m.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nearTrain = Math.hypot(p.x - m.homeX, p.y - m.homeY) < 400;
        if (!nearTrain) {
          m.windupTimer = 0;
          const hdx = m.homeX - m.x;
          const hdy = m.homeY - m.y;
          const hdist = Math.hypot(hdx, hdy);
          if (hdist > 6) {
            m.x += (hdx / hdist) * m.spd * 0.7 * dt;
            m.y += (hdy / hdist) * m.spd * 0.7 * dt;
            m.flipX = hdx < 0;
            m.anim = "walk";
          } else {
            m.anim = "idle";
          }
          continue;
        }
        m.flipX = dx < 0;

        if (m.windupTimer > 0) {
          m.windupTimer -= dt;
          m.anim = "idle";
          if (m.windupTimer <= 0) {
            m.anim = "attack";
            m.animClock = 0;
            if (m.kind === "melee") {
              const angToP = Math.atan2(dy, dx);
              let diff = Math.abs(angToP - m.coneAngle);
              if (diff > Math.PI) diff = Math.PI * 2 - diff;
              if (dist <= m.coneRange && diff <= m.coneHalfAngle) {
                if (p.dashTimer > 0) {
                  addFloatText(p.x, p.y - 28, "DESVIOU!", "#38bdf8");
                } else {
                  p.anim = "block";
                  gainSkillXp("defense", 8);
                  addFloatText(p.x, p.y - 26, "0 (BLOQ +DEF)", "#60a5fa");
                  playSfx("hit");
                }
              }
            } else {
              const ang = Math.atan2(dy, dx);
              state.projectiles.push({
                from: "monster",
                isTraining: true,
                kind: "monster_orb",
                element: "air",
                attacker: m,
                x: m.x + Math.cos(ang) * 14,
                y: m.y - 8 + Math.sin(ang) * 14,
                vx: Math.cos(ang) * 175,
                vy: Math.sin(ang) * 175,
                angle: ang,
                dmg: 0,
                radius: 5,
                life: 1.6
              });
              playSfx("shoot");
            }
          }
        } else if (m.kind === "melee") {
          m.x = m.homeX;
          m.y = m.homeY;
          m.anim = "idle";
          if (dist <= m.attackRange && m.atkTimer <= 0) {
            m.windupTimer = 0.44;
            m.coneAngle = Math.atan2(dy, dx);
            m.atkTimer = 1.45;
          }
        } else {
          m.x = m.homeX;
          m.y = m.homeY;
          m.anim = "idle";
          if (m.atkTimer <= 0 && dist <= 230) {
            m.windupTimer = 0.36;
            m.atkTimer = 1.65;
          }
        }
        m.x = Math.max(70, Math.min(410, m.x));
        m.y = Math.max(380, Math.min(640, m.y));
      }

      // Auto-heal in town
      if (p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + 28 * dt);
      }

      // Forge, Alchemist & Merchant separate interior doors
      if (!state.idleMode && (state.doorCooldown || 0) <= 0) {
        if (Math.hypot(p.x - 1200, p.y - 420) < 26) {
          state.townInterior = "forge";
          state.doorCooldown = 1.0;
          p.x = 240; p.y = 250;
          updateCamera(0, true);
          return;
        }
        if (Math.hypot(p.x - 605, p.y - 134) < 26) {
          state.townInterior = "alchemist";
          state.doorCooldown = 1.0;
          p.x = 240; p.y = 250;
          updateCamera(0, true);
          return;
        }
        if (Math.hypot(p.x - 835, p.y - 134) < 26) {
          state.townInterior = "merchant";
          state.doorCooldown = 1.0;
          p.x = 240; p.y = 250;
          updateCamera(0, true);
          return;
        }
        if (Math.hypot(p.x - 494, p.y - 628) < 26) {
          state.townInterior = "stylist";
          state.doorCooldown = 1.0;
          p.x = 240; p.y = 250;
          updateCamera(0, true);
          return;
        }
      }

      // Portal interaction (manual, by world distance)
      if (!state.idleMode && (state.portalCooldown || 0) <= 0 && Math.hypot(p.x - state.townPortal.x, p.y - state.townPortal.y) < 28) {
        state.portalCooldown = 1.8;
        state.modal = { type: "levelSelect" };
        p.y += 42;
      }
    } else if (state.dungeon) {
      const d = state.dungeon;
      if (state.stairCooldown > 0) state.stairCooldown = Math.max(0, state.stairCooldown - dt);
      for (const r of d.rooms.values()) {
        if (r.monsters && r.monsters.every(m => m.dead)) r.cleared = true;
      }
      const room = d.rooms.get(d.currentKey) || d.rooms.values().next().value;

      // Chest interaction across rooms
      for (const r of d.rooms.values()) {
        if (r.chest && r.chest.warnCd > 0) r.chest.warnCd -= dt;
        if ((r.type === "chest" || r.type === "treasure" || (r.type === "boss" && d.bossDefeated)) && r.chest && !r.chest.opened) {
          if (Math.hypot(p.x - r.chest.x, p.y - r.chest.y) < 36) {
            if (r.type === "treasure") openTreasureChest(r);
            else openBossChest(r);
          }
        }
      }

      // Stairs interaction (floors 1 & 2 -> descend by passing upward from below, with anti-double-floor cooldown)
      const movingUp = p.vy < -8 || keysDown.has("KeyW") || keysDown.has("ArrowUp") || touchMove.y < -0.15;
      for (const r of d.rooms.values()) {
        if (r.type === "stairs" && r.stairs && d.floor < (d.maxFloors || 3)) {
          if (r.stairsWarnCd > 0) r.stairsWarnCd -= dt;
          if (Math.abs(p.x - r.stairs.x) < 28 && Math.abs(p.y - r.stairs.y) < 26) {
            if (!r.cleared) {
              if (!state.idleMode && (!r.stairsWarnCd || r.stairsWarnCd <= 0)) {
                r.stairsWarnCd = 1.5;
                addFloatText(r.stairs.x, r.stairs.y - 28, "Derrote os guardas da sala primeiro!", "#fbbf24");
              }
            } else if ((state.stairCooldown || 0) <= 0) {
              const canDescend = state.idleMode ? (isFloorSweepComplete(d) || !findNextRoomDirection()) : movingUp;
              if (canDescend) {
                descendFloor();
                return;
              } else if (!state.idleMode && (!r.stairsWarnCd || r.stairsWarnCd <= 0)) {
                r.stairsWarnCd = 1.2;
                addFloatText(r.stairs.x, r.stairs.y - 28, "Suba na escada (↑ / W) para descer!", "#34d399");
              }
            }
          }
        }
      }

      // Stairs up interaction (floors 2 & 3 -> ascend to previous floor, manual only, upward + cooldown)
      if (!state.idleMode && (state.stairCooldown || 0) <= 0 && room && room.stairsUp && d.floor > 1) {
        if (movingUp && Math.abs(p.x - room.stairsUp.x) < 28 && Math.abs(p.y - room.stairsUp.y) < 26) {
          ascendFloor();
          return;
        }
      }

      // Spike traps & drops across floor rooms
      for (const r of d.rooms.values()) {
        if (r.traps) {
          for (const tr of r.traps) {
            if (tr.hurtCd > 0) tr.hurtCd -= dt;
            const active = Math.sin(simTime * 2.2 + tr.phase) > 0.25;
            if (active && tr.hurtCd <= 0 && p.dashTimer <= 0 && Math.hypot(p.x - tr.x, p.y - tr.y) < 18) {
              tr.hurtCd = 1.1;
              const trapDmg = Math.max(4, Math.round(p.maxHp * 0.08));
              p.hp -= trapDmg;
              p.hurtTimer = 0.16;
              addFloatText(p.x, p.y - 26, `ARMADILHA! -${trapDmg}`, "#f87171");
              playSfx("hurt");
              if (p.hp <= 0) { p.hp = 0; handleDeath(); return; }
            }
          }
        }
        if (r.drops) {
          for (let i = r.drops.length - 1; i >= 0; i--) {
            const dr = r.drops[i];
            if (Math.hypot(dr.x - p.x, dr.y - p.y) < 34) {
              if (dr.type === "gold") {
                state.runGold += dr.amount;
                advanceQuestProgress("collect", dr.amount);
                addFloatText(p.x, p.y - 24, `+${dr.amount} Ouro`, "#fbbf24");
              } else if (dr.type === "key") {
                state.dungeonKeys = (state.dungeonKeys || 0) + 1;
                addFloatText(p.x, p.y - 24, `+1 Chave`, "#fde047");
              } else if (dr.type === "item") {
                state.runLoot.push(dr.item);
                addFloatText(p.x, p.y - 30, dr.item.name, dr.item.rarity === "unique" ? "#f59e0b" : dr.item.rarity === "epic" ? "#c084fc" : "#93c5fd");
              } else if (dr.type === "gem") {
                if (!state.gems) state.gems = { fire: 0, water: 0, earth: 0, air: 0 };
                state.gems[dr.element] = (state.gems[dr.element] || 0) + 1;
                advanceQuestProgress("collect", 25);
                const info = window.GemSystem && window.GemSystem.getElementInfo(dr.element);
                addFloatText(p.x, p.y - 30, `+1 Gema de ${info ? info.name : dr.element}!`, info ? info.color : "#fde047");
                saveProgress();
              }
              playSfx("coin");
              r.drops.splice(i, 1);
            }
          }
        }
      }

      // Update monsters across all rooms on the floor
      for (const r of d.rooms.values()) {
        for (let i = r.monsters.length - 1; i >= 0; i--) {
          const m = r.monsters[i];
          if (m.dead) {
            m.deathTimer -= dt;
            if (m.deathTimer <= 0) r.monsters.splice(i, 1);
            continue;
          }
        if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
        if (m.atkTimer > 0) m.atkTimer -= dt;
        if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
        if (m.blindTimer > 0) m.blindTimer = Math.max(0, m.blindTimer - dt);
        if (m.weakenTimer > 0) m.weakenTimer = Math.max(0, m.weakenTimer - dt);
        if (m.burnTimer > 0) {
          m.burnTimer = Math.max(0, m.burnTimer - dt);
          m.burnTick = (m.burnTick || 0) - dt;
          if (m.burnTick <= 0 && !m.dead) {
            m.burnTick = 0.9;
            damageMonster(m, m.burnDmg || 3, "magic", 0, true);
            if (m.dead) continue;
          }
        }
        const _moveMult = m.slowTimer > 0 ? 0.65 : 1.0;
        if (m.stunTimer > 0) {
          m.stunTimer -= dt;
          m.anim = "hurt";
          continue;
        }

        const dx = p.x - m.x;
        const dy = p.y - m.y;
        const dist = Math.hypot(dx, dy) || 1;
        m.flipX = dx < 0;

        if (!m.aggro) {
          if (dist <= (m.aggroRange || 150)) {
            m.aggro = true;
            addFloatText(m.x, m.y - 34, "!", "#f87171");
          } else {
            m.anim = m.hurtTimer > 0 ? "hurt" : "idle";
            continue;
          }
        }

        if (m.windupTimer > 0) {
          // Monster is winding up its directional CONE attack locked toward player's position at windup start
          m.windupTimer -= dt;
          m.animTimer += dt;
          m.anim = "attack";
          const coneAng = typeof m.atkAngle === "number" ? m.atkAngle : Math.atan2(p.y - m.y, p.x - m.x);
          const coneHalf = m.coneHalfAngle || (m.isMilestoneBoss ? 0.65 : m.isBoss ? 0.58 : 0.50);
          if (m.windupTimer <= 0) {
            // Milestone Boss in Citadel cycles through elements on each attack!
            if (m.isMilestoneBoss) {
              const cycle = ["fire", "water", "earth", "air"];
              m._elIdx = ((m._elIdx || 0) + 1) % cycle.length;
              m.element = cycle[m._elIdx];
            }
            if (m.atkPattern === "omni_burst") {
              const pSpd = (m.projSpeed || 255) * 0.92;
              const baseRot = ((m._elIdx || 0) % 2) * (Math.PI / 8);
              for (let k = 0; k < 8; k++) {
                const a = baseRot + k * (Math.PI / 4);
                state.projectiles.push({
                  from: "monster",
                  kind: "boss_orb",
                  element: m.element || "fire",
                  attacker: m,
                  isBoss: true,
                  knockback: 24,
                  stunChance: 0.16,
                  stunDur: 0.5,
                  inflictStatus: true,
                  x: m.x,
                  y: m.y - 10,
                  vx: Math.cos(a) * pSpd,
                  vy: Math.sin(a) * pSpd,
                  angle: a,
                  dmg: Math.round(m.dmg * (m.weakenTimer > 0 ? 0.85 : 1.0)),
                  life: 2.2
                });
              }
              addFloatText(m.x, m.y - 56, "MAGIA EM 8 DIREÇÕES!", "#f97316");
              playSfx("shoot");
            } else if (m.atkPattern === "aoe_nova" || m.atkPattern === "targeted_aoe") {
              const cx = m.atkPattern === "targeted_aoe" && m.aoeTarget ? m.aoeTarget.x : m.x;
              const cy = m.atkPattern === "targeted_aoe" && m.aoeTarget ? m.aoeTarget.y : m.y;
              const rad = m.atkPattern === "targeted_aoe" ? 78 : (m.aoeRadius || 122);
              state.effects.push({
                type: "nova",
                vfx: m.atkPattern === "targeted_aoe" ? "fire_meteor-strike" : "explosions_arcane-burst",
                scale: m.atkPattern === "targeted_aoe" ? 1.5 : 1.85,
                x: cx,
                y: cy,
                life: 0.42,
                maxLife: 0.42
              });
              addFloatText(cx, cy - 36, m.atkPattern === "targeted_aoe" ? "IMPACTO SÍSMICO!" : "NOVA ABISSAL!", "#ef4444");
              playSfx("hit");
              const hitDist = Math.hypot(p.x - cx, p.y - cy);
              const bonuses = getCombatBonuses();
              if (p.dashTimer > 0 || hitDist > rad) {
                addFloatText(p.x, p.y - 28, "DESVIOU!", "#38bdf8");
                if (hasGemCombo(getActiveGemEffects(), "armor:vapor_impulse")) triggerVaporImpulse(p.x, p.y);
              } else if (m.blindTimer > 0 || Math.random() < bonuses.missChance) {
                if (m.blindTimer > 0) m.blindTimer = 0;
                addFloatText(p.x, p.y - 28, "MISS!", "#38bdf8");
              } else {
                const died = applyMonsterHitToPlayer({
                  attacker: m,
                  isRanged: false,
                  isBoss: true,
                  element: m.element,
                  dmg: Math.round(m.dmg * (m.atkPattern === "targeted_aoe" ? 1.15 : 1.1)),
                  knockback: m.knockback || 44,
                  stunChance: m.stunChance || 0.35,
                  stunDur: m.stunDur || 0.7,
                  inflictStatus: true,
                  fromX: cx,
                  fromY: cy
                });
                if (died) return;
              }
            } else if (m.atkPattern === "ranged") {
              const pSpd = m.projSpeed || 255;
              const spreads = m.isMilestoneBoss ? [-0.44, -0.22, 0, 0.22, 0.44] : m.isBoss ? [-0.24, 0, 0.24] : [0];
              for (const off of spreads) {
                const a = coneAng + off;
                state.projectiles.push({
                  from: "monster",
                  kind: m.isBoss ? "boss_orb" : (m.projKind || "monster_orb"),
                  element: m.element || "earth",
                  attacker: m,
                  isBoss: !!m.isBoss,
                  knockback: m.isBoss ? 22 : (m.knockback || 12),
                  stunChance: m.isBoss ? 0.18 : (m.stunChance || 0),
                  stunDur: m.stunDur || 0.5,
                  inflictStatus: m.inflictStatus !== false,
                  x: m.x,
                  y: m.y - 8,
                  vx: Math.cos(a) * pSpd,
                  vy: Math.sin(a) * pSpd,
                  angle: a,
                  dmg: Math.round(m.dmg * (m.weakenTimer > 0 ? 0.85 : 1.0)),
                  life: 2.0
                });
              }
              if (m.isBoss) addFloatText(m.x, m.y - 44, "RAJADA ELEMENTAL!", "#c084fc");
              playSfx("shoot");
            } else {
              const hitDist = Math.hypot(p.x - m.x, p.y - m.y);
              const toPlayer = Math.atan2(p.y - m.y, p.x - m.x);
              const angDiff = Math.abs(Math.atan2(Math.sin(toPlayer - coneAng), Math.cos(toPlayer - coneAng)));
              const outOfCone = hitDist > 10 && angDiff > coneHalf;
              const bonuses = getCombatBonuses();
              const reach = m.isMilestoneBoss ? 118 : (m.range + 12);
              if (m.isMilestoneBoss || m.kind === "orc") {
                state.effects.push({
                  type: "slash",
                  vfx: "melee_heavy-cleave",
                  scale: m.isMilestoneBoss ? 1.45 : 1.05,
                  x: m.x + Math.cos(coneAng) * 28,
                  y: m.y + Math.sin(coneAng) * 28,
                  flipX: Math.cos(coneAng) < 0,
                  life: 0.32,
                  maxLife: 0.32
                });
              }
              if (p.dashTimer > 0 || hitDist > reach || outOfCone) {
                addFloatText(p.x, p.y - 28, "DESVIOU!", "#38bdf8");
                if (hasGemCombo(getActiveGemEffects(), "armor:vapor_impulse")) triggerVaporImpulse(p.x, p.y);
              } else if (m.blindTimer > 0 || Math.random() < bonuses.missChance) {
                if (m.blindTimer > 0) m.blindTimer = 0;
                addFloatText(p.x, p.y - 28, "MISS!", "#38bdf8");
                if (hasGemCombo(getActiveGemEffects(), "armor:vapor_impulse")) triggerVaporImpulse(p.x, p.y);
              } else {
                const died = applyMonsterHitToPlayer({
                  attacker: m,
                  isRanged: false,
                  isBoss: m.isBoss,
                  element: m.element,
                  dmg: m.dmg,
                  knockback: m.knockback || 0,
                  stunChance: m.stunChance || 0,
                  stunDur: m.stunDur || 0.6,
                  inflictStatus: !!m.inflictStatus,
                  fromX: m.x,
                  fromY: m.y
                });
                if (died) return;
              }
            }
          }
        } else if (m.isMilestoneBoss && m.atkTimer <= 0 && dist <= 260) {
          // Milestone Boss rotates through 5 distinct attacks: Cone -> AoE Nova -> 8-Way Magic -> 5-Bolt Fan -> Targeted Seismic AoE
          m.bossAtkIdx = ((m.bossAtkIdx ?? -1) + 1) % 5;
          m.atkTimer = m.atkCd;
          m.atkAngle = Math.atan2(p.y - m.y, p.x - m.x);
          m.flipX = Math.cos(m.atkAngle) < 0;
          m.animTimer = 0;
          m.anim = "attack";
          if (m.bossAtkIdx === 0) {
            m.atkPattern = "cone";
            m.coneHalfAngle = 0.72;
            m.windupMax = 0.62;
          } else if (m.bossAtkIdx === 1) {
            m.atkPattern = "aoe_nova";
            m.aoeRadius = 122;
            m.windupMax = 0.70;
          } else if (m.bossAtkIdx === 2) {
            m.atkPattern = "omni_burst";
            m.windupMax = 0.56;
          } else if (m.bossAtkIdx === 3) {
            m.atkPattern = "ranged";
            m.coneHalfAngle = 0.52;
            m.windupMax = 0.54;
          } else {
            m.atkPattern = "targeted_aoe";
            m.aoeTarget = { x: p.x, y: p.y, r: 78 };
            m.windupMax = 0.74;
          }
          m.windupTimer = m.windupMax;
        } else if ((m.attackMode === "ranged" && dist <= m.range) || (m.attackMode === "hybrid" && dist > 105)) {
          if (m.atkTimer <= 0) {
            m.atkTimer = m.isBoss ? m.atkCd * 1.2 : m.atkCd;
            m.atkPattern = "ranged";
            m.atkAngle = Math.atan2(p.y - m.y, p.x - m.x);
            m.coneHalfAngle = m.isBoss ? 0.42 : 0.26;
            m.windupMax = m.isBoss ? 0.60 : 0.50;
            m.windupTimer = m.windupMax;
            m.flipX = Math.cos(m.atkAngle) < 0;
            m.animTimer = 0;
            m.anim = "attack";
          } else if (m.attackMode === "ranged" && dist < 68) {
            // Ranged monsters back away slightly when crowded
            moveWithDungeonCollision(d, m, -(dx / dist) * m.speed * 0.65 * _moveMult * dt, -(dy / dist) * m.speed * 0.65 * _moveMult * dt, 10);
            m.anim = m.hurtTimer > 0 ? "hurt" : "walk";
          } else if (m.attackMode === "hybrid") {
            moveWithDungeonCollision(d, m, (dx / dist) * m.speed * _moveMult * dt, (dy / dist) * m.speed * _moveMult * dt, 10);
            m.anim = m.hurtTimer > 0 ? "hurt" : "walk";
          } else {
            m.anim = m.hurtTimer > 0 ? "hurt" : "idle";
          }
        } else if (dist > m.range) {
          moveWithDungeonCollision(d, m, (dx / dist) * m.speed * _moveMult * dt, (dy / dist) * m.speed * _moveMult * dt, 10);
          m.anim = m.hurtTimer > 0 ? "hurt" : "walk";
        } else {
          if (m.atkTimer <= 0) {
            m.atkTimer = m.atkCd;
            m.atkPattern = "cone";
            m.atkAngle = Math.atan2(p.y - m.y, p.x - m.x);
            m.coneHalfAngle = m.isMilestoneBoss ? 0.65 : m.isBoss ? 0.58 : (m.kind === "orc" ? 0.56 : 0.50);
            m.windupMax = m.isBoss ? 0.66 : (m.kind === "orc" ? 0.58 : 0.50);
            m.windupTimer = m.windupMax;
            m.flipX = Math.cos(m.atkAngle) < 0;
            m.animTimer = 0;
            m.anim = "attack";
          } else {
            m.anim = m.hurtTimer > 0 ? "hurt" : "idle";
          }
        }
        }
      }
    }

    // Update projectiles (with short arrow trail & mage orb spark trail)
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      if (pr.kind === "arrow" && Array.isArray(pr.trail)) {
        pr.trail.push({ x: pr.x, y: pr.y });
        if (pr.trail.length > 4) pr.trail.shift();
      } else if (pr.kind === "orb" && Array.isArray(pr.sparks)) {
        pr._spkAcc = (pr._spkAcc || 0) + dt;
        if (pr._spkAcc >= 0.025) {
          pr._spkAcc = 0;
          pr.sparks.push({
            x: pr.x + (Math.random() - 0.5) * 6,
            y: pr.y + (Math.random() - 0.5) * 6,
            r: 1.5 + Math.random() * 1.5,
            life: 0.16,
            maxLife: 0.16
          });
          if (pr.sparks.length > 7) pr.sparks.shift();
        }
        for (let si = pr.sparks.length - 1; si >= 0; si--) {
          pr.sparks[si].life -= dt;
          if (pr.sparks[si].life <= 0) pr.sparks.splice(si, 1);
        }
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      let hit = false;

      if (state.area === "town") {
        if (pr.from === "monster") {
          if (Math.hypot(p.x - pr.x, p.y - pr.y) < 18) {
            if (p.dashTimer > 0) {
              addFloatText(p.x, p.y - 28, "DESVIOU!", "#38bdf8");
            } else {
              p.anim = "block";
              gainSkillXp("defense", 8);
              addFloatText(p.x, p.y - 26, "0 (BLOQ +DEF)", "#60a5fa");
              playSfx("hit");
            }
            hit = true;
          }
        } else {
          for (const m of state.trainMobs) {
            if (Math.hypot(m.x - pr.x, m.y - pr.y) < 28) {
              m.hurtTimer = 0.16;
              m.hurtMax = 0.16;
              m.hurtDir = pr.vx >= 0 ? 1 : -1;
              if (pr.kind === "orb") {
                state.effects.push({ type: "magic_pop", x: pr.x, y: pr.y, radius: 22, life: 0.20, maxLife: 0.20 });
                spawnPixelFx("hit-spark", m.x, m.y - 8, { fade: 0.42, light: 0.35 });
              } else {
                spawnPixelFx("hit-spark", m.x, m.y - 8, { fade: 0.42, light: 0.35 });
              }
              spawnDustPuff(m.x, m.y + 10, 2, m.hurtDir * 14, -8, 0.85);
              addFloatText(m.x, m.y - 28, `${pr.dmg}`, "#f8fafc");
              gainSkillXp(pr.skill, 9);
              gainSkillXp("defense", 3);
              hit = true;
              break;
            }
          }
        }
      } else if (state.dungeon) {
        if (!isDungeonWalkable(state.dungeon, pr.x, pr.y, 2)) {
          hit = true;
        }
        if (!hit && pr.from === "monster") {
          if (Math.hypot(p.x - pr.x, p.y - pr.y) < 18) {
            const bonuses = getCombatBonuses();
            if (p.dashTimer > 0) {
              addFloatText(p.x, p.y - 28, "DESVIOU!", "#38bdf8");
              if (hasGemCombo(getActiveGemEffects(), "armor:vapor_impulse")) triggerVaporImpulse(p.x, p.y);
            } else if ((pr.attacker && pr.attacker.blindTimer > 0) || Math.random() < bonuses.missChance) {
              if (pr.attacker && pr.attacker.blindTimer > 0) pr.attacker.blindTimer = 0;
              addFloatText(p.x, p.y - 28, "MISS!", "#38bdf8");
              if (hasGemCombo(getActiveGemEffects(), "armor:vapor_impulse")) triggerVaporImpulse(p.x, p.y);
            } else {
              const died = applyMonsterHitToPlayer({
                attacker: pr.attacker || null,
                isRanged: true,
                isBoss: !!pr.isBoss,
                element: pr.element || "earth",
                dmg: pr.dmg,
                knockback: pr.knockback || 0,
                stunChance: pr.stunChance || 0,
                stunDur: pr.stunDur || 0.5,
                inflictStatus: pr.inflictStatus !== false,
                fromX: pr.x - pr.vx * 0.05,
                fromY: pr.y - pr.vy * 0.05
              });
              if (died) return;
            }
            hit = true;
          }
        } else {
          const allMons = getAllFloorMonsters(state.dungeon);
          for (const m of allMons) {
            if (m.dead) continue;
            if (Math.hypot(m.x - pr.x, m.y - pr.y) < (m.isBoss ? 38 : 26)) {
              if (pr.kind === "orb") {
                state.effects.push({ type: "magic_pop", x: pr.x, y: pr.y, radius: pr.isSkill ? 30 : 24, life: 0.22, maxLife: 0.22 });
              }
              if (pr.aoe) {
                state.effects.push({ type: "aoe", x: pr.x, y: pr.y, radius: pr.aoe, life: 0.22, maxLife: 0.22 });
                for (const m2 of allMons) {
                  if (!m2.dead && Math.hypot(m2.x - pr.x, m2.y - pr.y) <= pr.aoe) {
                    damageMonster(m2, pr.dmg, pr.skill, pr.extraCrit, false, !!pr.isSkill);
                  }
                }
              } else {
                damageMonster(m, pr.dmg, pr.skill, pr.extraCrit, false, !!pr.isSkill);
              }
              hit = true;
              break;
            }
          }
        }
      }

      const { w: pWorldW, h: pWorldH } = getWorldBounds();
      if (hit || pr.life <= 0 || pr.x < 16 || pr.x > pWorldW - 16 || pr.y < 16 || pr.y > pWorldH - 16) {
        state.projectiles.splice(i, 1);
      }
    }

    // Update effects & floating text
    for (let i = state.effects.length - 1; i >= 0; i--) {
      state.effects[i].life -= dt;
      if (state.effects[i].life <= 0) state.effects.splice(i, 1);
    }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      if (ft.vx) ft.x += ft.vx * dt;
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
  }

  function transitionRoom(dx, dy, newX, newY) {
    const d = state.dungeon;
    const cur = d.rooms.get(d.currentKey);
    const nk = `${cur.gx + dx},${cur.gy + dy}`;
    const next = d.rooms.get(nk);
    if (!next) return;
    if (next.lockedByBoss) {
      addFloatText(state.player.x, state.player.y - 30, "Derrote o Boss primeiro!", "#f87171");
      return;
    }
    d.currentKey = nk;
    next.visited = true;
    state.player.x = newX;
    state.player.y = newY;
    state.projectiles = [];
    if (window.PixelFX) window.PixelFX.clear();
    if (next.type === "boss" && d.level % 10 === 0 && state.idleMode) {
      state.idleMode = false;
      state.lastNotice = `Chefe de Marco (Nv ${d.level}) exige controle manual! Modo Idle desativado.`;
      addFloatText(state.player.x, state.player.y - 36, "MODO MANUAL EXIGIDO!", "#f59e0b");
    }
  }

  // Rendering
  function render() {
    syncCanvasViewport();
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    if (state.scene === "figures") {
      renderFiguresScene();
      return;
    }

    const { w: worldW, h: worldH } = getWorldBounds();
    const { ox: offsetX, oy: offsetY } = getRoomOffsets(worldW, worldH);

    ctx.fillStyle = "#0b0e14";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    ctx.translate(offsetX, offsetY);

    if (state.area === "town") {
      renderTown(worldW, worldH);
    } else if (state.dungeon) {
      renderDungeonRoom(worldW, worldH);
    }

    const p = state.player;
    const heroEntity = p.cls === "archer" ? "hero_archer" : p.cls === "mage" ? "hero_mage" : "hero_warrior";
    const blurScale = (state.idleMode && state.idleSpeed > 1) ? 0 : 1.0;
    const ap = state.appearance || { activeColor: "auto", dashTrail: "default", auraStyle: "none", unlockedIds: [] };
    const overrideCol = (ap.activeColor && ap.activeColor !== "auto") ? ap.activeColor : null;

    // Subtle grounded footprints on floor before characters
    if (window.RenderFX && window.RenderFX.drawFootprints && p.footprints && p.footprints.length > 0) {
      window.RenderFX.drawFootprints(ctx, p.footprints);
    }

    // Subtle footstep & impact dust puffs
    if (p.stepDust && p.stepDust.length > 0) {
      ctx.save();
      for (const ds of p.stepDust) {
        const prog = Math.max(0, ds.life / (ds.maxLife || 0.26));
        const a = prog * 0.44;
        const rgb = ds.rgb || (state.area === "town" ? "224, 198, 158" : "182, 178, 204");
        ctx.fillStyle = `rgba(${rgb}, ${a})`;
        const r = ds.size * (1.25 - prog * 0.35);
        ctx.beginPath();
        ctx.arc(ds.x, ds.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Keep ProceduralArt for map/plaza while always rendering Pixel Crawler hero sprites with dynamic gear recoloring
    const useProcHero = false;
    // Selective Dash & Heavy-Attack afterimage trail (automatically suppressed in Idle 2x/3x and Low quality)
    if (p.dashTrail && p.dashTrail.length > 0 && !(state.idleMode && state.idleSpeed > 1) && (!window.RenderFX || window.RenderFX.gfxQuality !== "low")) {
      const gemFxDash = getActiveGemEffects ? getActiveGemEffects() : null;
      const trailColors = { ember: "#fb923c", frost: "#38bdf8", void: "#a855f7", gold: "#facc15" };
      const trailTint = trailColors[ap.dashTrail] || null;
      for (const tr of p.dashTrail) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, (tr.life / tr.maxLife) * 0.36);
        if (trailTint) {
          ctx.fillStyle = trailTint;
          ctx.beginPath();
          ctx.ellipse(Math.round(tr.x), Math.round(tr.y + 4), 11, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (useProcHero) {
          window.ProceduralArt.drawHero(ctx, p.cls, tr.anim || "walk", simTime, tr.x, tr.y, 1.15, tr.flipX, null, 0, p.equipped);
        } else if (window.GameAssets.drawNativeHero) {
          window.GameAssets.drawNativeHero(ctx, p.cls, tr.anim || "walk", simTime, tr.x, tr.y, 1.15, tr.flipX, null, 0, p.equipped, gemFxDash, overrideCol);
        } else {
          window.GameAssets.drawSprite(ctx, heroEntity, tr.anim || "walk", simTime, tr.x, tr.y, 1.15, tr.flipX, null, 0);
        }
        ctx.restore();
      }
    }

    // Grounded soft shadow + player sprite (OboroPixel/PixelCrawler or 100% Procedural Art)
    const curMoveSpd = Math.hypot(p.vx, p.vy);
    const isMoving = curMoveSpd > 14;
    const walkBob = isMoving && p.dashTimer <= 0 ? Math.abs(Math.sin(simTime * 14)) * 1.4 : 0;

    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, p.x, p.y + 9, p.dashTimer > 0 ? 15 : (13 - walkBob * 0.4), 5, 0.42, 3, 2);
    } else {
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
      ctx.beginPath();
      ctx.ellipse(Math.round(p.x), Math.round(p.y + 9), p.dashTimer > 0 ? 15 : (12 - walkBob * 0.5), 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const pFlash = p.hurtTimer > 0.085 ? "hitflash" : null;
    const pShakeX = p.hurtTimer > 0 ? Math.sin(simTime * 55) * 2.2 : 0;
    const pTilt = p.hurtTimer > 0 ? Math.sin(simTime * 42) * 0.11 : 0;
    const pAnimClock = (p.anim === "attack1" || p.anim === "attack2") && typeof p.animClock === "number" ? p.animClock : simTime;
    if (ap.auraStyle && ap.auraStyle !== "none" && (!window.RenderFX || window.RenderFX.gfxQuality !== "low")) {
      const auraCols = { subtle_gold: "rgba(250, 204, 21, 0.32)", arcane: "rgba(168, 85, 247, 0.34)", shadow: "rgba(30, 41, 59, 0.55)" };
      const ringCols = { subtle_gold: "#fde047", arcane: "#c084fc", shadow: "#64748b" };
      const pulse = 1 + Math.sin(simTime * 4.5) * 0.08;
      ctx.save();
      ctx.fillStyle = auraCols[ap.auraStyle] || "rgba(250, 204, 21, 0.28)";
      ctx.strokeStyle = ringCols[ap.auraStyle] || "#fde047";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(Math.round(p.x), Math.round(p.y + 8), 18 * pulse, 7 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (Array.isArray(state.partyCompanions) && !state.townInterior) {
      const gemFxComp = getActiveGemEffects ? getActiveGemEffects() : null;
      for (const c of state.partyCompanions) {
        if (window.RenderFX) {
          window.RenderFX.drawSoftShadow(ctx, c.x, c.y + 9, 11, 4.2, 0.36, 3, 2);
        }
        const cClock = (c.anim === "attack1" || c.anim === "attack2") && typeof c.animClock === "number" ? c.animClock : simTime;
        if (window.GameAssets && window.GameAssets.drawNativeHero) {
          window.GameAssets.drawNativeHero(ctx, c.cls, c.anim || "idle", cClock, c.x, c.y, 1.06, c.flipX, null, 0, p.equipped, gemFxComp, overrideCol);
        }
      }
    }

    // Active controlled hero ring
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(Math.round(p.x), Math.round(p.y + 9), 15, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (useProcHero) {
      window.ProceduralArt.drawHero(ctx, p.cls, p.anim, pAnimClock, p.x + pShakeX, p.y - walkBob, 1.15, p.flipX, pFlash, pTilt, p.equipped);
    } else {
      const gemFxHero = getActiveGemEffects ? getActiveGemEffects() : null;
      if (window.GameAssets.drawNativeHero) {
        window.GameAssets.drawNativeHero(ctx, p.cls, p.anim, pAnimClock, p.x + pShakeX, p.y - walkBob, 1.15, p.flipX, pFlash, pTilt, p.equipped, gemFxHero, overrideCol);
      } else {
        window.GameAssets.drawSprite(ctx, heroEntity, p.anim, pAnimClock, p.x + pShakeX, p.y - walkBob, 1.15, p.flipX, pFlash, pTilt);
      }
    }

    // Draw equipped weapon in front hand (only for modular sprites without built-in weapons)
    const wep = p.equipped[p.cls];
    const hasBuiltInWep = window.GameAssets && window.GameAssets.hasBuiltInWeapon && window.GameAssets.hasBuiltInWeapon(heroEntity);
    if (!useProcHero && !hasBuiltInWep && wep && p.anim !== "death") {
      const dir = p.flipX ? -1 : 1;
      const isAtk = p.anim === "attack1" || p.anim === "attack2";
      const atkProg = isAtk ? ((pAnimClock * 16) % 6) / 6 : 0;
      const atkThrust = isAtk ? Math.sin(atkProg * Math.PI) * 7 : 0;
      const walkSwing = isMoving ? Math.sin(simTime * 12) * 3.5 : 0;
      let handX = p.x + dir * (16 + walkSwing + atkThrust);
      let handY = p.y - 9 - walkBob;
      let angle = isAtk ? -0.12 : 0.08;
      if (p.cls === "warrior") {
        handX = p.x + dir * (15 + walkSwing + atkThrust);
        handY = p.y - 8 - walkBob - (isAtk ? 2 : 0);
        angle = isAtk ? (-1.25 + atkProg * 2.35) : 0.55;
      } else if (p.cls === "mage") {
        handX = p.x + dir * (15 + walkSwing + atkThrust);
        handY = p.y - 10 - walkBob;
        angle = isAtk ? (0.15 + Math.sin(atkProg * Math.PI) * 0.55) : 0.28;
      }
      window.GameAssets.drawHeldItemIcon(ctx, wep.col, wep.row, handX, handY, 20, wep.sheet, wep.iconSrc, angle, p.flipX);

      if (p.cls === "warrior" && p.equipped.shield) {
        const sh = p.equipped.shield;
        const offX = p.x - dir * (14 + walkSwing * 0.5);
        const offY = p.y - 7 - walkBob;
        window.GameAssets.drawHeldItemIcon(ctx, sh.col, sh.row, offX, offY, 17, sh.sheet, sh.iconSrc, p.anim === "block" ? -0.15 : 0, p.flipX);
      }
    }

    // Projectiles (with short arrow motion trail, mage orb spark trail & selective motion blur)
    const elProjPalette = {
      fire: { outer: "#f97316", inner: "#fef08a", blur: "rgba(249, 115, 22, 0.52)" },
      water: { outer: "#38bdf8", inner: "#e0f2fe", blur: "rgba(56, 189, 248, 0.52)" },
      earth: { outer: "#a3e635", inner: "#ecfccb", blur: "rgba(163, 230, 53, 0.52)" },
      air: { outer: "#c084fc", inner: "#f3e8ff", blur: "rgba(192, 132, 252, 0.52)" }
    };
    for (const pr of state.projectiles) {
      const mPal = pr.from === "monster" ? (elProjPalette[pr.element] || elProjPalette.air) : null;
      if (window.RenderFX) {
        const blurCol = mPal ? mPal.blur
          : pr.kind === "arrow" ? "rgba(254, 240, 138, 0.45)"
          : "rgba(96, 165, 250, 0.52)";
        window.RenderFX.drawProjectileMotionBlur(ctx, pr.x, pr.y, pr.vx, pr.vy, blurCol, pr.radius || 5, blurScale);
      }
      if (pr.kind === "arrow") {
        // Short crisp pixel motion trail behind arrow
        if (Array.isArray(pr.trail) && pr.trail.length > 1 && blurScale > 0.25) {
          ctx.save();
          for (let ti = 0; ti < pr.trail.length; ti++) {
            const tp = pr.trail[ti];
            const ta = ((ti + 1) / (pr.trail.length + 1)) * 0.34;
            ctx.fillStyle = `rgba(254, 249, 195, ${ta})`;
            ctx.fillRect(Math.round(tp.x - 1), Math.round(tp.y - 1), 3, 3);
          }
          ctx.restore();
        }
        window.GameAssets.drawArrow(ctx, pr.x, pr.y, pr.angle);
      } else if (pr.kind === "monster_arrow") {
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.angle);
        ctx.strokeStyle = mPal ? mPal.outer : "#f87171";
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke();
        ctx.fillStyle = mPal ? mPal.inner : "#fee2e2";
        ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(4, -4); ctx.lineTo(4, 4); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (pr.kind === "boss_orb" || pr.kind === "monster_orb") {
        const rad = pr.kind === "boss_orb" ? 8 : 6.5;
        ctx.fillStyle = mPal ? mPal.outer : "#c026d3";
        ctx.beginPath(); ctx.arc(pr.x, pr.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = mPal ? mPal.inner : "#f5d0fe";
        ctx.beginPath(); ctx.arc(pr.x, pr.y, rad * 0.5, 0, Math.PI * 2); ctx.fill();
      } else {
        // Mage basic / skill arcane orb + trailing pixel sparks
        if (Array.isArray(pr.sparks) && pr.sparks.length > 0) {
          ctx.save();
          for (const sp of pr.sparks) {
            const sa = Math.max(0, sp.life / sp.maxLife) * 0.85;
            ctx.fillStyle = sa > 0.45 ? `rgba(224, 242, 254, ${sa})` : `rgba(168, 85, 247, ${sa})`;
            ctx.fillRect(Math.round(sp.x - 1), Math.round(sp.y - 1), Math.ceil(sp.r), Math.ceil(sp.r));
          }
          ctx.restore();
        }
        ctx.fillStyle = "rgba(168, 85, 247, 0.36)";
        ctx.beginPath(); ctx.arc(pr.x, pr.y, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.arc(pr.x, pr.y, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f0f9ff";
        ctx.beginPath(); ctx.arc(pr.x, pr.y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Combat & Class Basic-Attack Effects
    for (const ef of state.effects) {
      if (ef.vfx) {
        const prog = ef.maxLife ? 1 - (ef.life / ef.maxLife) : 0.5;
        if (window.GameAssets.drawVfx(ctx, ef.vfx, prog, ef.x, ef.y, ef.scale || 1.2, ef.flipX)) continue;
      }
      if (ef.type === "slash_smear") {
        // Warrior pixel-art crescent slash smear alternating angle
        const prog = 1 - (ef.life / (ef.maxLife || 0.19));
        const alpha = Math.max(0, 1 - prog * 0.85);
        const r = (ef.radius || 30) * (0.86 + prog * 0.22);
        const sweep = 1.35;
        const dirSign = ef.parity === 0 ? 1 : -1;
        const centerA = ef.angle + (prog - 0.35) * 0.45 * dirSign;
        const a0 = centerA - sweep * 0.5;
        const a1 = centerA + sweep * 0.5;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(147, 197, 253, 0.45)";
        ctx.lineWidth = 6.5 * (1 - prog * 0.45);
        ctx.beginPath(); ctx.arc(ef.x, ef.y, r, a0, a1); ctx.stroke();
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 3.2 * (1 - prog * 0.5);
        ctx.beginPath(); ctx.arc(ef.x, ef.y, r + 1, a0 + 0.12, a1 - 0.08); ctx.stroke();
        ctx.restore();
      } else if (ef.type === "spin_ring") {
        const prog = 1 - (ef.life / (ef.maxLife || 0.42));
        const r = (ef.radius || 95) * (0.45 + prog * 0.55);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = ef.color || "#facc15";
        ctx.lineWidth = 4.5 * (1 - prog * 0.45);
        const rot = prog * Math.PI * 3.5;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, r, rot, rot + Math.PI * 1.45); ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, r * 0.78, rot + Math.PI, rot + Math.PI * 2.2); ctx.stroke();
        ctx.restore();
      } else if (ef.type === "fury_aura") {
        const prog = 1 - (ef.life / (ef.maxLife || 0.5));
        const r = (ef.radius || 55) * (0.55 + prog * 0.45);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = ef.color || "#ef4444";
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(ef.x, ef.y + 4, r, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(ef.x, ef.y + 4, r * 0.86, r * 0.47, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (ef.type === "ground_slam") {
        const prog = 1 - (ef.life / (ef.maxLife || 0.45));
        const r = (ef.radius || 75) * (0.35 + prog * 0.65);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = ef.color || "#fb923c";
        ctx.lineWidth = 4 * (1 - prog * 0.45);
        ctx.beginPath(); ctx.ellipse(ef.x, ef.y + 4, r, r * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "rgba(254, 240, 138, 0.6)";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(ef.x, ef.y + 4, r * 0.72, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const ka = (k / 6) * Math.PI * 2;
          ctx.fillStyle = "#fde047";
          ctx.fillRect(Math.round(ef.x + Math.cos(ka) * r * 0.85) - 1, Math.round(ef.y + 4 + Math.sin(ka) * r * 0.42) - 1, 3, 3);
        }
        ctx.restore();
      } else if (ef.type === "pierce_beam") {
        const prog = 1 - (ef.life / (ef.maxLife || 0.32));
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = ef.color || "#22d3ee";
        ctx.lineWidth = 5.5 * (1 - prog * 0.55);
        ctx.beginPath(); ctx.moveTo(ef.x, ef.y); ctx.lineTo(ef.tx, ef.ty); ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(ef.x, ef.y); ctx.lineTo(ef.tx, ef.ty); ctx.stroke();
        ctx.restore();
      } else if (ef.type === "arrow_rain") {
        const prog = 1 - (ef.life / (ef.maxLife || 0.56));
        const rad = ef.radius || 105;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog * 0.85);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.68)";
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(ef.x, ef.y, rad * 0.85, rad * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 10; k++) {
          const ang = (k / 10) * Math.PI * 2 + 0.3;
          const dist = ((k * 29) % 75) + 12;
          const ax = Math.round(ef.x + Math.cos(ang) * dist);
          const ay = Math.round(ef.y + Math.sin(ang) * dist * 0.55 - (1 - prog) * 65);
          ctx.fillStyle = k % 2 === 0 ? "#fef08a" : "#ffffff";
          ctx.fillRect(ax, ay, 2, 11);
        }
        ctx.restore();
      } else if (ef.type === "bow_snap") {
        // Archer crisp bowstring release flash
        const prog = 1 - (ef.life / (ef.maxLife || 0.13));
        ctx.save();
        ctx.translate(ef.x, ef.y);
        ctx.rotate(ef.angle);
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        const spread = 6 + prog * 6;
        ctx.beginPath();
        ctx.moveTo(-2, -spread);
        ctx.lineTo(5 + prog * 5, 0);
        ctx.lineTo(-2, spread);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(2 + prog * 3), -1, 3, 2);
        ctx.restore();
      } else if (ef.type === "staff_pulse") {
        // Mage staff tip arcane pulse on cast
        const prog = 1 - (ef.life / (ef.maxLife || 0.18));
        const r = 4 + prog * 11;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - prog) * 0.85);
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#e0f2fe";
        ctx.beginPath(); ctx.arc(ef.x, ef.y, Math.max(1.5, 4 * (1 - prog)), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (ef.type === "magic_pop") {
        // Mini arcane burst on projectile impact
        const prog = 1 - (ef.life / (ef.maxLife || 0.22));
        const r = (ef.radius || 24) * (0.35 + prog * 0.75);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.fillStyle = "rgba(192, 132, 252, 0.24)";
        ctx.beginPath(); ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, r * 0.82, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const ka = (k / 6) * Math.PI * 2 + prog * 0.7;
          ctx.fillStyle = k % 2 === 0 ? "#fef08a" : "#e0f2fe";
          ctx.fillRect(Math.round(ef.x + Math.cos(ka) * r) - 1, Math.round(ef.y + Math.sin(ka) * r) - 1, 2, 2);
        }
        ctx.restore();
      } else if (ef.type === "chest_open") {
        // World-anchored chest open burst (stays at chest.x, chest.y)
        const prog = 1 - (ef.life / (ef.maxLife || 0.65));
        const r = 10 + prog * 26;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = ef.color || "#fbbf24";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const ka = (k / 8) * Math.PI * 2 + prog * 0.9;
          const sx = Math.round(ef.x + Math.cos(ka) * (6 + prog * 22));
          const sy = Math.round(ef.y - prog * 18 + Math.sin(ka) * (4 + prog * 12));
          ctx.fillStyle = k % 2 === 0 ? (ef.color || "#fbbf24") : "#ffffff";
          ctx.fillRect(sx - 1, sy - 1, 3, 3);
        }
        ctx.restore();
      } else if (ef.type === "heal_burst") {
        // Clean rising ring + sparkles without any statue/actor silhouette
        const prog = 1 - (ef.life / (ef.maxLife || 0.55));
        const r = 10 + prog * 14;
        const cy = ef.y - 4 - prog * 18;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = ef.color || "#4ade80";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(ef.x, cy, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const ka = (k / 6) * Math.PI * 2 + prog * 2.2;
          const sx = Math.round(ef.x + Math.cos(ka) * (8 + prog * 12));
          const sy = Math.round(ef.y - prog * 26 + Math.sin(ka) * 5);
          ctx.fillStyle = k % 2 === 0 ? (ef.secondary || "#bbf7d0") : (ef.color || "#4ade80");
          ctx.fillRect(sx - 1, sy - 1, 2, 2);
        }
        ctx.restore();
      } else if (ef.type === "slash") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.50)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const start = ef.flipX ? Math.PI * 0.65 : -Math.PI * 0.35;
        ctx.arc(ef.x, ef.y, 24, start, start + Math.PI * 0.7);
        ctx.stroke();
      } else if (ef.type === "aoe") {
        const ml = ef.maxLife || 0.25;
        const prog = Math.max(0, Math.min(1, 1 - ef.life / ml));
        const r = Math.min(ef.radius || 0, 120);
        if (r > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, (1 - prog) * 0.75);
          ctx.strokeStyle = ef.color || "rgba(56, 189, 248, 0.75)";
          ctx.fillStyle = "rgba(56, 189, 248, 0.07)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(ef.x, ef.y, r * (0.45 + prog * 0.55), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Day/Night Cycle Scenery, Cloud Shadows, Sunbeams, Fireflies & Light Scattering (clipped cleanly to room)
    const cycleVis = getDayCycleInfo();
    const sunVisFactor = Math.max(0, Math.min(1, cycleVis.dayFactor + cycleVis.dawnFactor * 0.55 + cycleVis.duskFactor * 0.55));
    const nightGlowMult = 1 + cycleVis.nightFactor * 0.55 + cycleVis.duskFactor * 0.30;
    let renderEnv = "town";
    if (state.area === "town") {
      renderEnv = state.townRoom === "forge" ? "forge" : "town";
    } else if (state.dungeon) {
      const curR = state.dungeon.rooms.get(state.dungeon.currentKey);
      renderEnv = curR && curR.type === "boss" ? "boss" : curR && (curR.type === "chest" || curR.type === "treasure") ? "chest" : "dungeon";
    }
    if (window.RenderFX && !state.townInterior) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, worldW, worldH);
      ctx.clip();

      // 1. Drifting cloud shadows across Town during daytime
      if (state.area === "town" && window.RenderFX.drawCloudShadows) {
        window.RenderFX.drawCloudShadows(ctx, worldW, worldH, simTime, sunVisFactor);
      }

      // 2. Smooth Day / Dawn / Dusk / Night ambient tint
      if (window.RenderFX.drawDayNightAtmosphere) {
        window.RenderFX.drawDayNightAtmosphere(ctx, worldW, worldH, cycleVis, state.area === "dungeon");
      }

      // 3. Point lights (campfires, torches, house windows, portal) glow warmer & brighter at Dusk/Night!
      if (window.RenderFX.enabled !== false) {
        const lights = [];
        if (state.area === "town") {
          lights.push({ x: state.townPortal.x, y: state.townPortal.y, r: Math.round(80 * nightGlowMult), rgb: "147, 112, 255", alpha: 0.25 * nightGlowMult, flicker: 5, speed: 4 });
          const lampAlpha = (0.14 + cycleVis.nightFactor * 0.22 + cycleVis.duskFactor * 0.14);
          for (const [lx, ly] of [[602, 414], [838, 414], [602, 558], [838, 558], [674, 258], [766, 258]]) {
            lights.push({ x: lx, y: ly, r: Math.round(68 * nightGlowMult), rgb: "255, 192, 104", alpha: lampAlpha, flicker: 4, speed: 7 });
          }
          if (cycleVis.nightFactor > 0.08 || cycleVis.duskFactor > 0.18) {
            const gateA = 0.24 * (cycleVis.nightFactor + cycleVis.duskFactor * 0.6);
            lights.push({ x: 668, y: 352, r: 52, rgb: "255, 176, 84", alpha: gateA, flicker: 4, speed: 8 });
            lights.push({ x: 772, y: 352, r: 52, rgb: "255, 176, 84", alpha: gateA, flicker: 4, speed: 8 });
          }
          // Market & Forge warm lights
          lights.push({ x: 605, y: 142, r: Math.round(74 * nightGlowMult), rgb: "255, 172, 110", alpha: 0.22 * nightGlowMult, flicker: 4, speed: 6 });
          lights.push({ x: 835, y: 142, r: Math.round(74 * nightGlowMult), rgb: "160, 205, 255", alpha: 0.20 * nightGlowMult, flicker: 4, speed: 6 });
          lights.push({ x: 1122, y: 514, r: Math.round(96 * nightGlowMult), rgb: "255, 150, 65", alpha: 0.28 * nightGlowMult, flicker: 7, speed: 9 });
          lights.push({ x: 1200, y: 515, r: 58, rgb: "255, 210, 120", alpha: 0.18 * nightGlowMult, flicker: 3, speed: 5 });
        } else if (state.dungeon) {
          const curR = state.dungeon.rooms.get(state.dungeon.currentKey);
          if (curR) {
            lights.push({ x: curR.wx + 150, y: curR.wy + 40, r: 76, rgb: "255, 162, 72", alpha: 0.24, flicker: 5, speed: 8 });
            lights.push({ x: curR.wx + (curR.w || state.dungeon.roomW) - 150, y: curR.wy + 40, r: 76, rgb: "255, 162, 72", alpha: 0.24, flicker: 5, speed: 8 });
          }
          if (curR && curR.chest && !curR.chest.opened) {
            lights.push({ x: curR.chest.x, y: curR.chest.y, r: 64, rgb: "255, 215, 90", alpha: 0.26, flicker: 4, speed: 5 });
          }
        }
        for (const pr of state.projectiles) {
          if (pr.kind !== "arrow" && pr.kind !== "monster_arrow") {
            lights.push({ x: pr.x, y: pr.y, r: 34, rgb: pr.kind === "boss_orb" ? "216, 80, 240" : "96, 200, 255", alpha: 0.30, flicker: 0 });
          }
        }
        window.RenderFX.drawLightScatter(ctx, lights, simTime);
        window.RenderFX.drawSoftParticles(ctx, renderEnv, worldW, worldH, 1 / 60);
      }

      // 4. Drifting sunbeams during the Day (and soft volumetric rays in Dungeon)
      window.RenderFX.drawVolumetricLight(ctx, worldW, worldH, renderEnv, simTime, cycleVis);

      // 5. Bioluminescent Fireflies floating across Town at Night (PixelFX renders authentic pixel-art fireflies when active)
      if (state.area === "town" && !(window.PixelFX && window.PixelFX.setSceneState) && window.RenderFX.drawTownFireflies) {
        window.RenderFX.drawTownFireflies(ctx, worldW, worldH, simTime, 1 / 60, cycleVis.nightFactor + cycleVis.duskFactor * 0.25);
      }

      ctx.restore();
    }

    // Compact, offset, non-intrusive combat floating texts
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const ft of state.floatingTexts) {
      const ml = ft.maxLife || 0.68;
      const alpha = Math.max(0, Math.min(1, (ft.life / ml) * 1.75));
      const sz = ft.size || 11;
      ctx.globalAlpha = alpha * 0.94;
      ctx.font = `800 ${sz}px 'Segoe UI', Tahoma, monospace`;
      const rx = Math.round(ft.x);
      const ry = Math.round(ft.y);
      ctx.lineWidth = 2.4;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(7, 9, 14, 0.88)";
      ctx.strokeText(ft.text, rx, ry);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, rx, ry);
    }
    ctx.restore();

    ctx.restore();

    if (window.PixelFX) {
      if (window.PixelFX.setSceneState) {
        const curRoom = (state.area === "dungeon" && state.dungeon) ? state.dungeon.rooms.get(state.dungeon.currentKey) : null;
        const unopenedChest = curRoom && curRoom.chest && !curRoom.chest.opened ? curRoom.chest : null;
        window.PixelFX.setSceneState({
          enabled: (!window.RenderFX || window.RenderFX.enabled !== false) && !state.townInterior,
          area: state.area,
          townRoom: state.townRoom,
          simTime,
          roomOx: offsetX,
          roomOy: offsetY,
          roomW: worldW,
          roomH: worldH,
          portalX: state.townPortal ? state.townPortal.x : 720,
          portalY: state.townPortal ? state.townPortal.y : 490,
          chestX: unopenedChest ? unopenedChest.x : 0,
          chestY: unopenedChest ? unopenedChest.y : 0,
          cycle: cycleVis
        });
      }
      window.PixelFX.draw(ctx, VIEW_W, VIEW_H);
    }

    // Final Color Grading & soft cinematic vignette per biome & time-of-day (before crisp HUD/Minimap)
    if (window.RenderFX && window.RenderFX.enabled !== false) {
      const curBiomeId = (state.area === "dungeon" && state.dungeon && state.dungeon.biome) ? state.dungeon.biome.id : null;
      window.RenderFX.applyColorGrading(ctx, VIEW_W, VIEW_H, renderEnv, curBiomeId, cycleVis.phase);
    }

    // Minimap in dungeon OR town (rendered into dedicated non-overlapping HUD canvas when available)
    if (state.area === "dungeon" && state.dungeon) {
      renderMinimap();
      if (state.dungeon.level === 1 && !document.getElementById("hudTacticalTop")) {
        const curRoom = state.dungeon.rooms.get(state.dungeon.currentKey);
        renderTutorialBanner(getTutorialHint(state.dungeon, curRoom));
      }
    } else if (state.area === "town") {
      renderTownMinimap();
    }
  }

  function getTutorialHint(d, room) {
    if (!d || d.level !== 1 || !room) return null;
    if (d.floor === 3 || room.type === "boss") {
      return `BOSS (ANDAR ${d.floor}/${d.maxFloors || 3}): Derrote o chefe para liberar o baú de recompensa!`;
    }
    if (room.type === "treasure" && room.chest) {
      if (room.chest.lockedByKey) {
        return "BAÚ TRANCADO: Requer 1 Chave Dourada para abrir.";
      }
      return "BAÚ SURPRESA: Cuidado! 50% de chance de ser um Mímico.";
    }
    if (room.drops && room.drops.some((dr) => dr.type === "key")) {
      return "CHAVE DOURADA: Pegue a chave para abrir baús trancados.";
    }
    if (room.type === "stairs" && room.stairs) {
      return "ESCADA ▼: Desça ao próximo andar (no modo Auto, ele varre tudo antes).";
    }
    if (room.traps && room.traps.length > 0) {
      return "ARMADILHAS: Espere os espinhos recolherem para atravessar sem levar dano!";
    }
    if (d.floor === 2 && room.stairsUp) {
      return "ESCADA ▲: Você pode subir de volta ao andar anterior manualmente.";
    }
    if (d.floor === 1 && room.type === "start") {
      return "TUTORIAL 1/3: Aproxime-se dos monstros (eles só atacam no campo de visão). Use WASD/joystick.";
    }
    return null;
  }

  function renderTutorialBanner(hint) {
    if (!hint) return;
    ctx.save();
    const isNarrow = VIEW_W < 640;
    const safeLeft = isNarrow ? 12 : 258;
    const safeRight = isNarrow ? (VIEW_W - 12) : Math.max(420, VIEW_W - 192);
    const safeWidth = Math.max(180, safeRight - safeLeft);
    const padX = 10;
    const maxTextW = safeWidth - padX * 2;
    let fontSize = isNarrow ? 11 : 13;
    ctx.font = `bold ${fontSize}px monospace`;
    const wrapLines = (text) => {
      const words = text.split(" ");
      const out = [];
      let cur = "";
      for (const w of words) {
        const test = cur ? cur + " " + w : w;
        if (ctx.measureText(test).width <= maxTextW || !cur) {
          cur = test;
        } else {
          out.push(cur);
          cur = w;
        }
      }
      if (cur) out.push(cur);
      return out;
    };
    let lines = wrapLines(hint);
    if (lines.length > 2) {
      fontSize = 11;
      ctx.font = `bold ${fontSize}px monospace`;
      lines = wrapLines(hint);
    }
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const bw = Math.min(safeWidth, Math.ceil(maxLineW + padX * 2));
    const lineH = fontSize + 5;
    const bh = lines.length * lineH + 12;
    const bx = Math.round(safeLeft + (safeWidth - bw) / 2);
    const isLandscapeMobile = VIEW_H <= 460 && VIEW_W >= 560;
    const by = isNarrow ? 168 : (isLandscapeMobile ? 44 : 12);
    ctx.fillStyle = "rgba(20, 16, 28, 0.84)";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = "#fef3c7";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const textCenterX = bx + bw / 2;
    lines.forEach((line, i) => {
      ctx.fillText(line, textCenterX, by + 6 + lineH * i + lineH / 2 + 0.5);
    });
    ctx.restore();
  }

  function renderTownMinimap() {
    const mmEl = document.getElementById("minimapCanvas");
    const mctx = mmEl ? mmEl.getContext("2d") : ctx;
    const mw = mmEl ? mmEl.width : 164;
    const mh = mmEl ? mmEl.height : 104;
    const ox = mmEl ? 0 : (VIEW_W - 176);
    const oy = mmEl ? 0 : 12;

    mctx.save();
    if (mmEl) mctx.clearRect(0, 0, mw, mh);
    mctx.fillStyle = "rgba(15, 23, 42, 0.90)";
    mctx.fillRect(ox, oy, mw, mh);
    mctx.strokeStyle = "#475569";
    mctx.lineWidth = 1;
    mctx.strokeRect(ox + 0.5, oy + 0.5, mw - 1, mh - 1);

    const padX = 8, padY = 18;
    const mapW = mw - padX * 2;
    const mapH = mh - padY - 6;
    const sx = mapW / TOWN_W;
    const sy = mapH / TOWN_H;

    // Continuous town grass & roads
    mctx.fillStyle = "rgba(34, 84, 61, 0.55)";
    mctx.fillRect(ox + padX, oy + padY, mapW, mapH);
    mctx.fillStyle = "#64748b";
    // West-East avenue & North avenue
    mctx.fillRect(ox + padX + 96 * sx, oy + padY + 460 * sy, 1244 * sx, 100 * sy);
    mctx.fillRect(ox + padX + 660 * sx, oy + padY + 120 * sy, 120 * sx, 440 * sy);

    const zones = [
      { x: 480, y: 340, w: 480, h: 340, col: "rgba(124, 58, 237, 0.72)", label: "Praça" },
      { x: 60, y: 360, w: 360, h: 300, col: "rgba(202, 138, 4, 0.72)", label: "Treino" },
      { x: 500, y: 60, w: 440, h: 220, col: "rgba(5, 150, 105, 0.72)", label: "Lojas" },
      { x: 1020, y: 360, w: 360, h: 300, col: "rgba(220, 38, 38, 0.72)", label: "Forja" }
    ];
    mctx.font = "8.5px monospace";
    mctx.textAlign = "center";
    for (const z of zones) {
      const rx = ox + padX + z.x * sx;
      const ry = oy + padY + z.y * sy;
      const rw = z.w * sx;
      const rh = z.h * sy;
      mctx.fillStyle = z.col;
      mctx.fillRect(rx, ry, rw, rh);
      mctx.fillStyle = "#f8fafc";
      mctx.fillText(z.label, rx + rw / 2, ry + rh / 2 + 3);
    }

    // Pond & Portal
    mctx.fillStyle = "#38bdf8";
    mctx.fillRect(ox + padX + 840 * sx, oy + padY + 560 * sy, 114 * sx, 78 * sy);
    mctx.fillStyle = "#c084fc";
    mctx.beginPath();
    mctx.arc(ox + padX + state.townPortal.x * sx, oy + padY + state.townPortal.y * sy, 3, 0, Math.PI * 2);
    mctx.fill();

    // Real-time player dot
    mctx.fillStyle = "#ffffff";
    mctx.beginPath();
    mctx.arc(ox + padX + state.player.x * sx, oy + padY + state.player.y * sy, 3, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = "#0f172a";
    mctx.lineWidth = 1;
    mctx.stroke();

    mctx.fillStyle = "#cbd5e1";
    mctx.font = "bold 9.5px monospace";
    mctx.textAlign = "left";
    mctx.fillText("Mapa da Cidade", ox + 6, oy + 12);
    mctx.restore();
  }

  function drawCrispMapLabel(text, x, y, fillCol = "#fef3c7", fontSpec = "bold 14px 'Segoe UI', Tahoma, monospace") {
    ctx.save();
    ctx.font = fontSpec;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const rx = Math.round(x), ry = Math.round(y);
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(8, 10, 16, 0.92)";
    ctx.strokeText(text, rx, ry);
    ctx.fillStyle = fillCol;
    ctx.fillText(text, rx, ry);
    ctx.restore();
  }

  const _townFloorCache = new Map();
  function getTownFloorCanvas(tr, w, h) {
    const gfxKey = window.RenderFX ? window.RenderFX.gfxQuality : "high";
    const tsReady = !!(window.TileMap && window.TileMap.isTinySwordsReady && window.TileMap.isTinySwordsReady());
    const key = `town_world_v2_${w}x${h}|${gfxKey}|ts_${tsReady ? "1" : "0"}`;
    if (_townFloorCache.has(key)) return _townFloorCache.get(key);
    const T = window.TileMap.TILE;
    const cols = Math.ceil(w / T);
    const rows = Math.ceil(h / T);
    const grid = [];

    // Continuous Town grid: 0 = grass, 1 = yard/village lane, 2 = main plaza stone avenues
    for (let gy = 0; gy < rows; gy++) {
      const rowArr = [];
      for (let gx = 0; gx < cols; gx++) {
        const wx = gx * T + T * 0.5;
        const wy = gy * T + T * 0.5;
        let tileKind = 0;
        const pdx = Math.abs(wx - 720) / T;
        const pdy = Math.abs(wy - 500) / T;
        const isPlaza = (pdx <= 4.2 && pdy <= 3.2 && (pdx + pdy * 1.15) <= 5.8) ||
          (Math.abs(wx - 620) <= 72 && wy >= 530 && wy <= 645);
        const isNorthAve = Math.abs(wx - 720) <= 52 && wy >= 140 && wy <= 510;
        const isWestEastAve = Math.abs(wy - 510) <= 48 && wx >= 160 && wx <= 1280;
        const isTrainYard = wx >= 96 && wx <= 390 && wy >= 390 && wy <= 640;
        const isMarketYard = wx >= 510 && wx <= 930 && wy >= 120 && wy <= 265;
        const isForgeYard = wx >= 1060 && wx <= 1340 && wy >= 400 && wy <= 640;
        // Secondary village lanes connecting outer neighborhoods & pasture
        const isNwLane = (Math.abs(wx - 290) <= 28 && wy >= 220 && wy <= 510) || (Math.abs(wy - 220) <= 24 && wx >= 180 && wx <= 720);
        const isNeLane = (Math.abs(wx - 1150) <= 28 && wy >= 220 && wy <= 510) || (Math.abs(wy - 220) <= 24 && wx >= 720 && wx <= 1240);
        const isSwPastureLane = (Math.abs(wx - 340) <= 28 && wy >= 510 && wy <= 780) || (Math.abs(wy - 780) <= 24 && wx >= 160 && wx <= 1240);
        const isSeLane = (Math.abs(wx - 1180) <= 28 && wy >= 510 && wy <= 780);
        const isSouthPlazaLink = Math.abs(wx - 720) <= 32 && wy >= 510 && wy <= 780;

        if (isPlaza || isNorthAve || isWestEastAve) tileKind = 2;
        else if (isTrainYard || isMarketYard || isForgeYard || isNwLane || isNeLane || isSwPastureLane || isSeLane || isSouthPlazaLink) tileKind = 1;
        rowArr.push(tileKind);
      }
      grid.push(rowArr);
    }

    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    octx.imageSmoothingEnabled = false;

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const px = gx * T;
        const py = gy * T;
        const v = Math.floor(window.TileMap.hash(gx, gy) * 6);
        const k = grid[gy][gx];
        if (k === 2) {
          const tileC = tsReady ? window.TileMap.getTinySwordsPathTile(v, "plaza") : window.TileMap.getCobbleTile(v);
          octx.drawImage(tileC, px, py);
        } else if (k === 1) {
          const tileC = tsReady ? window.TileMap.getTinySwordsPathTile(v, "yard") : window.TileMap.getDirtTile(v);
          octx.drawImage(tileC, px, py);
        } else {
          const grassC = tsReady ? window.TileMap.getTinySwordsGrassTile(v) : window.TileMap.getGrassTile(v);
          octx.drawImage(grassC, px, py);
        }
      }
    }

    // Soft rounded grass-to-road transitions across all Town roads
    if (window.TileMap.drawAutotileTransitions) {
      const binGrid = grid.map((row) => row.map((c) => (c > 0 ? 1 : 0)));
      window.TileMap.drawAutotileTransitions(octx, binGrid, cols, rows, "dirt");
    }

    if (window.RenderFX && window.RenderFX.fbm2D) {
      for (let py = 0; py < h; py += 24) {
        for (let px = 0; px < w; px += 24) {
          const n = window.RenderFX.fbm2D(px * 0.02, py * 0.02, 101, 2);
          if (n > 0.65) {
            octx.fillStyle = "rgba(255, 248, 220, 0.04)";
            octx.fillRect(px, py, 24, 24);
          } else if (n < 0.33) {
            octx.fillStyle = "rgba(12, 20, 18, 0.05)";
            octx.fillRect(px, py, 24, 24);
          }
        }
      }
    }

    // Visual v2: sober terrain wash so hero, monsters & loot pop cleanly
    octx.fillStyle = "rgba(10, 14, 22, 0.14)";
    octx.fillRect(0, 0, w, h);

    if (tsReady && window.GameAssets && window.GameAssets.isReady && window.GameAssets.isReady()) {
      if (_townFloorCache.size > 6) _townFloorCache.clear();
      _townFloorCache.set(key, off);
    }
    return off;
  }

  function renderTown(w, h) {
    if (state.townInterior) {
      window.TileMap.drawTownInterior(ctx, state.townInterior, w, h, simTime);
      const roomTitle = state.townInterior === "forge" ? "INTERIOR DA FORJA" : state.townInterior === "alchemist" ? "LOJA DO ALQUIMISTA" : state.townInterior === "stylist" ? "ALFAIATE / ESTILISTA" : "LOJA DO MERCADOR";
      drawCrispMapLabel(roomTitle, w / 2, 32, "#fef08a", "bold 14px 'Segoe UI', Tahoma, monospace");
      drawCrispMapLabel("SAÍDA ↓", w / 2, h - 26, "#fde68a", "bold 12px 'Segoe UI', Tahoma, monospace");
      const interiorNpc = state.townInterior === "forge"
        ? { sprite: "npc5", scale: 1.35, x: Math.round(w / 2 - 42), y: 136, name: "Ferreiro [R]" }
        : state.townInterior === "alchemist"
          ? { sprite: "npc2", scale: 1.35, x: Math.round(w / 2), y: 110, name: "Alquimista [B]", stall: ["Alquimista [B]", "#7c3aed"] }
          : state.townInterior === "stylist"
            ? { sprite: "npc7", scale: 1.35, x: Math.round(w / 2), y: 110, name: "Alfaiate [K]", stall: ["Alfaiate [K]", "#ec4899"] }
            : { sprite: "npc3", scale: 1.35, x: Math.round(w / 2), y: 110, name: "Mercador [V]", stall: ["Mercador [V]", "#1d4ed8"] };
      if (interiorNpc.stall && window.TileMap.drawStall) {
        window.TileMap.drawStall(ctx, Math.round(w / 2), 92, interiorNpc.stall[0], interiorNpc.stall[1]);
      }
      if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, interiorNpc.x, interiorNpc.y + 10, 13, 4.5, 0.40, 3, 2);
      window.GameAssets.drawSprite(ctx, interiorNpc.sprite, "idle", simTime, interiorNpc.x, interiorNpc.y, interiorNpc.scale, interiorNpc.x > state.player.x, null);
      if (!interiorNpc.stall && state.townInterior !== "forge") {
        drawCrispMapLabel(interiorNpc.name, interiorNpc.x, interiorNpc.y + 24, "#fde68a", "bold 12px 'Segoe UI', Tahoma, monospace");
      }
      return;
    }

    const cycleNow = getDayCycleInfo();
    const lampGlowStrength = Math.min(1, (cycleNow.nightFactor || 0) + (cycleNow.duskFactor || 0) * 0.6 + 0.18);
    const pArt = window.ProceduralArt || window.TileMap;

    // 1. Baked Continuous Town Floor (1440x1020)
    ctx.drawImage(getTownFloorCanvas("world", w, h), 0, 0);

    // ===== ZONE 1: CENTRAL PLAZA + MEDIEVAL RIVER & BRIDGES =====
    window.TileMap.drawTownRiver(ctx, 866, 0, 84, h, simTime);
    window.TileMap.drawWoodBridge(ctx, 856, 194, 104, 52, true, false, simTime);
    window.TileMap.drawWoodBridge(ctx, 856, 462, 104, 96, true, false, simTime);
    window.TileMap.drawWoodBridge(ctx, 856, 754, 104, 52, true, false, simTime);
    window.TileMap.drawReeds(ctx, 852, 390, false);
    window.TileMap.drawReeds(ctx, 960, 630, true);
    window.TileMap.drawFence(ctx, 476, 676, 4);
    window.TileMap.drawFence(ctx, 690, 710, 3);

    pArt.drawStoneLowWall(ctx, 476, 336, 6, true, true);
    pArt.drawStoneLowWall(ctx, 774, 336, 6, true, true);
    window.TileMap.drawTinySwordsBuilding(ctx, "Tower", 644, 358, 44, "blue");
    window.TileMap.drawTinySwordsBuilding(ctx, "Tower", 796, 358, 44, "blue");
    window.TileMap.drawTinySwordsBuilding(ctx, "House1", 494, 616, 58, "blue");
    drawCrispMapLabel("ALFAIATE · ENTRAR ↑", 494, 632, "#f9a8d4", "bold 10.5px 'Segoe UI', Tahoma, monospace");
    window.TileMap.drawTorch(ctx, 668, 352, simTime);
    window.TileMap.drawTorch(ctx, 772, 352, simTime);

    window.TileMap.drawTinySwordsTreeCluster(ctx, 504, 408, 0, simTime);
    window.TileMap.drawTinySwordsStump(ctx, 552, 424, 0);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 818, 404, 1, simTime);
    window.TileMap.drawTinySwordsStump(ctx, 794, 426, 2);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 512, 650, 2, simTime);
    window.TileMap.drawTinySwordsStump(ctx, 558, 662, 1);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 764, 738, 0, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 796, 620, 1, simTime);
    window.TileMap.drawTinySwordsRock(ctx, 986, 566, 2);

    pArt.drawNoticeBoard(ctx, 566, 566);
    if (state.quests && Array.isArray(state.quests.items) && state.quests.items.some((q) => !q.claimed && q.progress >= q.target)) {
      const bob = Math.sin(simTime * 5) * 2.5;
      drawCrispMapLabel("!", 566, 534 + bob, "#fde047", "bold 16px 'Segoe UI', Tahoma, monospace");
    }
    pArt.drawPlazaFountain(ctx, 626, 606, simTime);
    pArt.drawWoodenBench(ctx, 572, 634);
    pArt.drawWoodenBench(ctx, 694, 614);

    pArt.drawIronLampPost(ctx, 602, 444, simTime, lampGlowStrength);
    pArt.drawIronLampPost(ctx, 838, 444, simTime, lampGlowStrength);
    pArt.drawIronLampPost(ctx, 602, 588, simTime, lampGlowStrength);
    pArt.drawIronLampPost(ctx, 780, 588, simTime, lampGlowStrength);

    window.TileMap.drawTinySwordsBushCluster(ctx, 548, 454, 0, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 814, 452, 1, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 680, 686, 2, simTime);
    window.TileMap.drawTinySwordsRock(ctx, 580, 446, 0);
    window.TileMap.drawTinySwordsRock(ctx, 792, 446, 1);

    // Direction signs on open avenues
    drawCrispMapLabel("← Treino", 460, 510, "#fef3c7", "bold 13px 'Segoe UI', Tahoma, monospace");
    drawCrispMapLabel("↑ Lojas", 720, 344, "#fef3c7", "bold 13px 'Segoe UI', Tahoma, monospace");
    drawCrispMapLabel("Forja →", 980, 510, "#fef3c7", "bold 13px 'Segoe UI', Tahoma, monospace");

    const px = state.townPortal.x, py = state.townPortal.y;
    if (pArt.drawPortalRunePedestal) pArt.drawPortalRunePedestal(ctx, px, py, simTime);
    if (!window.GameAssets.drawPortal(ctx, px, py, simTime)) {
      ctx.fillStyle = "#7c3aed";
      ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill();
    }
    drawCrispMapLabel("PORTAL MASMORRA", px, py - 46, "#f5f3ff", "bold 14.5px 'Segoe UI', Tahoma, monospace");
    drawCrispMapLabel(`Nível ${state.selectedLevel}`, px, py + 41, "#e9d5ff", "bold 12px 'Segoe UI', Tahoma, monospace");

    // ===== ZONE 2: WEST TRAINING GROUNDS =====
    window.TileMap.drawTinySwordsBuilding(ctx, "Archery", 175, 396, 78, "red");
    window.TileMap.drawTinySwordsBuilding(ctx, "Barracks", 305, 396, 78, "red");
    window.TileMap.drawTinySwordsTreeCluster(ctx, 58, 396, 0, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 412, 396, 1, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 58, 650, 2, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 412, 650, 0, simTime);
    window.TileMap.drawTinySwordsStump(ctx, 106, 424, 1);
    window.TileMap.drawTinySwordsProp(ctx, "Wood Resource", 136, 634, 28);
    window.TileMap.drawTinySwordsStump(ctx, 374, 424, 3);
    window.TileMap.drawTinySwordsBushCluster(ctx, 114, 400, 0, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 366, 400, 1, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 358, 634, 2, simTime);
    window.TileMap.drawTinySwordsRock(ctx, 118, 626, 0);
    window.TileMap.drawTinySwordsRock(ctx, 144, 634, 1);
    drawCrispMapLabel("CAMPO DE TREINAMENTO", 240, 344, "#fef08a", "bold 14.5px 'Segoe UI', Tahoma, monospace");

    for (const m of state.trainMobs) {
      if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, m.x, m.y + 11, 15, 5.5, 0.42, 3, 2);
      if (m.windupTimer > 0 && m.kind === "melee") {
        ctx.save();
        ctx.fillStyle = "rgba(249, 115, 22, 0.07)";
        ctx.strokeStyle = "rgba(251, 146, 60, 0.52)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.arc(m.x, m.y, m.coneRange, m.coneAngle - m.coneHalfAngle, m.coneAngle + m.coneHalfAngle);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      const mFlash = m.hurtTimer > 0.08 ? "hitflash" : null;
      const mShakeX = m.hurtTimer > 0 ? Math.sin(simTime * 55) * 2.2 * (m.hurtDir || 1) : 0;
      const mTilt = m.hurtTimer > 0 ? Math.sin(simTime * 42) * 0.1 * (m.hurtDir || 1) : 0;
      window.GameAssets.drawSprite(ctx, m.sprite, m.anim || "idle", m.animClock || simTime, m.x + mShakeX, m.y, m.scale, m.flipX, mFlash, mTilt);
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.fillRect(Math.round(m.x - 18), Math.round(m.y - 36), 36, 5);
      ctx.fillStyle = m.kind === "melee" ? "#34d399" : "#a78bfa";
      ctx.fillRect(Math.round(m.x - 17), Math.round(m.y - 35), 34, 3);
      ctx.restore();
      drawCrispMapLabel(`${m.name} (∞)`, m.x, m.y + 26, m.kind === "melee" ? "#a7f3d0" : "#ddd6fe", "bold 12px 'Segoe UI', Tahoma, monospace");
    }

    // ===== ZONE 3: NORTH MARKET =====
    window.TileMap.drawTinySwordsBuilding(ctx, "House2", 605, 118, 74, "purple");
    window.TileMap.drawTinySwordsBuilding(ctx, "House3", 835, 118, 74, "yellow");
    window.TileMap.drawTinySwordsBuilding(ctx, "House1", 494, 152, 58, "blue");
    window.TileMap.drawTinySwordsBuilding(ctx, "House1", 996, 152, 58, "yellow");
    window.TileMap.drawTinySwordsProp(ctx, "Gold_Resource", 850, 134, 34);
    window.TileMap.drawTinySwordsProp(ctx, "Gold Stone 1", 548, 134, 34);
    window.TileMap.drawTinySwordsProp(ctx, "Gold Stone 4", 850, 212, 32);
    window.TileMap.drawTinySwordsProp(ctx, "Wood Resource", 720, 116, 30);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 496, 86, 0, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 996, 86, 1, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 496, 286, 1, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 996, 286, 0, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 546, 168, 0, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 850, 168, 1, simTime);
    window.TileMap.drawTinySwordsRock(ctx, 574, 276, 2);
    window.TileMap.drawTinySwordsRock(ctx, 828, 276, 3);
    pArt.drawIronLampPost(ctx, 674, 288, simTime, lampGlowStrength);
    pArt.drawIronLampPost(ctx, 766, 288, simTime, lampGlowStrength);
    drawCrispMapLabel("MERCADO DA CIDADE", 720, 48, "#fef08a", "bold 14.5px 'Segoe UI', Tahoma, monospace");
    drawCrispMapLabel("ALQUIMISTA · ENTRAR ↑", 605, 136, "#bbf7d0", "bold 11px 'Segoe UI', Tahoma, monospace");
    drawCrispMapLabel("MERCADOR · ENTRAR ↑", 835, 136, "#bbf7d0", "bold 11px 'Segoe UI', Tahoma, monospace");

    // ===== ZONE 4: EAST FORGE =====
    window.TileMap.drawTinySwordsBuilding(ctx, "Barracks", 1200, 412, 86, "black");
    window.TileMap.drawTinySwordsBuilding(ctx, "Tower", 1320, 416, 46, "black");
    window.TileMap.drawTinySwordsProp(ctx, "Gold Stone 2", 1272, 438, 34);
    window.TileMap.drawTinySwordsProp(ctx, "Gold Stone 4", 1110, 438, 32);
    window.TileMap.drawTinySwordsStump(ctx, 1056, 434, 0);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 1028, 404, 2, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 1372, 404, 0, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 1028, 650, 1, simTime);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 1372, 650, 2, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 1286, 500, 0, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 1056, 414, 1, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 1342, 636, 2, simTime);
    window.TileMap.drawTinySwordsRock(ctx, 1306, 514, 0);
    window.TileMap.drawTinySwordsRock(ctx, 1062, 618, 2);
    window.TileMap.drawCampfire(ctx, 1122, 518, simTime);
    window.TileMap.drawTinySwordsFire(ctx, 1122, 514, simTime, 0);
    drawCrispMapLabel("FORJA · ENTRAR ↑", 1200, 424, "#bbf7d0", "bold 11px 'Segoe UI', Tahoma, monospace");
    drawCrispMapLabel("FORJA DO FERREIRO", 1200, 344, "#fef08a", "bold 14.5px 'Segoe UI', Tahoma, monospace");

    // ===== OUTER VILLAGE QUARTERS, COTTAGES & SHEPHERD PASTURE =====
    // Northwest Quarter (Cottages + Lumber)
    window.TileMap.drawTinySwordsBuilding(ctx, "House1", 190, 178, 64, "blue");
    window.TileMap.drawTinySwordsBuilding(ctx, "House2", 340, 178, 64, "purple");
    window.TileMap.drawTinySwordsProp(ctx, "Wood Resource", 265, 198, 28);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 110, 160, 0, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 250, 252, 0, simTime);

    // Northeast Quarter (Cottages + Gold Stones)
    window.TileMap.drawTinySwordsBuilding(ctx, "House3", 1100, 178, 64, "yellow");
    window.TileMap.drawTinySwordsBuilding(ctx, "House1", 1250, 178, 64, "red");
    window.TileMap.drawTinySwordsProp(ctx, "Gold Stone 1", 1175, 198, 32);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 1340, 160, 1, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 1210, 252, 1, simTime);

    // Southwest Pastoral Meadow (Shepherd NPC + Flock of Sheep + Cottages)
    window.TileMap.drawTinySwordsBuilding(ctx, "House2", 148, 760, 64, "blue");
    window.TileMap.drawTinySwordsBuilding(ctx, "House3", 232, 748, 62, "yellow");
    window.TileMap.drawTinySwordsSheep(ctx, 310, 754, simTime, false, true);
    window.TileMap.drawTinySwordsSheep(ctx, 386, 746, simTime + 0.8, true, true);
    window.TileMap.drawTinySwordsSheep(ctx, 342, 816, simTime + 1.5, false, false);
    window.TileMap.drawTinySwordsSheep(ctx, 424, 796, simTime + 2.1, true, true);
    window.TileMap.drawTinySwordsSheep(ctx, 284, 826, simTime + 0.4, false, true);
    window.TileMap.drawTinySwordsSheep(ctx, 268, 768, simTime + 1.1, false, true);
    window.TileMap.drawTinySwordsSheep(ctx, 362, 782, simTime + 1.9, true, false);
    window.TileMap.drawTinySwordsSheep(ctx, 414, 832, simTime + 0.6, false, true);
    window.TileMap.drawTinySwordsTreeCluster(ctx, 120, 860, 2, simTime);
    window.TileMap.drawTinySwordsBushCluster(ctx, 468, 820, 2, simTime);

    // South Promenade & Southeast Quarter
    window.TileMap.drawTinySwordsBuilding(ctx, "House3", 630, 836, 64, "blue");
    window.TileMap.drawTinySwordsBuilding(ctx, "House1", 810, 836, 64, "yellow");
    window.TileMap.drawTinySwordsBuilding(ctx, "House1", 1110, 760, 64, "purple");
    window.TileMap.drawTinySwordsBuilding(ctx, "House2", 1260, 760, 64, "yellow");
    window.TileMap.drawTinySwordsBuilding(ctx, "Tower", 1340, 820, 44, "blue");
    const outerGroves = [
      [540, 860, 0], [1010, 860, 1], [1070, 860, 2], [1200, 870, 0]
    ];
    for (const [gx, gy, gv] of outerGroves) {
      window.TileMap.drawTinySwordsTreeCluster(ctx, gx, gy, gv, simTime);
      window.TileMap.drawTinySwordsBushCluster(ctx, gx + 44, gy + 20, gv + 1, simTime);
      window.TileMap.drawTinySwordsStump(ctx, gx - 38, gy + 24, gv);
      window.TileMap.drawTinySwordsRock(ctx, gx + 20, gy + 38, gv);
    }

    // CraftPix Town Enrichment (trees, bushes, rocks, forest-objects, ruins)
    if (window.TileMap.drawCraftpixProp) {
      const cpTownProps = [
        ["trees", 0, 86, 260, 88], ["trees", 8, 1356, 260, 88],
        ["trees", 6, 446, 740, 84], ["trees", 9, 1004, 748, 84],
        ["bushes", 3, 472, 472, 34], ["bushes", 5, 982, 472, 34],
        ["bushes", 6, 676, 742, 34], ["bushes", 8, 1026, 704, 34],
        ["forestObjects", 0, 466, 702, 28], ["forestObjects", 2, 1036, 476, 28],
        ["rocks", 0, 804, 706, 30], ["rocks", 1, 1018, 692, 30],
        ["ruins", 0, 148, 860, 44], ["ruins", 4, 1280, 860, 44]
      ];
      for (const [pk, idx, pxPos, pyPos, sz] of cpTownProps) {
        window.TileMap.drawCraftpixProp(ctx, pk, idx, pxPos, pyPos, sz);
      }
    }

    // Draw outdoor Town NPCs (Alchemist, Merchant and Blacksmith stay inside their shops!)
    let nearestNpc = null;
    let nearestDist = 78;
    for (const npc of state.npcs) {
      if (npc.id === "n_potion" || npc.id === "n_sell" || npc.id === "n_smith") continue;
      if (window.RenderFX) {
        window.RenderFX.drawSoftShadow(ctx, npc.x, npc.y + 10, 13, 4.5, 0.40, 3, 2);
      }
      window.GameAssets.drawSprite(ctx, npc.sprite, "idle", simTime, npc.x, npc.y, npc.scale, npc.x > state.player.x, null);
      drawCrispMapLabel(npc.name, npc.x, npc.y + 21, "#fde68a", "bold 12px 'Segoe UI', Tahoma, monospace");

      const d = Math.hypot(state.player.x - npc.x, state.player.y - npc.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearestNpc = npc;
      }
    }
    if (nearestNpc) {
      ctx.save();
      const padX = 8;
      const padY = 4;
      const maxBoxW = Math.min(248, w - 24);
      const maxTextW = maxBoxW - padX * 2;
      const fontSize = 11.5;
      const lineH = 14;
      ctx.font = `600 ${fontSize}px 'Segoe UI', Tahoma, sans-serif`;

      const words = nearestNpc.tip.split(" ");
      const lines = [];
      let cur = "";
      for (const word of words) {
        const test = cur ? cur + " " + word : word;
        if (ctx.measureText(test).width <= maxTextW || !cur) {
          cur = test;
        } else {
          lines.push(cur);
          cur = word;
        }
      }
      if (cur) lines.push(cur);

      const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const bw = Math.min(maxBoxW, Math.ceil(maxLineW + padX * 2));
      const bh = lines.length * lineH + padY * 2;
      const bx = Math.max(10, Math.min(w - bw - 10, Math.round(nearestNpc.x - bw / 2)));
      let by = Math.round(nearestNpc.y - 30 - bh);
      if (by < 10) by = Math.round(nearestNpc.y + 30);
      by = Math.max(10, Math.min(h - bh - 44, by));

      ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.88)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const textCenterX = bx + bw / 2;
      lines.forEach((line, i) => {
        ctx.fillText(line, textCenterX, by + padY + lineH * i + lineH / 2);
      });
      ctx.restore();
    }
  }

  const biomeNoiseCache = new Map();

  function getBiomeOverlayCanvas(d, room, w, h, T) {
    const biome = d.biome || (window.DungeonGen.getBiomeForLevel ? window.DungeonGen.getBiomeForLevel(d.level) : null);
    if (!biome || !window.DungeonGen.fbm2D) return null;
    const cacheKey = `${d.seed}|${d.floor}|${room.gx},${room.gy}|${biome.id}`;
    if (biomeNoiseCache.has(cacheKey)) {
      return biomeNoiseCache.get(cacheKey);
    }
    if (biomeNoiseCache.size > 48) {
      biomeNoiseCache.clear();
    }
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    const step = 12;
    const seed = (d.seed || 1) + room.gx * 977 + room.gy * 1999;

    for (let py = T * 2; py < h - T; py += step) {
      for (let px = T; px < w - T; px += step) {
        const n = window.DungeonGen.fbm2D(px * 0.022, py * 0.022, seed, 2);
        if (n > 0.62) {
          octx.fillStyle = biome.patchColor || "rgba(255,255,255,0.08)";
          octx.fillRect(px, py, step, step);
        } else if (n < 0.34) {
          octx.fillStyle = biome.patchColor2 || "rgba(0,0,0,0.14)";
          octx.fillRect(px, py, step, step);
        }
      }
    }
    // Subtle rune / crack / ember highlights on peak noise tiles
    if (biome.accent) {
      octx.fillStyle = biome.accent;
      octx.globalAlpha = biome.id === "arcane" || biome.id === "magma" || biome.id === "frost" ? 0.16 : 0.10;
      for (let py = T * 2 + 4; py < h - T - 4; py += step * 2) {
        for (let px = T + 4; px < w - T - 4; px += step * 2) {
          const n2 = window.DungeonGen.fbm2D(px * 0.045, py * 0.045, seed + 511, 2);
          if (n2 > 0.72) {
            octx.fillRect(px, py, 4, 4);
          }
        }
      }
      octx.globalAlpha = 1;
    }

    biomeNoiseCache.set(cacheKey, off);
    return off;
  }

  function getDungeonFloorCanvas(d) {
    const tsReady = !!(window.TileMap && window.TileMap.isTinySwordsReady && window.TileMap.isTinySwordsReady());
    const biome = d.biome || (window.DungeonGen.getBiomeForLevel ? window.DungeonGen.getBiomeForLevel(d.level) : null);
    const bId = biome ? biome.id : "crypt";
    const key = `${d.seed}|${d.level}|${d.floor}|${d.worldW}x${d.worldH}|${bId}|ts_${tsReady ? 1 : 0}`;
    if (_dungeonFloorCache.key === key && _dungeonFloorCache.canvas) {
      return _dungeonFloorCache.canvas;
    }
    const T = d.tileSize || 32;
    const cols = d.tileCols || Math.ceil(d.worldW / T);
    const rows = d.tileRows || Math.ceil(d.worldH / T);
    const grid = d.tileGrid;

    const off = document.createElement("canvas");
    off.width = d.worldW;
    off.height = d.worldH;
    const octx = off.getContext("2d");
    octx.imageSmoothingEnabled = false;
    octx.fillStyle = "#0b0e14";
    octx.fillRect(0, 0, off.width, off.height);

    const findRoomThemeAt = (wx, wy) => {
      for (const r of d.rooms.values()) {
        if (wx >= r.wx && wx <= r.wx + d.roomW && wy >= r.wy && wy <= r.wy + d.roomH) {
          return r.type === "boss" ? "boss" : r.type === "chest" ? "chest" : "normal";
        }
      }
      return "normal";
    };

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const px = gx * T;
        const py = gy * T;
        const v = Math.floor(window.TileMap.hash(gx + 13, gy + 29) * 16);
        const isWalk = grid && grid[gy] && grid[gy][gx] === 1;
        if (isWalk) {
          const theme = findRoomThemeAt(px + T * 0.5, py + T * 0.5);
          octx.drawImage(window.TileMap.getDungeonFloorTile(v, theme, bId), px, py);
        } else if (grid) {
          const n = gy > 0 && grid[gy - 1][gx] === 1;
          const s = gy < rows - 1 && grid[gy + 1][gx] === 1;
          const w = gx > 0 && grid[gy][gx - 1] === 1;
          const e = gx < cols - 1 && grid[gy][gx + 1] === 1;
          const nw = gy > 0 && gx > 0 && grid[gy - 1][gx - 1] === 1;
          const ne = gy > 0 && gx < cols - 1 && grid[gy - 1][gx + 1] === 1;
          const sw = gy < rows - 1 && gx > 0 && grid[gy + 1][gx - 1] === 1;
          const se = gy < rows - 1 && gx < cols - 1 && grid[gy + 1][gx + 1] === 1;
          let pos = null;
          if (s) pos = "front";
          else if (n && w) pos = "br";
          else if (n && e) pos = "bl";
          else if (n) pos = "b";
          else if (w) pos = "r";
          else if (e) pos = "l";
          else if (se) pos = "tl";
          else if (sw) pos = "tr";
          else if (ne) pos = "bl";
          else if (nw) pos = "br";
          if (pos) {
            octx.drawImage(window.TileMap.getDungeonWallTile(pos, "normal", v, bId), px, py);
          }
        }
      }
    }

    if (biome && window.DungeonGen && window.DungeonGen.fbm2D) {
      const step = 16;
      const seed = (d.seed || 1) + d.floor * 313;
      for (let py = 0; py < off.height; py += step) {
        const gy = Math.floor(py / T);
        for (let px = 0; px < off.width; px += step) {
          const gx = Math.floor(px / T);
          if (!grid || !grid[gy] || grid[gy][gx] !== 1) continue;
          const n = window.DungeonGen.fbm2D(px * 0.022, py * 0.022, seed, 2);
          if (n > 0.62) {
            octx.fillStyle = biome.patchColor || "rgba(255,255,255,0.08)";
            octx.fillRect(px, py, step, step);
          } else if (n < 0.34) {
            octx.fillStyle = biome.patchColor2 || "rgba(0,0,0,0.14)";
            octx.fillRect(px, py, step, step);
          }
        }
      }
    }

    if (biome && biome.tint) {
      octx.fillStyle = biome.tint;
      octx.fillRect(0, 0, off.width, off.height);
    }
    // Visual v2: sober dungeon ground wash for crisp entity readability
    octx.fillStyle = "rgba(8, 10, 16, 0.14)";
    octx.fillRect(0, 0, off.width, off.height);

    if (tsReady && window.GameAssets && window.GameAssets.isReady && window.GameAssets.isReady()) {
      _dungeonFloorCache.key = key;
      _dungeonFloorCache.canvas = off;
    }
    return off;
  }

  function renderDungeonRoom(w, h) {
    const d = state.dungeon;
    const biome = d.biome || (window.DungeonGen.getBiomeForLevel ? window.DungeonGen.getBiomeForLevel(d.level) : null);
    const T = window.TileMap.TILE;
    const bId = biome ? biome.id : "crypt";

    // 1. Baked Continuous Floor + Walls + Corridors
    ctx.drawImage(getDungeonFloorCanvas(d), 0, 0);

    // 1b. Wooden/Stone Bridges connecting rooms in water/chasm biomes
    if ((bId === "flooded" || bId === "swamp" || bId === "ruins") && Array.isArray(d.corridors) && window.TileMap.drawWoodBridge) {
      for (const c of d.corridors) {
        window.TileMap.drawWoodBridge(ctx, c.x, c.y, c.w, c.h, c.dir === "h", bId === "flooded" || bId === "swamp", simTime);
      }
    }

    // 2. Visible Rooms Decor, Props, Torches, Traps, Stairs, Chests & Drops
    for (const room of d.rooms.values()) {
      const rw = room.w || d.roomW;
      const rh = room.h || d.roomH;
      if (room.wx + rw < camera.x - 90 || room.wx > camera.x + VIEW_W + 90 || room.wy + rh < camera.y - 90 || room.wy > camera.y + VIEW_H + 90) {
        continue;
      }
      const roomSeed = room.gx * 73 + room.gy * 137;
      ctx.save();
      ctx.translate(room.wx, room.wy);

      const clearCorridorProp = (px, py) => {
        if (room.doors && room.doors.n && Math.abs(px - rw / 2) < 58 && py < 62) return false;
        if (room.doors && room.doors.s && Math.abs(px - rw / 2) < 58 && py > rh - 62) return false;
        if (room.doors && room.doors.w && px < 62 && Math.abs(py - rh / 2) < 56) return false;
        if (room.doors && room.doors.e && px > rw - 62 && Math.abs(py - rh / 2) < 56) return false;
        return true;
      };
      if (window.TileMap.hash(roomSeed, 1) > 0.3 && clearCorridorProp(T + 2, T * 2 + 2)) window.TileMap.drawDungeonProp(ctx, "cobweb", T + 2, T * 2 + 2, simTime);
      if (window.TileMap.hash(roomSeed, 2) > 0.35 && clearCorridorProp(84, rh - 56)) window.TileMap.drawDungeonProp(ctx, "skull", 84, rh - 56, simTime);
      if (window.TileMap.hash(roomSeed, 3) > 0.3 && clearCorridorProp(rw - 84, rh - 56)) window.TileMap.drawDungeonProp(ctx, "bones", rw - 84, rh - 56, simTime);
      if (window.TileMap.hash(roomSeed, 4) > 0.3 && clearCorridorProp(rw - 76, 92)) window.TileMap.drawDungeonProp(ctx, "rubble", rw - 76, 92, simTime);
      if (clearCorridorProp(rw / 2 - 105, 42)) window.TileMap.drawDungeonProp(ctx, "shackle", rw / 2 - 105, 42, simTime);
      if (clearCorridorProp(rw / 2 + 105, 42)) window.TileMap.drawDungeonProp(ctx, "shackle", rw / 2 + 105, 42, simTime);
      if (room.type === "boss" || room.type === "chest" || room.type === "treasure") {
        window.TileMap.drawDungeonProp(ctx, "candle", rw / 2 - 70, 74, simTime);
        window.TileMap.drawDungeonProp(ctx, "candle", rw / 2 + 70, 74, simTime);
      }

      if (window.TileMap.drawBiomeDecor) {
        window.TileMap.drawBiomeDecor(ctx, bId, rw, rh, roomSeed, simTime);
      }

      window.TileMap.drawTorch(ctx, 110, 22, simTime);
      window.TileMap.drawTorch(ctx, rw - 110, 22, simTime);
      const bannerIdx = room.type === "boss" ? 0 : room.type === "chest" ? 2 : 1;
      window.TileMap.drawDungeonBanner(ctx, 155, 14, bannerIdx, simTime);
      window.TileMap.drawDungeonBanner(ctx, rw - 155, 14, bannerIdx, simTime);
      ctx.restore();

      // Traps, Stairs, Chest & Drops (already in world coordinates)
      if (room.traps) {
        for (const tr of room.traps) {
          const active = Math.sin(simTime * 2.2 + tr.phase) > 0.25;
          window.TileMap.drawTrap(ctx, tr.x, tr.y, active);
        }
      }

      if (room.type === "stairs" && room.stairs) {
        window.TileMap.drawStairs(ctx, room.stairs.x, room.stairs.y, false, room.cleared, simTime);
        ctx.fillStyle = room.cleared ? "#34d399" : "#94a3b8";
        ctx.font = "bold 15px monospace";
        ctx.textAlign = "center";
        ctx.fillText(room.cleared ? `▲ DESCER A${d.floor + 1}` : "DERROTE OS GUARDAS", room.stairs.x, room.stairs.y - 26);
      }

      if (room.stairsUp && d.floor > 1) {
        window.TileMap.drawStairs(ctx, room.stairsUp.x, room.stairsUp.y, true, true, simTime);
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 15px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`▲ ANDAR ${d.floor - 1}`, room.stairsUp.x, room.stairsUp.y - 26);
      }

      if ((room.type === "chest" || room.type === "treasure" || (room.type === "boss" && d.bossDefeated)) && room.chest && !(room.type === "treasure" && room.chest.opened && room.chest.isMimic)) {
        const ch = room.chest;
        window.TileMap.drawDungeonChest(ctx, ch.x, ch.y, ch.opened, room.type === "treasure", simTime);
        ctx.fillStyle = room.type === "treasure" ? (ch.lockedByKey ? "#fbbf24" : "#67e8f9") : "#fde047";
        ctx.font = "bold 18px monospace";
        ctx.textAlign = "center";
        const lbl = ch.opened
          ? "BAÚ ABERTO"
          : ch.lockedByKey
          ? "BAÚ TRANCADO (1 CHAVE)"
          : room.type === "treasure"
          ? "BAÚ SURPRESA (MÍMICO 50%?)"
          : "BAÚ DO BOSS (ÚNICO?)";
        ctx.fillText(lbl, ch.x, ch.y - 24);
      }

      if (room.drops) {
        for (const dr of room.drops) {
          if (dr.type === "gold") {
            window.GameAssets.drawItemIcon(ctx, 7, 32, dr.x - 10, dr.y - 10, 20);
          } else if (dr.type === "key") {
            window.TileMap.drawKey(ctx, dr.x, dr.y, simTime);
          } else if (dr.type === "item") {
            if (dr.item.rarity === "unique") {
              ctx.fillStyle = "rgba(245, 158, 11, 0.35)";
              ctx.beginPath(); ctx.arc(dr.x, dr.y, 16, 0, Math.PI * 2); ctx.fill();
            } else if (dr.item.rarity === "epic") {
              ctx.fillStyle = "rgba(168, 85, 247, 0.32)";
              ctx.beginPath(); ctx.arc(dr.x, dr.y, 15, 0, Math.PI * 2); ctx.fill();
            }
            window.GameAssets.drawItemIcon(ctx, dr.item.col, dr.item.row, dr.x - 12, dr.y - 12, 24, dr.item.sheet, dr.item.iconSrc);
          } else if (dr.type === "gem") {
            const info = window.GemSystem && window.GemSystem.getElementInfo(dr.element);
            const col = info ? info.color : "#fde047";
            const pulse = 1 + Math.sin(simTime * 5) * 0.14;
            ctx.save();
            ctx.translate(dr.x, dr.y - 2 + Math.sin(simTime * 4) * 2);
            ctx.fillStyle = col;
            ctx.globalAlpha = 0.28;
            ctx.beginPath(); ctx.arc(0, 0, 12 * pulse, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
            ctx.beginPath();
            ctx.moveTo(0, -8); ctx.lineTo(7, 0); ctx.lineTo(0, 8); ctx.lineTo(-7, 0);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    // 3. Boss Chest Corridor Gate (locked until bossDefeated)
    if (!d.bossDefeated && d.bossGates && d.bossGates.length > 0) {
      for (const g of d.bossGates) {
        ctx.save();
        ctx.fillStyle = "rgba(127, 29, 29, 0.52)";
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = 2;
        ctx.strokeRect(g.x + 1, g.y + 1, g.w - 2, g.h - 2);
        drawCrispMapLabel("🔒 DERROTE O BOSS", g.x + g.w / 2, g.y + g.h / 2, "#fecaca", "bold 12px monospace");
        ctx.restore();
      }
    }

    // 4. Monsters across the floor (culled to camera viewport)
    const elConeColors = {
      fire: { stroke: "rgba(249, 115, 22, 0.55)", base: "rgba(249, 115, 22, 0.04)", prog: "rgba(251, 146, 60, 0.10)", hex: "#f97316" },
      water: { stroke: "rgba(56, 189, 248, 0.55)", base: "rgba(56, 189, 248, 0.04)", prog: "rgba(56, 189, 248, 0.10)", hex: "#38bdf8" },
      earth: { stroke: "rgba(163, 230, 53, 0.52)", base: "rgba(163, 230, 53, 0.035)", prog: "rgba(163, 230, 53, 0.09)", hex: "#a3e635" },
      air: { stroke: "rgba(216, 180, 254, 0.55)", base: "rgba(192, 132, 252, 0.04)", prog: "rgba(216, 180, 254, 0.10)", hex: "#e2e8f0" }
    };
    for (const m of getAllFloorMonsters(d)) {
      if (m.x < camera.x - 140 || m.x > camera.x + VIEW_W + 140 || m.y < camera.y - 140 || m.y > camera.y + VIEW_H + 140) continue;
      const mEl = elConeColors[m.element] || elConeColors.earth;
      if (!m.dead) {
        if (m.windupTimer > 0) {
          const wMax = m.windupMax || (m.isBoss ? 0.68 : 0.52);
          const prog = Math.max(0.08, Math.min(1, 1 - (m.windupTimer / wMax)));
          if (m.atkPattern === "aoe_nova" || m.atkPattern === "targeted_aoe") {
            const cx = m.atkPattern === "targeted_aoe" && m.aoeTarget ? m.aoeTarget.x : m.x;
            const cy = m.atkPattern === "targeted_aoe" && m.aoeTarget ? m.aoeTarget.y : m.y;
            const rad = m.atkPattern === "targeted_aoe" ? 78 : (m.aoeRadius || 122);
            ctx.save();
            ctx.fillStyle = mEl.base;
            ctx.strokeStyle = mEl.stroke;
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.arc(cx, cy, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = mEl.prog;
            ctx.beginPath();
            ctx.arc(cx, cy, rad * prog, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (m.atkPattern === "omni_burst") {
            ctx.save();
            ctx.strokeStyle = mEl.stroke;
            ctx.lineWidth = 1.2;
            const baseRot = ((m._elIdx || 0) % 2) * (Math.PI / 8);
            for (let k = 0; k < 8; k++) {
              const a = baseRot + k * (Math.PI / 4);
              ctx.beginPath();
              ctx.moveTo(m.x, m.y);
              ctx.lineTo(m.x + Math.cos(a) * (42 * prog), m.y + Math.sin(a) * (42 * prog));
              ctx.stroke();
            }
            ctx.restore();
          } else {
            const coneAng = typeof m.atkAngle === "number" ? m.atkAngle : 0;
            const coneHalf = m.coneHalfAngle || (m.isMilestoneBoss ? 0.72 : m.isBoss ? 0.58 : 0.50);
            const coneR = m.atkPattern === "ranged" ? Math.min(m.range || 165, 72) : (m.isMilestoneBoss ? 118 : m.range + 12);

            ctx.save();
            ctx.fillStyle = mEl.base;
            ctx.strokeStyle = mEl.stroke;
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.arc(m.x, m.y, coneR, coneAng - coneHalf, coneAng + coneHalf);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.fillStyle = mEl.prog;
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.arc(m.x, m.y, coneR * prog, coneAng - coneHalf, coneAng + coneHalf);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
          if (window.RenderFX) {
            window.RenderFX.drawSoftShadow(ctx, m.x, m.y + 12, m.isBoss ? 24 : 15, m.isBoss ? 8.5 : 5.5, 0.44, 4, 2);
          } else {
            ctx.fillStyle = "rgba(0,0,0,0.42)";
            ctx.beginPath();
            ctx.ellipse(m.x, m.y + 12, m.isBoss ? 22 : 14, m.isBoss ? 8 : 5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
      }
      // 1-2 frame pure-white pixel Hit-Flash + recoil tilt/shake on impact
      const hurtMax = m.hurtMax || 0.14;
      const hurtProg = m.hurtTimer > 0 ? (m.hurtTimer / hurtMax) : 0;
      const tint = m.hurtTimer > 0.075 ? "hitflash" : null;
      const recoilX = hurtProg > 0 ? Math.sin(hurtProg * Math.PI * 2) * 3.2 * (m.hurtDir || 1) : 0;
      const recoilTilt = hurtProg > 0 ? Math.sin(hurtProg * Math.PI * 2) * 0.14 * (m.hurtDir || 1) : 0;
      const lungeAng = typeof m.atkAngle === "number" ? m.atkAngle : (m.flipX ? Math.PI : 0);
      const lungeAmt = m.windupTimer > 0 && m.windupTimer < 0.16 && m.atkPattern !== "ranged" ? 6 : 0;
      const lungeX = Math.cos(lungeAng) * lungeAmt + recoilX;
      const lungeY = Math.sin(lungeAng) * lungeAmt;
      const animClock = m.anim === "attack" ? m.animTimer : simTime;
      window.GameAssets.drawSprite(ctx, m.sprite, m.anim, animClock, m.x + lungeX, m.y + lungeY, m.scale, m.flipX, tint, recoilTilt);
      if (!m.dead) {
        const bw = m.isMilestoneBoss ? 108 : m.isBoss ? 72 : 40;
        const bh = m.isMilestoneBoss ? 9 : 6;
        const barY = m.y - (m.isMilestoneBoss ? 68 : m.isBoss ? 54 : 38);
        const pct = Math.max(0, m.hp / m.maxHp);
        ctx.fillStyle = "#111827";
        ctx.fillRect(m.x - bw / 2, barY, bw, bh);
        ctx.fillStyle = m.isBoss ? "#f59e0b" : "#ef4444";
        ctx.fillRect(m.x - bw / 2, barY, bw * pct, bh);
        // Elemental diamond indicator on left of HP bar + bow/orb dot if ranged
        ctx.fillStyle = mEl.hex;
        ctx.beginPath();
        const dx0 = m.x - bw / 2 - 6, dy0 = barY + bh / 2;
        ctx.moveTo(dx0, dy0 - 4); ctx.lineTo(dx0 + 4, dy0); ctx.lineTo(dx0, dy0 + 4); ctx.lineTo(dx0 - 4, dy0);
        ctx.closePath(); ctx.fill();
        if (m.attackMode === "ranged") {
          ctx.strokeStyle = "#f8fafc";
          ctx.lineWidth = 1;
          ctx.strokeRect(m.x + bw / 2 + 3, barY + 1, 4, 4);
        }
        if (m.isBoss) {
          ctx.fillStyle = "#fde047";
          ctx.font = m.isMilestoneBoss ? "bold 18px monospace" : "bold 17px monospace";
          ctx.textAlign = "center";
          ctx.fillText(m.name, m.x, m.isMilestoneBoss ? m.y - 75 : m.y - 60);
        }
      }
    }
  }

  function renderMinimap() {
    const d = state.dungeon;
    const biome = d.biome || (window.DungeonGen.getBiomeForLevel ? window.DungeonGen.getBiomeForLevel(d.level) : null);
    const mmEl = document.getElementById("minimapCanvas");
    const mctx = mmEl ? mmEl.getContext("2d") : ctx;
    const mw = mmEl ? mmEl.width : 173;
    const mh = mmEl ? mmEl.height : 122;
    const ox = mmEl ? 0 : (VIEW_W - 185);
    const oy = mmEl ? 0 : 12;
    const baseX = ox + Math.round(mw * 0.45);
    const baseY = oy + Math.round(mh * 0.52);
    const cell = 13;
    const cur = d.rooms.get(d.currentKey);

    mctx.save();
    if (mmEl) mctx.clearRect(0, 0, mw, mh);
    mctx.fillStyle = "rgba(15, 23, 42, 0.90)";
    mctx.fillRect(ox, oy, mw, mh);
    mctx.strokeStyle = (biome && biome.accent) ? biome.accent : "#334155";
    mctx.lineWidth = 1;
    mctx.strokeRect(ox + 0.5, oy + 0.5, mw - 1, mh - 1);

    if (biome) {
      mctx.fillStyle = biome.accent || "#e2e8f0";
      mctx.font = "bold 9.5px monospace";
      mctx.textAlign = "left";
      const header = `Nv ${d.level} · ${biome.name}`;
      const maxChars = 23;
      mctx.fillText(header.length > maxChars ? header.slice(0, maxChars - 1) + "…" : header, ox + 6, oy + 13);
    }

    const padX = 8, padY = 18;
    const mapW = mw - padX * 2;
    const mapH = mh - padY - 6;
    const sx = mapW / Math.max(1, d.worldW || d.roomW);
    const sy = mapH / Math.max(1, d.worldH || d.roomH);
    const sc = Math.min(sx, sy);
    const offX = ox + padX + Math.round((mapW - (d.worldW || d.roomW) * sc) / 2);
    const offY = oy + padY + Math.round((mapH - (d.worldH || d.roomH) * sc) / 2);

    if (d.corridors) {
      mctx.fillStyle = "#475569";
      for (const c of d.corridors) {
        mctx.fillRect(offX + c.x * sc, offY + c.y * sc, Math.max(2, c.w * sc), Math.max(2, c.h * sc));
      }
    }

    for (const r of d.rooms.values()) {
      const rx = offX + r.wx * sc;
      const ry = offY + r.wy * sc;
      const rw = (r.w || d.roomW) * sc;
      const rh = (r.h || d.roomH) * sc;

      if (r.type === "boss") mctx.fillStyle = "#dc2626";
      else if (r.type === "stairs") mctx.fillStyle = "#10b981";
      else if (r.type === "chest") mctx.fillStyle = r.lockedByBoss ? "#78350f" : "#eab308";
      else if (r.type === "treasure") mctx.fillStyle = "#06b6d4";
      else if (r.visited) mctx.fillStyle = "#3b82f6";
      else mctx.fillStyle = "#334155";

      mctx.fillRect(rx, ry, Math.max(4, rw), Math.max(4, rh));
      if (`${r.gx},${r.gy}` === d.currentKey) {
        mctx.strokeStyle = "#ffffff";
        mctx.lineWidth = 1.2;
        mctx.strokeRect(rx, ry, Math.max(4, rw), Math.max(4, rh));
      }
    }

    // Real-time player dot inside room/corridor
    mctx.fillStyle = "#ffffff";
    mctx.beginPath();
    mctx.arc(offX + state.player.x * sc, offY + state.player.y * sc, 2.8, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = "#0f172a";
    mctx.lineWidth = 0.8;
    mctx.stroke();
    mctx.restore();
  }

  function renderFiguresScene() {
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 27px monospace";
    ctx.textAlign = "center";
    ctx.fillText("Dungeon Decent — Unidades & Monstros", VIEW_W / 2, 48);

    const units = [
      { label: "Guerreiro", entity: "hero_warrior", scale: 1.4, tint: null, item: [0, 0] },
      { label: "Arqueiro", entity: "hero_archer", scale: 1.4, tint: null, item: [0, 4] },
      { label: "Mago", entity: "hero_mage", scale: 1.4, tint: null, item: [15, 24] },
      { label: "Slime", entity: "slime", scale: 1.35, tint: null, item: null },
      { label: "Skeleton", entity: "skeleton", scale: 1.45, tint: null, item: null },
      { label: "Orc", entity: "orc", scale: 1.35, tint: null, item: null },
      { label: "Blood", entity: "blood_monster", scale: 1.3, tint: null, item: null },
      { label: "Skel Mage", entity: "skeleton_mage", scale: 1.5, tint: null, item: null },
      { label: "Demon Boss", entity: "demon", scale: 1.65, tint: null, item: null }
    ];

    const spacing = VIEW_W / (units.length + 1);
    units.forEach((u, idx) => {
      const ux = spacing * (idx + 1);
      const uy = 280;
      window.GameAssets.drawSprite(ctx, u.entity, "idle", simTime, ux, uy, u.scale, false, u.tint);
      if (u.item) {
        window.GameAssets.drawItemIcon(ctx, u.item[0], u.item[1], ux + 14, uy - 22, 22);
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 18px monospace";
      ctx.fillText(u.label, ux, uy + 58);
    });
  }

  // Input listeners
  window.addEventListener("keydown", (e) => {
    if (e.code === "Enter" && state.scene === "title") {
      startGame();
      return;
    }
    if (e.code === "Escape") {
      if (state.modal) {
        state.modal = null;
        return;
      }
      if (state.scene === "play") {
        state.paused = !state.paused;
        return;
      }
    }
    if (state.scene !== "play" || state.paused || state.modal) return;

    keysDown.add(e.code);
    if (e.code === "Digit1") switchClass("warrior");
    if (e.code === "Digit2") switchClass("archer");
    if (e.code === "Digit3") switchClass("mage");
    if (e.code === "KeyQ") {
      const order = ["warrior", "archer", "mage"];
      switchClass(order[(order.indexOf(state.player.cls) + 1) % 3]);
    }
    if (e.code === "KeyE") usePotion();
    if (e.code === "KeyT") useMpPotion();
    if (e.code === "KeyV" && state.area === "town") state.modal = { type: "shop" };
    if (e.code === "KeyR" && state.area === "town") state.modal = { type: "blacksmith" };
    if (e.code === "KeyZ") useClassSkill(0);
    if (e.code === "KeyX") useClassSkill(1);
    if (e.code === "KeyC") useClassSkill(2);
    if (e.code === "KeyF") useClassSkill(3);
    if (e.code === "KeyG") useClassSkill(4);
    if (e.code === "KeyB" && state.area === "town") {
      state.modal = { type: "potionShop" };
    }
    if (e.code === "KeyK" && state.area === "town") {
      state.modal = { type: "stylist" };
    }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      triggerDash();
    }
  });

  window.addEventListener("keyup", (e) => {
    keysDown.delete(e.code);
  });

  function handleCanvasTapOrClick(clientX, clientY, button = 0) {
    if (state.scene !== "play" || state.paused || state.modal) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cx = (clientX - rect.left) * (VIEW_W / rect.width);
    const cy = (clientY - rect.top) * (VIEW_H / rect.height);
    const { w: worldW, h: worldH } = getWorldBounds();
    const { ox, oy } = getRoomOffsets(worldW, worldH);

    if (button === 2) {
      triggerDash();
    } else {
      performAttack(cx - ox, cy - oy);
    }
  }

  canvas.addEventListener("mousedown", (e) => {
    handleCanvasTapOrClick(e.clientX, e.clientY, e.button);
  });
  canvas.addEventListener("touchstart", (e) => {
    if (e.changedTouches && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      handleCanvasTapOrClick(t.clientX, t.clientY, 0);
    }
  }, { passive: true });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function useClassSkill(idx, targetX, targetY) {
    const p = state.player;
    if ((p.stunTimer || 0) > 0) return false;
    const cls = p.cls;
    const skList = CLASS_SKILLS[cls];
    const sk = skList && skList[idx];
    if (!sk) return false;
    if (p.skillCooldowns[cls][idx] > 0) return false;

    const bonuses = getCombatBonuses();
    const gemFx = getActiveGemEffects();
    let cost = sk.mp;
    if (cost > 0 && Math.random() < bonuses.manaSaveChance) {
      cost = 0;
      addFloatText(p.x, p.y - 46, "SEM CUSTO DE MANA!", "#c084fc");
    }
    if (hasClassPassive("mag_void_robe") && cost > 0) cost = Math.max(1, Math.round(cost * 0.8));
    if (p.mp < cost) return false;
    p.mp -= cost;
    let skillCd = sk.cd * (1 - bonuses.cdrPct);
    if (cls === "archer" && idx === 3 && hasClassPassive("arc_wind_cloak")) skillCd *= 0.75;
    p.skillCooldowns[cls][idx] = +skillCd.toFixed(2);
    p.atkTimer = 0.25;

    if (hasGemCombo(gemFx, "accessory:vapor_blind_mist") && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + Math.max(1, Math.round(p.maxHp * 0.03)));
    }

    const dmg = getPlayerDamage();
    const skillKey = cls === "warrior" ? "melee" : cls === "archer" ? "distance" : "magic";
    const t = findNearestTarget();
    const tx = targetX !== undefined ? targetX : (t ? t.x : p.x + (p.flipX ? -80 : 80));
    const ty = targetY !== undefined ? targetY : (t ? t.y : p.y);
    const angle = Math.atan2(ty - p.y, tx - p.x);

    const hitInArea = (cx, cy, rad, mult, stunSec, extraCrit, onHitEach) => {
      if (state.area === "town") {
        for (const m of state.trainMobs) {
          if (Math.hypot(m.x - cx, m.y - cy) <= rad) {
            m.hurtTimer = 0.2;
            m.hurtMax = 0.2;
            m.hurtDir = m.x >= p.x ? 1 : -1;
            addFloatText(m.x, m.y - 28, `${Math.round(dmg * mult)}`, "#f8fafc");
            gainSkillXp(skillKey, 12);
          }
        }
      } else if (state.dungeon) {
        for (const m of getAllFloorMonsters(state.dungeon)) {
          if (!m.dead && Math.hypot(m.x - cx, m.y - cy) <= rad) {
            if (stunSec) m.stunTimer = Math.max(m.stunTimer || 0, stunSec);
            damageMonster(m, Math.round(dmg * mult), skillKey, extraCrit, false, true);
            if (onHitEach) onHitEach(m);
          }
        }
      }
    };

    if (cls === "warrior") {
      if (idx === 0) {
        p.anim = "attack1"; playSfx("hit");
        const hx = p.x + Math.cos(angle) * 28, hy = p.y + Math.sin(angle) * 28;
        state.effects.push({ type: "slash_smear", angle, parity: 0, radius: 42, x: p.x, y: p.y - 6, life: 0.24, maxLife: 0.24 });
        state.effects.push({ type: "slash", vfx: "melee_heavy-cleave", scale: 1.2, x: hx, y: hy, flipX: p.flipX, life: 0.35, maxLife: 0.35 });
        hitInArea(hx, hy, 75, 1.5, 0, 0);
      } else if (idx === 1) {
        p.anim = "attack2"; playSfx("hit");
        const spinMult = hasClassPassive("war_berserker_helm") ? 1.92 : 1.6;
        state.effects.push({ type: "spin_ring", x: p.x, y: p.y - 6, radius: 95, color: "#facc15", life: 0.42, maxLife: 0.42 });
        addFloatText(p.x, p.y - 34, "SPIN ATTACK!", "#facc15");
        hitInArea(p.x, p.y, 95, spinMult, 0, 0);
      } else if (idx === 2) {
        p.anim = "attack1"; playSfx("hit");
        const stepDx = (Math.cos(angle) * 42) / 4;
        const stepDy = (Math.sin(angle) * 42) / 4;
        for (let s = 0; s < 4; s++) {
          if (state.townInterior) {
            p.x = Math.max(24, Math.min(VIEW_W - 24, p.x + stepDx));
            p.y = Math.max(48, Math.min(VIEW_H - 28, p.y + stepDy));
          } else if (state.area === "town") {
            moveWithTownCollision(p, stepDx, stepDy, 12);
          } else if (state.dungeon) {
            moveWithDungeonCollision(state.dungeon, p, stepDx, stepDy, 10);
          }
        }
        const bashStun = hasClassPassive("war_mountain_shield") ? 1.5 : 0.9;
        const bx = p.x + Math.cos(angle) * 20, by = p.y + Math.sin(angle) * 20;
        state.effects.push({ type: "ground_slam", x: bx, y: by, radius: 80, color: "#fb923c", life: 0.42, maxLife: 0.42 });
        state.effects.push({ type: "aoe", vfx: "melee_shield-bash", scale: 1.35, x: bx, y: by, flipX: p.flipX, radius: 80, life: 0.36, maxLife: 0.36 });
        addFloatText(p.x, p.y - 34, "INVESTIDA!", "#fb923c");
        hitInArea(p.x, p.y, 80, 1.4, bashStun, 0);
      } else if (idx === 3) {
        p.anim = "block"; playSfx("levelup");
        p.buffs.shieldStance = 5.0;
        state.effects.push({ type: "aoe", vfx: "holy_shield-bubble", scale: 1.05, x: p.x, y: p.y + 8, radius: 50, life: 0.5, maxLife: 0.5 });
        addFloatText(p.x, p.y - 34, "POSTURA DE ESCUDO!", "#60a5fa");
      } else {
        p.anim = "attack2"; playSfx("levelup");
        p.buffs.fury = hasClassPassive("war_berserker_helm") ? 8.0 : 6.0;
        state.effects.push({ type: "fury_aura", x: p.x, y: p.y + 2, radius: 62, color: "#ef4444", life: 0.60, maxLife: 0.60 });
        addFloatText(p.x, p.y - 34, "FÚRIA DE GUERRA!", "#ef4444");
      }
    } else if (cls === "archer") {
      if (idx === 0) {
        p.anim = "attack1"; playSfx("shoot");
        const tiroCrit = hasClassPassive("arc_shadow_hood") ? 0.40 : 0.25;
        state.effects.push({ type: "bow_snap", angle, x: p.x + Math.cos(angle) * 18, y: p.y - 8 + Math.sin(angle) * 18, life: 0.18, maxLife: 0.18 });
        state.projectiles.push({ from: "player", isSkill: true, kind: "arrow", skill: "distance", x: p.x, y: p.y - 6, vx: Math.cos(angle) * 500, vy: Math.sin(angle) * 500, angle, dmg: Math.round(dmg * 1.35), extraCrit: tiroCrit, radius: 10, life: 1.1 });
      } else if (idx === 1) {
        p.anim = "attack1"; playSfx("shoot");
        addFloatText(p.x, p.y - 34, "MULTI-SHOT!", "#4ade80");
        const spread = hasClassPassive("arc_shadow_hood") ? [-0.32, -0.11, 0.11, 0.32] : [-0.28, 0, 0.28];
        for (const off of spread) {
          const a = angle + off;
          state.effects.push({ type: "bow_snap", angle: a, x: p.x + Math.cos(a) * 18, y: p.y - 8 + Math.sin(a) * 18, life: 0.16, maxLife: 0.16 });
          state.projectiles.push({ from: "player", isSkill: true, kind: "arrow", skill: "distance", x: p.x, y: p.y - 6, vx: Math.cos(a) * 450, vy: Math.sin(a) * 450, angle: a, dmg: Math.round(dmg * 1.15), radius: 10, life: 1.1 });
        }
      } else if (idx === 2) {
        p.anim = "attack1"; playSfx("shoot");
        state.effects.push({ type: "pierce_beam", x: p.x, y: p.y - 8, tx, ty, color: "#22d3ee", life: 0.32, maxLife: 0.32 });
        addFloatText(p.x, p.y - 34, "FLECHA PERFURANTE!", "#22d3ee");
        hitInArea(tx, ty, 85, 1.45, 0, 0.1);
      } else if (idx === 3) {
        playSfx("shoot");
        state.effects.push({ type: "fury_aura", x: p.x, y: p.y, radius: 38, color: "#38bdf8", life: 0.34, maxLife: 0.34 });
        p.x -= Math.cos(angle) * 52; p.y -= Math.sin(angle) * 52;
        p.buffs.evasion = 4.0;
        addFloatText(p.x, p.y - 34, "SALTO EVASIVO!", "#38bdf8");
      } else {
        p.anim = "attack2"; playSfx("shoot");
        const rainMult = hasClassPassive("arc_falcon_gloves") ? 2.25 : 1.8;
        state.effects.push({ type: "arrow_rain", x: tx, y: ty, radius: 105, life: 0.56, maxLife: 0.56 });
        addFloatText(tx, ty - 28, "CHUVA DE FLECHAS!", "#facc15");
        hitInArea(tx, ty, 105, rainMult, 0, 0.15);
      }
    } else {
      if (idx === 0) {
        p.anim = "attack2"; playSfx("shoot");
        state.effects.push({ type: "staff_pulse", x: p.x + Math.cos(angle) * 20, y: p.y - 8 + Math.sin(angle) * 20, life: 0.22, maxLife: 0.22 });
        state.projectiles.push({ from: "player", isSkill: true, kind: "orb", skill: "magic", x: p.x, y: p.y - 8, vx: Math.cos(angle) * 400, vy: Math.sin(angle) * 400, angle, dmg: Math.round(dmg * 1.35), radius: 14, aoe: 45, life: 1.2 });
      } else if (idx === 1) {
        p.anim = "attack2"; playSfx("shoot");
        const hasHat = hasClassPassive("mag_archmage_hat");
        const blastRad = hasHat ? 135 : 115;
        state.effects.push({ type: "aoe", vfx: "explosions_arcane-burst", scale: hasHat ? 1.75 : 1.6, x: p.x, y: p.y, radius: blastRad, life: 0.42, maxLife: 0.42 });
        addFloatText(p.x, p.y - 34, "ENERGY BLAST!", "#38bdf8");
        hitInArea(p.x, p.y, blastRad, hasHat ? 2.1 : 1.75, 0, 0);
      } else if (idx === 2) {
        p.anim = "attack2"; playSfx("shoot");
        const hasRing = hasClassPassive("mag_astral_ring");
        state.effects.push({ type: "aoe", vfx: "ice_frost-nova", scale: 1.35, x: p.x, y: p.y, radius: 110, life: 0.45, maxLife: 0.45 });
        addFloatText(p.x, p.y - 34, "PRISÃO GÉLIDA!", "#67e8f9");
        hitInArea(p.x, p.y, 110, 1.15, hasRing ? 2.4 : 1.6, 0, hasRing ? () => {
          p.mp = Math.min(p.maxMp, p.mp + 3);
        } : null);
      } else if (idx === 3) {
        playSfx("levelup");
        const healMult = 1
          + (hasGemCombo(gemFx, "armor:pure_abyssal_spring") ? 0.35 : 0)
          + (hasGemCombo(gemFx, "accessory:pure_abyssal_spring") ? 0.30 : 0);
        const healPct = (hasClassPassive("mag_void_robe") ? 0.32 : 0.22) * healMult;
        const heal = Math.round(p.maxHp * healPct);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        state.effects.push({ type: "heal_burst", x: p.x, y: p.y, life: 0.55, maxLife: 0.55, color: "#a855f7", secondary: "#f3e8ff" });
        state.effects.push({ type: "aoe", vfx: "arcane_mana-shield", scale: 1.1, x: p.x, y: p.y + 6, radius: 55, life: 0.5, maxLife: 0.5 });
        addFloatText(p.x, p.y - 34, `ESCUDO MANA +${heal} HP`, "#a855f7");
      } else {
        p.anim = "attack2"; playSfx("unique");
        state.effects.push({ type: "ground_slam", x: tx, y: ty, radius: 115, color: "#ef4444", life: 0.52, maxLife: 0.52 });
        const hasHat = hasClassPassive("mag_archmage_hat");
        const metRad = hasHat ? 140 : 120;
        state.effects.push({ type: "aoe", vfx: "fire_meteor-strike", scale: hasHat ? 1.75 : 1.6, x: tx, y: ty, radius: metRad, life: 0.55, maxLife: 0.55 });
        addFloatText(tx, ty - 34, "METEORO!", "#f97316");
        hitInArea(tx, ty, metRad, hasHat ? 2.88 : 2.4, 0.5, 0.1);
      }
    }
    return true;
  }

  function performSpecial(targetX, targetY) {
    return useClassSkill(1, targetX, targetY);
  }

  function triggerDash() {
    const p = state.player;
    if ((p.stunTimer || 0) > 0 || p.dashCd > 0 || p.dashTimer > 0) return;
    const gemFx = getActiveGemEffects();
    const cdMult = 1
      - (hasGemCombo(gemFx, "accessory:pure_hurricane") ? 0.25 : 0)
      - (hasGemCombo(gemFx, "accessory:vapor_impulse") ? 0.20 : 0);
    p.dashTimer = window.tune.dash_duration;
    p.dashCd = +(window.tune.dash_cooldown * Math.max(0.5, cdMult)).toFixed(2);
    if (hasGemCombo(gemFx, "accessory:vapor_impulse")) {
      triggerVaporImpulse(p.x, p.y);
    }
    let dx = touchMove.x, dy = touchMove.y;
    if (keysDown.has("KeyW") || keysDown.has("ArrowUp")) dy -= 1;
    if (keysDown.has("KeyS") || keysDown.has("ArrowDown")) dy += 1;
    if (keysDown.has("KeyA") || keysDown.has("ArrowLeft")) dx -= 1;
    if (keysDown.has("KeyD") || keysDown.has("ArrowRight")) dx += 1;
    const inLen = Math.hypot(dx, dy);
    const len = Math.hypot(p.vx, p.vy);
    if (inLen > 0.1) {
      p.dashDx = dx / inLen;
      p.dashDy = dy / inLen;
    } else if (len > 5) {
      p.dashDx = p.vx / len;
      p.dashDy = p.vy / len;
    } else {
      p.dashDx = p.flipX ? -1 : 1;
      p.dashDy = 0;
    }
    spawnDustPuff(p.x, p.y + 10, 5, -p.dashDx * 28, -10, 1.15);
  }

  window.addEventListener("blur", () => {
    keysDown.clear();
    touchMove.x = 0;
    touchMove.y = 0;
    touchAttack = false;
  });

  function startGame() {
    state.scene = "play";
    state.paused = false;
    loadProgress();
    ensureQuestsInitialized();
    syncCanvasViewport(true);
    updateCamera(0, true);
    const titleEl = document.getElementById("titleScreen");
    if (titleEl) titleEl.style.display = "none";
  }

  // Expose window.game hooks for testability & UI
  const COSMETIC_CATALOG = [
    { id: "color_auto", category: "color", value: "auto", name: "Auto (Gemas)", priceGold: 0, unlockQuestId: null },
    { id: "color_blue", category: "color", value: "blue", name: "Azul Real", priceGold: 120, unlockQuestId: null },
    { id: "color_red", category: "color", value: "red", name: "Carmesim", priceGold: 120, unlockQuestId: null },
    { id: "color_yellow", category: "color", value: "yellow", name: "Dourado Solar", priceGold: 150, unlockQuestId: null },
    { id: "color_purple", category: "color", value: "purple", name: "Violeta Arcano", priceGold: 180, unlockQuestId: null },
    { id: "color_black", category: "color", value: "black", name: "Obsidiana", priceGold: 200, unlockQuestId: null },
    { id: "dash_default", category: "dash", value: "default", name: "Padrão (Classe)", priceGold: 0, unlockQuestId: null },
    { id: "dash_ember", category: "dash", value: "ember", name: "Brasas", priceGold: 160, unlockQuestId: null },
    { id: "dash_frost", category: "dash", value: "frost", name: "Geada", priceGold: 160, unlockQuestId: null },
    { id: "dash_void", category: "dash", value: "void", name: "Vazio", priceGold: 220, unlockQuestId: null },
    { id: "dash_gold", category: "dash", value: "gold", name: "Rastro Real", priceGold: 280, unlockQuestId: null },
    { id: "aura_none", category: "aura", value: "none", name: "Sem Aura", priceGold: 0, unlockQuestId: null },
    { id: "aura_subtle_gold", category: "aura", value: "subtle_gold", name: "Aura Dourada", priceGold: 250, unlockQuestId: null },
    { id: "aura_arcane", category: "aura", value: "arcane", name: "Aura Arcana", priceGold: 300, unlockQuestId: null },
    { id: "aura_shadow", category: "aura", value: "shadow", name: "Aura Sombria", priceGold: 350, unlockQuestId: null }
  ];

  function isCosmeticAvailable(item) {
    if (!item) return false;
    return item.unlockQuestId === null;
  }

  function buyOrEquipCosmetic(id) {
    const item = COSMETIC_CATALOG.find((c) => c.id === id);
    if (!item || !isCosmeticAvailable(item)) return false;
    const ap = state.appearance || (state.appearance = { activeColor: "auto", dashTrail: "default", auraStyle: "none", unlockedIds: [] });
    const unlocked = item.priceGold <= 0 || ap.unlockedIds.includes(item.id);
    if (!unlocked) {
      if (state.gold < item.priceGold) {
        addFloatText(state.player.x, state.player.y - 30, `Precisa de ${item.priceGold} Ouro!`, "#f87171");
        return false;
      }
      state.gold -= item.priceGold;
      ap.unlockedIds.push(item.id);
      playSfx("coin");
      addFloatText(state.player.x, state.player.y - 32, `Desbloqueado: ${item.name}!`, "#fde047");
    } else {
      playSfx("hit");
    }
    if (item.category === "color") ap.activeColor = item.value;
    else if (item.category === "dash") ap.dashTrail = item.value;
    else if (item.category === "aura") ap.auraStyle = item.value;
    saveProgress();
    return true;
  }

  function openStylistShop() {
    state.modal = { type: "stylist" };
  }

  window.game = {
    COSMETIC_CATALOG,
    isCosmeticAvailable,
    buyOrEquipCosmetic,
    openStylistShop,
    get scene() { return state.scene; },
    set scene(v) { state.scene = v; },
    state,
    startGame,
    enterDungeon,
    meetsLevelReq,
    returnToTown,
    switchClass,
    usePotion,
    useMpPotion,
    useAtkPotion,
    useAgiPotion,
    useIntPotion,
    performSpecial,
    useClassSkill,
    CLASS_SKILLS,
    getCombatBonuses,
    getElementalSetCounts,
    getDamage: getPlayerDamage,
    getDefense: getPlayerDefense,
    getPlayerDamage,
    getPlayerDefense,
    getPlayerAttrs,
    getDayCycleInfo,
    openQuestBoard,
    claimQuest,
    getTacticalHudData() {
      if (state.area === "dungeon" && state.dungeon) {
        const d = state.dungeon;
        const biome = d.biome || (window.DungeonGen && window.DungeonGen.getBiomeForLevel ? window.DungeonGen.getBiomeForLevel(d.level) : null);
        let clearedCount = 0;
        let totalCount = 0;
        let monstersInRoom = 0;
        const curRoom = d.rooms.get(d.currentKey);
        if (curRoom && curRoom.monsters) {
          monstersInRoom = curRoom.monsters.filter((m) => !m.dead).length;
        }
        for (const r of d.rooms.values()) {
          if (r.type === "chest") continue;
          totalCount++;
          if (r.cleared) clearedCount++;
        }
        const bId = biome ? biome.id : "crypt";
        const nativeEl = window.GemSystem && window.GemSystem.getBiomeNativeElement ? window.GemSystem.getBiomeNativeElement(bId) : null;
        // Element that deals +25% to nativeEl (Water > Fire > Air > Earth > Water)
        const counterMap = { fire: "water", air: "fire", earth: "air", water: "earth" };
        const counterEl = nativeEl ? counterMap[nativeEl] : null;
        const hint = d.level === 1 ? getTutorialHint(d, curRoom) : null;
        return {
          inDungeon: true,
          level: d.level,
          floor: d.floor,
          maxFloors: d.maxFloors || 3,
          clearedCount,
          totalCount,
          monstersInRoom,
          bossDefeated: !!d.bossDefeated,
          chestOpened: !!d.chestOpened,
          biomeName: biome ? biome.name : "Masmorra",
          biomeAccent: biome ? biome.accent : "#cbd5e1",
          nativeEl,
          counterEl,
          runGold: state.runGold || 0,
          runLootCount: (state.runLoot && state.runLoot.length) || 0,
          keys: state.dungeonKeys || 0,
          tutorialHint: hint
        };
      }
      return {
        inDungeon: false,
        townRoom: state.townRoom || "plaza",
        lastNotice: state.lastNotice || ""
      };
    },
    allocateAttr,
    resetAttrs,
    canEquipItem,
    getRepairCost(item) {
      if (!item || typeof item.dur !== "number") return 0;
      const missing = Math.max(0, (item.maxDur || 140) - item.dur);
      if (missing === 0) return 0;
      const rarMult = item.rarity === "unique" ? 2.0 : item.rarity === "epic" ? 1.75 : item.rarity === "rare" ? 1.5 : item.rarity === "uncommon" ? 1.2 : 1.0;
      return Math.max(3, Math.ceil(missing * 1.15 * rarMult));
    },
    repairSlot(slotKey) {
      if (state.area !== "town" || state.townRoom !== "forge") {
        addFloatText(state.player.x, state.player.y - 30, "Vá até o Ferreiro (Leste) para reparar!", "#f59e0b");
        return false;
      }
      const it = state.player.equipped[slotKey];
      const cost = this.getRepairCost(it);
      if (cost <= 0 || state.gold < cost) return false;
      state.gold -= cost;
      it.dur = it.maxDur || 140;
      playSfx("coin");
      addFloatText(state.player.x, state.player.y - 28, `${it.name} Reparado!`, "#4ade80");
      saveProgress();
      return true;
    },
    repairAll() {
      if (state.area !== "town" || state.townRoom !== "forge") {
        addFloatText(state.player.x, state.player.y - 30, "Vá até o Ferreiro (Leste) para reparar!", "#f59e0b");
        state.lastNotice = "Para reparar, encaixar gemas ou forjar, vá até o Ferreiro (Leste da Praça).";
        return { count: 0, totalCost: 0 };
      }
      let totalCost = 0;
      let count = 0;
      for (const k of Object.keys(state.player.equipped)) {
        const it = state.player.equipped[k];
        const c = this.getRepairCost(it);
        if (c > 0 && state.gold >= totalCost + c) {
          totalCost += c;
          it.dur = it.maxDur || 140;
          count++;
        }
      }
      if (count > 0) {
        state.gold -= totalCost;
        playSfx("levelup");
        addFloatText(state.player.x, state.player.y - 32, `Reparou ${count} item(ns) (-${totalCost} Ouro)`, "#4ade80");
        saveProgress();
      }
      return { count, totalCost };
    },
    getActiveGemEffects,
    socketGem(itemId, gemElement, slotIndex) {
      if (!window.GemSystem) return { ok: false, msg: "Sistema de gemas indisponível." };
      const elInfo = window.GemSystem.getElementInfo(gemElement);
      if (!elInfo) return { ok: false, msg: "Elemento inválido." };
      const idx = Number(slotIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx > 2) return { ok: false, msg: "Slot inválido (use 0, 1 ou 2)." };

      let item = null;
      for (const k of Object.keys(state.player.equipped)) {
        if (state.player.equipped[k] && state.player.equipped[k].id === itemId) {
          item = state.player.equipped[k];
          break;
        }
      }
      if (!item) {
        item = state.inventory.find(it => it && it.id === itemId) || null;
      }
      if (!item) return { ok: false, msg: "Item não encontrado." };
      const maxSlots = window.GemSystem.getGemSlots ? window.GemSystem.getGemSlots(item) : (window.GemSystem.isUniqueItem(item) ? 3 : 0);
      if (maxSlots <= 0) return { ok: false, msg: "Apenas itens Épicos (1 slot) ou Únicos (3 slots) aceitam encaixe." };
      if (idx >= maxSlots) return { ok: false, msg: `Este item possui apenas ${maxSlots} slot(s) de gema.` };

      if (!Array.isArray(item.gems)) item.gems = [];
      item.gemSlots = maxSlots;
      if (item.gems[idx]) return { ok: false, msg: "Slot já ocupado! Remova a gema primeiro." };

      if (!state.gems) state.gems = { fire: 0, water: 0, earth: 0, air: 0 };
      if ((state.gems[gemElement] || 0) < 1) {
        return { ok: false, msg: `Você não possui Gema de ${elInfo.name}.` };
      }
      const cost = window.GemSystem.SOCKET_COST;
      if (state.gold < cost) {
        return { ok: false, msg: `Ouro insuficiente (precisa de ${cost}).` };
      }

      state.gold -= cost;
      state.gems[gemElement] -= 1;
      item.gems[idx] = gemElement;
      const combo = window.GemSystem.resolveCombo(item.gems, item);
      recalcMaxHp();
      playSfx(combo ? "levelup" : "coin");
      addFloatText(
        state.player.x,
        state.player.y - 34,
        combo ? `COMBO (${combo.groupLabel}): ${combo.name}!` : `Encaixou ${elInfo.name}!`,
        combo ? combo.color : elInfo.color
      );
      saveProgress();
      return { ok: true, combo };
    },
    craftUniqueItem(recipeId) {
      if (!window.CraftingSystem) return { ok: false, msg: "Sistema de forja indisponível." };
      if (!state.bossMaterials) state.bossMaterials = window.CraftingSystem.createEmptyMaterials();
      const check = window.CraftingSystem.canCraft(recipeId, state.bossMaterials, state.gold);
      if (!check.ok) return { ok: false, msg: check.reason };
      const rec = check.recipe;
      state.gold -= rec.gold;
      for (const matId of Object.keys(rec.materials)) {
        state.bossMaterials[matId] = Math.max(0, (state.bossMaterials[matId] || 0) - rec.materials[matId]);
      }
      const crafted = window.CraftingSystem.buildCraftedItem(rec, state.maxUnlockedLevel);
      state.inventory.push(crafted);
      playSfx("unique");
      addFloatText(state.player.x, state.player.y - 36, `FORJADO: ${crafted.name}!`, "#fde047");
      state.lastNotice = `Item Único forjado e guardado na Mochila: ${crafted.name}!`;
      saveProgress();
      return { ok: true, item: crafted };
    },
    removeGem(itemId, slotIndex) {
      if (!window.GemSystem) return { ok: false, msg: "Sistema de gemas indisponível." };
      const idx = Number(slotIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx > 2) return { ok: false, msg: "Slot inválido." };

      let item = null;
      for (const k of Object.keys(state.player.equipped)) {
        if (state.player.equipped[k] && state.player.equipped[k].id === itemId) {
          item = state.player.equipped[k];
          break;
        }
      }
      if (!item) {
        item = state.inventory.find(it => it && it.id === itemId) || null;
      }
      if (!item) return { ok: false, msg: "Item não encontrado." };
      const maxSlots = window.GemSystem.getGemSlots ? window.GemSystem.getGemSlots(item) : (window.GemSystem.isUniqueItem(item) ? 3 : 0);
      if (maxSlots <= 0) return { ok: false, msg: "Apenas itens Épicos ou Únicos podem ter gemas removidas." };
      if (idx >= maxSlots || !Array.isArray(item.gems) || !item.gems[idx]) return { ok: false, msg: "Slot já está vazio." };

      const removedEl = item.gems[idx];
      const info = window.GemSystem.getElementInfo(removedEl);
      item.gems[idx] = null; // Gema é DESTRUÍDA permanentemente!
      playSfx("hurt");
      addFloatText(
        state.player.x,
        state.player.y - 30,
        `Gema de ${info ? info.name : removedEl} DESTRUÍDA!`,
        "#f87171"
      );
      saveProgress();
      return { ok: true, destroyed: removedEl };
    },
    openBlacksmith() {
      if (state.area !== "town" || state.townRoom !== "forge") {
        addFloatText(state.player.x, state.player.y - 30, "Vá até o Ferreiro (Leste da Praça)!", "#f59e0b");
        state.lastNotice = "Para reparar, encaixar gemas ou forjar, vá até o Ferreiro (Leste da Praça).";
        return false;
      }
      state.modal = { type: "blacksmith" };
      return true;
    },
    toggleIdle() {
      if (state.idleMode && state.idleTask === "dungeon") {
        state.idleMode = false;
        state.lastNotice = "Modo Manual ATIVADO!";
      } else {
        state.idleTask = "dungeon";
        state.idleMode = true;
        state.lastNotice = "Modo Idle Masmorra ATIVADO!";
      }
    },
    toggleIdleOnQuest() {
      state.idleOnQuest = !state.idleOnQuest;
      if (state.idleOnQuest) {
        ensureQuestsInitialized();
        state.idleTask = "dungeon";
        state.idleMode = true;
        state.lastNotice = "Modo Idle On Quest ATIVADO! Aceitando e concluindo quests automaticamente.";
      } else {
        state.lastNotice = "Modo Idle On Quest DESATIVADO.";
      }
      saveProgress();
    },
    setTrainTarget(sk) {
      state.trainTarget = sk;
      if (state.idleMode && state.idleTask === "train") {
        const clsMap = { melee: "warrior", distance: "archer", magic: "mage" };
        if (clsMap[sk]) switchClass(clsMap[sk]);
      }
    },
    setIdleFarmTarget(target) {
      state.idleFarmTarget = target || "";
      const plan = resolveIdleFarmTarget();
      if (plan.active && plan.completed) {
        state.lastNotice = plan.recipe
          ? `Materiais já prontos para forjar: ${plan.recipe.name}!`
          : `Meta já atingida: ${plan.completedLabel}!`;
      } else if (plan.active) {
        state.selectedLevel = plan.level;
        state.lastNotice = plan.summary;
      } else {
        state.lastNotice = "Filtro de Farm desativado (avançar normalmente).";
      }
      saveProgress();
    },
    setIdleFarmGemGoal(qty) {
      state.idleFarmGemGoal = Math.max(0, Math.min(99, Math.floor(Number(qty) || 0)));
      saveProgress();
    },
    getIdleFarmStatus() {
      return resolveIdleFarmTarget();
    },
    toggleIdleTrain() {
      if (state.idleMode && state.idleTask === "train") {
        state.idleMode = false;
        state.lastNotice = "Treino Automático DESATIVADO!";
      } else {
        if (state.area === "dungeon") returnToTown(false);
        state.idleTask = "train";
        state.idleMode = true;
        const clsMap = { melee: "warrior", distance: "archer", magic: "mage" };
        if (clsMap[state.trainTarget]) switchClass(clsMap[state.trainTarget]);
        state.lastNotice = `Treino Automático (${state.trainTarget}) ATIVADO!`;
      }
    },
    setIdleSpeed(spd) {
      if (spd > 1 && !(state.area === "dungeon" && state.idleMode)) return;
      state.idleSpeed = spd;
    },
    getEquipmentStats,
    toggleMute() {
      muted = !muted;
      if (window.GameMusic) window.GameMusic.setSfxMuted(muted);
      return muted;
    },
    setSfxVolume(v01) {
      const nv = Math.max(0, Math.min(1, Number(v01)));
      if (Number.isNaN(nv)) return sfxVolume;
      sfxVolume = nv;
      try { localStorage.setItem("rucoy_descent_sfx_vol", String(sfxVolume)); } catch (_) {}
      if (sfxGain) sfxGain.gain.value = sfxVolume;
      return sfxVolume;
    },
    getSfxVolume() {
      return sfxVolume;
    },
    getBuildPresets() {
      return state.buildPresets || { farm: null, boss: null, cls: null };
    },
    saveBuildPreset(slotKey) {
      if (!["farm", "boss", "cls"].includes(slotKey)) return false;
      if (!state.buildPresets) state.buildPresets = { farm: null, boss: null, cls: null };
      const eqIds = {};
      for (const [k, it] of Object.entries(state.player.equipped || {})) {
        if (it && it.id) eqIds[k] = it.id;
      }
      state.buildPresets[slotKey] = { cls: state.player.cls, eqIds };
      saveProgress();
      const labels = { farm: "Farm", boss: "Boss", cls: "Classe" };
      addFloatText(state.player.x, state.player.y - 34, `Preset ${labels[slotKey]} salvo!`, "#34d399");
      playSfx("coin");
      return true;
    },
    loadBuildPreset(slotKey) {
      const pr = state.buildPresets && state.buildPresets[slotKey];
      if (!pr || typeof pr !== "object") return false;
      if (pr.cls && ["warrior", "archer", "mage"].includes(pr.cls)) {
        state.player.cls = pr.cls;
      }
      const eqIds = pr.eqIds && typeof pr.eqIds === "object" ? pr.eqIds : {};
      for (const [slot, itemId] of Object.entries(eqIds)) {
        const cur = state.player.equipped[slot];
        if (cur && cur.id === itemId) continue;
        const idx = state.inventory.findIndex((it) => it && it.id === itemId);
        if (idx >= 0) {
          const picked = state.inventory.splice(idx, 1)[0];
          if (cur) state.inventory.push(cur);
          state.player.equipped[slot] = picked;
        }
      }
      recalcPlayerStats();
      saveProgress();
      const labels = { farm: "Farm", boss: "Boss", cls: "Classe" };
      addFloatText(state.player.x, state.player.y - 34, `Preset ${labels[slotKey]} equipado!`, "#38bdf8");
      playSfx("levelup");
      return true;
    },
    getSellPrice(item) {
      const mult = item.rarity === "unique" ? 14 : item.rarity === "epic" ? 11 : item.rarity === "rare" ? 8 : item.rarity === "uncommon" ? 5 : 3;
      const base = item.rarity === "unique" ? 180 : item.rarity === "epic" ? 110 : item.rarity === "rare" ? 60 : item.rarity === "uncommon" ? 25 : 10;
      return base + ((item.atk || 0) + (item.def || 0)) * mult;
    },
    sellItem(invIdx) {
      const item = state.inventory[invIdx];
      if (!item) return 0;
      const price = this.getSellPrice(item);
      state.inventory.splice(invIdx, 1);
      state.gold += price;
      addFloatText(state.player.x, state.player.y - 26, `+${price} Ouro`, "#fbbf24");
      playSfx("coin");
      saveProgress();
      return price;
    },
    sellByRarity(targetRarity) {
      // targetRarity: 'common' | 'uncommon' | 'rare' | 'epic' (Unique sempre manual um a um!)
      const keep = [];
      let total = 0;
      let count = 0;
      for (const item of state.inventory) {
        const shouldSell = item.rarity !== "unique" && (
          targetRarity === "non_unique" ? true : item.rarity === targetRarity
        );
        if (shouldSell) {
          total += this.getSellPrice(item);
          count++;
        } else {
          keep.push(item);
        }
      }
      if (count > 0) {
        state.inventory = keep;
        state.gold += total;
        addFloatText(state.player.x, state.player.y - 28, `Vendeu ${count}: +${total} Ouro!`, "#fbbf24");
        playSfx("coin");
        saveProgress();
      }
      return { count, total };
    },
    buyPotion(qty = 1) {
      const q = Math.max(1, Math.min(999, Math.floor(Number(qty) || 1)));
      const space = Math.max(0, 999 - state.potions);
      if (space <= 0) {
        addFloatText(state.player.x, state.player.y - 24, "Limite: 999 Poções HP!", "#fbbf24");
        return 0;
      }
      const maxAfford = Math.floor(state.gold / 15);
      const actual = Math.min(q, space, maxAfford);
      if (actual <= 0) {
        addFloatText(state.player.x, state.player.y - 24, "Ouro insuficiente!", "#f87171");
        return 0;
      }
      state.gold -= actual * 15;
      state.potions = Math.min(999, state.potions + actual);
      addFloatText(state.player.x, state.player.y - 24, `+${actual} Poção HP`, "#ef4444");
      playSfx("coin");
      saveProgress();
      return actual;
    },
    buyMpPotion(qty = 1) {
      const q = Math.max(1, Math.min(999, Math.floor(Number(qty) || 1)));
      const space = Math.max(0, 999 - state.mpPotions);
      if (space <= 0) {
        addFloatText(state.player.x, state.player.y - 24, "Limite: 999 Poções MP!", "#fbbf24");
        return 0;
      }
      const maxAfford = Math.floor(state.gold / 15);
      const actual = Math.min(q, space, maxAfford);
      if (actual <= 0) {
        addFloatText(state.player.x, state.player.y - 24, "Ouro insuficiente!", "#f87171");
        return 0;
      }
      state.gold -= actual * 15;
      state.mpPotions = Math.min(999, state.mpPotions + actual);
      addFloatText(state.player.x, state.player.y - 24, `+${actual} Poção MP`, "#c084fc");
      playSfx("coin");
      saveProgress();
      return actual;
    },
    buyAtkPotion(qty = 1) {
      const q = Math.max(1, Math.min(99, Math.floor(Number(qty) || 1)));
      const cost = 35;
      const actual = Math.min(q, 99 - (state.atkPotions || 0), Math.floor(state.gold / cost));
      if (actual <= 0) { addFloatText(state.player.x, state.player.y - 24, "Ouro insuficiente!", "#f87171"); return 0; }
      state.gold -= actual * cost;
      state.atkPotions = (state.atkPotions || 0) + actual;
      addFloatText(state.player.x, state.player.y - 24, `+${actual} Poção Ataque`, "#fb923c");
      playSfx("coin"); saveProgress(); return actual;
    },
    buyAgiPotion(qty = 1) {
      const q = Math.max(1, Math.min(99, Math.floor(Number(qty) || 1)));
      const cost = 35;
      const actual = Math.min(q, 99 - (state.agiPotions || 0), Math.floor(state.gold / cost));
      if (actual <= 0) { addFloatText(state.player.x, state.player.y - 24, "Ouro insuficiente!", "#f87171"); return 0; }
      state.gold -= actual * cost;
      state.agiPotions = (state.agiPotions || 0) + actual;
      addFloatText(state.player.x, state.player.y - 24, `+${actual} Poção Agilidade`, "#4ade80");
      playSfx("coin"); saveProgress(); return actual;
    },
    buyIntPotion(qty = 1) {
      const q = Math.max(1, Math.min(99, Math.floor(Number(qty) || 1)));
      const cost = 35;
      const actual = Math.min(q, 99 - (state.intPotions || 0), Math.floor(state.gold / cost));
      if (actual <= 0) { addFloatText(state.player.x, state.player.y - 24, "Ouro insuficiente!", "#f87171"); return 0; }
      state.gold -= actual * cost;
      state.intPotions = (state.intPotions || 0) + actual;
      addFloatText(state.player.x, state.player.y - 24, `+${actual} Poção Inteligência`, "#38bdf8");
      playSfx("coin"); saveProgress(); return actual;
    },
    openPotionShop() {
      if (state.area !== "town" || state.townRoom !== "market") {
        addFloatText(state.player.x, state.player.y - 30, "Vá até o Alquimista (Norte · Lojas)!", "#f59e0b");
        state.lastNotice = "Para comprar poções, vá até o Alquimista (Norte da Praça · Lojas).";
        return false;
      }
      state.modal = { type: "potionShop" };
      return true;
    },
    openShop() {
      if (state.area !== "town" || state.townRoom !== "market") {
        addFloatText(state.player.x, state.player.y - 30, "Vá até o Mercador (Norte · Lojas)!", "#f59e0b");
        state.lastNotice = "Para vender itens, vá até o Mercador (Norte da Praça · Lojas).";
        return false;
      }
      state.modal = { type: "shop" };
      return true;
    },
    equipItem(invIdx) {
      const item = state.inventory[invIdx];
      if (!item) return;
      const blockReason = getEquipBlockReason(item);
      if (blockReason) {
        addFloatText(state.player.x, state.player.y - 32, blockReason, "#ef4444");
        state.lastNotice = `${item.name}: ${blockReason}`;
        state.modal = { type: "equipReqWarning", item, reason: blockReason };
        playSfx("hurt");
        return;
      }
      const slot = item.slot === "weapon" ? item.weaponClass : item.slot;
      const old = state.player.equipped[slot];
      state.player.equipped[slot] = item;
      state.inventory.splice(invIdx, 1);
      if (old) state.inventory.push(old);
      recalcMaxHp();
      saveProgress();
    },
    equipBest() {
      const score = (it) => (it.atk || 0) * 1.2 + (it.def || 0) + (it.spd || 0) * 0.25;
      const isUniq = (it) => !!it && it.rarity === "unique";
      let swaps = 0;
      const pendingPrompts = [];
      const slots = Object.keys(state.player.equipped);
      for (const slot of slots) {
        const cur = state.player.equipped[slot];
        const curIsUniq = isUniq(cur);
        const curScore = cur ? score(cur) : -1;

        let bestUniqIdx = -1;
        let bestUniqScore = curIsUniq ? curScore : -1;
        let bestAnyIdx = -1;
        let bestAnyScore = curScore;

        for (let i = 0; i < state.inventory.length; i++) {
          const it = state.inventory[i];
          if (!canEquipItem(it)) continue;
          const itSlot = it.slot === "weapon" ? it.weaponClass : it.slot;
          if (itSlot !== slot) continue;
          const sc = score(it);
          if (isUniq(it)) {
            if (sc > bestUniqScore) {
              bestUniqScore = sc;
              bestUniqIdx = i;
            }
          } else if (sc > bestAnyScore) {
            bestAnyScore = sc;
            bestAnyIdx = i;
          }
        }

        if (bestUniqIdx !== -1) {
          const old = state.player.equipped[slot];
          state.player.equipped[slot] = state.inventory[bestUniqIdx];
          state.inventory.splice(bestUniqIdx, 1);
          if (old) state.inventory.push(old);
          swaps++;
        } else if (bestAnyIdx !== -1) {
          if (curIsUniq) {
            // Equipped Unique has priority: ask player before replacing with inferior quality
            pendingPrompts.push({
              slot,
              current: cur,
              candidate: state.inventory[bestAnyIdx]
            });
          } else {
            const old = state.player.equipped[slot];
            state.player.equipped[slot] = state.inventory[bestAnyIdx];
            state.inventory.splice(bestAnyIdx, 1);
            if (old) state.inventory.push(old);
            swaps++;
          }
        }
      }
      recalcMaxHp();
      saveProgress();
      if (pendingPrompts.length > 0) {
        state.modal = { type: "confirmEquipReplace", queue: pendingPrompts };
      }
      addFloatText(
        state.player.x,
        state.player.y - 32,
        swaps > 0 ? `${swaps} Melhor(es) Equipado(s)!` : pendingPrompts.length > 0 ? "Confirme substituição de Único!" : "Já está com os melhores!",
        pendingPrompts.length > 0 ? "#f59e0b" : "#4ade80"
      );
      if (swaps > 0) playSfx("levelup");
      return swaps;
    },
    confirmEquipReplace(accept) {
      if (!state.modal || state.modal.type !== "confirmEquipReplace" || !Array.isArray(state.modal.queue)) return;
      const entry = state.modal.queue.shift();
      if (accept && entry && entry.candidate) {
        const idx = state.inventory.findIndex(it => it && it.id === entry.candidate.id);
        if (idx !== -1 && canEquipItem(state.inventory[idx])) {
          const old = state.player.equipped[entry.slot];
          state.player.equipped[entry.slot] = state.inventory[idx];
          state.inventory.splice(idx, 1);
          if (old) state.inventory.push(old);
          recalcMaxHp();
          playSfx("levelup");
          addFloatText(state.player.x, state.player.y - 32, `${entry.candidate.name} equipado!`, "#4ade80");
          saveProgress();
        }
      }
      if (state.modal.queue.length === 0) {
        state.modal = null;
      }
    },
    markViewportDirty,
    triggerDash,
    getPlayerSpeed,
    setTouchMove(x, y) { touchMove.x = x; touchMove.y = y; },
    setTouchAttack(v) { touchAttack = !!v; },
    press(key) {
      if (key === "Enter" && state.scene === "title") startGame();
      else if (key === "Space") performAttack();
      else keysDown.add(key);
    },
    hold(key, ms) {
      keysDown.add(key);
      keyTimers[key] = ms / 1000;
    },
    step(dt) {
      for (const k of Object.keys(keyTimers)) {
        keyTimers[k] -= dt;
        if (keyTimers[k] <= 0) {
          keysDown.delete(k);
          delete keyTimers[k];
        }
      }
      stepSimulation(dt);
      render();
    }
  };

  function syncEnvironmentMusic() {
    if (!window.GameMusic) return;
    if (state.scene !== "play") return;
    let env = "plaza";
    if (state.area === "town") {
      env = "town";
    } else if (state.dungeon) {
      const room = state.dungeon.rooms.get(state.dungeon.currentKey);
      if (room && room.type === "boss" && !state.dungeon.bossDefeated) {
        env = "boss";
      } else if (room && room.type === "chest") {
        env = "chest";
      } else {
        const bId = state.dungeon.biome && state.dungeon.biome.id ? state.dungeon.biome.id : "crypt";
        env = `biome_${bId}`;
      }
    }
    window.GameMusic.setEnvironment(env);
  }

  // Unlock Web Audio soundtrack on first user gesture
  const unlockMusicOnce = () => {
    if (window.GameMusic) {
      window.GameMusic.unlock();
      syncEnvironmentMusic();
    }
  };
  window.addEventListener("pointerdown", unlockMusicOnce, { passive: true });
  window.addEventListener("keydown", unlockMusicOnce, { passive: true });

  let lastTs = performance.now();
  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    try {
      syncEnvironmentMusic();
      window.game.step(dt);
      if (window.updateHUD) window.updateHUD(ts);
    } catch (err) {
      console.error("[Dungeon Decent loop error]", err);
    }
  }
  requestAnimationFrame(loop);
})();
