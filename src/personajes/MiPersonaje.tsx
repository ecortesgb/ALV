// «Mi personaje» en la app: abre directo el editor con el tuyo (menús, 30 dic 2026; antes los 3 espacios en pedestales).
// Este archivo NO toca las cápsulas: la app le pasa los espacios y la función para guardar (src/pantallas/Personalizar.tsx).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { RaizDS } from "../ds";
import { Selector, urlVisor, type EstadoVisor, type VisorAfuera } from "./Selector";
import { SelectorNiveles } from "./niveles/SelectorNiveles";
import { selectorNuevo } from "../app/selectorNuevo";
import { Vista3D } from "./Vista3D";
import { figuraInicial } from "./constructorDatos";
import { destinoGuardado } from "./espacios";
import { tarjetas } from "./galeriaDatos";
import { type CatalogoV3 } from "./integracion";
import { BotonAtras, BotonMando } from "../pantallas/azotea/Mando";
import type { FiguraV3 } from "./tipos";
import "../pantallas/seccion.css";
import "./mi-personaje.css";

/** Un espacio de la colección: la figura nueva si la tiene; `antes` = hay una figura del sistema anterior (sin v3). */
export interface EspacioMP { figura: FiguraV3 | null; nombre: string; antes: boolean }
/** Cómo quedó un guardado: en la nube, solo en este aparato (se sube al volver la conexión) o no se pudo. */
export type ResultadoGuardar = "sincronizado" | "local" | "error";

export interface MiPersonajeProps {
  jugador: string;
  /** Catálogo y piezas (null mientras carga o si no hay fuente). */
  catalogo: CatalogoV3 | null;
  /** En qué va el catálogo: sin acceso (sin sesión, sin permiso o falló) se ofrece reintentar. */
  estadoCatalogo?: "cargando" | "listo" | "sin-acceso";
  onReintentar?: () => void;
  espacios: EspacioMP[];
  activa: number | null;
  onGuardar: (espacio: number, figura: FiguraV3, nombre: string) => Promise<ResultadoGuardar>;
  onActivar: (espacio: number) => void;
  onSalir: () => void;
  puedeUsar?: (id: string) => boolean;
  /** Comprar ahí mismo un personaje con candado. */
  alComprar?: (personaje: string, nombre: string) => void;
  /** Monedas, puntos y ajustes: la misma barra del HUB y del Perfil (la pone la app). */
  barra?: ReactNode;
}

const BASE = import.meta.env.BASE_URL;
// La escena y el estudio publicados (copias de tools/personajes en public/personajes): tools/ no entra al build, y en lo
// publicado esa ruta no existía (lo halló el ensayo del corte, 2026-11-26).
const ESCENA = `${BASE}personajes/escena.html?fondo=no`;
const TEXTO: Record<ResultadoGuardar, (n: string) => string> = {
  sincronizado: n => `${n}: guardado`,
  local: n => `${n}: guardado en este aparato (se sube al conectarte)`,
  error: () => "No se pudo guardar. Intenta otra vez.",
};

