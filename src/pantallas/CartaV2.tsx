// Carta v2 (maqueta cartas-alv, 31 dic 2026): la imagen trae escenario, marco y figura; aquí van logo, número, nombre, nivel, overall y
// categoría. En chico solo quedan nombre, número y overall. La luz de su edición sigue al ratón o al dedo.
import type { CSSProperties, PointerEvent } from "react";
import { arteCartaV2, emblemaCategoria, reintentarFoto } from "../app/portadas";
import { cartaV2, HABILIDADES, NOMBRE_EDICION, overall, type Edicion } from "../content/cartasV2";
import { CATEGORIAS, categoriaDe } from "../content/categoriasPersonajes";
import { insigniaDe, LOGO_SUBSAGA, numeroAlbum, subsagaDe, tresCifras, type Tarjeta } from "../personajes/integracion";
import { acomodaNombre } from "./nombreCarta";
import "./carta-v2.css";

const NIVEL = { omega: ["Omega", "#ffd23f"], alfa: ["Alfa", "#ff7d8c"], beta: ["Beta", "#7cc6ff"], gamma: ["Gamma", "#93e89c"] } as const;
export const nivelDe = (id: string): readonly [string, string] => { const n = insigniaDe(id)?.nivel; return n ? NIVEL[n] : ["", "#e3e7ef"]; };
const BRILLO: Readonly<Record<Edicion, readonly string[]>> = { comun: [], poco: [], rara: ["hielo"], epica: ["prisma"], legendaria: ["anillos"], unica: ["holo"] };
/** Sagas con logo propio en arte/tienda/sagas; las demás llevan el de LEGO. */
const CON_LOGO = new Set(["marvel", "dc", "star-wars", "harry-potter", "disney", "looney-tunes", "simpsons", "muppets", "plaza-sesamo", "futbol", "hora-de-aventura", "chicas-superpoderosas"]);
export const logoCarta = (t: Tarjeta): string => `${import.meta.env.BASE_URL}arte/tienda/sagas/${LOGO_SUBSAGA[subsagaDe(t.id, t.saga)?.id ?? ""] ?? (CON_LOGO.has(t.saga) ? t.saga : "lego")}.webp`;

/** Hay carta v2 de esta figura: su dato y sus tres imágenes. */
export const hayCartaV2 = (id: string): boolean => !!cartaV2(id) && !!arteCartaV2(id);

const luz = (e: PointerEvent<HTMLElement>) => {
  const c = e.currentTarget, b = c.getBoundingClientRect(), l = (v: number) => Math.max(-1, Math.min(1, v)).toFixed(2);
  c.style.setProperty("--x", l((e.clientX - b.left) / b.width * 2 - 1)); c.style.setProperty("--y", l((e.clientY - b.top) / b.height * 2 - 1));
};
const sinLuz = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.removeProperty("--x"); e.currentTarget.style.removeProperty("--y"); };

export function CartaV2({ tarjeta, revelada = false, revelado, precio }: { tarjeta: Tarjeta; revelada?: boolean; /** Festejo al salir en un sobre. */ revelado?: string; precio?: number }) {
  const id = tarjeta.id, c = cartaV2(id), a = arteCartaV2(id);
  if (!c || !a) return null;
  const n = numeroAlbum(id), [nivel, color] = nivelDe(id), total = overall(c), cat = CATEGORIAS.find(x => x.id === categoriaDe(id)), emblema = cat && emblemaCategoria(cat.id);
  const grande = acomodaNombre(c.nombre, 40 + (nivel ? 0 : 9), 6.4, 3.7, 4.3), chica = acomodaNombre(c.nombre, c.edicion === "rara" ? 66 : 72, 9.4, 4.7, 4.7);
  const lineas = (l: readonly string[]) => l.map((s, k) => <span key={k}>{s}</span>);
  return <span className={"t-carta t-carta-personaje cv " + c.edicion} role="img" data-revelado={revelado}
    aria-label={[tarjeta.nombre, n && `número ${n}`, NOMBRE_EDICION[c.edicion], nivel && `nivel ${nivel}`, `overall ${total}`, cat?.nombre].filter(Boolean).join(", ")}
    style={{ "--fs": grande.letra.toFixed(2) + "cqw", "--fc": chica.letra.toFixed(2) + "cqw", "--nv": color, "--p": total, "--mf": `url("${a.fondo}")`, "--mm": `url("${a.marco}")` } as CSSProperties}
    onPointerMove={luz} onPointerLeave={sinLuz} onPointerCancel={sinLuz}>
    <img className="cv-arte" src={a.arte} alt="" decoding="async" loading={revelada ? "eager" : "lazy"} draggable={false} onError={reintentarFoto} />
    {BRILLO[c.edicion].map(b => <i key={b} className={"cv-luz fondo " + b} />)}<i className="cv-luz marco" />
    <img className="cv-logo" src={logoCarta(tarjeta)} alt="" decoding="async" loading="lazy" draggable={false} />
    {n && <span className="cv-num">{tresCifras(n)}</span>}
    <span className="cv-nom">{lineas(grande.lineas)}{c.real && grande.lineas.length < 2 && <small>{c.real}</small>}</span>
    <span className={"cv-nom chico" + (chica.lineas.length > 1 ? " dos" : "")}>{lineas(chica.lineas)}</span>
    {nivel && <span className="cv-niv">{nivel}</span>}
    <span className="cv-ovr"><b>{total}</b></span>
    {emblema && <span className="cv-cat"><img src={emblema} alt="" decoding="async" loading="lazy" draggable={false} /></span>}
    {precio ? <span className="t-arte-precio">{precio} monedas</span> : null}
  </span>;
}

/** Overall, nivel y las seis barras. */
export function Habilidades({ id }: { id: string }) {
  const c = cartaV2(id); if (!c) return null;
  const [nivel, color] = nivelDe(id);
  return <div className="cv-habs" role="group" aria-label="Habilidades" style={{ "--nv": color } as CSSProperties}>
    <b className="tot">{overall(c)}<small>{nivel || "Overall"}</small></b>
    {HABILIDADES.map((h, k) => <span key={h}>{h}<b>{c.habilidades[k]}</b><i style={{ width: c.habilidades[k] + "%" }} /></span>)}
  </div>;
}
