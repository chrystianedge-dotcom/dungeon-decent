// Crisp 32x32 pixel-art tile generator (Rucoy-style top-down maps)
(function () {
  const TILE = 32;
  const cache = {};

  const envImgs = {
    tree1: new Image(),
    bonfire: new Image(),
    props: new Image(),
    floors: new Image(),
    dungeon: new Image(),
    vegetation: new Image(),
    anvil: new Image(),
    v2Tileset: new Image(),
    v2Torches: [],
    v2Candles: [],
    v2Flags: [],
    v2Chests: [],
    v2ChestsOpen: [],
    v2Peaks: [],
    v2Keys: []
  };
  envImgs.tree1.src = "assets/env/tree1.png";
  envImgs.bonfire.src = "assets/env/bonfire.png";
  envImgs.props.src = "assets/env/dungeon_props.png";
  envImgs.floors.src = "assets/env/floors.png";
  envImgs.dungeon.src = "assets/env/dungeon_tiles.png";
  envImgs.vegetation.src = "assets/env/vegetation.png";
  envImgs.anvil.src = "assets/env/anvil.png";
  envImgs.v2Tileset.src = "assets/dungeon_v2/character and tileset/Dungeon_Tileset.png";

  for (let i = 1; i <= 4; i++) {
    const t = new Image(); t.src = `assets/dungeon_v2/items and trap_animation/torch/torch_${i}.png`; envImgs.v2Torches.push(t);
    const c = new Image(); c.src = `assets/dungeon_v2/items and trap_animation/torch/candlestick_1_${i}.png`; envImgs.v2Candles.push(c);
    const f = new Image(); f.src = `assets/dungeon_v2/items and trap_animation/flag/flag_${i}.png`; envImgs.v2Flags.push(f);
    const ch = new Image(); ch.src = `assets/dungeon_v2/items and trap_animation/chest/chest_${i}.png`; envImgs.v2Chests.push(ch);
    const cho = new Image(); cho.src = `assets/dungeon_v2/items and trap_animation/chest/chest_open_${i}.png`; envImgs.v2ChestsOpen.push(cho);
    const pk = new Image(); pk.src = `assets/dungeon_v2/items and trap_animation/peaks/peaks_${i}.png`; envImgs.v2Peaks.push(pk);
    const ky = new Image(); ky.src = `assets/dungeon_v2/items and trap_animation/keys/keys_2_${i}.png`; envImgs.v2Keys.push(ky);
  }

  const OX = "assets/0x72/0x72_DungeonTilesetII_v1.7/frames/";
  const loadOX = (name) => { const im = new Image(); im.src = OX + name; return im; };

  const oxImgs = {
    floors: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => loadOX(`floor_${i}.png`)),
    wallMid: loadOX("wall_mid.png"),
    wallTopMid: loadOX("wall_top_mid.png"),
    wallTopLeft: loadOX("wall_top_left.png"),
    wallTopRight: loadOX("wall_top_right.png"),
    wallLeft: loadOX("wall_left.png"),
    wallRight: loadOX("wall_right.png"),
    wallEdgeBL: loadOX("wall_edge_bottom_left.png"),
    wallEdgeBR: loadOX("wall_edge_bottom_right.png"),
    column: loadOX("column.png"),
    banners: [
      loadOX("wall_banner_red.png"),
      loadOX("wall_banner_blue.png"),
      loadOX("wall_banner_yellow.png"),
      loadOX("wall_banner_green.png")
    ],
    doorClosed: loadOX("doors_leaf_closed.png"),
    doorOpen: loadOX("doors_leaf_open.png"),
    chestFull: [0, 1, 2].map((i) => loadOX(`chest_full_open_anim_f${i}.png`)),
    chestEmpty: [0, 1, 2].map((i) => loadOX(`chest_empty_open_anim_f${i}.png`)),
    skull: loadOX("skull.png"),
    crate: loadOX("crate.png"),
    fountainBlue: [0, 1, 2].map((i) => loadOX(`wall_fountain_mid_blue_anim_f${i}.png`)),
    fountainBasinBlue: [0, 1, 2].map((i) => loadOX(`wall_fountain_basin_blue_anim_f${i}.png`))
  };

  const mwGrass = new Image(); mwGrass.src = "assets/moonlighter_v2/mystic_woods/sprites/tilesets/grass.png";
  const mwPlains = new Image(); mwPlains.src = "assets/moonlighter_v2/mystic_woods/sprites/tilesets/plains.png";
  const mwDecor = new Image(); mwDecor.src = "assets/moonlighter_v2/mystic_woods/sprites/tilesets/decor_16x16.png";
  const mwObjects = new Image(); mwObjects.src = "assets/moonlighter_v2/mystic_woods/sprites/objects/objects.png";
  const mwFences = new Image(); mwFences.src = "assets/moonlighter_v2/mystic_woods/sprites/tilesets/fences.png";
  const svOutside = new Image();
  svOutside.src = "assets/moonlighter_v2/serene_village/Serene Village/16x16_black_outline/Serene Village - Outside_blackpng.png";
  const ravenForest = new Image();
  ravenForest.src = "assets/raven_forest/All Tileset/16x16.png";
  const tdGrass = new Image(); tdGrass.src = "assets/topdown_basic/Texture/TX Tileset Grass.png";
  const tdStone = new Image(); tdStone.src = "assets/topdown_basic/Texture/TX Tileset Stone Ground.png";
  const tdProps = new Image(); tdProps.src = "assets/topdown_basic/Texture/TX Props.png";
  const tdWall  = new Image(); tdWall.src  = "assets/topdown_basic/Texture/TX Tileset Wall.png";
  const pcAnvil = new Image(); pcAnvil.src = "assets/pixel_crawler/Pixel Crawler - Free Pack/Environment/Structures/Stations/Anvil/Anvil.png";

  function makeTile(name, drawFn) {
    const ready = envImgs.floors.complete && envImgs.v2Tileset.complete && oxImgs.wallMid.complete && oxImgs.floors[0].complete && mwGrass.complete && mwPlains.complete && mwDecor.complete && ravenForest.complete && tdGrass.complete && tdStone.complete;
    if (cache[name] && !ready) {
      return cache[name];
    }
    if (cache[name + "_hd"]) return cache[name + "_hd"];
    const c = document.createElement("canvas");
    c.width = TILE;
    c.height = TILE;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    drawFn(g);
    if (ready && envImgs.floors.naturalWidth > 0 && envImgs.v2Tileset.naturalWidth > 0 && oxImgs.wallMid.naturalWidth > 0 && mwGrass.naturalWidth > 0 && mwPlains.naturalWidth > 0 && ravenForest.naturalWidth > 0 && tdGrass.naturalWidth > 0 && tdStone.naturalWidth > 0) {
      cache[name + "_hd"] = c;
    } else {
      cache[name] = c;
    }
    return c;
  }

  function hash(x, y) {
    let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  const RF_GRASS_COORDS = [
    [128, 0], [144, 0], [176, 0], [192, 0]
  ];

  const TD_GRASS_COORDS = [
    [0, 0], [32, 0], [64, 0], [128, 0], [160, 0], [192, 32]
  ];

  function getGrassTile(variant) {
    const v = Math.abs(Math.floor(variant || 0));
    const idx = v % TD_GRASS_COORDS.length;
    return makeTile("grass_td_" + idx, (g) => {
      g.fillStyle = "#5c6f27";
      g.fillRect(0, 0, TILE, TILE);
      if (tdGrass.complete && tdGrass.naturalWidth > 0) {
        const [sx, sy] = TD_GRASS_COORDS[idx];
        g.drawImage(tdGrass, sx, sy, 32, 32, 0, 0, TILE, TILE);
      } else if (ravenForest.complete && ravenForest.naturalWidth > 0) {
        const [sx, sy] = RF_GRASS_COORDS[idx % RF_GRASS_COORDS.length];
        g.drawImage(ravenForest, sx, sy, 16, 16, 0, 0, TILE, TILE);
      }
      if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, "grass", idx + 11);
    });
  }

  const TD_STONE_COORDS = [
    [32, 32], [64, 32], [32, 64], [192, 32], [192, 64], [160, 192]
  ];

  function getCobbleTile(variant) {
    const v = Math.abs(Math.floor(variant || 0)) % TD_STONE_COORDS.length;
    return makeTile("stone_td_v4_" + v, (g) => {
      g.fillStyle = "#7a7770";
      g.fillRect(0, 0, TILE, TILE);
      if (tdStone.complete && tdStone.naturalWidth > 0) {
        const [sx, sy] = TD_STONE_COORDS[v];
        g.drawImage(tdStone, sx, sy, 32, 32, 0, 0, TILE, TILE);
        // Subtle paver joint lines for crisp urban cobblestone feel
        g.fillStyle = "rgba(38, 36, 34, 0.28)";
        g.fillRect(0, 15, TILE, 1);
        g.fillRect(15, 0, 1, 15);
        g.fillRect(27, 16, 1, 16);
      }
      if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, "cobble", v + 23);
    });
  }

  function getDirtTile(variant) {
    const v = Math.abs(Math.floor(variant || 0)) % 4;
    return makeTile("dirt_rf_" + v, (g) => {
      g.fillStyle = "#d98445";
      g.fillRect(0, 0, TILE, TILE);
      if (ravenForest.complete && ravenForest.naturalWidth > 0) {
        const sx = v % 2 === 0 ? 280 : 288;
        g.drawImage(ravenForest, sx, 16, 16, 16, 0, 0, TILE, TILE);
        if (v === 1 || v === 3) {
          g.fillStyle = "rgba(122, 48, 69, 0.12)";
          g.fillRect(6, 10, 4, 2);
          g.fillRect(20, 22, 3, 2);
        }
        if (v === 2) {
          g.fillStyle = "rgba(255, 214, 153, 0.16)";
          g.fillRect(10, 6, 3, 2);
          g.fillRect(22, 14, 4, 2);
        }
      } else if (mwPlains.complete && mwPlains.naturalWidth > 0) {
        g.drawImage(mwPlains, 32, 16, 16, 16, 0, 0, TILE, TILE);
      }
      if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, "dirt", v + 37);
    });
  }

  const PP_FLOOR_COORDS = [
    [6, 0], [7, 0], [8, 0], [9, 0],
    [6, 1], [7, 1], [8, 1], [9, 1],
    [6, 2], [7, 2], [8, 2], [9, 2]
  ];

  const BIOME_SURFACE_TINT = {
    crypt:   { floor: "rgba(30, 41, 59, 0.16)",    wall: "rgba(22, 30, 46, 0.22)",    doorArch: ["#272e3d", "#455066", "#6f7e99"], doorWood: ["#4a3222", "#6b4832"] },
    forest:  { floor: "rgba(20, 83, 45, 0.28)",    wall: "rgba(18, 66, 36, 0.34)",    doorArch: ["#1f3528", "#355e44", "#5c916d"], doorWood: ["#4f351e", "#734e2c"] },
    flooded: { floor: "rgba(12, 74, 110, 0.30)",   wall: "rgba(10, 58, 92, 0.36)",    doorArch: ["#16324a", "#26587d", "#4f94c4"], doorWood: ["#374c5e", "#52708a"] },
    magma:   { floor: "rgba(124, 34, 14, 0.34)",   wall: "rgba(92, 22, 10, 0.40)",    doorArch: ["#361712", "#63281c", "#a3462c"], doorWood: ["#3d1c14", "#632d1f"] },
    frost:   { floor: "rgba(125, 211, 252, 0.28)", wall: "rgba(86, 176, 232, 0.32)",  doorArch: ["#244866", "#4682b0", "#93d0f7"], doorWood: ["#3e6485", "#6292ba"] },
    ruins:   { floor: "rgba(161, 104, 24, 0.32)",  wall: "rgba(133, 82, 18, 0.36)",   doorArch: ["#4a3519", "#7d5b2b", "#b58947"], doorWood: ["#61411f", "#8a5e2e"] },
    swamp:   { floor: "rgba(54, 83, 20, 0.32)",    wall: "rgba(42, 66, 16, 0.38)",    doorArch: ["#273618", "#47612b", "#779c4c"], doorWood: ["#3f4722", "#5d6933"] },
    arcane:  { floor: "rgba(76, 29, 149, 0.30)",   wall: "rgba(59, 18, 122, 0.36)",   doorArch: ["#2c1a4d", "#51308a", "#8e62d9"], doorWood: ["#3b2463", "#5c3996"] },
    ash:     { floor: "rgba(16, 16, 20, 0.48)",    wall: "rgba(12, 12, 15, 0.56)",    doorArch: ["#1c1c21", "#34343d", "#565663"], doorWood: ["#2b2222", "#453636"] },
    citadel: { floor: "rgba(115, 22, 32, 0.32)",   wall: "rgba(88, 16, 24, 0.38)",    doorArch: ["#3d1620", "#732638", "#c9963b"], doorWood: ["#4f1d28", "#7a2e3e"] }
  };

  function getDungeonFloorTile(variant, theme, biomeId) {
    const idx = variant % 5 === 0 ? (Math.abs(variant) % PP_FLOOR_COORDS.length) : (Math.abs(variant) % 4);
    const bKey = biomeId || "crypt";
    const bStyle = BIOME_SURFACE_TINT[bKey] || BIOME_SURFACE_TINT.crypt;
    const tsReady = isTinySwordsReady();
    const key = `dfloor_ts_${theme}_${bKey}_${idx}_${tsReady ? 1 : 0}`;
    return makeTile(key, (g) => {
      const tsMap = {
        forest: tsImgs.color1,
        swamp: tsImgs.color5,
        flooded: tsImgs.color5,
        frost: tsImgs.color4,
        magma: tsImgs.flat,
        ruins: tsImgs.flat,
        arcane: tsImgs.color4,
        citadel: tsImgs.color2,
        ash: tsImgs.color4,
        crypt: tsImgs.color4
      };
      const tsSrc = tsMap[bKey] || tsImgs.color4;
      if (tsReady && tsSrc && tsSrc.complete && tsSrc.naturalWidth > 0) {
        const sx = tsSrc === tsImgs.flat ? 384 : 64;
        g.drawImage(tsSrc, sx, 64, 64, 64, 0, 0, TILE, TILE);
        // Darken/tint to match each dungeon biome's atmosphere without any cliff-step borders
        const darkAlpha = (bKey === "crypt" || bKey === "ash") ? 0.56 : (bKey === "magma" || bKey === "arcane" || bKey === "citadel") ? 0.42 : 0.34;
        g.fillStyle = `rgba(10, 12, 20, ${darkAlpha})`;
        g.fillRect(0, 0, TILE, TILE);
        if (bStyle && bStyle.floor) {
          g.fillStyle = bStyle.floor;
          g.fillRect(0, 0, TILE, TILE);
        }
        // Biome-specific pixel accents baked once into cached tile!
        if (bKey === "magma" && idx % 3 === 1) {
          g.fillStyle = "rgba(251, 146, 60, 0.55)";
          g.fillRect(7, 15, 5, 1);
          g.fillRect(11, 16, 4, 1);
        } else if (bKey === "frost" && idx % 2 === 0) {
          g.fillStyle = "rgba(224, 242, 254, 0.42)";
          g.fillRect(5, 6, 6, 2);
          g.fillRect(20, 22, 5, 2);
        } else if (bKey === "forest" && idx % 2 === 1) {
          g.fillStyle = "rgba(74, 222, 128, 0.28)";
          g.fillRect(2, 2, 5, 3);
          g.fillRect(24, 26, 5, 3);
        } else if (bKey === "ruins" && idx % 2 === 0) {
          g.fillStyle = "rgba(253, 224, 71, 0.20)";
          g.fillRect(3, 24, 9, 3);
          g.fillRect(18, 5, 8, 2);
        } else if (bKey === "arcane" && idx % 3 === 0) {
          g.fillStyle = "rgba(216, 180, 254, 0.35)";
          g.fillRect(15, 15, 2, 2);
        } else if (bKey === "citadel" && idx % 2 === 0) {
          g.fillStyle = "rgba(251, 191, 36, 0.22)";
          g.fillRect(0, 0, TILE, 1);
          g.fillRect(0, 0, 1, TILE);
        }
        if (theme === "boss") {
          g.fillStyle = "rgba(153, 27, 27, 0.22)";
          g.fillRect(0, 0, TILE, TILE);
        } else if (theme === "chest" || theme === "treasure") {
          g.fillStyle = "rgba(161, 98, 7, 0.16)";
          g.fillRect(0, 0, TILE, TILE);
        }
        if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, bKey, idx + 59);
        return;
      }
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        const [col, row] = PP_FLOOR_COORDS[idx];
        g.drawImage(envImgs.v2Tileset, col * 16, row * 16, 16, 16, 0, 0, TILE, TILE);
        if (bStyle && bStyle.floor) {
          g.fillStyle = bStyle.floor;
          g.fillRect(0, 0, TILE, TILE);
        }
        // Biome-specific pixel accents baked once into cached tile!
        if (bKey === "magma" && idx % 3 === 1) {
          g.fillStyle = "rgba(251, 146, 60, 0.55)";
          g.fillRect(7, 15, 5, 1);
          g.fillRect(11, 16, 4, 1);
        } else if (bKey === "frost" && idx % 2 === 0) {
          g.fillStyle = "rgba(224, 242, 254, 0.42)";
          g.fillRect(5, 6, 6, 2);
          g.fillRect(20, 22, 5, 2);
        } else if (bKey === "forest" && idx % 2 === 1) {
          g.fillStyle = "rgba(74, 222, 128, 0.28)";
          g.fillRect(2, 2, 5, 3);
          g.fillRect(24, 26, 5, 3);
        } else if (bKey === "ruins" && idx % 2 === 0) {
          g.fillStyle = "rgba(253, 224, 71, 0.20)";
          g.fillRect(3, 24, 9, 3);
          g.fillRect(18, 5, 8, 2);
        } else if (bKey === "arcane" && idx % 3 === 0) {
          g.fillStyle = "rgba(216, 180, 254, 0.35)";
          g.fillRect(15, 15, 2, 2);
        } else if (bKey === "citadel" && idx % 2 === 0) {
          g.fillStyle = "rgba(251, 191, 36, 0.22)";
          g.fillRect(0, 0, TILE, 1);
          g.fillRect(0, 0, 1, TILE);
        }
        if (theme === "boss") {
          g.fillStyle = "rgba(153, 27, 27, 0.22)";
          g.fillRect(0, 0, TILE, TILE);
        } else if (theme === "chest" || theme === "treasure") {
          g.fillStyle = "rgba(161, 98, 7, 0.16)";
          g.fillRect(0, 0, TILE, TILE);
        }
        if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, bKey, idx + 59);
        return;
      }
      g.fillStyle = "#2b1e33";
      g.fillRect(0, 0, TILE, TILE);
    });
  }

  function getDungeonWallTile(pos, theme, variant = 0, biomeId = "crypt") {
    const v = Math.abs(variant) % 4;
    const bKey = biomeId || "crypt";
    const bStyle = BIOME_SURFACE_TINT[bKey] || BIOME_SURFACE_TINT.crypt;
    return makeTile(`dwall_pp4_${pos}_${theme}_${bKey}_${v}`, (g) => {
      g.fillStyle = "#1c1322";
      g.fillRect(0, 0, TILE, TILE);
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        let sx = 16, sy = 0;
        if (pos === "tl") { sx = 0; sy = 0; }
        else if (pos === "tr") { sx = 80; sy = 0; }
        else if (pos === "bl") { sx = 0; sy = 64; }
        else if (pos === "br") { sx = 80; sy = 64; }
        else if (pos === "t") { sx = (1 + v) * 16; sy = 0; }
        else if (pos === "b") { sx = (1 + v) * 16; sy = 64; }
        else if (pos === "l") { sx = 0; sy = (1 + (v % 3)) * 16; }
        else if (pos === "r") { sx = 80; sy = (1 + (v % 3)) * 16; }
        else if (pos === "front") { sx = (v % 4) * 16; sy = 80; }
        g.drawImage(envImgs.v2Tileset, sx, sy, 16, 16, 0, 0, TILE, TILE);
        if (bStyle && bStyle.wall) {
          g.fillStyle = bStyle.wall;
          g.fillRect(0, 0, TILE, TILE);
        }
        // Biome wall trim details on front wall face
        if (pos === "front") {
          if (bKey === "forest" || bKey === "swamp") {
            g.fillStyle = bKey === "swamp" ? "rgba(132, 204, 22, 0.35)" : "rgba(34, 197, 94, 0.35)";
            g.fillRect(4 + v * 5, 2, 3, 9 + (v % 2) * 5);
            g.fillRect(18, 3, 2, 7);
          } else if (bKey === "frost") {
            g.fillStyle = "rgba(224, 242, 254, 0.60)";
            g.fillRect(3 + v * 4, 0, 3, 7);
            g.fillRect(19, 0, 2, 9);
          } else if (bKey === "magma" && v % 2 === 0) {
            g.fillStyle = "rgba(249, 115, 22, 0.55)";
            g.fillRect(10, 18, 3, 12);
          } else if (bKey === "citadel") {
            g.fillStyle = "rgba(251, 191, 36, 0.38)";
            g.fillRect(0, 2, TILE, 2);
          }
        }
        if (theme === "boss") {
          g.fillStyle = "rgba(127, 29, 29, 0.22)";
          g.fillRect(0, 0, TILE, TILE);
        }
        if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, bKey === "frost" || bKey === "flooded" ? bKey : "wall", v + 73);
      }
    });
  }

  function getWallTile(theme) {
    return makeTile(`wall_pp2_${theme}`, (g) => {
      g.fillStyle = "#1c1322";
      g.fillRect(0, 0, TILE, TILE);
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        g.drawImage(envImgs.v2Tileset, 16, 0, 16, 16, 0, 0, TILE, TILE);
        if (theme === "boss") {
          g.fillStyle = "rgba(127, 29, 29, 0.28)";
          g.fillRect(0, 0, TILE, TILE);
        }
      }
    });
  }

  function drawTree(ctx, x, y, kind = "green") {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Soft multi-layered directional shadow on vegetation
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 4, kind.startsWith("dry") ? 20 : 30, 10, 0.42, 7, 5);
    } else {
      ctx.fillStyle = "rgba(18, 28, 22, 0.34)";
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + 4), kind.startsWith("dry") ? 18 : 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (ravenForest.complete && ravenForest.naturalWidth > 0) {
      if (kind === "autumn") {
        // sx=48, sy=80, sw=48, sh=61
        ctx.drawImage(ravenForest, 48, 80, 48, 61, Math.round(x - 36), Math.round(y - 84), 72, 92);
      } else if (kind === "dry1") {
        // sx=2, sy=35, sw=41, sh=42
        ctx.drawImage(ravenForest, 2, 35, 41, 42, Math.round(x - 31), Math.round(y - 58), 62, 63);
      } else if (kind === "dry2") {
        // sx=48, sy=32, sw=43, sh=45
        ctx.drawImage(ravenForest, 48, 32, 43, 45, Math.round(x - 32), Math.round(y - 62), 64, 67);
      } else {
        // green: sx=0, sy=80, sw=48, sh=61
        ctx.drawImage(ravenForest, 0, 80, 48, 61, Math.round(x - 36), Math.round(y - 84), 72, 92);
      }
    } else if (mwObjects.complete && mwObjects.naturalWidth > 0) {
      ctx.drawImage(mwObjects, 0, 80, 48, 64, Math.round(x - 36), Math.round(y - 76), 72, 96);
    }
    ctx.restore();
  }

  function drawPixelTree(ctx, x, y) {
    drawTree(ctx, x, y, "green");
  }

  function drawTent(ctx, x, y, withSack = true) {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Soft directional shadow under tent
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 4, 42, 13, 0.42, 8, 5);
    } else {
      ctx.fillStyle = "rgba(18, 28, 22, 0.36)";
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + 4), 38, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tent: sx=96, sy=96, sw=48, sh=63
    ctx.drawImage(ravenForest, 96, 96, 48, 63, Math.round(x - 36), Math.round(y - 88), 72, 94);
    if (withSack) {
      // Sack: sx=144, sy=136, sw=20, sh=24
      ctx.drawImage(ravenForest, 144, 136, 20, 24, Math.round(x + 26), Math.round(y - 26), 24, 29);
    }
    ctx.restore();
  }

  function drawCampfire(ctx, x, y, timeSec) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const pulse = Math.sin(timeSec * 9 + x * 0.1) * 4;
    // Warm amber radial halo
    const grad = ctx.createRadialGradient(x, y - 6, 4, x, y - 6, 54 + pulse);
    grad.addColorStop(0, "rgba(255, 196, 92, 0.45)");
    grad.addColorStop(0.45, "rgba(251, 146, 60, 0.22)");
    grad.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 6, 54 + pulse, 0, Math.PI * 2);
    ctx.fill();

    // Ground soot shadow
    ctx.fillStyle = "rgba(28, 20, 18, 0.42)";
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y + 4), 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (ravenForest.complete && ravenForest.naturalWidth > 0) {
      // 3 lit frames aligned cleanly at sy=52, sw=16, sh=26
      const frame = Math.floor(timeSec * 7) % 3;
      const sx = 176 + frame * 16;
      ctx.drawImage(ravenForest, sx, 52, 16, 26, Math.round(x - 16), Math.round(y - 44), 32, 52);
    } else if (envImgs.bonfire.complete && envImgs.bonfire.naturalWidth > 0) {
      const frame = Math.floor(timeSec * 8) % 4;
      ctx.drawImage(envImgs.bonfire, frame * 32, 0, 32, 32, Math.round(x - 18), Math.round(y - 18), 36, 36);
    }
    ctx.restore();
  }

  const _themedRockCache = {};
  const ROCK_THEME_PROFILES = {
    basalt:    { mul: [1.06, 0.98, 1.00], add: [8, 6, 7],    scale: 112, gamma: 1.28, rim: "rgba(248, 113, 113, 0.18)" },
    magma:     { mul: [1.22, 0.82, 0.72], add: [18, 6, 4],   scale: 120, gamma: 1.22, rim: "rgba(251, 146, 60, 0.34)" },
    sandstone: { mul: [1.32, 1.08, 0.68], add: [28, 18, 6],  scale: 188, gamma: 0.95, rim: "rgba(253, 224, 71, 0.16)" },
    frost:     { mul: [0.84, 1.18, 1.38], add: [18, 36, 52], scale: 196, gamma: 0.92, rim: "rgba(224, 242, 254, 0.38)" },
    flooded:   { mul: [0.78, 1.12, 1.25], add: [8, 22, 32],  scale: 156, gamma: 1.06, rim: "rgba(56, 189, 248, 0.25)" },
    swamp:     { mul: [0.96, 1.18, 0.72], add: [10, 20, 6],  scale: 145, gamma: 1.08, rim: "rgba(163, 230, 53, 0.24)" },
    arcane:    { mul: [1.14, 0.88, 1.36], add: [20, 10, 36], scale: 162, gamma: 1.04, rim: "rgba(192, 132, 252, 0.28)" },
    citadel:   { mul: [1.25, 0.84, 0.90], add: [22, 8, 12],  scale: 152, gamma: 1.08, rim: "rgba(251, 191, 36, 0.26)" }
  };

  function getThemedRockCanvas(moss, variant) {
    const prof = ROCK_THEME_PROFILES[variant];
    if (!prof) return null;
    const key = `${variant}_${moss ? "moss" : "plain"}`;
    if (_themedRockCache[key]) return _themedRockCache[key];
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return null;
    const sw = 28, sh = moss ? 26 : 28;
    const sy = moss ? 34 : 2;
    const c = document.createElement("canvas");
    c.width = sw;
    c.height = sh;
    const cg = c.getContext("2d");
    cg.imageSmoothingEnabled = false;
    cg.drawImage(ravenForest, 98, sy, sw, sh, 0, 0, sw, sh);
    try {
      const img = cg.getImageData(0, 0, sw, sh);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 10) continue;
        const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        const base = Math.pow(lum / 255, prof.gamma) * prof.scale;
        d[i]     = Math.max(12, Math.min(250, Math.round(base * prof.mul[0] + prof.add[0])));
        d[i + 1] = Math.max(12, Math.min(250, Math.round(base * prof.mul[1] + prof.add[1])));
        d[i + 2] = Math.max(12, Math.min(255, Math.round(base * prof.mul[2] + prof.add[2])));
      }
      cg.putImageData(img, 0, 0);
      _themedRockCache[key] = c;
    } catch (_) {
      return null;
    }
    return c;
  }

  function drawRock(ctx, x, y, moss = false, variant = "normal") {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 4, 22, 7, 0.40, 5, 3);
    } else {
      ctx.fillStyle = "rgba(18, 28, 22, 0.30)";
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + 4), 20, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (variant && variant !== "normal") {
      const bSpr = getThemedRockCanvas(moss, variant);
      if (bSpr) {
        ctx.drawImage(bSpr, 0, 0, bSpr.width, bSpr.height, Math.round(x - 21), Math.round(y - (moss ? 34 : 36)), 42, moss ? 39 : 42);
        const rimCol = ROCK_THEME_PROFILES[variant] && ROCK_THEME_PROFILES[variant].rim;
        if (rimCol) {
          ctx.fillStyle = rimCol;
          ctx.fillRect(Math.round(x - 10), Math.round(y - 4), 7, 2);
        }
        ctx.restore();
        return;
      }
    }
    if (moss) {
      ctx.drawImage(ravenForest, 98, 34, 28, 26, Math.round(x - 21), Math.round(y - 34), 42, 39);
    } else {
      ctx.drawImage(ravenForest, 98, 2, 28, 28, Math.round(x - 21), Math.round(y - 36), 42, 42);
    }
    ctx.restore();
  }

  function drawStump(ctx, x, y) {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "rgba(18, 28, 22, 0.28)";
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y + 3), 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // sx=104, sy=60, sw=29, sh=33
    ctx.drawImage(ravenForest, 104, 60, 29, 33, Math.round(x - 19), Math.round(y - 36), 38, 43);
    ctx.restore();
  }

  function drawFallenLog(ctx, x, y) {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "rgba(18, 28, 22, 0.28)";
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y + 4), 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // sx=128, sy=32, sw=36, sh=14
    ctx.drawImage(ravenForest, 128, 32, 36, 14, Math.round(x - 27), Math.round(y - 16), 54, 21);
    ctx.restore();
  }

  function drawFlower(ctx, x, y, kind = "pink") {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (kind === "sunflower") {
      // sx=208, sy=1, sw=16, sh=28
      ctx.drawImage(ravenForest, 208, 1, 16, 28, Math.round(x - 11), Math.round(y - 34), 22, 38);
    } else if (kind === "purple") {
      // sx=178, sy=32, sw=14, sh=14
      ctx.drawImage(ravenForest, 178, 32, 14, 14, Math.round(x - 10), Math.round(y - 12), 20, 20);
    } else if (kind === "red") {
      // sx=96, sy=161, sw=15, sh=14
      ctx.drawImage(ravenForest, 96, 161, 15, 14, Math.round(x - 11), Math.round(y - 12), 22, 20);
    } else {
      // pink: sx=192, sy=16, sw=16, sh=14
      ctx.drawImage(ravenForest, 192, 16, 16, 14, Math.round(x - 12), Math.round(y - 12), 24, 21);
    }
    ctx.restore();
  }

  function drawReeds(ctx, x, y, orange = false) {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (orange) {
      // sx=80, sy=160, sw=20, sh=28
      ctx.drawImage(ravenForest, 80, 160, 20, 28, Math.round(x - 14), Math.round(y - 32), 28, 39);
    } else {
      // sx=160, sy=17, sw=16, sh=30
      ctx.drawImage(ravenForest, 160, 17, 16, 30, Math.round(x - 12), Math.round(y - 36), 24, 45);
    }
    ctx.restore();
  }

  function drawWater(ctx, x, y, w, h, timeSec = 0) {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
    // Pond border with organic shoreline & foam from Raven Forest [321,2,45,45]
    // Drawn in 9-slice style so it stays crisp at any size
    const srcX = 321, srcY = 2;
    const edge = 12, midW = 45 - edge * 2, midH = 45 - edge * 2;
    const de = 16;

    // Fill water core first with solid pond blue [384,16,16,16]
    ctx.drawImage(ravenForest, 384, 16, 16, 16, rx + de - 4, ry + de - 4, rw - de * 2 + 8, rh - de * 2 + 8);

    // Top, bottom, left, right edges
    ctx.drawImage(ravenForest, srcX + edge, srcY, midW, edge, rx + de, ry, rw - de * 2, de);
    ctx.drawImage(ravenForest, srcX + edge, srcY + 45 - edge, midW, edge, rx + de, ry + rh - de, rw - de * 2, de);
    ctx.drawImage(ravenForest, srcX, srcY + edge, edge, midH, rx, ry + de, de, rh - de * 2);
    ctx.drawImage(ravenForest, srcX + 45 - edge, srcY + edge, edge, midH, rx + rw - de, ry + de, de, rh - de * 2);

    // 4 corners
    ctx.drawImage(ravenForest, srcX, srcY, edge, edge, rx, ry, de, de);
    ctx.drawImage(ravenForest, srcX + 45 - edge, srcY, edge, edge, rx + rw - de, ry, de, de);
    ctx.drawImage(ravenForest, srcX, srcY + 45 - edge, edge, edge, rx, ry + rh - de, de, de);
    ctx.drawImage(ravenForest, srcX + 45 - edge, srcY + 45 - edge, edge, edge, rx + rw - de, ry + rh - de, de, de);

    // Subtle animated water ripples
    ctx.fillStyle = "rgba(143, 211, 255, 0.35)";
    const shift = Math.sin(timeSec * 2.2) * 4;
    ctx.fillRect(Math.round(rx + 22 + shift), Math.round(ry + rh * 0.42), 16, 2);
    ctx.fillRect(Math.round(rx + rw * 0.46 - shift), Math.round(ry + rh * 0.65), 14, 2);
    ctx.restore();
  }

  function drawBridge(ctx, x, y, segments = 2) {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const segW = 28;
    const segH = 30;
    for (let i = 0; i < segments; i++) {
      // Top cap + bottom wooden plank strip [272,80,16,48]
      ctx.drawImage(ravenForest, 272, 80, 16, 48, Math.round(x + i * (segW - 4)), Math.round(y), segW, segH * 2);
    }
    ctx.restore();
  }

  function drawFence(ctx, x, y, len = 3) {
    if (!mwFences.complete || mwFences.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < len; i++) {
      ctx.drawImage(mwFences, 16, 48, 16, 16, Math.round(x + i * 28), Math.round(y), 28, 28);
    }
    ctx.restore();
  }

  function drawHouse(ctx, x, y, blue = false) {
    if (!svOutside.complete || svOutside.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 32, 54, 15, 0.44, 8, 5);
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(Math.round(x - 46), Math.round(y + 28), 92, 12);
    }
    const sy = blue ? 304 : 176;
    ctx.drawImage(svOutside, 0, sy, 64, 64, Math.round(x - 48), Math.round(y - 56), 96, 96);
    ctx.restore();
  }

  function drawBonfire(ctx, x, y, timeSec) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const frame = Math.floor(timeSec * 8) % 4;
    // Warm glow
    const grad = ctx.createRadialGradient(x, y, 4, x, y, 36);
    grad.addColorStop(0, "rgba(251, 146, 60, 0.35)");
    grad.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, 36, 0, Math.PI * 2); ctx.fill();
    if (envImgs.bonfire.complete && envImgs.bonfire.naturalWidth > 0) {
      ctx.drawImage(envImgs.bonfire, frame * 32, 0, 32, 32, Math.round(x - 18), Math.round(y - 18), 36, 36);
    }
    ctx.restore();
  }

  function drawDungeonBanner(ctx, x, y, colorIdx, timeSec = 0) {
    const fIdx = (Math.floor(timeSec * 6) + Math.abs(colorIdx || 0)) % envImgs.v2Flags.length;
    const bImg = envImgs.v2Flags[fIdx];
    if (!bImg || !bImg.complete || bImg.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bImg, 0, 0, 16, 16, Math.round(x - 14), Math.round(y), 28, 28);
    ctx.restore();
  }

  function drawBush(ctx, x, y, kind) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 4, 15, 5, 0.34, 4, 3);
    } else {
      ctx.fillStyle = "rgba(18, 28, 22, 0.25)";
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + 4), 13, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ravenForest.complete && ravenForest.naturalWidth > 0) {
      if (kind === 1) {
        // square bush: sx=176, sy=16, sw=16, sh=15
        ctx.drawImage(ravenForest, 176, 16, 16, 15, Math.round(x - 14), Math.round(y - 18), 28, 26);
      } else {
        // round bush: sx=144, sy=16, sw=16, sh=15
        ctx.drawImage(ravenForest, 144, 16, 16, 15, Math.round(x - 15), Math.round(y - 19), 30, 28);
      }
    } else if (kind === 1 && mwObjects.complete && mwObjects.naturalWidth > 0) {
      ctx.drawImage(mwObjects, 0, 16, 16, 16, Math.round(x - 14), Math.round(y - 14), 28, 28);
    } else if (svOutside.complete && svOutside.naturalWidth > 0) {
      ctx.drawImage(svOutside, 48, 96, 16, 16, Math.round(x - 16), Math.round(y - 18), 32, 32);
    }
    ctx.restore();
  }

  const _pillarCache = {};
  function getThemedPillarCanvas(biomeId) {
    const bKey = biomeId || "crypt";
    if (_pillarCache[bKey]) return _pillarCache[bKey];
    if (!envImgs.v2Tileset.complete || envImgs.v2Tileset.naturalWidth === 0) return null;
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 48;
    const cg = c.getContext("2d");
    cg.imageSmoothingEnabled = false;
    cg.drawImage(envImgs.v2Tileset, 80, 0, 16, 16, 0, 0, 24, 24);
    cg.drawImage(envImgs.v2Tileset, 80, 64, 16, 16, 0, 22, 24, 24);
    const bStyle = BIOME_SURFACE_TINT[bKey];
    if (bStyle && bStyle.wall) {
      cg.globalCompositeOperation = "source-atop";
      cg.fillStyle = bStyle.wall;
      cg.fillRect(0, 0, 24, 48);
      if (bKey === "citadel") {
        cg.fillStyle = "rgba(251, 191, 36, 0.45)";
        cg.fillRect(2, 4, 20, 2);
        cg.fillRect(2, 42, 20, 2);
      } else if (bKey === "frost") {
        cg.fillStyle = "rgba(224, 242, 254, 0.45)";
        cg.fillRect(2, 0, 20, 3);
      } else if (bKey === "arcane") {
        cg.fillStyle = "rgba(216, 180, 254, 0.45)";
        cg.fillRect(10, 18, 4, 10);
      }
      cg.globalCompositeOperation = "source-over";
    }
    _pillarCache[bKey] = c;
    return c;
  }

  function drawDungeonPillar(ctx, x, y, biomeId = "crypt") {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 12, 16, 7, 0.48, 5, 4);
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.beginPath(); ctx.ellipse(x, y + 12, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    const pSpr = getThemedPillarCanvas(biomeId);
    if (pSpr) {
      ctx.drawImage(pSpr, Math.round(x - 12), Math.round(y - 34));
    } else if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
      ctx.drawImage(envImgs.v2Tileset, 80, 0, 16, 16, Math.round(x - 12), Math.round(y - 34), 24, 24);
      ctx.drawImage(envImgs.v2Tileset, 80, 64, 16, 16, Math.round(x - 12), Math.round(y - 12), 24, 24);
    }
    ctx.restore();
  }

  function drawCrate(ctx, x, y) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 10, 15, 5, 0.38, 4, 3);
    } else {
      ctx.fillStyle = "rgba(18, 28, 22, 0.34)";
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + 10), 13, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (oxImgs.crate.complete && oxImgs.crate.naturalWidth > 0) {
      ctx.drawImage(oxImgs.crate, 0, 0, oxImgs.crate.naturalWidth, oxImgs.crate.naturalHeight, Math.round(x - 12), Math.round(y - 12), 24, 24);
    } else {
      ctx.fillStyle = "#6b4226";
      ctx.fillRect(Math.round(x - 11), Math.round(y - 11), 22, 22);
      ctx.strokeStyle = "#3b2212";
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(x - 11), Math.round(y - 11), 22, 22);
    }
    ctx.restore();
  }

  function drawAnvil(ctx, x, y, showFullLabel = false) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 16, 30, 9, 0.44, 6, 4);
    } else {
      ctx.fillStyle = "rgba(18, 24, 22, 0.42)";
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + 16), 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pcAnvil.complete && pcAnvil.naturalWidth > 0) {
      ctx.drawImage(pcAnvil, 76, 28, 88, 68, Math.round(x - 48), Math.round(y - 34), 96, 74);
    } else if (envImgs.anvil.complete && envImgs.anvil.naturalWidth > 0) {
      ctx.drawImage(envImgs.anvil, 0, 20, 68, 56, Math.round(x - 28), Math.round(y - 26), 56, 46);
    }
    if (showFullLabel) {
      const lbl = "Ferreiro [R] · Reparo · Gemas · Forja";
      ctx.font = "bold 11.5px 'Segoe UI', Tahoma, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const tw = Math.ceil(ctx.measureText(lbl).width + 12);
      ctx.fillStyle = "rgba(15, 18, 28, 0.86)";
      ctx.fillRect(Math.round(x - tw / 2), Math.round(y - 42), tw, 16);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(x - tw / 2) + 0.5, Math.round(y - 42) + 0.5, tw - 1, 15);
      ctx.fillStyle = "#fde047";
      ctx.fillText(lbl, x, y - 34);
    } else {
      const lbl = "Ferreiro [R]";
      ctx.font = "bold 11px 'Segoe UI', Tahoma, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(10, 12, 18, 0.9)";
      ctx.strokeText(lbl, x, y - 28);
      ctx.fillStyle = "rgba(253, 230, 138, 0.88)";
      ctx.fillText(lbl, x, y - 28);
    }
    ctx.restore();
  }

  function drawStall(ctx, x, y, label, roofColor) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const mainRoof = roofColor || "#b91c1c";

    // Soft grounded shadow
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 18, 44, 10, 0.44, 5, 3);
    } else {
      ctx.fillStyle = "rgba(18, 28, 22, 0.40)";
      ctx.beginPath();
      ctx.ellipse(rx, ry + 18, 42, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden support posts (left & right)
    ctx.fillStyle = "#3b2212";
    ctx.fillRect(rx - 36, ry - 26, 7, 42);
    ctx.fillRect(rx + 29, ry - 26, 7, 42);
    ctx.fillStyle = "#7c4a28";
    ctx.fillRect(rx - 34, ry - 24, 3, 38);
    ctx.fillRect(rx + 31, ry - 24, 3, 38);

    // Counter body with pixel plank bands
    ctx.fillStyle = "#3b2212";
    ctx.fillRect(rx - 36, ry - 6, 72, 24);
    ctx.fillStyle = "#6e4324";
    ctx.fillRect(rx - 34, ry - 4, 68, 20);
    ctx.fillStyle = "#4d2d17";
    ctx.fillRect(rx - 34, ry + 3, 68, 2);
    ctx.fillRect(rx - 34, ry + 10, 68, 2);
    ctx.fillStyle = "#a47148";
    ctx.fillRect(rx - 36, ry - 8, 72, 6);
    ctx.fillStyle = "#c69263";
    ctx.fillRect(rx - 34, ry - 7, 68, 2);

    ctx.fillStyle = "#d97706";
    ctx.fillRect(rx - 30, ry - 12, 7, 5);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(rx - 28, ry - 14, 3, 2);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(rx + 22, ry - 12, 8, 5);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(rx + 24, ry - 14, 4, 2);

    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.fillRect(rx - 36, ry - 10, 72, 4);

    // Awning frame + striped canopy
    ctx.fillStyle = "#26150b";
    ctx.fillRect(rx - 41, ry - 32, 82, 22);
    ctx.fillStyle = mainRoof;
    ctx.fillRect(rx - 39, ry - 30, 78, 18);
    ctx.fillStyle = "#fef3c7";
    for (let sx = rx - 31; sx < rx + 35; sx += 16) {
      ctx.fillRect(sx, ry - 30, 8, 18);
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fillRect(rx - 39, ry - 30, 78, 3);
    for (let sx = rx - 39, i = 0; sx < rx + 39; sx += 8, i++) {
      ctx.fillStyle = i % 2 === 0 ? mainRoof : "#fde68a";
      ctx.fillRect(sx, ry - 12, 8, 4);
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.fillRect(sx, ry - 9, 8, 1);
    }

    if (label) {
      ctx.font = "bold 12px 'Segoe UI', Tahoma, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const tw = ctx.measureText(label).width;
      const pw = Math.ceil(tw + 12);
      ctx.fillStyle = "rgba(18, 14, 14, 0.88)";
      ctx.fillRect(Math.round(rx - pw / 2), ry - 48, pw, 15);
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(rx - pw / 2) + 0.5, ry - 47.5, pw - 1, 14);
      ctx.fillStyle = "#fef08a";
      ctx.fillText(label, rx, ry - 40);
    }
    ctx.restore();
  }

  function drawTorch(ctx, x, y, timeSec) {
    const flicker = Math.sin(timeSec * 14 + x) * 2;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Warm glow
    const grad = ctx.createRadialGradient(x, y - 2, 2, x, y - 2, 38 + flicker);
    grad.addColorStop(0, "rgba(251, 146, 60, 0.42)");
    grad.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 2, 38 + flicker, 0, Math.PI * 2);
    ctx.fill();

    const tIdx = Math.floor(timeSec * 8 + x * 0.1) % 4;
    const tImg = envImgs.v2Torches[tIdx];
    if (tImg && tImg.complete && tImg.naturalWidth > 0) {
      ctx.drawImage(tImg, 0, 0, 16, 16, Math.round(x - 14), Math.round(y - 16), 28, 28);
      ctx.restore();
      return;
    }

    // Fallback Torch stick & flame
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x - 2, y - 2, 4, 10);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(x - 4, y - 9, 8, 8);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(x - 2, y - 7 + (flicker > 0 ? -1 : 0), 4, 5);
    ctx.restore();
  }

  function drawDungeonProp(ctx, kind, x, y, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (kind === "candle") {
      const fIdx = Math.floor(timeSec * 6 + x * 0.07) % envImgs.v2Candles.length;
      const cImg = envImgs.v2Candles[fIdx];
      if (cImg && cImg.complete && cImg.naturalWidth > 0) {
        const grad = ctx.createRadialGradient(x, y - 6, 2, x, y - 6, 24);
        grad.addColorStop(0, "rgba(251, 191, 36, 0.32)");
        grad.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(x, y - 6, 24, 0, Math.PI * 2); ctx.fill();
        ctx.drawImage(cImg, 0, 0, 16, 16, Math.round(x - 14), Math.round(y - 16), 28, 28);
      }
    } else if (kind === "skull") {
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        ctx.drawImage(envImgs.v2Tileset, 112, 112, 16, 16, Math.round(x - 11), Math.round(y - 11), 22, 22);
      }
    } else if (kind === "bones") {
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        ctx.drawImage(envImgs.v2Tileset, 128, 96, 16, 16, Math.round(x - 11), Math.round(y - 11), 22, 22);
      }
    } else if (kind === "rubble") {
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        ctx.drawImage(envImgs.v2Tileset, 144, 64, 16, 16, Math.round(x - 12), Math.round(y - 12), 24, 24);
      }
    } else if (kind === "cobweb") {
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        ctx.globalAlpha = 0.85;
        ctx.drawImage(envImgs.v2Tileset, 64, 96, 16, 16, Math.round(x - 2), Math.round(y - 2), 28, 28);
      }
    } else if (kind === "shackle") {
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        const sx = Math.abs(Math.floor(x)) % 2 === 0 ? 80 : 96;
        ctx.drawImage(envImgs.v2Tileset, sx, 112, 16, 16, Math.round(x - 12), Math.round(y - 12), 24, 24);
      }
    }
    ctx.restore();
  }

  function drawDungeonDoor(ctx, dx, dy, dw, dh, locked, horizontal, biomeId = "crypt") {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(dx), ry = Math.round(dy), rw = Math.round(dw), rh = Math.round(dh);
    const bStyle = BIOME_SURFACE_TINT[biomeId] || BIOME_SURFACE_TINT.crypt;
    const [archDark, archMid, archHi] = bStyle.doorArch;
    const [woodDark, woodMid] = bStyle.doorWood;

    if (horizontal) {
      ctx.fillStyle = "#161119";
      ctx.fillRect(rx, ry, rw, rh);
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        const sy = locked ? 48 : 96;
        ctx.drawImage(envImgs.v2Tileset, 96, sy, 32, 16, rx, ry - 2, rw, rh + 4);
        // Subtle biome arch keystone trim
        ctx.fillStyle = archHi;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(rx + 2, ry, 6, 4);
        ctx.fillRect(rx + rw - 8, ry, 6, 4);
        ctx.restore();
        return;
      }
      ctx.strokeStyle = locked ? "#dc2626" : archMid;
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
      ctx.restore();
      return;
    }

    // Stylized vertical side doors (West / East) themed per biome
    const isWest = rx < 100;
    ctx.fillStyle = archDark;
    ctx.fillRect(rx, ry - 4, rw, rh + 8);
    ctx.fillStyle = archMid;
    ctx.fillRect(rx + 1, ry - 4, rw - 2, 7);
    ctx.fillRect(rx + 1, ry + rh - 3, rw - 2, 7);
    ctx.fillStyle = archHi;
    ctx.fillRect(rx + 2, ry - 3, rw - 4, 2);
    ctx.fillRect(rx + 2, ry + rh - 2, rw - 4, 2);

    if (!locked) {
      ctx.fillStyle = "#0b0810";
      ctx.fillRect(rx + 2, ry + 3, rw - 4, rh - 6);
      const stepX = isWest ? rx + rw - 8 : rx + 2;
      ctx.fillStyle = archDark;
      ctx.fillRect(stepX, ry + 5, 6, rh - 10);
      ctx.fillStyle = archMid;
      ctx.fillRect(stepX + 1, ry + 8, 4, 14);
      ctx.fillRect(stepX + 1, ry + rh - 22, 4, 14);
      ctx.fillStyle = archHi;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(isWest ? rx + 8 : rx + rw - 11, Math.round(ry + rh / 2 - 2), 3, 4);
    } else {
      ctx.fillStyle = "#140e12";
      ctx.fillRect(rx + 2, ry + 3, rw - 4, rh - 6);
      ctx.fillStyle = woodMid;
      ctx.fillRect(rx + 4, ry + 4, rw - 8, rh - 8);
      ctx.fillStyle = woodDark;
      ctx.fillRect(rx + 10, ry + 4, 2, rh - 8);
      ctx.fillRect(rx + 18, ry + 4, 2, rh - 8);
      for (const strapY of [ry + 10, ry + Math.round(rh / 2) - 2, ry + rh - 14]) {
        ctx.fillStyle = archDark;
        ctx.fillRect(rx + 3, strapY, rw - 6, 4);
        ctx.fillStyle = archHi;
        ctx.fillRect(rx + 5, strapY + 1, 2, 2);
        ctx.fillRect(rx + rw - 7, strapY + 1, 2, 2);
      }
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(rx + Math.round(rw / 2) - 2, ry + Math.round(rh / 2) - 2, 5, 5);
      ctx.fillStyle = "#fecaca";
      ctx.fillRect(rx + Math.round(rw / 2) - 1, ry + Math.round(rh / 2) - 1, 2, 2);
    }
    ctx.restore();
  }

  // Stylized sealed/cracked wall alcove on dungeon walls that have NO door (themed per biome!)
  function drawSealedWallNiche(ctx, dx, dy, dw, dh, horizontal, seed = 0, biomeId = "crypt") {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(dx), ry = Math.round(dy), rw = Math.round(dw), rh = Math.round(dh);
    const bStyle = BIOME_SURFACE_TINT[biomeId] || BIOME_SURFACE_TINT.crypt;
    const [archDark, archMid, archHi] = bStyle.doorArch;
    if (horizontal) {
      ctx.fillStyle = "rgba(10, 8, 14, 0.55)";
      ctx.fillRect(rx + 6, ry + 4, rw - 12, rh - 8);
      ctx.strokeStyle = archMid;
      ctx.lineWidth = 1;
      ctx.strokeRect(rx + 6.5, ry + 4.5, rw - 13, rh - 9);
      ctx.fillStyle = archDark;
      ctx.fillRect(rx + 16, ry + 7, 2, 8);
      ctx.fillRect(rx + 18, ry + 13, 4, 2);
      ctx.fillRect(rx + rw - 20, ry + 9, 2, 9);
      if (biomeId === "magma") {
        ctx.fillStyle = "rgba(251, 146, 60, 0.45)";
        ctx.fillRect(rx + 17, ry + 9, 1, 5);
      } else if (biomeId === "arcane") {
        ctx.fillStyle = "rgba(192, 132, 252, 0.45)";
        ctx.fillRect(rx + Math.round(rw / 2) - 2, ry + 11, 4, 4);
      }
    } else {
      ctx.fillStyle = "rgba(10, 8, 14, 0.52)";
      ctx.fillRect(rx + 5, ry + 6, rw - 10, rh - 12);
      ctx.fillStyle = archMid;
      ctx.fillRect(rx + 4, ry + 4, rw - 8, 3);
      ctx.fillRect(rx + 4, ry + rh - 7, rw - 8, 3);
      ctx.fillStyle = archHi;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(rx + 5, ry + 4, rw - 10, 1);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(10, 7, 14, 0.72)";
      for (let by = ry + 14; by < ry + rh - 10; by += 10) {
        ctx.fillRect(rx + 6, by, rw - 12, 1);
      }
      if ((Math.abs(seed) % 2) === 0) {
        ctx.fillRect(rx + 11, ry + 16, 2, 7);
        ctx.fillRect(rx + 13, ry + 22, 2, 6);
      }
    }
    ctx.restore();
  }

  // ========== Urban Town Plaza & Autotiling Architecture ==========

  // Organic autotiling transition between Grass (0) and Paved Stone / Dirt (1)
  function drawAutotileTransitions(ctx, grid, cols, rows, pathType = "dirt") {
    const isStone = pathType === "cobble";
    const grassMain = "#4d785d";
    const grassHi = "#659373";
    const grassDark = "#385b46";
    const trimCol = isStone ? "#687080" : "#b86b35";
    const trimHi = isStone ? "#969fb0" : "#dfa066";
    const pebbleCol = isStone ? "#7f8798" : "#9c5c30";

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const at = (x, y) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return grid[Math.max(0, Math.min(rows - 1, y))][Math.max(0, Math.min(cols - 1, x))];
      return grid[y][x];
    };

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        if (!at(gx, gy)) continue; // Only decorate path tiles bordering grass
        const px = gx * TILE;
        const py = gy * TILE;
        const hVal = hash(gx * 13 + 5, gy * 29 + 7);
        const nGrass = !at(gx, gy - 1);
        const sGrass = !at(gx, gy + 1);
        const wGrass = !at(gx - 1, gy);
        const eGrass = !at(gx + 1, gy);

        // Soft scalloped grass overhang + stone/earth curb pebbles along straight edges
        if (nGrass) {
          ctx.fillStyle = grassDark;
          ctx.fillRect(px, py, TILE, 3);
          ctx.fillStyle = grassMain;
          for (let ox = 0; ox < TILE; ox += 4) {
            const jut = 2 + Math.floor(hash(gx * 7 + ox, gy * 3) * 4);
            ctx.fillRect(px + ox, py, 3, jut);
          }
          if (isStone) {
            ctx.fillStyle = trimHi;
            ctx.fillRect(px + 3, py + 4, 8, 2);
            ctx.fillRect(px + 18, py + 4, 9, 2);
          }
        }
        if (sGrass) {
          ctx.fillStyle = grassDark;
          ctx.fillRect(px, py + TILE - 3, TILE, 3);
          ctx.fillStyle = grassHi;
          for (let ox = 1; ox < TILE; ox += 4) {
            const jut = 2 + Math.floor(hash(gx * 11 + ox, gy * 5) * 4);
            ctx.fillRect(px + ox, py + TILE - jut, 3, jut);
          }
          if (isStone) {
            ctx.fillStyle = trimCol;
            ctx.fillRect(px + 4, py + TILE - 5, 9, 2);
            ctx.fillRect(px + 19, py + TILE - 5, 8, 2);
          }
        }
        if (wGrass) {
          ctx.fillStyle = grassDark;
          ctx.fillRect(px, py, 3, TILE);
          ctx.fillStyle = grassMain;
          for (let oy = 0; oy < TILE; oy += 4) {
            const jut = 2 + Math.floor(hash(gx * 5, gy * 13 + oy) * 4);
            ctx.fillRect(px, py + oy, jut, 3);
          }
        }
        if (eGrass) {
          ctx.fillStyle = grassDark;
          ctx.fillRect(px + TILE - 3, py, 3, TILE);
          ctx.fillStyle = grassHi;
          for (let oy = 1; oy < TILE; oy += 4) {
            const jut = 2 + Math.floor(hash(gx * 9, gy * 17 + oy) * 4);
            ctx.fillRect(px + TILE - jut, py + oy, jut, 3);
          }
        }

        // Rounded outer corners when two adjacent sides are grass
        if (nGrass && wGrass) {
          ctx.fillStyle = grassMain;
          ctx.fillRect(px, py, 9, 6);
          ctx.fillRect(px, py, 6, 9);
          ctx.fillStyle = grassHi;
          ctx.fillRect(px + 2, py + 2, 4, 4);
        }
        if (nGrass && eGrass) {
          ctx.fillStyle = grassMain;
          ctx.fillRect(px + TILE - 9, py, 9, 6);
          ctx.fillRect(px + TILE - 6, py, 6, 9);
          ctx.fillStyle = grassHi;
          ctx.fillRect(px + TILE - 6, py + 2, 4, 4);
        }
        if (sGrass && wGrass) {
          ctx.fillStyle = grassMain;
          ctx.fillRect(px, py + TILE - 6, 9, 6);
          ctx.fillRect(px, py + TILE - 9, 6, 9);
          ctx.fillStyle = grassHi;
          ctx.fillRect(px + 2, py + TILE - 6, 4, 4);
        }
        if (sGrass && eGrass) {
          ctx.fillStyle = grassMain;
          ctx.fillRect(px + TILE - 9, py + TILE - 6, 9, 6);
          ctx.fillRect(px + TILE - 6, py + TILE - 9, 6, 9);
          ctx.fillStyle = grassHi;
          ctx.fillRect(px + TILE - 6, py + TILE - 6, 4, 4);
        }

        // Inner diagonal grass tufts & scattered border pebbles
        if (!nGrass && !wGrass && !at(gx - 1, gy - 1)) {
          ctx.fillStyle = grassMain;
          ctx.fillRect(px, py, 5, 4);
          ctx.fillRect(px, py, 4, 5);
        }
        if (!nGrass && !eGrass && !at(gx + 1, gy - 1)) {
          ctx.fillStyle = grassMain;
          ctx.fillRect(px + TILE - 5, py, 5, 4);
          ctx.fillRect(px + TILE - 4, py, 4, 5);
        }
        if (!sGrass && !wGrass && !at(gx - 1, gy + 1)) {
          ctx.fillStyle = grassMain;
          ctx.fillRect(px, py + TILE - 4, 5, 4);
          ctx.fillRect(px, py + TILE - 5, 4, 5);
        }
        if (!sGrass && !eGrass && !at(gx + 1, gy + 1)) {
          ctx.fillStyle = grassMain;
          ctx.fillRect(px + TILE - 5, py + TILE - 4, 5, 4);
          ctx.fillRect(px + TILE - 4, py + TILE - 5, 4, 5);
        }

        if ((nGrass || sGrass || wGrass || eGrass) && hVal > 0.42) {
          const pxOff = 6 + Math.floor(hVal * 18);
          const pyOff = nGrass ? 6 : sGrass ? TILE - 8 : 10 + Math.floor(hVal * 10);
          ctx.fillStyle = pebbleCol;
          ctx.fillRect(px + pxOff, py + pyOff, 3, 2);
          ctx.fillStyle = trimHi;
          ctx.fillRect(px + pxOff, py + pyOff, 2, 1);
        }
      }
    }
    ctx.restore();
  }

  // Low carved stone perimeter wall with pillars (replaces wooden fence in the urban Plaza)
  function drawStoneLowWall(ctx, x, y, len = 6, capLeft = true, capRight = true) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const segW = 28;
    const totalW = len * segW;
    const rx = Math.round(x), ry = Math.round(y);

    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx + totalW * 0.5, ry + 20, totalW * 0.52, 6, 0.34, 4, 3);
    } else {
      ctx.fillStyle = "rgba(12, 18, 16, 0.30)";
      ctx.fillRect(rx + 2, ry + 17, totalW, 5);
    }

    // Main masonry wall body
    ctx.fillStyle = "#2d333f";
    ctx.fillRect(rx, ry + 3, totalW, 16);
    ctx.fillStyle = "#646d7e";
    ctx.fillRect(rx + 1, ry + 4, totalW - 2, 5);
    // Top coping stone slabs + highlight
    ctx.fillStyle = "#8e97a8";
    ctx.fillRect(rx + 1, ry + 4, totalW - 2, 2);
    // Front ashlar stone courses
    ctx.fillStyle = "#4c5463";
    ctx.fillRect(rx + 1, ry + 9, totalW - 2, 9);
    ctx.fillStyle = "#363c48";
    ctx.fillRect(rx + 1, ry + 13, totalW - 2, 1);
    for (let sx = rx + 14; sx < rx + totalW - 6; sx += 14) {
      ctx.fillRect(sx, ry + 4, 1, 5);
      ctx.fillRect(sx - 7, ry + 9, 1, 4);
      ctx.fillRect(sx, ry + 14, 1, 4);
    }

    const drawPillar = (px) => {
      ctx.fillStyle = "#262b36";
      ctx.fillRect(px - 7, ry - 2, 14, 23);
      ctx.fillStyle = "#768094";
      ctx.fillRect(px - 6, ry - 1, 12, 6);
      ctx.fillStyle = "#a3adbf";
      ctx.fillRect(px - 6, ry - 1, 12, 2);
      ctx.fillStyle = "#596273";
      ctx.fillRect(px - 5, ry + 6, 10, 13);
      ctx.fillStyle = "#3d4452";
      ctx.fillRect(px - 5, ry + 12, 10, 1);
    };
    if (capLeft) drawPillar(rx + 4);
    if (capRight) drawPillar(rx + totalW - 4);
    ctx.restore();
  }

  // Wrought-iron street lamppost with warm glowing glass lantern
  function drawIronLampPost(ctx, x, y, timeSec = 0, nightStrength = 0.4) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x), ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 3, 11, 4.5, 0.40, 4, 2);
    }
    // Stone plinth & cast-iron post
    ctx.fillStyle = "#4b5563";
    ctx.fillRect(rx - 5, ry - 3, 10, 6);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(rx - 4, ry - 3, 8, 1);
    ctx.fillStyle = "#1e242d";
    ctx.fillRect(rx - 2, ry - 32, 4, 30);
    ctx.fillStyle = "#475569";
    ctx.fillRect(rx - 1, ry - 31, 1, 28);
    // Crossbar & lantern housing
    ctx.fillStyle = "#1e242d";
    ctx.fillRect(rx - 5, ry - 34, 10, 2);
    ctx.fillRect(rx - 5, ry - 44, 10, 10);
    ctx.fillRect(rx - 3, ry - 47, 6, 3);
    ctx.fillRect(rx - 1, ry - 49, 2, 2);
    // Warm flickering lantern glass
    const pulse = 0.88 + 0.12 * Math.sin(timeSec * 6.5 + x * 0.17);
    const glowR = Math.round((28 + nightStrength * 22) * pulse);
    const glowA = (0.18 + nightStrength * 0.28) * pulse;
    const g = ctx.createRadialGradient(rx, ry - 39, 2, rx, ry - 39, glowR);
    g.addColorStop(0, `rgba(255, 214, 125, ${glowA})`);
    g.addColorStop(0.5, `rgba(251, 146, 60, ${glowA * 0.45})`);
    g.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rx, ry - 39, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fb923c";
    ctx.fillRect(rx - 3, ry - 42, 6, 6);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(rx - 2, ry - 41, 4, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(rx - 1, ry - 40, 2, 2);
    ctx.restore();
  }

  // Stone bench from TopDown Basic TX Props (with fallback)
  function drawWoodenBench(ctx, x, y) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x), ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 6, 24, 6.5, 0.40, 4, 2);
    }
    if (tdProps.complete && tdProps.naturalWidth > 0) {
      ctx.drawImage(tdProps, 288, 12, 64, 46, rx - 24, ry - 20, 48, 34);
      ctx.restore();
      return;
    }
    ctx.fillStyle = "#1e242d";
    ctx.fillRect(rx - 17, ry - 6, 3, 12);
    ctx.fillRect(rx + 14, ry - 6, 3, 12);
    ctx.fillStyle = "#8c5835";
    ctx.fillRect(rx - 19, ry - 14, 38, 12);
    ctx.restore();
  }

  // Adventurer Guild Notice Board with pinned parchment scrolls
  function drawNoticeBoard(ctx, x, y) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x), ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 5, 19, 5.5, 0.40, 4, 2);
    }
    // Timber posts
    ctx.fillStyle = "#3b2212";
    ctx.fillRect(rx - 15, ry - 26, 4, 30);
    ctx.fillRect(rx + 11, ry - 26, 4, 30);
    // Backing board
    ctx.fillStyle = "#4a2c18";
    ctx.fillRect(rx - 17, ry - 28, 34, 20);
    ctx.fillStyle = "#6e4324";
    ctx.fillRect(rx - 15, ry - 26, 30, 16);
    // Pitched shingle roof cap
    ctx.fillStyle = "#2b180d";
    ctx.fillRect(rx - 20, ry - 33, 40, 6);
    ctx.fillStyle = "#7c4a28";
    ctx.fillRect(rx - 18, ry - 32, 36, 4);
    ctx.fillStyle = "#a46a42";
    ctx.fillRect(rx - 18, ry - 32, 36, 1);
    // Pinned parchment notices & wax seals
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(rx - 12, ry - 24, 8, 10);
    ctx.fillRect(rx - 2, ry - 23, 7, 8);
    ctx.fillRect(rx + 7, ry - 24, 6, 11);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(rx - 9, ry - 24, 2, 2);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(rx + 1, ry - 23, 2, 2);
    ctx.fillStyle = "#92400e";
    ctx.fillRect(rx - 11, ry - 20, 6, 1);
    ctx.fillRect(rx - 11, ry - 18, 5, 1);
    ctx.fillRect(rx + 8, ry - 20, 4, 1);
    ctx.restore();
  }

  // Small carved stone courtyard fountain with animated water jet & ripples
  function drawPlazaFountain(ctx, x, y, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x), ry = Math.round(y);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 6, 26, 11, 0.42, 5, 3);
    }
    // Outer stone basin rim
    ctx.fillStyle = "#4b5563";
    ctx.beginPath();
    ctx.ellipse(rx, ry, 23, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8e97a8";
    ctx.beginPath();
    ctx.ellipse(rx, ry - 2, 23, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Animated clear water pool
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.ellipse(rx, ry - 2, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    const rip = 7 + Math.sin(timeSec * 4) * 3;
    ctx.strokeStyle = "rgba(186, 230, 253, 0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(rx, ry - 2, rip, rip * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Center stone pedestal & water spout
    ctx.fillStyle = "#646d7e";
    ctx.fillRect(rx - 4, ry - 14, 8, 12);
    ctx.fillStyle = "#a3adbf";
    ctx.fillRect(rx - 6, ry - 15, 12, 3);
    const jetH = 5 + Math.round(Math.abs(Math.sin(timeSec * 7)) * 3);
    ctx.fillStyle = "#7dd3fc";
    ctx.fillRect(rx - 2, ry - 15 - jetH, 4, jetH);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(rx - 1, ry - 15 - jetH, 2, 2);
    const dropOff = Math.floor(timeSec * 10) % 4;
    ctx.fillRect(rx - 6 - dropOff, ry - 12 + dropOff, 2, 2);
    ctx.fillRect(rx + 5 + dropOff, ry - 12 + dropOff, 2, 2);
    ctx.restore();
  }

  // Carved stone masonry coping border around the Plaza pond (clean finished look, no stacked crates)
  function drawStonePond(ctx, x, y, w, h, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx + rw * 0.5, ry + rh * 0.5 + 4, rw * 0.54, rh * 0.52, 0.34, 4, 3);
    }
    // Outer stone curb base
    ctx.fillStyle = "#3b4252";
    ctx.fillRect(rx - 4, ry - 4, rw + 8, rh + 8);
    ctx.fillStyle = "#7c8596";
    ctx.fillRect(rx - 3, ry - 3, rw + 6, rh + 5);
    ctx.fillStyle = "#9aa3b5";
    ctx.fillRect(rx - 3, ry - 3, rw + 6, 2);

    // Inner pond water
    drawWater(ctx, rx + 3, ry + 3, rw - 6, rh - 6, timeSec);

    // Carved stone coping blocks around the 4 edges
    ctx.fillStyle = "#4c566a";
    for (let sx = rx + 8; sx < rx + rw - 4; sx += 14) {
      ctx.fillRect(sx, ry - 3, 1, 6);
      ctx.fillRect(sx, ry + rh - 3, 1, 6);
    }
    for (let sy = ry + 8; sy < ry + rh - 4; sy += 14) {
      ctx.fillRect(rx - 3, sy, 6, 1);
      ctx.fillRect(rx + rw - 3, sy, 6, 1);
    }
    // Corner bollards
    for (const [cx, cy] of [[rx - 4, ry - 4], [rx + rw - 4, ry - 4], [rx - 4, ry + rh - 4], [rx + rw - 4, ry + rh - 4]]) {
      ctx.fillStyle = "#646d7e";
      ctx.fillRect(cx, cy, 8, 8);
      ctx.fillStyle = "#adb6c7";
      ctx.fillRect(cx + 1, cy + 1, 6, 2);
    }
    ctx.restore();
  }

  // Circular carved stone Dais with glowing runes from TopDown Basic TX Props beneath the Dungeon Portal
  function drawPortalRunePedestal(ctx, x, y, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x), ry = Math.round(y + 10);

    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, rx, ry + 5, 58, 25, 0.42, 4, 3);
    }

    if (tdProps.complete && tdProps.naturalWidth > 0) {
      ctx.drawImage(tdProps, 350, 266, 98, 84, rx - 50, ry - 26, 100, 62);
    } else {
      ctx.fillStyle = "#667085";
      ctx.beginPath();
      ctx.ellipse(rx, ry, 52, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const runePulse = 0.38 + 0.24 * Math.sin(timeSec * 2.6);
    ctx.strokeStyle = `rgba(167, 139, 250, ${runePulse * 0.8})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(rx, ry + 2, 30, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawDungeonChest(ctx, x, y, opened, isTreasure, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (!opened) {
      const grad = ctx.createRadialGradient(x, y, 4, x, y, 30);
      grad.addColorStop(0, isTreasure ? "rgba(34, 211, 238, 0.35)" : "rgba(251, 191, 36, 0.38)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath(); ctx.ellipse(x, y + 13, 18, 6, 0, 0, Math.PI * 2); ctx.fill();

    const arr = opened ? envImgs.v2ChestsOpen : envImgs.v2Chests;
    const fIdx = opened ? 3 : Math.floor(timeSec * 5) % 4;
    const chImg = arr[fIdx];
    if (chImg && chImg.complete && chImg.naturalWidth > 0) {
      ctx.drawImage(chImg, 0, 0, 16, 16, Math.round(x - 16), Math.round(y - 16), 32, 32);
    }
    ctx.restore();
  }

  function drawTrap(ctx, x, y, active) {
    const idx = active ? 0 : 2;
    const pk = envImgs.v2Peaks[idx];
    if (!pk || !pk.complete || pk.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pk, 0, 0, 16, 16, Math.round(x - 14), Math.round(y - 14), 28, 28);
    ctx.restore();
  }

  function drawStairs(ctx, x, y, isUp = false, cleared = true, timeSec = 0) {
    const cacheKey = `stairs_stone_v2_${isUp ? "up" : "dn"}_${cleared ? "1" : "0"}`;
    const bw = 54;
    const bh = 54;
    if (!cache[cacheKey]) {
      const off = document.createElement("canvas");
      off.width = bw;
      off.height = bh;
      const g = off.getContext("2d");
      g.imageSmoothingEnabled = false;
      const ox = 5;
      const oy = 5;
      const w = 44;
      const h = 42;

      // Dark stone mortar base
      g.fillStyle = "#161314";
      g.fillRect(ox - 4, oy - 4, w + 8, h + 7);

      // Rough stone blocks on top lintel and side walls (with mortar gaps & highlights)
      const drawStoneBlock = (bx, by, wBlk, hBlk, baseCol, hiCol, shCol) => {
        g.fillStyle = "#161314";
        g.fillRect(bx, by, wBlk, hBlk);
        g.fillStyle = baseCol;
        g.fillRect(bx + 1, by + 1, wBlk - 2, hBlk - 2);
        g.fillStyle = hiCol;
        g.fillRect(bx + 1, by + 1, wBlk - 3, 1);
        g.fillRect(bx + 1, by + 1, 1, hBlk - 3);
        g.fillStyle = shCol;
        g.fillRect(bx + 2, by + hBlk - 2, wBlk - 3, 1);
      };

      // Top lintel (4 uneven medieval stone blocks)
      const lintelWidths = [12, 13, 12, 13];
      let lx = ox - 3;
      for (let i = 0; i < lintelWidths.length; i++) {
        drawStoneBlock(lx, oy - 3, lintelWidths[i], 7, i % 2 === 0 ? "#5c534d" : "#4e4641", "#857a72", "#322c29");
        lx += lintelWidths[i];
      }
      // Side stone cheeks (5 stacked irregular blocks per side)
      for (let row = 0; row < 5; row++) {
        const sy = oy + 4 + row * 8;
        const sh = row === 4 ? 7 : 8;
        drawStoneBlock(ox - 3, sy, 6, sh, row % 2 === 0 ? "#4e4641" : "#423b37", "#6f655e", "#26211f");
        drawStoneBlock(ox + w - 3, sy, 6, sh, row % 2 === 1 ? "#4e4641" : "#423b37", "#6f655e", "#26211f");
      }

      if (isUp) {
        // Ascending stone stairs: warm/sky top landing, weathered stone treads widening toward viewer
        g.fillStyle = "#2b4252";
        g.fillRect(ox + 3, oy + 4, w - 6, 8);
        const upStone = ["#7a8a96", "#6b635b", "#5c534d", "#4c4540", "#3a3430"];
        const upHi    = ["#a8bac7", "#8a8076", "#786e66", "#635a54", "#4e4641"];
        for (let s = 0; s < 5; s++) {
          const sy = oy + 5 + s * 7;
          const inset = (4 - s) * 1;
          const sx = ox + 3 + inset;
          const sw = w - 6 - inset * 2;
          g.fillStyle = "#161314";
          g.fillRect(sx, sy + 5, sw, 2);
          g.fillStyle = upStone[s];
          g.fillRect(sx, sy, sw, 5);
          g.fillStyle = upHi[s];
          g.fillRect(sx + 1, sy, sw - 2, 1);
          // Stone block seam + chipped speckles
          const seamX = sx + Math.round(sw * (s % 2 === 0 ? 0.38 : 0.62));
          g.fillStyle = "#231f1e";
          g.fillRect(seamX, sy + 1, 1, 4);
          g.fillRect(sx + 4 + (s * 5) % Math.max(4, sw - 8), sy + 2, 2, 1);
        }
      } else {
        // Descending 3D stone stairs: dark subterranean pit + 5 rough-hewn stone treads
        g.fillStyle = "#0b090b";
        g.fillRect(ox + 3, oy + 4, w - 6, 13);
        const dnStone = ["#2f2a28", "#3d3633", "#4d4540", "#5f554f", "#73675f"];
        const dnHi    = ["#463f3b", "#574e49", "#6b6059", "#82766e", "#998b82"];
        for (let s = 0; s < 5; s++) {
          const sy = oy + 10 + s * 6;
          const inset = Math.round((4 - s) * 1.4);
          const sx = ox + 3 + inset;
          const sw = w - 6 - inset * 2;
          // Deep riser shadow
          g.fillStyle = "#110e0f";
          g.fillRect(sx, sy + 4, sw, 2);
          // Rough stone tread
          g.fillStyle = dnStone[s];
          g.fillRect(sx, sy, sw, 4);
          // Chipped front edge highlight
          g.fillStyle = dnHi[s];
          g.fillRect(sx + 1, sy, sw - 3, 1);
          // Block joint & weathered stone pits
          const seamX = sx + Math.round(sw * (s % 2 === 0 ? 0.44 : 0.58));
          g.fillStyle = "#1c1817";
          g.fillRect(seamX, sy, 1, 4);
          g.fillRect(sx + 3 + (s * 7) % Math.max(4, sw - 7), sy + 2, 2, 1);
          if (cleared && s >= 2) {
            // Subtle dungeon moss flecks on lower steps
            g.fillStyle = "#3f6212";
            g.fillRect(sx + 2, sy + 1, 2, 1);
            g.fillRect(sx + sw - 5, sy + 2, 2, 1);
          }
        }
      }
      cache[cacheKey] = off;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cache[cacheKey], Math.round(x - bw / 2), Math.round(y - bh / 2));
    if (!isUp && cleared) {
      // Subtle pulsing stone-rune upward arrow at bottom threshold
      const pulse = 0.55 + 0.35 * Math.sin(timeSec * 4);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#4ade80";
      const cx = Math.round(x);
      const by = Math.round(y + 23);
      ctx.fillRect(cx - 1, by, 2, 4);
      ctx.fillRect(cx - 3, by + 1, 6, 2);
    }
    ctx.restore();
  }

  function drawKey(ctx, x, y, timeSec = 0) {
    const kImg = envImgs.v2Keys[Math.floor(timeSec * 6) % 4];
    if (!kImg || !kImg.complete || kImg.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(kImg, 0, 0, 16, 16, Math.round(x - 12), Math.round(y - 12), 24, 24);
    ctx.restore();
  }

  // Helper for crisp pixel-art crystals / glowing pools used in themed dungeon biomes
  function drawCrystal(ctx, x, y, mainCol, hiCol, glowRgb, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const pulse = 0.22 + 0.08 * Math.sin(timeSec * 3.5 + x * 0.1);
    const grad = ctx.createRadialGradient(x, y - 8, 2, x, y - 8, 26);
    grad.addColorStop(0, `rgba(${glowRgb}, ${pulse})`);
    grad.addColorStop(1, `rgba(${glowRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y - 8, 26, 0, Math.PI * 2); ctx.fill();
    if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, x, y + 6, 13, 4.5, 0.38, 3, 2);
    // Main shard + side shards (pixel-art stepped polygons)
    ctx.fillStyle = mainCol;
    ctx.fillRect(Math.round(x - 4), Math.round(y - 18), 8, 22);
    ctx.fillRect(Math.round(x - 2), Math.round(y - 23), 4, 5);
    ctx.fillRect(Math.round(x - 9), Math.round(y - 9), 5, 12);
    ctx.fillRect(Math.round(x + 4), Math.round(y - 11), 5, 14);
    ctx.fillStyle = hiCol;
    ctx.fillRect(Math.round(x - 3), Math.round(y - 19), 2, 14);
    ctx.fillRect(Math.round(x - 8), Math.round(y - 8), 2, 7);
    ctx.fillRect(Math.round(x + 5), Math.round(y - 10), 2, 8);
    ctx.restore();
  }

  function drawHazardPool(ctx, x, y, rx, ry, fillCol, edgeCol, bubbleCol, timeSec = 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = edgeCol;
    ctx.beginPath(); ctx.ellipse(x, y, rx + 3, ry + 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fillCol;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    // Gentle animated bubbles/ripples
    const b1 = Math.sin(timeSec * 3 + x) * 3;
    const b2 = Math.cos(timeSec * 2.4 + y) * 3;
    ctx.fillStyle = bubbleCol;
    ctx.fillRect(Math.round(x - rx * 0.35 + b1), Math.round(y - ry * 0.15), 4, 3);
    ctx.fillRect(Math.round(x + rx * 0.22), Math.round(y + ry * 0.18 + b2 * 0.5), 3, 3);
    ctx.restore();
  }

  function drawBiomeDecor(ctx, biomeId, w, h, roomSeed, timeSec = 0) {
    const id = biomeId || "crypt";
    const h1 = hash(roomSeed, 11);
    const h2 = hash(roomSeed, 17);

    if (id === "forest") {
      // Bosque Sombrio: árvores CraftPix, cogumelos, arbustos e rochas (sem sombra duplicada)
      drawCraftpixProp(ctx, "trees", 3, 64, 96, 72);
      drawCraftpixProp(ctx, "trees", 4, w - 64, 96, 72);
      drawCraftpixProp(ctx, "trees", 5, 62, h - 42, 68);
      drawCraftpixProp(ctx, "trees", 0, w - 62, h - 42, 68);
      drawCraftpixProp(ctx, "rocks", 0, 114, 94, 32);
      drawCraftpixProp(ctx, "bushes", 3, w - 116, 94, 34);
      drawCraftpixProp(ctx, "forestObjects", 0, 114, h - 56, 28);
      if (h1 > 0.35) drawCraftpixProp(ctx, "forestObjects", 3, w - 116, h - 54, 28);
    } else if (id === "flooded") {
      // Catacumbas Submersas: lagos Tiny Swords + cristais azuis e conchas/cogumelos CraftPix
      drawTinySwordsPond(ctx, 44, 72, 74, 52, timeSec, h1 > 0.6);
      drawTinySwordsPond(ctx, w - 118, h - 98, 74, 52, timeSec, false);
      drawCraftpixProp(ctx, "crystals", 0, w - 52, 78, 36);
      drawCraftpixProp(ctx, "crystals", 1, 52, h - 50, 36);
      drawCraftpixProp(ctx, "rockyArea", 2, 126, 94, 30);
      drawCraftpixProp(ctx, "rocks", 2, w - 130, h - 56, 30);
    } else if (id === "magma") {
      // Forja Magmática: poças de lava, cristais vermelhos CraftPix, chamas e rochas
      drawHazardPool(ctx, 74, 98, 28, 16, "rgba(234, 88, 12, 0.75)", "rgba(124, 45, 18, 0.88)", "#fde047", timeSec);
      drawHazardPool(ctx, w - 76, h - 62, 30, 17, "rgba(234, 88, 12, 0.75)", "rgba(124, 45, 18, 0.88)", "#fde047", timeSec + 1.2);
      drawCraftpixProp(ctx, "crystals", 6, 48, 68, 38);
      drawCraftpixProp(ctx, "crystals", 7, w - 48, h - 46, 38);
      drawTinySwordsFire(ctx, w - 64, 92, timeSec, 0);
      drawTinySwordsFire(ctx, 64, h - 56, timeSec + 0.7, 2);
      drawCraftpixProp(ctx, "rocks", 3, 122, 94, 32);
      drawCraftpixProp(ctx, "rocks", 4, w - 124, h - 56, 32);
    } else if (id === "frost") {
      // Caverna Glacial: cristais de gelo CraftPix, lago congelado e cave-objects
      drawCraftpixProp(ctx, "crystals", 0, 78, 98, 40);
      drawCraftpixProp(ctx, "crystals", 2, w - 78, 98, 40);
      drawCraftpixProp(ctx, "caveObjects", 4, 64, h - 54, 38);
      drawCraftpixProp(ctx, "caveObjects", 5, w - 64, h - 54, 38);
      drawTinySwordsPond(ctx, 108, h - 78, 56, 38, timeSec * 0.4, false);
      drawCraftpixProp(ctx, "rocks", 0, 118, 92, 30);
      drawCraftpixProp(ctx, "rocks", 1, w - 118, h - 58, 30);
    } else if (id === "ruins") {
      // Ruínas Áridas: pilares e blocos CraftPix ruins + esqueletos antigos, rochas e arbustos
      drawCraftpixProp(ctx, "ruins", 0, 54, 78, 48);
      drawCraftpixProp(ctx, "ruins", 1, w - 54, 78, 48);
      drawCraftpixProp(ctx, "ruins", 4, 66, h - 46, 44);
      drawCraftpixProp(ctx, "ruins", 5, w - 66, h - 46, 44);
      drawCraftpixProp(ctx, "undead", 5, 108, 94, 34);
      drawCraftpixProp(ctx, "rocks", 2, w - 110, 92, 30);
      drawCraftpixProp(ctx, "bushes", 9, w - 108, h - 58, 32);
    } else if (id === "swamp") {
      // Pântano Venenoso: poças tóxicas, cursed-land, esqueletos afundados e cogumelos
      drawHazardPool(ctx, 76, 98, 28, 16, "rgba(101, 163, 13, 0.74)", "rgba(54, 83, 20, 0.88)", "#bef264", timeSec);
      drawHazardPool(ctx, w - 78, h - 62, 30, 17, "rgba(101, 163, 13, 0.74)", "rgba(54, 83, 20, 0.88)", "#bef264", timeSec + 1.5);
      drawCraftpixProp(ctx, "cursedLand", 2, w - 64, 96, 40);
      drawCraftpixProp(ctx, "cursedLand", 4, 64, h - 46, 40);
      drawCraftpixProp(ctx, "undead", 6, 118, h - 56, 32);
      drawCraftpixProp(ctx, "rockyArea", 0, w - 118, 92, 30);
    } else if (id === "arcane") {
      // Santuário Arcano: cristais violeta CraftPix + ruínas azul-acinzentadas
      drawCraftpixProp(ctx, "ruins", 2, 56, 84, 48);
      drawCraftpixProp(ctx, "ruins", 3, w - 54, 72, 46);
      drawCraftpixProp(ctx, "crystals", 3, 84, 102, 40);
      drawCraftpixProp(ctx, "crystals", 4, w - 78, 98, 40);
      drawCraftpixProp(ctx, "crystals", 5, 62, h - 54, 38);
      drawCraftpixProp(ctx, "crystals", 3, w - 62, h - 54, 38);
    } else if (id === "ash") {
      // Bastião das Cinzas: árvores queimadas, esqueletos carbonizados, cristais negros e chamas
      drawCraftpixProp(ctx, "trees", 11, 56, 84, 62);
      drawCraftpixProp(ctx, "caveObjects", 0, w - 52, 72, 42);
      drawTinySwordsFire(ctx, 64, h - 56, timeSec, 0);
      drawTinySwordsFire(ctx, w - 64, h - 56, timeSec + 1.0, 1);
      drawCraftpixProp(ctx, "undead", 7, 116, 92, 34);
      drawCraftpixProp(ctx, "caveObjects", 6, w - 116, h - 56, 42);
      drawCraftpixProp(ctx, "rocks", 3, w - 118, 94, 30);
    } else if (id === "citadel") {
      // Cidadela do Marco: torres, cristais rubi CraftPix, ruínas, crânios e chamas
      drawTinySwordsBuilding(ctx, "Tower", 54, 82, 44, "red");
      drawTinySwordsBuilding(ctx, "Tower", w - 54, 82, 44, "red");
      drawCraftpixProp(ctx, "ruins", 6, 52, h - 46, 44);
      drawCraftpixProp(ctx, "ruins", 7, w - 52, h - 46, 44);
      drawCraftpixProp(ctx, "crystals", 6, 92, 92, 38);
      drawCraftpixProp(ctx, "caveObjects", 3, w - 92, 92, 36);
      drawTinySwordsFire(ctx, 90, h - 56, timeSec, 2);
      drawTinySwordsFire(ctx, w - 90, h - 56, timeSec + 0.6, 0);
    } else {
      // Cripta de Pedra: vários esqueletos CraftPix, ossos, cave-objects e ruínas
      drawCraftpixProp(ctx, "caveObjects", 6, 56, 76, 44);
      drawCraftpixProp(ctx, "caveObjects", 3, w - 52, 70, 38);
      drawCraftpixProp(ctx, "undead", 0, 54, h - 48, 36);
      drawCraftpixProp(ctx, "undead", 1, w - 54, h - 48, 36);
      drawCraftpixProp(ctx, "undead", 5, 114, h - 52, 34);
      drawCraftpixProp(ctx, "undead", 6, w - 114, 90, 34);
      if (h1 > 0.45) drawCraftpixProp(ctx, "ruins", 0, w - 66, 86, 44);
      drawCraftpixProp(ctx, "undead", 3, 92, 94, 48);
      drawTinySwordsProp(ctx, "Tool_01", 108, h - 56, 24);
      if (h2 > 0.45) drawCraftpixProp(ctx, "rocks", 2, w - 92, h - 56, 30);
    }
  }

  // ========== Tiny Swords Town Integration (Grass, Paths, Buildings, Trees, Bushes, Rocks, Pond) ==========
  const TS_DIR = "assets/tiny_swords/";
  const loadTS = (rel) => { const im = new Image(); im.src = TS_DIR + rel; return im; };
  const tsImgs = {
    flat: loadTS("Terrain/Tilemap_Flat.png"),
    color1: loadTS("Terrain/Tilemap_color1.png"),
    color2: loadTS("Terrain/Tilemap_color2.png"),
    color3: loadTS("Terrain/Tilemap_color3.png"),
    color4: loadTS("Terrain/Tilemap_color4.png"),
    color5: loadTS("Terrain/Tilemap_color5.png"),
    waterBg: loadTS("Terrain/Water Background color.png"),
    waterFoam: loadTS("Terrain/Water Foam.png"),
    trees: [loadTS("Trees/Tree1.png"), loadTS("Trees/Tree2.png"), loadTS("Trees/Tree3.png"), loadTS("Trees/Tree4.png")],
    stumps: [loadTS("Trees/Stump 1.png"), loadTS("Trees/Stump 2.png"), loadTS("Trees/Stump 3.png"), loadTS("Trees/Stump 4.png")],
    bushes: [loadTS("Bushes/Bushe1.png"), loadTS("Bushes/Bushe2.png"), loadTS("Bushes/Bushe3.png"), loadTS("Bushes/Bushe4.png")],
    rocks: [loadTS("Rocks/Rock1.png"), loadTS("Rocks/Rock2.png"), loadTS("Rocks/Rock3.png"), loadTS("Rocks/Rock4.png")],
    waterRocks: [loadTS("WaterRocks/Water Rocks_01.png"), loadTS("WaterRocks/Water Rocks_02.png"), loadTS("WaterRocks/Water Rocks_03.png"), loadTS("WaterRocks/Water Rocks_04.png")],
    sheepIdle: loadTS("Sheep/Sheep_Idle.png"),
    sheepGrass: loadTS("Sheep/Sheep_Grass.png"),
    rubberDuck: loadTS("Props/Rubber duck.png"),
    fires: [loadTS("Props/Fire_01.png"), loadTS("Props/Fire_02.png"), loadTS("Props/Fire_03.png")],
    fx: {
      dust1: loadTS("Props/Dust_01.png"),
      dust2: loadTS("Props/Dust_02.png"),
      exp1: loadTS("Props/Explosion_01.png"),
      exp2: loadTS("Props/Explosion_02.png")
    },
    props: {
      Gold_Resource: loadTS("Props/Gold_Resource.png"),
      "Gold Stone 1": loadTS("Props/Gold Stone 1.png"),
      "Gold Stone 2": loadTS("Props/Gold Stone 2.png"),
      "Gold Stone 4": loadTS("Props/Gold Stone 4.png"),
      "Wood Resource": loadTS("Props/Wood Resource.png"),
      Tool_01: loadTS("Props/Tool_01.png"),
      Tool_02: loadTS("Props/Tool_02.png"),
      Tool_03: loadTS("Props/Tool_03.png"),
      Tool_04: loadTS("Props/Tool_04.png")
    },
    buildings: {
      House1: loadTS("Buildings/House1.png"),
      House2: loadTS("Buildings/House2.png"),
      House3: loadTS("Buildings/House3.png"),
      Barracks: loadTS("Buildings/Barracks.png"),
      Archery: loadTS("Buildings/Archery.png"),
      Tower: loadTS("Buildings/Tower.png")
    },
    coloredBuildings: {}
  };
  function getColoredBuildingImg(name, color = "blue") {
    const c = (color || "blue").toLowerCase();
    const key = `${c}/${name}`;
    if (!tsImgs.coloredBuildings[key]) {
      tsImgs.coloredBuildings[key] = loadTS(`Buildings/${c}/${name}.png`);
    }
    return tsImgs.coloredBuildings[key];
  }

  function isTinySwordsReady() {
    return tsImgs.flat.complete && tsImgs.flat.naturalWidth > 0 &&
      tsImgs.color1.complete && tsImgs.color1.naturalWidth > 0 &&
      tsImgs.waterBg.complete && tsImgs.waterBg.naturalWidth > 0;
  }

  function getTinySwordsGrassTile(variant = 0) {
    const v = Math.abs(variant | 0) % 6;
    const key = `ts_grass_${v}`;
    if (cache[key]) return cache[key];
    const c = document.createElement("canvas");
    c.width = TILE;
    c.height = TILE;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const src = (v % 2 === 0 && tsImgs.color1.complete && tsImgs.color1.naturalWidth > 0) ? tsImgs.color1 : tsImgs.flat;
    if (src.complete && src.naturalWidth > 0) {
      g.drawImage(src, 64, 64, 64, 64, 0, 0, TILE, TILE);
    } else {
      return getGrassTile(variant);
    }
    if (v === 1 || v === 4) {
      g.fillStyle = "rgba(255, 255, 255, 0.035)";
      g.fillRect((v * 7) % 24, (v * 11) % 24, 3, 2);
    }
    if (isTinySwordsReady()) cache[key] = c;
    return c;
  }

  function getTinySwordsPathTile(variant = 0, tr = "plaza") {
    const v = Math.abs(variant | 0) % 6;
    const isPlaza = tr === "plaza";
    const key = `ts_path_v2_${isPlaza ? "plaza" : "yard"}_${v}`;
    if (cache[key]) return cache[key];
    const c = document.createElement("canvas");
    c.width = TILE;
    c.height = TILE;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    if (tsImgs.flat.complete && tsImgs.flat.naturalWidth > 0) {
      // Seamless flat center tile from Tilemap_Flat (384,64,64,64) — zero cliff/step borders
      g.drawImage(tsImgs.flat, 384, 64, 64, 64, 0, 0, TILE, TILE);
      if (isPlaza) {
        // Subtle cool-stone tint for Plaza paving without dark step edges
        g.fillStyle = "rgba(71, 85, 105, 0.34)";
        g.fillRect(0, 0, TILE, TILE);
        g.fillStyle = v % 2 === 0 ? "rgba(255, 255, 255, 0.045)" : "rgba(15, 23, 42, 0.05)";
        g.fillRect((v * 5) % 20, (v * 9) % 20, 8, 6);
      } else if (v % 3 === 0) {
        g.fillStyle = "rgba(120, 80, 40, 0.07)";
        g.fillRect((v * 9) % 22, (v * 5) % 22, 4, 2);
      }
    } else {
      return isPlaza ? getCobbleTile(variant) : getDirtTile(variant);
    }
    if (isTinySwordsReady()) cache[key] = c;
    return c;
  }

  function drawTinySwordsTree(ctx, x, y, kind = 0, timeSec = 0, scaleOverride = 0.44) {
    const idx = Math.abs(kind | 0) % tsImgs.trees.length;
    const img = tsImgs.trees[idx];
    if (!img || !img.complete || img.naturalWidth === 0) {
      drawTree(ctx, x, y, idx === 1 ? "autumn" : "green");
      return;
    }
    const fw = 192;
    const fh = img.naturalHeight; // 256 for Tree1/2, 192 for Tree3/4
    const frames = Math.max(1, Math.floor(img.naturalWidth / fw));
    const frame = Math.floor(Math.max(0, timeSec) * 5 + idx * 2) % frames;
    const scale = scaleOverride;
    const dw = Math.round(fw * scale);
    const dh = Math.round(fh * scale);
    if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, x, y + 4, 22 * (scale / 0.44), 8 * (scale / 0.44), 0.36, 4, 2);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(x - dw / 2), Math.round(y - dh * 0.86), dw, dh);
    ctx.restore();
  }

  function drawTinySwordsTreeCluster(ctx, x, y, variant = 0, timeSec = 0) {
    const clusters = [
      // Variant 0: leafy back-left + tall pine back-right + front pine (matches reference grove)
      [
        { dx: -20, dy: -10, kind: 3, s: 0.36 },
        { dx: 14, dy: -12, kind: 0, s: 0.42 },
        { dx: -4, dy: 4, kind: 1, s: 0.40 }
      ],
      // Variant 1: leafy cluster + front pine
      [
        { dx: -16, dy: -12, kind: 2, s: 0.38 },
        { dx: 16, dy: -8, kind: 3, s: 0.35 },
        { dx: 2, dy: 6, kind: 0, s: 0.43 }
      ],
      // Variant 2: dense pine & broad-leaf grove
      [
        { dx: -18, dy: -14, kind: 2, s: 0.36 },
        { dx: 12, dy: -10, kind: 1, s: 0.40 },
        { dx: -6, dy: 6, kind: 3, s: 0.37 },
        { dx: 18, dy: 4, kind: 0, s: 0.39 }
      ]
    ];
    const items = clusters[Math.abs(variant | 0) % clusters.length].slice().sort((a, b) => a.dy - b.dy);
    for (const t of items) {
      drawTinySwordsTree(ctx, x + t.dx, y + t.dy, t.kind, timeSec + t.dx * 0.03, t.s);
    }
  }

  function drawTinySwordsBush(ctx, x, y, kind = 0, timeSec = 0, scaleOverride = 1.0) {
    const idx = Math.abs(kind | 0) % tsImgs.bushes.length;
    const img = tsImgs.bushes[idx];
    if (!img || !img.complete || img.naturalWidth === 0) {
      drawBush(ctx, x, y, idx);
      return;
    }
    const fw = 128;
    const fh = 128;
    const frames = Math.max(1, Math.floor(img.naturalWidth / fw));
    const frame = Math.floor(Math.max(0, timeSec) * 4 + idx) % frames;
    const dw = Math.round(40 * scaleOverride);
    const dh = Math.round(40 * scaleOverride);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(x - dw / 2), Math.round(y - dh * 0.72), dw, dh);
    ctx.restore();
  }

  function drawTinySwordsBushCluster(ctx, x, y, variant = 0, timeSec = 0) {
    const clusters = [
      // Variant 0: golden-green back bush + leafy front-right + small front-left (matches reference)
      [
        { dx: -4, dy: -6, kind: 1, s: 1.05 },
        { dx: -14, dy: 4, kind: 0, s: 0.82 },
        { dx: 10, dy: 6, kind: 2, s: 1.02 }
      ],
      // Variant 1: leafy cluster
      [
        { dx: -8, dy: -5, kind: 3, s: 0.96 },
        { dx: 10, dy: -2, kind: 0, s: 0.88 },
        { dx: 2, dy: 6, kind: 1, s: 0.94 }
      ],
      // Variant 2: compact twin bushes
      [
        { dx: -9, dy: -3, kind: 2, s: 0.92 },
        { dx: 8, dy: 3, kind: 3, s: 0.86 }
      ]
    ];
    const items = clusters[Math.abs(variant | 0) % clusters.length].slice().sort((a, b) => a.dy - b.dy);
    for (const b of items) {
      drawTinySwordsBush(ctx, x + b.dx, y + b.dy, b.kind, timeSec + b.dx * 0.04, b.s);
    }
  }

  function drawTinySwordsRock(ctx, x, y, kind = 0) {
    const idx = Math.abs(kind | 0) % tsImgs.rocks.length;
    const img = tsImgs.rocks[idx];
    if (!img || !img.complete || img.naturalWidth === 0) {
      drawRock(ctx, x, y, false);
      return;
    }
    if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, x, y + 3, 13, 5, 0.35, 3, 2);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x - 16), Math.round(y - 22), 32, 32);
    ctx.restore();
  }

  function drawTinySwordsBuilding(ctx, name, x, y, targetW = 78, color = "blue") {
    const cImg = getColoredBuildingImg(name, color);
    const img = (cImg && cImg.complete && cImg.naturalWidth > 0) ? cImg : tsImgs.buildings[name];
    if (!img || !img.complete || img.naturalWidth === 0) {
      drawHouse(ctx, x, y, name === "House2");
      return;
    }
    const scale = targetW / img.naturalWidth;
    const dw = Math.round(img.naturalWidth * scale);
    const dh = Math.round(img.naturalHeight * scale);
    if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, x, y + 2, dw * 0.44, 10, 0.36, 4, 2);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x - dw / 2), Math.round(y - dh * 0.86), dw, dh);
    ctx.restore();
  }

  function drawTinySwordsStump(ctx, x, y, kind = 0) {
    const idx = Math.abs(kind | 0) % tsImgs.stumps.length;
    const img = tsImgs.stumps[idx];
    if (!img || !img.complete || img.naturalWidth === 0) {
      drawStump(ctx, x, y);
      return;
    }
    const scale = 0.28;
    const dw = Math.round(img.naturalWidth * scale);
    const dh = Math.round(img.naturalHeight * scale);
    if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, x, y + 2, 10, 4, 0.32, 2, 1);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x - dw / 2), Math.round(y - dh * 0.82), dw, dh);
    ctx.restore();
  }

  function drawTinySwordsProp(ctx, name, x, y, size = 32) {
    const img = tsImgs.props[name];
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const dw = size;
    const dh = Math.round((img.naturalHeight / img.naturalWidth) * size);
    if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, x, y + 2, dw * 0.36, 4, 0.30, 2, 1);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x - dw / 2), Math.round(y - dh * 0.78), dw, dh);
    ctx.restore();
  }

  function drawTinySwordsFire(ctx, x, y, timeSec = 0, variant = 0) {
    const img = tsImgs.fires[Math.abs(variant | 0) % tsImgs.fires.length];
    if (!img || !img.complete || img.naturalWidth === 0) {
      drawCampfire(ctx, x, y, timeSec);
      return;
    }
    const fw = 64;
    const fh = 64;
    const frames = Math.max(1, Math.floor(img.naturalWidth / fw));
    const frame = Math.floor(Math.max(0, timeSec) * 11) % frames;
    const dw = 42;
    const dh = 42;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(x - dw / 2), Math.round(y - dh * 0.76), dw, dh);
    ctx.restore();
  }

  function drawTinySwordsSheep(ctx, x, y, timeSec = 0, flipX = false, grazing = true) {
    const img = grazing ? tsImgs.sheepGrass : tsImgs.sheepIdle;
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const fw = 128;
    const fh = 128;
    const frames = Math.max(1, Math.floor(img.naturalWidth / fw));
    const frame = Math.floor(Math.max(0, timeSec) * 6 + x * 0.1) % frames;
    const dw = 34;
    const dh = 34;
    if (window.RenderFX) window.RenderFX.drawSoftShadow(ctx, x, y + 2, 10, 4, 0.30, 2, 1);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(-dw / 2), Math.round(-dh * 0.72), dw, dh);
    ctx.restore();
  }

  function drawTinySwordsVillageCluster(ctx, x, y, variant = 0, timeSec = 0) {
    const layouts = [
      // Variant 0: staggered 3-house hamlet (House1 + House2 + House3 like reference)
      [
        { name: "House2", dx: -34, dy: -10, w: 62 },
        { name: "House3", dx: 26, dy: -4, w: 60 },
        { name: "House1", dx: 0, dy: 14, w: 64 }
      ],
      // Variant 1: twin cottages
      [
        { name: "House1", dx: -24, dy: -4, w: 62 },
        { name: "House3", dx: 24, dy: 6, w: 62 }
      ]
    ];
    const items = layouts[Math.abs(variant | 0) % layouts.length].slice().sort((a, b) => a.dy - b.dy);
    for (const h of items) {
      drawTinySwordsBuilding(ctx, h.name, x + h.dx, y + h.dy, h.w);
    }
    drawTinySwordsBush(ctx, x + 22, y + 20, variant + 2, timeSec, 0.85);
  }

  function drawTinySwordsPond(ctx, x, y, w, h, timeSec = 0, showDuck = true) {
    if (!tsImgs.waterBg.complete || tsImgs.waterBg.naturalWidth === 0) {
      drawWater(ctx, x, y, w, h, timeSec);
      return;
    }
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    const rad = Math.min(28, Math.round(Math.min(rw, rh) * 0.28));

    const tracePond = (px, py, pw, ph, r) => {
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(px, py, pw, ph, r);
      } else {
        ctx.moveTo(px + r, py);
        ctx.lineTo(px + pw - r, py);
        ctx.quadraticCurveTo(px + pw, py, px + pw, py + r);
        ctx.lineTo(px + pw, py + ph - r);
        ctx.quadraticCurveTo(px + pw, py + ph, px + pw - r, py + ph);
        ctx.lineTo(px + r, py + ph);
        ctx.quadraticCurveTo(px, py + ph, px, py + ph - r);
        ctx.lineTo(px, py + r);
        ctx.quadraticCurveTo(px, py, px + r, py);
        ctx.closePath();
      }
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Soft grassy/sandy organic bank rim (replaces sharp rectangular border)
    tracePond(rx - 7, ry - 7, rw + 14, rh + 14, rad + 6);
    ctx.fillStyle = "rgba(30, 58, 42, 0.36)";
    ctx.fill();
    tracePond(rx - 4, ry - 4, rw + 8, rh + 8, rad + 4);
    ctx.fillStyle = "rgba(186, 170, 122, 0.58)";
    ctx.fill();
    tracePond(rx - 2, ry - 2, rw + 4, rh + 4, rad + 2);
    ctx.fillStyle = "rgba(71, 85, 105, 0.55)";
    ctx.fill();

    tracePond(rx, ry, rw, rh, rad);
    ctx.clip();
    for (let py = ry; py < ry + rh; py += 32) {
      for (let px = rx; px < rx + rw; px += 32) {
        ctx.drawImage(tsImgs.waterBg, Math.round(px), Math.round(py), 32, 32);
      }
    }
    // Soft inner shoreline shadow
    ctx.globalAlpha = 1;
    tracePond(rx + 1, ry + 1, rw - 2, rh - 2, Math.max(4, rad - 1));
    ctx.strokeStyle = "rgba(224, 242, 254, 0.28)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const wRocks = [
      { idx: 0, rx: x + w * 0.24, ry: y + h * 0.36, sz: 34 },
      { idx: 1, rx: x + w * 0.42, ry: y + h * 0.68, sz: 30 },
      { idx: 2, rx: x + w * 0.68, ry: y + h * 0.58, sz: 36 },
      { idx: 3, rx: x + w * 0.76, ry: y + h * 0.28, sz: 28 }
    ];
    for (const wr of wRocks) {
      const rImg = tsImgs.waterRocks[wr.idx];
      if (rImg && rImg.complete && rImg.naturalWidth > 0) {
        const fw = 64;
        const frames = Math.max(1, Math.floor(rImg.naturalWidth / fw));
        const frame = Math.floor(Math.max(0, timeSec) * 6 + wr.idx * 3) % frames;
        ctx.drawImage(rImg, frame * fw, 0, fw, 64, Math.round(wr.rx - wr.sz / 2), Math.round(wr.ry - wr.sz / 2), wr.sz, wr.sz);
      }
    }
    if (showDuck && tsImgs.rubberDuck && tsImgs.rubberDuck.complete && tsImgs.rubberDuck.naturalWidth > 0) {
      const fw = 32;
      const frames = Math.max(1, Math.floor(tsImgs.rubberDuck.naturalWidth / fw));
      const frame = Math.floor(Math.max(0, timeSec) * 5) % frames;
      const bob = Math.sin(timeSec * 2.6) * 1.5;
      const dx = Math.round(x + w * 0.46);
      const dy = Math.round(y + h * 0.45 + bob);
      ctx.drawImage(tsImgs.rubberDuck, frame * fw, 0, fw, 32, dx - 12, dy - 12, 24, 24);
    }
    ctx.restore();
    drawTinySwordsRock(ctx, x + 16, y + 8, 0);
    drawTinySwordsRock(ctx, x + w - 14, y + h - 8, 2);
    drawTinySwordsBush(ctx, x + w - 18, y + 10, 1, timeSec, 0.78);
  }

  function drawTinySwordsFx(ctx, kind, x, y, progress = 0, size = 44) {
    const img = tsImgs.fx[kind];
    if (!img || !img.complete || img.naturalWidth === 0) return false;
    const fw = img.naturalHeight; // square frames (64 for Dust, 192 for Explosion)
    const frames = Math.max(1, Math.floor(img.naturalWidth / fw));
    const frame = Math.min(frames - 1, Math.max(0, Math.floor(progress * frames)));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, frame * fw, 0, fw, fw, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
    ctx.restore();
    return true;
  }

  // ========== CraftPix 10 Packs (Cached Offscreen Canvas, No Duplicate Shadows) & Town Interiors ==========
  const CP_BASE = "assets/craftpix/";
  const loadCP = (rel) => { const im = new Image(); im.src = CP_BASE + rel; return im; };
  const cpPacks = {
    trees: { hasShadow: false, imgs: [
      loadCP("trees/PNG/Assets_separately/Trees/Fruit_tree1.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Fruit_tree2.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Fruit_tree3.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Moss_tree1.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Moss_tree2.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Moss_tree3.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Autumn_tree1.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Autumn_tree2.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Flower_tree1.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Flower_tree2.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Broken_tree1.png"),
      loadCP("trees/PNG/Assets_separately/Trees/Burned_tree1.png")
    ]},
    bushes: { hasShadow: false, imgs: [
      loadCP("bushes/PNG/Assets/Bush_simple1_1.png"),
      loadCP("bushes/PNG/Assets/Bush_simple1_2.png"),
      loadCP("bushes/PNG/Assets/Bush_simple2_1.png"),
      loadCP("bushes/PNG/Assets/Bush_blue_flowers1.png"),
      loadCP("bushes/PNG/Assets/Bush_blue_flowers2.png"),
      loadCP("bushes/PNG/Assets/Bush_pink_flowers1.png"),
      loadCP("bushes/PNG/Assets/Bush_red_flowers1.png"),
      loadCP("bushes/PNG/Assets/Bush_orange_flowers1.png"),
      loadCP("bushes/PNG/Assets/Autumn_bush1.png"),
      loadCP("bushes/PNG/Assets/Autumn_bush2.png")
    ]},
    rocks: { hasShadow: false, imgs: [
      loadCP("rocks/PNG/Objects_separately/Rock1_1_no_shadow.png"),
      loadCP("rocks/PNG/Objects_separately/Rock1_2_no_shadow.png"),
      loadCP("rocks/PNG/Objects_separately/Rock1_3_no_shadow.png"),
      loadCP("rocks/PNG/Objects_separately/Rock1_4_no_shadow.png"),
      loadCP("rocks/PNG/Objects_separately/Rock1_5_no_shadow.png")
    ]},
    crystals: { hasShadow: false, imgs: [
      loadCP("crystals/PNG/Assets/Blue_crystal1.png"),
      loadCP("crystals/PNG/Assets/Blue_crystal2.png"),
      loadCP("crystals/PNG/Assets/Blue_crystal3.png"),
      loadCP("crystals/PNG/Assets/Violet_crystal1.png"),
      loadCP("crystals/PNG/Assets/Violet_crystal2.png"),
      loadCP("crystals/PNG/Assets/Violet_crystal3.png"),
      loadCP("crystals/PNG/Assets/Red_crystal1.png"),
      loadCP("crystals/PNG/Assets/Red_crystal2.png"),
      loadCP("crystals/PNG/Assets/Dark_red_ crystal1.png"),
      loadCP("crystals/PNG/Assets/Black_crystal1.png"),
      loadCP("crystals/PNG/Assets/Black_crystal2.png"),
      loadCP("crystals/PNG/Assets/Green_crystal1.png")
    ]},
    ruins: { hasShadow: false, imgs: [
      loadCP("ruins/PNG/Assets/Blue-gray_ruins1.png"),
      loadCP("ruins/PNG/Assets/Blue-gray_ruins2.png"),
      loadCP("ruins/PNG/Assets/Blue-gray_ruins3.png"),
      loadCP("ruins/PNG/Assets/Blue-gray_ruins4.png"),
      loadCP("ruins/PNG/Assets/Brown-gray_ruins1.png"),
      loadCP("ruins/PNG/Assets/Brown-gray_ruins2.png"),
      loadCP("ruins/PNG/Assets/Brown-gray_ruins3.png"),
      loadCP("ruins/PNG/Assets/Brown_ruins1.png")
    ]},
    forestObjects: { hasShadow: false, imgs: [
      loadCP("forest-objects/PNG/Assets/Beige_green_mushroom1.png"),
      loadCP("forest-objects/PNG/Assets/Beige_green_mushroom2.png"),
      loadCP("forest-objects/PNG/Assets/Chanterelles1.png"),
      loadCP("forest-objects/PNG/Assets/Chanterelles2.png"),
      loadCP("forest-objects/PNG/Assets/Curved_tree1.png")
    ]},
    undead: { hasShadow: true, imgs: [
      loadCP("undead/PNG/Objects_separately/Bones_shadow1_1.png"),
      loadCP("undead/PNG/Objects_separately/Bones_shadow1_2.png"),
      loadCP("undead/PNG/Objects_separately/Bones_shadow1_3.png"),
      loadCP("undead/PNG/Objects_separately/Broken_tree_shadow1_1.png"),
      loadCP("undead/PNG/Objects_separately/Broken_tree_shadow1_2.png"),
      loadCP("undead/PNG/Objects_separately/Bones_shadow1_4.png"),
      loadCP("undead/PNG/Objects_separately/Bones_shadow1_5.png"),
      loadCP("undead/PNG/Objects_separately/Bones_shadow1_6.png")
    ]},
    cursedLand: { hasShadow: true, imgs: [
      loadCP("cursed-land/PNG/Objects_separetely/Bones_shadow1_1.png"),
      loadCP("cursed-land/PNG/Objects_separetely/Bones_shadow1_2.png"),
      loadCP("cursed-land/PNG/Objects_separetely/Eye_plant_shadow1_1.png"),
      loadCP("cursed-land/PNG/Objects_separetely/Eye_plant_shadow1_2.png"),
      loadCP("cursed-land/PNG/Objects_separetely/Jaws_plant_shadow1_1.png")
    ]},
    rockyArea: { hasShadow: true, imgs: [
      loadCP("rocky-area/PNG/Objects_separately/Black_mushrooms1_ground_shadow.png"),
      loadCP("rocky-area/PNG/Objects_separately/Black_mushrooms2_ground_shadow.png"),
      loadCP("rocky-area/PNG/Objects_separately/Caury_pearl1_ground_shadow.png")
    ]},
    caveObjects: { hasShadow: true, imgs: [
      loadCP("cave-objects/PNG/Objects_separately/128/Dark_totem_dark_shadow2.png"),
      loadCP("cave-objects/PNG/Objects_separately/128/Dark_totem_dark_shadow3.png"),
      loadCP("cave-objects/PNG/Objects_separately/128/Beige_rpck_dark_shadow1.png"),
      loadCP("cave-objects/PNG/Objects_separately/128/Demon_scull_dark_shadow.png"),
      loadCP("cave-objects/PNG/Objects_separately/128/white_crystal_light_shadow2.png"),
      loadCP("cave-objects/PNG/Objects_separately/128/white_crystal_light_shadow3.png"),
      loadCP("cave-objects/PNG/Objects_separately/128/Dinosaur_skeleton_part1_dark_shadow.png")
    ]}
  };

  function getCraftpixCached(cacheKey, img, targetSize) {
    if (cache[cacheKey]) return cache[cacheKey];
    if (!img || !img.complete || img.naturalWidth === 0) return null;
    const scale = targetSize / Math.max(img.naturalWidth, img.naturalHeight);
    const dw = Math.max(8, Math.round(img.naturalWidth * scale));
    const dh = Math.max(8, Math.round(img.naturalHeight * scale));
    const off = document.createElement("canvas");
    off.width = dw;
    off.height = dh;
    const g = off.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, dw, dh);
    cache[cacheKey] = off;
    return off;
  }

  function drawCraftpixProp(ctx, packName, idx, x, y, targetSize = 48) {
    const pack = cpPacks[packName];
    if (!pack || !pack.imgs.length) return false;
    const i = Math.abs(idx | 0) % pack.imgs.length;
    const img = pack.imgs[i];
    const cached = getCraftpixCached(`cp_${packName}_${i}_${targetSize}`, img, targetSize);
    if (!cached) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (!pack.hasShadow && window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 4, Math.round(cached.width * 0.34), Math.round(cached.width * 0.12), 0.34, 3, 2);
    }
    ctx.drawImage(cached, Math.round(x - cached.width / 2), Math.round(y - cached.height + 6));
    ctx.restore();
    return true;
  }

  const cpInteriorImgs = {
    forgeAnim: loadCP("glassblowers/PNG/Forge.png"),
    flasks: loadCP("dungeon-props/PNG/Flasks_monsters.png"),
    supplies: loadCP("dungeon-objects/PNG/supplies_objects.png"),
    pedestals: loadCP("dungeon-objects/PNG/pedestals.png"),
    mannequin: loadCP("guild-hall/PNG/Attacked_Manequin1_without_shadow.png")
  };

  function drawTownInterior(ctx, kind, w, h, timeSec = 0) {
    const key = `interior_v2_${kind}_${w}x${h}`;
    if (!cache[key]) {
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const g = off.getContext("2d");
      g.imageSmoothingEnabled = false;

      // Room walls & floor tailored per shop/forge
      g.fillStyle = "#141118";
      g.fillRect(0, 0, w, h);
      const isForge = kind === "forge";
      const isAlch = kind === "alchemist";
      const floorTile = isForge ? "#332c2b" : isAlch ? "#2e2440" : "#5c3d28";
      const floorAlt = isForge ? "#2a2424" : isAlch ? "#261e36" : "#503421";
      const T = 32;
      for (let py = 48; py < h - 24; py += T) {
        for (let px = 28; px < w - 28; px += T) {
          const alt = ((px / T + py / T) | 0) % 2 === 0;
          g.fillStyle = alt ? floorTile : floorAlt;
          g.fillRect(px, py, T, T);
          g.fillStyle = "rgba(0,0,0,0.16)";
          g.fillRect(px, py + T - 1, T, 1);
          g.fillRect(px + T - 1, py, 1, T);
        }
      }
      // Top & side interior walls
      g.fillStyle = isForge ? "#3f383a" : isAlch ? "#3c2e54" : "#4a3326";
      g.fillRect(24, 16, w - 48, 36);
      g.fillStyle = isForge ? "#574e52" : isAlch ? "#5b4480" : "#6b4c38";
      g.fillRect(24, 16, w - 48, 8);
      g.strokeStyle = "#0f172a";
      g.lineWidth = 3;
      g.strokeRect(24, 16, w - 48, h - 36);

      // Decorative rug in center
      g.fillStyle = isForge ? "rgba(180, 83, 9, 0.28)" : isAlch ? "rgba(16, 185, 129, 0.22)" : "rgba(220, 38, 38, 0.24)";
      g.fillRect(Math.round(w / 2 - 86), Math.round(h / 2 - 22), 172, 82);
      g.strokeStyle = isForge ? "#d97706" : isAlch ? "#34d399" : "#f59e0b";
      g.lineWidth = 2;
      g.strokeRect(Math.round(w / 2 - 86), Math.round(h / 2 - 22), 172, 82);

      // Exit door mat at bottom center
      g.fillStyle = "#92400e";
      g.fillRect(Math.round(w / 2 - 34), h - 34, 68, 18);
      g.fillStyle = "#fbbf24";
      g.fillRect(Math.round(w / 2 - 30), h - 31, 60, 12);

      cache[key] = off;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cache[key], 0, 0);

    if (kind === "forge") {
      // CraftPix Glassblowers Animated Forge + Anvil + Tools + Magma Crystals + Ore + Crates
      if (cpInteriorImgs.forgeAnim.complete && cpInteriorImgs.forgeAnim.naturalWidth > 0) {
        const fIdx = Math.floor(timeSec * 6) % 4;
        ctx.drawImage(cpInteriorImgs.forgeAnim, fIdx * 96, 0, 96, 96, Math.round(w / 2 - 36), 34, 72, 72);
      } else {
        drawCampfire(ctx, w / 2, 74, timeSec);
      }
      drawTinySwordsFire(ctx, 114, 76, timeSec, 0);
      drawTinySwordsFire(ctx, w - 114, 76, timeSec + 0.8, 1);
      drawAnvil(ctx, Math.round(w / 2), 138, true);
      drawTinySwordsProp(ctx, "Tool_01", 168, 134, 26);
      drawTinySwordsProp(ctx, "Tool_02", w - 168, 134, 26);
      drawTinySwordsProp(ctx, "Tool_03", 154, 168, 24);
      drawTinySwordsProp(ctx, "Tool_04", w - 154, 168, 24);
      drawTinySwordsProp(ctx, "Gold Stone 2", 78, 198, 34);
      drawTinySwordsProp(ctx, "Gold Stone 4", w - 78, 198, 34);
      drawCraftpixProp(ctx, "crystals", 6, 74, 114, 34);
      drawCraftpixProp(ctx, "crystals", 7, w - 74, 114, 34);
      drawCraftpixProp(ctx, "rocks", 3, 76, 258, 30);
      drawCraftpixProp(ctx, "rocks", 4, w - 76, 258, 30);
    } else if (kind === "alchemist") {
      // Alchemist Shop: Animated CraftPix Monster/Potion Flasks + Glowing Crystals + Herbs + Potion Counter
      drawStall(ctx, Math.round(w / 2), 98, "Alquimista [B]", "#7c3aed");
      if (cpInteriorImgs.flasks.complete && cpInteriorImgs.flasks.naturalWidth > 0) {
        const fIdx = Math.floor(timeSec * 5) % 4;
        ctx.drawImage(cpInteriorImgs.flasks, fIdx * 36, 0, 36, 48, 66, 68, 36, 48);
        ctx.drawImage(cpInteriorImgs.flasks, ((fIdx + 2) % 4) * 36, 48, 36, 48, w - 102, 68, 36, 48);
      }
      drawCraftpixProp(ctx, "crystals", 0, 74, 176, 36);
      drawCraftpixProp(ctx, "crystals", 3, w - 74, 176, 36);
      drawCraftpixProp(ctx, "forestObjects", 0, 80, 246, 28);
      drawCraftpixProp(ctx, "forestObjects", 2, w - 80, 246, 28);
      drawCraftpixProp(ctx, "bushes", 3, 134, 248, 30);
      drawCraftpixProp(ctx, "bushes", 5, w - 134, 248, 30);
    } else if (kind === "stylist") {
      // Tailor / Stylist Boutique: Mannequins + Flower Bushes + Gold/Violet Crystals + Stylist Counter
      drawStall(ctx, Math.round(w / 2), 98, "Alfaiate [K]", "#ec4899");
      if (cpInteriorImgs.mannequin.complete && cpInteriorImgs.mannequin.naturalWidth > 0) {
        ctx.drawImage(cpInteriorImgs.mannequin, 0, 0, 48, 48, 68, 76, 44, 44);
        ctx.drawImage(cpInteriorImgs.mannequin, 0, 0, 48, 48, w - 112, 76, 44, 44);
      }
      drawCraftpixProp(ctx, "bushes", 5, 76, 186, 32);
      drawCraftpixProp(ctx, "bushes", 6, w - 76, 186, 32);
      drawCraftpixProp(ctx, "crystals", 3, 82, 248, 30);
      drawCraftpixProp(ctx, "crystals", 0, w - 82, 248, 30);
    } else {
      // Merchant Shop: Counter + CraftPix Guild Mannequin + Supply Crates/Barrels + Gold + Chests
      drawStall(ctx, Math.round(w / 2), 98, "Mercador [V]", "#1d4ed8");
      if (cpInteriorImgs.mannequin.complete && cpInteriorImgs.mannequin.naturalWidth > 0) {
        ctx.drawImage(cpInteriorImgs.mannequin, 0, 0, 48, 48, 64, 72, 44, 44);
        ctx.drawImage(cpInteriorImgs.mannequin, 0, 0, 48, 48, w - 108, 72, 44, 44);
      }
      if (cpInteriorImgs.supplies.complete && cpInteriorImgs.supplies.naturalWidth > 0) {
        ctx.drawImage(cpInteriorImgs.supplies, 0, 0, 32, 32, 64, 162, 32, 32);
        ctx.drawImage(cpInteriorImgs.supplies, 32, 0, 32, 32, 98, 168, 32, 32);
        ctx.drawImage(cpInteriorImgs.supplies, 64, 0, 32, 32, w - 98, 164, 32, 32);
      }
      drawTinySwordsProp(ctx, "Gold_Resource", w - 76, 244, 34);
      drawTinySwordsProp(ctx, "Gold Stone 1", 76, 244, 34);
      drawCraftpixProp(ctx, "ruins", 4, 138, 250, 32);
      drawCraftpixProp(ctx, "ruins", 5, w - 138, 250, 32);
    }

    drawTorch(ctx, 56, 34, timeSec);
    drawTorch(ctx, w - 56, 34, timeSec);
    ctx.restore();
  }

  function drawWoodBridge(ctx, x, y, w, h, horizontal = true, withWaterUnder = false, timeSec = 0) {
    const bx = Math.round(x);
    const by = Math.round(y);
    const bw = Math.round(w);
    const bh = Math.round(h);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (withWaterUnder) {
      ctx.fillStyle = "#164e63";
      ctx.fillRect(bx - 6, by - 6, bw + 12, bh + 12);
      ctx.fillStyle = "rgba(125, 211, 252, 0.25)";
      const shift = Math.round(Math.sin(timeSec * 2 + bx) * 2);
      ctx.fillRect(bx - 2, by + bh + 1 + shift, bw + 4, 2);
    }
    // Cast shadow beneath bridge
    ctx.fillStyle = "rgba(10, 12, 18, 0.42)";
    ctx.fillRect(bx + 2, by + 4, bw, bh);
    // Plank deck
    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(bx, by, bw, bh);
    const plankStep = 10;
    if (horizontal) {
      for (let px = bx + 2; px < bx + bw - 2; px += plankStep) {
        ctx.fillStyle = ((px / plankStep) | 0) % 2 === 0 ? "#7c4d2b" : "#6b4226";
        ctx.fillRect(px, by + 3, plankStep - 2, bh - 6);
        ctx.fillStyle = "#925e36";
        ctx.fillRect(px, by + 3, plankStep - 2, 2);
      }
      // Top & bottom wooden side rails + posts
      ctx.fillStyle = "#3f2615";
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillRect(bx, by + bh - 4, bw, 4);
      ctx.fillStyle = "#a16207";
      for (let px = bx; px <= bx + bw - 6; px += 22) {
        ctx.fillRect(px, by - 2, 6, 7);
        ctx.fillRect(px, by + bh - 5, 6, 7);
      }
    } else {
      for (let py = by + 2; py < by + bh - 2; py += plankStep) {
        ctx.fillStyle = ((py / plankStep) | 0) % 2 === 0 ? "#7c4d2b" : "#6b4226";
        ctx.fillRect(bx + 3, py, bw - 6, plankStep - 2);
        ctx.fillStyle = "#925e36";
        ctx.fillRect(bx + 3, py, bw - 6, 2);
      }
      ctx.fillStyle = "#3f2615";
      ctx.fillRect(bx, by, 4, bh);
      ctx.fillRect(bx + bw - 4, by, 4, bh);
      ctx.fillStyle = "#a16207";
      for (let py = by; py <= by + bh - 6; py += 22) {
        ctx.fillRect(bx - 2, py, 7, 6);
        ctx.fillRect(bx + bw - 5, py, 7, 6);
      }
    }
    ctx.restore();
  }

  function drawTownRiver(ctx, x, y, w, h, timeSec = 0) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Soft mossy earth riverbanks
    ctx.fillStyle = "#4d402f";
    ctx.fillRect(rx - 5, ry, rw + 10, rh);
    ctx.fillStyle = "#2b4238";
    ctx.fillRect(rx - 2, ry, rw + 4, rh);
    // Water body
    if (tsImgs.waterBg.complete && tsImgs.waterBg.naturalWidth > 0) {
      const pat = ctx.createPattern(tsImgs.waterBg, "repeat");
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(rx, ry, rw, rh);
      }
    } else {
      ctx.fillStyle = "#1d6b7d";
      ctx.fillRect(rx, ry, rw, rh);
    }
    // Animated river current ripples & edge foam
    const flowY = Math.round((timeSec * 22) % 36);
    ctx.fillStyle = "rgba(186, 230, 253, 0.28)";
    for (let fy = ry + flowY; fy < ry + rh - 10; fy += 36) {
      ctx.fillRect(rx + 14, fy, 16, 2);
      ctx.fillRect(rx + rw - 32, fy + 16, 14, 2);
    }
    ctx.fillStyle = "rgba(224, 242, 254, 0.26)";
    ctx.fillRect(rx, ry, 3, rh);
    ctx.fillRect(rx + rw - 3, ry, 3, rh);
    // Scattered water rocks & floating duck along the river
    for (let i = 0; i < 4; i++) {
      const rockImg = tsImgs.waterRocks[i % tsImgs.waterRocks.length];
      if (rockImg && rockImg.complete && rockImg.naturalWidth > 0) {
        ctx.drawImage(rockImg, 0, 0, 64, 64, rx + 12 + (i % 2) * 44, ry + 110 + i * 215, 22, 22);
      }
    }
    if (tsImgs.rubberDuck.complete && tsImgs.rubberDuck.naturalWidth > 0) {
      const bobY = Math.round(Math.sin(timeSec * 2.4) * 2);
      ctx.drawImage(tsImgs.rubberDuck, 0, 0, 32, 32, rx + Math.round(rw * 0.45), ry + 615 + bobY, 18, 18);
    }
    ctx.restore();
  }

  window.TileMap = {
    TILE,
    hash,
    isTinySwordsReady,
    drawCraftpixProp,
    drawTownInterior,
    drawWoodBridge,
    drawTownRiver,
    getTinySwordsGrassTile,
    getTinySwordsPathTile,
    drawTinySwordsTree,
    drawTinySwordsTreeCluster,
    drawTinySwordsBush,
    drawTinySwordsBushCluster,
    drawTinySwordsRock,
    drawTinySwordsBuilding,
    drawTinySwordsStump,
    drawTinySwordsProp,
    drawTinySwordsFire,
    drawTinySwordsSheep,
    drawTinySwordsVillageCluster,
    drawTinySwordsPond,
    drawTinySwordsFx,
    getGrassTile,
    getCobbleTile,
    getDirtTile,
    getDungeonFloorTile,
    getDungeonWallTile,
    getWallTile,
    drawTree,
    drawPixelTree,
    drawTent,
    drawCampfire,
    drawRock,
    drawStump,
    drawFallenLog,
    drawFlower,
    drawReeds,
    drawWater,
    drawBridge,
    drawFence,
    drawHouse,
    drawBonfire,
    drawDungeonBanner,
    drawBush,
    drawDungeonPillar,
    drawCrate,
    drawAnvil,
    drawStall,
    drawTorch,
    drawDungeonProp,
    drawDungeonDoor,
    drawDungeonChest,
    drawSealedWallNiche,
    drawAutotileTransitions,
    drawStoneLowWall,
    drawIronLampPost,
    drawWoodenBench,
    drawNoticeBoard,
    drawPlazaFountain,
    drawStonePond,
    drawPortalRunePedestal,
    drawTrap,
    drawStairs,
    drawKey,
    drawBiomeDecor
  };
})();
