// ¿Este jugador tiene algo suyo que ver o contestar ahora? Si no, su celular se queda como mando (Elías, 24 dic 2026).
import { RISA } from "../content/risa";
import { conBotones } from "../juegos/general/contestaMando";
import type { Publico } from "../juegos/general/texto";

/** `secreto`: lo privado que llegó para esta persona en la ronda. `soloPantalla`: juego que se lleva completo en la pantalla. */
export function necesitaCelular(v: Publico, yo: string, o: { explicando: boolean; soloPantalla: boolean; secreto: boolean; ultimaOportunidad?: string; /** Es un mando: lo que se contesta con ✕ ○ △ □ no lo saca de su control. */ mando?: boolean }): boolean {
  if (v.pausada || o.explicando || v.juegoId === "copas") return false;
  // El anfitrión que solo conduce: en Jeopardy lee ahí la pregunta y la respuesta; en los demás, marca quién ganó (26 dic).
  if (!v.jugadores.some(j => j.id === yo)) return v.control === yo && v.fase === "contestando"
    && (v.navidad?.juego === "jeopardy" || !o.soloPantalla && v.esperados.includes(yo) && !v.contestaron.includes(yo));
  if (o.mando && conBotones(v) && o.ultimaOportunidad !== yo) return false;
  if (v.navidad?.juego === "regalos") return false;
  // Jeopardy: cada quien escoge, pide la palabra y contesta desde su celular (Elías, 25 dic).
  if (v.navidad?.juego === "jeopardy") return v.fase === "contestando";
  // Trivia: tu respuesta y si acertaste se quedan en tu celular hasta la siguiente pregunta (25 dic).
  if (v.motor === "trivia") return v.fase === "contestando" ? v.esperados.includes(yo) || v.contestaron.includes(yo) : v.fase === "revelada";
  if (v.impostor?.etapa === "papeles" && v.impostor.palabras || v.aldeanos?.etapa === "papeles") return true;
  if (o.ultimaOportunidad === yo) return true;
  // Los físicos se llevan en la pantalla: el celular solo sirve para lo que nadie más debe ver o hacer.
  const s = v.motor === "fisico" ? v.seleccion as { castigo?: { jugador: string; estado: string }; reloj?: Record<string, number> } | undefined : undefined, muestra = RISA[v.juegoId]?.muestra;
  if (s?.castigo?.estado === "pregunta" && s.castigo.jugador === yo) return true;
  if (v.fase !== "contestando") return false;
  if (v.motor === "fisico" && !o.soloPantalla) return muestra === "reloj" ? s?.reloj?.[yo] === undefined : muestra === "prohibida" ? v.esperados.includes(yo) : v.turnoDe === yo && o.secreto;
  // Mímica, dibujo, Jeopardy…: el celular solo sirve a quien le toca y tiene algo secreto (la palabra que dibuja o tararea).
  if (o.soloPantalla) return !v.navidad && v.turnoDe === yo && o.secreto;
  if (v.tablero) return v.turnoDe === yo || v.esperados.includes(yo) && !v.contestaron.includes(yo);
  return v.esperados.includes(yo) && !v.contestaron.includes(yo);
}