export function MiPersonaje({ jugador, catalogo, estadoCatalogo = catalogo ? "listo" : "cargando", onReintentar, espacios, activa, onGuardar, onSalir, puedeUsar, alComprar, barra }: MiPersonajeProps) {
  const [ancho, setAncho] = useState(() => innerWidth >= 860);
  const [aviso, setAviso] = useState<string | null>(null);
  // Un solo visor 3D, puesto aquí para que no se recargue.
  const espejo = useRef<HTMLDivElement>(null);
  const [en3d, setEn3d] = useState<EstadoVisor | null>(null);
  const visor = useMemo<VisorAfuera>(() => ({ espejo, poner: setEn3d }), []);
  useEffect(() => { const f = () => setAncho(innerWidth >= 860); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 3200); return () => clearTimeout(t); }, [aviso]);
  const fotos = useMemo(() => new Map((catalogo ? tarjetas(catalogo.catalogo, { conBorradores: true }) : []).map(t => [t.id, t])), [catalogo]);
  // Un solo personaje (menús, 30 dic): el del espacio en juego. Los otros espacios se quedan guardados, sin verse.
  const guardando = useRef(false);
  const mio = (activa != null ? espacios[activa]?.figura : espacios.find(e => e.figura)?.figura) ?? null;
  const inicial = useRef<FiguraV3 | null>(null);
  // La misma figura es el mismo objeto: el visor no se vuelve a pintar en cada vuelta.
  const firma = useRef("");
  if (catalogo && !guardando.current) {
    const f = mio ?? figuraInicial(catalogo.catalogo, null), x = JSON.stringify(f);
    if (x !== firma.current) { firma.current = x; inicial.current = f; }
  }

  /** Nombre al guardar: un traje sin cambios se llama como su personaje. */
  const nombreDe = (f: FiguraV3) => (f.origen.tipo === "catalogo" && !Object.keys(f.piezas).length && fotos.get(f.origen.personaje)?.nombre) || "Mi personaje";
  const guardar = async (f: FiguraV3) => {
    if (guardando.current) return;
    guardando.current = true;
    const nombre = nombreDe(f), subida = onGuardar(destinoGuardado(espacios, activa, null), f, nombre).catch((): ResultadoGuardar => "error");
    // Queda puesto al momento; subirlo a la nube no detiene la salida.
    const r = await Promise.race([subida, new Promise<null>(ok => setTimeout(ok, 250, null))]);
    if (r === "error") { guardando.current = false; setAviso(TEXTO.error(nombre)); return; }
    onSalir();
  };

  const figura = catalogo ? inicial.current : null;
  if (catalogo && figura && selectorNuevo()) return (
    <RaizDS ancho={ancho} className="mp" style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      <SelectorNiveles catalogo={catalogo} inicial={figura} pared jugador={jugador} puedeUsar={puedeUsar} alComprar={alComprar} onGuardar={f => void guardar(f)} onSalir={onSalir} />
      {aviso && <div role="status" className="mp-aviso">{aviso}</div>}
    </RaizDS>
  );
  return (
    <RaizDS ancho={ancho} className="mp az sm" style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      {/* Va antes que el editor (queda detrás) y nunca cambia de padre: un iframe que se mueve se recarga. */}
      {catalogo && (
        <div ref={espejo} className={"mp-visor on" + (en3d?.cerca ? " cerca" : "") + (en3d?.oculto ? " oculto" : "")}>
          <div className="mp-toca">
            <Vista3D url={urlVisor(ESCENA)} plano={en3d?.plano ?? null} foto={en3d?.foto} alLlegar="entrada" className="pz-vista sp-figura" momento={en3d?.momento} giro={en3d?.giro} orden={en3d?.orden} />
          </div>
        </div>
      )}
      {catalogo && figura ? (
        <Selector key={figura.origen.tipo === "catalogo" ? figura.origen.personaje : "propio"} catalogo={catalogo} inicial={figura} escenaUrl={ESCENA} pared visor={visor} puedeUsar={puedeUsar} alComprar={alComprar}
          onGuardar={f => void guardar(f)} onSalir={onSalir} />
      ) : (
        <div className="mp-inicio" data-mando>
          <header className="sm-top">
            <BotonAtras onClick={onSalir} />
            <span className="sm-tit-top" aria-hidden="true">Mi personaje</span>
            {barra}
          </header>
          <div className="mp-pie">
            {estadoCatalogo === "sin-acceso" ? <>
              <p className="sm-aviso" role="alert">No se pudieron cargar los personajes. Revisa tu sesión y tu conexión.</p>
              {onReintentar && <BotonMando b="x" onClick={onReintentar}>Reintentar</BotonMando>}
            </> : <p className="sm-aviso" role="status">Cargando personajes…</p>}
          </div>
        </div>
      )}
      {aviso && <div role="status" className="mp-aviso">{aviso}</div>}
    </RaizDS>
  );
}

/** Lobby (Elías, 28 nov): el mismo taller abierto en Trajes para elegir la figura de un jugador, a pantalla completa sobre el
 *  lobby. No toca las cápsulas: entrega la figura y quien la pidió decide dónde va. */
export function TallerTrajes({ catalogo, inicial, puedeUsar, alComprar, onGuardar, onSalir }: {
  catalogo: CatalogoV3; inicial: FiguraV3; puedeUsar?: (id: string) => boolean; alComprar?: (personaje: string, nombre: string) => void; onGuardar: (f: FiguraV3) => void; onSalir: () => void;
}) {
  const ancho = typeof innerWidth === "number" && innerWidth >= 860;
  return (
    <RaizDS ancho={ancho} className="az sm" style={{ position: "fixed", inset: 0, overflow: "hidden", zIndex: 80 }}>
      {/* Es una ventana sobre el lobby: así Esc y el ○ del control la cierran a ella y no al lobby de atrás. */}
      <div role="dialog" aria-modal="true" aria-label="Elegir personaje" style={{ position: "absolute", inset: 0 }}>
        {selectorNuevo() ? <SelectorNiveles catalogo={catalogo} inicial={inicial} puedeUsar={puedeUsar} alComprar={alComprar} onGuardar={onGuardar} onSalir={onSalir} />
          : <Selector catalogo={catalogo} inicial={inicial} escenaUrl={ESCENA} puedeUsar={puedeUsar} alComprar={alComprar} onGuardar={onGuardar} onSalir={onSalir} />}
      </div>
    </RaizDS>
  );
}
