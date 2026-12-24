import type { ReactNode } from "react";
import "./ico.css";

/**
 * Íconos sólidos de ALV, en vez de emojis (2026-12-24): se ven igual en todos los teléfonos y toman el color del texto.
 * Los de trazo del Design System siguen en `Icono`. Dibujo propio en 24×24; `d` va relleno (lo encimado se recorta), `t` en trazo.
 */
const n = (x: number) => +x.toFixed(2);
const ci = (x: number, y: number, r: number) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0z`;
const re = (x: number, y: number, w: number, h: number, r: number) => {
  const a = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return `M${n(x + r)} ${y}h${n(w - 2 * r)}${a(r, r)}v${n(h - 2 * r)}${a(-r, r)}h${n(2 * r - w)}${a(-r, -r)}v${n(2 * r - h)}${a(r, -r)}z`;
};
const pico = (x: number, y: number, R: number, r = R * .45, p = 5) => Array.from({ length: p * 2 }, (_, i) => {
  const a = (Math.PI * i) / p - Math.PI / 2, l = i % 2 ? r : R;
  return `${i ? "L" : "M"}${n(x + l * Math.cos(a))} ${n(y + l * Math.sin(a))}`;
}).join("") + "z";

const AMAR = "#ffd21a", ROJO = "#ff5f57", VERDE = "#4fd67f", CIELO = "#74d0ff", LILA = "#bd9bff", BLANCO = "#f6f7fb", NARANJA = "#ffa23e";
const CARA = ci(12, 12, 9.7) + ci(8.6, 9.8, 1.4) + ci(15.4, 9.8, 1.4);
const CUERPO_CANDADO = re(4.5, 10.5, 15, 11, 2) + "M12 13.4a1.7 1.7 0 0 0-.9 3.1v2.3h1.8v-2.3a1.7 1.7 0 0 0-.9-3.1z";

const DIBUJOS = {
  abierto: { d: CUERPO_CANDADO, t: "M8 10.5V7a4 4 0 0 1 7.6-1.7", c: CIELO },
  alto: { d: re(4.5, 4.5, 15, 15, 2), c: ROJO },
  antifaz: { d: "M2 8.5c3.8-3 16.2-3 20 0 .3 6-3 9.5-6 9.5-2 0-2.6-2.3-4-2.3S10 18 8 18c-3 0-6.3-3.5-6-9.5z" + ci(7.7, 11.8, 1.9) + ci(16.3, 11.8, 1.9), c: LILA },
  arbol: { d: "M12 1.5l5 6h-2.2l4 5h-2.5l4.2 5.5H3.5l4.2-5.5H5.2l4-5H7z" + re(10.3, 18.8, 3.4, 3.4, .4), c: VERDE },
  bolsa: { d: "M4.5 9h15l1.2 12.5H3.3z", t: "M8.5 9V6.5a3.5 3.5 0 0 1 7 0V9", c: LILA },
  botella: { d: "M10 2h4v4.5l1.9 3.2V20a2 2 0 0 1-2 2h-3.8a2 2 0 0 1-2-2V9.7L10 6.5z" + re(9.7, 12.5, 4.6, 5, .4), c: VERDE },
  brillo: { d: "M11 3l2.2 6.3 6.3 2.2-6.3 2.2L11 20l-2.2-6.3-6.3-2.2 6.3-2.2zM19 2l.9 2.6 2.6.9-2.6.9L19 9l-.9-2.6-2.6-.9 2.6-.9z", c: AMAR },
  calavera: { d: "M12 2.5A8.5 8.5 0 0 0 3.5 11c0 3 1.5 5.2 3.5 6.5V21h10v-3.5c2-1.3 3.5-3.5 3.5-6.5A8.5 8.5 0 0 0 12 2.5z" + ci(8.6, 11.3, 2.1) + ci(15.4, 11.3, 2.1) + "M12 14.2l1.3 2.4h-2.6z", c: BLANCO },
  cambio: { d: "M4 9.5V8a3 3 0 0 1 3-3h8V1.8l6 4.7-6 4.7V8H7v1.5zM20 14.5V16a3 3 0 0 1-3 3H9v3.2l-6-4.7 6-4.7V16h8v-1.5z", c: CIELO },
  candado: { d: CUERPO_CANDADO, t: "M8 10.5v-3a4 4 0 0 1 8 0v3", c: AMAR },
  confeti: { d: "M2.5 21.5l5-13 8 8z" + ci(10.5, 3.8, 1.3) + ci(20, 6, 1.5) + ci(20.3, 17.8, 1.3), t: "M12.5 9.5c2-1 3-3 2.5-5.5M15.5 12.5c1.8-1.5 4-1.6 6-.6", c: AMAR },
  control: { d: "M7 6h10c3.2 0 4.8 3.5 5 8.5.2 4-3 4.7-5 2L15.5 15h-7L7 16.5c-2 2.7-5.2 2-5-2C2.2 9.5 3.8 6 7 6zM7 8.5v1.5H5.5v1.6H7v1.5h1.6v-1.5h1.5V10H8.6V8.5z" + ci(16.4, 10.8, 1.6), c: CIELO },
  copo: { t: "M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5", c: CIELO },
  corazon: { d: "M12 21S2.5 15.3 2.5 8.7A5.2 5.2 0 0 1 12 5.8a5.2 5.2 0 0 1 9.5 2.9C21.5 15.3 12 21 12 21z", c: ROJO },
  crono: { d: ci(12, 13.6, 8.2) + "M10.9 8.6h2.2v6h-2.2z" + re(9.3, 1.6, 5.4, 2.2, .6), t: "M18.6 6.6l1.2-1.2", c: BLANCO },
  daga: { d: "M21.5 2.5v5L11.4 16.4 7.6 12.6l8.9-10.1zM5 11.5l7.5 7.5-1.8 1.8-7.5-7.5zM5.4 15.5l3.1 3.1L5.1 22a1.4 1.4 0 0 1-2 0L2 20.9a1.4 1.4 0 0 1 0-2z", c: BLANCO },
  dado: { d: re(3, 3, 18, 18, 4) + ci(8, 8, 1.7) + ci(16, 8, 1.7) + ci(12, 12, 1.7) + ci(8, 16, 1.7) + ci(16, 16, 1.7), c: BLANCO },
  diana: { d: ci(12, 12, 9.7) + ci(12, 12, 6.7) + ci(12, 12, 3.4), c: ROJO },
  escudo: { d: "M12 2l8.5 3v6.5c0 5-3.4 8.6-8.5 10.5-5.1-1.9-8.5-5.5-8.5-10.5V5z" + pico(12, 11.6, 4.4), c: CIELO },
  espera: { d: "M5 2h14v3.2c0 3-2.2 5-4.4 6.8 2.2 1.8 4.4 3.8 4.4 6.8V22H5v-3.2c0-3 2.2-5 4.4-6.8C7.2 10.2 5 8.2 5 5.2zM8 5c.4 1.7 2 3.1 4 4.8 2-1.7 3.6-3.1 4-4.8z", c: AMAR },
  estallido: { d: pico(12, 12, 10.8, 5.6, 9) + pico(12, 12, 4, 2.2, 5), c: NARANJA },
  estrella: { d: pico(12, 12.8, 11, 5.2), c: AMAR },
  foco: { d: "M12 2a7.2 7.2 0 0 0-4 13.2V17h8v-1.8A7.2 7.2 0 0 0 12 2z" + re(8.4, 18.3, 7.2, 1.8, .6) + re(10, 21, 4, 1.4, .5), c: AMAR },
  fuerza: { d: re(1.8, 8, 3, 8, 1) + re(5.6, 5, 3.6, 14, 1) + re(14.8, 5, 3.6, 14, 1) + re(19.2, 8, 3, 8, 1) + "M9.2 10.6h5.6v2.8H9.2z", c: ROJO },
  lista: { d: re(4, 2.5, 16, 19, 2) + re(7, 6.4, 10, 2, .5) + re(7, 10.9, 10, 2, .5) + re(7, 15.4, 6, 2, .5), c: BLANCO },
  lluvia: { d: "M7 14.5a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 7a3.8 3.8 0 0 1-.5 7.5z", t: "M8.3 17.8l-.9 2.7M12.8 17.8l-.9 2.7M17.3 17.8l-.9 2.7", c: CIELO },
  luna: { d: "M14.5 2.5A9.7 9.7 0 1 0 21.5 15 8 8 0 0 1 14.5 2.5z", c: LILA },
  mano: { d: "M7 12V5.2a1.5 1.5 0 0 1 3 0V10h.8V3.5a1.5 1.5 0 0 1 3 0V10h.8V4.7a1.5 1.5 0 0 1 3 0V11h.7V8a1.4 1.4 0 0 1 2.8 0v7c0 4-2.8 7-6.8 7-3.2 0-5-1.4-6.6-4L3.9 13.4c-.9-1.6 1.2-2.9 2.3-1.7z", c: AMAR },
  medalla: { d: "M5.5 1.8h4.2L12 6.5l2.3-4.7h4.2L14.7 9H9.3z" + ci(12, 15.8, 6.2) + pico(12, 16, 3.6), c: AMAR },
  megafono: { d: "M2.5 9.5h4.5L17 4v15.5L7 14.5H2.5zM6 16h3.7l1.3 5.5H7.5z", t: "M20 9a4 4 0 0 1 0 5.5", c: NARANJA },
  menu: { d: re(3, 4.5, 18, 3, 1) + re(3, 10.5, 18, 3, 1) + re(3, 16.5, 18, 3, 1), c: BLANCO },
  micro: { d: re(8.2, 1.6, 7.6, 12.6, 3.8), t: "M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7", c: LILA },
  mochila: { d: re(4.5, 7, 15, 14.5, 3) + re(7.5, 14, 9, 4.5, 1), t: "M9 7V5a3 3 0 0 1 6 0v2", c: NARANJA },
  naipe: { d: re(4.5, 2, 15, 20, 2.2) + pico(12, 12.3, 5.2), c: BLANCO },
  no: { d: "M5.2 2.8L12 9.6l6.8-6.8 2.4 2.4L14.4 12l6.8 6.8-2.4 2.4L12 14.4l-6.8 6.8-2.4-2.4L9.6 12 2.8 5.2z", c: ROJO },
  oculto: { d: ci(12, 12, 3), t: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM4.5 20.5l15-17", c: CIELO },
  pausa: { d: re(5, 3.5, 5, 17, 1.2) + re(14, 3.5, 5, 17, 1.2), c: AMAR },
  pensar: { d: "M4 3h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 5v-5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" + ci(7.3, 9.5, 1.4) + ci(12, 9.5, 1.4) + ci(16.7, 9.5, 1.4), c: BLANCO },
  play: { d: "M6 3.2v17.6L21 12z", c: VERDE },
  rayo: { d: "M13.5 1.5L4 13.5h6L8.5 22.5 20 9.5h-6.5z", c: AMAR },
  regalo: { d: re(2.5, 8, 19, 4, .8) + re(4, 13, 16, 8.5, 1) + "M10.7 8h2.6v4h-2.6zM10.7 13h2.6v8.5h-2.6z", t: "M12 7.5C9 7.5 6.5 6.2 7.5 4.2S11.5 4.2 12 7.5c.5-3.3 3.5-5.3 4.5-3.3S15 7.5 12 7.5z", c: ROJO },
  reloj: { d: ci(12, 12, 9.7) + "M10.9 6h2.2v5.4l3.6 2.2-1.1 1.9-4.7-2.8z", c: BLANCO },
  risa: { d: CARA + "M6.5 13h11a5.5 5.5 0 0 1-11 0z", c: AMAR },
  salir: { d: "M3 3h9v3H6v12h6v3H3zM10 10.4h6V6.5l6 5.5-6 5.5v-3.9h-6z", c: ROJO },
  saltar: { d: "M3 4.5l8 6V4.5l10 7.5-10 7.5v-6l-8 6z", c: CIELO },
  si: { d: "M9.3 19.5L2.5 12.7l2.9-2.9 3.9 3.9 9.3-9.3 2.9 2.9z", c: VERDE },
  sinsenal: { d: re(6, 2, 12, 20, 2.2) + re(8.2, 4.8, 7.6, 12.2, .5), t: "M3 4l18 16", c: ROJO },
  tornado: { t: "M3 4.5h18M6 9h13M8.5 13.5h8M9.5 18h4.5M11 21.5h1", c: LILA },
  triste: { d: CARA + "M7.3 17.4c1-2 2.7-3.2 4.7-3.2s3.7 1.2 4.7 3.2l-1.7.8c-.7-1.3-1.7-2-3-2s-2.3.7-3 2z", c: CIELO },
  trofeo: { d: "M6.5 2.5h11v6.2a5.5 5.5 0 0 1-4.2 5.3v3.2h3.2v4h-9v-4h3.2V14a5.5 5.5 0 0 1-4.2-5.3z", t: "M6.5 5h-3c0 3 1 5 3.6 5.3M17.5 5h3c0 3-1 5-3.6 5.3", c: AMAR },
  tv: { d: re(2, 3.5, 20, 14, 2) + re(4.3, 5.8, 15.4, 9.4, .8) + re(7.5, 19, 9, 2.2, .6), c: CIELO },
  vaso: { d: "M4.5 8h15l-1.9 13.5H6.4zM7 12.5l.3 2.5h9.4l.3-2.5z", t: "M12 8l2-5.5h3.5", c: NARANJA },
  voto: { d: re(2.5, 11, 19, 10.5, 1.5) + re(7.5, 13.3, 9, 2, .5) + "M8 2h8v7.5H8z", c: CIELO },
} satisfies Record<string, { d?: string; t?: string; c: string }>;

export type IcoId = keyof typeof DIBUJOS;
export const ICO_IDS = Object.keys(DIBUJOS) as IcoId[];

interface Props { id: IcoId; /** Con su color propio (sobre placas oscuras); sin esto toma el del texto. */ color?: boolean; className?: string; x?: number; y?: number; width?: number; height?: number }
export function Ico({ id, color, className = "", ...caja }: Props) {
  const p: { d?: string; t?: string; c: string } = DIBUJOS[id];
  return (
    <svg className={`ico ${className}`.trim()} viewBox="0 0 24 24" aria-hidden="true" style={color ? { color: p.c } : undefined} {...caja}>
      {p.d && <path d={p.d} fill="currentColor" fillRule="evenodd" />}
      {p.t && <path d={p.t} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

/** Los avisos que ya vienen armados como texto («🔒 Tienes candado…») cambian su símbolo del principio por el ícono. */
const DE_SIMBOLO: Record<string, IcoId> = { "🍹": "vaso", "🔒": "candado", "✦": "brillo", "⚄": "dado", "⌛": "espera", "◷": "reloj", "↶": "cambio", "◉": "escudo", "⇢": "saltar" };
export function ConIco({ children }: { children: string }): ReactNode {
  const i = children.indexOf(" "), id = DE_SIMBOLO[children.slice(0, i)];
  return id ? <><Ico id={id} />{children.slice(i)}</> : children;
}
