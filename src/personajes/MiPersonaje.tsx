// Rediseño 2026-11-26 (pedido de Elías): la entrada es el mueble «Mi colección» con los 3 personajes parados en sus nichos;
// tocar un nicho vacío ofrece crear o elegir ahí; uno ocupado lo pone en juego y, si ya lo está, lo abre para editarlo.
// Fase 5 · «Mi personaje» en la app (Codex D5, encargo 2026-11-26-fase5-r1): con la bandera encendida reemplaza a
// Personalizar (HUB, Perfil, lobby). Elegir personaje (galería) · Crear mi personaje (constructor) · Mi colección (los 3
// espacios = las 3 cápsulas de siempre, con la figura nueva dentro por el puente). Este archivo NO toca las cápsulas: la app
// le pasa los espacios y las funciones para guardar y activar (src/pantallas/Personalizar.tsx), así la zona no depende del
// sistema viejo (candado separacion.test.ts).
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FondoALV } from "../pantallas/Fondos";
import { Boton, RaizDS } from "../ds";
import { Constructor } from "./Constructor";
import { figuraInicial } from "./constructorDatos";
import { destinoGuardado } from "./espacios";
import { tarjetas } from "./galeriaDatos";
import { resolverFigura, type CatalogoV3 } from "./integracion";
import { BotonAtras } from "../pantallas/azotea/Mando";
import { useMiniaturas } from "./useMiniaturas";
import type { FiguraV3 } from "./tipos";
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
  piezaComprada?: (id: string) => boolean;
  /** Comprar ahí mismo un personaje con candado. */
  alComprar?: (personaje: string, nombre: string) => void;
  /** Monedas, puntos y ajustes: la misma barra del HUB y del Perfil (la pone la app). */
  barra?: ReactNode;
}

const BASE = import.meta.env.BASE_URL;
// La escena y el estudio publicados (copias de tools/personajes en public/personajes): tools/ no entra al build, y en lo
// publicado esa ruta no existía (lo halló el ensayo del corte, 2026-11-26).
const ESCENA = `${BASE}personajes/escena.html?fondo=no`;
const ESTUDIO = `${BASE}personajes/estudio.html`;
/** Centro de cada nicho en el arte del mueble (arte/mi-coleccion/mueble.webp), en % del ancho. */
const NICHOS = ["18.3%", "50.1%", "82%"];
type Vista = { cual: "inicio" } | { cual: "crear"; figura: FiguraV3; trajes?: boolean };
const TEXTO: Record<ResultadoGuardar, (n: string) => string> = {
  sincronizado: n => `${n}: guardado`,
  local: n => `${n}: guardado en este aparato (se sube al conectarte)`,
  error: () => "No se pudo guardar. Intenta otra vez.",
};

