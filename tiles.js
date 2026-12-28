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

  function makeTile(name, drawFn) {
    const ready = envImgs.floors.complete && envImgs.v2Tileset.complete && oxImgs.wallMid.complete && oxImgs.floors[0].complete && mwGrass.complete && mwPlains.complete && mwDecor.complete && ravenForest.complete;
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
    if (ready && envImgs.floors.naturalWidth > 0 && envImgs.v2Tileset.naturalWidth > 0 && oxImgs.wallMid.naturalWidth > 0 && mwGrass.naturalWidth > 0 && mwPlains.naturalWidth > 0 && ravenForest.naturalWidth > 0) {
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

  function getGrassTile(variant) {
    const v = Math.abs(Math.floor(variant || 0));
    const idx = v % RF_GRASS_COORDS.length;
    return makeTile("grass_rf_" + idx, (g) => {
      g.fillStyle = "#547e64";
      g.fillRect(0, 0, TILE, TILE);
      if (ravenForest.complete && ravenForest.naturalWidth > 0) {
        const [sx, sy] = RF_GRASS_COORDS[idx];
        g.drawImage(ravenForest, sx, sy, 16, 16, 0, 0, TILE, TILE);
      } else if (mwGrass.complete && mwGrass.naturalWidth > 0) {
        g.drawImage(mwGrass, 0, 0, 16, 16, 0, 0, TILE, TILE);
      }
      if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, "grass", idx + 11);
    });
  }

  function getCobbleTile(variant) {
    const v = Math.abs(Math.floor(variant || 0));
    const pebble = v % 7 === 0 ? (1 + (v % 4)) : 0;
    return makeTile("cobble_mw2_" + pebble, (g) => {
      g.fillStyle = "#9c7252";
      g.fillRect(0, 0, TILE, TILE);
      if (mwPlains.complete && mwPlains.naturalWidth > 0) {
        g.drawImage(mwPlains, 32, 16, 16, 16, 0, 0, TILE, TILE);
        if (pebble > 0 && mwDecor.complete && mwDecor.naturalWidth > 0) {
          g.drawImage(mwDecor, (pebble - 1) * 16, 64, 16, 16, 4, 4, 24, 24);
        }
      }
      if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, "cobble", pebble + 23);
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

  function getDungeonFloorTile(variant, theme) {
    const idx = variant % 5 === 0 ? (Math.abs(variant) % PP_FLOOR_COORDS.length) : 0;
    return makeTile(`dfloor_pp2_${theme}_${idx}`, (g) => {
      if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
        const [col, row] = PP_FLOOR_COORDS[idx];
        g.drawImage(envImgs.v2Tileset, col * 16, row * 16, 16, 16, 0, 0, TILE, TILE);
        if (theme === "boss") {
          g.fillStyle = "rgba(153, 27, 27, 0.24)";
          g.fillRect(0, 0, TILE, TILE);
        } else if (theme === "chest" || theme === "treasure") {
          g.fillStyle = "rgba(161, 98, 7, 0.16)";
          g.fillRect(0, 0, TILE, TILE);
        }
        if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, "dungeon", idx + 59);
        return;
      }
      g.fillStyle = "#2b1e33";
      g.fillRect(0, 0, TILE, TILE);
    });
  }

  function getDungeonWallTile(pos, theme, variant = 0) {
    const v = Math.abs(variant) % 4;
    return makeTile(`dwall_pp2_${pos}_${theme}_${v}`, (g) => {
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
        if (theme === "boss") {
          g.fillStyle = "rgba(127, 29, 29, 0.24)";
          g.fillRect(0, 0, TILE, TILE);
        }
        if (window.RenderFX) window.RenderFX.applySurfacePBR(g, TILE, TILE, "wall", v + 73);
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

  function drawRock(ctx, x, y, moss = false) {
    if (!ravenForest.complete || ravenForest.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 4, 22, 7, 0.36, 5, 3);
    } else {
      ctx.fillStyle = "rgba(18, 28, 22, 0.30)";
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + 4), 20, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (moss) {
      // sx=98, sy=34, sw=28, sh=26
      ctx.drawImage(ravenForest, 98, 34, 28, 26, Math.round(x - 21), Math.round(y - 34), 42, 39);
    } else {
      // sx=98, sy=2, sw=28, sh=28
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

  function drawDungeonPillar(ctx, x, y) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (window.RenderFX) {
      window.RenderFX.drawSoftShadow(ctx, x, y + 12, 16, 7, 0.48, 5, 4);
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.beginPath(); ctx.ellipse(x, y + 12, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
      // Top cap + stone shaft from pixel-poem Dungeon_Tileset.png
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

  function drawAnvil(ctx, x, y) {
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
    if (envImgs.anvil.complete && envImgs.anvil.naturalWidth > 0) {
      ctx.drawImage(envImgs.anvil, 0, 20, 68, 56, Math.round(x - 28), Math.round(y - 26), 56, 46);
    }
    ctx.font = "bold 16px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(15, 12, 10, 0.85)";
    ctx.fillText("Ferreiro (Reparo · Gemas · Forja)", x + 1, y - 29);
    ctx.fillStyle = "#fde047";
    ctx.fillText("Ferreiro (Reparo · Gemas · Forja)", x, y - 30);
    ctx.restore();
  }

  function drawStall(ctx, x, y, label, roofColor) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const mainRoof = roofColor || "#b91c1c";

    // Soft grounded shadow
    ctx.fillStyle = "rgba(18, 28, 22, 0.40)";
    ctx.beginPath();
    ctx.ellipse(rx, ry + 18, 42, 9, 0, 0, Math.PI * 2);
    ctx.fill();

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
    // Horizontal plank seams
    ctx.fillStyle = "#4d2d17";
    ctx.fillRect(rx - 34, ry + 3, 68, 2);
    ctx.fillRect(rx - 34, ry + 10, 68, 2);
    // Highlighted wooden tabletop
    ctx.fillStyle = "#a47148";
    ctx.fillRect(rx - 36, ry - 8, 72, 6);
    ctx.fillStyle = "#c69263";
    ctx.fillRect(rx - 34, ry - 7, 68, 2);

    // Small decorative goods on counter edges (center stays clear for item icon)
    ctx.fillStyle = "#d97706";
    ctx.fillRect(rx - 30, ry - 12, 7, 5);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(rx - 28, ry - 14, 3, 2);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(rx + 22, ry - 12, 8, 5);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(rx + 24, ry - 14, 4, 2);

    // Awning / roof shadow on counter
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
    // Top roof highlight & scalloped pixel valance
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fillRect(rx - 39, ry - 30, 78, 3);
    for (let sx = rx - 39, i = 0; sx < rx + 39; sx += 8, i++) {
      ctx.fillStyle = i % 2 === 0 ? mainRoof : "#fde68a";
      ctx.fillRect(sx, ry - 12, 8, 4);
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.fillRect(sx, ry - 9, 8, 1);
    }

    if (label) {
      ctx.font = "bold 16px monospace";
      ctx.textAlign = "center";
      const tw = ctx.measureText(label).width;
      const pw = Math.ceil(tw + 12);
      ctx.fillStyle = "rgba(24, 16, 12, 0.82)";
      ctx.fillRect(Math.round(rx - pw / 2), ry - 48, pw, 15);
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(rx - pw / 2), ry - 48, pw, 15);
      ctx.fillStyle = "#fef08a";
      ctx.fillText(label, rx, ry - 37);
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

  function drawDungeonDoor(ctx, dx, dy, dw, dh, locked, horizontal) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#1c1618";
    ctx.fillRect(dx, dy, dw, dh);

    if (horizontal && envImgs.v2Tileset.complete && envImgs.v2Tileset.naturalWidth > 0) {
      const sy = locked ? 48 : 96;
      ctx.drawImage(envImgs.v2Tileset, 96, sy, 32, 16, dx, dy - 2, dw, dh + 4);
      ctx.restore();
      return;
    }

    ctx.strokeStyle = locked ? "#dc2626" : "#78716c";
    ctx.lineWidth = 2;
    ctx.strokeRect(dx, dy, dw, dh);
    if (locked) {
      ctx.fillStyle = "#94a3b8";
      for (let by = dy + 8; by < dy + dh - 4; by += 10) ctx.fillRect(dx, by, dw, 3);
    }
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

  function drawStairs(ctx, x, y) {
    if (!envImgs.v2Tileset.complete || envImgs.v2Tileset.naturalWidth === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(envImgs.v2Tileset, 144, 48, 16, 16, Math.round(x - 18), Math.round(y - 18), 36, 36);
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
      // Bosque Sombrio: árvores nos 4 cantos, pedras com musgo, arbustos, toco e tronco
      drawTree(ctx, 64, 96, h1 > 0.5 ? "green" : "dry1");
      drawTree(ctx, w - 64, 96, h2 > 0.5 ? "dry2" : "green");
      drawTree(ctx, 62, h - 42, "dry1");
      drawTree(ctx, w - 62, h - 42, "green");
      drawRock(ctx, 112, 92, true);
      drawBush(ctx, w - 116, 94, 0);
      drawStump(ctx, 114, h - 56);
      if (h1 > 0.35) drawBush(ctx, w - 116, h - 54, 1);
      if (h2 > 0.45) drawFlower(ctx, 138, 102, "purple");
    } else if (id === "flooded") {
      // Catacumbas Submersas: poças d'água, juncos, pedras molhadas e pilares
      drawWater(ctx, 44, 72, 74, 52, timeSec);
      drawWater(ctx, w - 118, h - 98, 74, 52, timeSec);
      drawReeds(ctx, 52, 118, false);
      drawReeds(ctx, w - 54, h - 54, false);
      drawDungeonPillar(ctx, w - 52, 78);
      drawDungeonPillar(ctx, 52, h - 50);
      drawRock(ctx, 126, 94, true);
      drawRock(ctx, w - 130, h - 56, true);
    } else if (id === "magma") {
      // Forja Magmática: poças de lava brilhantes, fogueiras e pedras vulcânicas
      drawHazardPool(ctx, 74, 98, 28, 16, "rgba(234, 88, 12, 0.72)", "rgba(124, 45, 18, 0.85)", "#fde047", timeSec);
      drawHazardPool(ctx, w - 76, h - 62, 30, 17, "rgba(234, 88, 12, 0.72)", "rgba(124, 45, 18, 0.85)", "#fde047", timeSec + 1.2);
      drawCampfire(ctx, w - 64, 92, timeSec);
      drawCampfire(ctx, 64, h - 56, timeSec + 0.7);
      drawRock(ctx, 122, 92, false);
      drawRock(ctx, w - 124, h - 56, false);
    } else if (id === "frost") {
      // Caverna Glacial: cristais de gelo brilhantes, poças congeladas e árvores secas
      drawCrystal(ctx, 64, 96, "#38bdf8", "#e0f2fe", "125, 211, 252", timeSec);
      drawCrystal(ctx, w - 64, 96, "#0ea5e9", "#bae6fd", "125, 211, 252", timeSec + 1.1);
      drawCrystal(ctx, 64, h - 54, "#0284c7", "#e0f2fe", "125, 211, 252", timeSec + 2.2);
      drawCrystal(ctx, w - 64, h - 54, "#38bdf8", "#e0f2fe", "125, 211, 252", timeSec + 0.5);
      drawHazardPool(ctx, 114, h - 60, 26, 14, "rgba(147, 197, 253, 0.45)", "rgba(186, 230, 253, 0.65)", "#ffffff", timeSec);
      if (h1 > 0.4) drawTree(ctx, w - 112, 96, "dry2");
      drawRock(ctx, 112, 92, false);
    } else if (id === "ruins") {
      // Ruínas Áridas: árvores secas, pedras de arenito, pilares quebrados e caixotes antigos
      drawDungeonPillar(ctx, 50, 74);
      drawDungeonPillar(ctx, w - 50, 74);
      drawTree(ctx, 66, h - 46, "dry2");
      drawTree(ctx, w - 66, h - 46, "dry1");
      drawRock(ctx, 108, 92, false);
      drawRock(ctx, w - 110, 92, false);
      drawCrate(ctx, 108, h - 58);
      drawCrate(ctx, w - 108, h - 58);
    } else if (id === "swamp") {
      // Pântano Venenoso: poças tóxicas borbulhantes, juncos, arbustos, pedras com musgo e árvores secas
      drawHazardPool(ctx, 76, 98, 28, 16, "rgba(101, 163, 13, 0.70)", "rgba(54, 83, 20, 0.85)", "#bef264", timeSec);
      drawHazardPool(ctx, w - 78, h - 62, 30, 17, "rgba(101, 163, 13, 0.70)", "rgba(54, 83, 20, 0.85)", "#bef264", timeSec + 1.5);
      drawTree(ctx, w - 64, 96, "dry1");
      drawTree(ctx, 64, h - 46, "dry2");
      drawReeds(ctx, 108, 102, true);
      drawReeds(ctx, w - 114, h - 52, false);
      drawBush(ctx, 118, h - 56, 0);
      drawRock(ctx, w - 118, 92, true);
    } else if (id === "arcane") {
      // Santuário Arcano: cristais arcanos brilhantes e castiçais
      drawCrystal(ctx, 62, 96, "#a855f7", "#f3e8ff", "192, 132, 252", timeSec);
      drawCrystal(ctx, w - 62, 96, "#8b5cf6", "#ede9fe", "167, 139, 250", timeSec + 1.3);
      drawCrystal(ctx, 62, h - 54, "#7c3aed", "#f3e8ff", "192, 132, 252", timeSec + 2.1);
      drawCrystal(ctx, w - 62, h - 54, "#a855f7", "#ede9fe", "167, 139, 250", timeSec + 0.6);
      drawDungeonProp(ctx, "candle", 104, 82, timeSec);
      drawDungeonProp(ctx, "candle", w - 104, 82, timeSec);
    } else if (id === "ash") {
      // Bastião das Cinzas: árvores queimadas/secas, fogueiras e pedras carbonizadas
      drawTree(ctx, 62, 96, "dry1");
      drawTree(ctx, w - 62, 96, "dry2");
      drawCampfire(ctx, 64, h - 56, timeSec);
      drawCampfire(ctx, w - 64, h - 56, timeSec + 1.0);
      drawRock(ctx, 114, 92, false);
      drawRock(ctx, w - 114, h - 56, false);
      drawDungeonProp(ctx, "rubble", 112, h - 56, timeSec);
    } else if (id === "citadel") {
      // Cidadela do Marco: pilares majestosos, cristais rubi e castiçais reais
      drawDungeonPillar(ctx, 48, 66);
      drawDungeonPillar(ctx, w - 48, 66);
      drawDungeonPillar(ctx, 48, h - 46);
      drawDungeonPillar(ctx, w - 48, h - 46);
      drawCrystal(ctx, 90, 92, "#e11d48", "#ffe4e6", "244, 63, 94", timeSec);
      drawCrystal(ctx, w - 90, 92, "#e11d48", "#ffe4e6", "244, 63, 94", timeSec + 1.2);
      drawDungeonProp(ctx, "candle", 90, h - 56, timeSec);
      drawDungeonProp(ctx, "candle", w - 90, h - 56, timeSec);
    } else {
      // Cripta de Pedra (padrão): pilares clássicos + caixotes/escombros
      drawDungeonPillar(ctx, 48, 66);
      drawDungeonPillar(ctx, w - 48, 66);
      drawDungeonPillar(ctx, 48, h - 46);
      drawDungeonPillar(ctx, w - 48, h - 46);
      if (h1 > 0.45) drawCrate(ctx, 92, 92);
      if (h2 > 0.45) drawRock(ctx, w - 92, h - 56, false);
    }
  }

  window.TileMap = {
    TILE,
    hash,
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
    drawTrap,
    drawStairs,
    drawKey,
    drawBiomeDecor
  };
})();
