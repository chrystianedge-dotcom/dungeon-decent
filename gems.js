(function () {
  "use strict";

  const SOCKET_COST = 1000;
  const COMMON_EMBED_CHANCE = 0.00005; // 0,005%

  const ELEMENTS = {
    fire: { id: "fire", name: "Fogo", short: "FG", color: "#f97316", bg: "#431407", bonusDesc: "Arma: +4% dano | Armad.: +7% Res. Fogo | Acess.: +4% Skill" },
    water: { id: "water", name: "Água", short: "AG", color: "#38bdf8", bg: "#082f49", bonusDesc: "Arma: +1.5 MP/hit | Armad.: +7% Res. Água | Acess.: +0.8 MP/s" },
    earth: { id: "earth", name: "Terra", short: "TR", color: "#a3e635", bg: "#1a2e05", bonusDesc: "Arma: +4% vs Boss | Armad.: -3% dano & +7% Res. Terra | Acess.: +6% Ouro" },
    air: { id: "air", name: "Ar", short: "AR", color: "#e2e8f0", bg: "#1e293b", bonusDesc: "Arma: +4% vel. atk | Armad.: +5% VEL & +7% Res. Ar | Acess.: -3% CD" }
  };

  const ELEMENT_LIST = ["fire", "water", "earth", "air"];

  // Ciclo Clássico de Vantagem Elemental: Água > Fogo > Ar > Terra > Água
  const ELEMENT_BEATS = {
    water: "fire",
    fire: "air",
    air: "earth",
    earth: "water"
  };

  function getElementAdvantage(atkEl, defEl) {
    if (!atkEl || !defEl || !ELEMENTS[atkEl] || !ELEMENTS[defEl]) return 1.0;
    if (ELEMENT_BEATS[atkEl] === defEl) return 1.25;
    if (ELEMENT_BEATS[defEl] === atkEl) return 0.88;
    return 1.0;
  }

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

  function getBiomeNativeElement(biomeId) {
    if (!biomeId || biomeId === "citadel") return null;
    return BIOME_TO_ELEMENT[biomeId] || "earth";
  }

  function randomElement() {
    return ELEMENT_LIST[Math.floor(Math.random() * ELEMENT_LIST.length)];
  }

  // Classificação do item em 3 grupos de efeito: "weapon" | "armor" | "accessory"
  function getSlotGroup(itemOrSlot) {
    if (!itemOrSlot) return "weapon";
    const s = typeof itemOrSlot === "string"
      ? itemOrSlot
      : (itemOrSlot.slot || itemOrSlot.cat || "");
    if (s === "weapon" || s === "warrior" || s === "archer" || s === "mage" || s === "sword" || s === "bow" || s === "staff") {
      return "weapon";
    }
    if (s === "accessory" || s === "ring" || s === "necklace") {
      return "accessory";
    }
    return "armor";
  }

  const GROUP_META = {
    weapon: { label: "Arma", badge: "⚔" },
    armor: { label: "Armadura", badge: "🛡" },
    accessory: { label: "Acessório", badge: "💍" }
  };

  // 4 famílias × 3 núcleos = 12 combinações Tríade (com efeitos distintos para Arma, Armadura e Acessório)
  const COMBO_TABLE = {
    "air+earth+fire": {
      family: "Cinzas / Forja",
      fire: {
        id: "forge_furnace",
        name: "Fornalha",
        color: "#f97316",
        descs: {
          weapon: "+18% dano e aplica queimadura contínua (3s).",
          armor: "+22% Res. Fogo e, ao sofrer golpe, libera onda de brasa que queima atacantes.",
          accessory: "+20% dano de Skills e suas Skills aplicam queimadura (3s)."
        }
      },
      earth: {
        id: "forge_cinder_shell",
        name: "Couraça de Cinzas",
        color: "#a3e635",
        descs: {
          weapon: "Golpes enfraquecem o inimigo (-15% dano dele por 3s).",
          armor: "-12% dano recebido, -50% Empurrão e reflete 14% do dano.",
          accessory: "+15% DEF total e +22% Ouro nos drops."
        }
      },
      air: {
        id: "forge_scalding_wind",
        name: "Vento Escaldante",
        color: "#e2e8f0",
        descs: {
          weapon: "+20% vel. de ataque e projéteis +20% mais velozes.",
          armor: "+18% vel. de movimento e IMUNE a Lentidão/Gelo.",
          accessory: "-15% Cooldown de Skills e +10% Ataque Duplo."
        }
      }
    },
    "air+earth+water": {
      family: "Tempestade / Natureza",
      water: {
        id: "storm_healing_rain",
        name: "Chuva Curativa",
        color: "#38bdf8",
        descs: {
          weapon: "Aplica lentidão (30%) no alvo e cura 5% do dano causado.",
          armor: "+22% Res. Água e regenera +1.8% HP/s por 3s após sofrer golpe.",
          accessory: "+6% Vampirismo em Skills e +22% eficiência de Poções."
        }
      },
      earth: {
        id: "storm_living_root",
        name: "Raiz Viva",
        color: "#a3e635",
        descs: {
          weapon: "+12% dano e 22% chance de enraizar/atordoar o alvo (0.8s).",
          armor: "Regen contínua (+2.0% HP/s), +22% Res. Terra e -60% Veneno/Stun.",
          accessory: "+1.8 MP/s regen, +12% HP máx e +15% XP ganho."
        }
      },
      air: {
        id: "storm_lightning",
        name: "Raio da Tempestade",
        color: "#e2e8f0",
        descs: {
          weapon: "25% chance de descarga elétrica em cadeia nos ataques.",
          armor: "+12% Esquiva, +22% Res. Ar e -22% dano de ataques Ranged.",
          accessory: "-18% Cooldown de Skills e +10% Sem Custo de Mana."
        }
      }
    },
    "air+fire+water": {
      family: "Vapor / Plasma",
      water: {
        id: "vapor_blind_mist",
        name: "Névoa Escaldante",
        color: "#38bdf8",
        descs: {
          weapon: "22% chance de cegar o inimigo (próximo ataque erra).",
          armor: "Ao sofrer dano, cria névoa protetora (+22% Esquiva por 2.5s).",
          accessory: "+14% Sem Custo de Mana e usar Skill restaura 3% HP."
        }
      },
      fire: {
        id: "vapor_plasma_edge",
        name: "Plasma Cortante",
        color: "#f97316",
        descs: {
          weapon: "Penetração elemental (+22% dano perfurante).",
          armor: "Escudo térmico: -20% dano recebido de Chefes e Projéteis Ranged.",
          accessory: "+12% Chance Crítico e +15% dano de Skills."
        }
      },
      air: {
        id: "vapor_impulse",
        name: "Impulso de Vapor",
        color: "#e2e8f0",
        descs: {
          weapon: "Golpes críticos disparam jato de vapor que empurra o alvo.",
          armor: "Esquivar ou bloquear empurra e atordoa inimigos próximos.",
          accessory: "Usar Dash libera pulso de vapor nos inimigos e -20% recarga do Dash."
        }
      }
    },
    "earth+fire+water": {
      family: "Magma / Obsidiana",
      water: {
        id: "magma_geyser",
        name: "Gêiser",
        color: "#38bdf8",
        descs: {
          weapon: "20% chance de gêiser que atordoa (0.75s) e empurra o alvo.",
          armor: "Abaixo de 45% HP (CD 10s), gêiser empurra inimigos e cura 14% HP.",
          accessory: "+3 MP/golpe e usar Poção limpa todos os debuffs (Stun/Fogo/Veneno/Gelo)."
        }
      },
      fire: {
        id: "magma_fissure",
        name: "Fissura de Lava",
        color: "#f97316",
        descs: {
          weapon: "22% chance de abrir fissura de lava em área no alvo.",
          armor: "+22% Res. Fogo e sofrer golpe melee abre fissura de lava sob o atacante.",
          accessory: "+18% dano de Skills e +20% Ouro nos drops."
        }
      },
      earth: {
        id: "magma_obsidian_bark",
        name: "Casca de Obsidiana",
        color: "#a3e635",
        descs: {
          weapon: "Soma +40% da sua DEF total ao dano de ataque.",
          armor: "Absorve 16% do dano recebido e IMUNE a Empurrão.",
          accessory: "+12% Bloqueio e bloquear um ataque restaura +5 MP."
        }
      }
    }
  };

  // A. Ressonância Pura (3 gemas iguais — diferenciada por Arma / Armadura / Acessório)
  const PURE_COMBO_TABLE = {
    fire: {
      id: "pure_inferno",
      family: "Ressonância Pura (3× Fogo)",
      name: "Inferno",
      color: "#f97316",
      descs: {
        weapon: "+28% dano, +12% Crítico, queimadura pesada e explosão ao derrotar inimigos.",
        armor: "Manto Ígneo: +30% Res. Fogo, IMUNE a Lentidão/Gelo, aura que queima próximos e reflete 22%.",
        accessory: "Chama Arcana: +25% dano de Skills, +10% Sem Mana e abates restauram +6 MP."
      }
    },
    water: {
      id: "pure_abyssal_spring",
      family: "Ressonância Pura (3× Água)",
      name: "Abismo",
      color: "#38bdf8",
      descs: {
        weapon: "+4 MP/acerto, lentidão forte (40%) e +7% Roubo de Vida nos ataques.",
        armor: "Maré Vital: +30% Res. Água/Fogo, limpa Fogo/Veneno 2× mais rápido, +2.5% HP/s e +35% cura poção.",
        accessory: "Fonte Abissal: +3.8 MP/s regen, poções curam +30% HP/MP e +18% Sem Custo de Mana."
      }
    },
    earth: {
      id: "pure_titan_bastion",
      family: "Ressonância Pura (3× Terra)",
      name: "Colosso",
      color: "#a3e635",
      descs: {
        weapon: "Golpe Sísmico: +22% dano, 25% chance de Stun (0.8s) e empurra o alvo.",
        armor: "Bastião Titânico: +25% HP máx, -24% dano recebido, +20% Bloqueio e IMUNE a Stun e Empurrão.",
        accessory: "Relíquia Geode: +35% Ouro, +18% XP ganho e soma +25% da DEF ao dano."
      }
    },
    air: {
      id: "pure_hurricane",
      family: "Ressonância Pura (3× Ar)",
      name: "Tempestade",
      color: "#e2e8f0",
      descs: {
        weapon: "Fúria Celeste: +25% vel. ataque, +18% Crítico e 30% chance de raio em cadeia.",
        armor: "Passo Etéreo: +28% vel. mov., +20% Esquiva, +30% Res. Ar e -30% dano Ranged recebido.",
        accessory: "Olho do Furacão: -24% Cooldown de Skills, -25% recarga do Dash e +12% Ataque Duplo."
      }
    }
  };

  // B. Combinação Híbrida (2× Dominante + 1× Catalisador) por grupo de slot
  const HYBRID_DOM_DESC = {
    weapon: {
      fire: "+15% dano e queimadura leve",
      water: "+2.5 MP/acerto e lentidão (25%)",
      earth: "+14% dano e 14% chance de Stun",
      air: "+15% vel. ataque e +8% Crítico"
    },
    armor: {
      fire: "+18% Res. Fogo, -50% Lentidão e reflete 12%",
      water: "+1.4% HP/s regen e -50% Queimadura/Veneno",
      earth: "-12% dano, +10% HP máx e -50% Stun/Empurrão",
      air: "+14% vel. mov., +10% Esquiva e -18% dano Ranged"
    },
    accessory: {
      fire: "+15% dano de Skills",
      water: "+2.2 MP/s regen e +10% Sem Mana",
      earth: "+22% Ouro e +10% XP",
      air: "-14% Cooldown de Skills"
    }
  };

  const HYBRID_CAT_DESC = {
    weapon: {
      fire: "+6% dano",
      water: "+1.2 MP/acerto",
      earth: "leve empurrão no golpe",
      air: "+5% Crítico"
    },
    armor: {
      fire: "+8 Espinhos",
      water: "+12% cura poção",
      earth: "-5% dano recebido",
      air: "+6% vel. mov."
    },
    accessory: {
      fire: "+6% dano de Skills",
      water: "+1.0 MP/s regen",
      earth: "+10% Ouro",
      air: "-6% Cooldown"
    }
  };

  function resolveCombo(gems, itemOrSlot) {
    if (!Array.isArray(gems) || gems.length !== 3) return null;
    if (gems.some((g) => !g || !ELEMENTS[g])) return null;
    const slotGroup = getSlotGroup(itemOrSlot);
    const meta = GROUP_META[slotGroup] || GROUP_META.weapon;
    const uniqueCount = new Set(gems).size;
    const core = gems[0];

    // A. Ressonância Pura (3 iguais)
    if (uniqueCount === 1) {
      const def = PURE_COMBO_TABLE[core];
      if (!def) return null;
      return {
        id: def.id,
        scopedId: `${slotGroup}:${def.id}`,
        slotGroup,
        groupLabel: meta.label,
        groupBadge: meta.badge,
        kind: "pure",
        family: def.family,
        core,
        name: def.name,
        desc: def.descs[slotGroup] || def.descs.weapon,
        descs: def.descs,
        color: def.color
      };
    }

    // B. Combinação Híbrida (2 iguais + 1 diferente)
    if (uniqueCount === 2) {
      const counts = {};
      for (const g of gems) counts[g] = (counts[g] || 0) + 1;
      const dominant = Object.keys(counts).find((k) => counts[k] === 2);
      const catalyst = Object.keys(counts).find((k) => counts[k] === 1);
      const domInfo = ELEMENTS[dominant];
      const catInfo = ELEMENTS[catalyst];
      const baseId = `hybrid_${dominant}_${catalyst}`;
      const descs = {
        weapon: `${HYBRID_DOM_DESC.weapon[dominant]} + ${HYBRID_CAT_DESC.weapon[catalyst]}.`,
        armor: `${HYBRID_DOM_DESC.armor[dominant]} + ${HYBRID_CAT_DESC.armor[catalyst]}.`,
        accessory: `${HYBRID_DOM_DESC.accessory[dominant]} + ${HYBRID_CAT_DESC.accessory[catalyst]}.`
      };
      return {
        id: baseId,
        scopedId: `${slotGroup}:${baseId}`,
        slotGroup,
        groupLabel: meta.label,
        groupBadge: meta.badge,
        kind: "hybrid",
        dominant,
        catalyst,
        family: `Híbrida (2× ${domInfo.name} + 1× ${catInfo.name})`,
        core,
        name: `${domInfo.name} ${catInfo.name}`,
        desc: descs[slotGroup] || descs.weapon,
        descs,
        color: domInfo.color
      };
    }

    // C. Combinação Tríade (3 diferentes — 12 combinações)
    const familyKey = [...gems].sort().join("+");
    const fam = COMBO_TABLE[familyKey];
    if (!fam || !fam[core]) return null;
    const def = fam[core];
    return {
      id: def.id,
      scopedId: `${slotGroup}:${def.id}`,
      slotGroup,
      groupLabel: meta.label,
      groupBadge: meta.badge,
      kind: "triad",
      family: fam.family,
      core,
      name: def.name,
      desc: def.descs[slotGroup] || def.descs.weapon,
      descs: def.descs,
      color: def.color
    };
  }

  function isUniqueItem(item) {
    return !!item && (item.tier === 3 || item.rarity === "unique");
  }

  function getGemSlots(item) {
    if (!item) return 0;
    if (isUniqueItem(item)) return 3;
    if (item.rarity === "epic") return 1;
    const gems = Array.isArray(item.gems) ? item.gems : [];
    return item.gemSlots || (gems.length > 0 ? gems.length : 0);
  }

  function isSocketableItem(item) {
    return getGemSlots(item) > 0;
  }

  function getActiveCombos(equipped, activeCls) {
    const combos = [];
    const comboIds = new Set();
    const scopedIds = new Set();
    const looseGems = { fire: 0, water: 0, earth: 0, air: 0 };
    const looseByGroup = {
      weapon: { fire: 0, water: 0, earth: 0, air: 0 },
      armor: { fire: 0, water: 0, earth: 0, air: 0 },
      accessory: { fire: 0, water: 0, earth: 0, air: 0 }
    };
    const elemRes = { fire: 0, water: 0, earth: 0, air: 0 };
    let weaponElement = null;

    if (!equipped || typeof equipped !== "object") {
      return { combos, comboIds, scopedIds, looseGems, looseByGroup, elemRes, weaponElement };
    }

    const weaponKeys = ["warrior", "archer", "mage"];
    for (const key of Object.keys(equipped)) {
      if (activeCls && weaponKeys.includes(key) && key !== activeCls) continue;
      const item = equipped[key];
      if (!item) continue;
      const gems = Array.isArray(item.gems) ? item.gems.filter((g) => !!ELEMENTS[g]) : [];
      if (gems.length === 0) continue;

      const slotGroup = getSlotGroup(key);
      if (slotGroup === "weapon") {
        // Elemento ofensivo principal da arma = Núcleo (Slot 1) ou primeira gema encaixada
        weaponElement = gems[0];
      } else {
        // Cada gema em Armadura (+7%) ou Acessório (+5%) soma Resistência Elemental!
        const resPerGem = slotGroup === "armor" ? 0.07 : 0.05;
        for (const g of gems) {
          elemRes[g] = (elemRes[g] || 0) + resPerGem;
        }
      }

      const combo = isUniqueItem(item) ? resolveCombo(gems, key) : null;
      if (combo) {
        // Permite o mesmo combo ativo junto em grupos diferentes (Arma + Armadura + Acessório), sem duplicar no mesmo grupo
        if (!scopedIds.has(combo.scopedId)) {
          combos.push({ ...combo, itemName: item.name, slot: key });
          scopedIds.add(combo.scopedId);
          comboIds.add(combo.id);

          // Bônus extra de resistência elemental dos combos de Armadura
          if (slotGroup === "armor") {
            if (combo.id === "pure_inferno") elemRes.fire += 0.15;
            else if (combo.id === "pure_abyssal_spring") { elemRes.water += 0.15; elemRes.fire += 0.15; }
            else if (combo.id === "pure_titan_bastion") elemRes.earth += 0.15;
            else if (combo.id === "pure_hurricane") elemRes.air += 0.15;
            else if (combo.id === "forge_furnace" || combo.id === "magma_fissure") elemRes.fire += 0.10;
            else if (combo.id === "storm_healing_rain") elemRes.water += 0.10;
            else if (combo.id === "storm_living_root") elemRes.earth += 0.10;
            else if (combo.id === "storm_lightning") elemRes.air += 0.10;
            else if (combo.kind === "hybrid" && combo.dominant) elemRes[combo.dominant] += 0.08;
          }
        }
      } else {
        for (const g of gems) {
          looseGems[g] = (looseGems[g] || 0) + 1;
          looseByGroup[slotGroup][g] = (looseByGroup[slotGroup][g] || 0) + 1;
        }
      }
    }

    for (const el of ELEMENT_LIST) {
      elemRes[el] = Math.min(0.65, +(elemRes[el] || 0).toFixed(3));
    }

    return { combos, comboIds, scopedIds, looseGems, looseByGroup, elemRes, weaponElement };
  }

  function getElementInfo(el) {
    return ELEMENTS[el] || null;
  }

  function renderGemDotsHtml(item, showComboName) {
    if (!item) return "";
    const gems = Array.isArray(item.gems) ? item.gems : [];
    const slots = getGemSlots(item);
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
    const combo = isUniqueItem(item) ? resolveCombo(gems, item) : null;
    const comboHtml = (showComboName && combo)
      ? `<span style="color:${combo.color};font-size:10px;font-weight:700;margin-left:3px;">${combo.groupBadge} ${combo.name}</span>`
      : "";
    return `<span class="gem-dots" style="display:inline-flex;align-items:center;vertical-align:middle;">${dots.join("")}${comboHtml}</span>`;
  }

  window.GemSystem = {
    SOCKET_COST,
    COMMON_EMBED_CHANCE,
    ELEMENTS,
    ELEMENT_LIST,
    ELEMENT_BEATS,
    COMBO_TABLE,
    PURE_COMBO_TABLE,
    getSlotGroup,
    getElementAdvantage,
    getGemElementForBiome,
    getBiomeNativeElement,
    randomElement,
    getElementInfo,
    resolveCombo,
    isUniqueItem,
    getGemSlots,
    isSocketableItem,
    getActiveCombos,
    renderGemDotsHtml
  };
})();
