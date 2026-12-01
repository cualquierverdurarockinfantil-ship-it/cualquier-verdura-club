import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { PieceShape, lightPoints, STAR_DOTS } from "@/components/cv/games/arbol/treeGeometry";
import { FIESTAS_VEG } from "@/lib/fiestas";
import { createIntroSound } from "./fiestasSound";

/**
 * Entrada del tema Fiestas: se arma el arbolito y se llena de adornos y verduras.
 * Se ve SOLO LA PRIMERA VEZ que alguien entra con el tema activo (queda anotado en el aparato).
 * Para volver a verla: agregar ?intro=1 a la dirección.
 */
const KEY = "cv-fiestas-intro-v1";
const O = "/assets/fiestas/orn/";
const AUTO_CLOSE_MS = 12000;

const ORNAMENTS = [
  [172, 150, "esfera-roja"], [228, 178, "esfera-dorada"], [150, 246, "esfera-celeste"], [250, 262, "esfera-roja"],
  [196, 214, "estrella"], [118, 352, "esfera-dorada"], [210, 330, "esfera-celeste"], [284, 372, "esfera-roja"], [160, 400, "campana"],
];
// las verduras también se acomodan en el árbol, como los adornos: [x, y, verdura, tamaño]
const VEGS = [
  [205, 112, "tomate", 40], [200, 268, "berenjena", 50], [130, 292, "brocoli", 50], [272, 302, "zanahoria", 52],
  [170, 360, "cebolla", 48], [256, 328, "choclo", 50], [240, 408, "calabaza", 50], [108, 396, "rabanito", 52],
];
// estrellitas de fondo que van apareciendo [x, y, tamaño, demora]
const SKY = Array.from({ length: 34 }, (_, i) => [
  (i * 163 + 40) % 560,
  10 + ((i * 97) % 300),
  0.8 + (i % 3) * 0.45,
  0.4 + i * 0.22,
]);
// estrellas fugaces [x, y, demora]
const SHOOTING = [[80, 40, 1.4], [330, 60, 3.0], [200, 20, 4.6], [420, 110, 6.3], [60, 120, 8.0], [300, 30, 9.6]];
const GIFTS = [
  [118, 468, "regalo", 46], [286, 470, "regalo-azul", 50], [330, 474, "regalo-dorado", 40],
];

