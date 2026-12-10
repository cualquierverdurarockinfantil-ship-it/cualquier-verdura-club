import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FIESTAS_VEG, FIESTAS_KIDS } from "@/lib/fiestas";
import { renderToStaticMarkup } from "react-dom/server";
import { W, H, TIERS, PIECES, BUILD_TABS, TreeParts, TierShape, PieceShape, BACKGROUNDS, BULB_COLORS, LIGHT_SETS, LIGHT_AMOUNTS, lightPoints, STAR_DOTS, inTree } from "./treeGeometry";

/**
 * ARMÁ TU ARBOLITO (taller, sin tiempo ni puntaje)
 * 1) Armalo: arrastrá las piezas (maceta, tronco, tres pisos con el color y la forma que quieras). Sin adornos: eso viene después.
 * 2) Decorá: adornos, regalos, stickers del Club y hasta fotos propias (se quedan en el celular, no se suben a ningún lado).
 * 3) Postal: descargá una imagen de "¡Felices fiestas!" con tu arbolito.
 */

const O = "/assets/fiestas/orn/";
const TABS = [
  {
    id: "adornos",
    label: "Adornos",
    items: ["esfera-roja", "esfera-dorada", "esfera-celeste", "esfera-violeta", "esfera-verde", "esfera-plata", "esfera-rosa", "cascabel", "estrella", "estrella-chica", "campana", "baston", "caramelo", "lazo", "galleta", "pinia", "acebo"].map((n) => ({
      id: n,
      src: `${O}${n}.svg`,
      size: n.startsWith("esfera") || n === "cascabel" ? 38 : 44,
      spawn: "tree",
    })),
  },
  {
    id: "nieve",
    label: "Nieve y luces",
    items: [
      ...["copo", "copo2"].map((n) => ({ id: n, src: `${O}${n}.svg`, size: 40, spawn: "free" })),
      ...["guirnalda-roja", "guirnalda-dorada", "guirnalda-nieve", "luces-colores", "luces-calidas"].map((n) => ({ id: n, src: `${O}${n}.svg`, size: 120, spawn: "tree" })),
      ...["arbolito-nieve", "muneco-nieve", "luna-fiestas"].map((n) => ({ id: n, src: `${O}${n}.svg`, size: 60, spawn: "free" })),
    ],
  },
  {
    id: "regalos",
    label: "Regalos y más",
    items: [
      { id: "regalo", src: `${O}regalo.svg`, size: 54, spawn: "floor" },
      { id: "regalo-azul", src: `${O}regalo-azul.svg`, size: 54, spawn: "floor" },
      { id: "regalo-dorado", src: `${O}regalo-dorado.svg`, size: 54, spawn: "floor" },
      { id: "pan-dulce", src: `${O}pan-dulce.svg`, size: 52, spawn: "floor" },
      { id: "gorro", src: `${O}gorro.svg`, size: 50, spawn: "free" },
      { id: "media", src: `${O}media.svg`, size: 50, spawn: "free" },
      { id: "taza", src: `${O}taza.svg`, size: 46, spawn: "floor" },
      { id: "bufanda", src: `${O}bufanda.svg`, size: 54, spawn: "free" },
      { id: "corona", src: `${O}corona.svg`, size: 60, spawn: "free" },
      { id: "vela", src: `${O}vela.svg`, size: 46, spawn: "floor" },
      { id: "reno", src: `${O}reno.svg`, size: 70, spawn: "free" },
      { id: "trineo", src: `${O}trineo.svg`, size: 96, spawn: "free" },
    ],
  },
  {
    id: "club",
    label: "Club Verdura",
    items: [
      ...Object.entries(FIESTAS_VEG).map(([id, src]) => ({ id, src, size: 66, spawn: "free" })),
      ...Object.entries(FIESTAS_KIDS).map(([id, src]) => ({ id, src, size: 80, spawn: "free" })),
    ],
  },
];

const rnd = (a, b) => a + Math.random() * (b - a);

function spawnPoint(kind) {
  if (kind === "tree") {
    for (let i = 0; i < 40; i++) {
      const x = rnd(110, 290);
      const y = rnd(90, 410);
      if (inTree(x, y)) return [x, y];
    }
    return [200, 300];
  }
  if (kind === "floor") return [rnd(80, 320), rnd(452, 470)];
  return [rnd(110, 290), rnd(180, 330)];
}

