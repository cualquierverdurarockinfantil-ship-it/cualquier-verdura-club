import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { PieceShape, lightPoints, STAR_DOTS } from "@/components/cv/games/arbol/treeGeometry";
import { FIESTAS_VEG } from "@/lib/fiestas";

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

  const close = () => {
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
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(t);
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