function shouldShow() {
  try {
    if (new URLSearchParams(window.location.search).get("intro") === "1") return true;
    return !window.localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export default function FiestasIntro() {
  const [open, setOpen] = useState(() => (typeof window === "undefined" ? false : shouldShow()));
  const sound = useRef(null);
  const [muted, setMuted] = useState(() => {
    try {
      return window.localStorage.getItem("cv-fiestas-sound") === "off";
    } catch {
      return false;
    }
  });
  const [needTap, setNeedTap] = useState(false);

  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    sound.current?.setMuted(m);
    try {
      window.localStorage.setItem("cv-fiestas-sound", m ? "off" : "on");
    } catch {
      /* nada */
    }
  };

  const close = () => {
    sound.current?.stop();
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      /* sin almacenamiento: se verá otra vez, no pasa nada */
    }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(close, AUTO_CLOSE_MS);
    // música: intenta sonar sola; si el navegador no deja, arranca con el primer toque
    const snd = createIntroSound();
    sound.current = snd;
    snd.setMuted(muted);
    snd.start().then(() => setNeedTap(!snd.isPlaying()));
    const unlock = () => {
      snd.unlock().then(() => setNeedTap(!snd.isPlaying()));
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(t);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      snd.stop();
    };
  }, [open]);

  const drop = (delay, y = -90) => ({
    initial: { y, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    transition: { delay, type: "spring", stiffness: 160, damping: 13 },
  });
  const pop = (delay) => ({
    initial: { scale: 0, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { delay, type: "spring", stiffness: 340, damping: 12 },
  });
  const box = { transformBox: "fill-box", transformOrigin: "center" };
  const bulbs = lightPoints();

  const node = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 flex flex-col items-center justify-center"
          style={{ zIndex: 120, background: "linear-gradient(#0b2545, #12385e 62%, #14532d)", WebkitUserSelect: "none", userSelect: "none" }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
        >
          <button
            onClick={close}
            className="absolute right-3 top-3 font-bangers tracking-wider text-lg rounded-full"
            style={{ background: "#fffbeb", border: "2px solid #1a1a1a", padding: "2px 14px", zIndex: 2 }}
          >
            Saltar ▸
          </button>

          <button
            onClick={toggleMute}
            className="absolute left-3 top-3 font-bangers tracking-wider text-lg rounded-full"
            style={{ background: "#fffbeb", border: "2px solid #1a1a1a", padding: "2px 14px", zIndex: 2 }}
            aria-label={muted ? "Activar sonido" : "Silenciar"}
          >
            {muted ? "🔇" : "🔊"}
          </button>
          {needTap && !muted && (
            <p className="absolute left-0 right-0 top-14 text-center font-fredoka text-sm" style={{ color: "#fef9c3", zIndex: 2 }}>
              Tocá la pantalla para escuchar la música 🎵
            </p>
          )}

          <motion.p
            className="font-bangers text-center px-4"
            style={{ fontSize: "min(13vw, 64px)", lineHeight: 1.05, color: "#fffbeb", WebkitTextStroke: "3px #1a1a1a", paintOrder: "stroke fill", textShadow: "4px 4px 0 #dc2626" }}
            initial={{ scale: 0.4, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ delay: 6.2, type: "spring", stiffness: 220, damping: 12 }}
          >
            ¡Felices fiestas!
          </motion.p>

          <svg viewBox="0 0 560 520" style={{ width: "min(100vw, 620px)", maxHeight: "66vh" }}>
            {STAR_DOTS.map(([x, y, r], i) => (
              <motion.circle key={i} cx={x * 1.4} cy={y * 1.1} r={r * 1.5} fill="#fde68a" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.4, 1] }} transition={{ delay: 0.2 + i * 0.1, duration: 2.4, repeat: Infinity }} />
            ))}
            {SKY.map(([x, y, r, d], i) => (
              <motion.circle key={`s${i}`} cx={x} cy={y} r={r} fill="#fef9c3" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.3, 1] }} transition={{ delay: d, duration: 2.2 + (i % 4) * 0.4, repeat: Infinity, repeatDelay: (i % 3) * 0.3 }} />
            ))}
            {SHOOTING.map(([x, y, d], i) => (
              <motion.g key={`f${i}`} initial={{ x, y, opacity: 0 }} animate={{ x: x + 150, y: y + 82, opacity: [0, 1, 0] }} transition={{ delay: d, duration: 0.9, ease: "easeIn" }}>
                <line x1="0" y1="0" x2="-40" y2="-22" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".7" />
                <line x1="0" y1="0" x2="-18" y2="-10" stroke="#fef9c3" strokeWidth="2.6" strokeLinecap="round" />
                <circle r="2.4" fill="#fff" />
              </motion.g>
            ))}

            {/* Papá Noel cruza el cielo en su trineo */}
            <motion.g
              initial={{ x: -170, y: 92, opacity: 1 }}
              animate={{ x: 740, y: [92, 70, 100, 66, 92] }}
              transition={{ x: { delay: 4.3, duration: 6.2, ease: "linear" }, y: { delay: 4.3, duration: 6.2, ease: "easeInOut" } }}
            >
              <g transform="scale(.85)">
                <image href={FIESTAS_VEG.zanahoria} x="52" y="-26" width="34" height="50" preserveAspectRatio="xMidYMid meet" />
                <image href={FIESTAS_VEG.rabanito} x="88" y="-24" width="34" height="48" preserveAspectRatio="xMidYMid meet" />
                <path d="M40 18 L120 6" stroke="#fef9c3" strokeWidth="2" fill="none" />
                <path d="M-34 14 L34 14 L28 34 L-28 34 Z" fill="#dc2626" stroke="#1a1a1a" strokeWidth="3" strokeLinejoin="round" />
                <path d="M-40 40 Q-46 30 -38 28 L34 40" stroke="#facc15" strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d="M-32 41 L32 41" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
                <image href={FIESTAS_VEG.berenjena} x="-22" y="-34" width="48" height="52" preserveAspectRatio="xMidYMid meet" />
                {[-60, -78, -96].map((dx, i) => (
                  <circle key={dx} cx={dx} cy={26 + i * 4} r={3 - i * 0.6} fill="#fde047" opacity={0.8 - i * 0.2} />
                ))}
              </g>
            </motion.g>

            <motion.circle cx="500" cy="44" r="20" fill="#fef9c3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} />
            <motion.ellipse cx="280" cy="498" rx="270" ry="22" fill="#166534" stroke="#1a1a1a" strokeWidth="3.4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} />

            {/* el árbol se arma pieza por pieza */}
            <g transform="translate(80 0)">
              <motion.g {...drop(0.5)} style={box}><PieceShape k="trunk" /></motion.g>
              <motion.g {...drop(1.0)} style={box}><PieceShape k="t3" /></motion.g>
              <motion.g {...drop(1.5)} style={box}><PieceShape k="t2" /></motion.g>
              <motion.g {...drop(2.0)} style={box}><PieceShape k="t1" /></motion.g>
              <motion.g {...drop(0.4, -120)} style={box}><PieceShape k="pot-roja" /></motion.g>
              <motion.g {...pop(2.6)} style={box}>
                <PieceShape k="top-star" />
              </motion.g>

              {/* luces */}
              {bulbs.map((p) => (
                <motion.g key={p.i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.1 + p.i * 0.05 }}>
                  <circle cx={p.x} cy={p.y} r="10" fill={p.c} opacity=".28" />
                  <ellipse cx={p.x} cy={p.y} rx="4.4" ry="6" fill={p.c} stroke="#1a1a1a" strokeWidth="1.6">
                    <animate attributeName="opacity" values="1;.35;1" dur="1.8s" begin={`${-(p.i % 4) * 0.45}s`} repeatCount="indefinite" />
                  </ellipse>
                </motion.g>
              ))}

              {/* adornos */}
              {ORNAMENTS.map(([x, y, n], i) => (
                <motion.image key={i} href={`${O}${n}.svg`} x={x - 17} y={y - 17} width="34" height="34" {...pop(3.5 + i * 0.12)} style={box} />
              ))}
              {/* verduras como stickers del árbol */}
              {VEGS.map(([x, y, n, sz], i) => (
                <motion.image key={n} href={FIESTAS_VEG[n]} x={x - sz / 2} y={y - sz / 2} width={sz} height={sz} preserveAspectRatio="xMidYMid meet" {...pop(3.7 + i * 0.2)} style={box} />
              ))}
              {/* regalos al pie */}
              {GIFTS.map(([x, y, n, s], i) => (
                <motion.image key={n} href={`${O}${n}.svg`} x={x - s / 2} y={y - s / 2 - 6} width={s} height={s} {...pop(5.4 + i * 0.18)} style={box} />
              ))}
            </g>

          </svg>

          <motion.button
            onClick={close}
            className="btn-cv-primary text-xl px-10 py-3 mt-2"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 7 }}
          >
            Entrar al Club 🎄
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
  return createPortal(node, document.body);
}
