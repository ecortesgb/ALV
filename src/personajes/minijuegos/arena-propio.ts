// Con qué dispara, qué carga y de qué se cuelga cada personaje de la Arena (28 dic 2026). Sale de los poderes de su ficha.
// El disparo propio sustituye a la pistola solo en lo que se ve: pega, tarda y se recarga igual (ARMAS.pistola en arena.ts).
export type TipoTiro = "rayo" | "chispa" | "fuego" | "hielo" | "magia" | "red" | "bate" | "flecha" | "carta" | "laser";
export type DeDonde = "mano" | "ojos" | "pecho" | "martillo" | "arma";
export interface Propio { tipo: TipoTiro; de: DeDonde; nombre: string; color: string }
interface Ficha { id: string; nombre: string; efectos?: readonly { tipo?: string; modo?: string; desde?: string; color?: string }[] }

const DE_EFECTO: Readonly<Record<string, [TipoTiro, string]>> = { rayo: ["rayo", "#7fd8ff"], electrico: ["chispa", "#8fd0ff"], fuego: ["fuego", "#ff7a2a"], hielo: ["hielo", "#a5ecff"], hechizo: ["magia", "#ffb347"], telarana: ["red", "#eef3ff"] };
const MURCIELAGO = /^(the-batman|batman|batgirl|robin|nightwing|bruce-wayne)/;
const ARANA = /^(spider|superior-spider|miles|peter-parker|gwen|venom|carnage)/;
/** Su poder no es un disparo (la Fuerza, un gancho, unas garras): usan arma. */
const CON_ARMA = /^(darth|luke|obi-wan|yoda|leia|rey|kylo|ahsoka|mace|anakin|grogu|doc-brown|daredevil|gata-negra|doctor-octopus|buitre)/;
const COLOR = /^#[0-9a-f]{6}$/i;

/** Con qué dispara sin tomar un arma; nulo si usa pistola. */
export function propioDe(id: string, lista: readonly Ficha[] | undefined): Propio | null {
  if (/^(thor|jane-foster)/.test(id)) return { tipo: "chispa", de: "martillo", nombre: "Rayos", color: "#8fd0ff" };
  if (MURCIELAGO.test(id)) return { tipo: "bate", de: "mano", nombre: "Batarangs", color: "#aeb8cc" };
  if (/^hawkeye/.test(id)) return { tipo: "flecha", de: "mano", nombre: "Flechas", color: "#c79bff" };
  if (/^gambito/.test(id)) return { tipo: "carta", de: "mano", nombre: "Cartas", color: "#ff5bd0" };
  if (/^(mandaloriano|jango|boba|han-solo|star-lord)/.test(id)) return { tipo: "laser", de: "arma", nombre: "Bláster", color: /^mand|^star/.test(id) ? "#ffb347" : "#ff4a3a" };
  if (CON_ARMA.test(id)) return null;
  for (const p of lista ?? []) for (const x of p.efectos ?? []) {
    const d = x.tipo && Object.hasOwn(DE_EFECTO, x.tipo) ? DE_EFECTO[x.tipo]! : null; if (!d || (d[0] === "fuego" && (x.modo === "cuerpo" || x.modo === "cabeza"))) continue;
    return { tipo: d[0], de: x.desde === "cabeza" ? "ojos" : x.desde === "torso" ? "pecho" : "mano", nombre: p.nombre, color: COLOR.test(x.color ?? "") ? x.color! : d[1] };
  }
  // Estas figuras todavía no traen poderes en su ficha.
  if (/^ciclope/.test(id)) return { tipo: "rayo", de: "ojos", nombre: "Rayo óptico", color: "#ff2a2a" };
  return /^iron-man/.test(id) ? { tipo: "rayo", de: "mano", nombre: "Repulsor", color: "#9fe8ff" } : null;
}
/** De qué se cuelga para columpiarse; nulo si no puede. Quien vuela no lo necesita. */
export const cableDe = (id: string): "red" | "cable" | null => (ARANA.test(id) ? "red" : MURCIELAGO.test(id) || /^(daredevil|black-widow|gata-negra|mujer-maravilla|doctor-octopus)/.test(id) ? "cable" : null);
/** Cuántas armas carga además de la suya: con mochila cinco, sin ella dos. La lleva quien pelea con armas. */
export const CUPO = { mochila: 5, sin: 2 } as const;
export const llevaMochila = (p: Propio | null) => !p || p.de === "arma";
