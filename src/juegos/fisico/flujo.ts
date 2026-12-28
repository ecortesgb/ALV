// Qué hacen ✕ ○ y □ en cada momento de un juego físico (sin pantalla). La persona que conduce solo contesta «lo logró» o
// «no»; los puntos, la siguiente carta y el cambio de turno salen de aquí. Cada botón manda sus jugadas en orden.
import { RISA } from "../../content/risa";
import type { Publico } from "../general/texto";
import type { SeleccionFisico } from "../../engine/partida";

export interface PasoFisico { b: "x" | "o" | "c"; texto: string; manda: unknown[] }
/** Cuántas seguidas puede llevar alguien en los juegos de cinco segundos antes de pasar el turno. */
export const RACHA = 3;
/** Lo que se gana al lograrlo: quien tiene el turno y, si aplica, quien lo acompaña. Sin anotar vale 1 y 0. */
const PREMIO: Record<string, [number, number]> = { "sin-decirla": [3, 0], "ni-si-ni-no": [3, 0], "el-mantel": [2, 0], "retrato-hablado": [2, 2], "el-taxi": [2, 1], "sopla-y-tira": [2, 0] };

/** Quien acompaña a quien tiene el turno (dibuja, maneja…): la persona que sigue, de su mismo equipo si hay. */
export function segundoVista(v: Publico): string | undefined {
  const suyos = v.grupos?.find(g => g.jugadores.includes(v.turnoDe ?? ""))?.jugadores ?? [];
  const ids = suyos.length > 1 ? suyos : v.jugadores.map(j => j.id), i = ids.indexOf(v.turnoDe ?? "");
  return i < 0 || ids.length < 2 ? undefined : ids[(i + 1) % ids.length];
}

/** «Para el reloj»: +2 al más cercano y +1 al segundo. */
export function premiosReloj(reloj: Record<string, number>, objetivo: number): unknown[] {
  const orden = Object.entries(reloj).sort((a, b) => Math.abs(a[1] - objetivo) - Math.abs(b[1] - objetivo));
  return orden.slice(0, 2).map(([jugador], i) => ({ puntos: { jugador, delta: 2 - i } }));
}

/** `queda`: segundos del cronómetro, o null si no se ha puesto. */
export function flujoFisico(v: Publico, queda: number | null): PasoFisico[] {
  if (v.fase !== "contestando") return [];
  const r = RISA[v.juegoId], s = (v.seleccion ?? { deltas: {} }) as unknown as SeleccionFisico, turno = r?.turno ? v.turnoDe : undefined;
  const crono = queda !== null || s.herr?.tipo === "cronometro", seg = r ? Math.max(5, r.segundos) : 60;
  const da = (jugador: string, delta: number) => ({ puntos: { jugador, delta } }), otro = { otro: true }, mostrar = { mostrar: true };
  const empezar: PasoFisico = { b: "x", texto: `¡Empezar! ${seg} s`, manda: [{ herramienta: "cronometro", segundos: seg }] };
  const otra: PasoFisico = { b: "c", texto: r ? `Cambiar ${r.etiqueta.toLowerCase()}` : "Otro reto", manda: [otro] };
  const fin: PasoFisico = { b: "x", texto: "Terminar ronda", manda: ["listo"] };

  if (r?.muestra === "reloj") {
    const pararon = Object.keys(s.reloj ?? {}).length;
    return pararon ? [{ b: "x", texto: pararon < v.jugadores.length ? "Cerrar y dar puntos" : "Dar puntos", manda: [...premiosReloj(s.reloj!, Number(v.carta?.tipo) * 1000), "listo"] }] : [otra];
  }
  if (turno) {
    // La palabra sale en la pantalla cuando quien adivina ya está de espaldas.
    if (r?.muestra === "pantalla" && !s.mostrar) return [{ b: "x", texto: "Mostrar en la pantalla", manda: [mostrar] }, otra];
    if (!crono) return [empezar, otra];
    if (v.juegoId === "chisme") return s.mostrar
      ? [{ b: "x", texto: "¡Llegó bien! +2 a todos", manda: [...v.jugadores.map(j => da(j.id, 2)), "listo"] }, { b: "o", texto: "Lo cambiaron", manda: ["listo"] }]
      : [{ b: "x", texto: "Mostrar el chisme", manda: [mostrar] }];
    if (seg <= 10) return [{ b: "x", texto: "¡Bien! +1", manda: [da(turno, 1), (s.vuelta ?? 1) >= RACHA ? "listo" : otro] }, { b: "o", texto: "Falló", manda: ["listo"] }];
    if (v.juegoId === "pinzas") return queda === 0 ? [{ ...fin, texto: "Siguiente turno" }]
      : [{ b: "x", texto: "¡Adivinaron! +1", manda: [da(turno, 1), otro] }, { b: "o", texto: "Pasar palabra", manda: [otro] }];
    const [suyo, de2] = PREMIO[v.juegoId] ?? [1, 0], otroId = de2 ? segundoVista(v) : undefined;
    return [{ b: "x", texto: `¡Lo logró! +${suyo}`, manda: [da(turno, suyo), ...(otroId ? [da(otroId, de2)] : []), "listo"] }, { b: "o", texto: "No lo logró", manda: ["listo"] }];
  }
  if (r && (r.muestra === "mitad" || r.muestra === "reves")) return [s.mostrar ? fin : { b: "x", texto: "Mostrar respuesta", manda: [mostrar] }, otra];
  if (!crono) return [empezar, otra];
  if (r?.muestra === "prohibida" && !s.mostrar) return [{ b: "x", texto: "Mostrar la prohibida", manda: [mostrar] }];
  return [fin, otra];
}
