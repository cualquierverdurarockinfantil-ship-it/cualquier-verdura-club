/**
 * Geometría compartida del taller "Armá tu Arbolito": el escenario mide 400 x 500 unidades.
 * Una sola fuente para dibujar en pantalla (SVG), probar dónde va cada pieza y sacar la postal (canvas).
 */
export const W = 400;
export const H = 500;

function tierPath({ ax, ay, hw, by }) {
  const n = 5;
  const w = (2 * hw) / n;
  let d = `M${ax} ${ay} L${ax + hw} ${by}`;
  for (let i = 0; i < n; i++) {
    const x = ax + hw - i * w;
    d += ` Q${x - w / 2} ${by + 17} ${x - w} ${by}`;
  }
  return d + " Z";
}

const starPath = (cx, cy, r1, r2) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? r1 : r2;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return "M" + pts.join(" L") + " Z";
};

export const TIERS = [
  { key: "t1", ax: 200, ay: 58, hw: 66, by: 176, fill: "#22c55e" },
  { key: "t2", ax: 200, ay: 122, hw: 98, by: 300, fill: "#16a34a" },
  { key: "t3", ax: 200, ay: 214, hw: 132, by: 428, fill: "#15803d" },
].map((t) => ({ ...t, d: tierPath(t) }));

/** puntos de la silueta del árbol (para ubicar adornos adentro) */
export function inTree(px, py) {
  if (px >= 188 && px <= 212 && py >= 420 && py <= 460) return true;
  return TIERS.some((t) => py >= t.ay && py <= t.by && Math.abs(px - t.ax) <= ((py - t.ay) / (t.by - t.ay)) * t.hw);
}

/** Piezas para armar. slot = a qué lugar van; c = centro del lugar; box = [x, y, ancho, alto] para la miniatura de la bandeja */
export const PIECES = [
  { key: "pot-roja", slot: "pot", c: [200, 474], box: [146, 448, 108, 52], label: "Maceta" },
  { key: "pot-madera", slot: "pot", c: [200, 474], box: [146, 448, 108, 52], label: "Cajón" },
  { key: "trunk", slot: "trunk", c: [200, 440], box: [184, 416, 32, 48], label: "Tronco" },
  { key: "t3", slot: "t3", c: [200, 321], box: [64, 210, 272, 238], label: "Piso grande" },
  { key: "t1", slot: "t1", c: [200, 117], box: [130, 54, 140, 140], label: "Punta" },
  { key: "t2", slot: "t2", c: [200, 211], box: [96, 118, 208, 204], label: "Piso medio" },
  { key: "top-star", slot: "top", c: [200, 44], box: [170, 14, 60, 58], label: "Estrella" },
  { key: "top-lazo", slot: "top", c: [200, 44], box: [166, 18, 68, 54], label: "Moño" },
];
export const SLOTS = ["pot", "trunk", "t3", "t2", "t1", "top"];

/** dibujo de cada pieza en coordenadas del escenario (children SVG). ghost = silueta punteada */
export function PieceShape({ k, ghost = false }) {
  const st = ghost
    ? { fill: "rgba(255,255,255,.14)", stroke: "#6b7280", strokeWidth: 2.4, strokeDasharray: "7 6" }
    : { stroke: "#1a1a1a", strokeWidth: 3.4, strokeLinejoin: "round" };
  const f = (c) => (ghost ? {} : { fill: c });
  const tier = TIERS.find((t) => t.key === k);
  if (tier) return <path d={tier.d} {...st} {...f(tier.fill)} />;
  if (k === "trunk") return <rect x="188" y="420" width="24" height="40" {...st} {...f("#92400e")} />;
  if (k === "pot-roja")
    return (
      <g>
        <path d="M152 452 H248 L236 496 H164 Z" {...st} {...f("#dc2626")} />
        {!ghost && <path d="M154 462 H246" stroke="#facc15" strokeWidth="5" strokeLinecap="round" />}
      </g>
    );
  if (k === "pot-madera")
    return (
      <g>
        <rect x="150" y="452" width="100" height="44" rx="3" {...st} {...f("#b45309")} />
        {!ghost && <path d="M150 466 H250 M150 481 H250 M200 452 V496" stroke="#78350f" strokeWidth="2.4" />}
      </g>
    );
  if (k === "top-star") return <path d={starPath(200, 44, 22, 9)} {...st} {...f("#facc15")} />;
  if (k === "top-lazo")
    return (
      <g>
        <path d="M200 46 C180 22 160 26 164 44 C166 60 188 56 200 46Z" {...st} {...f("#dc2626")} />
        <path d="M200 46 C220 22 240 26 236 44 C234 60 212 56 200 46Z" {...st} {...f("#dc2626")} />
        <circle cx="200" cy="46" r="8" {...st} {...f("#facc15")} />
      </g>
    );
  return null;
}

/** fondos para la postal: se dibujan igual en SVG y en canvas */
export const BACKGROUNDS = [
  { id: "noche", label: "Noche de verano", sky: ["#0b2545", "#12385e", "#14532d"], floor: "#166534", stars: true, moon: true },
  { id: "sala", label: "Sala cálida", sky: ["#fde68a", "#fdba74", "#92400e"], floor: "#92400e", rug: "#dc2626" },
  { id: "atardecer", label: "Atardecer", sky: ["#6d28d9", "#f472b6", "#fb923c"], floor: "#14532d", stars: false },
];

export const BULB_COLORS = ["#ef4444", "#facc15", "#22c55e", "#38bdf8", "#f472b6", "#fb923c"];

/** lamparitas sobre los pisos del árbol (x, y, color) */
export function lightPoints() {
  const pts = [];
  TIERS.forEach((t, ti) => {
    const y0 = t.by - 26;
    const half = ((y0 - t.ay) / (t.by - t.ay)) * t.hw - 12;
    const n = 3 + ti * 2;
    for (let i = 0; i < n; i++) {
      const x = t.ax - half + (2 * half * i) / (n - 1);
      const y = y0 + Math.sin((i / (n - 1)) * Math.PI) * 14 - 8;
      pts.push({ x, y, c: BULB_COLORS[(i + ti * 2) % BULB_COLORS.length], i: pts.length });
    }
  });
  return pts;
}

export const STAR_DOTS = [
  [36, 40, 1.4], [92, 78, 1], [150, 30, 1.2], [300, 48, 1.4], [352, 96, 1], [70, 140, 1], [330, 170, 1.2], [24, 210, 1], [380, 250, 1], [120, 190, 1],
];
