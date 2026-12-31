// Procedural Dungeon Generator & Loot Tables
(function () {
  const ROOM_W = 540;
  const ROOM_H = 380;

  const BIOMES = [
    {
      id: "crypt",
      name: "Cripta de Pedra",
      tint: null,
      accent: "#cbd5e1",
      ambient: null,
      patchColor: "rgba(100, 116, 139, 0.14)",
      patchColor2: "rgba(30, 41, 59, 0.22)",
      moteColor: "rgba(125, 211, 252, 0.32)"
    },
    {
      id: "forest",
      name: "Bosque Sombrio",
      tint: "rgba(22, 101, 52, 0.22)",
      accent: "#4ade80",
      ambient: null,
      patchColor: "rgba(34, 197, 94, 0.16)",
      patchColor2: "rgba(20, 83, 45, 0.24)",
      moteColor: "rgba(134, 239, 172, 0.42)"
    },
    {
      id: "flooded",
      name: "Catacumbas Submersas",
      tint: "rgba(14, 116, 144, 0.26)",
      accent: "#38bdf8",
      ambient: null,
      patchColor: "rgba(56, 189, 248, 0.18)",
      patchColor2: "rgba(12, 74, 110, 0.26)",
      moteColor: "rgba(125, 211, 252, 0.42)"
    },
    {
      id: "magma",
      name: "Forja Magmática",
      tint: "rgba(154, 52, 18, 0.28)",
      accent: "#fb923c",
      ambient: null,
      patchColor: "rgba(251, 146, 60, 0.22)",
      patchColor2: "rgba(124, 45, 18, 0.28)",
      moteColor: "rgba(253, 186, 116, 0.46)"
    },
    {
      id: "frost",
      name: "Caverna Glacial",
      tint: "rgba(125, 211, 252, 0.22)",
      accent: "#7dd3fc",
      ambient: null,
      patchColor: "rgba(186, 230, 253, 0.20)",
      patchColor2: "rgba(56, 189, 248, 0.16)",
      moteColor: "rgba(224, 242, 254, 0.48)"
    },
    {
      id: "ruins",
      name: "Ruínas Áridas",
      tint: "rgba(161, 98, 7, 0.24)",
      accent: "#facc15",
      ambient: null,
      patchColor: "rgba(250, 204, 21, 0.16)",
      patchColor2: "rgba(113, 63, 18, 0.24)",
      moteColor: "rgba(254, 240, 138, 0.38)"
    },
    {
      id: "swamp",
      name: "Pântano Venenoso",
      tint: "rgba(63, 98, 18, 0.26)",
      accent: "#a3e635",
      ambient: null,
      patchColor: "rgba(163, 230, 53, 0.16)",
      patchColor2: "rgba(88, 28, 135, 0.18)",
      moteColor: "rgba(190, 242, 100, 0.40)"
    },
    {
      id: "arcane",
      name: "Santuário Arcano",
      tint: "rgba(88, 28, 135, 0.26)",
      accent: "#c084fc",
      ambient: null,
      patchColor: "rgba(192, 132, 252, 0.18)",
      patchColor2: "rgba(67, 56, 202, 0.22)",
      moteColor: "rgba(216, 180, 254, 0.46)"
    },
    {
      id: "ash",
      name: "Bastião das Cinzas",
      tint: "rgba(39, 39, 42, 0.30)",
      accent: "#f87171",
      ambient: null,
      patchColor: "rgba(248, 113, 113, 0.16)",
      patchColor2: "rgba(24, 24, 27, 0.28)",
      moteColor: "rgba(252, 165, 165, 0.40)"
    },
    {
      id: "citadel",
      name: "Cidadela do Marco",
      tint: "rgba(127, 29, 29, 0.28)",
      accent: "#fbbf24",
      ambient: null,
      patchColor: "rgba(251, 191, 36, 0.18)",
      patchColor2: "rgba(127, 29, 29, 0.24)",
      moteColor: "rgba(253, 224, 71, 0.44)"
    }
  ];

  function getBiomeForLevel(level) {
    const lv = Math.max(1, Math.floor(level || 1));
    return BIOMES[(lv - 1) % BIOMES.length];
  }

  // Deterministic 2D value noise (FastNoise Lite style, zero external dependencies)
  function _hash2D(ix, iy, seed) {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed | 0, 1442695041);
    h = (h ^ (h >>> 13)) >>> 0;
    h = Math.imul(h, 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function _fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function noise2D(x, y, seed = 0) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = _fade(fx);
    const v = _fade(fy);

    const n00 = _hash2D(ix, iy, seed);
    const n10 = _hash2D(ix + 1, iy, seed);
    const n01 = _hash2D(ix, iy + 1, seed);
    const n11 = _hash2D(ix + 1, iy + 1, seed);

    const nx0 = n00 + (n10 - n00) * u;
    const nx1 = n01 + (n11 - n01) * u;
    return nx0 + (nx1 - nx0) * v;
  }

  function fbm2D(x, y, seed = 0, octaves = 2) {
    let value = 0;
    let amp = 1;
    let freq = 1;
    let maxAmp = 0;
    const oct = Math.max(1, Math.min(6, octaves | 0));
    for (let i = 0; i < oct; i++) {
      value += noise2D(x * freq, y * freq, seed + i * 1013) * amp;
      maxAmp += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return value / maxAmp;
  }

  const ITEM_POOL = {
    sword: [
      { name: "Espada de Ferro", col: 0, row: 0, atk: 4, def: 0, rarity: "common" },
      { name: "Lâmina de Aço", col: 1, row: 0, atk: 7, def: 1, rarity: "uncommon" },
      { name: "Espada Rubi", col: 3, row: 0, atk: 12, def: 2, rarity: "rare" },
      { name: "Lâmina do Demônio", col: 16, row: 0, atk: 22, def: 5, rarity: "unique" }
    ],
    bow: [
      { name: "Arco de Caça", iconSrc: "assets/bows_v2/bow_0.png", col: 0, row: 4, atk: 4, def: 0, rarity: "common" },
      { name: "Arco Composto", iconSrc: "assets/bows_v2/bow_1.png", col: 1, row: 4, atk: 8, def: 0, rarity: "uncommon" },
      { name: "Arco Élfico", iconSrc: "assets/bows_v2/bow_2.png", col: 2, row: 4, atk: 13, def: 1, rarity: "rare" },
      { name: "Arco Eclipse", iconSrc: "assets/bows_v2/bow_3.png", col: 3, row: 4, atk: 24, def: 3, rarity: "unique" }
    ],
    staff: [
      { name: "Cajado de Carvalho", col: 15, row: 24, atk: 5, def: 0, rarity: "common" },
      { name: "Cajado Arcano", col: 16, row: 24, atk: 9, def: 1, rarity: "uncommon" },
      { name: "Cetro Flamejante", col: 18, row: 24, atk: 15, def: 2, rarity: "rare" },
      { name: "Cajado do Abismo", col: 20, row: 24, atk: 26, def: 4, rarity: "unique" }
    ],
    armor: [
      { name: "Peitoral de Couro", sheet: "equip", col: 6, row: 4, iconSrc: "assets/items_pack/item224.png", atk: 0, def: 3, rarity: "common" },
      { name: "Cota de Malha", sheet: "equip", col: 4, row: 5, iconSrc: "assets/items_pack/item221.png", atk: 1, def: 6, rarity: "uncommon" },
      { name: "Armadura Real", sheet: "equip", col: 10, row: 5, iconSrc: "assets/items_pack/item220.png", atk: 2, def: 10, rarity: "rare" },
      { name: "Égide Sangrenta", sheet: "equip", col: 1, row: 7, iconSrc: "assets/items_pack/item234.png", atk: 5, def: 18, rarity: "unique" }
    ],
    helmet: [
      { name: "Elmo de Ferro", sheet: "equip", col: 0, row: 0, iconSrc: "assets/items_pack/item296.png", atk: 0, def: 2, rarity: "common" },
      { name: "Elmo de Aço", sheet: "equip", col: 3, row: 0, iconSrc: "assets/items_pack/item298.png", atk: 0, def: 4, rarity: "uncommon" },
      { name: "Elmo do Cavaleiro", sheet: "equip", col: 7, row: 0, iconSrc: "assets/items_pack/item204.png", atk: 1, def: 7, rarity: "rare" },
      { name: "Coroa Demoníaca", sheet: "equip", col: 8, row: 1, iconSrc: "assets/items_pack/item203.png", atk: 4, def: 13, rarity: "unique" }
    ],
    legs: [
      { name: "Calças de Couro", col: 2, row: 7, iconSrc: "assets/items_pack/item241.png", atk: 0, def: 2, rarity: "common" },
      { name: "Perneiras de Aço", col: 3, row: 7, iconSrc: "assets/items_pack/item245.png", atk: 0, def: 5, rarity: "uncommon" },
      { name: "Grevas Reais", col: 4, row: 7, iconSrc: "assets/items_pack/item249.png", atk: 1, def: 8, rarity: "rare" },
      { name: "Grevas do Abismo", col: 5, row: 7, iconSrc: "assets/items_pack/item243.png", atk: 3, def: 14, rarity: "unique" }
    ],
    boots: [
      { name: "Botas de Couro", sheet: "equip", col: 8, row: 2, iconSrc: "assets/items_pack/item261.png", atk: 0, def: 1, spd: 8, rarity: "common" },
      { name: "Botas Reforçadas", sheet: "equip", col: 9, row: 2, iconSrc: "assets/items_pack/item267.png", atk: 0, def: 3, spd: 14, rarity: "uncommon" },
      { name: "Botas Rúnicas", sheet: "equip", col: 11, row: 2, iconSrc: "assets/items_pack/item271.png", atk: 1, def: 5, spd: 22, rarity: "rare" },
      { name: "Botas das Sombras", sheet: "equip", col: 2, row: 3, iconSrc: "assets/items_pack/item266.png", atk: 3, def: 9, spd: 34, rarity: "unique" }
    ],
    shield: [
      { name: "Escudo de Madeira", col: 16, row: 5, atk: 0, def: 2, rarity: "common" },
      { name: "Escudo de Aço", col: 17, row: 5, atk: 0, def: 5, rarity: "uncommon" },
      { name: "Escudo Rubi", col: 18, row: 5, atk: 1, def: 9, rarity: "rare" },
      { name: "Baluarte Único", col: 19, row: 5, atk: 4, def: 16, rarity: "unique" }
    ],
    gloves: [
      { name: "Luvas de Couro", sheet: "gloves", col: 0, row: 0, iconSrc: "assets/items_pack/item289.png", atk: 1, def: 1, rarity: "common" },
      { name: "Manoplas de Ferro", sheet: "gloves", col: 1, row: 0, iconSrc: "assets/items_pack/item291.png", atk: 2, def: 3, rarity: "uncommon" },
      { name: "Luvas Rúnicas", sheet: "gloves", col: 2, row: 0, iconSrc: "assets/items_pack/item292.png", atk: 4, def: 5, rarity: "rare" },
      { name: "Garras do Abismo", sheet: "gloves", col: 3, row: 0, iconSrc: "assets/items_pack/item293.png", atk: 8, def: 9, rarity: "unique" }
    ],
    ring: [
      { name: "Anel de Bronze", sheet: "equip", col: 4, row: 3, atk: 1, def: 1, rarity: "common" },
      { name: "Anel de Prata", sheet: "equip", col: 5, row: 3, atk: 3, def: 2, rarity: "uncommon" },
      { name: "Anel de Safira", sheet: "equip", col: 6, row: 3, atk: 6, def: 4, rarity: "rare" },
      { name: "Anel do Soberano", sheet: "equip", col: 7, row: 3, atk: 12, def: 8, rarity: "unique" }
    ],
    necklace: [
      { name: "Amuleto Simples", sheet: "equip", col: 4, row: 1, atk: 1, def: 1, rarity: "common" },
      { name: "Colar Rúnico", sheet: "equip", col: 5, row: 1, atk: 3, def: 3, rarity: "uncommon" },
      { name: "Amuleto Real", sheet: "equip", col: 6, row: 1, atk: 5, def: 5, rarity: "rare" },
      { name: "Coração Demoníaco", sheet: "equip", col: 7, row: 1, atk: 10, def: 10, rarity: "unique" }
    ]
  };

  const ENCHANT_POOL = [
    { id: "lifesteal", name: "Sanguinário", desc: "+8% Roubo de Vida", stat: "lifesteal", val: 0.08 },
    { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
    { id: "mana", name: "Arcano", desc: "+3 Mana por golpe", stat: "manaOnHit", val: 3 },
    { id: "thorns", name: "Espinhoso", desc: "Reflete 5 de dano", stat: "thorns", val: 5 },
    { id: "greed", name: "Ganância", desc: "+25% Ouro nos drops", stat: "goldBonus", val: 0.25 }
  ];

  function getUniqueChance(level) {
    const base = window.tune.base_unique_chance;
    const perLv = window.tune.unique_chance_per_level;
    return Math.min(0.65, base + (level - 1) * perLv);
  }

  const ARSENAL_DIR = "assets/rpg_arsenal/Icons_no_background/";
  const UNIQUE_ARSENAL_ICONS = {
    sword: `${ARSENAL_DIR}swords/rpg_icons49.png`,
    bow: "assets/bows_v2/bow_3.png",
    staff: `${ARSENAL_DIR}staffs/rpg_icons79.png`,
    ring: `${ARSENAL_DIR}rings_and_necklaces/rpg_icons13.png`,
    necklace: `${ARSENAL_DIR}rings_and_necklaces/rpg_icons17.png`
  };

  function buildItemFromTemplate(cat, level, tier, forceEnchant, isEpic = false) {
    const pool = ITEM_POOL[cat];
    const template = pool[tier];
    const isWeapon = cat === "sword" || cat === "bow" || cat === "staff";
    const levelBonus = Math.floor((level - 1) * (tier === 3 ? 3 : isEpic ? 2.1 : 1.5));

    const enchantChance = forceEnchant ? 1.0 : (tier === 3 ? 0.65 : isEpic ? 0.45 : Math.min(0.45, 0.08 + level * 0.03 + tier * 0.06));
    const enchant = Math.random() < enchantChance
      ? ENCHANT_POOL[Math.floor(Math.random() * ENCHANT_POOL.length)]
      : null;

    const maxDur = tier === 3 ? 280 : isEpic ? 250 : tier === 2 ? 220 : tier === 1 ? 175 : 140;
    const iconSrc = (tier === 3 && UNIQUE_ARSENAL_ICONS[cat]) ? UNIQUE_ARSENAL_ICONS[cat] : (template.iconSrc || null);
    let reqAttr = null;
    if (tier === 3) {
      if (cat === "sword") reqAttr = { attr: "str", label: "FOR", val: 12 + level * 2 };
      else if (cat === "bow") reqAttr = { attr: "dex", label: "DES", val: 12 + level * 2 };
      else if (cat === "staff") reqAttr = { attr: "int", label: "INT", val: 12 + level * 2 };
      else if (cat === "boots" || cat === "gloves") reqAttr = { attr: "dex", label: "DES", val: 10 + level * 2 };
      else if (cat === "ring") reqAttr = { attr: "luck", label: "SOR", val: 10 + level * 2 };
      else if (cat === "necklace") reqAttr = { attr: "wis", label: "SAB", val: 10 + level * 2 };
      else reqAttr = { attr: "con", label: "CON", val: 10 + level * 2 };
    }
    const baseAtk = template.atk + (isWeapon ? levelBonus : Math.floor(levelBonus * 0.3));
    const baseDef = template.def + (!isWeapon ? levelBonus : Math.floor(levelBonus * 0.2));
    const finalAtk = isEpic ? Math.max(baseAtk + 1, Math.round(baseAtk * 1.45)) : baseAtk;
    const finalDef = isEpic ? (baseDef > 0 ? Math.max(baseDef + 1, Math.round(baseDef * 1.45)) : 0) : baseDef;
    const finalSpd = template.spd ? (isEpic ? Math.round(template.spd * 1.35) : template.spd) : 0;
    return {
      id: "item_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
      slot: isWeapon ? "weapon" : cat,
      weaponClass: cat === "sword" ? "warrior" : cat === "bow" ? "archer" : cat === "staff" ? "mage" : null,
      name: (isEpic ? `${template.name} Épico` : template.name) + (level > 1 && (tier >= 2 || isEpic) ? ` +${level - 1}` : "") + (enchant ? ` [${enchant.name}]` : ""),
      col: template.col,
      row: template.row,
      sheet: template.sheet || "items",
      iconSrc,
      reqAttr,
      atk: finalAtk,
      def: finalDef,
      spd: finalSpd,
      dur: maxDur,
      maxDur,
      enchant: enchant ? { ...enchant } : null,
      rarity: isEpic ? "epic" : template.rarity,
      tier: tier,
      gemSlots: tier === 3 ? 3 : (isEpic ? 1 : 0),
      gems: [],
      embeddedGem: false,
      level: level
    };
  }

  function rollLootItem(level, fromBossChest, opts = {}) {
    // Mobs comuns e baus normais nunca dropam itens unicos;
    // Bau Pos-Boss usa getUniqueChance(level) (harmonizado com o drop garantido do Boss de marco a cada 10 niveis)
    if (fromBossChest && Math.random() < getUniqueChance(level)) {
      return rollUniqueEnchantedItem(
        level,
        opts.dominantClass || "warrior",
        opts.lastUniqueSlot || null,
        false
      );
    }
    const categories = ["sword", "bow", "staff", "armor", "helmet", "boots", "shield", "legs", "gloves", "ring", "necklace"];
    const cat = categories[Math.floor(Math.random() * categories.length)];
    const epicChance = Math.min(0.18, 0.05 + level * 0.012) * (fromBossChest ? 1.4 : 1.0);
    if (Math.random() < epicChance) {
      return buildItemFromTemplate(cat, level, 2, false, true);
    }
    const r = Math.random();
    let tier = 0;
    if (r < Math.min(0.40, 0.12 + level * 0.04)) {
      tier = 2; // Rare
    } else if (r < 0.58) {
      tier = 1; // Uncommon
    } else {
      tier = 0; // Common
    }
    const item = buildItemFromTemplate(cat, level, tier, false, false);
    const embedChance = (typeof window !== "undefined" && window.GemSystem) ? window.GemSystem.COMMON_EMBED_CHANCE : 0.00005;
    if (tier < 3 && Math.random() < embedChance) {
      const elements = ["fire", "water", "earth", "air"];
      const el = (typeof window !== "undefined" && window.GemSystem)
        ? window.GemSystem.randomElement()
        : elements[Math.floor(Math.random() * elements.length)];
      item.gems = [el];
      item.gemSlots = 1;
      item.embeddedGem = true;
    }
    return item;
  }

  function rollUniqueEnchantedItem(level, dominantClass = "warrior", lastUniqueSlot = null, forceEnchant = true) {
    const slotGroups = ["weapon", "helmet", "armor", "legs", "boots", "shield", "gloves", "ring", "necklace"]
      .filter((s) => s !== lastUniqueSlot);
    const chosenSlot = slotGroups[Math.floor(Math.random() * slotGroups.length)];

    let cat = chosenSlot;
    if (chosenSlot === "weapon") {
      const domCat = dominantClass === "archer" ? "bow" : dominantClass === "mage" ? "staff" : "sword";
      const others = ["sword", "bow", "staff"].filter((c) => c !== domCat);
      // +50% de chance a mais de dropar arma compativel com a classe mais jogada (75% vs 12.5%/12.5%)
      cat = Math.random() < 0.75 ? domCat : others[Math.floor(Math.random() * others.length)];
    }
    return buildItemFromTemplate(cat, level, 3, forceEnchant);
  }

  const BIOME_ELEMENT_MAP = {
    crypt: "earth",
    ruins: "earth",
    swamp: "earth",
    flooded: "water",
    frost: "water",
    magma: "fire",
    ash: "fire",
    forest: "air",
    arcane: "air",
    citadel: null
  };

  function pickMonsterElement(level, biomeId) {
    const bId = biomeId || getBiomeForLevel(Math.max(1, Math.floor(level || 1))).id;
    const mapped = BIOME_ELEMENT_MAP[bId];
    if (mapped) return mapped;
    const all = ["fire", "water", "earth", "air"];
    return all[Math.floor(Math.random() * all.length)];
  }

  function makeMonster(kind, level, x, y, isBoss, biomeId) {
    const hpScale = Math.pow(window.tune.monster_hp_scale, level - 1);
    const dmgScale = Math.pow(window.tune.monster_dmg_scale, level - 1);
    const element = pickMonsterElement(level, biomeId);
    const isArcherSkel = kind === "skeleton" && !isBoss && level >= 1.3 && Math.random() < 0.5;

    const slimeVariants = [
      { name: "Slime", sprite: "slime" },
      { name: "Slime Magmático", sprite: "slime_fire" },
      { name: "Slime Glacial", sprite: "slime_frost" }
    ];
    const slimePick = slimeVariants[Math.floor(Math.random() * slimeVariants.length)];
    const orcVariants = [
      { name: "Orc Guerreiro", sprite: "orc" },
      { name: "Orc Berserker", sprite: "orc_berserker" },
      { name: "Orc Senhor da Guerra", sprite: "orc_warlord" }
    ];
    const orcPick = orcVariants[Math.floor(Math.random() * orcVariants.length)];
    const useVampire = !isBoss && Math.random() < 0.45;

    const defs = {
      slime: {
        name: slimePick.name,
        sprite: slimePick.sprite,
        hp: 42,
        dmg: 8,
        speed: 68,
        range: 38,
        atkCd: 1.25,
        xp: 16,
        gold: 9,
        scale: 1.25,
        attackMode: "melee",
        knockback: 0,
        stunChance: 0,
        stunDur: 0,
        inflictStatus: true
      },
      skeleton: {
        name: isArcherSkel ? "Skeleton Arqueiro" : "Skeleton",
        sprite: "skeleton",
        hp: isArcherSkel ? 52 : 60,
        dmg: isArcherSkel ? 11 : 12,
        speed: isArcherSkel ? 82 : 88,
        range: isArcherSkel ? 165 : 42,
        atkCd: isArcherSkel ? 1.35 : 1.15,
        xp: 22,
        gold: 14,
        scale: 1.45,
        attackMode: isArcherSkel ? "ranged" : "melee",
        projKind: isArcherSkel ? "monster_arrow" : null,
        projSpeed: 285,
        knockback: isArcherSkel ? 10 : 8,
        stunChance: 0,
        stunDur: 0,
        inflictStatus: isArcherSkel
      },
      orc: {
        name: orcPick.name,
        sprite: orcPick.sprite,
        hp: 86,
        dmg: 15,
        speed: 80,
        range: 46,
        atkCd: 1.2,
        xp: 30,
        gold: 18,
        scale: 1.35,
        attackMode: "melee",
        knockback: 38,
        stunChance: 0.30,
        stunDur: 0.65,
        inflictStatus: false
      },
      blood_monster: {
        name: useVampire ? "Vampiro Sanguinário" : "Blood Monster",
        sprite: useVampire ? "vampire" : "blood_monster",
        hp: 104,
        dmg: 18,
        speed: 96,
        range: 46,
        atkCd: 1.05,
        xp: 36,
        gold: 22,
        scale: 1.25,
        attackMode: "melee",
        knockback: 16,
        stunChance: 0,
        stunDur: 0,
        inflictStatus: true
      },
      mimic: {
        name: "Baú Mímico",
        sprite: "blood_monster",
        hp: 145,
        dmg: 22,
        speed: 102,
        range: 48,
        atkCd: 0.95,
        xp: 65,
        gold: 65,
        scale: 1.38,
        attackMode: "melee",
        knockback: 30,
        stunChance: 0.25,
        stunDur: 0.60,
        inflictStatus: true
      },
      skeleton_mage: {
        name: "Skeleton Mage",
        sprite: "skeleton_mage",
        hp: 90,
        dmg: 20,
        speed: 80,
        range: 185,
        atkCd: 1.35,
        xp: 42,
        gold: 26,
        scale: 1.5,
        attackMode: "ranged",
        projKind: "monster_orb",
        projSpeed: 245,
        knockback: 18,
        stunChance: element === "earth" || element === "air" ? 0.22 : 0,
        stunDur: 0.55,
        inflictStatus: true
      },
      demon: {
        name: isBoss ? (level % 10 === 0 ? "Guardião Abissal (Boss Único)" : "Demon Lord (Boss)") : "Demon",
        sprite: "demon",
        hp: isBoss ? (level % 10 === 0 ? 760 : 290) : 145,
        dmg: isBoss ? (level % 10 === 0 ? 17 : 21) : 22,
        speed: isBoss ? (level % 10 === 0 ? 80 : 86) : 88,
        range: isBoss ? (level % 10 === 0 ? 98 : 68) : 52,
        atkCd: isBoss ? (level % 10 === 0 ? 2.1 : 1.85) : 1.08,
        xp: isBoss ? (level % 10 === 0 ? 340 : 120) : 52,
        gold: isBoss ? (level % 10 === 0 ? 280 : 95) : 36,
        scale: isBoss ? (level % 10 === 0 ? 3.15 : 1.75) : 1.35,
        attackMode: isBoss ? "hybrid" : "melee",
        projKind: isBoss ? "boss_orb" : null,
        projSpeed: 255,
        knockback: isBoss ? 46 : 26,
        stunChance: isBoss ? 0.42 : 0.20,
        stunDur: isBoss ? 0.80 : 0.55,
        inflictStatus: true
      }
    };

    const isMilestoneBoss = !!(isBoss && level % 10 === 0);
    const d = defs[kind];
    const maxHp = Math.round(d.hp * hpScale);
    return {
      id: "m_" + Math.random().toString(36).slice(2, 9),
      kind,
      name: d.name,
      sprite: d.sprite,
      element,
      attackMode: d.attackMode || "melee",
      projKind: d.projKind || null,
      projSpeed: d.projSpeed || 250,
      knockback: d.knockback || 0,
      stunChance: d.stunChance || 0,
      stunDur: d.stunDur || 0,
      inflictStatus: !!d.inflictStatus,
      isBoss: !!isBoss,
      isMilestoneBoss,
      aggro: false,
      aggroRange: isBoss ? 220 : (d.attackMode === "ranged" ? 195 : 150),
      x,
      y,
      hp: maxHp,
      maxHp,
      dmg: Math.round(d.dmg * dmgScale),
      speed: d.speed + Math.min(35, (level - 1) * 3),
      range: d.range,
      atkCd: d.atkCd,
      atkTimer: 0.4 + Math.random() * 0.5,
      anim: "idle",
      animTimer: 0,
      hurtTimer: 0,
      dead: false,
      deathTimer: 0,
      flipX: false,
      xp: Math.round(d.xp * (1 + (level - 1) * 0.25)),
      gold: Math.round(d.gold * (1 + (level - 1) * 0.30)),
      scale: d.scale
    };
  }

  function generateTutorialDungeon(floor) {
    const rooms = new Map();
    const key = (gx, gy) => `${gx},${gy}`;
    const makeRoom = (gx, gy, type, opts = {}) => ({
      gx,
      gy,
      type,
      cleared: opts.cleared ?? false,
      visited: opts.visited ?? false,
      lockedByBoss: opts.lockedByBoss ?? false,
      doors: opts.doors || { n: false, s: false, e: false, w: false },
      monsters: opts.monsters || [],
      drops: opts.drops || [],
      traps: opts.traps || [],
      chest: opts.chest || null,
      stairs: opts.stairs || null,
      stairsUp: opts.stairsUp || null
    });

    if (floor === 1) {
      // Sala inicial limpa (0,0)
      rooms.set(key(0, 0), makeRoom(0, 0, "start", {
        cleared: true,
        visited: true,
        doors: { n: false, s: false, e: true, w: false }
      }));

      // Sala de combate fácil (1,0) com chave dourada garantida no chão
      rooms.set(key(1, 0), makeRoom(1, 0, "combat", {
        doors: { n: false, s: false, e: true, w: true },
        monsters: [
          makeMonster("slime", 1, ROOM_W / 2 + 40, ROOM_H / 2 - 40, false),
          makeMonster("slime", 1, ROOM_W / 2 + 95, ROOM_H / 2 + 35, false)
        ],
        drops: [
          { type: "key", x: ROOM_W / 2 + 65, y: ROOM_H / 2 + 30 }
        ]
      }));

      // Sala de armadilhas de espinhos (2,0) + monstro leve
      rooms.set(key(2, 0), makeRoom(2, 0, "combat", {
        doors: { n: false, s: false, e: true, w: true },
        monsters: [
          makeMonster("slime", 1, ROOM_W - 135, ROOM_H / 2, false)
        ],
        traps: [
          { x: ROOM_W / 2 - 70, y: ROOM_H / 2 - 55, phase: 0, hurtCd: 0 },
          { x: ROOM_W / 2 - 70, y: ROOM_H / 2 + 55, phase: 0, hurtCd: 0 },
          { x: ROOM_W / 2 + 10, y: ROOM_H / 2, phase: 1.4, hurtCd: 0 }
        ]
      }));

      // Sala com escada de descida (3,0)
      rooms.set(key(3, 0), makeRoom(3, 0, "stairs", {
        doors: { n: false, s: false, e: false, w: true },
        monsters: [
          makeMonster("slime", 1, ROOM_W / 2 + 80, ROOM_H / 2 - 55, false),
          makeMonster("skeleton", 1, ROOM_W / 2 + 80, ROOM_H / 2 + 55, false)
        ],
        stairs: { x: ROOM_W - 86, y: 74 }
      }));
    } else if (floor === 2) {
      // Sala inicial (0,0) com escada de subida para o Andar 1
      rooms.set(key(0, 0), makeRoom(0, 0, "start", {
        cleared: true,
        visited: true,
        doors: { n: true, s: true, e: true, w: false },
        stairsUp: { x: 86, y: 74 }
      }));

      // Sala de tesouro trancado por chave (0,-1)
      rooms.set(key(0, -1), makeRoom(0, -1, "treasure", {
        cleared: true,
        doors: { n: false, s: true, e: false, w: false },
        chest: {
          opened: false,
          lockedByKey: true,
          isMimic: false,
          x: ROOM_W / 2,
          y: ROOM_H / 2 - 10
        },
        drops: [
          { type: "gold", amount: 20, x: ROOM_W / 2 - 44, y: ROOM_H / 2 + 38 },
          { type: "gold", amount: 20, x: ROOM_W / 2, y: ROOM_H / 2 + 38 },
          { type: "gold", amount: 20, x: ROOM_W / 2 + 44, y: ROOM_H / 2 + 38 }
        ]
      }));

      // Sala de baú surpresa / Mímico (0,1)
      rooms.set(key(0, 1), makeRoom(0, 1, "treasure", {
        cleared: true,
        doors: { n: true, s: false, e: false, w: false },
        chest: {
          opened: false,
          lockedByKey: false,
          isMimic: Math.random() < 0.5,
          x: ROOM_W / 2,
          y: ROOM_H / 2 - 10
        },
        drops: [
          { type: "gold", amount: 20, x: ROOM_W / 2 - 44, y: ROOM_H / 2 + 38 },
          { type: "gold", amount: 20, x: ROOM_W / 2, y: ROOM_H / 2 + 38 },
          { type: "gold", amount: 20, x: ROOM_W / 2 + 44, y: ROOM_H / 2 + 38 }
        ]
      }));

      // Sala de combate (1,0) com chave extra garantida e armadilhas
      rooms.set(key(1, 0), makeRoom(1, 0, "combat", {
        doors: { n: false, s: false, e: true, w: true },
        monsters: [
          makeMonster("slime", 1.4, ROOM_W / 2 + 60, ROOM_H / 2 - 50, false),
          makeMonster("skeleton", 1.4, ROOM_W / 2 + 60, ROOM_H / 2 + 50, false)
        ],
        drops: [
          { type: "key", x: ROOM_W / 2 - 40, y: ROOM_H / 2 + 40 }
        ],
        traps: [
          { x: ROOM_W / 2 - 60, y: ROOM_H / 2 - 40, phase: 0, hurtCd: 0 },
          { x: ROOM_W / 2 + 120, y: ROOM_H / 2, phase: 1.4, hurtCd: 0 }
        ]
      }));

      // Sala com escada de descida para o Andar 3 (2,0)
      rooms.set(key(2, 0), makeRoom(2, 0, "stairs", {
        doors: { n: false, s: false, e: false, w: true },
        monsters: [
          makeMonster("skeleton", 1.4, ROOM_W / 2 + 80, ROOM_H / 2 - 45, false),
          makeMonster("skeleton", 1.4, ROOM_W / 2 + 80, ROOM_H / 2 + 45, false)
        ],
        stairs: { x: ROOM_W - 86, y: 74 }
      }));
    } else {
      // Andar 3/3: Escada de subida + Boss + Baú pós-boss
      rooms.set(key(0, 0), makeRoom(0, 0, "start", {
        cleared: true,
        visited: true,
        doors: { n: false, s: false, e: true, w: false },
        stairsUp: { x: 86, y: 74 }
      }));

      rooms.set(key(1, 0), makeRoom(1, 0, "boss", {
        doors: { n: false, s: false, e: true, w: true },
        monsters: [
          makeMonster("demon", 1, ROOM_W / 2, ROOM_H / 2 - 20, true),
          makeMonster("skeleton", 1, ROOM_W / 2 - 110, ROOM_H / 2 + 25, false),
          makeMonster("skeleton", 1, ROOM_W / 2 + 110, ROOM_H / 2 + 25, false)
        ]
      }));

      rooms.set(key(2, 0), makeRoom(2, 0, "chest", {
        cleared: true,
        lockedByBoss: true,
        doors: { n: false, s: false, e: false, w: true },
        chest: {
          opened: false,
          x: ROOM_W / 2,
          y: ROOM_H / 2 - 10
        }
      }));
    }

    return buildContinuousFloorLayout({
      level: 1,
      floor,
      maxFloors: 3,
      roomW: ROOM_W,
      roomH: ROOM_H,
      rooms,
      currentKey: key(0, 0),
      bossDefeated: false,
      chestOpened: false,
      seed: 100 + floor,
      biome: getBiomeForLevel(1)
    });
  }

  function buildContinuousFloorLayout(floorObj) {
    const CORRIDOR_LEN = 96;
    const TILE_G = 32;
    const CELL_W = ROOM_W + CORRIDOR_LEN;
    const CELL_H = ROOM_H + CORRIDOR_LEN;
    const rooms = floorObj.rooms;
    const key = (gx, gy) => `${gx},${gy}`;

    let minGx = Infinity, maxGx = -Infinity, minGy = Infinity, maxGy = -Infinity;
    for (const r of rooms.values()) {
      if (r.gx < minGx) minGx = r.gx;
      if (r.gx > maxGx) maxGx = r.gx;
      if (r.gy < minGy) minGy = r.gy;
      if (r.gy > maxGy) maxGy = r.gy;
    }
    const worldW = (maxGx - minGx + 1) * CELL_W - CORRIDOR_LEN;
    const worldH = (maxGy - minGy + 1) * CELL_H - CORRIDOR_LEN;
    const cols = Math.ceil(worldW / TILE_G);
    const rows = Math.ceil(worldH / TILE_G);
    const tileGrid = Array.from({ length: rows }, () => new Uint8Array(cols));

    const carveRect = (rx, ry, rw, rh) => {
      const x0 = Math.max(1, Math.floor(rx / TILE_G));
      const y0 = Math.max(1, Math.floor(ry / TILE_G));
      const x1 = Math.min(cols - 2, Math.floor((rx + rw - 1) / TILE_G));
      const y1 = Math.min(rows - 2, Math.floor((ry + rh - 1) / TILE_G));
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          tileGrid[gy][gx] = 1;
        }
      }
    };

    for (const r of rooms.values()) {
      r.wx = (r.gx - minGx) * CELL_W;
      r.wy = (r.gy - minGy) * CELL_H;
      r.w = ROOM_W;
      r.h = ROOM_H;
      for (const m of r.monsters) {
        m.x += r.wx;
        m.y += r.wy;
        m.homeX = m.x;
        m.homeY = m.y;
      }
      for (const t of r.traps) { t.x += r.wx; t.y += r.wy; }
      for (const d of r.drops) { d.x += r.wx; d.y += r.wy; }
      if (r.chest) { r.chest.x += r.wx; r.chest.y += r.wy; }
      if (r.stairs) { r.stairs.x += r.wx; r.stairs.y += r.wy; }
      if (r.stairsUp) { r.stairsUp.x += r.wx; r.stairsUp.y += r.wy; }
      if (r.type === "combat") {
        const rSeed = Math.abs(r.gx * 73 + r.gy * 137 + (floorObj.seed || 1));
        const insetL = r.doors && r.doors.w ? 0 : (rSeed % 2 === 0 ? 18 : 0);
        const insetR = r.doors && r.doors.e ? 0 : ((rSeed >> 1) % 2 === 0 ? 18 : 0);
        const insetT = r.doors && r.doors.n ? 0 : ((rSeed >> 2) % 2 === 0 ? 14 : 0);
        const insetB = r.doors && r.doors.s ? 0 : ((rSeed >> 3) % 2 === 0 ? 14 : 0);
        carveRect(r.wx + 32 + insetL, r.wy + 38 + insetT, ROOM_W - 64 - insetL - insetR, ROOM_H - 70 - insetT - insetB);

        // Varied internal pillars / corner niches while keeping central corridor cross & spawns clear
        const rCx = r.wx + ROOM_W / 2;
        const rCy = r.wy + ROOM_H / 2;
        const pillarMode = rSeed % 5;
        const pillarSpots = pillarMode === 1
          ? [[rCx - 116, rCy - 72], [rCx + 116, rCy + 72]]
          : pillarMode === 2
            ? [[rCx + 116, rCy - 72], [rCx - 116, rCy + 72]]
            : pillarMode === 3
              ? [[rCx - 116, rCy - 72], [rCx + 116, rCy - 72]]
              : pillarMode === 4
                ? [[rCx - 116, rCy + 72], [rCx + 116, rCy + 72]]
                : [];
        for (const [px, py] of pillarSpots) {
          const pgx = Math.floor(px / TILE_G);
          const pgy = Math.floor(py / TILE_G);
          if (pgx <= 1 || pgx >= cols - 2 || pgy <= 1 || pgy >= rows - 2) continue;
          if (!tileGrid[pgy] || tileGrid[pgy][pgx] !== 1) continue;
          const tCx = pgx * TILE_G + TILE_G / 2;
          const tCy = pgy * TILE_G + TILE_G / 2;
          // Protect central cross for Idle AI waypoints
          if (Math.abs(tCx - rCx) < 52 || Math.abs(tCy - rCy) < 52) continue;
          const blockedEntity =
            r.monsters.some((m) => Math.hypot(m.x - tCx, m.y - tCy) < 46) ||
            r.traps.some((t) => Math.hypot(t.x - tCx, t.y - tCy) < 40) ||
            (r.chest && Math.hypot(r.chest.x - tCx, r.chest.y - tCy) < 46) ||
            (r.stairs && Math.hypot(r.stairs.x - tCx, r.stairs.y - tCy) < 54) ||
            (r.stairsUp && Math.hypot(r.stairsUp.x - tCx, r.stairsUp.y - tCy) < 54);
          if (!blockedEntity) tileGrid[pgy][pgx] = 0;
        }
      } else {
        carveRect(r.wx + 32, r.wy + 38, ROOM_W - 64, ROOM_H - 70);
      }
    }

    const corridors = [];
    const bossGates = [];
    for (const r of rooms.values()) {
      if (r.doors.e) {
        const nb = rooms.get(key(r.gx + 1, r.gy));
        if (nb) {
          const cy = r.wy + ROOM_H / 2;
          carveRect(r.wx + ROOM_W - 40, cy - 36, CORRIDOR_LEN + 80, 72);
          corridors.push({ x: r.wx + ROOM_W, y: cy - 36, w: CORRIDOR_LEN, h: 72, dir: "h" });
          if (r.lockedByBoss || nb.lockedByBoss) {
            bossGates.push({ x: r.wx + ROOM_W, y: cy - 42, w: CORRIDOR_LEN, h: 84, dir: "h" });
          }
        }
      }
      if (r.doors.s) {
        const nb = rooms.get(key(r.gx, r.gy + 1));
        if (nb) {
          const cx = r.wx + ROOM_W / 2;
          carveRect(cx - 36, r.wy + ROOM_H - 40, 72, CORRIDOR_LEN + 80);
          corridors.push({ x: cx - 36, y: r.wy + ROOM_H, w: 72, h: CORRIDOR_LEN, dir: "v" });
          if (r.lockedByBoss || nb.lockedByBoss) {
            bossGates.push({ x: cx - 42, y: r.wy + ROOM_H, w: 84, h: CORRIDOR_LEN, dir: "v" });
          }
        }
      }
    }

    floorObj.worldW = worldW;
    floorObj.worldH = worldH;
    floorObj.tileGrid = tileGrid;
    floorObj.tileCols = cols;
    floorObj.tileRows = rows;
    floorObj.tileSize = TILE_G;
    floorObj.corridorLen = CORRIDOR_LEN;
    floorObj.corridors = corridors;
    floorObj.bossGates = bossGates;
    return floorObj;
  }

  function generateDungeon(level, floor = 1) {
    if (level === 1) {
      return generateTutorialDungeon(floor);
    }
    if (level % 10 === 0) {
      const biome = getBiomeForLevel(level);
      const rooms = new Map();
      const key = (gx, gy) => `${gx},${gy}`;
      const makeBossFloorRoom = (gx, gy, type, opts = {}) => ({
        gx, gy,
        type,
        cleared: opts.cleared ?? false,
        visited: opts.visited ?? false,
        doors: opts.doors || { n: false, s: false, e: false, w: false },
        monsters: opts.monsters || [],
        drops: [],
        traps: [],
        chest: opts.chest || null,
        stairs: null,
        stairsUp: null,
        lockedByBoss: opts.lockedByBoss ?? false,
        seed: level * 997 + (gx + 1) * 31
      });
      // Apenas 3 salas: Entrada (sem mob) -> Sala do Boss -> Sala do Bau
      rooms.set(key(0, 0), makeBossFloorRoom(0, 0, "start", {
        cleared: true,
        visited: true,
        doors: { n: false, s: false, e: true, w: false }
      }));
      rooms.set(key(1, 0), makeBossFloorRoom(1, 0, "boss", {
        doors: { n: false, s: false, e: true, w: true },
        monsters: [makeMonster("demon", level, ROOM_W / 2, ROOM_H / 2 - 20, true, biome.id)]
      }));
      rooms.set(key(2, 0), makeBossFloorRoom(2, 0, "chest", {
        cleared: true,
        lockedByBoss: true,
        doors: { n: false, s: false, e: false, w: true },
        chest: { opened: false, x: ROOM_W / 2, y: ROOM_H / 2 - 10 }
      }));
      return buildContinuousFloorLayout({
        level,
        floor: 1,
        maxFloors: 1,
        roomW: ROOM_W,
        roomH: ROOM_H,
        rooms,
        currentKey: key(0, 0),
        bossDefeated: false,
        chestOpened: false,
        seed: level * 997,
        biome
      });
    }
    const targetRooms = window.tune.dungeon_rooms_base + Math.min(4, Math.floor((level - 1) / 2));
    const rooms = new Map();
    const key = (gx, gy) => `${gx},${gy}`;

    // Start room at 0,0
    rooms.set(key(0, 0), {
      gx: 0, gy: 0,
      type: "start",
      cleared: true,
      visited: true,
      doors: { n: false, s: false, e: false, w: false },
      monsters: [],
      drops: [],
      traps: [],
      chest: null,
      stairs: null,
      stairsUp: floor > 1 ? { x: 86, y: 74 } : null
    });

    const coords = [[0, 0]];
    const dirs = [
      { dx: 0, dy: -1, d: "n", opp: "s" },
      { dx: 0, dy: 1, d: "s", opp: "n" },
      { dx: 1, dy: 0, d: "e", opp: "w" },
      { dx: -1, dy: 0, d: "w", opp: "e" }
    ];

    // Random walk + branching for procedural layout
    let safety = 0;
    while (rooms.size < targetRooms && safety < 200) {
      safety++;
      const [bx, by] = coords[Math.floor(Math.random() * coords.length)];
      const dir = dirs[Math.floor(Math.random() * dirs.length)];
      const nx = bx + dir.dx;
      const ny = by + dir.dy;
      const nk = key(nx, ny);
      if (!rooms.has(nk)) {
        rooms.set(nk, {
          gx: nx, gy: ny,
          type: "combat",
          cleared: false,
          visited: false,
          doors: { n: false, s: false, e: false, w: false },
          monsters: [],
          drops: [],
          traps: [],
          chest: null,
          stairs: null,
          stairsUp: null
        });
        coords.push([nx, ny]);
      }
    }

    // Link adjacent doors
    for (const r of rooms.values()) {
      for (const dir of dirs) {
        const neighbor = rooms.get(key(r.gx + dir.dx, r.gy + dir.dy));
        if (neighbor) {
          r.doors[dir.d] = true;
        }
      }
    }

    // Farthest room from 0,0: Stairs on floors 1-2, Final Boss on floor 3
    let farRoom = null;
    let maxDist = -1;
    for (const r of rooms.values()) {
      if (r.gx === 0 && r.gy === 0) continue;
      const dist = Math.abs(r.gx) + Math.abs(r.gy);
      if (dist > maxDist) {
        maxDist = dist;
        farRoom = r;
      }
    }
    if (floor < 3) {
      farRoom.type = "stairs";
      farRoom.stairs = { x: ROOM_W - 86, y: 74 };
    } else {
      farRoom.type = "boss";
    }

    // Pick 1 Surprise/Locked Treasure Room
    const candidates = Array.from(rooms.values()).filter(r => r.type === "combat");
    if (candidates.length > 0) {
      const tr = candidates[Math.floor(Math.random() * candidates.length)];
      tr.type = "treasure";
      tr.cleared = true;
      const isLockedKey = Math.random() < 0.6;
      tr.chest = {
        opened: false,
        lockedByKey: isLockedKey,
        isMimic: isLockedKey ? false : Math.random() < 0.5,
        x: ROOM_W / 2,
        y: ROOM_H / 2 - 10
      };
      for (let g = 0; g < 3; g++) {
        tr.drops.push({
          type: "gold",
          amount: 12 + level * 8,
          x: ROOM_W / 2 + (g - 1) * 44,
          y: ROOM_H / 2 + 38
        });
      }
    }

    // Place 1-2 Golden Keys in combat rooms on each floor
    const keyRooms = Array.from(rooms.values()).filter(r => r.type === "combat");
    if (keyRooms.length > 0) {
      const kr = keyRooms[Math.floor(Math.random() * keyRooms.length)];
      kr.drops.push({ type: "key", x: ROOM_W / 2 + 65, y: ROOM_H / 2 + 40 });
    }

    // Add Boss Chest room only on Floor 3 (guaranteed: try farRoom neighbors, then nearest room with free neighbor, then fallback chest inside farRoom)
    if (floor === 3) {
      let anchorRoom = null;
      let chestCoords = null;
      let chestDir = null;

      const candidateAnchors = [farRoom, ...Array.from(rooms.values())
        .filter((r) => r !== farRoom)
        .sort((a, b) => {
          const da = Math.abs(a.gx - farRoom.gx) + Math.abs(a.gy - farRoom.gy);
          const db = Math.abs(b.gx - farRoom.gx) + Math.abs(b.gy - farRoom.gy);
          return da - db;
        })];

      for (const anchor of candidateAnchors) {
        for (const dir of dirs) {
          const cx = anchor.gx + dir.dx;
          const cy = anchor.gy + dir.dy;
          if (!rooms.has(key(cx, cy))) {
            anchorRoom = anchor;
            chestCoords = [cx, cy];
            chestDir = dir;
            break;
          }
        }
        if (chestCoords) break;
      }

      if (chestCoords && anchorRoom) {
        const [cx, cy] = chestCoords;
        const chestRoom = {
          gx: cx, gy: cy,
          type: "chest",
          cleared: true,
          visited: false,
          lockedByBoss: true,
          doors: { n: false, s: false, e: false, w: false },
          monsters: [],
          drops: [],
          traps: [],
          chest: {
            opened: false,
            x: ROOM_W / 2,
            y: ROOM_H / 2 - 10
          },
          stairs: null,
          stairsUp: null
        };
        anchorRoom.doors[chestDir.d] = true;
        chestRoom.doors[chestDir.opp] = true;
        rooms.set(key(cx, cy), chestRoom);
      } else {
        // Fallback garantido: instancia o baú pós-boss na própria sala do Boss
        farRoom.chest = {
          opened: false,
          x: ROOM_W / 2,
          y: ROOM_H / 2 - 10
        };
      }
    }

    const biome = getBiomeForLevel(level);
    const effLevel = level + (floor - 1) * 0.4;
    // Populate monsters & spike traps (balanced mix of Melee + Ranged + CC monsters)
    for (const r of rooms.values()) {
      if (r.type === "combat" || r.type === "stairs") {
        const dist = Math.abs(r.gx) + Math.abs(r.gy);
        const count = (r.type === "stairs" ? 3 : 4) + Math.min(5, Math.floor(level / 2) + (dist > 1 ? 1 : 0));
        for (let i = 0; i < count; i++) {
          const mx = 110 + Math.random() * (ROOM_W - 220);
          const my = 105 + Math.random() * (ROOM_H - 200);
          let kind = "slime";
          const roll = Math.random();
          if (level === 1 && floor === 1) {
            kind = dist >= 2 && roll < 0.45 ? "skeleton" : "slime";
          } else if (level <= 2) {
            kind = roll < 0.35 ? "skeleton" : roll < 0.68 ? "orc" : roll < 0.88 ? "blood_monster" : "skeleton_mage";
          } else {
            kind = roll < 0.16 ? "skeleton" : roll < 0.40 ? "orc" : roll < 0.62 ? "blood_monster" : roll < 0.86 ? "skeleton_mage" : "demon";
          }
          r.monsters.push(makeMonster(kind, effLevel, mx, my, false, biome.id));
        }
        // Spike traps
        const trapCount = r.type === "stairs" ? 2 : (Math.random() < 0.7 ? 2 : 0);
        for (let t = 0; t < trapCount; t++) {
          r.traps.push({
            x: 135 + t * 230 + (Math.random() - 0.5) * 40,
            y: 150 + (Math.random() - 0.5) * 80,
            phase: t * 1.4,
            hurtCd: 0
          });
        }
      } else if (r.type === "boss") {
        r.monsters.push(makeMonster("demon", level, ROOM_W / 2, ROOM_H / 2 - 20, true, biome.id));
        r.monsters.push(makeMonster("skeleton_mage", level, ROOM_W / 2 - 110, ROOM_H / 2 + 20, false, biome.id));
        r.monsters.push(makeMonster("orc", level, ROOM_W / 2 + 110, ROOM_H / 2 + 20, false, biome.id));
      }
    }

    return buildContinuousFloorLayout({
      level,
      floor,
      maxFloors: 3,
      roomW: ROOM_W,
      roomH: ROOM_H,
      rooms,
      currentKey: key(0, 0),
      bossDefeated: false,
      chestOpened: false,
      seed: Math.floor(Math.random() * 999999),
      biome
    });
  }

  function getLevelReq(level) {
    if (level <= 1) return { baseLv: 1, def: 1 };
    return {
      baseLv: 1 + (level - 1) * 2,
      def: 1 + (level - 1) * 2
    };
  }

  window.DungeonGen = {
    ROOM_W,
    ROOM_H,
    BIOMES,
    getBiomeForLevel,
    noise2D,
    fbm2D,
    generateDungeon,
    makeMonster,
    rollLootItem,
    rollUniqueEnchantedItem,
    getUniqueChance,
    getLevelReq
  };
})();
