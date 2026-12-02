/**
 * Sonido de la apertura de Fiestas, generado en el momento (sin archivos de audio), versión rockera:
 * el estribillo de "Jingle Bells" (de 1857, dominio público) tocado por una guitarra distorsionada con eco,
 * con guitarra rítmica de acordes de quinta (power chords) "apagados", bajo y batería (bombo, redoblante, hi-hat) y un platillo final.
 * Los navegadores no dejan sonar nada hasta que la persona toca la pantalla: por eso `unlock()` se llama en el primer toque.
 */
const BPM = 160;
const BEAT = 60 / BPM;
// [nota (semitonos desde Do4), duración en pulsos]
const MELODY = [
  [4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, 0.5], [4, 4],
  [5, 1], [5, 1], [5, 1.5], [5, 0.5], [5, 1], [4, 1], [4, 1], [4, 0.5], [4, 0.5], [4, 1], [2, 1], [2, 1], [4, 1], [2, 2], [7, 2],
];
// acorde (semitonos sobre Do) de cada compás de 4 pulsos
const CHORDS = [0, 0, 0, 0, 5, 0, 7, 7];
const LEVEL = 0.5;
const hz = (n) => 261.63 * Math.pow(2, n / 12);

function distCurve(k) {
  const n = 2048;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    c[i] = Math.tanh(x * k) * 0.9;
  }
  return c;
}

