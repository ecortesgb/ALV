// Vida de VARIOS jugadores desde un mismo aparato (Personajes vivos, 22 dic 2026): en Local el celular del anfitrión
// decide por todos los de la sala; en línea, cada celular por su jugador y los que sostiene; en la TV, su fila de la mesa.
// Un director por jugador con su personalidad; cada uno empieza con un desfase al azar y entre dos movimientos de la
// sala pasa al menos `separacionMs`, para que nunca se muevan todos a la vez (no parece coreografía).
import { useEffect, useRef } from "react";
import { ESPACIADO, crearDirector, perfilEfectivo, vidaPermitida, type Accion, type Azar, type Contexto } from "./perfiles";
import { emitirVidaPropia } from "./vidaPerfil";
import type { FiguraV2 } from "../content/personaje";

export interface JugadorVida { id: string; figura: FiguraV2 | null | undefined }
export interface OpcionesVidaVarios {
  jugadores: JugadorVida[];
  contexto: Contexto;
  emitir: (id: string, a: Accion) => void;
  azar?: Azar;
  oculto?: () => boolean;
  separacionMs?: number;
}

const ocultoPorOmision = () => typeof document !== "undefined" && document.hidden;

/** Arranca los directores y devuelve con qué pararlos. */
export function crearVidaVarios(o: OpcionesVidaVarios): () => void {
  const azar = o.azar ?? Math.random, oculto = o.oculto ?? ocultoPorOmision, sep = o.separacionMs ?? 900;
  const relojes = new Set<ReturnType<typeof setTimeout>>();
  let ultima = -Infinity, vivo = true;
  for (const j of o.jugadores) {
    const perfil = perfilEfectivo(j.figura);
    if (!perfil) continue;
    const dir = crearDirector(perfil, azar, () => true, ESPACIADO[o.contexto]);
    const programar = (ms: number) => {
      const r = setTimeout(() => { relojes.delete(r); turno(); }, Math.max(0, Math.round(ms)));
      relojes.add(r);
    };
    const turno = () => {
      if (!vivo) return;
      const ahora = Date.now();
      if (ahora - ultima < sep) { programar(sep - (ahora - ultima)); return; } // alguien más se acaba de mover
      if (!oculto()) {
        const a = dir.decidir();
        if (a) { ultima = ahora; o.emitir(j.id, a); }
      }
      programar(dir.espera());
    };
    programar(dir.espera() * azar());
  }
  return () => { vivo = false; relojes.forEach(clearTimeout); relojes.clear(); };
}

/** Hook: vida de los jugadores que este aparato sostiene. Se rehace si cambian los jugadores o sus personalidades. */
export function useVidaVarios({ activo, jugadores, contexto, emitir = emitirVidaPropia }: {
  activo: boolean; jugadores: JugadorVida[]; contexto: Contexto; emitir?: (id: string, a: Accion) => void;
}) {
  const emitirVivo = useRef(emitir);
  emitirVivo.current = emitir;
  const clave = jugadores.map(j => `${j.id}:${perfilEfectivo(j.figura) ?? ""}`).join(",");
  const lista = useRef(jugadores);
  lista.current = jugadores;
  useEffect(() => {
    if (!activo || !clave || !vidaPermitida(contexto) || contexto === "tv") return;
    return crearVidaVarios({ jugadores: lista.current, contexto, emitir: (id, a) => emitirVivo.current(id, a) });
  }, [activo, clave, contexto]);
}
