// Boss Material Drops & Unique Item Crafting System (Dungeon Decent)
(function () {
  "use strict";

  const CRAFT_GOLD_COST = 2500;

  // 10 Materiais Únicos de Boss (1 por Bioma / ciclo de 10 níveis)
  const MATERIALS = {
    runic_bone: {
      id: "runic_bone",
      name: "Osso Rúnico",
      biome: "crypt",
      biomeName: "Cripta de Pedra (Nv 1+)",
      color: "#cbd5e1"
    },
    spectral_sap: {
      id: "spectral_sap",
      name: "Seiva Espectral",
      biome: "forest",
      biomeName: "Bosque Sombrio (Nv 2+)",
      color: "#4ade80"
    },
    abyssal_pearl: {
      id: "abyssal_pearl",
      name: "Pérola Abissal",
      biome: "flooded",
      biomeName: "Catacumbas Submersas (Nv 3+)",
      color: "#38bdf8"
    },
    magma_core: {
      id: "magma_core",
      name: "Núcleo de Magma",
      biome: "magma",
      biomeName: "Forja Magmática (Nv 4+)",
      color: "#f97316"
    },
    eternal_ice: {
      id: "eternal_ice",
      name: "Estilhaço de Gelo Eterno",
      biome: "frost",
      biomeName: "Caverna Glacial (Nv 5+)",
      color: "#67e8f9"
    },
    solar_shard: {
      id: "solar_shard",
      name: "Fragmento Solar",
      biome: "ruins",
      biomeName: "Ruínas Áridas (Nv 6+)",
      color: "#facc15"
    },
    corrosive_gland: {
      id: "corrosive_gland",
      name: "Glândula Corrosiva",
      biome: "swamp",
      biomeName: "Pântano Venenoso (Nv 7+)",
      color: "#a3e635"
    },
    ethereal_crystal: {
      id: "ethereal_crystal",
      name: "Cristal Etéreo",
      biome: "arcane",
      biomeName: "Santuário Arcano (Nv 8+)",
      color: "#c084fc"
    },
    volcanic_ash: {
      id: "volcanic_ash",
      name: "Cinza Vulcânica",
      biome: "ash",
      biomeName: "Bastião das Cinzas (Nv 9+)",
      color: "#fb923c"
    },
    guardian_heart: {
      id: "guardian_heart",
      name: "Coração do Guardião",
      biome: "citadel",
      biomeName: "Cidadela do Marco (Nv 10+)",
      color: "#f43f5e"
    }
  };

  const MATERIAL_LIST = Object.keys(MATERIALS);

  const BIOME_TO_MATERIAL = {};
  for (const k of MATERIAL_LIST) {
    BIOME_TO_MATERIAL[MATERIALS[k].biome] = k;
  }

  function getMaterialForBiome(biomeId) {
    const id = BIOME_TO_MATERIAL[biomeId] || "runic_bone";
    return MATERIALS[id];
  }

  function getBossDropQty(level, isMilestone) {
    const lv = Math.max(1, Math.floor(level || 1));
    if (isMilestone) return 1 + Math.floor(lv / 10);
    return 1 + Math.floor((lv - 1) / 10);
  }

  const ARSENAL_DIR = "assets/rpg_arsenal/Icons_no_background/";

  // 11 Itens Únicos Forjáveis — cada um exige exatamente 5 materiais diferentes + 2.500 Ouro
  const RECIPES = [
    {
      id: "craft_sword_cataclysm",
      name: "Lâmina do Cataclisma",
      cat: "sword",
      slot: "weapon",
      weaponClass: "warrior",
      col: 16, row: 0, sheet: "items",
      iconSrc: `${ARSENAL_DIR}swords/rpg_icons49.png`,
      baseAtk: 26, baseDef: 6, spd: 0,
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      reqAttrKey: "str", reqAttrLabel: "FOR",
      focus: "Altíssimo ATK + Crítico",
      gold: CRAFT_GOLD_COST,
      materials: { magma_core: 2, volcanic_ash: 2, runic_bone: 2, solar_shard: 1, guardian_heart: 1 }
    },
    {
      id: "craft_bow_eclipse_gale",
      name: "Arco do Vendaval Eclipse",
      cat: "bow",
      slot: "weapon",
      weaponClass: "archer",
      col: 3, row: 4, sheet: "items",
      iconSrc: "assets/bows_v2/bow_3.png",
      baseAtk: 28, baseDef: 4, spd: 8,
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      reqAttrKey: "dex", reqAttrLabel: "DES",
      focus: "Precisão, VEL e perfuração",
      gold: CRAFT_GOLD_COST,
      materials: { spectral_sap: 2, eternal_ice: 2, ethereal_crystal: 2, corrosive_gland: 1, guardian_heart: 1 }
    },
    {
      id: "craft_staff_arcane_void",
      name: "Cetro do Vazio Arcano",
      cat: "staff",
      slot: "weapon",
      weaponClass: "mage",
      col: 20, row: 24, sheet: "items",
      iconSrc: `${ARSENAL_DIR}staffs/rpg_icons79.png`,
      baseAtk: 30, baseDef: 5, spd: 0,
      enchant: { id: "mana", name: "Arcano", desc: "+3 Mana por golpe", stat: "manaOnHit", val: 3 },
      reqAttrKey: "int", reqAttrLabel: "INT",
      focus: "Dano mágico massivo + Mana/Golpe",
      gold: CRAFT_GOLD_COST,
      materials: { ethereal_crystal: 2, abyssal_pearl: 2, solar_shard: 2, eternal_ice: 1, guardian_heart: 1 }
    },
    {
      id: "craft_helmet_citadel",
      name: "Coroa da Cidadela",
      cat: "helmet",
      slot: "helmet",
      weaponClass: null,
      col: 8, row: 1, sheet: "equip",
      iconSrc: null,
      baseAtk: 6, baseDef: 16, spd: 0,
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      reqAttrKey: "con", reqAttrLabel: "CON",
      focus: "Alta DEF + bônus de ATK",
      gold: CRAFT_GOLD_COST,
      materials: { runic_bone: 2, solar_shard: 2, ethereal_crystal: 1, volcanic_ash: 1, guardian_heart: 1 }
    },
    {
      id: "craft_armor_obsidian",
      name: "Égide de Obsidiana",
      cat: "armor",
      slot: "armor",
      weaponClass: null,
      col: 1, row: 7, sheet: "equip",
      iconSrc: null,
      baseAtk: 6, baseDef: 22, spd: 0,
      enchant: { id: "thorns", name: "Espinhoso", desc: "Reflete 5 de dano", stat: "thorns", val: 5 },
      reqAttrKey: "con", reqAttrLabel: "CON",
      focus: "Tanque máximo (DEF + Espinhos)",
      gold: CRAFT_GOLD_COST,
      materials: { magma_core: 2, volcanic_ash: 2, abyssal_pearl: 2, runic_bone: 2, guardian_heart: 1 }
    },
    {
      id: "craft_legs_storm",
      name: "Grevas da Tempestade",
      cat: "legs",
      slot: "legs",
      weaponClass: null,
      col: 5, row: 7, sheet: "items",
      iconSrc: null,
      baseAtk: 5, baseDef: 17, spd: 10,
      enchant: { id: "mana", name: "Arcano", desc: "+3 Mana por golpe", stat: "manaOnHit", val: 3 },
      reqAttrKey: "con", reqAttrLabel: "CON",
      focus: "DEF equilibrada + mobilidade",
      gold: CRAFT_GOLD_COST,
      materials: { eternal_ice: 2, spectral_sap: 2, abyssal_pearl: 2, corrosive_gland: 1, volcanic_ash: 1 }
    },
    {
      id: "craft_boots_phantom",
      name: "Botas Passo Fantasma",
      cat: "boots",
      slot: "boots",
      weaponClass: null,
      col: 2, row: 3, sheet: "equip",
      iconSrc: null,
      baseAtk: 5, baseDef: 11, spd: 38,
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      reqAttrKey: "dex", reqAttrLabel: "DES",
      focus: "Maior VEL do jogo (+38)",
      gold: CRAFT_GOLD_COST,
      materials: { spectral_sap: 2, ethereal_crystal: 2, eternal_ice: 2, solar_shard: 1, runic_bone: 1 }
    },
    {
      id: "craft_shield_glacial",
      name: "Baluarte Glacial",
      cat: "shield",
      slot: "shield",
      weaponClass: null,
      col: 19, row: 5, sheet: "items",
      iconSrc: null,
      baseAtk: 5, baseDef: 20, spd: 0,
      enchant: { id: "thorns", name: "Espinhoso", desc: "Reflete 5 de dano", stat: "thorns", val: 5 },
      reqAttrKey: "con", reqAttrLabel: "CON",
      focus: "Bloqueio e defesa supremos",
      gold: CRAFT_GOLD_COST,
      materials: { eternal_ice: 2, abyssal_pearl: 2, runic_bone: 2, magma_core: 1, guardian_heart: 1 }
    },
    {
      id: "craft_gloves_swamp",
      name: "Garras do Pântano",
      cat: "gloves",
      slot: "gloves",
      weaponClass: null,
      col: 3, row: 0, sheet: "gloves",
      iconSrc: null,
      baseAtk: 11, baseDef: 11, spd: 0,
      enchant: { id: "lifesteal", name: "Sanguinário", desc: "+8% Roubo de Vida", stat: "lifesteal", val: 0.08 },
      reqAttrKey: "dex", reqAttrLabel: "DES",
      focus: "ATK ofensivo + Roubo de Vida",
      gold: CRAFT_GOLD_COST,
      materials: { corrosive_gland: 2, spectral_sap: 2, magma_core: 2, runic_bone: 1, volcanic_ash: 1 }
    },
    {
      id: "craft_ring_convergence",
      name: "Anel da Convergência",
      cat: "ring",
      slot: "ring",
      weaponClass: null,
      col: 7, row: 3, sheet: "equip",
      iconSrc: `${ARSENAL_DIR}rings_and_necklaces/rpg_icons13.png`,
      baseAtk: 15, baseDef: 10, spd: 0,
      enchant: { id: "greed", name: "Ganância", desc: "+25% Ouro nos drops", stat: "goldBonus", val: 0.25 },
      reqAttrKey: "luck", reqAttrLabel: "SOR",
      focus: "Crítico + Bônus de Ouro",
      gold: CRAFT_GOLD_COST,
      materials: { ethereal_crystal: 2, solar_shard: 2, abyssal_pearl: 1, corrosive_gland: 1, guardian_heart: 1 }
    },
    {
      id: "craft_necklace_guardian",
      name: "Amuleto do Guardião",
      cat: "necklace",
      slot: "necklace",
      weaponClass: null,
      col: 7, row: 1, sheet: "equip",
      iconSrc: `${ARSENAL_DIR}rings_and_necklaces/rpg_icons17.png`,
      baseAtk: 13, baseDef: 13, spd: 4,
      enchant: { id: "lifesteal", name: "Sanguinário", desc: "+8% Roubo de Vida", stat: "lifesteal", val: 0.08 },
      reqAttrKey: "wis", reqAttrLabel: "SAB",
      focus: "Híbrido ATK/DEF + Roubo de Vida",
      gold: CRAFT_GOLD_COST,
      materials: { solar_shard: 2, abyssal_pearl: 2, magma_core: 1, eternal_ice: 1, guardian_heart: 1 }
    }
  ];

  function createEmptyMaterials() {
    const out = {};
    for (const k of MATERIAL_LIST) out[k] = 0;
    return out;
  }

  function canCraft(recipeId, materialsStock, gold) {
    const rec = RECIPES.find((r) => r.id === recipeId);
    if (!rec) return { ok: false, reason: "Receita inválida." };
    if ((gold || 0) < rec.gold) return { ok: false, reason: `Precisa de ${rec.gold} Ouro.` };
    const stock = materialsStock || {};
    for (const matId of Object.keys(rec.materials)) {
      const need = rec.materials[matId];
      if ((stock[matId] || 0) < need) {
        const mName = MATERIALS[matId] ? MATERIALS[matId].name : matId;
        return { ok: false, reason: `Falta ${mName} (${stock[matId] || 0}/${need}).` };
      }
    }
    return { ok: true, recipe: rec };
  }

  function buildCraftedItem(recipe, scaleLevel) {
    const lv = Math.max(1, Math.floor(scaleLevel || 1));
    const isWeapon = recipe.slot === "weapon";
    const levelBonus = Math.floor((lv - 1) * 3);
    const maxDur = 240;
    return {
      id: "craft_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
      slot: recipe.slot,
      weaponClass: recipe.weaponClass,
      name: `${recipe.name}${lv > 1 ? ` +${lv - 1}` : ""} [${recipe.enchant.name}]`,
      col: recipe.col,
      row: recipe.row,
      sheet: recipe.sheet,
      iconSrc: recipe.iconSrc,
      reqAttr: { attr: recipe.reqAttrKey, label: recipe.reqAttrLabel, val: (isWeapon ? 12 : 10) + lv * 2 },
      atk: recipe.baseAtk + (isWeapon ? levelBonus : Math.floor(levelBonus * 0.35)),
      def: recipe.baseDef + (!isWeapon ? levelBonus : Math.floor(levelBonus * 0.25)),
      spd: recipe.spd || 0,
      dur: maxDur,
      maxDur,
      enchant: { ...recipe.enchant },
      rarity: "unique",
      tier: 3,
      gemSlots: 3,
      gems: [],
      crafted: true,
      level: lv
    };
  }

  window.CraftingSystem = {
    CRAFT_GOLD_COST,
    MATERIALS,
    MATERIAL_LIST,
    RECIPES,
    getMaterialForBiome,
    getBossDropQty,
    createEmptyMaterials,
    canCraft,
    buildCraftedItem
  };
})();