export function createIntroSound() {
  let ctx = null;
  let master = null;
  let started = false;
  let stopped = false;
  let muted = false;
  const Ctor = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;

  let leadBus = null;
  let rhythmBus = null;
  let drumBus = null;
  let noiseBuf = null;

  /** canal de guitarra: distorsión + recorte de graves y agudos (como un parlante de guitarra) + eco opcional */
  function makeAmp(drive, lowCut, highCut, vol, echo) {
    const input = ctx.createGain();
    input.gain.value = drive;
    const sh = ctx.createWaveShaper();
    sh.curve = distCurve(3.2);
    sh.oversample = "4x";
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = lowCut;
    const pres = ctx.createBiquadFilter();
    pres.type = "peaking";
    pres.frequency.value = 1700;
    pres.gain.value = 4;
    pres.Q.value = 0.8;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = highCut;
    lp.Q.value = 0.6;
    const out = ctx.createGain();
    out.gain.value = vol;
    input.connect(sh).connect(hp).connect(pres).connect(lp).connect(out).connect(master);
    if (echo) {
      const dl = ctx.createDelay(1);
      dl.delayTime.value = BEAT * 0.75; // corchea con puntillo
      const fb = ctx.createGain();
      fb.gain.value = 0.3;
      const dlp = ctx.createBiquadFilter();
      dlp.type = "lowpass";
      dlp.frequency.value = 2400;
      const send = ctx.createGain();
      send.gain.value = 0.35;
      out.connect(send).connect(dl);
      dl.connect(dlp).connect(fb).connect(dl);
      dlp.connect(master);
    }
    return input;
  }

  /** una nota de guitarra (dos serruchos apenas desafinados) */
  function guitar(bus, t, f, dur, vol, { bend = false, vibrato = false, cutoff = 0 } = {}) {
    const g = ctx.createGain();
    const rel = 0.06;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.setValueAtTime(vol * 0.8, t + Math.max(0.02, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    let dest = g;
    if (cutoff) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = cutoff;
      g.connect(lp);
      dest = lp;
    }
    dest.connect(bus);
    [-7, 6].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(bend ? f * 0.94 : f, t);
      if (bend) o.frequency.exponentialRampToValueAtTime(f, t + 0.05); // "levantada" de cuerda
      o.detune.value = det;
      if (vibrato && dur > 0.5) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = 5.5;
        lg.gain.setValueAtTime(0, t);
        lg.gain.linearRampToValueAtTime(14, t + dur * 0.6); // vibrato que entra de a poco
        lfo.connect(lg).connect(o.detune);
        lfo.start(t);
        lfo.stop(t + dur + rel + 0.05);
      }
      o.connect(g);
      o.start(t);
      o.stop(t + dur + rel + 0.05);
    });
  }

  function powerChord(t, root, dur, vol, muted) {
    [0, 7, 12].forEach((iv) => guitar(rhythmBus, t, hz(root + iv - 12), dur, vol * (iv === 12 ? 0.7 : 1), { cutoff: muted ? 1100 : 0 }));
  }

  function bass(t, root, dur, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    o.type = "sawtooth";
    o.frequency.value = hz(root - 24);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(drumBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(t, dur, type, freq, q, vol, bus) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  function kick(t, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(drumBus);
    o.start(t);
    o.stop(t + 0.25);
    noise(t, 0.02, "highpass", 2500, 0.7, vol * 0.25, drumBus); // golpe del pedal
  }

  function snare(t, vol) {
    noise(t, 0.17, "bandpass", 2200, 0.7, vol, drumBus);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    g.gain.setValueAtTime(vol * 0.6, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(drumBus);
    o.start(t);
    o.stop(t + 0.15);
  }

  function hat(t, vol, open) {
    noise(t, open ? 0.2 : 0.05, "highpass", 7000, 0.5, vol, drumBus);
  }

  function crash(t, vol) {
    noise(t, 2.2, "highpass", 4500, 0.4, vol, drumBus);
  }

  function begin() {
    if (started || stopped || !ctx || ctx.state !== "running") return;
    started = true;
    const len = Math.floor(ctx.sampleRate * 2.6);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;

    leadBus = makeAmp(22, 220, 3600, 0.2, true);
    rhythmBus = makeAmp(30, 110, 2400, 0.16, false);
    drumBus = ctx.createGain();
    drumBus.gain.value = 0.9;
    drumBus.connect(master);

    const t0 = ctx.currentTime + 0.12;
    const totalBeats = MELODY.reduce((a, [, d]) => a + d, 0);
    // batería, bajo y guitarra rítmica, pulso por pulso
    for (let b = 0; b < totalBeats; b++) {
      const t = t0 + b * BEAT;
      const bar = Math.floor(b / 4);
      const chord = CHORDS[bar] ?? 0;
      const inBar = b % 4;
      if (inBar === 0 || inBar === 2) kick(t, 0.9);
      if (inBar === 1 || inBar === 3) snare(t, 0.55);
      hat(t, 0.1, false);
      hat(t + BEAT / 2, 0.07, inBar === 3);
      // guitarra rítmica: corcheas "apagadas" y un acorde abierto al comienzo del compás
      if (inBar === 0) powerChord(t, chord + 12, BEAT * 1.6, 0.5, false);
      else {
        powerChord(t, chord + 12, 0.11, 0.42, true);
      }
      powerChord(t + BEAT / 2, chord + 12, 0.1, 0.34, true);
      bass(t, chord, BEAT * 0.9, 0.5);
      bass(t + BEAT / 2, chord, BEAT * 0.4, 0.3);
    }
    // melodía con la guitarra distorsionada (con un poquito de variación humana)
    let t = t0;
    MELODY.forEach(([n, d]) => {
      const jitter = (Math.random() - 0.5) * 0.01;
      guitar(leadBus, t + jitter, hz(n + 12), Math.max(0.12, d * BEAT * 0.92), 0.5 * (0.94 + Math.random() * 0.12), { bend: d >= 1, vibrato: true });
      t += d * BEAT;
    });
    // final: acorde, platillo y bombo
    powerChord(t, 12, 1.8, 0.6, false);
    powerChord(t + 0.01, 7, 1.8, 0.4, false);
    guitar(leadBus, t, hz(24), 1.6, 0.45, { vibrato: true });
    bass(t, 0, 2, 0.6);
    kick(t, 1);
    snare(t, 0.7);
    crash(t, 0.45);
  }

  return {
    /** probar arrancar solo; si el navegador no deja, queda esperando el primer toque */
    async start() {
      if (!Ctor) return;
      try {
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : LEVEL;
        const comp = ctx.createDynamicsCompressor(); // limitador: que la distorsión no sature el parlante
        comp.threshold.value = -14;
        comp.ratio.value = 12;
        comp.attack.value = 0.003;
        comp.release.value = 0.15;
        master.connect(comp).connect(ctx.destination);
        await ctx.resume().catch(() => {});
        begin();
      } catch {
        /* sin audio: la animación sigue igual */
      }
    },
    /** llamar desde un toque o tecla de la persona */
    async unlock() {
      if (!ctx || started || stopped) return;
      try {
        await ctx.resume();
        begin();
      } catch {
        /* nada */
      }
    },
    isPlaying: () => started && !stopped,
    setMuted(m) {
      muted = m;
      if (master) master.gain.setTargetAtTime(m ? 0 : LEVEL, ctx.currentTime, 0.05);
    },
    stop() {
      stopped = true;
      if (!ctx) return;
      try {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        setTimeout(() => ctx && ctx.close().catch(() => {}), 700);
      } catch {
        /* nada */
      }
    },
  };
}
