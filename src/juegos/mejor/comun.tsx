// La mejor respuesta: lo que comparten el celular y la TV. Quién escribió cada opción solo llega en `revelado`.
import { TEMAS_MEJOR } from "../../content/catalogo";
import { nombreDe, type Publico } from "../general/texto";
import { tamanoLista } from "../verdadera/comun";

export interface ReveladoMejor {
  ganadoras: number[];
  opciones: { texto: string; autores: string[]; votos: string[] }[];
}

export const reveladoMejor = (v: Publico) => (v.fase === "revelada" ? (v.revelado as ReveladoMejor | undefined) : undefined);
export const temaMejor = (v: Publico) => TEMAS_MEJOR.find(t => t.id === v.carta?.tipo);

/** Lo que sumó cada quien en la ronda: 1 por voto y 1 más a la más votada. Quien no votó no suma (igual que en el motor). */
export function puntosMejor(r: ReveladoMejor): [string, number][] {
  const votaron = new Set(r.opciones.flatMap(o => o.votos));
  const p: Record<string, number> = {};
  r.opciones.forEach((o, i) => { for (const a of o.autores) if (votaron.has(a)) p[a] = (p[a] ?? 0) + o.votos.length + (r.ganadoras.includes(i) ? 1 : 0); });
  return Object.entries(p).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
}

/** Ya revelada: las más votadas primero, cada una con su autor y quién la eligió. */
export function RevelacionMejor({ v, r }: { v: Publico; r: ReveladoMejor }) {
  const filas = r.opciones.map((o, i) => ({ ...o, i })).sort((a, b) => b.votos.length - a.votos.length);
  const nombres = (ids: string[]) => ids.map(j => nombreDe(v, j)).join(", ");
  return (
    <>
      {/* Todos escribieron lo mismo: no hubo por quién votar y la ronda se cerró sola. */}
      {filas.length === 1 && filas[0]!.autores.length === v.jugadores.length && <p className="dsp ol vd-aviso">¡Todos pensaron igual! Sin puntos</p>}
      <div className={"vd-opciones" + tamanoLista(filas.length)}>{filas.map(o => {
        const gana = r.ganadoras.includes(o.i);
        return (
          <div key={o.i} className={"vd-op " + (gana ? "bien" : "falsa")}>
            <i aria-hidden="true">{gana ? "★" : "·"}</i>
            <span>{o.texto}</span>
            <em>{nombres(o.autores)} · {o.votos.length === 1 ? "1 voto" : `${o.votos.length} votos`}{o.votos.length ? ` (${nombres(o.votos)})` : ""}</em>
          </div>
        );
      })}</div>
      <ul className="vd-puntos">{puntosMejor(r).map(([j, n]) => <li key={j}><b>{nombreDe(v, j)}</b><i>+{n}</i></li>)}</ul>
    </>
  );
}
