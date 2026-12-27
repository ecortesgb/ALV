// Nivel de cada jugador de la sala para su medallón (`niveles_sala`, migración 072). El aro ya no se compra ni se elige: es
// el de la saga del personaje y cambia con el nivel (Elías, 27 dic 2026; app/medallon.ts). Lo comprado antes sigue en la
// base, sin usarse. Si falla, los demás salen sin medalla; nada se rompe.
import { useEffect, useState } from "react";
import { cliente, hayNube } from "./cliente";

type Respuesta = { data: unknown; error: { message: string } | null };
/** Lo único que este servicio usa del cliente de Supabase (así se prueba con uno falso). */
export interface ClienteRpc { rpc: (nombre: string, args?: Record<string, unknown>) => PromiseLike<Respuesta> }
const deNube = (): ClienteRpc | null => (hayNube && cliente ? cliente as unknown as ClienteRpc : null);

/** Nivel de cada miembro de la sala. Vacío si no hay nube o falla. */
export async function nivelesSala(evento: string, c: ClienteRpc | null = deNube()): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  if (!c || !evento) return m;
  try {
    const { data, error } = await c.rpc("niveles_sala", { p_evento: evento });
    if (error || !Array.isArray(data)) return m;
    for (const f of data as { jugador?: unknown; nivel?: unknown }[]) if (typeof f?.jugador === "string" && typeof f.nivel === "number") m.set(f.jugador, f.nivel);
  } catch (err) { console.error("nivelesSala", err); }
  return m;
}

/** Niveles de la sala; vuelve a pedirlos cuando cambia quién está. */
export function useNivelesSala(evento: string | null, ids: readonly string[]): Map<string, number> {
  const [mapa, setMapa] = useState<Map<string, number>>(() => new Map());
  const clave = [...ids].sort().join(",");
  useEffect(() => {
    if (!evento) { setMapa(new Map()); return; }
    let vivo = true;
    void nivelesSala(evento).then(m => { if (vivo) setMapa(m); });
    return () => { vivo = false; };
  }, [evento, clave]);
  return mapa;
}

/** Nivel con que se pinta a un jugador: el de la sala; si no está y es quien usa el aparato, el suyo; si no, nada. */
export const nivelEnSala = (sala: ReadonlyMap<string, number>, id: string, yo: string, miNivel: number): { nivel: number | null } =>
  ({ nivel: sala.get(id) ?? (id === yo ? miNivel : null) });
