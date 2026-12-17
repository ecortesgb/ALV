// «Esperando a…»: pasados los 20 s de espera de la ronda, TODOS ven a quién falta (la TV y cada celular), no solo el anfitrión.
import type { Publico } from "./texto";

/** Nombres de quienes se espera y aún no contestan. */
export function quienFalta(v: Pick<Publico, "esperados" | "contestaron" | "jugadores">): string[] {
  return v.esperados.filter(j => !v.contestaron.includes(j)).map(j => v.jugadores.find(p => p.id === j)?.nombre ?? "alguien");
}

export function EsperandoA({ v, vencida, tv = false }: { v: Publico; vencida: boolean; tv?: boolean }) {
  if (!vencida || v.fase !== "contestando" || v.pausada) return null;
  const nombres = quienFalta(v);
  if (!nombres.length) return null;
  return <p className={"es-espera" + (tv ? " tv" : "")} role="status">⏳ Esperando a <b>{nombres.join(", ")}</b></p>;
}
