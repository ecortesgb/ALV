// La verdadera: lo que comparten el celular y la TV. Quién escribió cada opción solo llega en `revelado`.
import { TEMAS_VERDADERA } from "../../content/catalogo";
import { nombreDe, type Publico } from "../general/texto";
import "./verdadera.css";

export interface ReveladoVerdadera {
  texto: string; correcta: number; aciertos: string[];
  opciones: { texto: string; autores: string[]; votos: string[] }[];
}

const LETRAS = "ABCDEFGHIJKLMNO"; // 14 personas más la verdadera
export const tamanoLista = (n: number) => (n > 5 ? " compacta" : "") + (n > 8 ? " muchas" : "");

export const reveladoVerdadera = (v: Publico) => (v.fase === "revelada" ? (v.revelado as ReveladoVerdadera | undefined) : undefined);
/** Las opciones a votar; sin ellas todavía se está escribiendo. */
export const opcionesVerdadera = (v: Publico) => (v.seleccion as { opciones?: string[] } | undefined)?.opciones;
export const temaVerdadera = (v: Publico) => TEMAS_VERDADERA.find(t => t.id === v.carta?.tipo);
/** Cuántas personas faltan por mandar lo que se les pide ahora. */
export const faltanVerdadera = (v: Publico) => v.esperados.filter(j => !v.contestaron.includes(j)).length;

/** Lo que sumó cada quien en la ronda: 2 por acertar y 1 por cada voto a su falsa. */
export function puntosDeLaRonda(r: ReveladoVerdadera): [string, number][] {
  const p: Record<string, number> = {};
  for (const j of r.aciertos) p[j] = (p[j] ?? 0) + 2;
  r.opciones.forEach((o, i) => { if (i !== r.correcta) for (const a of o.autores) p[a] = (p[a] ?? 0) + o.votos.length; });
  return Object.entries(p).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
}

/** El dato con su hueco. */
export function Dato({ v, tema }: { v: Publico; tema?: string }) {
  return <p className="vd-dato">{tema && <span className="vd-tema">{tema}</span>}{v.carta?.texto ?? "Sin datos para estos temas"}</p>;
}

/** Las opciones a votar. Con `alElegir` son botones (la propia va apagada); sin él, solo se ven. */
export function OpcionesVotar({ opciones, propia, mia, alElegir }: { opciones: string[]; propia?: number; mia?: number | null; alElegir?: (i: number) => void }) {
  return (
    <div className={"vd-opciones" + tamanoLista(opciones.length)}>{opciones.map((t, i) => {
      const esPropia = propia === i;
      const clase = "vd-op" + (mia === i ? " mia" : mia != null || esPropia ? " apagada" : "");
      const dentro = <><i aria-hidden="true">{LETRAS[i]}</i><span>{t}</span>{esPropia && <em>la tuya</em>}</>;
      return alElegir
        ? <button key={i} type="button" className={clase} aria-pressed={mia === i} disabled={mia != null || esPropia} onClick={() => alElegir(i)}>{dentro}</button>
        : <div key={i} className={clase}>{dentro}</div>;
    })}</div>
  );
}

/** Ya revelada: la verdadera primero y las falsas con su autor y cuántos cayeron. */
export function Revelacion({ v, r }: { v: Publico; r: ReveladoVerdadera }) {
  const filas = r.opciones.map((o, i) => ({ ...o, i })).sort((a, b) => (b.i === r.correcta ? 1 : 0) - (a.i === r.correcta ? 1 : 0) || b.votos.length - a.votos.length);
  const nombres = (ids: string[]) => ids.map(j => nombreDe(v, j)).join(", ");
  return (
    <>
      <div className={"vd-opciones" + tamanoLista(filas.length)}>{filas.map(o => {
        const bien = o.i === r.correcta;
        return (
          <div key={o.i} className={"vd-op " + (bien ? "bien" : "falsa")}>
            <i aria-hidden="true">{bien ? "✓" : "✗"}</i>
            <span>{o.texto}</span>
            <em>{bien ? (o.votos.length ? `La verdadera · ${nombres(o.votos)}` : "La verdadera · nadie la eligió") : `${nombres(o.autores)} · ${o.votos.length === 1 ? "1 voto" : `${o.votos.length} votos`}`}</em>
          </div>
        );
      })}</div>
      <ul className="vd-puntos">{puntosDeLaRonda(r).map(([j, n]) => <li key={j}><b>{nombreDe(v, j)}</b><i>+{n}</i></li>)}</ul>
    </>
  );
}
