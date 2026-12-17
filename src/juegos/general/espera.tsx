// «Esperando a…»: pasados los 20 s de espera de la ronda, TODOS ven a quién falta (la TV y cada celular), no solo el anfitrión.
import type { Publico } from "./texto";

/** Nombres de quienes se espera y aún no contestan. */
export function quienFalta(v: Pick<Publico, "esperados" | "contestaron" | "jugadores">): string[] {
  return v.esperados.filter(j => !v.contestaron.includes(j)).map(j => v.jugadores.find(p => p.id === j)?.nombre ?? "alguien");
}

/** `yo`: de quién es este celular; si falta esa persona, se le dice a ella. */
export function EsperandoA({ v, vencida, tv = false, yo }: { v: Publico; vencida: boolean; tv?: boolean; yo?: string }) {
  if (!vencida || v.fase !== "contestando" || v.pausada) return null;
  const nombres = quienFalta(v);
  if (!nombres.length) return null;
  if (yo && v.esperados.includes(yo) && !v.contestaron.includes(yo)) return <p className={"es-espera tu" + (tv ? " tv" : "")} role="status">⏳ <b>¡Faltas tú!</b> Te están esperando</p>;
  return <p className={"es-espera" + (tv ? " tv" : "")} role="status">⏳ Esperando a <b>{nombres.join(", ")}</b></p>;
}

/**
 * Se cayó el celular del anfitrión, que lleva la partida: se dice claro en vez de culpar a quien ya contestó.
 * `relevo`: quien la lleva mientras tanto; `soyYo`: es este celular.
 */
export function AnfitrionCaido({ nombre, tv = false, relevo, soyYo = false }: { nombre: string; tv?: boolean; relevo?: string; soyYo?: boolean }) {
  if (soyYo) return <p className="es-espera tu" role="status">🎮 <b>Ahora tú llevas la partida</b>: se desconectó {nombre}. Cuando vuelva, la retoma.</p>;
  if (relevo) return <p className={"es-espera" + (tv ? " tv" : "")} role="status">🎮 Se desconectó {nombre}. <b>{relevo} lleva la partida</b></p>;
  return <p className={"es-espera caido" + (tv ? " tv" : "")} role="alert">📵 <b>Se desconectó {nombre}</b>, que lleva la partida. Sigue en cuanto vuelva a abrir ALV.</p>;
}
