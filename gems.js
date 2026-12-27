(function () {
  "use strict";

  const SOCKET_COST = 1000;
  const COMMON_EMBED_CHANCE = 0.00005; // 0,005%

  const ELEMENTS = {
    fire: { id: "fire", name: "Fogo", short: "FG", color: "#f97316", bg: "#431407", bonusDesc: "+4% dano" },
    water: { id: "water", name: "Água", short: "AG", color: "#38bdf8", bg: "#082f49", bonusDesc: "+1.5 MP/acerto" },
    earth: { id: "earth", name: "Terra", short: "TR", color: "#a3e635", bg: "#1a2e05", bonusDesc: "-3% dano recebido" },
    air: { id: "air", name: "Ar", short: "AR", color: "#e2e8f0", bg: "#1e293b", bonusDesc: "+5% vel. mov." }
  };

  const ELEMENT_LIST = ["fire", "water", "earth", "air"];

  const BIOME_TO_ELEMENT = {
    crypt: "earth",
    ruins: "earth",
    swamp: "earth",
    flooded: "water",
    frost: "water",
    magma: "fire",
    ash: "fire",
    forest: "air",
    arcane: "air",
    citadel: null // qualquer uma das 4 gemas (chance igual)
  };

  function getGemElementForBiome(biomeId) {
    if (!biomeId || biomeId === "citadel") return randomElement();
    return BIOME_TO_ELEMENT[biomeId] || randomElement();
  }

  function randomElement() {
    return ELEMENT_LIST[Math.floor(Math.random() * ELEMENT_LIST.length)];
  }

  // 4 famílias × 3 núcleos = 12 combinações únicas
  const COMBO_TABLE = {
    "air+earth+fire": {
      family: "Cinzas / Forja",
      fire: {
        id: "forge_furnace",
        name: "Fornalha",
        desc: "+18% dano e queimadura contínua (3s).",
        color: "#f97316"
      },
      earth: {
        id: "forge_cinder_shell",
        name: "Couraça de Cinzas",
        desc: "-12% dano recebido e reflexão de 12% do dano.",
        color: "#a3e635"
      },
      air: {
        id: "forge_scalding_wind",
        name: "Vento Escaldante",
        desc: "+16% vel. de ataque e +18% vel. de movimento.",
        color: "#e2e8f0"
      }
    },
    "air+earth+water": {
      family: "Tempestade / Natureza",
      water: {
        id: "storm_healing_rain",
        name: "Chuva Curativa",
        desc: "Lentidão no alvo (30%) e cura leve (4% do dano).",
        color: "#38bdf8"
      },
      earth: {
        id: "storm_living_root",
        name: "Raiz Viva",
        desc: "Regeneração contínua de HP (+2.2%/s) e MP (+1.8/s).",
        color: "#a3e635"
      },
      air: {
        id: "storm_lightning",
        name: "Raio da Tempestade",
        desc: "-18% cooldown e 22% chance de descarga elétrica.",
        color: "#e2e8f0"
      }
    },
    "air+fire+water": {
      family: "Vapor / Plasma",
      water: {
        id: "vapor_blind_mist",
        name: "Névoa Escaldante",
        desc: "20% chance de cegar inimigo (próximo ataque erra).",
        color: "#38bdf8"
      },
      fire: {
        id: "vapor_plasma_edge",
        name: "Plasma Cortante",
        desc: "Penetração de defesa (+22% dano perfurante).",
        color: "#f97316"
      },
      air: {
        id: "vapor_impulse",
        name: "Impulso de Vapor",
        desc: "Esquivar ou bloquear empurra inimigos próximos.",
        color: "#e2e8f0"
      }
    },
    "earth+fire+water": {
      family: "Magma / Obsidiana",
      water: {
        id: "magma_geyser",
        name: "Gêiser",
        desc: "20% chance de atordoar (0.7s) com erupção de vapor.",
        color: "#38bdf8"
      },
      fire: {
        id: "magma_fissure",
        name: "Fissura de Lava",
        desc: "22% chance de abrir fissura de lava em área.",
        color: "#f97316"
      },
      earth: {
        id: "magma_obsidian_bark",
        name: "Casca de Obsidiana",
        desc: "Absorve 16% do dano recebido com blindagem de rocha.",
        color: "#a3e635"
      }
    }
  };

  // 4 combinações puras (3 gemas iguais do mesmo elemento)
  const PURE_COMBO_TABLE = {
    fire: {
      id: "pure_inferno",
      family: "Fogo Puro (3×)",
      name: "Inferno Puro",
      desc: "+28% dano total e 25% chance de Onda Flamejante em área + queimadura.",
      color: "#f97316"
    },
    water: {
      id: "pure_abyssal_spring",
      family: "Água Pura (3×)",
      name: "Fonte Abissal",
      desc: "+4 MP por acerto, +3.5 MP/s de regeneração e cura 6% do dano em HP.",
      color: "#38bdf8"
    },
    earth: {
      id: "pure_titan_bastion",
      family: "Terra Pura (3×)",
      name: "Bastião Titânico",
      desc: "-24% dano recebido, +20% chance de bloqueio e reflete 18% do dano.",
      color: "#a3e635"
    },
    air: {
      id: "pure_hurricane",
      family: "Ar Puro (3×)",
      name: "Fúria do Furacão",
      desc: "+28% vel. mov., +18% Crítico, +18% Esquiva e -20% cooldown.",
      color: "#e2e8f0"
    }
  };

  function resolveCombo(gems) {
    if (!Array.isArray(gems) || gems.length !== 3) return null;
    if (gems.some((g) => !g || !ELEMENTS[g])) return null;
    const uniqueCount = new Set(gems).size;
    const core = gems[0];
    if (uniqueCount === 1) {
      const def = PURE_COMBO_TABLE[core];
      if (!def) return null;
      return {
        id: def.id,
        family: def.family,
        core,
        name: def.name,
        desc: def.desc,
        color: def.color
      };
    }
    if (uniqueCount !== 3) return null;
    const familyKey = [...gems].sort().join("+");
    const fam = COMBO_TABLE[familyKey];
    if (!fam || !fam[core]) return null;
    const def = fam[core];
    return {
      id: def.id,
      family: fam.family,
      core,
      name: def.name,
      desc: def.desc,
      color: def.color
    };
  }

  function isUniqueItem(item) {
    return !!item && (item.tier === 3 || item.rarity === "unique");
  }

  function getActiveCombos(equipped, activeCls) {
    const combos = [];
    const comboIds = new Set();
    const looseGems = { fire: 0, water: 0, earth: 0, air: 0 };

    if (!equipped || typeof equipped !== "object") {
      return { combos, comboIds, looseGems };
    }

    const weaponKeys = ["warrior", "archer", "mage"];
    for (const key of Object.keys(equipped)) {
      // Para armas, só considera a arma da classe ativa se activeCls for informado
      if (activeCls && weaponKeys.includes(key) && key !== activeCls) continue;
      const item = equipped[key];
      if (!item) continue;
      const gems = Array.isArray(item.gems) ? item.gems.filter((g) => !!ELEMENTS[g]) : [];
      if (gems.length === 0) continue;

      const combo = isUniqueItem(item) ? resolveCombo(gems) : null;
      if (combo) {
        combos.push({ ...combo, itemName: item.name, slot: key });
        comboIds.add(combo.id);
      } else {
        for (const g of gems) looseGems[g] = (looseGems[g] || 0) + 1;
      }
    }

    return { combos, comboIds, looseGems };
  }

  function getElementInfo(el) {
    return ELEMENTS[el] || null;
  }

  function renderGemDotsHtml(item, showComboName) {
    if (!item) return "";
    const gems = Array.isArray(item.gems) ? item.gems : [];
    const slots = isUniqueItem(item) ? 3 : (item.gemSlots || (gems.length > 0 ? gems.length : 0));
    if (slots <= 0 && gems.length === 0) return "";
    const dots = [];
    for (let i = 0; i < slots; i++) {
      const g = gems[i];
      if (g && ELEMENTS[g]) {
        const info = ELEMENTS[g];
        const title = i === 0 && isUniqueItem(item) ? `Núcleo: ${info.name}` : `Gema: ${info.name}`;
        dots.push(`<span title="${title}" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${info.color};border:1px solid rgba(255,255,255,0.75);box-shadow:0 0 3px ${info.color};margin-right:2px;vertical-align:middle;"></span>`);
      } else {
        dots.push(`<span title="Slot vazio" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#0f172a;border:1px solid #475569;margin-right:2px;vertical-align:middle;"></span>`);
      }
    }
    const combo = isUniqueItem(item) ? resolveCombo(gems) : null;
    const comboHtml = (showComboName && combo)
      ? `<span style="color:${combo.color};font-size:10px;font-weight:700;margin-left:3px;">${combo.name}</span>`
      : "";
    return `<span class="gem-dots" style="display:inline-flex;align-items:center;vertical-align:middle;">${dots.join("")}${comboHtml}</span>`;
  }

  window.GemSystem = {
    SOCKET_COST,
    COMMON_EMBED_CHANCE,
    ELEMENTS,
    ELEMENT_LIST,
    COMBO_TABLE,
    PURE_COMBO_TABLE,
    getGemElementForBiome,
    randomElement,
    getElementInfo,
    resolveCombo,
    isUniqueItem,
    getActiveCombos,
    renderGemDotsHtml
  };
})();