function loadImg(src) {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

/* ---------------- postal (canvas 1080 x 1350) ---------------- */
function drawBow(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineJoin = "round";
  g.lineWidth = 5;
  g.strokeStyle = "#1a1a1a";
  g.fillStyle = "#dc2626";
  [-1, 1].forEach((d) => {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(d * 34, -34, d * 70, -26, d * 62, 2);
    g.bezierCurveTo(d * 56, 26, d * 22, 20, 0, 0);
    g.fill();
    g.stroke();
  });
  g.fillStyle = "#b91c1c";
  [-1, 1].forEach((d) => {
    g.beginPath();
    g.moveTo(d * 4, 6);
    g.lineTo(d * 26, 46);
    g.lineTo(d * 12, 42);
    g.lineTo(d * 4, 50);
    g.lineTo(d * -2, 12);
    g.closePath();
    g.fill();
    g.stroke();
  });
  g.fillStyle = "#facc15";
  g.beginPath();
  g.arc(0, 0, 13, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.restore();
}

function drawBulb(g, x, y, color, halo = true) {
  g.save();
  if (halo) {
    g.globalAlpha = 0.28;
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, 22, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = color;
  g.strokeStyle = "#1a1a1a";
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(x, y, 9, 12, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = "rgba(255,255,255,.75)";
  g.beginPath();
  g.ellipse(x - 3, y - 4, 2.4, 4, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

async function buildPostal({ built, items, lights, bg, msg, to, from }) {
  const cw = 1080;
  const ch = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const g = canvas.getContext("2d");
  try {
    await Promise.all([document.fonts.load("110px Bangers"), document.fonts.load("40px Fredoka")]);
  } catch {
    /* fuentes de respaldo */
  }

  const k = 1.85;
  const ox = (cw - W * k) / 2;
  const oy = 118;

  const grad = g.createLinearGradient(0, 0, 0, ch);
  grad.addColorStop(0, bg.sky[0]);
  grad.addColorStop(0.65, bg.sky[1]);
  grad.addColorStop(1, bg.sky[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, cw, ch);

  if (bg.stars) {
    g.fillStyle = "#fde68a";
    STAR_DOTS.forEach(([x, y, r]) => {
      g.beginPath();
      g.arc(ox + x * k, oy + y * k, r * 2.4, 0, Math.PI * 2);
      g.fill();
    });
  }
  if (bg.moon) {
    g.fillStyle = "#fef9c3";
    g.beginPath();
    g.arc(ox + 338 * k, oy + 50 * k, 30, 0, Math.PI * 2);
    g.fill();
  }

  // piso del escenario (detrás del cartel)
  g.save();
  g.translate(ox, oy);
  g.scale(k, k);
  g.lineJoin = "round";
  g.lineWidth = 3.4;
  g.strokeStyle = "#1a1a1a";
  // piso
  g.fillStyle = bg.floor;
  g.beginPath();
  g.ellipse(200, 484, 200, 22, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (bg.rug) {
    g.fillStyle = bg.rug;
    g.beginPath();
    g.ellipse(200, 486, 120, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  g.restore();

  // cinta con el saludo
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const title = "¡Felices fiestas!";
  g.fillStyle = "#dc2626";
  g.strokeStyle = "#1a1a1a";
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(80, 72, cw - 160, 138, 30);
  g.fill();
  g.stroke();
  g.strokeStyle = "#facc15";
  g.lineWidth = 4;
  g.setLineDash([2, 12]);
  g.lineCap = "round";
  g.beginPath();
  g.roundRect(96, 88, cw - 192, 106, 20);
  g.stroke();
  g.setLineDash([]);
  g.font = "96px Bangers, Impact, sans-serif";
  g.lineJoin = "round";
  g.lineWidth = 12;
  g.strokeStyle = "#1a1a1a";
  g.strokeText(title, 430, 168);
  g.fillStyle = "#fffbeb";
  g.fillText(title, 430, 168);
  // el tomate de Cualquier Verdura con gorro de Papá Noel, como firma sutil
  const tom = await loadImg("/assets/fiestas/tomate.webp");
  if (tom) {
    const th = 158;
    const tw = th * (tom.width / tom.height);
    g.save();
    g.translate(912, 158);
    g.rotate(0.12);
    g.drawImage(tom, -tw / 2, -th / 2, tw, th);
    g.restore();
  }

  // cartel de texto: "para" arriba a la izquierda (ladeado), mensaje grande al centro, "de" abajo a la derecha (ladeado)
  {
    const px = 70;
    const pw = cw - 140;
    const py = 1052;
    const ph = 240;
    // fondo con marco (como la cinta del título)
    g.save();
    g.fillStyle = "#7f1d1d";
    g.strokeStyle = "#1a1a1a";
    g.lineWidth = 7;
    g.beginPath();
    g.roundRect(px, py, pw, ph, 30);
    g.fill();
    g.stroke();
    g.strokeStyle = "#facc15";
    g.lineWidth = 4;
    g.setLineDash([2, 12]);
    g.lineCap = "round";
    g.beginPath();
    g.roundRect(px + 14, py + 14, pw - 28, ph - 28, 20);
    g.stroke();
    g.restore();

    // texto ladeado, todo en la misma línea, anclado a una esquina
    const tilted = (text, x, y, angle, align, fontFn, color, maxW) => {
      g.save();
      g.textAlign = align;
      let fs = fontFn.max;
      g.font = fontFn.f(fs);
      while (g.measureText(text).width > maxW && fs > 36) {
        fs -= 4;
        g.font = fontFn.f(fs);
      }
      g.lineJoin = "round";
      g.lineWidth = 11;
      g.strokeStyle = "#1a1a1a";
      g.translate(x, y);
      g.rotate(angle);
      g.strokeText(text, 0, 0);
      g.fillStyle = color;
      g.fillText(text, 0, 0);
      g.restore();
    };
    const msgText = msg || "Que la pasen en familia, con la mesa llena 🎄";
    // mensaje: lo más grande que entre en hasta 2 renglones
    let size = 66;
    let mlines = [];
    for (; size >= 40; size -= 4) {
      g.font = `${size}px Fredoka, Arial, sans-serif`;
      const words = msgText.split(/\s+/);
      mlines = [];
      let cur = "";
      words.forEach((w) => {
        const t = cur ? `${cur} ${w}` : w;
        if (g.measureText(t).width > pw - 120 && cur) {
          mlines.push(cur);
          cur = w;
        } else cur = t;
      });
      mlines.push(cur);
      if (mlines.length <= 2) break;
    }
    mlines = mlines.slice(0, 2);
    g.textAlign = "center";
    g.font = `600 ${size}px Fredoka, Arial, sans-serif`;
    g.lineJoin = "round";
    g.lineWidth = 8;
    g.strokeStyle = "rgba(0,0,0,.6)";
    g.fillStyle = "#fffbeb";
    const mid = py + 106;
    const y0 = mid - ((mlines.length - 1) * (size + 4)) / 2;
    mlines.forEach((ln, i) => {
      g.strokeText(ln, cw / 2, y0 + i * (size + 4));
      g.fillText(ln, cw / 2, y0 + i * (size + 4));
    });
    if (to) tilted(to, px + 34, py + 30, -0.09, "left", { max: 96, f: (n) => `${n}px Bangers, Impact, sans-serif` }, "#facc15", 470);
    if (from) tilted(from, px + pw - 34, py + ph - 4, 0.04, "right", { max: 80, f: (n) => `${n}px Bangers, Impact, sans-serif` }, "#fecaca", 620);
  }

  // el árbol y lo que le pusiste, siempre al frente de cartel y cinta
  g.save();
  g.translate(ox, oy);
  g.scale(k, k);
  g.lineJoin = "round";
  g.lineWidth = 3.4;
  g.strokeStyle = "#1a1a1a";
  // árbol armado (el mismo dibujo SVG del taller)
  try {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}">${renderToStaticMarkup(<TreeParts built={built} />)}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = url;
    });
    g.drawImage(img, 0, 0, W, H);
    URL.revokeObjectURL(url);
  } catch {
    /* sin árbol: no debería pasar */
  }
  if (lights) {
    lightPoints(lights.set, lights.amount).forEach((p) => drawBulb(g, p.x, p.y, p.c, true));
  }
  // adornos, regalos y stickers puestos
  const srcs = [...new Set(items.map((i) => i.src))];
  const imgs = {};
  await Promise.all(srcs.map(async (s) => (imgs[s] = await loadImg(s))));
  items.forEach((it) => {
    const im = imgs[it.src];
    if (!im) return;
    const r = Math.min(it.s / im.width, it.s / im.height);
    const w = im.width * r;
    const h = im.height * r;
    g.save();
    g.translate(it.x, it.y);
    g.rotate((it.rot * Math.PI) / 180);
    if (it.flip) g.scale(-1, 1);
    g.drawImage(im, -w / 2, -h / 2, w, h);
    g.restore();
  });
  g.restore();

  // marco navideño
  const band = 46;
  g.save();
  g.fillStyle = "#14532d";
  g.beginPath();
  g.rect(0, 0, cw, ch);
  g.rect(band, band, cw - 2 * band, ch - 2 * band);
  g.fill("evenodd");
  g.strokeStyle = "#dc2626";
  g.lineWidth = 8;
  g.strokeRect(band, band, cw - 2 * band, ch - 2 * band);
  g.strokeStyle = "#1a1a1a";
  g.lineWidth = 5;
  g.strokeRect(2.5, 2.5, cw - 5, ch - 5);
  g.restore();
  const mid = band / 2;
  let n = 0;
  for (let x = 100; x <= cw - 100; x += 62) {
    drawBulb(g, x, mid, BULB_COLORS[n % BULB_COLORS.length]);
    drawBulb(g, x + 31, ch - mid, BULB_COLORS[(n + 3) % BULB_COLORS.length]);
    n++;
  }
  for (let y = 100; y <= ch - 100; y += 62) {
    drawBulb(g, mid, y, BULB_COLORS[(n + 1) % BULB_COLORS.length]);
    drawBulb(g, cw - mid, y + 31, BULB_COLORS[(n + 4) % BULB_COLORS.length]);
    n++;
  }
  [[58, 58], [cw - 58, 58], [58, ch - 58], [cw - 58, ch - 58]].forEach(([x, y]) => drawBow(g, x, y, 0.62));

  return canvas.toDataURL("image/png");
}

/* ---------------- fotos propias: esfera con tu foto (todo en el aparato) ---------------- */
const CROP = 240;

async function readImage(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    const im = await loadImg(url);
    URL.revokeObjectURL(url);
    return im;
  }
}

function drawCrop(g, img, size, zoom, ox, oy) {
  const w = img.width;
  const h = img.height;
  const base = size / Math.min(w, h);
  const sc = base * zoom;
  g.drawImage(img, size / 2 - (w * sc) / 2 + ox, size / 2 - (h * sc) / 2 + oy, w * sc, h * sc);
}

function makeOrnament(img, zoom, ox, oy) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  const r = 104;
  const cx = 128;
  const cy = 146;
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.clip();
  g.translate(cx - r, cy - r);
  const k = (2 * r) / CROP;
  g.scale(k, k);
  drawCrop(g, img, CROP, zoom, ox, oy);
  g.restore();
  g.lineWidth = 10;
  g.strokeStyle = "#facc15";
  g.beginPath();
  g.arc(cx, cy, r + 2, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 4;
  g.strokeStyle = "#1a1a1a";
  g.beginPath();
  g.arc(cx, cy, r + 8, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, r - 3, 0, Math.PI * 2);
  g.stroke();
  // capuchón dorado + hilito
  g.fillStyle = "#facc15";
  g.beginPath();
  g.roundRect(104, 18, 48, 30, 6);
  g.fill();
  g.stroke();
  g.lineWidth = 5;
  g.beginPath();
  g.arc(128, 14, 12, Math.PI, 0);
  g.stroke();
  return c.toDataURL("image/png");
}

function CropModal({ img, onCancel, onDone }) {
  const cvs = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const dr = useRef(null);

  useEffect(() => {
    const c = cvs.current;
    if (!c) return;
    const g = c.getContext("2d");
    g.clearRect(0, 0, CROP, CROP);
    g.fillStyle = "#e5e7eb";
    g.fillRect(0, 0, CROP, CROP);
    drawCrop(g, img, CROP, zoom, off.x, off.y);
    // oscurece afuera del círculo
    g.save();
    g.fillStyle = "rgba(0,0,0,.55)";
    g.beginPath();
    g.rect(0, 0, CROP, CROP);
    g.arc(CROP / 2, CROP / 2, 100, 0, Math.PI * 2, true);
    g.fill("evenodd");
    g.restore();
    g.strokeStyle = "#facc15";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(CROP / 2, CROP / 2, 100, 0, Math.PI * 2);
    g.stroke();
  }, [img, zoom, off]);

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4" style={{ zIndex: 90, background: "rgba(0,0,0,.6)" }}>
      <div className="card-cv p-4 text-center" style={{ background: "#fffbeb", maxWidth: 320, width: "100%" }}>
        <p className="font-bangers text-2xl tracking-wide mb-1">Encuadrá tu foto</p>
        <p className="font-fredoka text-sm text-gray-600 mb-2">Arrastrala para moverla y usá el control para acercar. Tu foto se queda solo en tu celular: nosotros no la guardamos ni la vemos.</p>
        <canvas
          ref={cvs}
          width={CROP}
          height={CROP}
          className="mx-auto rounded-xl"
          style={{ width: CROP, height: CROP, touchAction: "none", cursor: "grab", border: "3px solid #1a1a1a", maxWidth: "100%" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            dr.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y };
          }}
          onPointerMove={(e) => {
            if (!dr.current) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const f = CROP / rect.width;
            setOff({ x: dr.current.ox + (e.clientX - dr.current.x) * f, y: dr.current.oy + (e.clientY - dr.current.y) * f });
          }}
          onPointerUp={() => (dr.current = null)}
          onPointerCancel={() => (dr.current = null)}
        />
        <input type="range" min="1" max="3" step="0.02" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full mt-3" aria-label="Acercar" />
        <div className="flex gap-2 mt-3">
          <button onClick={onCancel} className="flex-1 font-bangers tracking-wide text-lg rounded-full py-2" style={{ border: "3px solid #1a1a1a", background: "#fff" }}>
            Cancelar
          </button>
          <button onClick={() => onDone(makeOrnament(img, zoom, off.x, off.y))} className="flex-1 btn-cv-primary text-lg py-2">
            ¡Listo!
          </button>
        </div>
      </div>
    </div>
  );
}

/** fila que se desliza arrastrando los stickers (sin barras). onDragOut: arrastrar hacia arriba/abajo saca la pieza. */
function Strip({ children, onDragOut, height, className = "", style }) {
  const ref = useRef(null);
  const st = useRef(null);
  const moved = useRef(false);
  const down = (e) => {
    const t = e.target.closest?.("[data-k]");
    st.current = { x: e.clientX, y: e.clientY, sl: ref.current.scrollLeft, k: t?.dataset.k, mode: null, id: e.pointerId, type: e.pointerType };
    moved.current = false;
  };
  const move = (e) => {
    const s = st.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.mode) {
      if (Math.hypot(dx, dy) < 7) return;
      if (onDragOut && s.k && Math.abs(dy) > Math.abs(dx)) {
        st.current = null;
        onDragOut(e, s.k);
        return;
      }
      s.mode = "scroll";
      moved.current = true;
      if (s.type !== "touch") ref.current.setPointerCapture?.(e.pointerId);
    }
    if (s.type !== "touch") ref.current.scrollLeft = s.sl - dx;
  };
  const up = () => {
    st.current = null;
    setTimeout(() => (moved.current = false), 0);
  };
  return (
    <div
      ref={ref}
      className={`fi-noscroll flex items-center gap-2 ${className}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={(e) => {
        if (moved.current) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      style={{ height, overflowX: "auto", overflowY: "hidden", touchAction: "pan-x", userSelect: "none", WebkitUserSelect: "none", ...style }}
    >
      {children}
    </div>
  );
}

/* ---------------- el taller ---------------- */
/* Video a pantalla completa: play/pausa, barra de progreso y cruz para cerrar */
function VideoModal({ src, onClose }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      if (v.ended) v.currentTime = 0;
      v.play();
    } else v.pause();
  };
  const fmt = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
  return createPortal(
    <div className="fixed inset-0 flex flex-col" style={{ zIndex: 100, background: "#000" }}>
      <video
        ref={ref}
        src={src}
        autoPlay
        muted
        playsInline
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        style={{ flex: 1, minHeight: 0, width: "100%", objectFit: "contain", background: "#000" }}
      />
      <button
        onClick={onClose}
        aria-label="Cerrar video"
        className="font-bangers"
        style={{ position: "absolute", top: "calc(env(safe-area-inset-top, 0px) + 12px)", right: 12, width: 46, height: 46, borderRadius: 23, background: "#fff", border: "3px solid #1a1a1a", fontSize: 22, lineHeight: 1, cursor: "pointer" }}
      >
        ✕
      </button>
      <div className="flex items-center gap-3 px-4" style={{ paddingTop: 10, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 14px)", background: "rgba(0,0,0,.85)" }}>
        <button onClick={toggle} aria-label={playing ? "Pausa" : "Reproducir"} style={{ width: 46, height: 46, borderRadius: 23, background: "#facc15", border: "3px solid #1a1a1a", fontSize: 20, flexShrink: 0, cursor: "pointer" }}>
          {playing ? "⏸" : "▶"}
        </button>
        <input
          type="range"
          min="0"
          max={dur || 1}
          step="0.05"
          value={t}
          onChange={(e) => {
            const v = ref.current;
            if (v) v.currentTime = Number(e.target.value);
            setT(Number(e.target.value));
          }}
          aria-label="Progreso del video"
          className="flex-1"
        />
        <span className="font-fredoka text-white text-sm" style={{ minWidth: 76, textAlign: "right" }}>
          {fmt(t)} / {fmt(dur)}
        </span>
      </div>
    </div>,
    document.body
  );
}

export default function ArmaTuArbol() {
  const [phase, setPhase] = useState("intro"); // intro | work
  const [step, setStep] = useState("build"); // build | decor
  const [built, setBuilt] = useState({});
  const [items, setItems] = useState([]); // {uid, src, x, y, s, rot}
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("adornos");
  const [dmode, setDmode] = useState("adornos"); // adornos | luces | fondo
  const [lightMode, setLightMode] = useState(1); // 0 apagadas, 1.. = LIGHT_SETS
  const [lightAmt, setLightAmt] = useState(0);
  const lights = lightMode ? { set: LIGHT_SETS[lightMode - 1].id, amount: lightAmt } : null;
  const [bgId, setBgId] = useState("noche");
  const [photos, setPhotos] = useState([]);
  const [cropImg, setCropImg] = useState(null);
  const [drag, setDrag] = useState(null);
  const [postal, setPostal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [askPostal, setAskPostal] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [pName, setPName] = useState("");
  const [pMsg, setPMsg] = useState("");
  const [pFrom, setPFrom] = useState("");
  const [buildTab, setBuildTab] = useState("pot");

  const areaRef = useRef(null);
  const svgRef = useRef(null);
  const fileRef = useRef(null);
  const [area, setArea] = useState({ w: 320, h: 400 });
  const dragRef = useRef(null);
  const itemDrag = useRef(null);
  const uidRef = useRef(1);
  const builtRef = useRef({});
  builtRef.current = built;

  const findSticker = (key) => {
    const id = key.slice(3);
    for (const t of TABS) {
      const f = t.items.find((i) => i.id === id);
      if (f) return f;
    }
    const p = photos.find((x) => x.id === id);
    return p ? { id, src: p.src, size: 58, spawn: "free" } : null;
  };
  const findRef = useRef(findSticker);
  findRef.current = findSticker;

  const bg = BACKGROUNDS.find((b) => b.id === bgId) || BACKGROUNDS[0];
  const complete = !!(built.pot && built.trunk && ["t3", "t2", "t1"].every((t) => built.tiers?.[t]));

  useEffect(() => {
    if (phase !== "work") return undefined;
    const el = areaRef.current;
    if (!el) return undefined;
    const measure = () => setArea({ w: el.clientWidth - 24, h: el.clientHeight - 8 });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [phase]);

  useEffect(() => {
    if (phase !== "work") return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  const toUnits = useCallback((clientX, clientY) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return null;
    return [((clientX - r.left) / r.width) * W, ((clientY - r.top) / r.height) * H, r.width];
  }, []);

  /* ----- armar: arrastrar piezas de la bandeja ----- */
  const pieceDown = (e, key) => {
    e.preventDefault();
    const d = { key, x: e.clientX, y: e.clientY };
    dragRef.current = d;
    setDrag(d);
  };
  useEffect(() => {
    if (!drag) return undefined;
    const move = (e) => {
      const d = { ...dragRef.current, x: e.clientX, y: e.clientY };
      dragRef.current = d;
      setDrag(d);
    };
    const up = (e) => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      const u = toUnits(e.clientX, e.clientY);
      if (d.key.startsWith("st:")) {
        const it = findRef.current(d.key);
        if (u && it && u[0] > 0 && u[0] < W && u[1] > 0 && u[1] < H) addItem(it, [u[0], u[1]]);
        return;
      }
      const piece = PIECES.find((p) => p.key === d.key);
      if (!u || !piece) return;
      if (piece.slot === "tier") {
        const [x, y] = u;
        if (Math.abs(x - 200) > 150 || y < 40 || y > 450) return;
        const t = y < 165 ? "t1" : y < 265 ? "t2" : "t3";
        setBuilt((b) => ({ ...b, tiers: { ...(b.tiers || {}), [t]: { color: "medio", style: "onda", ...(b.tiers?.[t] || {}), [piece.kind]: piece.value } } }));
        return;
      }
      const dist = Math.hypot(u[0] - piece.c[0], u[1] - piece.c[1]);
      if (dist <= 80) setBuilt((b) => ({ ...b, [piece.slot]: piece.key }));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [drag === null, toUnits]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ----- decorar ----- */
  const addItem = (it, at) => {
    const [x, y] = at || spawnPoint(it.spawn);
    const uid = uidRef.current++;
    setItems((a) => [...a, { uid, src: it.src, x, y, s: it.size, rot: 0, flip: false }]);
    setSelected(uid);
  };
  const upd = (uid, fn) => setItems((a) => a.map((i) => (i.uid === uid ? { ...i, ...fn(i) } : i)));
  const sel = items.find((i) => i.uid === selected);

  const ptrs = useRef(new Map());
  const pinch = useRef(null);
  const bgTap = useRef(null);
  const trackDown = (e) => {
    ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.current.size === 2 && sel) {
      const [a, b] = [...ptrs.current.values()];
      pinch.current = { uid: sel.uid, d0: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, a0: Math.atan2(b[1] - a[1], b[0] - a[0]), s0: sel.s, r0: sel.rot };
      itemDrag.current = null;
      bgTap.current = null;
      return true;
    }
    return false;
  };
  const itemDown = (e, uid) => {
    e.stopPropagation();
    if (trackDown(e)) return;
    const it = items.find((i) => i.uid === uid);
    const u = toUnits(e.clientX, e.clientY);
    if (!it || !u) return;
    svgRef.current?.setPointerCapture?.(e.pointerId);
    itemDrag.current = { mode: "move", uid, dx: it.x - u[0], dy: it.y - u[1] };
    setSelected(uid);
  };
  const handleDown = (e, mode) => {
    e.stopPropagation();
    if (trackDown(e) || !sel) return;
    svgRef.current?.setPointerCapture?.(e.pointerId);
    itemDrag.current = { mode, uid: sel.uid };
  };
  const bgDown = (e) => {
    if (trackDown(e)) return;
    bgTap.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const svgMove = (e) => {
    if (ptrs.current.has(e.pointerId)) ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    const pc = pinch.current;
    if (pc && ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      upd(pc.uid, () => ({ s: Math.max(24, Math.min(200, pc.s0 * (d / pc.d0))), rot: (((pc.r0 + ((ang - pc.a0) * 180) / Math.PI) % 360) + 360) % 360 }));
      return;
    }
    const d = itemDrag.current;
    if (!d) return;
    const u = toUnits(e.clientX, e.clientY);
    if (!u) return;
    if (d.mode === "move") {
      upd(d.uid, () => ({ x: Math.max(10, Math.min(W - 10, u[0] + d.dx)), y: Math.max(10, Math.min(H - 6, u[1] + d.dy)) }));
      return;
    }
    const it = items.find((i) => i.uid === d.uid);
    if (!it) return;
    const dx = u[0] - it.x;
    const dy = u[1] - it.y;
    if (d.mode === "scale") upd(d.uid, () => ({ s: Math.max(24, Math.min(200, Math.hypot(dx, dy) * Math.SQRT2)) }));
    else upd(d.uid, () => ({ rot: (((Math.atan2(dy, dx) * 180) / Math.PI + 45) % 360 + 360) % 360 }));
  };
  const svgUp = (e) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    itemDrag.current = null;
    const t = bgTap.current;
    if (t && t.id === e.pointerId && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8) setSelected(null);
    bgTap.current = null;
  };

  const pickPhoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const im = await readImage(f);
    if (im) setCropImg(im);
  };
  const photoDone = (src) => {
    setCropImg(null);
    const id = `foto-${uidRef.current++}`;
    setPhotos((p) => [...p, { id, src }]);
    setTab("fotos");
  };

  const makePostal = async () => {
    setBusy(true);
    try {
      setPostal(await buildPostal({ built, items, lights, bg, msg: pMsg.trim(), to: pName.trim(), from: pFrom.trim() }));
      setAskPostal(false);
    } finally {
      setBusy(false);
    }
  };
  const download = () => {
    if (!postal) return;
    const a = document.createElement("a");
    a.href = postal;
    const slug = pName.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
    a.download = `${slug || "mi-postal"}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setSaved(true);
    setTimeout(() => setSaved(false), 5000);
  };

  const reset = () => {
    setBuilt({});
    setItems([]);
    setSelected(null);
    setStep("build");
    setPostal(null);
  };

  /* ---------- intro ---------- */
  if (phase === "intro") {
    return (
      <div className="card-cv p-6 md:p-10 text-center max-w-xl mx-auto" style={{ background: "#16a34a15" }}>
        <motion.div className="text-7xl mb-3" animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 2.4, repeat: Infinity }}>
          🎄
        </motion.div>
        <h2 className="text-4xl font-bangers tracking-wider text-cv-dark mb-2">Armá tu Arbolito</h2>
        <p className="font-bangers text-2xl tracking-wide text-cv-green mb-2">Sin apuro, sin puntaje</p>
        <p className="font-fredoka text-gray-600 mb-4 leading-snug">
          Primero <strong>armás el árbol</strong>, pieza por pieza. Después lo <strong>decorás</strong> con adornos, regalos, stickers del Club
          y hasta <strong>fotos de tu familia</strong> (se quedan solo en tu celular: nosotros no las guardamos ni las vemos). Al final descargás tu postal de
          &quot;¡Felices fiestas!&quot;.
        </p>
        <div className="flex flex-col items-center gap-3">
          <button onClick={() => setPhase("work")} className="btn-cv-primary text-xl px-10 py-4">
            ¡A armar!
          </button>
          <button onClick={() => setShowVideo(true)} className="font-bangers tracking-wide text-xl rounded-full px-6 py-2" style={{ border: "3px solid #1a1a1a", background: "#fff", boxShadow: "2px 2px 0 #1a1a1a" }}>
            ▶ Mirá cómo se hace
          </button>
        </div>
        {showVideo && <VideoModal src="/assets/fiestas/como-armar-tu-arbolito.mp4" onClose={() => setShowVideo(false)} />}
      </div>
    );
  }

  /* ---------- taller (pantalla completa) ---------- */
  const badge = { background: "#fffbeb", color: "#1a1a1a", border: "2px solid #1a1a1a", padding: "2px 12px" };
  const stageW = Math.max(120, Math.min(area.w, area.h * (W / H), 460));
  const stageH = stageW * (H / W);
  const pxPerUnit = stageW / W;
  const bulbs = lights ? lightPoints(lights.set, lights.amount) : [];
  const trayPieces = PIECES.filter((p) => p.group === buildTab);
  const curTab = TABS.find((t) => t.id === tab);

  const overlay = (
    <div
      className="fixed inset-0 flex flex-col"
      style={{ zIndex: 70, background: "#fff8ec", WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none" }}
    >
      <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2 font-bangers tracking-wider text-lg shrink-0">
        <button onClick={() => setPhase("intro")} className="rounded-full font-bangers" style={{ ...badge, background: "#fff", cursor: "pointer" }} aria-label="Salir">
          ✕ Salir
        </button>
        <div className="flex gap-1">
          <button
            onClick={() => setStep("build")}
            className="rounded-full font-bangers"
            style={{ ...badge, background: step === "build" ? "#bbf7d0" : "#fff", cursor: "pointer" }}
          >
            1 Armalo
          </button>
          <button
            onClick={() => complete && setStep("decor")}
            disabled={!complete}
            className="rounded-full font-bangers"
            style={{ ...badge, background: step === "decor" ? "#bbf7d0" : "#fff", opacity: complete ? 1 : 0.45, cursor: complete ? "pointer" : "default" }}
          >
            2 Decorá
          </button>
        </div>
        <button onClick={reset} className="rounded-full font-bangers" style={{ ...badge, background: "#fff", cursor: "pointer" }} aria-label="Empezar de nuevo">
          ↺
        </button>
      </div>

      <div ref={areaRef} className="flex-1 min-h-0 flex items-center justify-center px-3">
        <div className="relative shrink-0" style={{ width: stageW, height: stageH }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            width={stageW}
            height={stageH}
            onPointerMove={svgMove}
            onPointerUp={svgUp}
            onPointerCancel={svgUp}
            onPointerDown={bgDown}
            style={{ display: "block", borderRadius: 24, border: "4px solid #1a1a1a", touchAction: "none", background: bg.sky[1] }}
          >
            <defs>
              <linearGradient id="at-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={bg.sky[0]} />
                <stop offset=".65" stopColor={bg.sky[1]} />
                <stop offset="1" stopColor={bg.sky[2]} />
              </linearGradient>
            </defs>
            <rect width={W} height={H} fill="url(#at-sky)" />
            {bg.stars && STAR_DOTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r * 1.4} fill="#fde68a" />)}
            {bg.moon && <circle cx="338" cy="50" r="18" fill="#fef9c3" />}
            <ellipse cx="200" cy="484" rx="200" ry="22" fill={bg.floor} stroke="#1a1a1a" strokeWidth="3.4" />
            {bg.rug && <ellipse cx="200" cy="486" rx="120" ry="14" fill={bg.rug} stroke="#1a1a1a" strokeWidth="3.4" />}

            {/* casilleros vacíos (solo mientras se arma) */}
            {step === "build" && (
              <g opacity=".9">
                {!built.pot && <PieceShape k="pot-roja" ghost />}
                {!built.trunk && <PieceShape k="trunk" ghost />}
                {["t3", "t2", "t1"].filter((t) => !built.tiers?.[t]).map((t) => <PieceShape key={t} k={t} ghost />)}
              </g>
            )}

            {/* piezas ya puestas (tocá una para sacarla mientras armás) */}
            {[
              built.trunk && { id: `trunk-${built.trunk}`, rm: (n) => delete n.trunk, el: <PieceShape k={built.trunk} /> },
              ...["t3", "t2", "t1"].map(
                (t) => built.tiers?.[t] && { id: `${t}-${built.tiers[t].color}-${built.tiers[t].style}`, rm: (n) => { n.tiers = { ...n.tiers }; delete n.tiers[t]; }, el: <TierShape tier={t} color={built.tiers[t].color} style={built.tiers[t].style} /> }
              ),
              built.pot && { id: `pot-${built.pot}`, rm: (n) => delete n.pot, el: <PieceShape k={built.pot} /> },
            ]
              .filter(Boolean)
              .map((p) => (
                <motion.g
                  key={p.id}
                  initial={{ scale: 0.85, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 16 }}
                  style={{ transformBox: "fill-box", transformOrigin: "center", cursor: step === "build" ? "pointer" : "default" }}
                  onPointerDown={
                    step === "build"
                      ? (e) => {
                          e.stopPropagation();
                          setBuilt((b) => {
                            const n = { ...b };
                            p.rm(n);
                            return n;
                          });
                        }
                      : undefined
                  }
                >
                  {p.el}
                </motion.g>
              ))}

            {/* luces */}
            {lights &&
              complete &&
              bulbs.map((p) => (
                <g key={p.i}>
                  <circle cx={p.x} cy={p.y} r="10" fill={p.c} opacity=".28" />
                  <ellipse cx={p.x} cy={p.y} rx="4.4" ry="6" fill={p.c} stroke="#1a1a1a" strokeWidth="1.6">
                    <animate attributeName="opacity" values="1;.35;1" dur="1.8s" begin={`${-(p.i % 4) * 0.45}s`} repeatCount="indefinite" />
                  </ellipse>
                </g>
              ))}

            {/* adornos y stickers */}
            {items.map((it) => (
              <g key={it.uid} transform={`translate(${it.x} ${it.y}) rotate(${it.rot})`}>
                <g transform={`scale(${it.flip ? -1 : 1} 1)`} onPointerDown={(e) => itemDown(e, it.uid)} style={{ cursor: "grab" }}>
                  <image href={it.src} x={-it.s / 2} y={-it.s / 2} width={it.s} height={it.s} preserveAspectRatio="xMidYMid meet" draggable={false} />
                  <rect x={-it.s / 2} y={-it.s / 2} width={it.s} height={it.s} fill="transparent" />
                </g>
                {selected === it.uid && (
                  <g>
                    <rect x={-it.s / 2 - 3} y={-it.s / 2 - 3} width={it.s + 6} height={it.s + 6} rx="6" fill="none" stroke="#2563eb" strokeWidth="2.4" strokeDasharray="5 4" pointerEvents="none" />
                    {/* esquina de arriba a la derecha: girar */}
                    <g transform={`translate(${it.s / 2 + 3} ${-it.s / 2 - 3})`} onPointerDown={(e) => handleDown(e, "rot")} style={{ cursor: "grab" }}>
                      <circle r="20" fill="transparent" />
                      <circle r="11" fill="#fff" stroke="#2563eb" strokeWidth="2.6" />
                      <text textAnchor="middle" dominantBaseline="central" fontSize="14" fill="#2563eb" style={{ pointerEvents: "none" }}>↻</text>
                    </g>
                    {/* esquina de abajo a la derecha: agrandar / achicar */}
                    <g transform={`translate(${it.s / 2 + 3} ${it.s / 2 + 3})`} onPointerDown={(e) => handleDown(e, "scale")} style={{ cursor: "nwse-resize" }}>
                      <circle r="20" fill="transparent" />
                      <circle r="11" fill="#fff" stroke="#2563eb" strokeWidth="2.6" />
                      <text textAnchor="middle" dominantBaseline="central" fontSize="13" fill="#2563eb" style={{ pointerEvents: "none" }}>⤡</text>
                    </g>
                  </g>
                )}
              </g>
            ))}
          </svg>

          {step === "build" && (
            <div className="absolute inset-x-0 top-2 text-center pointer-events-none">
              <span className="font-bangers tracking-wide text-sm px-3 py-1 rounded-full" style={{ background: "#fffbeb", border: "2px solid #1a1a1a" }}>
                {complete ? "¡Quedó armado! Podés cambiar lo que quieras" : "Arrastrá piezas al árbol: maceta, tronco y 3 pisos"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* bandeja */}
      <div className="shrink-0 px-3 pb-3 pt-2">
        {step === "build" ? (
          <>
            <Strip className="mb-2 justify-center" height={34}>
              {BUILD_TABS.map((t) => (
                <button key={t.id} onClick={() => setBuildTab(t.id)} className="font-bangers tracking-wide shrink-0 rounded-full" style={{ border: "2px solid #1a1a1a", padding: "2px 12px", background: buildTab === t.id ? "#bbf7d0" : "#fff" }}>
                  {t.label}
                </button>
              ))}
            </Strip>
            <Strip height={84} onDragOut={(e, k) => pieceDown(e, k)} className="px-1">
              {trayPieces.map((p) => {
                const [bx, by, bw, bh] = p.box;
                const tb = p.kind ? [66, 212, 268, 236] : [bx, by, bw, bh];
                const sc = Math.min(1, 74 / Math.max(tb[2], tb[3]));
                return (
                  <div key={p.key} data-k={p.key} className="shrink-0" style={{ touchAction: "pan-x", cursor: "grab", width: tb[2] * sc + 8, height: tb[3] * sc + 8, opacity: drag?.key === p.key ? 0.3 : 1 }} aria-label={p.label}>
                    <svg viewBox={`${tb[0] - 4} ${tb[1] - 4} ${tb[2] + 8} ${tb[3] + 8}`} width={tb[2] * sc + 8} height={tb[3] * sc + 8} style={{ pointerEvents: "none", overflow: "visible" }}>
                      <PieceShape k={p.key} />
                    </svg>
                  </div>
                );
              })}
            </Strip>
            <p className="font-fredoka text-xs text-gray-600 text-center mt-1">Deslizá para ver más · arrastrá hacia el árbol · los colores y formas van en cualquier piso</p>
            <div className="flex justify-center mt-2">
              <button
                onClick={() => setStep("decor")}
                disabled={!complete}
                className="btn-cv-primary text-lg px-6 py-2"
                style={{ opacity: complete ? 1 : 0.4 }}
              >
                🎨 ¡Listo, a decorar!
              </button>
            </div>
          </>
        ) : (
          <>
            {/* contenido según el modo: ocupa siempre el mismo alto para que nada salte */}
            <div style={{ height: 106 }}>
              {dmode === "adornos" && (
                <>
                  <Strip className="mb-1.5" height={32}>
                    {[...TABS, { id: "fotos", label: "📷 Mis fotos" }].map((t) => (
                      <button key={t.id} onClick={() => setTab(t.id)} className="font-bangers tracking-wide shrink-0 rounded-full whitespace-nowrap" style={{ border: "2px solid #1a1a1a", padding: "1px 12px", background: tab === t.id ? "#bbf7d0" : "#fff" }}>
                        {t.label}
                      </button>
                    ))}
                  </Strip>
                  <Strip height={66} onDragOut={(e, k) => pieceDown(e, k)}>
                    {tab === "fotos" ? (
                      <>
                        <button onClick={() => fileRef.current?.click()} className="shrink-0 font-bangers tracking-wide rounded-2xl px-3" style={{ border: "3px dashed #6b7280", background: "#fff", width: 120, height: 58 }}>
                          ➕ Subir foto
                        </button>
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
                        {photos.map((p) => (
                          <button key={p.id} data-k={`st:${p.id}`} onClick={() => addItem({ src: p.src, size: 58, spawn: "free" })} className="shrink-0" style={{ width: 62, height: "100%", maxHeight: 62 }}>
                            <img src={p.src} alt="Mi foto" draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                          </button>
                        ))}
                        {photos.length === 0 && <p className="font-fredoka text-xs text-gray-500 self-center shrink-0" style={{ maxWidth: 220 }}>Subí una foto y queda acá como sticker; se queda solo en tu celular: nosotros no las guardamos ni las vemos.</p>}
                      </>
                    ) : (
                      curTab.items.map((it) => (
                        <button key={it.id} data-k={`st:${it.id}`} onClick={() => addItem(it)} className="shrink-0" style={{ width: 62, height: "100%", maxHeight: 62 }} aria-label={it.id}>
                          <img src={it.src} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                        </button>
                      ))
                    )}
                  </Strip>
                </>
              )}

              {dmode === "luces" && (
                <div className="flex flex-col gap-2 font-bangers tracking-wide">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-sm text-gray-600" style={{ width: 62 }}>Color</span>
                    <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
                      {[{ label: "Apagadas", dots: [] }, ...LIGHT_SETS.map((l) => ({ label: l.label, dots: l.colors.slice(0, 3) }))].map((o, i) => (
                        <button key={o.label} onClick={() => setLightMode(i)} className="rounded-xl flex flex-col items-center justify-center" style={{ border: "2px solid #1a1a1a", background: lightMode === i ? "#fef08a" : "#fff", height: 46, fontSize: 11, lineHeight: 1.05, padding: "2px 1px" }}>
                          <span className="flex gap-0.5 mb-0.5" style={{ height: 10 }}>
                            {o.dots.length ? o.dots.map((c) => <i key={c} style={{ width: 8, height: 8, borderRadius: 8, background: c, border: "1px solid #1a1a1a", display: "block" }} />) : <span style={{ fontSize: 10 }}>🚫</span>}
                          </span>
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2" style={{ opacity: lightMode ? 1 : 0.4 }}>
                    <span className="shrink-0 text-sm text-gray-600" style={{ width: 62 }}>Cantidad</span>
                    <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                      {LIGHT_AMOUNTS.map((l, i) => (
                        <button key={l} disabled={!lightMode} onClick={() => setLightAmt(i)} className="rounded-xl" style={{ border: "2px solid #1a1a1a", background: lightAmt === i ? "#fef08a" : "#fff", height: 34 }}>
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {dmode === "fondo" && (
                <div className="flex items-center gap-2 font-bangers tracking-wide" style={{ height: 66 }}>
                  <span className="shrink-0 text-sm text-gray-600" style={{ width: 62 }}>Fondo</span>
                  <div className="grid flex-1 gap-1.5" style={{ gridTemplateColumns: `repeat(${BACKGROUNDS.length}, 1fr)` }}>
                    {BACKGROUNDS.map((b) => (
                      <button key={b.id} onClick={() => setBgId(b.id)} className="rounded-xl flex flex-col items-center justify-end overflow-hidden" style={{ border: bgId === b.id ? "3px solid #16a34a" : "2px solid #1a1a1a", height: 58, background: `linear-gradient(${b.sky[0]}, ${b.sky[1]})`, color: "#fff", fontSize: 12, textShadow: "0 1px 2px #000", padding: "0 2px 3px" }}>
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* herramientas del sticker elegido (siempre ahí, para que no salte nada) */}
            <div className="grid gap-1.5 mt-1.5 font-bangers tracking-wide" style={{ gridTemplateColumns: "repeat(4, 1fr)", opacity: sel ? 1 : 0.4 }}>
              {[
                ["⬆️", "Al frente", () => setItems((a) => [...a.filter((i) => i.uid !== sel.uid), sel])],
                ["⬇️", "Al fondo", () => setItems((a) => [sel, ...a.filter((i) => i.uid !== sel.uid)])],
                ["⇋", "Espejo", () => upd(sel.uid, (i) => ({ flip: !i.flip }))],
                ["🗑️", "Sacar", () => { setItems((a) => a.filter((i) => i.uid !== sel.uid)); setSelected(null); }],
              ].map(([ic, lb, fn]) => (
                <button key={lb} disabled={!sel} onClick={fn} className="rounded-xl flex items-center justify-center gap-1" style={{ border: "2px solid #1a1a1a", background: lb === "Sacar" ? "#fecaca" : "#fff", height: 36, fontSize: 13 }}>
                  <span>{ic}</span>
                  {lb}
                </button>
              ))}
            </div>
            <p className="font-fredoka text-center text-gray-500 mt-0.5" style={{ fontSize: 11, height: 14 }}>
              {sel ? "Pellizcá con dos dedos para agrandar o girar · o usá las esquinas" : "Arrastrá un sticker al árbol · tocá uno puesto para elegirlo"}
            </p>

            {/* menú principal */}
            <div className="grid gap-1.5 mt-1 font-bangers tracking-wide" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
              {[
                ["adornos", "🎁", "Adornos"],
                ["luces", "💡", "Luces"],
                ["fondo", "🖼️", "Fondo"],
              ].map(([id, ic, lb]) => (
                <button key={id} onClick={() => setDmode(id)} className="rounded-2xl flex flex-col items-center justify-center" style={{ border: "3px solid #1a1a1a", background: dmode === id ? "#bbf7d0" : "#fff", height: 50, boxShadow: "2px 2px 0 #1a1a1a", lineHeight: 1.05 }}>
                  <span style={{ fontSize: 18 }}>{ic}</span>
                  <span style={{ fontSize: 13 }}>{lb}</span>
                </button>
              ))}
              <button onClick={() => setAskPostal(true)} className="rounded-2xl flex flex-col items-center justify-center" style={{ border: "3px solid #1a1a1a", background: "#f9a8d4", height: 50, boxShadow: "2px 2px 0 #1a1a1a", lineHeight: 1.05 }}>
                <span style={{ fontSize: 18 }}>📸</span>
                <span style={{ fontSize: 13 }}>Descargar</span>
              </button>
            </div>
          </>
        )}
      </div>

      {askPostal && (
        <div className="fixed inset-0 flex items-center justify-center p-4" style={{ zIndex: 80, background: "rgba(0,0,0,.6)" }} onPointerDown={() => !busy && setAskPostal(false)}>
          <div className="w-full bg-white rounded-3xl p-5" style={{ maxWidth: 360, border: "4px solid #1a1a1a" }} onPointerDown={(e) => e.stopPropagation()}>
            <h3 className="font-bangers text-3xl tracking-wide text-cv-dark text-center mb-3">Tu postal</h3>
            <label className="font-bangers tracking-wide text-gray-700">Para</label>
            <input value={pName} onChange={(e) => setPName(e.target.value)} maxLength={28} placeholder="Ej: Abuelos" className="w-full rounded-xl px-3 py-2 mb-3 font-fredoka" style={{ border: "2px solid #1a1a1a", fontSize: 16 }} />
            <label className="font-bangers tracking-wide text-gray-700">
              Mensaje <span className="font-fredoka text-gray-500 text-sm">(opcional)</span>
            </label>
            <textarea value={pMsg} onChange={(e) => setPMsg(e.target.value)} maxLength={90} rows={2} placeholder="Ej: ¡Felices fiestas, abuelos! Los queremos mucho" className="w-full rounded-xl px-3 py-2 mb-3 font-fredoka resize-none" style={{ border: "2px solid #1a1a1a", fontSize: 16 }} />
            <label className="font-bangers tracking-wide text-gray-700">
              De <span className="font-fredoka text-gray-500 text-sm">(opcional)</span>
            </label>
            <input value={pFrom} onChange={(e) => setPFrom(e.target.value)} maxLength={34} placeholder="Ej: Tus nietos Nico y Luz" className="w-full rounded-xl px-3 py-2 mb-4 font-fredoka" style={{ border: "2px solid #1a1a1a", fontSize: 16 }} />
            <button onClick={makePostal} disabled={busy} className="btn-cv-primary text-lg py-3 w-full">{busy ? "Armando…" : "Crear mi postal"}</button>
            <button onClick={() => setAskPostal(false)} className="font-bangers tracking-wide text-lg rounded-full py-2 w-full mt-2" style={{ border: "3px solid #1a1a1a", background: "#fff" }}>
              Volver
            </button>
          </div>
        </div>
      )}

      {postal && (
        <div className="fixed inset-0 flex flex-col items-center justify-center p-4" style={{ zIndex: 80, background: "rgba(0,0,0,.7)" }}>
          <img src={postal} alt="Tu postal de Felices fiestas" style={{ maxHeight: "68vh", maxWidth: "92vw", borderRadius: 16, border: "4px solid #fff" }} />
          <div className="flex flex-col gap-2 mt-4 w-full" style={{ maxWidth: 320 }}>
            <button onClick={download} className="btn-cv-primary text-lg py-3">⬇️ Descargar postal</button>
            <button onClick={() => setPostal(null)} className="font-bangers tracking-wide text-lg rounded-full py-2" style={{ border: "3px solid #1a1a1a", background: "#fff" }}>
              Seguir decorando
            </button>
          </div>
        </div>
      )}

      {saved && (
        <div role="status" className="fixed left-0 right-0 flex justify-center px-4" style={{ zIndex: 95, top: 24, pointerEvents: "none" }}>
          <div className="font-fredoka text-center" style={{ background: "#16a34a", color: "#fff", border: "3px solid #1a1a1a", borderRadius: 18, padding: "12px 18px", boxShadow: "3px 3px 0 #1a1a1a", maxWidth: 340, fontWeight: 600, fontSize: 17, lineHeight: 1.25 }}>
            ✅ ¡Tu postal se guardó en tu teléfono!
            <div style={{ fontWeight: 400, fontSize: 14, marginTop: 4 }}>Buscala en Descargas o en tu galería</div>
          </div>
        </div>
      )}

      {cropImg && <CropModal img={cropImg} onCancel={() => setCropImg(null)} onDone={photoDone} />}
    </div>
  );

  const stk = drag && drag.key.startsWith("st:") ? findSticker(drag.key) : null;
  const ghost = drag && !stk ? PIECES.find((p) => p.key === drag.key) : null;
  return (
    <>
      {createPortal(overlay, document.body)}
      {stk &&
        createPortal(
          <img src={stk.src} alt="" style={{ position: "fixed", left: drag.x - (stk.size * pxPerUnit) / 2, top: drag.y - (stk.size * pxPerUnit) / 2, width: stk.size * pxPerUnit, height: stk.size * pxPerUnit, objectFit: "contain", pointerEvents: "none", zIndex: 9999, filter: "drop-shadow(0 6px 6px rgba(0,0,0,.35))" }} />,
          document.body
        )}
      {ghost &&
        createPortal(
          <svg
            viewBox={`${ghost.box[0] - 4} ${ghost.box[1] - 4} ${ghost.box[2] + 8} ${ghost.box[3] + 8}`}
            width={(ghost.box[2] + 8) * pxPerUnit}
            height={(ghost.box[3] + 8) * pxPerUnit}
            style={{ position: "fixed", left: drag.x - ((ghost.box[2] + 8) * pxPerUnit) / 2, top: drag.y - ((ghost.box[3] + 8) * pxPerUnit) / 2, pointerEvents: "none", zIndex: 9999, overflow: "visible", filter: "drop-shadow(0 6px 6px rgba(0,0,0,.35))" }}
          >
            <PieceShape k={ghost.key} />
          </svg>,
          document.body
        )}
    </>
  );
}
