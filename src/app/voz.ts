// La voz de este aparato: una sola a la vez. Sigue sonando aunque se cierre el chat o empiece el juego.
import { useEffect, useState, useSyncExternalStore } from "react";
import { entrarVoz, mirarVoz, type EnVoz, type Voz } from "../servicios/voz";
import { aviso } from "../pantallas/comun";

interface Estado { canal: string | null; titulo: string; entrando: boolean; gente: EnVoz[]; fallan: string[]; mudo: boolean }
const FUERA: Estado = { canal: null, titulo: "", entrando: false, gente: [], fallan: [], mudo: false };
let estado = FUERA, voz: Voz | null = null, turno = 0;
const oyentes = new Set<() => void>();
const fijar = (e: Partial<Estado>) => { estado = { ...estado, ...e }; oyentes.forEach(f => f()); };
export const useVoz = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => estado);

export function salirDeVoz() { turno++; voz?.salir(); voz = null; fijar(FUERA); }
export function silenciar() { if (!voz) return; const mudo = !estado.mudo; voz.mudo(mudo); fijar({ mudo }); }
/** Entra a la voz de ese canal; si ya estaba en otra, la deja. */
export async function hablarEn(canal: string, titulo: string, yo: { id: string; nombre: string }): Promise<boolean> {
  salirDeVoz();
  const mio = turno;
  fijar({ canal, titulo, entrando: true });
  const r = await entrarVoz(canal, yo, { gente: gente => { if (mio === turno) fijar({ gente }); }, fallan: fallan => { if (mio === turno) fijar({ fallan }); },
    caida: () => { if (mio === turno) { salirDeVoz(); aviso("Se cortó el micrófono."); } } });
  if (mio !== turno) { if (typeof r !== "string") r.salir(); return false; }
  if (typeof r === "string") { salirDeVoz(); aviso(r); return false; }
  voz = r; fijar({ entrando: false });
  return true;
}

/** Quién está en la voz del chat que se ve, aunque yo no haya entrado. */
export function useGenteEnVoz(canal: string | null): EnVoz[] {
  const v = useVoz(), propia = !!canal && v.canal === canal, [g, setG] = useState<EnVoz[]>([]);
  useEffect(() => { setG([]); if (!canal || propia) return; return mirarVoz(canal, setG); }, [canal, propia]);
  return propia ? v.gente : g;
}
