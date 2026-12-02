/**
 * Geometría compartida del taller "Armá tu Arbolito": el escenario mide 400 x 500 unidades.
 * Una sola fuente para dibujar en pantalla (SVG), probar dónde va cada pieza y sacar la postal (canvas).
 */
export const W = 400;
export const H = 500;

/** silueta de un piso del árbol; style = forma del borde de abajo */
export function tierPath({ ax, ay, hw, by }, style = "onda") {
  const n = style === "puntas" ? 6 : style === "redonda" ? 4 : style === "rulos" ? 8 : style === "flecos" ? 12 : 5;
  const w = (2 * hw) / n;
  let d = `M${ax} ${ay} L${ax + hw} ${by}`;
  for (let i = 0; i < n; i++) {
    const x = ax + hw - i * w;
    if (style === "puntas") d += ` L${x - w / 2} ${by + 20} L${x - w} ${by}`;
    else if (style === "flecos") d += ` L${x - w / 2} ${by + 26} L${x - w} ${by}`;
    else if (style === "rulos") d += ` Q${x - w * 0.1} ${by + 24} ${x - w / 2} ${by + 6} Q${x - w * 0.9} ${by + 24} ${x - w} ${by}`;
    else if (style === "redonda") d += ` Q${x - w / 2} ${by + 34} ${x - w} ${by}`;
    else d += ` Q${x - w / 2} ${by + 17} ${x - w} ${by}`;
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

/** gorro de nieve en la punta de un piso */
function snowCap({ ax, ay, hw, by }) {
  const f = 0.42;
  const yy = ay + (by - ay) * f;
  const xr = ax + hw * f;
  const xl = ax - hw * f;
  const w = (xr - xl) / 3;
  return `M${ax} ${ay} L${xr} ${yy} Q${xr - w / 2} ${yy + 16} ${xr - w} ${yy} Q${xr - w * 1.5} ${yy + 22} ${xr - w * 2} ${yy} Q${xr - w * 2.5} ${yy + 16} ${xl} ${yy} Z`;
}

/** colores del follaje (cualquiera va en cualquier piso) */
export const FOLIAGE = [
  { id: "claro", label: "Verde claro", fill: "#86efac" },
  { id: "medio", label: "Verde medio", fill: "#22c55e" },
  { id: "oscuro", label: "Verde oscuro", fill: "#166534" },
  { id: "lima", label: "Verde lima", fill: "#bef264" },
  { id: "azulado", label: "Verde azulado", fill: "#0f766e" },
  { id: "nevado", label: "Nevado", fill: "#e8f1f8" },
  { id: "hielo", label: "Celeste hielo", fill: "#a5d8f3" },
  { id: "plata", label: "Plateado", fill: "#cbd5e1" },
  { id: "dorado", label: "Dorado", fill: "#facc15" },
  { id: "mostaza", label: "Mostaza", fill: "#eab308" },
  { id: "naranja", label: "Naranja otoñal", fill: "#f59e0b" },
  { id: "ocre", label: "Ocre cálido", fill: "#c2762b" },
  { id: "bordo", label: "Bordó", fill: "#9f1239" },
  { id: "rojo", label: "Rojo", fill: "#ef4444" },
  { id: "rosa", label: "Rosa pastel", fill: "#fbcfe8" },
  { id: "violeta", label: "Violeta", fill: "#a78bfa" },
];
export const STYLES = [
  { id: "onda", label: "Ondas" },
  { id: "puntas", label: "Puntas" },
  { id: "redonda", label: "Redondas" },
  { id: "rulos", label: "Rulos" },
  { id: "flecos", label: "Flecos" },
  { id: "nevada", label: "Con nieve" },
];

/** puntos de la silueta del árbol (para ubicar adornos adentro) */
export function inTree(px, py) {
  if (px >= 188 && px <= 212 && py >= 420 && py <= 460) return true;
  return TIERS.some((t) => py >= t.ay && py <= t.by && Math.abs(px - t.ax) <= ((py - t.ay) / (t.by - t.ay)) * t.hw);
}

/**
 * Piezas para armar (solo el árbol: los adornos vienen después).
 * slot: dónde va. En "tier" (pisos), un color o una forma se puede poner en cualquier piso, las veces que quieras.
 * box = [x, y, ancho, alto] de la miniatura de la bandeja.
 */
const POT_BOX = [144, 446, 112, 56];
const TRUNK_BOX = [182, 414, 36, 52];
export const PIECES = [
  { key: "pot-roja", group: "pot", slot: "pot", c: [200, 474], box: POT_BOX, label: "Maceta roja" },
  { key: "pot-madera", group: "pot", slot: "pot", c: [200, 474], box: POT_BOX, label: "Cajón de madera" },
  { key: "pot-lata", group: "pot", slot: "pot", c: [200, 474], box: POT_BOX, label: "Balde de lata" },
  { key: "pot-dorada", group: "pot", slot: "pot", c: [200, 474], box: POT_BOX, label: "Maceta dorada" },
  { key: "pot-mimbre", group: "pot", slot: "pot", c: [200, 474], box: POT_BOX, label: "Canasto de mimbre" },
  { key: "pot-azul", group: "pot", slot: "pot", c: [200, 474], box: POT_BOX, label: "Maceta azul" },
  { key: "pot-caramelo", group: "pot", slot: "pot", c: [200, 474], box: POT_BOX, label: "Maceta caramelo" },
  { key: "pot-nieve", group: "pot", slot: "pot", c: [200, 474], box: POT_BOX, label: "Maceta nevada" },
  { key: "trunk-marron", group: "trunk", slot: "trunk", c: [200, 440], box: TRUNK_BOX, label: "Tronco marrón" },
  { key: "trunk-claro", group: "trunk", slot: "trunk", c: [200, 440], box: TRUNK_BOX, label: "Tronco claro" },
  { key: "trunk-abedul", group: "trunk", slot: "trunk", c: [200, 440], box: TRUNK_BOX, label: "Tronco de abedul" },
  { key: "trunk-rayas", group: "trunk", slot: "trunk", c: [200, 440], box: TRUNK_BOX, label: "Tronco caramelo" },
  { key: "trunk-gris", group: "trunk", slot: "trunk", c: [200, 440], box: TRUNK_BOX, label: "Tronco gris" },
  ...FOLIAGE.map((f) => ({ key: `col-${f.id}`, group: "color", slot: "tier", kind: "color", value: f.id, box: [64, 214, 272, 242], label: f.label })),
  ...STYLES.map((st) => ({ key: `sty-${st.id}`, group: "style", slot: "tier", kind: "style", value: st.id, box: [64, 214, 272, 242], label: `Hojas ${st.label.toLowerCase()}` })),
];
export const BUILD_TABS = [
  { id: "pot", label: "Maceta" },
  { id: "trunk", label: "Tronco" },
  { id: "color", label: "Colores" },
  { id: "style", label: "Formas" },
];
export const SLOTS = ["pot", "trunk", "t3", "t2", "t1"];

const OUT = { stroke: "#1a1a1a", strokeWidth: 3.4, strokeLinejoin: "round" };

/** un piso del árbol con color y forma elegidos (miniatura: usa el piso grande como modelo) */
export function TierShape({ tier = "t3", color = "medio", style = "onda", ghost = false }) {
  const t = TIERS.find((x) => x.key === tier) || TIERS[2];
  const fill = (FOLIAGE.find((f) => f.id === color) || FOLIAGE[1]).fill;
  const d = tierPath(t, style);
  if (ghost) return <path d={d} fill="rgba(255,255,255,.14)" stroke="#6b7280" strokeWidth="2.4" strokeDasharray="7 6" />;
  return (
    <g>
      <path d={d} fill={fill} {...OUT} />
      {style === "nevada" && <path d={snowCap(t)} fill="#fff" stroke="#1a1a1a" strokeWidth="2.6" strokeLinejoin="round" />}
      <path d={`M${t.ax - t.hw * 0.4} ${t.by - 40} Q${t.ax} ${t.by - 60} ${t.ax + t.hw * 0.4} ${t.by - 40}`} fill="none" stroke="rgba(0,0,0,.12)" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** dibujo de cada pieza en coordenadas del escenario. ghost = silueta punteada del lugar */
export function PieceShape({ k, ghost = false, color, style }) {
  const st = ghost
    ? { fill: "rgba(255,255,255,.14)", stroke: "#6b7280", strokeWidth: 2.4, strokeDasharray: "7 6" }
    : OUT;
  const f = (c) => (ghost ? {} : { fill: c });
  const tier = TIERS.find((t) => t.key === k);
  if (tier) return color || style ? <TierShape tier={k} color={color} style={style} ghost={ghost} /> : <path d={tier.d} {...st} {...f(tier.fill)} />;
  if (k === "col" || k === "sty") return <TierShape tier="t3" color={color} style={style} />;
  if (k.startsWith("col-")) return <TierShape tier="t3" color={k.slice(4)} style="onda" />;
  if (k.startsWith("sty-")) return <TierShape tier="t3" color="medio" style={k.slice(4)} />;
  if (k === "trunk" || k === "trunk-marron") return <rect x="188" y="420" width="24" height="40" {...st} {...f("#92400e")} />;
  if (k === "trunk-claro")
    return (
      <g>
        <rect x="187" y="420" width="26" height="40" {...st} {...f("#d6a15a")} />
        {!ghost && <path d="M193 426 v28 M200 424 v32 M207 426 v28" stroke="#92400e" strokeWidth="2" strokeLinecap="round" opacity=".6" />}
      </g>
    );
  if (k === "trunk-abedul")
    return (
      <g>
        <rect x="188" y="420" width="24" height="40" {...st} {...f("#f5f5f4")} />
        {!ghost && <path d="M188 430 h10 M204 440 h8 M190 450 h9 M203 424 h6" stroke="#1a1a1a" strokeWidth="3" strokeLinecap="round" />}
      </g>
    );
  if (k === "trunk-rayas")
    return (
      <g>
        <rect x="188" y="420" width="24" height="40" {...st} {...f("#fff")} />
        {!ghost && <path d="M188 430 L212 424 M188 442 L212 436 M188 454 L212 448" stroke="#dc2626" strokeWidth="6" />}
      </g>
    );
  if (k === "trunk-gris") return <rect x="188" y="420" width="24" height="40" {...st} {...f("#78716c")} />;
  if (k === "pot-azul")
    return (
      <g>
        <path d="M152 452 H248 L236 496 H164 Z" {...st} {...f("#2563eb")} />
        {!ghost && <path d="M170 468 l6 6 m-6 0 l6 -6 M200 478 l6 6 m-6 0 l6 -6 M228 468 l6 6 m-6 0 l6 -6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />}
      </g>
    );
  if (k === "pot-caramelo")
    return (
      <g>
        <path d="M152 452 H248 L236 496 H164 Z" {...st} {...f("#fff")} />
        {!ghost && <path d="M168 452 L176 496 M190 452 L194 496 M212 452 L210 496 M234 452 L226 496" stroke="#dc2626" strokeWidth="7" />}
        {!ghost && <path d="M152 452 H248 L236 496 H164 Z" fill="none" stroke="#1a1a1a" strokeWidth="3.4" strokeLinejoin="round" />}
      </g>
    );
  if (k === "pot-nieve")
    return (
      <g>
        <path d="M152 452 H248 L236 496 H164 Z" {...st} {...f("#94a3b8")} />
        {!ghost && <path d="M150 452 H250 L250 460 Q238 470 226 460 Q214 470 202 460 Q190 470 178 460 Q166 470 152 460 Z" fill="#fff" stroke="#1a1a1a" strokeWidth="2.6" strokeLinejoin="round" />}
      </g>
    );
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
  if (k === "pot-lata")
    return (
      <g>
        <path d="M156 454 H244 L238 496 H162 Z" {...st} {...f("#cbd5e1")} />
        {!ghost && (
          <>
            <path d="M156 454 H244 M158 462 H242 M160 484 H240" stroke="#64748b" strokeWidth="2.6" fill="none" />
            <path d="M160 454 Q200 428 240 454" fill="none" stroke="#1a1a1a" strokeWidth="3" />
          </>
        )}
      </g>
    );
  if (k === "pot-dorada")
    return (
      <g>
        <path d="M158 452 H242 Q246 474 232 484 L236 496 H164 L168 484 Q154 474 158 452 Z" {...st} {...f("#facc15")} />
        {!ghost && <path d="M166 462 Q200 470 234 462 M178 488 H222" stroke="#b45309" strokeWidth="3" fill="none" strokeLinecap="round" />}
      </g>
    );
  if (k === "pot-mimbre")
    return (
      <g>
        <path d="M150 452 H250 L240 496 H160 Z" {...st} {...f("#d4a24c")} />
        {!ghost && <path d="M154 462 H246 M157 473 H243 M159 484 H241 M170 452 L166 496 M190 452 V496 M210 452 V496 M230 452 L234 496" stroke="#92400e" strokeWidth="2" fill="none" opacity=".75" />}
      </g>
    );
  if (k === "top-star") return <path d={starPath(200, 44, 22, 9)} {...st} {...f("#facc15")} />;
  return null;
}

/** árbol armado completo (para la postal): trunk, pisos de abajo hacia arriba y maceta */
export function TreeParts({ built }) {
  return (
    <g>
      {built.trunk && <PieceShape k={built.trunk} />}
      {["t3", "t2", "t1"].map((s) => (built.tiers?.[s] ? <TierShape key={s} tier={s} color={built.tiers[s].color} style={built.tiers[s].style} /> : null))}
      {built.pot && <PieceShape k={built.pot} />}
    </g>
  );
}

/** fondos para la postal: se dibujan igual en SVG y en canvas */
export const BACKGROUNDS = [
  { id: "noche", label: "Noche de verano", sky: ["#0b2545", "#12385e", "#14532d"], floor: "#166534", stars: true, moon: true },
  { id: "sala", label: "Sala cálida", sky: ["#fde68a", "#fdba74", "#92400e"], floor: "#92400e", rug: "#dc2626" },
  { id: "atardecer", label: "Atardecer", sky: ["#6d28d9", "#f472b6", "#fb923c"], floor: "#14532d", stars: false },
];

export const BULB_COLORS = ["#ef4444", "#facc15", "#22c55e", "#38bdf8", "#f472b6", "#fb923c"];

/** lamparitas sobre los pisos del árbol (x, y, color) */
export const LIGHT_SETS = [
  { id: "multi", label: "Multicolor", colors: BULB_COLORS },
  { id: "calida", label: "Cálidas", colors: ["#fde047", "#fef3c7", "#fbbf24"] },
  { id: "fria", label: "Blancas y celestes", colors: ["#ffffff", "#bae6fd", "#e0f2fe"] },
  { id: "navidad", label: "Rojas y verdes", colors: ["#ef4444", "#22c55e"] },
];
export const LIGHT_AMOUNTS = ["Pocas", "Muchas", "Un montón"];

/** lamparitas del árbol: set de colores y cantidad (0 pocas, 1 muchas, 2 un montón) */
export function lightPoints(setId = "multi", amount = 0) {
  const colors = (LIGHT_SETS.find((l) => l.id === setId) || LIGHT_SETS[0]).colors;
  const rows = amount + 1;
  const pts = [];
  TIERS.forEach((t, ti) => {
    for (let r = 0; r < rows; r++) {
      const y0 = t.by - 26 - r * 34;
      if (y0 < t.ay + 26) continue;
      const half = ((y0 - t.ay) / (t.by - t.ay)) * t.hw - 12;
      const n = Math.max(2, Math.round((3 + ti * 2) * ((y0 - t.ay) / (t.by - t.ay)) + (amount > 0 ? 1 : 0)));
      for (let i = 0; i < n; i++) {
        const x = t.ax - half + (2 * half * i) / (n - 1);
        const y = y0 + Math.sin((i / (n - 1)) * Math.PI) * 14 - 8;
        pts.push({ x, y, c: colors[(i + ti * 2 + r) % colors.length], i: pts.length });
      }
    }
  });
  return pts;
}

export const STAR_DOTS = [
  [36, 40, 1.4], [92, 78, 1], [150, 30, 1.2], [300, 48, 1.4], [352, 96, 1], [70, 140, 1], [330, 170, 1.2], [24, 210, 1], [380, 250, 1], [120, 190, 1],
];
