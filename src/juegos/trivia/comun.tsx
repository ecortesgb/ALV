// Trivia ALV: lo que comparten el celular y la TV. La respuesta correcta solo llega en `revelado`.
import { Ico } from "../../ds/Ico";
import { TEMAS_TRIVIA } from "../../content/catalogo";
import { nombreDe, type Publico } from "../general/texto";
import { Ficha } from "../../pantallas/azotea/Mando";
import { FICHAS } from "../general/Botonera";
import { quienFalta } from "../general/espera";
import "./trivia.css";

export interface ReveladoTrivia {
  correcta: number; texto: string; aciertos: string[]; primero?: string; /** Qué respuesta eligió cada quien. */ elegidas?: Record<string, number>;
  castigos?: Record<string, { texto: string; trago?: boolean; contacto?: boolean }>;
}

export const reveladoTrivia = (v: Publico) => (v.fase === "revelada" ? (v.revelado as ReveladoTrivia | undefined) : undefined);
export const opcionesTrivia = (v: Publico) => (v.seleccion as { opciones?: string[] } | undefined)?.opciones ?? [];
export const temaTrivia = (v: Publico) => TEMAS_TRIVIA.find(t => t.id === v.carta?.tipo);

/** El más rápido, o que nadie acertó. Quién eligió cada respuesta ya sale en las opciones. */
export function Aciertos({ v, r }: { v: Publico; r: ReveladoTrivia }) {
  const sin = (v.ausentes ?? []).map(j => nombreDe(v, j));
  return <p className="tr-aciertos">
    {!r.aciertos.length ? <span>Nadie acertó esta vez</span> : r.primero && <span><Ico id="rayo" /> El más rápido: <b>{nombreDe(v, r.primero)}</b> <i>+3</i></span>}
    {sin.length > 0 && <span>Sin respuesta: {sin.length > 5 ? `${sin.slice(0, 4).join(", ")} y ${sin.length - 4} más` : sin.join(", ")}</span>}
  </p>;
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

/** «8 de 13 ya contestaron» y, cuando quedan pocos, a quién se espera. */
export function Cuenta({ v }: { v: Publico }) {
  const total = v.esperados.length, faltan = quienFalta(v), van = total - faltan.length;
  if (total < 2 || v.fase !== "contestando") return null;
  return (
    <div className="tr-cuenta" role="status">
      <b>{van}<small> de {total}</small></b>
      <span>{!faltan.length ? "¡Ya contestaron todos!" : van > 0 && faltan.length <= 3 ? `Falta${faltan.length > 1 ? "n" : ""} ${faltan.join(", ")}` : "ya contestaron"}</span>
      <i aria-hidden="true" style={{ "--va": van / total } as React.CSSProperties} />
    </div>
  );
}

/** Las cuatro respuestas de la TV; al revelar se marca la correcta y sale quién eligió cada una. */
export function Opciones({ v, opciones, correcta, elegidas }: { v: Publico; opciones: string[]; correcta?: number; elegidas?: Record<string, number> }) {
  const revelada = correcta !== undefined;
  return (
    <div className="tr-opciones">{opciones.map((t, i) => {
      const de = revelada ? Object.entries(elegidas ?? {}).filter(([, x]) => x === i).map(([j]) => nombreDe(v, j)) : [];
      return <div key={i} className={`tr-op bt4-color ${FICHAS[i]}` + (revelada ? (i === correcta ? " bien" : " apagada") : "")}>
        <Ficha b={FICHAS[i]!} /><span>{t}{de.length > 0 && <small>{de.length > 4 ? `${de.slice(0, 3).join(", ")} y ${de.length - 3} más` : de.join(", ")}</small>}</span>{revelada && i === correcta && <i aria-hidden="true"><Ico id="si" /></i>}
      </div>;
    })}</div>
  );
}
