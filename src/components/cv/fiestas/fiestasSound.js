/**
 * Sonido de la apertura de Fiestas, generado en el momento (sin archivos de audio):
 * cascabeles de trineo + el estribillo de "Jingle Bells" (de 1857, dominio público) tocado con campanitas (glockenspiel):
 * cada nota suma varios parciales "metálicos" que se apagan a distinta velocidad, con un poco de reverb y de variación humana.
 * Los navegadores no dejan sonar nada hasta que la persona toca la pantalla: por eso `unlock()` se llama en el primer toque.
 */
const BPM = 160;
const BEAT = 60 / BPM;
// [nota (semitonos desde Do4), duración en pulsos]
const MELODY = [
  [4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, 0.5], [4, 4],
  [5, 1], [5, 1], [5, 1.5], [5, 0.5], [5, 1], [4, 1], [4, 1], [4, 0.5], [4, 0.5], [4, 1], [2, 1], [2, 1], [4, 1], [2, 2], [7, 2],
];
const hz = (n) => 261.63 * Math.pow(2, n / 12);

export function createIntroSound() {
  let ctx = null;
  let master = null;
  let started = false;
  let stopped = false;
  let muted = false;
  const Ctor = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;

  let dry = null;
  let reverb = null;

  /** campanita: parciales inarmónicos (como una campana real) que se apagan más rápido cuanto más agudos */
  function note(t, f, dur, vol) {
    const partials = [
      [1, 1, 1.0],
      [2.756, 0.38, 0.55],
      [5.404, 0.2, 0.3],
      [8.933, 0.09, 0.16],
    ];
    const ring = Math.max(1.1, dur * 1.6);
    partials.forEach(([ratio, amp, decay]) => {
      const fr = f * ratio;
      if (fr > 12000) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = fr;
      o.detune.value = (Math.random() - 0.5) * 6;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * amp, t + 0.004); // golpecito rápido
      g.gain.exponentialRampToValueAtTime(0.0001, t + ring * decay);
      o.connect(g);
      g.connect(dry);
      g.connect(reverb);
      o.start(t);
      o.stop(t + ring * decay + 0.05);
    });
    // "tic" del martillito
    const len = Math.floor(ctx.sampleRate * 0.03);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const n = ctx.createBufferSource();
    n.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 3000;
    const gn = ctx.createGain();
    gn.gain.value = vol * 0.25;
    n.connect(hp).connect(gn).connect(dry);
    n.start(t);
  }

  /** reverb de salón chico: ruido que se apaga */
  function makeReverb() {
    const len = Math.floor(ctx.sampleRate * 1.8);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    const wet = ctx.createGain();
    wet.gain.value = 0.34;
    conv.connect(wet).connect(master);
    return conv;
  }

  /** cascabeles de trineo: ruido agudo + un brillo metálico, en racimos cortitos */
  function bell(t, vol) {
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 5200 + Math.random() * 2200;
    f.Q.value = 3.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    s.connect(f).connect(g);
    g.connect(dry);
    g.connect(reverb);
    s.start(t);
    // brillo metálico (varios cascabelitos afinados distinto)
    [4180, 5230, 6310].forEach((fr, i) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = "sine";
      o.frequency.value = fr * (1 + (Math.random() - 0.5) * 0.02);
      og.gain.setValueAtTime(vol * 0.22, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12 + i * 0.03);
      o.connect(og).connect(dry);
      o.start(t);
      o.stop(t + 0.3);
    });
  }

  function begin() {
    if (started || stopped || !ctx || ctx.state !== "running") return;
    started = true;
    dry = ctx.createGain();
    dry.gain.value = 1;
    dry.connect(master);
    reverb = makeReverb();
    const t0 = ctx.currentTime + 0.1;
    // cascabeles de fondo: corcheas con acentos
    const total = MELODY.reduce((a, [, d]) => a + d, 0) * BEAT;
    for (let i = 0; i * BEAT * 0.5 < total + 1; i++) bell(t0 + i * BEAT * 0.5, i % 2 === 0 ? 0.07 : 0.04);
    // melodía (con un poquito de variación humana en el momento y la fuerza de cada nota)
    let t = t0 + 0.4;
    let beatPos = 0;
    MELODY.forEach(([n, d], idx) => {
      const jitter = (Math.random() - 0.5) * 0.014;
      const accent = beatPos % 4 === 0 ? 1.15 : 1;
      note(t + jitter, hz(n + 12), d * BEAT, 0.17 * accent * (0.92 + Math.random() * 0.16));
      // campana grave acompañando: Do en el primer pulso del compás, Sol en el tercero
      if (beatPos % 2 === 0 && idx >= 0) note(t, hz(beatPos % 4 === 0 ? -12 : -5), 1.4, 0.07);
      t += d * BEAT;
      beatPos += d;
    });
    // acorde final
    [0, 4, 7, 12].forEach((n, i) => note(t + i * 0.03, hz(n + 12), 2, 0.1));
  }

  return {
    /** probar arrancar solo; si el navegador no deja, queda esperando el primer toque */
    async start() {
      if (!Ctor) return;
      try {
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.9;
        master.connect(ctx.destination);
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
      if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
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