export function MiPersonaje({ catalogo, estadoCatalogo = catalogo ? "listo" : "cargando", onReintentar, espacios, activa, onGuardar, onActivar, onSalir, puedeUsar, piezaComprada, alComprar, barra }: MiPersonajeProps) {
  const [ancho, setAncho] = useState(() => innerWidth >= 860);
  const [vista, setVista] = useState<Vista>({ cual: "inicio" });
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [elegido, setElegido] = useState<number | null>(null);
  useEffect(() => { const f = () => setAncho(innerWidth >= 860); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  // Celular: la vitrina es más ancha que la pantalla y se desliza; abre en el espacio en juego.
  const pasa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = pasa.current, n = el?.querySelectorAll<HTMLElement>(".mp-nicho")[activa ?? 0];
    if (el && n) el.scrollLeft = n.offsetLeft - el.clientWidth / 2;
  }, [vista.cual, ancho]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 3200); return () => clearTimeout(t); }, [aviso]);
  const fotos = useMemo(() => new Map((catalogo ? tarjetas(catalogo.catalogo, { conBorradores: true }) : []).map(t => [t.id, t])), [catalogo]);
  // El vacío elegido tiene prioridad; después se conserva la regla del espacio en juego.
  const destino = destinoGuardado(espacios, activa, elegido);
  /** Dónde cae una figura nueva: el nicho vacío tocado o el primer vacío (null = colección llena: reemplaza la en juego). */
  const primerVacio = espacios.findIndex(e => !e.figura && !e.antes);
  const nuevoEn = elegido ?? (primerVacio >= 0 ? primerVacio : null);
  const activaV3 = activa != null ? espacios[activa]?.figura ?? null : null;

  const guardar = async (f: FiguraV3, nombre: string) => {
    if (guardando) return;
    setGuardando(true);
    const r = await onGuardar(destino, f, nombre).catch((): ResultadoGuardar => "error");
    setGuardando(false);
    setAviso(TEXTO[r](nombre));
    if (r !== "error") { setElegido(null); setVista({ cual: "inicio" }); }
  };
  /** Crear desde cero: en el nicho tocado o, si no, en el primer espacio vacío (así no se reemplaza la figura en juego). */
  const crear = (en?: number, trajes = false) => {
    const f = catalogo && figuraInicial(catalogo.catalogo, activaV3);
    if (!f) return;
    setElegido(en ?? nuevoEn);
    setVista({ cual: "crear", figura: f, trajes });
  };
  /** Elegir un personaje = el taller abierto en Trajes (Elías, 2026-11-26: nada del personalizador anterior). */
  const elegir = (en?: number) => crear(en, true);
  /** Tocar un espacio abre el taller (Elías, 2026-11-26: sin preguntar crear o elegir): vacío, en Trajes para elegir o
   *  armar; con figura, esa figura (y queda en juego). */
  const abrir = (i: number) => {
    if (!catalogo) return;
    const e = espacios[i];
    if (!e?.figura) { elegir(i); return; }
    if (activa !== i) onActivar(i);
    setElegido(i);
    setVista({ cual: "crear", figura: e.figura });
  };
  /** Nombre al guardar: un traje sin cambios se llama como su personaje. */
  const nombreDe = (f: FiguraV3) => (f.origen.tipo === "catalogo" && !Object.keys(f.piezas).length && fotos.get(f.origen.personaje)?.nombre) || "Mi personaje";
  // Foto de cuerpo entero de cada figura para su nicho: la saca el estudio con el motor real (así sale con sus piezas);
  // mientras llega, la foto de tarjeta del personaje del catálogo.
  const mini = useMiniaturas(vista.cual === "inicio" && catalogo ? ESTUDIO : null, catalogo?.catalogo ?? new Map(), { aDemanda: true });
  const planos = useMemo(() => espacios.map((e, i) => (catalogo && e.figura ? resolverFigura("nicho" + i, e.figura, catalogo.catalogo, catalogo.piezas, catalogo.base ?? null) : null)), [espacios, catalogo]);
  const claves = planos.map(p => (p ? "fig:" + JSON.stringify(p) : null));
  // Figuras LDraw sin cambios: su foto de tarjeta (el estudio todavía no las arma bien: la capa las tapa). Las demás, el
  // estudio en su movimiento especial.
  const tarjetaLdraw = (f: FiguraV3 | null | undefined) => f?.origen.tipo === "catalogo" && !Object.keys(f.piezas).length
    && catalogo?.catalogo.get(f.origen.personaje)?.ficha.origen.fuente === "ldraw";
  useEffect(() => { planos.forEach((p, i) => { if (p && !tarjetaLdraw(espacios[i]?.figura)) mini.pedirFigura(claves[i]!, p, espacios[i]?.figura?.familia === "bigfig" ? "reposo" : "especial"); }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [mini.listo, claves.join("|")]);
  /** Figura grande más grande que una minifigura (Elías, 2026-11-27): su foto crece lo que creció su cuadro, hasta 1.4
   *  veces el nicho (sale por arriba). Va en reposo, más angosta que en su movimiento especial. */
  const escalaNicho = (i: number) => { const c = claves[i]; return c && mini.fotoDe(c) ? Math.min(1.4, mini.escalaDe(c)) : 1; };
  const fotoNicho = (i: number, respaldo: string | null) => { const c = claves[i]; return (c && mini.fotoDe(c)) || respaldo; };

  return (
    <RaizDS ancho={ancho} className="mp az" style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      {vista.cual !== "crear" && <FondoALV />}
      {vista.cual === "inicio" && (
        <div className="mp-inicio mp-cuarto">
          <header className="mp-top">
            <BotonAtras onClick={onSalir} />
            {barra}
          </header>
          <h1 className="pf-tit mp-tit"><span>Mi personaje</span></h1>
          {!catalogo && estadoCatalogo === "cargando" && <p className="mp-cargando" role="status">Cargando personajes…</p>}
          {!catalogo && estadoCatalogo === "sin-acceso" && (
            <div className="mp-sin" role="alert">
              <p>No se pudieron cargar los personajes. Revisa tu sesión y tu conexión.</p>
              {onReintentar && <Boton color="amarillo" texto="Reintentar" icono="wheel" onClick={onReintentar} />}
            </div>
          )}
          <div className="mp-pasa" ref={pasa}><section className="mp-mueble" aria-label="Mi colección" style={{ "--mueble": `url(${new URL(BASE + "arte/mi-coleccion/mueble.webp", document.baseURI).href})` } as CSSProperties}>
            {espacios.map((e, i) => {
              const o = e.figura?.origen, t = o?.tipo === "catalogo" ? fotos.get(o.personaje) : null, en = activa === i;
              const vacio = !e.figura && !e.antes, aqui = elegido === i;
              const titulo = e.figura ? e.nombre || t?.nombre || "Mi personaje" : e.antes ? "Figura de antes" : "Vacío";
              const foto = fotoNicho(i, t?.foto ?? null);
              return (
                <div key={i} className={"mp-nicho" + (en ? " on" : "") + (aqui ? " elegido" : "") + (vacio ? " vacio" : "")} style={{ "--x": NICHOS[i] } as CSSProperties}>
                  <button type="button" className="mp-nicho-toca" aria-pressed={en || aqui}
                    onClick={() => abrir(i)} disabled={!catalogo}
                    aria-label={vacio ? `Espacio ${i + 1}: vacío. Tócalo para crear tu personaje aquí` : `Espacio ${i + 1}: ${titulo}${en ? ", en juego" : ""}. Tócalo para editarlo`}>
                    {foto ? <img decoding="async" className={tarjetaLdraw(e.figura) ? "mp-foto-tarjeta" : undefined} src={foto} alt="" draggable={false}
                      style={escalaNicho(i) > 1 ? { height: `${104 * escalaNicho(i)}%`, maxWidth: "none", zIndex: 2 } : undefined} /> : !vacio ? <span className="dsp mp-mas" aria-hidden="true">?</span> : null}
                  </button>
                  {!vacio && <span className="mp-placa">{titulo}</span>}
                  {en && <span className="mp-en-juego">En juego</span>}
                  {!vacio && e.figura && (
                    <button type="button" className={"mp-estrella" + (en ? " on" : "")} aria-pressed={en} disabled={en}
                      aria-label={en ? `${titulo} es tu personaje principal` : `Hacer a ${titulo} tu personaje principal`} title={en ? "Principal" : "Hacer principal"}
                      onClick={() => onActivar(i)}>{en ? "★" : "☆"}</button>
                  )}
                </div>
              );
            })}
          </section></div>
          <p className="mp-nota">Toca un espacio para crear o editar tu personaje. La estrella marca el que queda en juego.</p>
          {mini.marco}
        </div>
      )}
      {catalogo && vista.cual === "crear" && (
        <Constructor catalogo={catalogo.catalogo} piezas={catalogo.piezas} base={catalogo.base ?? null} inicial={vista.figura} escenaUrl={ESCENA} seccion={vista.trajes ? "trajes" : undefined} puedeUsar={puedeUsar} piezaComprada={piezaComprada} alComprar={alComprar}
          onGuardar={f => void guardar(f, nombreDe(f))} onSalir={() => setVista({ cual: "inicio" })} />
      )}
      {aviso && <div role="status" className="mp-aviso">{aviso}</div>}
    </RaizDS>
  );
}

/** Lobby (Elías, 28 nov): el mismo taller abierto en Trajes para elegir la figura de un jugador, a pantalla completa sobre el
 *  lobby. No toca las cápsulas: entrega la figura y quien la pidió decide dónde va. */
export function TallerTrajes({ catalogo, inicial, puedeUsar, piezaComprada, alComprar, onGuardar, onSalir }: {
  catalogo: CatalogoV3; inicial: FiguraV3; puedeUsar?: (id: string) => boolean; piezaComprada?: (id: string) => boolean; alComprar?: (personaje: string, nombre: string) => void; onGuardar: (f: FiguraV3) => void; onSalir: () => void;
}) {
  const ancho = typeof innerWidth === "number" && innerWidth >= 860;
  return (
    <RaizDS ancho={ancho} className="az" style={{ position: "fixed", inset: 0, overflow: "hidden", zIndex: 80 }}>
      {/* Es una ventana sobre el lobby: así Esc y el ○ del control la cierran a ella y no al lobby de atrás. */}
      <div role="dialog" aria-modal="true" aria-label="Elegir personaje" style={{ position: "absolute", inset: 0 }}>
        <Constructor catalogo={catalogo.catalogo} piezas={catalogo.piezas} base={catalogo.base ?? null} inicial={inicial} escenaUrl={ESCENA} seccion="trajes"
          paginaAnterior={null} puedeUsar={puedeUsar} piezaComprada={piezaComprada} alComprar={alComprar} onGuardar={onGuardar} onSalir={onSalir} />
      </div>
    </RaizDS>
  );
}
