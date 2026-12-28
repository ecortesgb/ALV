// La gente en la TV como en la lámina que aprobó Elías (27 dic 2026): cada quien de pie donde diga acomodo.ts, con su letrero bajo
// los pies; en círculo si son muchos. La usan los juegos de mesa (FilaMesa.tsx), El impostor, Aldeanos, Jeopardy, regalos y tablero.
import type { CSSProperties, ReactNode } from "react";
import { colorDe, varsColor } from "../app/colorJugador";
import { Escena3D, enEscena, type EnEscena, type Momento, type RondaEscena } from "../app/figura3d";
import type { FiguraV2 } from "../content/personaje";
import type { Publico } from "../juegos/general/texto";
import { MAX_CUERPO, acomodo, piesDe, type Escena, type Lugar } from "./acomodo";
import { FichaJugador } from "./lobby/Ficha";
import { NombreJugador } from "./comun";

export interface MiembroFila { id: string; figura?: FiguraV2 | null }
/** Lo de cada quien: su clase, el letrero sobre la cabeza, lo que lleva encima del cuerpo, su globo y lo que va junto al nombre (si no, sus puntos). */
export interface DeCada { clase?: string; rol?: string; dentro?: ReactNode; globo?: ReactNode; dato?: ReactNode; color?: ReturnType<typeof colorDe> }

export function Lamina({ v, miembros, ids, lugares, escena, plano = "todos", clase = "", frente, precarga = [], momentos, de, a, cada, alElegir, children }: {
  v: Publico; miembros: MiembroFila[]; ids: string[]; lugares: Record<string, Lugar>; escena: Escena; plano?: string; clase?: string; frente?: (id: string) => boolean;
  /** Figuras que se van cargando aunque todavía estén en círculo. */ precarga?: (string | undefined)[]; momentos?: { id: string; cual: Momento; n: number }[]; de?: string; a?: string;
  cada?: (id: string, i: number) => DeCada; /** Cada personaje es un botón. */ alElegir?: (id: string) => void; children?: ReactNode }) {
  const todos = v.jugadores.map(j => j.id), figuraDe = (id: string) => miembros.find(m => m.id === id)?.figura ?? null;
  const cuerpos = ids.filter(id => lugares[id] && !lugares[id]!.cir), alto = typeof innerHeight === "number" ? innerHeight / 720 : 1;
  const figuras: EnEscena[] = ids.filter(id => cuerpos.includes(id) || precarga.includes(id)).map(id => ({ ...enEscena(id, figuraDe(id)), color: colorDe(id, todos)?.base, columna: ids.indexOf(id) }));
  return (
    <section className={`mf ${plano} e-${escena}${clase}` + (ids.length > MAX_CUERPO ? " en-circulos" : "")} aria-label="Jugadores">
      <Escena3D modo="ronda" figuras={figuras} columnas={ids.length} momentos={momentos} vida="mesa" className="mf-3d" fiesta={Object.values(v.puntos).reduce((s, n) => s + n, 0)}
        ronda={{ etapa: plano as RondaEscena["etapa"], centro: "nada", de, a, lugares: Object.fromEntries(cuerpos.map(id => { const l = lugares[id]!; return [id, [l.x / 1280, piesDe(l) / 720, l.h / 720, l.atras ? 1 : 0]]; })) }} />
      {children}
      <ul className="mf-rot">
        {ids.map((id, i) => {
          const l = lugares[id]; if (!l) return null;
          const c = cada?.(id, i) ?? {}, nombre = v.jugadores.find(j => j.id === id)?.nombre ?? "", color = c.color ?? colorDe(id, todos);
          return (
            <li key={id} className={"mf-j" + (c.clase ? " " + c.clase : "") + (frente?.(id) ? " frente" : "") + (l.cir ? " cir" : "") + (l.atras ? " atras" : "")} style={{ ...varsColor(color), left: `${l.x / 12.8}%`, bottom: `${l.y / 7.2}%`, "--n": `${(l.n / 7.2).toFixed(2)}vh`, "--h": `${(l.h / 7.2).toFixed(2)}vh` } as CSSProperties} aria-label={`${nombre}: ${v.puntos[id] ?? 0} puntos`}>
              {alElegir && <button type="button" className="mf-toca" aria-label={`Puntos de ${nombre}`} onClick={() => alElegir(id)} />}
              {c.rol && <span className="mf-rol">{c.rol}</span>}
              <span className="mf-cuerpo">
                {l.cir && <FichaJugador id={id} figura={figuraDe(id)} nombre={nombre} color={color} tamano={Math.round(l.h * alto)} soloCara />}
                {c.dentro}
                {c.globo && <span className="mf-globo">{c.globo}</span>}
              </span>
              <span className="mf-nom"><NombreJugador nombre={nombre} figura={figuraDe(id)} />{c.dato !== undefined ? c.dato : <b className="mf-pts">{v.puntos[id] ?? 0}</b>}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Una pantalla completa de la TV: la gente y, encima, lo que se lee (`.tn`, turnoTv.css). `a` y `de` protagonizan. */
export function PantallaLamina({ escena, a, de, mover, children, encima, ...r }: Omit<Parameters<typeof Lamina>[0], "lugares" | "frente" | "precarga" | "children" | "plano"> & {
  /** Últimos retoques a los lugares. */ mover?: (l: Record<string, Lugar>) => Record<string, Lugar>; /** Lo que se lee. */ children?: ReactNode; /** Sobre todo lo demás. */ encima?: ReactNode }) {
  const l = acomodo(r.ids, escena, a, de), lugares = mover ? mover(l) : l;
  const plano = escena === "reto" || escena === "duelo" || escena === "centro" ? escena : "todos";
  return <div className="ms ms-tv ms-fila lm">
    <Lamina {...r} escena={escena} plano={plano} a={a} de={de} clase={" mf-turno" + (r.clase ?? "")} lugares={lugares} precarga={[a, de]} frente={id => escena !== "fila" && escena !== "votos" && (id === a || id === de)} />
    <div className="tn">{children}</div>
    {encima}
  </div>;
}
