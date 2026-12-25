(function (global) {
  const FILES = {
    tema: "assets/audio/tema_titulo.wav",
    ambiente: "assets/audio/ambiente.wav",
    clique: "assets/audio/clique.wav",
    sucesso: "assets/audio/sucesso.wav",
    falha: "assets/audio/falha.wav",
    pulso: "assets/audio/pulso.wav",
    alarme: "assets/audio/alarme.wav",
    final: "assets/audio/final.wav",
  };

  const state = {
    muted: false,
    unlocked: false,
    buffers: {},
    loops: {},
    ctx: null,
  };

  function context() {
    if (!state.ctx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      state.ctx = Ctx ? new Ctx() : null;
    }
    return state.ctx;
  }

  async function loadAll() {
    const ctx = context();
    if (!ctx) return;
    await Promise.all(
      Object.entries(FILES).map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          const data = await res.arrayBuffer();
          state.buffers[key] = await ctx.decodeAudioData(data);
        } catch (err) {
          console.warn("Falha ao carregar áudio", key, err);
        }
      })
    );
  }

  function playBuffer(key, { loop = false, volume = 1 } = {}) {
    if (state.muted || !state.unlocked) return null;
    const ctx = context();
    const buffer = state.buffers[key];
    if (!ctx || !buffer) {
      beepFallback(key);
      return null;
    }
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buffer;
    src.loop = loop;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    return { src, gain };
  }

  function beepFallback(key) {
    const ctx = context();
    if (!ctx || state.muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = key === "falha" ? 160 : 660;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }

  function stopLoop(name) {
    const current = state.loops[name];
    if (current) {
      try {
        current.src.stop();
      } catch (_err) {
        /* already stopped */
      }
      delete state.loops[name];
    }
  }

  const api = {
    async unlock() {
      const ctx = context();
      if (ctx && ctx.state === "suspended") {
        await ctx.resume();
      }
      state.unlocked = true;
      if (!Object.keys(state.buffers).length) {
        await loadAll();
      }
    },
    isMuted() {
      return state.muted;
    },
    setMuted(value) {
      state.muted = Boolean(value);
      if (state.muted) {
        stopLoop("tema");
        stopLoop("ambiente");
      }
    },
    toggleMute() {
      api.setMuted(!state.muted);
      return state.muted;
    },
    click() {
      playBuffer("clique", { volume: 0.7 });
    },
    success() {
      playBuffer("sucesso", { volume: 0.8 });
    },
    fail() {
      playBuffer("falha", { volume: 0.8 });
    },
    pulse() {
      playBuffer("pulso", { volume: 0.7 });
    },
    alarm() {
      playBuffer("alarme", { volume: 0.75 });
    },
    finale() {
      stopLoop("tema");
      playBuffer("final", { volume: 0.85 });
    },
    playTitle() {
      stopLoop("tema");
      stopLoop("ambiente");
      const theme = playBuffer("tema", { loop: true, volume: 0.45 });
      const rain = playBuffer("ambiente", { loop: true, volume: 0.55 });
      if (theme) state.loops.tema = theme;
      if (rain) state.loops.ambiente = rain;
    },
    playHub() {
      stopLoop("tema");
      if (!state.loops.ambiente) {
        const rain = playBuffer("ambiente", { loop: true, volume: 0.5 });
        if (rain) state.loops.ambiente = rain;
      }
    },
    stopAll() {
      stopLoop("tema");
      stopLoop("ambiente");
    },
  };

  global.ProtocoloAudio = api;
})(window);
