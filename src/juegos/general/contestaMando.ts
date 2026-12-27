// Lo que se contesta con ✕ ○ △ □ desde el mando, sin sacar a nadie de su control (Elías, 26 dic 2026). La pantalla enseña
// las mismas opciones. Lo que se escribe o es secreto (palabras, papeles, votos entre muchos) sigue en el celular.
import { VR_PUNTOS } from "../../engine/partida";
import type { Simbolo } from "../../pantallas/azotea/Mando";
import type { Publico } from "./texto";

export interface Respuesta { b: Simbolo; texto: string; sub?: string; tipo: "contestar" | "carta"; datos: Record<string, unknown> }
const r = (b: Simbolo, texto: string, valor: unknown, sub?: string): Respuesta => ({ b, texto, sub, tipo: "contestar", datos: { valor } });
const LUGAR: readonly Simbolo[] = ["x", "o", "t", "c"];
const puntos = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + `${Math.abs(n)} ${Math.abs(n) === 1 ? "punto" : "puntos"}`;

/** ¿Este juego se contesta completo con el mando? */
export const conBotones = (v: Publico): boolean => !!v.verdadReto || ["trivia", "votacion", "confesion"].includes(v.motor)
  || !v.verdadReto && ["turnos-cartas", "botella", "ruleta", "dados"].includes(v.motor);

/** Las opciones de `yo` en este momento; vacío si no le toca. `previa`: en ¿Qué prefieres? de dos, lo que ya eligió y ahora adivina. */
export function respuestasDe(v: Publico, yo: string, previa?: "a" | "b"): Respuesta[] {
  if (v.fase !== "contestando" || v.pausada || !conBotones(v)) return [];
  const caminos = v.efectos?.caminos;
  if (caminos) return (v.verdadReto?.responde ?? v.turnoDe) === yo ? caminos.map((c, i) => ({ b: i ? "c" : "x", texto: c.texto, tipo: "carta", datos: { que: "camino", i } })) : [];
  if (!v.esperados.includes(yo) || v.contestaron.includes(yo)) return [];
  const vr = v.verdadReto;
  if (vr) {
    if (vr.etapa === "elegir") return [
      ...(vr.verdadUsada.includes(yo) ? [] : [r("x", "Verdad", { elige: "verdad" }, puntos(VR_PUNTOS.verdad))]), r("o", "Reto", { elige: "reto" }, puntos(VR_PUNTOS.reto))];
    const reto = vr.eleccion === "reto";
    if (vr.etapa === "fuente") return [r("x", "Dame una idea", { fuente: "app" }, "Sale en la pantalla"), r("c", reto ? "Yo pongo el reto" : "Yo hago la pregunta", { fuente: "voz" }, "En voz alta")];
    if (vr.etapa === "calificar") return [r("t", reto ? "Lo cumplió" : "Respondió bien", "cumplio", puntos(reto ? VR_PUNTOS.reto : VR_PUNTOS.verdad)),
      r("o", reto ? "No lo cumplió" : "Respondió mal", "no", puntos(0)), r("c", "Tomó", "tomo", puntos(VR_PUNTOS.tomar))];
    return [];
  }
  switch (v.motor) {
    case "trivia": return ((v.seleccion as { opciones?: string[] } | undefined)?.opciones ?? []).slice(0, 4).map((t, i) => r(LUGAR[i]!, t, i));
    case "confesion": return [r("x", "Sí lo he hecho", "si"), r("c", "Nunca", "no")];
    case "votacion": {
      const de = (e: "a" | "b") => (v.jugadores.length !== 2 ? e : previa ? { eleccion: previa, prediccion: e } : { eleccion: e });
      return [r("x", v.carta?.texto ?? "A", de("a")), r("c", v.carta?.opcionB ?? "B", de("b"))];
    }
    case "dados": return [r("t", "Lo cumplió", "cumplio", puntos(1)), v.drunk ? r("c", "Tomó algo", "tomo", puntos(0)) : r("o", "No lo hizo", "paso", puntos(-1))];
    default: return [r("t", "Lo cumplió", "cumplio", puntos(1)), r("o", "No lo cumplió", "paso", puntos(0))];
  }
}
/** De quién son los botones que enseña la pantalla: solo cuando le toca a una persona. */
export const quienContesta = (v: Publico): string | undefined => {
  const u = (v.efectos?.caminos ? [v.verdadReto?.responde ?? v.turnoDe ?? ""] : v.esperados.filter(j => !v.contestaron.includes(j)));
  return v.esperados.length === 1 || v.efectos?.caminos ? u[0] : undefined;
};
