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
      iconSrc: "assets/items_pack/item203.png",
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
      iconSrc: "assets/items_pack/item234.png",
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
      iconSrc: "assets/items_pack/item243.png",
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
      iconSrc: "assets/items_pack/item266.png",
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
      iconSrc: "assets/items_pack/item293.png",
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
    },

    // === 9 ITENS ÚNICOS EXCLUSIVOS DE CLASSE (3 Guerreiro, 3 Arqueiro, 3 Mago) ===
    {
      id: "craft_war_berserker_helm",
      name: "Elmo do Berserker",
      cat: "helmet",
      slot: "helmet",
      weaponClass: null,
      reqClass: "warrior",
      classPassive: "war_berserker_helm",
      passiveDesc: "Guerreiro: Fúria (G) +2s e Spin Attack (X) +20% dano",
      col: 8, row: 1, sheet: "equip",
      iconSrc: "assets/items_pack/item203.png",
      baseAtk: 10, baseDef: 17, spd: 0,
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      reqAttrKey: "str", reqAttrLabel: "FOR",
      focus: "[Guerreiro] Fúria +2s & Spin +20%",
      gold: CRAFT_GOLD_COST,
      materials: { magma_core: 2, runic_bone: 2, volcanic_ash: 2, corrosive_gland: 1, guardian_heart: 1 }
    },
    {
      id: "craft_war_colossus_armor",
      name: "Couraça do Colosso",
      cat: "armor",
      slot: "armor",
      weaponClass: null,
      reqClass: "warrior",
      classPassive: "war_colossus_armor",
      passiveDesc: "Guerreiro: +15% HP máx e Postura de Escudo (F) reflete 25% do dano",
      col: 1, row: 7, sheet: "equip",
      iconSrc: "assets/items_pack/item234.png",
      baseAtk: 7, baseDef: 25, spd: 0,
      enchant: { id: "thorns", name: "Espinhoso", desc: "Reflete 5 de dano", stat: "thorns", val: 5 },
      reqAttrKey: "con", reqAttrLabel: "CON",
      focus: "[Guerreiro] +15% HP & Escudo reflete 25%",
      gold: CRAFT_GOLD_COST,
      materials: { runic_bone: 2, magma_core: 2, eternal_ice: 2, volcanic_ash: 1, guardian_heart: 1 }
    },
    {
      id: "craft_war_mountain_shield",
      name: "Escudo Quebra-Montanhas",
      cat: "shield",
      slot: "shield",
      weaponClass: null,
      reqClass: "warrior",
      classPassive: "war_mountain_shield",
      passiveDesc: "Guerreiro: Investida (C) +0.6s atordoamento e -10% dano recebido",
      col: 19, row: 5, sheet: "items",
      iconSrc: null,
      baseAtk: 8, baseDef: 22, spd: 0,
      enchant: { id: "thorns", name: "Espinhoso", desc: "Reflete 5 de dano", stat: "thorns", val: 5 },
      reqAttrKey: "con", reqAttrLabel: "CON",
      focus: "[Guerreiro] Investida +0.6s stun & -10% dano",
      gold: CRAFT_GOLD_COST,
      materials: { runic_bone: 2, solar_shard: 2, abyssal_pearl: 2, magma_core: 1, guardian_heart: 1 }
    },
    {
      id: "craft_arc_shadow_hood",
      name: "Capuz do Caçador Sombrio",
      cat: "helmet",
      slot: "helmet",
      weaponClass: null,
      reqClass: "archer",
      classPassive: "arc_shadow_hood",
      passiveDesc: "Arqueiro: Tiro Preciso (Z) +15% Crítico e Multi-Shot (X) +1 flecha",
      col: 7, row: 0, sheet: "equip",
      iconSrc: null,
      baseAtk: 11, baseDef: 14, spd: 6,
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      reqAttrKey: "dex", reqAttrLabel: "DES",
      focus: "[Arqueiro] Tiro +15% Crit & Multi-Shot +1 flecha",
      gold: CRAFT_GOLD_COST,
      materials: { spectral_sap: 2, ethereal_crystal: 2, corrosive_gland: 2, runic_bone: 1, guardian_heart: 1 }
    },
    {
      id: "craft_arc_wind_cloak",
      name: "Manto dos Ventos",
      cat: "armor",
      slot: "armor",
      weaponClass: null,
      reqClass: "archer",
      classPassive: "arc_wind_cloak",
      passiveDesc: "Arqueiro: Salto Evasivo (F) -25% CD e +12% Esquiva passiva",
      col: 10, row: 5, sheet: "equip",
      iconSrc: null,
      baseAtk: 9, baseDef: 18, spd: 14,
      enchant: { id: "lifesteal", name: "Sanguinário", desc: "+8% Roubo de Vida", stat: "lifesteal", val: 0.08 },
      reqAttrKey: "dex", reqAttrLabel: "DES",
      focus: "[Arqueiro] Salto -25% CD & +12% Esquiva",
      gold: CRAFT_GOLD_COST,
      materials: { spectral_sap: 2, eternal_ice: 2, ethereal_crystal: 2, solar_shard: 1, guardian_heart: 1 }
    },
    {
      id: "craft_arc_falcon_gloves",
      name: "Luvas do Falcão",
      cat: "gloves",
      slot: "gloves",
      weaponClass: null,
      reqClass: "archer",
      classPassive: "arc_falcon_gloves",
      passiveDesc: "Arqueiro: Chuva de Flechas (G) +25% dano e +12% vel. de ataque",
      col: 3, row: 0, sheet: "gloves",
      iconSrc: "assets/items_pack/item293.png",
      baseAtk: 14, baseDef: 10, spd: 8,
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      reqAttrKey: "luck", reqAttrLabel: "SOR",
      focus: "[Arqueiro] Chuva +25% dano & +12% vel. atk",
      gold: CRAFT_GOLD_COST,
      materials: { spectral_sap: 2, corrosive_gland: 2, solar_shard: 2, volcanic_ash: 1, guardian_heart: 1 }
    },
    {
      id: "craft_mag_archmage_hat",
      name: "Chapéu do Arquimago",
      cat: "helmet",
      slot: "helmet",
      weaponClass: null,
      reqClass: "mage",
      classPassive: "mag_archmage_hat",
      passiveDesc: "Mago: Energy Blast (X) e Meteoro (G) +20% dano e área maior",
      col: 8, row: 1, sheet: "equip",
      iconSrc: "assets/items_pack/item203.png",
      baseAtk: 13, baseDef: 13, spd: 0,
      enchant: { id: "mana", name: "Arcano", desc: "+3 Mana por golpe", stat: "manaOnHit", val: 3 },
      reqAttrKey: "int", reqAttrLabel: "INT",
      focus: "[Mago] Energy Blast & Meteoro +20% dano",
      gold: CRAFT_GOLD_COST,
      materials: { ethereal_crystal: 2, magma_core: 2, solar_shard: 2, volcanic_ash: 1, guardian_heart: 1 }
    },
    {
      id: "craft_mag_void_robe",
      name: "Túnica do Vazio",
      cat: "armor",
      slot: "armor",
      weaponClass: null,
      reqClass: "mage",
      classPassive: "mag_void_robe",
      passiveDesc: "Mago: Escudo de Mana (F) cura +10% HP extra e skills custam -20% MP",
      col: 10, row: 5, sheet: "equip",
      iconSrc: null,
      baseAtk: 11, baseDef: 18, spd: 4,
      enchant: { id: "mana", name: "Arcano", desc: "+3 Mana por golpe", stat: "manaOnHit", val: 3 },
      reqAttrKey: "wis", reqAttrLabel: "SAB",
      focus: "[Mago] Escudo +10% cura & -20% custo MP",
      gold: CRAFT_GOLD_COST,
      materials: { ethereal_crystal: 2, abyssal_pearl: 2, eternal_ice: 2, spectral_sap: 1, guardian_heart: 1 }
    },
    {
      id: "craft_mag_astral_ring",
      name: "Anel da Prisão Astral",
      cat: "ring",
      slot: "ring",
      weaponClass: null,
      reqClass: "mage",
      classPassive: "mag_astral_ring",
      passiveDesc: "Mago: Prisão Gélida (C) congela +0.8s e recupera +3 MP por inimigo atingido",
      col: 7, row: 3, sheet: "equip",
      iconSrc: `${ARSENAL_DIR}rings_and_necklaces/rpg_icons13.png`,
      baseAtk: 16, baseDef: 9, spd: 0,
      enchant: { id: "mana", name: "Arcano", desc: "+3 Mana por golpe", stat: "manaOnHit", val: 3 },
      reqAttrKey: "int", reqAttrLabel: "INT",
      focus: "[Mago] Prisão Gélida +0.8s & +3 MP/alvo",
      gold: CRAFT_GOLD_COST,
      materials: { eternal_ice: 2, abyssal_pearl: 2, ethereal_crystal: 2, corrosive_gland: 1, guardian_heart: 1 }
    },
    // === 12 ITENS ÚNICOS ELEMENTAIS (4 Elementos × 3 Peças — Base de Estratégia & Conjuntos) ===
    {
      id: "elem_fire_blade",
      name: "Espada da Pira",
      slot: "weapon",
      weaponClass: "warrior",
      reqClass: "warrior",
      nativeElement: "fire",
      elemSet: "fire",
      elemPassive: "fire_combustion",
      passiveDesc: "🔥 Fogo Nativo: 3º golpe explode em área (Combustão)",
      col: 16, row: 0, sheet: "items", iconSrc: null,
      baseAtk: 26, baseDef: 4, spd: 4,
      reqAttrKey: "str", reqAttrLabel: "FOR",
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      gold: CRAFT_GOLD_COST,
      materials: { magma_core: 3, volcanic_ash: 2, solar_shard: 2, runic_bone: 1, guardian_heart: 1 }
    },
    {
      id: "elem_fire_armor",
      name: "Manto das Cinzas Vivas",
      slot: "armor",
      weaponClass: null,
      nativeElement: "fire",
      elemSet: "fire",
      elemPassive: "fire_scorch_aura",
      passiveDesc: "🔥 Fogo Nativo: +15% Crítico e reflete queimadura",
      col: 1, row: 7, sheet: "equip", iconSrc: "assets/items_pack/item234.png",
      baseAtk: 6, baseDef: 18, spd: 0,
      reqAttrKey: "con", reqAttrLabel: "CON",
      enchant: { id: "thorns", name: "Espinhoso", desc: "Reflete 5 de dano", stat: "thorns", val: 5 },
      gold: CRAFT_GOLD_COST,
      materials: { volcanic_ash: 3, magma_core: 2, solar_shard: 2, spectral_sap: 1, guardian_heart: 1 }
    },
    {
      id: "elem_fire_ring",
      name: "Anel Brasa Eterna",
      slot: "ring",
      weaponClass: null,
      nativeElement: "fire",
      elemSet: "fire",
      elemPassive: "fire_skill_amp",
      passiveDesc: "🔥 Fogo Nativo: +15% dano de Skills",
      col: 5, row: 3, sheet: "equip", iconSrc: null,
      baseAtk: 10, baseDef: 5, spd: 4,
      reqAttrKey: "luck", reqAttrLabel: "SOR",
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      gold: CRAFT_GOLD_COST,
      materials: { magma_core: 2, volcanic_ash: 2, solar_shard: 2, ethereal_crystal: 2, guardian_heart: 1 }
    },
    {
      id: "elem_water_staff",
      name: "Cajado da Maré Abissal",
      slot: "weapon",
      weaponClass: "mage",
      reqClass: "mage",
      nativeElement: "water",
      elemSet: "water",
      elemPassive: "water_chill_siphon",
      passiveDesc: "💧 Água Nativa: Lentidão (-30%) + +4 MP/golpe",
      col: 20, row: 24, sheet: "items", iconSrc: null,
      baseAtk: 28, baseDef: 4, spd: 0,
      reqAttrKey: "int", reqAttrLabel: "INT",
      enchant: { id: "mana", name: "Arcano", desc: "+3 Mana por golpe", stat: "manaOnHit", val: 3 },
      gold: CRAFT_GOLD_COST,
      materials: { abyssal_pearl: 3, eternal_ice: 2, ethereal_crystal: 2, spectral_sap: 1, guardian_heart: 1 }
    },
    {
      id: "elem_water_helm",
      name: "Coroa das Marés",
      slot: "helmet",
      weaponClass: null,
      nativeElement: "water",
      elemSet: "water",
      elemPassive: "water_potion_master",
      passiveDesc: "💧 Água Nativa: +25% cura de poções e skills",
      col: 8, row: 1, sheet: "equip", iconSrc: "assets/items_pack/item204.png",
      baseAtk: 4, baseDef: 14, spd: 0,
      reqAttrKey: "wis", reqAttrLabel: "SAB",
      enchant: { id: "mana", name: "Arcano", desc: "+3 Mana por golpe", stat: "manaOnHit", val: 3 },
      gold: CRAFT_GOLD_COST,
      materials: { eternal_ice: 3, abyssal_pearl: 2, corrosive_gland: 2, runic_bone: 1, guardian_heart: 1 }
    },
    {
      id: "elem_water_neck",
      name: "Amuleto Lágrima Glacial",
      slot: "necklace",
      weaponClass: null,
      nativeElement: "water",
      elemSet: "water",
      elemPassive: "water_lifesteal",
      passiveDesc: "💧 Água Nativa: +6% Roubo de Vida e regen",
      col: 7, row: 1, sheet: "equip", iconSrc: null,
      baseAtk: 8, baseDef: 8, spd: 0,
      reqAttrKey: "wis", reqAttrLabel: "SAB",
      enchant: { id: "lifesteal", name: "Sanguinário", desc: "+8% Roubo de Vida", stat: "lifesteal", val: 0.08 },
      gold: CRAFT_GOLD_COST,
      materials: { abyssal_pearl: 2, eternal_ice: 2, ethereal_crystal: 2, spectral_sap: 2, guardian_heart: 1 }
    },
    {
      id: "elem_earth_shield",
      name: "Bastião de Basalto",
      slot: "shield",
      weaponClass: null,
      nativeElement: "earth",
      elemSet: "earth",
      elemPassive: "earth_seismic_block",
      passiveDesc: "🌿 Terra Nativa: +12% Bloqueio e Onda Sísmica ao bloquear",
      col: 19, row: 5, sheet: "items", iconSrc: null,
      baseAtk: 5, baseDef: 20, spd: 0,
      reqAttrKey: "con", reqAttrLabel: "CON",
      enchant: { id: "thorns", name: "Espinhoso", desc: "Reflete 5 de dano", stat: "thorns", val: 5 },
      gold: CRAFT_GOLD_COST,
      materials: { runic_bone: 3, corrosive_gland: 2, solar_shard: 2, volcanic_ash: 1, guardian_heart: 1 }
    },
    {
      id: "elem_earth_legs",
      name: "Grevas Tectônicas",
      slot: "legs",
      weaponClass: null,
      nativeElement: "earth",
      elemSet: "earth",
      elemPassive: "earth_fortify",
      passiveDesc: "🌿 Terra Nativa: -14% dano recebido",
      col: 5, row: 7, sheet: "items", iconSrc: "assets/items_pack/item249.png",
      baseAtk: 4, baseDef: 16, spd: 0,
      reqAttrKey: "con", reqAttrLabel: "CON",
      enchant: { id: "thorns", name: "Espinhoso", desc: "Reflete 5 de dano", stat: "thorns", val: 5 },
      gold: CRAFT_GOLD_COST,
      materials: { runic_bone: 2, solar_shard: 3, corrosive_gland: 2, eternal_ice: 1, guardian_heart: 1 }
    },
    {
      id: "elem_earth_gloves",
      name: "Manoplas Sísmicas",
      slot: "gloves",
      weaponClass: null,
      nativeElement: "earth",
      elemSet: "earth",
      elemPassive: "earth_boss_breaker",
      passiveDesc: "🌿 Terra Nativa: +18% dano em Bosses",
      col: 3, row: 0, sheet: "gloves", iconSrc: "assets/items_pack/item292.png",
      baseAtk: 10, baseDef: 10, spd: 0,
      reqAttrKey: "str", reqAttrLabel: "FOR",
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      gold: CRAFT_GOLD_COST,
      materials: { corrosive_gland: 3, runic_bone: 2, magma_core: 2, solar_shard: 1, guardian_heart: 1 }
    },
    {
      id: "elem_air_bow",
      name: "Arco da Tempestade",
      slot: "weapon",
      weaponClass: "archer",
      reqClass: "archer",
      nativeElement: "air",
      elemSet: "air",
      elemPassive: "air_swift_bolt",
      passiveDesc: "⚡ Ar Nativo: +15% Vel. Ataque e +10% Crítico",
      col: 3, row: 4, sheet: "items", iconSrc: "assets/bows_v2/bow_3.png",
      baseAtk: 26, baseDef: 3, spd: 14,
      reqAttrKey: "dex", reqAttrLabel: "DES",
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      gold: CRAFT_GOLD_COST,
      materials: { spectral_sap: 3, ethereal_crystal: 2, eternal_ice: 2, solar_shard: 1, guardian_heart: 1 }
    },
    {
      id: "elem_air_boots",
      name: "Botas do Relâmpago",
      slot: "boots",
      weaponClass: null,
      nativeElement: "air",
      elemSet: "air",
      elemPassive: "air_dash_spark",
      passiveDesc: "⚡ Ar Nativo: Dash dispara Raio em Cadeia",
      col: 2, row: 3, sheet: "equip", iconSrc: "assets/items_pack/item271.png",
      baseAtk: 5, baseDef: 10, spd: 38,
      reqAttrKey: "dex", reqAttrLabel: "DES",
      enchant: { id: "crit", name: "Crítico", desc: "+12% Chance Crítico (1.75x)", stat: "crit", val: 0.12 },
      gold: CRAFT_GOLD_COST,
      materials: { ethereal_crystal: 3, spectral_sap: 2, volcanic_ash: 2, abyssal_pearl: 1, guardian_heart: 1 }
    },
    {
      id: "elem_air_ring",
      name: "Anel do Vendaval",
      slot: "ring",
      weaponClass: null,
      nativeElement: "air",
      elemSet: "air",
      elemPassive: "air_cdr_evade",
      passiveDesc: "⚡ Ar Nativo: +12% Esquiva e -12% Cooldown",
      col: 5, row: 3, sheet: "equip", iconSrc: null,
      baseAtk: 8, baseDef: 6, spd: 12,
      reqAttrKey: "dex", reqAttrLabel: "DES",
      enchant: { id: "greed", name: "Ganância", desc: "+25% Ouro nos drops", stat: "goldBonus", val: 0.25 },
      gold: CRAFT_GOLD_COST,
      materials: { spectral_sap: 2, ethereal_crystal: 3, solar_shard: 2, corrosive_gland: 1, guardian_heart: 1 }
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
    const maxDur = 300;
    return {
      id: "craft_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
      slot: recipe.slot,
      weaponClass: recipe.weaponClass,
      reqClass: recipe.reqClass || null,
      classPassive: recipe.classPassive || null,
      nativeElement: recipe.nativeElement || null,
      elemSet: recipe.elemSet || null,
      elemPassive: recipe.elemPassive || null,
      passiveDesc: recipe.passiveDesc || null,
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
