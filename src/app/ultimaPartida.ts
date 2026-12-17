// «Repetir la última partida»: el aparato del anfitrión recuerda la configuración con la que empezó la última partida de ESTA sala,
// para que al volver al configurador abra en el resumen y baste tocar «¡Comenzar!». No sale del aparato ni se guarda en la nube.
import type { PartidaConfigurada } from "../pantallas/ConfigurarPartida";

const CLAVE = "alv-ultima-partida";

export const serializarUltima = (cfg: PartidaConfigurada, sala: string) => JSON.stringify({ sala, cfg });

/** Lo guardado, solo si es de esta sala y tiene la forma de una configuración (lo del navegador no es confiable). */
export function leerUltimaDe(texto: string | null, sala: string): PartidaConfigurada | null {
  if (!texto) return null;
  try {
    const d = JSON.parse(texto) as { sala?: unknown; cfg?: Partial<PartidaConfigurada> };
    const c = d?.cfg;
    if (d?.sala !== sala || !c || typeof c.juego !== "string" || typeof c.rondas !== "number" || !c.ejes || typeof c.ejes !== "object" || !c.opciones || typeof c.opciones !== "object") return null;
    return c as PartidaConfigurada;
  } catch { return null; }
}

export function guardarUltima(cfg: PartidaConfigurada, sala: string) {
  try { localStorage.setItem(CLAVE, serializarUltima(cfg, sala)); } catch { /* sin almacenamiento: no se recuerda */ }
}
export function leerUltima(sala: string): PartidaConfigurada | null {
  try { return leerUltimaDe(localStorage.getItem(CLAVE), sala); } catch { return null; }
}
