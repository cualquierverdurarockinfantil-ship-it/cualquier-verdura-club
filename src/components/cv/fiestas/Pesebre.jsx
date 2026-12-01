/** El pesebre festivo (establo con cofres, lucecitas y animalitos), sin figuras. Se dibuja centrado en (0,0). */
export default function Pesebre() {
  return (
    <g>
      {/* establo */}
      <rect x="-76" y="-4" width="152" height="112" fill="#7c4a1e" opacity=".0" />
      <path d="M-70 110 V30 M70 110 V30" stroke="#78350f" strokeWidth="9" strokeLinecap="round" />
      <path d="M-86 34 L0 -26 L86 34 Z" fill="#d6a741" stroke="#1a1a1a" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M-62 28 L-40 8 M-30 26 L-8 0 M0 24 L22 2 M34 26 L54 8" stroke="#a16207" strokeWidth="3" strokeLinecap="round" />
      <rect x="-72" y="34" width="144" height="76" fill="#fde68a" opacity=".5" />
      {/* paja */}
      <ellipse cx="0" cy="110" rx="84" ry="10" fill="#d6a741" stroke="#1a1a1a" strokeWidth="2.6" />
      {/* los regalos de los reyes, en cofres */}
      {[
        { x: -34, c: "#facc15" },
        { x: 0, c: "#fb923c" },
        { x: 34, c: "#a855f7" },
      ].map((k, i) => (
        <g key={i} transform={`translate(${k.x} ${i === 1 ? 92 : 100})`}>
          <rect x="-16" y="-14" width="32" height="24" rx="4" fill={k.c} stroke="#1a1a1a" strokeWidth="2.6" />
          <path d="M-16 -4 h32 M0 -14 v24" stroke="#1a1a1a" strokeWidth="2" />
          <path d="M-16 -14 Q0 -26 16 -14" fill={k.c} stroke="#1a1a1a" strokeWidth="2.6" />
          <circle cx="0" cy="-3" r="3" fill="#fff" stroke="#1a1a1a" strokeWidth="1.6" />
        </g>
      ))}
      {/* lucecitas en el techo */}
      {[-60, -36, -12, 12, 36, 60].map((x, i) => (
        <circle key={i} cx={x} cy={30 - Math.abs(x) * 0.0 + 6} r="3.6" fill={["#ef4444", "#facc15", "#22c55e", "#3b82f6"][i % 4]} stroke="#1a1a1a" strokeWidth="1.2">
          <animate attributeName="opacity" values="1;.25;1" dur="1.6s" begin={`${i * -0.4}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {/* mulita y vaquita */}
      <ellipse cx="-62" cy="104" rx="14" ry="9" fill="#9ca3af" stroke="#1a1a1a" strokeWidth="2.4" />
      <circle cx="-74" cy="97" r="6" fill="#9ca3af" stroke="#1a1a1a" strokeWidth="2.2" />
    </g>
  );
}
