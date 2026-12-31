// Procedural Retro RPG Soundtrack Engine (Web Audio API — zero external audio files)
// 7 distinct multi-voice tracks: plaza, train, market, forge, dungeon, boss, chest
(function () {
  const NOTE_FREQ = {};
  const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  for (let oct = 1; oct <= 7; oct++) {
    for (let i = 0; i < 12; i++) {
      const midi = (oct + 1) * 12 + i;
      NOTE_FREQ[NAMES[i] + oct] = 440 * Math.pow(2, (midi - 69) / 12);
    }
  }
  const f = (n) => (n ? NOTE_FREQ[n] || 0 : 0);

  // 16-step (or 32-step) looping patterns per environment
  const TRACKS = {
    plaza: {
      name: "Praça da Vila",
      bpm: 102,
      leadWave: "triangle",
      leadVol: 0.075,
      arpWave: "sine",
      arpVol: 0.045,
      bassWave: "triangle",
      bassVol: 0.08,
      perc: null,
      lead: [
        "E5", null, "G5", null, "A5", null, "G5", "E5",
        "D5", null, "E5", "G5", "E5", null, null, null,
        "C5", null, "D5", "E5", "G5", null, "E5", "D5",
        "C5", null, "B4", "A4", "C5", null, null, null
      ],
      arp: [
        "C4", "E4", "G4", "E4", "A3", "C4", "E4", "C4",
        "G3", "B3", "D4", "B3", "C4", "E4", "G4", "E4",
        "F3", "A3", "C4", "A3", "G3", "B3", "D4", "B3",
        "A3", "C4", "E4", "C4", "G3", "B3", "D4", "G3"
      ],
      bass: [
        "C3", null, null, null, "A2", null, null, null,
        "G2", null, null, null, "C3", null, null, null,
        "F2", null, null, null, "G2", null, null, null,
        "A2", null, null, null, "G2", null, null, null
      ]
    },
    train: {
      name: "Campo de Treino",
      bpm: 122,
      leadWave: "square",
      leadVol: 0.042,
      arpWave: "triangle",
      arpVol: 0.045,
      bassWave: "triangle",
      bassVol: 0.09,
      perc: "march",
      lead: [
        "D5", null, "F5", "G5", "A5", null, "G5", "F5",
        "E5", null, "D5", "C5", "D5", null, null, null,
        "D5", "E5", "F5", "G5", "A5", null, "C6", "A5",
        "G5", null, "F5", "E5", "D5", null, null, null
      ],
      arp: [
        "D4", "A4", "F4", "A4", "D4", "A4", "F4", "A4",
        "C4", "G4", "E4", "G4", "D4", "A4", "F4", "A4",
        "B3", "F4", "D4", "F4", "C4", "G4", "E4", "G4",
        "A3", "E4", "C4", "E4", "D4", "A4", "F4", "A4"
      ],
      bass: [
        "D3", null, "D3", null, "A2", null, "D3", null,
        "C3", null, "C3", null, "D3", null, "A2", null,
        "B2", null, "B2", null, "C3", null, "C3", null,
        "A2", null, "A2", null, "D3", null, "A2", null
      ]
    },
    market: {
      name: "Mercado da Cidade",
      bpm: 128,
      leadWave: "triangle",
      leadVol: 0.08,
      arpWave: "sine",
      arpVol: 0.042,
      bassWave: "triangle",
      bassVol: 0.08,
      perc: "light",
      lead: [
        "G5", "A5", "B5", null, "D5", null, "B5", "A5",
        "G5", "E5", "D5", null, "E5", "G5", "A5", null,
        "B5", "A5", "G5", "E5", "D5", "E5", "G5", null,
        "A5", "G5", "F#5", "E5", "G5", null, null, null
      ],
      arp: [
        "G4", "B4", "D5", "B4", "G4", "B4", "D5", "B4",
        "C4", "E4", "G4", "E4", "D4", "F#4", "A4", "F#4",
        "E4", "G4", "B4", "G4", "C4", "E4", "G4", "E4",
        "D4", "F#4", "A4", "F#4", "G4", "B4", "D5", "B4"
      ],
      bass: [
        "G2", null, "D3", null, "G2", null, "D3", null,
        "C3", null, "G2", null, "D3", null, "A2", null,
        "E3", null, "B2", null, "C3", null, "G2", null,
        "D3", null, "A2", null, "G2", null, "D3", null
      ]
    },
    forge: {
      name: "Forja do Ferreiro",
      bpm: 108,
      leadWave: "sawtooth",
      leadVol: 0.036,
      arpWave: "triangle",
      arpVol: 0.05,
      bassWave: "sawtooth",
      bassVol: 0.055,
      perc: "anvil",
      lead: [
        "E4", null, "G4", null, "B4", null, "A4", "G4",
        "F#4", null, "E4", null, "D4", null, "E4", null,
        "E4", null, "B4", null, "C5", null, "B4", "A4",
        "G4", null, "F#4", null, "E4", null, null, null
      ],
      arp: [
        "E3", "B3", "E4", "B3", "E3", "B3", "G3", "B3",
        "D3", "A3", "D4", "A3", "E3", "B3", "E4", "B3",
        "C3", "G3", "C4", "G3", "B2", "F#3", "B3", "F#3",
        "D3", "A3", "D4", "A3", "E3", "B3", "E4", "B3"
      ],
      bass: [
        "E2", null, null, "E2", "E2", null, "G2", null,
        "D2", null, null, "D2", "E2", null, "B2", null,
        "C2", null, null, "C2", "B2", null, "F#2", null,
        "D2", null, "A2", null, "E2", null, null, null
      ]
    },
    dungeon: {
      name: "Masmorra",
      bpm: 114,
      leadWave: "triangle",
      leadVol: 0.068,
      arpWave: "sine",
      arpVol: 0.042,
      bassWave: "sawtooth",
      bassVol: 0.05,
      perc: "dungeon",
      lead: [
        "A4", null, null, "C5", "B4", null, "A4", null,
        "G#4", null, null, "E4", "A4", null, null, null,
        "E5", null, "F5", "E5", "D5", null, "C5", null,
        "B4", null, "G#4", null, "A4", null, null, null
      ],
      arp: [
        "A3", "C4", "E4", "C4", "A3", "C4", "E4", "C4",
        "E3", "G#3", "B3", "G#3", "A3", "C4", "E4", "C4",
        "F3", "A3", "C4", "A3", "D3", "F3", "A3", "F3",
        "E3", "G#3", "B3", "E4", "A3", "C4", "E4", "C4"
      ],
      bass: [
        "A2", null, null, null, "A2", null, "G2", null,
        "E2", null, null, null, "A2", null, "E2", null,
        "F2", null, null, null, "D2", null, null, null,
        "E2", null, "E2", null, "A2", null, null, null
      ]
    },
    boss: {
      name: "Batalha do Boss",
      bpm: 148,
      leadWave: "sawtooth",
      leadVol: 0.048,
      arpWave: "square",
      arpVol: 0.032,
      bassWave: "sawtooth",
      bassVol: 0.068,
      perc: "boss",
      lead: [
        "D5", "D5", "F5", "D5", "G#5", null, "G5", "F5",
        "E5", "D5", "C#5", "D5", "A4", null, null, null,
        "D5", "F5", "A5", "G5", "F5", "E5", "D5", "C#5",
        "D5", "A4", "C#5", "E5", "D5", null, null, null
      ],
      arp: [
        "D4", "A4", "F4", "A4", "D4", "A4", "F4", "A4",
        "C#4", "A4", "E4", "A4", "D4", "A4", "F4", "A4",
        "A#3", "F4", "D4", "F4", "G3", "D4", "A#3", "D4",
        "A3", "E4", "C#4", "E4", "D4", "A4", "F4", "A4"
      ],
      bass: [
        "D2", "D2", "A2", "D2", "D2", "D2", "G2", "F2",
        "E2", "E2", "A2", "E2", "D2", "D2", "A2", "D2",
        "A#2", "A#2", "F2", "A#2", "G2", "G2", "D2", "G2",
        "A2", "A2", "E2", "A2", "D2", "A2", "D2", "A2"
      ]
    },
    chest: {
      name: "Sala do Tesouro",
      bpm: 96,
      leadWave: "sine",
      leadVol: 0.08,
      arpWave: "triangle",
      arpVol: 0.05,
      bassWave: "sine",
      bassVol: 0.075,
      perc: null,
      lead: [
        "C5", null, "E5", "G5", "B5", null, "C6", null,
        "A5", null, "G5", "E5", "F#5", null, "G5", null,
        "E5", null, "G5", "B5", "D6", null, "C6", "B5",
        "A5", null, "G5", null, "C6", null, null, null
      ],
      arp: [
        "C4", "E4", "G4", "B4", "C5", "B4", "G4", "E4",
        "F4", "A4", "C5", "E5", "G4", "B4", "D5", "B4",
        "E4", "G4", "B4", "D5", "F4", "A4", "C5", "A4",
        "G4", "B4", "D5", "G5", "C5", "G4", "E4", "C4"
      ],
      bass: [
        "C3", null, null, null, "C3", null, null, null,
        "F2", null, null, null, "G2", null, null, null,
        "E2", null, null, null, "F2", null, null, null,
        "G2", null, null, null, "C3", null, null, null
      ]
    }
  };

  const AUDIO_FILES = {
    town: { src: "assets/music/town.mp3", label: "RPG Village (Cidade)" },
    plaza: { src: "assets/music/town.mp3", label: "RPG Village (Cidade)" },
    train: { src: "assets/music/town.mp3", label: "RPG Village (Cidade)" },
    market: { src: "assets/music/town.mp3", label: "RPG Village (Cidade)" },
    forge: { src: "assets/music/town.mp3", label: "RPG Village (Cidade)" },
    boss: { src: "assets/music/boss.mp3", label: "Unrecord (Boss)" },
    chest: { src: "assets/music/biome_arcane.mp3", label: "Magic & Round Glasses (Tesouro)" },
    dungeon: { src: "assets/music/biome_crypt.mp3", label: "Whispering Shadows (Masmorra)" },
    biome_crypt: { src: "assets/music/biome_crypt.mp3", label: "Whispering Shadows (Cripta)" },
    biome_forest: { src: "assets/music/biome_forest.mp3", label: "Forest Of A Thousand Masks (Bosque)" },
    biome_flooded: { src: "assets/music/biome_flooded.mp3", label: "By the River (Submersas)" },
    biome_magma: { src: "assets/music/biome_magma.mp3", label: "Boss Death Metal (Magma)" },
    biome_frost: { src: "assets/music/biome_frost.mp3", label: "Ice Lands (Glacial)" },
    biome_ruins: { src: "assets/music/biome_ruins.mp3", label: "Desert (Ruínas)" },
    biome_swamp: { src: "assets/music/biome_swamp.mp3", label: "The Young Priest (Pântano)" },
    biome_arcane: { src: "assets/music/biome_arcane.mp3", label: "Magic & Round Glasses (Arcano)" },
    biome_ash: { src: "assets/music/biome_ash.mp3", label: "Shadows (Cinzas)" },
    biome_citadel: { src: "assets/music/biome_citadel.mp3", label: "Union of the Damned (Cidadela)" }
  };

  let ctx = null;
  let masterGain = null;
  let filterNode = null;
  let currentTrackKey = null;
  let stepIdx = 0;
  let timerId = null;
  let sfxMuted = false;
  let musicMuted = false;
  let musicVolume = 0.34;
  let bgmAudio = null;
  let bgmSrc = "";
  let bgmFailed = new Set();
  let bgmNeedsPlay = false;
  let bgmLastError = null;

  try {
    musicMuted = localStorage.getItem("rucoy_descent_music_muted") === "1";
    const savedVol = parseFloat(localStorage.getItem("rucoy_descent_music_vol"));
    if (!Number.isNaN(savedVol)) musicVolume = Math.max(0, Math.min(1, savedVol));
  } catch (_) {}

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      filterNode = ctx.createBiquadFilter();
      filterNode.type = "lowpass";
      filterNode.frequency.value = 2600;
      masterGain = ctx.createGain();
      masterGain.gain.value = (sfxMuted || musicMuted) ? 0 : 0.75;
      filterNode.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, wave, vol, dur, startTime, detune = 0) {
    if (!freq || !ctx || !filterNode) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);
    if (detune) osc.detune.setValueAtTime(detune, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(g);
    g.connect(filterNode);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  function playPerc(kind, step, startTime) {
    if (!kind || !ctx || !filterNode) return;
    if (kind === "anvil" && (step % 8 === 0 || step % 8 === 4)) {
      // Metallic ring of blacksmith hammer on anvil
      const isStrong = step % 8 === 0;
      playTone(isStrong ? 980 : 1240, "triangle", isStrong ? 0.032 : 0.02, 0.14, startTime);
      playTone(isStrong ? 1480 : 1860, "sine", isStrong ? 0.018 : 0.012, 0.10, startTime);
      return;
    }
    if (kind === "march" && (step % 4 === 0 || step % 8 === 6)) {
      playTone(step % 4 === 0 ? 110 : 165, "triangle", 0.055, 0.08, startTime);
      return;
    }
    if (kind === "light" && step % 4 === 2) {
      playTone(420, "triangle", 0.022, 0.04, startTime);
      return;
    }
    if (kind === "dungeon" && step % 8 === 0) {
      playTone(72, "sine", 0.075, 0.18, startTime);
      return;
    }
    if (kind === "boss") {
      if (step % 2 === 0) {
        playTone(step % 4 === 0 ? 92 : 140, "triangle", 0.07, 0.07, startTime);
      }
      if (step % 4 === 2) {
        playTone(320, "square", 0.022, 0.035, startTime);
      }
    }
  }

  function tick() {
    if (!currentTrackKey || !ctx || ctx.state !== "running" || sfxMuted || musicMuted) return;
    const tr = TRACKS[currentTrackKey];
    if (!tr) return;

    const now = ctx.currentTime + 0.02;
    const stepDur = (60 / tr.bpm) / 2; // 8th-note steps
    const i = stepIdx % tr.lead.length;

    const leadNote = tr.lead[i];
    if (leadNote) playTone(f(leadNote), tr.leadWave, tr.leadVol, stepDur * 1.65, now);

    const arpNote = tr.arp[i];
    if (arpNote) playTone(f(arpNote), tr.arpWave, tr.arpVol, stepDur * 1.15, now);

    const bassNote = tr.bass[i];
    if (bassNote) playTone(f(bassNote), tr.bassWave, tr.bassVol, stepDur * 2.4, now);

    if (tr.perc) playPerc(tr.perc, i, now);
    stepIdx = (stepIdx + 1) % tr.lead.length;
  }

  function restartLoop() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (!currentTrackKey || !TRACKS[currentTrackKey]) return;
    const tr = TRACKS[currentTrackKey];
    const stepMs = Math.round(((60 / tr.bpm) / 2) * 1000);
    timerId = setInterval(tick, stepMs);
  }

  function updateMasterGain() {
    if (bgmAudio) {
      bgmAudio.muted = !!(sfxMuted || musicMuted);
      bgmAudio.volume = musicVolume;
    }
    if (!ctx || !masterGain) return;
    const usingFile = !!(currentTrackKey && AUDIO_FILES[currentTrackKey] && !bgmFailed.has(AUDIO_FILES[currentTrackKey].src));
    const target = (sfxMuted || musicMuted || usingFile) ? 0 : Math.min(1, musicVolume * 2.2);
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(target, now, 0.08);
  }

  function tryPlayBgm() {
    if (!bgmAudio || sfxMuted || musicMuted || !bgmSrc) return;
    try {
      const pr = bgmAudio.play();
      if (pr && typeof pr.then === "function") {
        pr.then(() => {
          bgmNeedsPlay = false;
          bgmLastError = null;
        }).catch((err) => {
          bgmNeedsPlay = true;
          bgmLastError = err && err.message ? err.message : String(err || "play_blocked");
        });
      } else {
        bgmNeedsPlay = false;
        bgmLastError = null;
      }
    } catch (err) {
      bgmNeedsPlay = true;
      bgmLastError = err && err.message ? err.message : String(err || "play_error");
    }
  }

  function syncAudioElement() {
    const info = currentTrackKey ? AUDIO_FILES[currentTrackKey] : null;
    if (!info || bgmFailed.has(info.src)) {
      if (bgmAudio) {
        try { bgmAudio.pause(); } catch (_) {}
      }
      bgmNeedsPlay = false;
      restartLoop();
      updateMasterGain();
      return;
    }
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (!bgmAudio) {
      bgmAudio = new Audio();
      bgmAudio.loop = true;
      bgmAudio.preload = "auto";
      bgmAudio.addEventListener("error", () => {
        bgmLastError = `audio_error:${bgmSrc}`;
        if (bgmSrc) bgmFailed.add(bgmSrc);
        restartLoop();
        updateMasterGain();
      });
    }
    bgmAudio.muted = !!(sfxMuted || musicMuted);
    bgmAudio.volume = musicVolume;
    if (bgmSrc !== info.src) {
      try { bgmAudio.pause(); } catch (_) {}
      bgmSrc = info.src;
      bgmAudio.src = info.src;
      try { bgmAudio.load(); } catch (_) {}
      bgmNeedsPlay = true;
    }
    if (!sfxMuted && !musicMuted && (bgmAudio.paused || bgmNeedsPlay)) {
      tryPlayBgm();
    }
    updateMasterGain();
  }

  const retryPlayOnGesture = () => {
    if (bgmNeedsPlay && !sfxMuted && !musicMuted) {
      tryPlayBgm();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", retryPlayOnGesture, { passive: true });
    window.addEventListener("keydown", retryPlayOnGesture, { passive: true });
  }

  window.GameMusic = {
    unlock() {
      ensureContext();
      syncAudioElement();
      if (bgmAudio && !sfxMuted && !musicMuted && bgmSrc && (bgmAudio.paused || bgmNeedsPlay)) {
        tryPlayBgm();
      }
    },
    setEnvironment(envKey) {
      const key = (AUDIO_FILES[envKey] || TRACKS[envKey]) ? envKey : "plaza";
      if (key === currentTrackKey) return;
      currentTrackKey = key;
      stepIdx = 0;
      syncAudioElement();
    },
    setSfxMuted(flag) {
      sfxMuted = !!flag;
      updateMasterGain();
      if (!sfxMuted && !musicMuted && bgmAudio && bgmSrc && (bgmAudio.paused || bgmNeedsPlay)) {
        tryPlayBgm();
      }
    },
    toggleMusic() {
      musicMuted = !musicMuted;
      try { localStorage.setItem("rucoy_descent_music_muted", musicMuted ? "1" : "0"); } catch (_) {}
      ensureContext();
      updateMasterGain();
      if (!musicMuted && !sfxMuted) {
        syncAudioElement();
      }
      return musicMuted;
    },
    isMusicMuted() {
      return musicMuted;
    },
    setMusicVolume(v01) {
      const nv = Math.max(0, Math.min(1, Number(v01)));
      if (Number.isNaN(nv)) return musicVolume;
      musicVolume = nv;
      try { localStorage.setItem("rucoy_descent_music_vol", String(musicVolume)); } catch (_) {}
      updateMasterGain();
      return musicVolume;
    },
    getMusicVolume() {
      return musicVolume;
    },
    getTrackName() {
      if (currentTrackKey && AUDIO_FILES[currentTrackKey]) return AUDIO_FILES[currentTrackKey].label;
      return currentTrackKey && TRACKS[currentTrackKey] ? TRACKS[currentTrackKey].name : "";
    },
    getDebugState() {
      return {
        env: currentTrackKey,
        track: this.getTrackName(),
        src: bgmSrc || null,
        muted: !!(sfxMuted || musicMuted),
        paused: bgmAudio ? bgmAudio.paused : true,
        needsPlay: bgmNeedsPlay,
        error: bgmLastError
      };
    }
  };
})();
