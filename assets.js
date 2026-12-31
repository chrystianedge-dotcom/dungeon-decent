// Sprite sheet loader and pixel-art renderer (Etapa 2 Pixel-Art Pack Integration)
// - Classes (Warrior/Archer/Mage) & NPCs & Mobs: Pixel Crawler - Free Pack (normalized foot-alignment)
// - High-tier Mobs & Bosses: Tiny RPG Character Asset Pack 02 (Demon_A & Blood_Monster_A)
// - Slimes: OboroPixel Characters Pack (96x96 No_Shadows)
// - All rendering enforces imageSmoothingEnabled = false + 1-2 frame pure-white Hit-Flash
(function () {
  const OX = "assets/0x72/0x72_DungeonTilesetII_v1.7/frames/";
  const PC = "assets/pixel_crawler/Pixel Crawler - Free Pack/Entities/";
  const TS = "assets/tiny_swords/";
  const TS_COLORS = ["blue", "red", "yellow", "purple", "black"];
  const OBORO_SLIME = "assets/slime/no_shadow/Monster_Slime";

  function makeTinySwordsHero(anims) {
    return {
      size: 192,
      builtInWeapons: true,
      anims
    };
  }

  function makeTinySwordsClassVariants(cls) {
    const out = {};
    for (const c of TS_COLORS) {
      const base = `${TS}units/${c}/`;
      if (cls === "warrior") {
        out[`hero_warrior_${c}`] = makeTinySwordsHero({
          idle:    { src: `${base}Warrior/Warrior_Idle.png`,    frames: 8, fps: 9,  w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.714 },
          walk:    { src: `${base}Warrior/Warrior_Run.png`,     frames: 6, fps: 12, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.714 },
          attack1: { src: `${base}Warrior/Warrior_Attack1.png`, frames: 4, fps: 14, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.714 },
          attack2: { src: `${base}Warrior/Warrior_Attack2.png`, frames: 4, fps: 14, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.714 },
          block:   { src: `${base}Warrior/Warrior_Guard.png`,   frames: 6, fps: 10, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.714 },
          hurt:    { src: `${base}Warrior/Warrior_Idle.png`,    frames: 8, fps: 12, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.714 },
          death:   { src: `${TS}Dead.png`,                      frames: 7, fps: 9,  w: 128, h: 128, row: 0, scaleAdj: 0.56, pivotRatio: 0.664 }
        });
      } else if (cls === "archer") {
        out[`hero_archer_${c}`] = makeTinySwordsHero({
          idle:    { src: `${base}Archer/Archer_Idle.png`,  frames: 6, fps: 8,  w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.708 },
          walk:    { src: `${base}Archer/Archer_Run.png`,   frames: 4, fps: 11, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.708 },
          attack1: { src: `${base}Archer/Archer_Shoot.png`, frames: 8, fps: 24, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.708 },
          attack2: { src: `${base}Archer/Archer_Shoot.png`, frames: 8, fps: 24, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.708 },
          block:   { src: `${base}Archer/Archer_Idle.png`,  frames: 6, fps: 8,  w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.708 },
          hurt:    { src: `${base}Archer/Archer_Idle.png`,  frames: 6, fps: 12, w: 192, h: 192, row: 0, scaleAdj: 0.38, pivotRatio: 0.708 },
          death:   { src: `${TS}Dead.png`,                  frames: 7, fps: 9,  w: 128, h: 128, row: 0, scaleAdj: 0.56, pivotRatio: 0.664 }
        });
      } else {
        out[`hero_mage_${c}`] = makeTinySwordsHero({
          idle:    { src: `${base}Monk/Idle.png`, frames: 6,  fps: 8,  w: 192, h: 192, row: 0, scaleAdj: 0.46, pivotRatio: 0.698 },
          walk:    { src: `${base}Monk/Run.png`,  frames: 4,  fps: 11, w: 192, h: 192, row: 0, scaleAdj: 0.46, pivotRatio: 0.698 },
          attack1: { src: `${base}Monk/Heal.png`, frames: 11, fps: 26, w: 192, h: 192, row: 0, scaleAdj: 0.46, pivotRatio: 0.698 },
          attack2: { src: `${base}Monk/Heal.png`, frames: 11, fps: 26, w: 192, h: 192, row: 0, scaleAdj: 0.46, pivotRatio: 0.698 },
          block:   { src: `${base}Monk/Idle.png`, frames: 6,  fps: 8,  w: 192, h: 192, row: 0, scaleAdj: 0.46, pivotRatio: 0.698 },
          hurt:    { src: `${base}Monk/Idle.png`, frames: 6,  fps: 12, w: 192, h: 192, row: 0, scaleAdj: 0.46, pivotRatio: 0.698 },
          death:   { src: `${TS}Dead.png`,        frames: 7,  fps: 9,  w: 128, h: 128, row: 0, scaleAdj: 0.56, pivotRatio: 0.664 }
        });
      }
    }
    return out;
  }

  function makePixelCrawlerUnit(baseDir, deathW = 64, deathH = 32, deathFrames = 6, scale = 1.18, handRow = undefined) {
    return {
      size: 32,
      handRow,
      anims: {
        idle:    { src: `${baseDir}/Idle/Idle-Sheet.png`,   frames: 4, fps: 7,  w: 32, h: 32, row: 0, scaleAdj: scale, pivotRatio: 0.85 },
        walk:    { src: `${baseDir}/Run/Run-Sheet.png`,     frames: 6, fps: 11, w: 64, h: 64, row: 0, scaleAdj: scale, pivotRatio: 0.92 },
        attack:  { src: `${baseDir}/Run/Run-Sheet.png`,     frames: 6, fps: 16, w: 64, h: 64, row: 0, scaleAdj: scale, pivotRatio: 0.92 },
        attack1: { src: `${baseDir}/Run/Run-Sheet.png`,     frames: 6, fps: 16, w: 64, h: 64, row: 0, scaleAdj: scale, pivotRatio: 0.92 },
        attack2: { src: `${baseDir}/Run/Run-Sheet.png`,     frames: 6, fps: 16, w: 64, h: 64, row: 0, scaleAdj: scale, pivotRatio: 0.92 },
        block:   { src: `${baseDir}/Idle/Idle-Sheet.png`,   frames: 4, fps: 8,  w: 32, h: 32, row: 0, scaleAdj: scale, pivotRatio: 0.85 },
        hurt:    { src: `${baseDir}/Idle/Idle-Sheet.png`,   frames: 4, fps: 12, w: 32, h: 32, row: 0, scaleAdj: scale, pivotRatio: 0.85 },
        death:   { src: `${baseDir}/Death/Death-Sheet.png`, frames: deathFrames, fps: 9, w: deathW, h: deathH, row: 0, scaleAdj: scale, pivotRatio: 0.85 }
      }
    };
  }

  const manifest = {
    // 3 Player Classes in 5 Native Tiny Swords Colors (blue/red/yellow/purple/black)
    ...makeTinySwordsClassVariants("warrior"),
    ...makeTinySwordsClassVariants("archer"),
    ...makeTinySwordsClassVariants("mage"),

    // Dungeon Monsters (Pixel Crawler + OboroPixel + Tiny RPG 02)
    slime: {
      size: 96,
      anims: {
        idle:   { src: `${OBORO_SLIME}_Idle-Sheet.png`,    frames: 6,  fps: 8,  w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 },
        walk:   { src: `${OBORO_SLIME}_Walk-Sheet.png`,    frames: 8,  fps: 12, w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 },
        attack: { src: `${OBORO_SLIME}_Attack1-Sheet.png`, frames: 8,  fps: 15, w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 },
        hurt:   { src: `${OBORO_SLIME}_Hurt-Sheet.png`,    frames: 4,  fps: 14, w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 },
        death:  { src: `${OBORO_SLIME}_Death-Sheet.png`,   frames: 10, fps: 11, w: 96, h: 96, row: 0, scaleAdj: 1.58, pivotRatio: 0.60 }
      }
    },
    // Dungeon Mobs: Tiny RPG Character Asset Pack (orc, blood_monster, demon) + Pixel Crawler Skeletons
    orc: {
      size: 100,
      builtInWeapons: true,
      anims: {
        idle:    { src: "assets/orc/Orc_Idle.png",     frames: 6, fps: 8,  w: 100, h: 100, row: 0, scaleAdj: 1.55, pivotRatio: 0.58 },
        walk:    { src: "assets/orc/Orc_Walk.png",     frames: 8, fps: 12, w: 100, h: 100, row: 0, scaleAdj: 1.55, pivotRatio: 0.58 },
        attack:  { src: "assets/orc/Orc_Attack01.png", frames: 6, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.55, pivotRatio: 0.58 },
        attack2: { src: "assets/orc/Orc_Attack02.png", frames: 6, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.55, pivotRatio: 0.58 },
        hurt:    { src: "assets/orc/Orc_Hurt.png",     frames: 4, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.55, pivotRatio: 0.58 },
        death:   { src: "assets/orc/Orc_Death.png",    frames: 4, fps: 9,  w: 100, h: 100, row: 0, scaleAdj: 1.55, pivotRatio: 0.58 }
      }
    },
    slime_fire: {
      size: 64,
      builtInWeapons: true,
      anims: {
        idle:   { src: "assets/craftpix/slime-mobs/PNG/Slime2/Without_shadow/Slime2_Idle_without_shadow.png",   frames: 6,  fps: 8,  w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 },
        walk:   { src: "assets/craftpix/slime-mobs/PNG/Slime2/Without_shadow/Slime2_Walk_without_shadow.png",   frames: 8,  fps: 11, w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 },
        attack: { src: "assets/craftpix/slime-mobs/PNG/Slime2/Without_shadow/Slime2_Attack_without_shadow.png", frames: 11, fps: 16, w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 },
        hurt:   { src: "assets/craftpix/slime-mobs/PNG/Slime2/Without_shadow/Slime2_Hurt_without_shadow.png",   frames: 5,  fps: 14, w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 },
        death:  { src: "assets/craftpix/slime-mobs/PNG/Slime2/Without_shadow/Slime2_Death_without_shadow.png",  frames: 10, fps: 11, w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 }
      }
    },
    slime_frost: {
      size: 64,
      builtInWeapons: true,
      anims: {
        idle:   { src: "assets/craftpix/slime-mobs/PNG/Slime3/Without_shadow/Slime3_Idle_without_shadow.png",   frames: 6,  fps: 8,  w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 },
        walk:   { src: "assets/craftpix/slime-mobs/PNG/Slime3/Without_shadow/Slime3_Walk_without_shadow.png",   frames: 8,  fps: 11, w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 },
        attack: { src: "assets/craftpix/slime-mobs/PNG/Slime3/Without_shadow/Slime3_Attack_without_shadow.png", frames: 9,  fps: 15, w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 },
        hurt:   { src: "assets/craftpix/slime-mobs/PNG/Slime3/Without_shadow/Slime3_Hurt_without_shadow.png",   frames: 5,  fps: 14, w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 },
        death:  { src: "assets/craftpix/slime-mobs/PNG/Slime3/Without_shadow/Slime3_Death_without_shadow.png",  frames: 10, fps: 11, w: 64, h: 64, row: 3, scaleAdj: 1.15, pivotRatio: 0.72 }
      }
    },
    orc_berserker: {
      size: 64,
      builtInWeapons: true,
      anims: {
        idle:   { src: "assets/craftpix/orcs-pack/PNG/Orc2/Without_shadow/orc2_idle_without_shadow.png",   frames: 4, fps: 8,  w: 64, h: 64, row: 3, scaleAdj: 1.10, pivotRatio: 0.72 },
        walk:   { src: "assets/craftpix/orcs-pack/PNG/Orc2/Without_shadow/orc2_walk_without_shadow.png",   frames: 6, fps: 11, w: 64, h: 64, row: 3, scaleAdj: 1.10, pivotRatio: 0.72 },
        attack: { src: "assets/craftpix/orcs-pack/PNG/Orc2/Without_shadow/orc2_attack_without_shadow.png", frames: 8, fps: 15, w: 64, h: 64, row: 3, scaleAdj: 1.10, pivotRatio: 0.72 },
        hurt:   { src: "assets/craftpix/orcs-pack/PNG/Orc2/Without_shadow/orc2_hurt_without_shadow.png",   frames: 6, fps: 14, w: 64, h: 64, row: 3, scaleAdj: 1.10, pivotRatio: 0.72 },
        death:  { src: "assets/craftpix/orcs-pack/PNG/Orc2/Without_shadow/orc2_death_without_shadow.png",  frames: 8, fps: 10, w: 64, h: 64, row: 3, scaleAdj: 1.10, pivotRatio: 0.72 }
      }
    },
    orc_warlord: {
      size: 64,
      builtInWeapons: true,
      anims: {
        idle:   { src: "assets/craftpix/orcs-pack/PNG/Orc3/Without_shadow/orc3_idle_without_shadow.png",   frames: 4, fps: 8,  w: 64, h: 64, row: 3, scaleAdj: 1.16, pivotRatio: 0.72 },
        walk:   { src: "assets/craftpix/orcs-pack/PNG/Orc3/Without_shadow/orc3_walk_without_shadow.png",   frames: 6, fps: 11, w: 64, h: 64, row: 3, scaleAdj: 1.16, pivotRatio: 0.72 },
        attack: { src: "assets/craftpix/orcs-pack/PNG/Orc3/Without_shadow/orc3_attack_without_shadow.png", frames: 8, fps: 15, w: 64, h: 64, row: 3, scaleAdj: 1.16, pivotRatio: 0.72 },
        hurt:   { src: "assets/craftpix/orcs-pack/PNG/Orc3/Without_shadow/orc3_hurt_without_shadow.png",   frames: 6, fps: 14, w: 64, h: 64, row: 3, scaleAdj: 1.16, pivotRatio: 0.72 },
        death:  { src: "assets/craftpix/orcs-pack/PNG/Orc3/Without_shadow/orc3_death_without_shadow.png",  frames: 8, fps: 10, w: 64, h: 64, row: 3, scaleAdj: 1.16, pivotRatio: 0.72 }
      }
    },
    vampire: {
      size: 64,
      builtInWeapons: true,
      anims: {
        idle:   { src: "assets/craftpix/vampire/PNG/Vampires1/Without_shadow/Vampires1_Idle_without_shadow.png",   frames: 4,  fps: 8,  w: 64, h: 64, row: 3, scaleAdj: 1.12, pivotRatio: 0.72 },
        walk:   { src: "assets/craftpix/vampire/PNG/Vampires1/Without_shadow/Vampires1_Walk_without_shadow.png",   frames: 6,  fps: 11, w: 64, h: 64, row: 3, scaleAdj: 1.12, pivotRatio: 0.72 },
        attack: { src: "assets/craftpix/vampire/PNG/Vampires1/Without_shadow/Vampires1_Attack_without_shadow.png", frames: 12, fps: 18, w: 64, h: 64, row: 3, scaleAdj: 1.12, pivotRatio: 0.72 },
        hurt:   { src: "assets/craftpix/vampire/PNG/Vampires1/Without_shadow/Vampires1_Hurt_without_shadow.png",   frames: 4,  fps: 14, w: 64, h: 64, row: 3, scaleAdj: 1.12, pivotRatio: 0.72 },
        death:  { src: "assets/craftpix/vampire/PNG/Vampires1/Without_shadow/Vampires1_Death_without_shadow.png",  frames: 11, fps: 11, w: 64, h: 64, row: 3, scaleAdj: 1.12, pivotRatio: 0.72 }
      }
    },
    skeleton: makePixelCrawlerUnit(`${PC}Mobs/Skeleton Crew/Skeleton - Rogue`, 64, 64, 6, 1.18, 2),
    skeleton_mage: makePixelCrawlerUnit(`${PC}Mobs/Skeleton Crew/Skeleton - Mage`, 64, 64, 6, 1.18, 2),

    // High-tier Enemies & Bosses (Tiny RPG Character Asset Pack: Blood_Monster_A & Demon_A)
    blood_monster: {
      size: 100,
      builtInWeapons: true,
      anims: {
        idle:    { src: "assets/blood_monster/Blood_Monster_A_Idle.png",     frames: 6, fps: 8,  w: 100, h: 100, row: 0, scaleAdj: 1.75, pivotRatio: 0.58 },
        walk:    { src: "assets/blood_monster/Blood_Monster_A_Walk.png",     frames: 8, fps: 12, w: 100, h: 100, row: 0, scaleAdj: 1.75, pivotRatio: 0.58 },
        attack:  { src: "assets/blood_monster/Blood_Monster_A_Attack01.png", frames: 8, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.75, pivotRatio: 0.58 },
        attack2: { src: "assets/blood_monster/Blood_Monster_A_Attack02.png", frames: 8, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.75, pivotRatio: 0.58 },
        hurt:    { src: "assets/blood_monster/Blood_Monster_A_Hurt.png",     frames: 4, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.75, pivotRatio: 0.58 },
        death:   { src: "assets/blood_monster/Blood_Monster_A_Death.png",    frames: 4, fps: 9,  w: 100, h: 100, row: 0, scaleAdj: 1.75, pivotRatio: 0.58 }
      }
    },
    demon: {
      size: 100,
      builtInWeapons: true,
      anims: {
        idle:    { src: "assets/demon/Demon_A_Idle.png",     frames: 6, fps: 8,  w: 100, h: 100, row: 0, scaleAdj: 1.95, pivotRatio: 0.58 },
        walk:    { src: "assets/demon/Demon_A_Walk.png",     frames: 8, fps: 12, w: 100, h: 100, row: 0, scaleAdj: 1.95, pivotRatio: 0.58 },
        attack:  { src: "assets/demon/Demon_A_Attack01.png", frames: 7, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.95, pivotRatio: 0.58 },
        attack2: { src: "assets/demon/Demon_A_Attack02.png", frames: 7, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.95, pivotRatio: 0.58 },
        hurt:    { src: "assets/demon/Demon_A_Hurt.png",     frames: 4, fps: 14, w: 100, h: 100, row: 0, scaleAdj: 1.95, pivotRatio: 0.58 },
        death:   { src: "assets/demon/Demon_A_Death.png",    frames: 4, fps: 9,  w: 100, h: 100, row: 0, scaleAdj: 1.95, pivotRatio: 0.58 }
      }
    },

    // Town NPCs (Tiny Swords Pawns in 5 Native Colors)
    npc1: {
      size: 192,
      builtInWeapons: true,
      anims: { idle: { src: `${TS}units/blue/Pawn/Pawn_Idle.png`, frames: 8, fps: 8, w: 192, h: 192, row: 0, scaleAdj: 0.40, pivotRatio: 0.703 } }
    },
    npc2: {
      size: 192,
      builtInWeapons: true,
      anims: { idle: { src: `${TS}units/purple/Pawn/Pawn_Idle.png`, frames: 8, fps: 8, w: 192, h: 192, row: 0, scaleAdj: 0.40, pivotRatio: 0.703 } }
    },
    npc3: {
      size: 192,
      builtInWeapons: true,
      anims: { idle: { src: `${TS}units/yellow/Pawn/Pawn_Idle Gold.png`, frames: 8, fps: 8, w: 192, h: 192, row: 0, scaleAdj: 0.40, pivotRatio: 0.703 } }
    },
    npc4: {
      size: 192,
      builtInWeapons: true,
      anims: { idle: { src: `${TS}units/red/Pawn/Pawn_Idle Axe.png`, frames: 8, fps: 8, w: 192, h: 192, row: 0, scaleAdj: 0.40, pivotRatio: 0.703 } }
    },
    npc5: {
      size: 192,
      builtInWeapons: true,
      anims: { idle: { src: `${TS}units/black/Pawn/Pawn_Idle Hammer.png`, frames: 8, fps: 8, w: 192, h: 192, row: 0, scaleAdj: 0.40, pivotRatio: 0.703 } }
    },
    npc6: {
      size: 192,
      builtInWeapons: true,
      anims: { idle: { src: `${TS}units/blue/Pawn/Pawn_Idle Wood.png`, frames: 8, fps: 8, w: 192, h: 192, row: 0, scaleAdj: 0.40, pivotRatio: 0.703 } }
    },
    npc7: {
      size: 192,
      builtInWeapons: true,
      anims: { idle: { src: `${TS}units/yellow/Pawn/Pawn_Idle.png`, frames: 8, fps: 8, w: 192, h: 192, row: 0, scaleAdj: 0.40, pivotRatio: 0.703 } }
    }
  };
  manifest.hero_warrior = manifest.hero_warrior_black;
  manifest.hero_archer = manifest.hero_archer_black;
  manifest.hero_mage = manifest.hero_mage_black;
  manifest.hero = manifest.hero_warrior;

  const loaded = { items: null, entities: {} };
  const sharedImgPool = {};
  let totalToLoad = 0;
  let loadedCount = 0;

  function loadImg(src, onDone, track = true) {
    if (sharedImgPool[src]) return sharedImgPool[src];
    if (track) totalToLoad++;
    const img = new Image();
    img.onload = () => { if (track) loadedCount++; if (onDone) onDone(img); };
    img.onerror = () => { if (track) loadedCount++; if (onDone) onDone(null); };
    img.src = src;
    sharedImgPool[src] = img;
    return img;
  }

  for (const key of Object.keys(manifest)) {
    const spec = manifest[key];
    loaded.entities[key] = { size: spec.size, handRow: spec.handRow, builtInWeapons: !!spec.builtInWeapons, anims: {} };
    for (const animKey of Object.keys(spec.anims)) {
      const a = spec.anims[animKey];
      loaded.entities[key].anims[animKey] = {
        frames: a.frames,
        fps: a.fps,
        w: a.w || spec.size,
        h: a.h || spec.size,
        row: a.row || 0,
        scaleAdj: a.scaleAdj || 1,
        pivotRatio: a.pivotRatio || 0.62,
        srcKey: a.src,
        img: loadImg(a.src, () => {})
      };
    }
  }

  loaded.items = loadImg("assets/items_sheet.png", () => {});
  loaded.equip = loadImg("assets/equip_sheet.png", () => {});
  loaded.arrow = loadImg(`${OX}weapon_arrow.png`, () => {});
  loaded.hands = loadImg("assets/pixel_crawler/Pixel Crawler - Free Pack/Weapons/Hands/Hands.png", () => {});
  loaded.gloves = [0, 1, 2, 3].map((i) => loadImg(`assets/gloves_v2/gloves_${i}.png`, () => {}));
  loaded.uniqueIcons = {};
  function getUniqueImg(src) {
    if (!loaded.uniqueIcons[src]) {
      loaded.uniqueIcons[src] = loadImg(src, () => {}, false);
    }
    return loaded.uniqueIcons[src];
  }

  // Offscreen pure-white 1-2 frame Hit-Flash silhouette buffer
  const _whiteFlashCanvas = document.createElement("canvas");
  _whiteFlashCanvas.width = 128;
  _whiteFlashCanvas.height = 128;
  const _whiteFlashCtx = _whiteFlashCanvas.getContext("2d");

  function drawWithHitFlash(ctx, sourceImg, sx, sy, sw, sh, dx, dy, dw, dh, tint) {
    if (tint === "hitflash") {
      const rw = Math.max(1, Math.ceil(sw));
      const rh = Math.max(1, Math.ceil(sh));
      if (_whiteFlashCanvas.width < rw || _whiteFlashCanvas.height < rh) {
        _whiteFlashCanvas.width = Math.max(128, rw);
        _whiteFlashCanvas.height = Math.max(128, rh);
      }
      _whiteFlashCtx.clearRect(0, 0, rw, rh);
      _whiteFlashCtx.imageSmoothingEnabled = false;
      _whiteFlashCtx.globalCompositeOperation = "source-over";
      _whiteFlashCtx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, rw, rh);
      _whiteFlashCtx.globalCompositeOperation = "source-in";
      _whiteFlashCtx.fillStyle = "#ffffff";
      _whiteFlashCtx.fillRect(0, 0, rw, rh);
      _whiteFlashCtx.globalCompositeOperation = "source-over";

      ctx.drawImage(sourceImg, sx, sy, sw, sh, dx, dy, dw, dh);
      ctx.save();
      ctx.globalAlpha = 0.86;
      ctx.drawImage(_whiteFlashCanvas, 0, 0, rw, rh, dx, dy, dw, dh);
      ctx.restore();
      return;
    }
    if (tint) ctx.filter = tint;
    ctx.drawImage(sourceImg, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  const VFX_META = {
    "ambient_portal-idle": { fw: 64, fh: 80, cols: 8, count: 24, pivotY: 76 },
    "melee_heavy-cleave": { fw: 96, fh: 80, cols: 8, count: 14, pivotY: 46 },
    "melee_whirlwind-cyclone-slash": { fw: 96, fh: 64, cols: 8, count: 12, pivotY: 34 },
    "melee_shield-bash": { fw: 72, fh: 52, cols: 8, count: 16, pivotY: 28 },
    "holy_shield-bubble": { fw: 72, fh: 88, cols: 8, count: 16, pivotY: 84 },
    "status_berserk": { fw: 56, fh: 64, cols: 8, count: 16, pivotY: 61 },
    "projectiles_arrow-impact": { fw: 64, fh: 32, cols: 8, count: 17, pivotY: 17 },
    "wind_wind-slash-wave": { fw: 84, fh: 64, cols: 8, count: 14, pivotY: 32 },
    "wind_sonic-boom": { fw: 128, fh: 96, cols: 8, count: 16, pivotY: 48 },
    "movement_dodge-roll-whoosh": { fw: 78, fh: 58, cols: 8, count: 10, pivotY: 46 },
    "arcane_arcane-rain": { fw: 128, fh: 118, cols: 8, count: 24, pivotY: 94 },
    "projectiles_arcane-bolt-impact": { fw: 66, fh: 64, cols: 8, count: 15, pivotY: 32 },
    "explosions_arcane-burst": { fw: 72, fh: 72, cols: 8, count: 20, pivotY: 38 },
    "ice_frost-nova": { fw: 120, fh: 76, cols: 8, count: 18, pivotY: 50 },
    "arcane_mana-shield": { fw: 80, fh: 76, cols: 8, count: 20, pivotY: 66 },
    "fire_meteor-strike": { fw: 96, fh: 96, cols: 8, count: 26, pivotY: 82 }
  };
  loaded.vfx = {};
  for (const k of Object.keys(VFX_META)) {
    loaded.vfx[k] = loadImg(`assets/vfx_v2/${k}.png`, () => {});
  }

  const _recolorSheetCache = new Map();
  const _RECOLOR_ELEM = { fire: "#f97316", water: "#38bdf8", earth: "#a3e635", air: "#e9d5ff" };
  const _RECOLOR_RAR = { uncommon: "#22c55e", rare: "#3b82f6", epic: "#a855f7", unique: "#fbbf24" };

  function resolveEquipTint(gear, cls) {
    if (!gear || typeof gear !== "object") return { colorHex: null, broken: false };
    const armor = gear.armor || null;
    const wep = (cls && gear[cls]) || gear.weapon || null;
    const broken = !!((armor && typeof armor.dur === "number" && armor.dur === 0) || (wep && typeof wep.dur === "number" && wep.dur === 0));

    let colorHex = null;
    const themeFn = window.ProceduralArt && window.ProceduralArt.parseItemTheme;
    if (themeFn) {
      const thA = armor ? themeFn(armor) : null;
      const thW = wep ? themeFn(wep) : null;
      const th = thA || thW;
      if (th && th.id !== "steel" && th.id !== "wood_leather") {
        colorHex = th.base;
      }
    }
    if (!colorHex) {
      const el = (wep && (wep.nativeElement || (Array.isArray(wep.gems) && wep.gems[0])))
        || (armor && (armor.nativeElement || (Array.isArray(armor.gems) && armor.gems[0])))
        || null;
      if (el && _RECOLOR_ELEM[el]) colorHex = _RECOLOR_ELEM[el];
    }
    if (!colorHex) {
      const rar = (armor && armor.rarity && armor.rarity !== "common" && armor.rarity)
        || (wep && wep.rarity && wep.rarity !== "common" && wep.rarity)
        || null;
      if (rar && _RECOLOR_RAR[rar]) colorHex = _RECOLOR_RAR[rar];
    }
    return { colorHex, broken };
  }

  function getRecoloredSheet(entityKey, animKey, img, colorHex, broken) {
    if ((!colorHex && !broken) || !img || !img.complete || img.naturalWidth === 0) return img;
    const key = `${entityKey}|${animKey}|${colorHex || "none"}|${broken ? 1 : 0}`;
    if (_recolorSheetCache.has(key)) return _recolorSheetCache.get(key);

    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const rctx = c.getContext("2d");
    rctx.imageSmoothingEnabled = false;
    if (broken) rctx.filter = "saturate(0.35) brightness(0.8)";
    rctx.drawImage(img, 0, 0);
    rctx.filter = "none";

    if (colorHex) {
      rctx.globalCompositeOperation = "source-atop";
      rctx.globalAlpha = 0.38;
      rctx.fillStyle = colorHex;
      rctx.fillRect(0, 0, c.width, c.height);
      rctx.globalAlpha = 1;
      rctx.globalCompositeOperation = "source-over";
    }
    if (_recolorSheetCache.size > 96) _recolorSheetCache.clear();
    _recolorSheetCache.set(key, c);
    return c;
  }

  function resolveHeroColor(gear, cls = "warrior", gemFx = null) {
    const elemToColor = { water: "blue", fire: "red", earth: "yellow", air: "purple" };
    if (gemFx && gemFx.weaponElement && elemToColor[gemFx.weaponElement]) {
      return elemToColor[gemFx.weaponElement];
    }
    const wep = gear && gear[cls];
    const armor = gear && gear.armor;
    if (wep && wep.nativeElement && elemToColor[wep.nativeElement]) return elemToColor[wep.nativeElement];
    if (armor && armor.nativeElement && elemToColor[armor.nativeElement]) return elemToColor[armor.nativeElement];

    const counts = { fire: 0, water: 0, earth: 0, air: 0 };
    let hasUnique = false;
    if (gear) {
      for (const slot of Object.keys(gear)) {
        const it = gear[slot];
        if (!it) continue;
        if (it.rarity === "unique") hasUnique = true;
        if (it.nativeElement && counts[it.nativeElement] !== undefined) counts[it.nativeElement] += 2;
        if (Array.isArray(it.gems)) {
          for (const gId of it.gems) {
            for (const el of ["fire", "water", "earth", "air"]) {
              if (typeof gId === "string" && gId.indexOf(el) !== -1) counts[el] += 1;
            }
          }
        }
      }
    }
    let bestEl = null;
    let bestScore = 0;
    for (const el of ["fire", "water", "earth", "air"]) {
      if (counts[el] > bestScore) { bestScore = counts[el]; bestEl = el; }
    }
    if (bestEl) return elemToColor[bestEl];
    if (hasUnique) return "yellow";
    return "black";
  }

  manifest.hero = manifest.hero_warrior;
  window.GameAssets = {
    isReady() {
      return loadedCount >= totalToLoad;
    },
    hasBuiltInWeapon(entityKey) {
      return !!(loaded.entities[entityKey] && loaded.entities[entityKey].builtInWeapons);
    },
    resolveHeroColor,
    drawNativeHero(ctx, cls, animKey, timeSec, x, y, scale, flipX, tint, tiltRad = 0, gear = null, gemFx = null, overrideColor = null) {
      const color = (overrideColor && overrideColor !== "auto") ? overrideColor : resolveHeroColor(gear, cls, gemFx);
      const entityKey = `hero_${cls}_${color}`;
      const ent = loaded.entities[entityKey] || loaded.entities[`hero_${cls}`];
      if (!ent) return;
      const anim = ent.anims[animKey] || ent.anims.idle;
      if (!anim || !anim.img || !anim.img.complete || anim.img.naturalWidth === 0) return;
      const wep = gear && gear[cls];
      const armor = gear && gear.armor;
      const broken = !!((wep && wep.dur === 0) || (armor && armor.dur === 0));
      const srcImg = broken ? getRecoloredSheet(entityKey, animKey, anim.img, null, true) : anim.img;
      this._drawSpriteInternal(ctx, ent, anim, srcImg, timeSec, x, y, scale, flipX, tint, tiltRad, animKey);
    },
    progress() {
      return totalToLoad > 0 ? loadedCount / totalToLoad : 1;
    },
    drawArrow(ctx, x, y, angle) {
      const img = loaded.arrow;
      if (!img || !img.complete || img.naturalWidth === 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle + Math.PI / 2);
      ctx.drawImage(img, -5, -14, 10, 28);
      ctx.restore();
    },
    drawRecoloredSprite(ctx, entityKey, animKey, timeSec, x, y, scale, flipX, tint, tiltRad = 0, gear = null, cls = "warrior") {
      const ent = loaded.entities[entityKey];
      if (!ent) return;
      const anim = ent.anims[animKey] || ent.anims.idle;
      if (!anim || !anim.img || !anim.img.complete || anim.img.naturalWidth === 0) return;
      const { colorHex, broken } = resolveEquipTint(gear, cls);
      const srcImg = getRecoloredSheet(entityKey, animKey, anim.img, colorHex, broken);
      this._drawSpriteInternal(ctx, ent, anim, srcImg, timeSec, x, y, scale, flipX, tint, tiltRad, animKey);
    },
    drawSprite(ctx, entityKey, animKey, timeSec, x, y, scale, flipX, tint, tiltRad = 0) {
      const ent = loaded.entities[entityKey];
      if (!ent) return;
      const anim = ent.anims[animKey] || ent.anims.idle;
      if (!anim || !anim.img || !anim.img.complete || anim.img.naturalWidth === 0) return;
      this._drawSpriteInternal(ctx, ent, anim, anim.img, timeSec, x, y, scale, flipX, tint, tiltRad, animKey);
    },
    _drawSpriteInternal(ctx, ent, anim, sourceImg, timeSec, x, y, scale, flipX, tint, tiltRad = 0, animKey = "idle") {

      const frame = Math.floor(Math.max(0, timeSec) * anim.fps) % anim.frames;
      const sAdj = anim.scaleAdj || 1;
      const sw = anim.w;
      const sh = anim.h;
      const drawW = sw * scale * sAdj;
      const drawH = sh * scale * sAdj;
      const pivotY = anim.pivotRatio || 0.62;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(x), Math.round(y));
      if (flipX) ctx.scale(-1, 1);
      if (tiltRad) ctx.rotate(tiltRad);

      if (animKey === "block") {
        ctx.translate(-2, 1);
        ctx.scale(1.04, 0.94);
      }

      const drawModularHands = typeof ent.handRow === "number" && animKey !== "death" && loaded.hands && loaded.hands.complete && loaded.hands.naturalWidth > 0;
      const sTotal = scale * sAdj;
      const handSize = 15 * sTotal;
      const isWalk = animKey === "walk";
      const isAtk = animKey === "attack1" || animKey === "attack2";
      const swing = isWalk ? Math.sin(timeSec * 12) * 2.8 * sTotal : 0;
      const bob = !isWalk && !isAtk ? Math.sin(timeSec * (anim.fps || 7) * 0.9) * 0.8 * sTotal : 0;
      const atkPush = isAtk ? Math.sin((((timeSec * 16) % 6) / 6) * Math.PI) * 5.0 * sTotal : 0;

      if (drawModularHands) {
        drawWithHitFlash(
          ctx,
          loaded.hands,
          16,
          ent.handRow * 16,
          16,
          16,
          -6.5 * sTotal - swing - handSize * 0.5,
          -10.5 * sTotal + bob - handSize * 0.5,
          handSize,
          handSize,
          tint
        );
      }

      drawWithHitFlash(
        ctx,
        sourceImg,
        frame * sw,
        (anim.row || 0) * sh,
        sw,
        sh,
        -drawW / 2,
        -drawH * pivotY,
        drawW,
        drawH,
        tint
      );

      if (drawModularHands) {
        drawWithHitFlash(
          ctx,
          loaded.hands,
          0,
          ent.handRow * 16,
          16,
          16,
          6.0 * sTotal + swing + atkPush - handSize * 0.5,
          -9.5 * sTotal + bob - (isAtk ? 1.5 * sTotal : 0) - handSize * 0.5,
          handSize,
          handSize,
          tint
        );
      }
      ctx.restore();
    },
    drawHeldItemIcon(ctx, col, row, x, y, size, sheet, iconSrc, angleRad = 0, flipX = false) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(x), Math.round(y));
      if (flipX) ctx.scale(-1, 1);
      if (angleRad) ctx.rotate(angleRad);
      this.drawItemIcon(ctx, col, row, -size * 0.5, -size * 0.5, size, sheet, iconSrc);
      ctx.restore();
    },
    drawItemIcon(ctx, col, row, x, y, size, sheet, iconSrc) {
      if (iconSrc) {
        const uImg = getUniqueImg(iconSrc);
        if (!uImg || !uImg.complete || uImg.naturalWidth === 0) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(uImg, 0, 0, uImg.naturalWidth, uImg.naturalHeight, Math.round(x), Math.round(y), size, size);
        ctx.restore();
        return;
      }
      if (sheet === "gloves") {
        const gImg = loaded.gloves[col % 4];
        if (!gImg || !gImg.complete || gImg.naturalWidth === 0) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(gImg, 0, 0, 32, 32, Math.round(x), Math.round(y), size, size);
        ctx.restore();
        return;
      }
      const img = sheet === "equip" ? loaded.equip : loaded.items;
      const cell = sheet === "equip" ? 32 : 16;
      if (!img || !img.complete || img.naturalWidth === 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, col * cell, row * cell, cell, cell, Math.round(x), Math.round(y), size, size);
      ctx.restore();
    },
    getItemDataUrl(col, row, sheet, iconSrc) {
      if (iconSrc) return iconSrc;
      if (sheet === "gloves") {
        return `assets/gloves_v2/gloves_${col % 4}.png`;
      }
      const img = sheet === "equip" ? loaded.equip : loaded.items;
      const cell = sheet === "equip" ? 32 : 16;
      if (!img || !img.complete || img.naturalWidth === 0) return "";
      const c = document.createElement("canvas");
      c.width = 32;
      c.height = 32;
      const cctx = c.getContext("2d");
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(img, col * cell, row * cell, cell, cell, 0, 0, 32, 32);
      return c.toDataURL();
    },
    drawVfx(ctx, key, progress01, x, y, scale = 1.2, flipX = false) {
      const meta = VFX_META[key];
      const img = loaded.vfx[key];
      if (!meta || !img || !img.complete || img.naturalWidth === 0) return false;
      const p = Math.max(0, Math.min(0.999, progress01));
      const frame = Math.floor(p * meta.count);
      const col = frame % meta.cols;
      const row = Math.floor(frame / meta.cols);
      const s = scale * 0.78;
      const dw = meta.fw * s;
      const dh = meta.fh * s;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.56;
      ctx.translate(Math.round(x), Math.round(y));
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(
        img,
        col * meta.fw, row * meta.fh, meta.fw, meta.fh,
        -dw / 2, -meta.pivotY * s + (meta.fh * s * 0.15), dw, dh
      );
      ctx.restore();
      return true;
    },
    drawPortal(ctx, x, y, timeSec) {
      const meta = VFX_META["ambient_portal-idle"];
      const img = loaded.vfx["ambient_portal-idle"];
      if (!meta || !img || !img.complete || img.naturalWidth === 0) return false;
      const frame = Math.floor(timeSec * 12) % meta.count;
      const col = frame % meta.cols;
      const row = Math.floor(frame / meta.cols);
      const scale = 1.05;
      const dw = meta.fw * scale;
      const dh = meta.fh * scale;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const grad = ctx.createRadialGradient(x, y, 6, x, y, 42);
      grad.addColorStop(0, "rgba(139, 92, 246, 0.45)");
      grad.addColorStop(1, "rgba(139, 92, 246, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, 42, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(img, col * meta.fw, row * meta.fh, meta.fw, meta.fh, Math.round(x - dw / 2), Math.round(y - dh * 0.65), dw, dh);
      ctx.restore();
      return true;
    },
    CRAFTPIX_PACKS: {
      trees: "assets/craftpix/trees/PNG/Assets_separately/Trees/",
      bushes: "assets/craftpix/bushes/PNG/Assets/",
      rocks: "assets/craftpix/rocks/PNG/Objects_separately/",
      crystals: "assets/craftpix/crystals/PNG/Assets/",
      ruins: "assets/craftpix/ruins/PNG/Assets/",
      undead: "assets/craftpix/undead/PNG/Objects_separately/",
      forestObjects: "assets/craftpix/forest-objects/PNG/Assets/",
      cursedLand: "assets/craftpix/cursed-land/PNG/Objects_separetely/",
      rockyArea: "assets/craftpix/rocky-area/PNG/Objects_separately/",
      caveObjects: "assets/craftpix/cave-objects/PNG/Objects_separately/128/"
    },
    _craftpixCache: new Map(),
    getCraftpixImage(relPath) {
      const key = String(relPath || "");
      if (!key) return null;
      if (this._craftpixCache.has(key)) return this._craftpixCache.get(key);
      const im = new Image();
      im.src = key.startsWith("assets/") ? key : `assets/craftpix/${key}`;
      this._craftpixCache.set(key, im);
      return im;
    }
  };
})();
