/**
 * Sonido de la apertura de Fiestas, generado en el momento (sin archivos de audio):
 * cascabeles de trineo + el estribillo de "Jingle Bells" (de 1857, dominio público) con sonido de cajita de música.
 * Los navegadores no dejan sonar nada hasta que la persona toca la pantalla: por eso `unlock()` se llama en el primer toque.
 */
const BPM = 168;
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

  function note(t, f, dur, vol) {
    [[f, "triangle", vol], [f * 2, "sine", vol * 0.35]].forEach(([fr, type, v]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.35, dur));
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + Math.max(0.4, dur) + 0.05);
    });
  }

  function bell(t, vol) {
    // cascabel: ruido filtrado agudo, muy cortito
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 6500 + Math.random() * 1500;
    f.Q.value = 5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    s.connect(f).connect(g).connect(master);
    s.start(t);
  }

  function begin() {
    if (started || stopped || !ctx || ctx.state !== "running") return;
    started = true;
    const t0 = ctx.currentTime + 0.1;
    // cascabeles de fondo: corcheas con acentos
    const total = MELODY.reduce((a, [, d]) => a + d, 0) * BEAT;
    for (let i = 0; i * BEAT * 0.5 < total + 1; i++) bell(t0 + i * BEAT * 0.5, i % 2 === 0 ? 0.07 : 0.04);
    // melodía
    let t = t0 + 0.4;
    MELODY.forEach(([n, d]) => {
      note(t, hz(n + 12), d * BEAT, 0.16);
      t += d * BEAT;
    });
    // acorde final suave
    [0, 4, 7].forEach((n) => note(t, hz(n + 12), 1.4, 0.1));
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
