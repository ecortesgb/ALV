// ALV Tablero: la ciudad en 3D que comparten la TV y el celular. Cada quien parado en su casilla; quien tiró camina
// casilla por casilla (los pasos salen de `tablero.camino`). Solo lee la vista pública.
import { useRef } from "react";
import { colorDe } from "../../app/colorJugador";
import { Escena3D, enEscena, type EnEscena } from "../../app/figura3d";
import { enTurno } from "../../engine/tablero/tablero";
import { useLugar3D } from "../../foro/ambiente";
import type { Miembro } from "../../servicios/enlace";
import type { Publico } from "../general/texto";
import { CASILLAS_ESCENA, tramoNuevo } from "./logica";

export function EscenaCiudad({ v, miembros, className }: { v: Publico; miembros: Miembro[]; className?: string }) {
  const t = v.tablero!;
  const ids = v.jugadores.map(j => j.id);
  // La primera vez no se anima la última tirada: las figuras ya están donde llegaron.
  const visto = useRef<ReturnType<typeof tramoNuevo>["visto"]>(t.camino ? { tirada: t.camino.n, pasos: t.camino.casillas.length, envios: 0 } : null);
  const mov = useRef<{ id: string; camino: number[]; n: number } | null>(null);
  const r = tramoNuevo(visto.current, t.camino);
  if (r.mover) { visto.current = r.visto; mov.current = r.mover; }
  const turno = enTurno(t);
  const figuras: EnEscena[] = ids.filter(id => !t.jugadores[id]?.fuera).map(id => ({
    ...enEscena(id, miembros.find(m => m.id === id)?.figura ?? null), color: colorDe(id, ids)?.base, casilla: t.jugadores[id]?.casilla ?? 0,
    foco: id === turno && t.etapa.e !== "minijuego" && t.etapa.e !== "final",
  }));
  const et = t.etapa;
  const sigue = et.e === "casilla" && (et.tipo === "social" || et.tipo === "duelo") ? turno : null;
  const lugar = useLugar3D("noche", Math.max(0, ids.indexOf(turno ?? "")), { lugar: "ciudad" });
  return <Escena3D modo="ciudad" lugar={lugar} figuras={figuras} casillas={CASILLAS_ESCENA} corona={t.corona} sigue={sigue} mover={mov.current} className={className ?? "tb-3d"} />;
}
