window.TUNE_SCHEMA = {
  player_speed: { value: 195, min: 100, max: 350, step: 5, label: "Velocidade do Herói" },
  dash_speed: { value: 520, min: 300, max: 800, step: 20, label: "Velocidade do Dash" },
  dash_duration: { value: 0.16, min: 0.08, max: 0.35, step: 0.02, label: "Duração do Dash (s)" },
  dash_cooldown: { value: 1.1, min: 0.4, max: 3.0, step: 0.1, label: "Recarga do Dash (s)" },
  warrior_damage: { value: 18, min: 8, max: 50, step: 1, label: "Dano Base Guerreiro" },
  archer_damage: { value: 14, min: 6, max: 45, step: 1, label: "Dano Base Arqueiro" },
  mage_damage: { value: 21, min: 8, max: 55, step: 1, label: "Dano Base Mago" },
  skill_xp_rate: { value: 1.0, min: 0.3, max: 3.0, step: 0.1, label: "Multiplicador XP Skill" },
  dungeon_rooms_base: { value: 6, min: 4, max: 12, step: 1, label: "Salas Base Masmorra" },
  monster_hp_scale: { value: 1.58, min: 1.1, max: 2.2, step: 0.05, label: "Escala HP por Nível" },
  monster_dmg_scale: { value: 1.44, min: 1.05, max: 2.0, step: 0.05, label: "Escala Dano por Nível" },
  base_unique_chance: { value: 0.005, min: 0.001, max: 0.25, step: 0.001, label: "Chance Base Único (Nv1)" },
  unique_chance_per_level: { value: 0.003, min: 0.001, max: 0.15, step: 0.001, label: "+Chance Único / Nível" },
  death_gold_loss_pct: { value: 0.30, min: 0.10, max: 0.80, step: 0.05, label: "Perda de Ouro ao Morrer" },
  death_item_loss_chance: { value: 0.45, min: 0.10, max: 0.90, step: 0.05, label: "Chance Perder Item na Run" },
  idle_heal_threshold: { value: 0.48, min: 0.20, max: 0.80, step: 0.05, label: "HP Poção no Modo Idle" }
};

window.tune = new Proxy({}, {
  get(_, key) {
    return window.TUNE_SCHEMA[key] ? window.TUNE_SCHEMA[key].value : undefined;
  },
  set(_, key, val) {
    if (window.TUNE_SCHEMA[key]) {
      window.TUNE_SCHEMA[key].value = Number(val);
      return true;
    }
    return false;
  }
});
