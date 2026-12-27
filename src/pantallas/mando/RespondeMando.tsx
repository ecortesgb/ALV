// El mando contesta (Elías, 26 dic 2026): mientras a esta persona le toca, ✕ ○ △ □ mandan su respuesta en vez de mover el
// menú de la pantalla. Espera lo mismo que la pantalla: nadie contesta antes de que la botella se detenga.
import { useEffect, useState, type ReactNode } from "react";
import { respuestasDe, type Respuesta } from "../../juegos/general/contestaMando";
import { reveladoTrivia } from "../../juegos/trivia/comun";
import { nombreDe, type Publico } from "../../juegos/general/texto";
import { usePaso } from "../FilaMesa";

export interface JuegoMando { v: Publico; /** Quienes juegan desde este celular: el dueño primero. */ gente: string[]; mandar: (jugador: string, r: Respuesta) => Promise<boolean> }
export interface Contesta { ops: Respuesta[]; elegir: (r: Respuesta) => void }

export function RespondeMando({ v, gente, mandar, alCambiar, children }: JuegoMando & { alCambiar: (c: Contesta | null) => void; /** Lo que dice el mando cuando no hay nada que contestar. */ children: ReactNode }) {
  const { paso } = usePaso(v), [previa, setPrevia] = useState<{ c: string; e: "a" | "b" }>(), [enviado, setEnviado] = useState("");
  const listo = paso !== "gira" && paso !== "foco", yo = gente.find(j => respuestasDe(v, j).length > 0);
  const clave = `${v.ronda}|${yo}|${v.verdadReto?.etapa ?? ""}|${v.carta?.id ?? ""}|${v.efectos?.segundo ?? ""}|${!!v.efectos?.caminos}`;
  const antes = previa?.c === clave ? previa.e : undefined, ops = listo && yo && enviado !== clave ? respuestasDe(v, yo, antes) : [];
  useEffect(() => {
    alCambiar(ops.length ? { ops, elegir: r => {
      const val = r.datos.valor as { eleccion?: "a" | "b"; prediccion?: string } | undefined;
      if (val?.eleccion && !val.prediccion) { setPrevia({ c: clave, e: val.eleccion }); return; }
      setEnviado(clave); const soltar = () => setEnviado(x => (x === clave ? "" : x));
      void mandar(yo!, r).then(ok => { if (!ok) soltar(); }); setTimeout(soltar, 5000); // si no llegó, se puede volver a apretar
    } } : null);
  }, [clave, antes, ops.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => alCambiar(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const otro = yo && yo !== gente[0] ? `${nombreDe(v, yo)}: ` : "", t = reveladoTrivia(v);
  if (t && v.motor === "trivia" && v.jugadores.some(j => j.id === gente[0])) return <><b>{t.aciertos.includes(gente[0]!) ? "¡Acertaste!" : "Esta no fue"}</b><small>{v.puntos[gente[0]!] ?? 0} puntos</small></>;
  if (!yo || !listo) return <>{children}</>;
  if (enviado === clave) return <><b>¡Listo!</b><small>Mira la pantalla</small></>;
  const pide = antes ? `¿Qué eligió ${nombreDe(v, v.jugadores.find(j => j.id !== yo)?.id)}?` : v.verdadReto?.etapa === "calificar" ? `¿Cómo le fue a ${nombreDe(v, v.verdadReto.responde)}?` : `${otro || "¡Te toca!"}`;
  return <><b className="pad-toca">{pide}</b><small>Usa los botones</small></>;
}
