// Trivia ALV: lo que comparten el celular y la TV. La respuesta correcta solo llega en `revelado`.
import { Ico } from "../../ds/Ico";
import { TEMAS_TRIVIA } from "../../content/catalogo";
import { nombreDe, type Publico } from "../general/texto";
import { Ficha, type Simbolo } from "../../pantallas/azotea/Mando";
import "./trivia.css";

/** Cada respuesta con su botón del control: ✕ azul, ○ rojo, △ verde y □ amarillo. */
const FICHAS: readonly Simbolo[] = ["x", "o", "t", "c"];

export interface ReveladoTrivia {
  correcta: number; texto: string; aciertos: string[]; primero?: string;
  castigos?: Record<string, { texto: string; trago?: boolean; contacto?: boolean }>;
}

export const reveladoTrivia = (v: Publico) => (v.fase === "revelada" ? (v.revelado as ReveladoTrivia | undefined) : undefined);
export const opcionesTrivia = (v: Publico) => (v.seleccion as { opciones?: string[] } | undefined)?.opciones ?? [];
export const temaTrivia = (v: Publico) => TEMAS_TRIVIA.find(t => t.id === v.carta?.tipo);

/** «Ana +3 · Beto +2», en el orden en que contestaron. */
export function Aciertos({ v, r }: { v: Publico; r: ReveladoTrivia }) {
  if (!r.aciertos.length) return <p className="tr-aciertos">Nadie acertó esta vez.</p>;
  return (
    <ul className="tr-aciertos">{r.aciertos.map(j => (
      <li key={j}><b>{nombreDe(v, j)}</b><i>{j === r.primero ? <>+3 <Ico id="rayo" /></> : "+2"}</i></li>
    ))}</ul>
  );
}

/** Castigos de la última pregunta. */
export function Castigos({ v, r }: { v: Publico; r: ReveladoTrivia }) {
  const lista = Object.entries(r.castigos ?? {});
  if (!lista.length) return null;
  return (
    <div className="tr-castigos">
      <span className="a-kick">Castigo al último lugar</span>
      {lista.map(([j, c]) => <p key={j}><b>{nombreDe(v, j)}:</b> {c.texto}{c.contacto ? " (puedes decir que no)" : ""}</p>)}
    </div>
  );
}

/** Las cuatro respuestas. Con `alElegir` son botones; al revelar se marca la correcta. */
export function Opciones({ opciones, correcta, mia, alElegir }: { opciones: string[]; correcta?: number; mia?: number | null; alElegir?: (i: number) => void }) {
  const revelada = correcta !== undefined;
  return (
    <div className="tr-opciones">{opciones.map((t, i) => {
      const clase = "tr-op n" + i + (revelada ? (i === correcta ? " bien" : " apagada") : mia === i ? " mia" : mia != null ? " apagada" : "");
      const dentro = <><Ficha b={FICHAS[i]!} /><span>{t}</span>{revelada && i === correcta && <i aria-hidden="true">✓</i>}</>;
      return alElegir
        ? <button key={i} type="button" className={clase} data-b={FICHAS[i]} data-firme aria-pressed={mia === i} disabled={mia != null} onClick={() => alElegir(i)}>{dentro}</button>
        : <div key={i} className={clase}>{dentro}</div>;
    })}</div>
  );
}
