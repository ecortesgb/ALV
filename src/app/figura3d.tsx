import { sonarPoder } from "./sonido";
// Figuras 3D (Minifig Studio, copiado en public/minifig): cápsulas por jugador, escena de varias figuras,
// fotos para las listas chicas y el editor. El 3D vive en iframes del mismo origen; aquí solo se mandan mensajes.
import type { Lugar3D } from "../foro/ambiente";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { FiguraV2 } from "../content/personaje";
import { paramsEscena } from "./preferencias";
import { alPedirGesto, animacionDe, esGesto, terminarGesto } from "./animaciones";
import { alPedirGiro } from "./giro";
import { alPedirPoder, alPrepararPoderes } from "./poderes";
import { PRIORIDAD_VIDA, animPerfil, perfilEfectivo, soloApariencia, type Contexto } from "./perfiles";
import { alVida, nombreVida, useVidaPerfil } from "./vidaPerfil";
import { conForma, useVersionFormas } from "./formas";
import { catalogoParaEscena, leerV3, modoCorteV3, paraEscena, planoNarrador, useEscenaV3, useEstadoCatalogoV3, type CatalogoV3 } from "../personajes/integracion";

const BASE = `${import.meta.env.BASE_URL}minifig/`;
export const N_CAPSULAS = 3;

export interface Capsula { nombre: string; figura: FiguraV2; actualizado: string }
/** Mismo formato que nucleo/capsulas.js de Minifig Studio (versión 1 del contenedor; figuras versión 2). */
export interface EstadoCapsulas { version: 1; activa: number | null; slots: (Capsula | null)[] }

export const esFigura = (f: unknown): f is FiguraV2 => !!f && typeof f === "object" && (f as { version?: unknown }).version === 2;
const vacio = (): EstadoCapsulas => ({ version: 1, activa: null, slots: Array(N_CAPSULAS).fill(null) });
/** Debe coincidir con tools/minifig/alv-puente.js. */
// Con el corte a v3 las cápsulas viven en otra clave (Codex, v3-directo-r1): lo guardado antes del corte en este aparato no se
// vuelve a subir ni cuenta como figura activa; «Mi personaje» pide elegir. (El editor viejo no se usa con el corte.)
export const claveCapsulas = (jugador: string) => (modoCorteV3() ? "alv-capsulas-c3-" : "alv-capsulas-") + (jugador.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "local");

/** Limpia lo que venga de localStorage, del editor o de la nube. */
export function normalizar(x: unknown): EstadoCapsulas {
  const e = vacio();
  const s = x as Partial<EstadoCapsulas> | null;
  if (!s || !Array.isArray(s.slots)) return e;
  for (let i = 0; i < N_CAPSULAS; i++) {
    const c = s.slots[i];
    e.slots[i] = c && esFigura(c.figura) ? { nombre: String(c.nombre ?? "Mi figura").slice(0, 24), figura: c.figura, actualizado: String(c.actualizado ?? "") } : null;
  }
  const a = s.activa;
  e.activa = typeof a === "number" && e.slots[a] ? a : e.slots.findIndex(Boolean) >= 0 ? e.slots.findIndex(Boolean) : null;
  return e;
}

// ---------- Cápsulas guardadas en este celular (una clave por jugador) ----------

const oyentes = new Set<() => void>();
const avisarCambio = () => oyentes.forEach(f => f());
const cache = new Map<string, { crudo: string | null; estado: EstadoCapsulas }>();
if (typeof window !== "undefined") addEventListener("storage", e => { if (e.key?.startsWith("alv-capsulas-")) avisarCambio(); });

export function leerCapsulas(jugador: string): EstadoCapsulas {
  const k = claveCapsulas(jugador);
  let crudo: string | null = null;
  try { crudo = localStorage.getItem(k); } catch { /* sin almacenamiento */ }
  const c = cache.get(k);
  if (c && c.crudo === crudo) return c.estado;
  let estado = vacio();
  try { estado = normalizar(JSON.parse(crudo ?? "null")); } catch { /* roto: vacío */ }
  cache.set(k, { crudo, estado });
  return estado;
}
export function escribirCapsulas(jugador: string, e: EstadoCapsulas) {
  try { localStorage.setItem(claveCapsulas(jugador), JSON.stringify(normalizar(e))); } catch { /* sin espacio */ }
  avisarCambio();
}
export function useCapsulas(jugador: string): EstadoCapsulas {
  return useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f); }, () => leerCapsulas(jugador));
}
export const figuraActiva = (e: EstadoCapsulas): FiguraV2 | null => (e.activa == null ? null : e.slots[e.activa]?.figura ?? null);

/** Apodo que el jugador le puso a su figura (personalizador → Nombre). Viaja dentro de la figura; nunca reemplaza su nombre. */
export function apodoDe(f: FiguraV2 | null | undefined): string | null {
  const a = ((f?.extensiones as { alv?: { apodo?: unknown } } | undefined)?.alv)?.apodo;
  if (typeof a !== "string") return null;
  const t = a.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 24);
  return t || null;
}
/** Para textos de una línea (chips): «Apodo (Nombre)». */
export const conApodo = (nombre: string, f: FiguraV2 | null | undefined) => { const a = apodoDe(f); return a ? `${a} (${nombre})` : nombre; };

// ---------- Huella y fotos ----------

export function huella(f: unknown): string {
  const s = JSON.stringify(f);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16);
}

const FOTOS_CLAVE = "alv-fotos-v6"; // subir el número si cambia el encuadre de las fotos (tools/minifig/escena.js)
const fotos = new Map<string, string>(); // huella → data URL
const pedidas = new Map<string, ((url: string | null) => void)[]>();
try { for (const [k, v] of JSON.parse(localStorage.getItem(FOTOS_CLAVE) ?? "[]") as [string, string][]) fotos.set(k, v); } catch { /* nada */ }
function guardarFotos() {
  // Solo las 24 más recientes (cuerpo y busto de un lobby de 8): cada foto pesa unos 20 KB.
  const ult = [...fotos].slice(-24);
  try { localStorage.setItem(FOTOS_CLAVE, JSON.stringify(ult)); } catch { /* sin espacio */ }
}

let fotografo: HTMLIFrameElement | null = null;
let fotografoListo = false;
type Modelo = { figura?: FiguraV2 | null; semilla?: number; encuadre?: Encuadre; plano3?: unknown };
// Fase 5 (Codex, ajuste 7): fotos de figuras nuevas SOLO en memoria de esta sesión (son de modelos privados: nunca al
// localStorage de las fotos). Las que fallaron no se vuelven a pedir en la sesión: se usa la foto de la v2 de respaldo.
const fotosV3 = new Map<string, string>();
const fallidasV3 = new Set<string>();
/** Catálogo con el que se pidieron las fotos nuevas: si llega otro (Reintentar recuperó el acceso), las fallidas se olvidan. */
let catalogoFotos: CatalogoV3 | null = null;
const esV3 = (pid: string) => pid.startsWith("V3:") || pid.startsWith("V3B:") || pid.startsWith("V3R:");
/** «cuerpo»: figura completa (240×300). «busto»: pecho, hombros y cabeza (320×320) para TarjetaEsquina y Burbuja.
 *  «retrato»: el del medallón nuevo (figura nueva de frente, ojos al centro; una vieja usa su busto). */
export type Encuadre = "cuerpo" | "busto" | "retrato";
/** Prefijo de la clave de una foto de figura nueva según el encuadre. */
export const prefijoV3 = (e: Encuadre) => (e === "retrato" ? "V3R:" : e === "busto" ? "V3B:" : "V3:");
const colaFotos: { pid: string; m: Modelo }[] = [];
/** Pedidos ya mandados al fotógrafo que aún no responden (si se vuelve a crear, regresan a la cola). */
const enviadasFoto = new Map<string, Modelo>();
let oyenteFotos = false;
/** Con el corte, el fotógrafo se crea cuando la fuente privada ya resolvió (ver montajeEscena en integracion.ts). */
let esperaFotografo: Promise<unknown> | null = null;
/** El iframe quedó bajo el service worker de los personajes privados (sin él, los GLB privados no le llegan). */
const bajoServiceWorker = (f: HTMLIFrameElement) => { try { return !!f.contentWindow?.navigator.serviceWorker?.controller; } catch { return false; } };
function crearFotografo() {
  fotografo = document.createElement("iframe");
  fotografoListo = false;
  fotografo.src = BASE + "escena.html";
  fotografo.title = "Fotos de figuras";
  fotografo.setAttribute("aria-hidden", "true");
  fotografo.tabIndex = -1;
  fotografo.style.cssText = "position:fixed;left:-400px;top:0;width:80px;height:80px;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(fotografo);
  if (oyenteFotos) return;
  oyenteFotos = true;
  addEventListener("message", e => {
    if (e.origin !== location.origin || e.source !== fotografo?.contentWindow || e.data?.origen !== "minifig") return;
    if (e.data.tipo === "listo") { fotografoListo = true; if (!repararFotografo()) vaciarColaFotos(); }
    if (e.data.tipo === "foto") {
      enviadasFoto.delete(String(e.data.pid));
      const url = typeof e.data.url === "string" && e.data.url.startsWith("data:image/") ? e.data.url as string : null;
      if (esV3(String(e.data.pid))) {
        const pid = String(e.data.pid);
        if (url && e.data.v3 === true) fotosV3.set(pid, url); else fallidasV3.add(pid);
        (pedidas.get(pid) ?? []).forEach(f => f(url));
        pedidas.delete(pid);
        return;
      }
      // Un escena.js viejo (caché del navegador) ignora el busto y manda el cuerpo: se muestra, pero no se guarda.
      const ok = !String(e.data.pid).startsWith("B:") || e.data.zona === "busto";
      if (url && ok) { fotos.set(e.data.pid, url); guardarFotos(); }
      (pedidas.get(e.data.pid) ?? []).forEach(f => f(url));
      pedidas.delete(e.data.pid);
    }
  });
}
const vaciarColaFotos = () => colaFotos.splice(0).forEach(x => enviarFoto(x.pid, x.m));
/** Veces que se rehízo el fotógrafo en esta página (tope: si el service worker no lo toma, las fotos nuevas fallan y se ve
 *  la de respaldo, sin dar vueltas). */
let reparaciones = 0;
/** Con el corte: si hay fotos nuevas por mandar y el fotógrafo ya cargado quedó fuera del service worker (se creó antes de
 *  que la fuente llegara, p. ej. con Reintentar), se quita, lo que no contestó regresa a la cola y se crea otro. true si lo
 *  rehízo (la cola se manda cuando el nuevo avise «listo»). Codex fuente-privada-verif, 2. */
function repararFotografo(): boolean {
  if (!modoCorteV3() || !fotografo || reparaciones >= 2 || !colaFotos.some(x => esV3(x.pid)) || bajoServiceWorker(fotografo)) return false;
  reparaciones++;
  fotografo.remove();
  enviadasFoto.forEach((m, pid) => colaFotos.push({ pid, m }));
  enviadasFoto.clear();
  crearFotografo();
  return true;
}
function pedirAlFotografo(pid: string, m: Modelo) {
  colaFotos.push({ pid, m });
  if (modoCorteV3() && !fotografo) {
    // Antes de que la fuente resuelva no se crea (quedaría fuera del service worker); los pedidos esperan en la cola.
    if (!esperaFotografo) esperaFotografo = catalogoParaEscena().then(() => { if (!fotografo) crearFotografo(); });
    return;
  }
  if (!fotografo) crearFotografo();
  if (fotografoListo && !repararFotografo()) vaciarColaFotos();
}
/** Pedido al fotógrafo. El retrato solo existe para figuras nuevas: sin plano nuevo se pide el busto de siempre. */
export function mensajeFoto(pid: string, m: Modelo) {
  const zona = m.encuadre === "retrato" ? (m.plano3 ? "retrato" : "busto") : m.encuadre === "busto" ? "busto" : null;
  return {
    ...(zona
      ? { origen: "alv", tipo: "foto", pid, figura: m.figura ?? null, semilla: m.semilla, ancho: 320, alto: 320, zona }
      : { origen: "alv", tipo: "foto", pid, figura: m.figura ?? null, semilla: m.semilla, ancho: 240, alto: 300 }),
    ...(m.plano3 ? { plano3: m.plano3 } : {}) };
}
const enviarFoto = (pid: string, m: Modelo) => { enviadasFoto.set(pid, m); fotografo?.contentWindow?.postMessage(mensajeFoto(pid, m), location.origin); };

/** Clave y plano de la foto de una figura nueva (con la bandera y el catálogo), o null: entonces la foto es la de siempre.
 *  La clave lleva el plano resuelto (personaje, piezas, tintes, GLB), la revisión del personaje y el encuadre. */
function fotoNueva(figura: FiguraV2 | null | undefined, encuadre: Encuadre, cat: CatalogoV3 | null): { pid: string; plano3: unknown } | null {
  if (!cat || !figura) return null;
  if (cat !== catalogoFotos) { catalogoFotos = cat; fallidasV3.clear(); }
  const x = paraEscena({ id: "foto", figura }, cat);
  if (!x.plano3) return null;
  const rev = (figura as { extensiones?: { alv?: { v3?: { origen?: { revision?: unknown } } } } }).extensiones?.alv?.v3?.origen?.revision ?? 0;
  const pid = prefijoV3(encuadre) + huella({ p: x.plano3, rev });
  return fallidasV3.has(pid) ? null : { pid, plano3: x.plano3 };
}

/** Número fijo sacado de un texto: la misma figura al azar para el mismo jugador. */
export const semillaDe = (texto: string) => parseInt(huella(texto), 16) % 2147483647;

/** Foto de la figura (sale del 3D la primera vez y luego se guarda). Sin figura, una al azar fija por `semilla`. */
export function useFoto(figura: FiguraV2 | null | undefined, semilla?: number, encuadre: Encuadre = "cuerpo"): string | null {
  const { catalogo: cat, estado } = useEstadoCatalogoV3();
  // Figura nueva y el catálogo aún cargando: no se enseña la foto de respaldo (salía un personaje genérico y luego se
  // cambiaba por el real; Elías, 27 nov). Se ve el aro de carga hasta tener la real; si el catálogo falla, sale el respaldo.
  const esperaV3 = estado === "cargando" && !!figura && !!leerV3(figura);
  const [fallo, setFallo] = useState(0); // sube cuando una foto nueva falla: se recalcula y sale la de respaldo
  const nueva = useMemo(() => fotoNueva(figura, encuadre, cat), [figura, encuadre, cat, fallo]); // eslint-disable-line react-hooks/exhaustive-deps
  const h = useMemo(() => {
    if (nueva) return nueva.pid;
    if (esperaV3) return null;
    const b = figura ? huella(figura) : semilla != null ? "s" + semilla : null; return b && encuadre !== "cuerpo" ? "B:" + b : b; // una figura vieja usa su busto también en el retrato
  }, [nueva, esperaV3, figura, semilla, encuadre]);
  const deMemoria = (k: string) => (esV3(k) ? fotosV3.get(k) : fotos.get(k)) ?? null;
  const [url, setUrl] = useState<string | null>(() => (h ? deMemoria(h) : null));
  useEffect(() => {
    if (!h) { setUrl(null); return; }
    const ya = deMemoria(h);
    if (ya) { setUrl(ya); return; }
    let vivo = true;
    const lista = pedidas.get(h);
    const f = (u: string | null) => { if (!vivo) return; if (!u && esV3(h)) setFallo(n => n + 1); else setUrl(u); };
    if (lista) lista.push(f); else { pedidas.set(h, [f]); pedirAlFotografo(h, { figura, semilla, encuadre, plano3: nueva?.plano3 }); }
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h]);
  return url;
}

/** Figura en imagen, para tarjetas, ranking y listas. Ocupa la caja del Avatar (alto = 1.5 × ancho).
 *  `redondo`: retrato circular de cabeza y hombros (ver alv.css, «Retrato circular»). */
export function FotoFigura({ figura, semilla, size, nombre, redondo = false, encuadre = "cuerpo" }: { figura?: FiguraV2 | null; semilla?: number; size: number; nombre?: string; redondo?: boolean; encuadre?: Encuadre }) {
  const url = useFoto(figura, semilla, encuadre);
  const caja = redondo ? { width: size, height: size } : { width: size, height: Math.round(size * 1.5) };
  return (
    <span className={"av av-3d" + (redondo ? " av-redondo" : "") + (encuadre === "busto" ? " av-busto" : "")} style={caja} role="img" aria-label={`Figura de ${nombre ?? "jugador"}`}>
      {url ? <img decoding="async" src={url} alt="" draggable={false} /> : <span className="av-3d-cargando" aria-hidden="true" />}
    </span>
  );
}

// ---------- Escena de varias figuras ----------

export type Momento = "punto" | "victoria" | "derrota" | "espera" | "saludar" | "bailar";
/** Sin `figura`, la escena arma una al azar con `semilla` (siempre la misma). */
export interface EnEscena { id: string; figura?: FiguraV2 | null; semilla?: number; foco?: boolean;
  /** Solo modo «sala»: color del pedestal ("#rrggbb") y lugar (columna 0…). */
  color?: string; columna?: number;
  /** Solo modo «ciudad» (ALV Tablero): casilla donde está parada. */
  casilla?: number;
  /** Solo modo «sala»: acaba de llegar; la escena la arma pieza por pieza al crearla (presentacion.ts, llegadasNuevas). */
  arma?: boolean;
  /** Es Don ALVur: su figura sale del índice, no de un jugador (ver planoNarrador). */
  narrador?: boolean }
/** Casilla del mapa de la ciudad, como la dibuja la escena (ALV Tablero). */
export interface CasillaEscena { id: number; tipo: string; pos: [number, number]; sig: number[] }

/**
 * Una sola escena 3D con todas las figuras (de izquierda a derecha en el orden dado).
 * `momentos`: cada vez que cambia `n`, esa figura hace ese momento (al anotar, al ganar, al perder).
 */
// Prototipo «LEGO 3D cinematográfico» (ALV_PLAN_LEGO_CINE.md), solo en el HUB y solo con la bandera en la dirección:
// ?cine=1 → tu figura con el acabado nuevo · ?cine=prueba → la figura de prueba · &calidad=alta|media|baja fuerza el nivel.
function paramsCine(): string {
  const q = new URLSearchParams(location.search), cine = q.get("cine");
  if (!cine) return "";
  const calidad = q.get("calidad");
  return "&estilo=cine" + (cine === "prueba" ? "&prueba=cine" : "") + (calidad && /^(alta|media|baja)$/.test(calidad) ? "&calidad=" + calidad : "");
}

/**
 * Cada figura va con su talla y su especial (aparte, para que la huella de la figura no cambie). Con `vida` (HUB,
 * lobby, TV) también con las perillas de su personalidad, y al motor va solo la apariencia.
 */
const conAnim = (lista: EnEscena[], vida?: Contexto, hay: (n: string) => boolean = () => false) => lista.map(x => (vida
  ? { ...x, figura: soloApariencia(x.figura), anim: { ...animacionDe(x.figura), ...animPerfil(x.figura, hay) } }
  : { ...x, anim: animacionDe(x.figura) }));
/** Lo que el motor avisa de los gestos: terminó, o no pudo hacerlo (la figura vuelve a su espera en la tienda). */
export function avisoDelMotor(d: { tipo?: unknown; id?: unknown; cual?: unknown; ok?: unknown }) {
  if (typeof d.id !== "string" || !esGesto(d.cual)) return;
  if (d.tipo === "termino" || (d.tipo === "gesto" && d.ok === false)) terminarGesto(d.id, d.cual);
}

/** Etapas de «ronda» (escena.js): todos sentados, gira la botella, los elegidos de cerca o los elegidos a los lados de la pregunta. */
export interface RondaEscena { etapa: "todos" | "gira" | "foco" | "pregunta" | "duelo" | "reto" | "centro"; centro: "botella" | "flecha" | "nada"; de?: string; a?: string;
  /** De pie sobre la foto, donde diga la pantalla (pantallas/acomodo.ts): [x, pies, alto, atrás] en fracciones, desde abajo a la izquierda. */ lugares?: Record<string, [number, number, number, number]> }

interface Marco { l: number; t: number; w: number; h: number; W: number; H: number }
/** De fracciones de la pantalla a fracciones de la caja. */
export const aCaja = (pos: Record<string, [number, number]>, m: Marco | null): Record<string, [number, number]> => !m ? pos : Object.fromEntries(Object.entries(pos).map(([id, [x, y]]) => [id, [(x * m.W - m.l) / m.w, (y * m.H - m.t) / m.h]]));

export function Escena3D({ figuras, momentos, className, alto, modo, columnas, sinPedestal, asientos, boton, expulsar, luz, fuego, matar, alVolar, alCabezas, vida, casillas, corona, sigue, mover, alAviso, frente, ronda, arco, enTv, lugar, fiesta, traje }: { /** De qué lugar va vestido Don ALVur (escena.js, TRAJES). Sin él, su traje de siempre. */ traje?: string; /** Escenario 3D alrededor (ronda, nave, aldea y ciudad). Sin él, fondo transparente. */ lugar?: Lugar3D | null; /** Cada vez que sube, cae confeti. */ fiesta?: number; /** Modo «vuelo», fuera de la nave: sube y cae al suelo (1) o al agua (2). */ arco?: 1 | 2; /** Modo «nave»: cámara baja que se acerca a quien habla. */ enTv?: boolean; sinPedestal?: boolean;
  /** Modo «ronda» (juegos de fiesta): sentados en media luna; quién se levanta, qué gira en la mesa y hacia dónde mira la cámara. */ ronda?: RondaEscena;
  /** Modo «sala»: quiénes dan un paso al frente (el turno en la mesa de la TV). */ frente?: string[];
  /** Avisos de la escena: «listo» (ya dibuja), «figura» (la de `id` ya tiene cuerpo) y «v3» (la nueva de `id` cargó o falló). Presentación de concursantes. */ alAviso?: (d: { tipo: "listo" | "figura" | "v3"; id?: string }) => void;
  /** Contexto con vida automática (perfiles.ts): «lobby» o «tv». Sin él, la escena se mueve como siempre. */ vida?: Contexto;
  /** Modo «vuelo»: avance del vuelo de 0 a 1, cada cuadro (para escribir las letras al paso de la figura). */ alVolar?: (d: number) => void;
  /** Modo «nave»: dónde queda la cabeza de cada figura (fracción del lienzo, y desde arriba), para poner su palabra. */ alCabezas?: (pos: Record<string, [number, number]>) => void; figuras: EnEscena[]; momentos?: { id: string; cual: Momento; n: number }[]; className?: string; alto?: number | string;
  /** «vuelo»: una sola figura girando en el espacio (expulsión de El impostor), con fondo transparente. */
  modo?: "hub" | "sala" | "nave" | "vuelo" | "aldea" | "ciudad" | "ronda";
  /** Modo «ciudad» (ALV Tablero): el mapa, dónde está el puesto de la corona, a quién sigue la cámara (null = todo el
   * circuito) y quién camina por qué casillas (`n` cambia con cada tirada; la escena lo anima una vez). */
  casillas?: CasillaEscena[]; corona?: number; sigue?: string | null; mover?: { id: string; camino: number[]; n: number } | null;
  /** Modo «sala»: cuántos lugares dibujar (con pedestales vacíos). En «nave»: cuántas sillas. */
  columnas?: number;
  /** Modo «nave» (El impostor): color de cada silla, cómo está el botón de la mesa y a quién se expulsa (sale volando). */
  asientos?: string[]; boton?: "votar" | "quieto" | "golpe"; expulsar?: string | null;
  /** Modo «aldea» (Aldeanos): luz de noche o de día, llama de la fogata y a quién matan de noche (cae junto a su tronco). */
  luz?: "noche" | "dia"; fuego?: "vivo" | "bajo"; matar?: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [listo, setListo] = useState(false);
  const enviar = (m: object) => ref.current?.contentWindow?.postMessage({ origen: "alv", ...m }, location.origin);
  // Fase 5: con la bandera encendida las figuras que traen v3 van con su plano; apagada, igual que siempre. Con el corte,
  // el iframe se crea cuando la fuente privada ya resolvió (y otra vez si llega tarde): ver montajeEscena.
  const { catalogo: v3, montar, clave } = useEscenaV3();
  // Iframe nuevo: hasta que avise «listo» no se le manda nada, y los momentos vigentes se le vuelven a mandar (Codex
  // fuente-privada-verif, 3).
  useEffect(() => { listoRef.current = false; setListo(false); vistos.current = new Map(); }, [clave]);
  const ultimas = useRef({ figuras, columnas, asientos, alVolar, alCabezas, vida, v3, alAviso });
  ultimas.current = { figuras, columnas, asientos, alVolar, alCabezas, vida, v3, alAviso };
  const listoRef = useRef(false);
  const modoRef = useRef(modo); modoRef.current = modo;
  const conLugar = useRef(false); conLugar.current = !!lugar;
  // El escenario llena la pantalla aunque la escena viva en una caja chica: el iframe se sale de su caja y las figuras
  // conservan el encuadre de la caja (`margen`). Los letreros siguen midiendo sobre la caja.
  const caja = useRef<HTMLDivElement>(null), [marco, setMarco] = useState<Marco | null>(null), marcoRef = useRef(marco); marcoRef.current = marco;
  const medir = useRef(() => {});
  medir.current = () => {
    const r = conLugar.current ? caja.current?.getBoundingClientRect() : null, m = r && r.width > 0 && r.height > 0 ? { l: r.left, t: r.top, w: r.width, h: r.height, W: innerWidth, H: innerHeight } : null, a = marcoRef.current;
    if (!m || !a ? !!m !== !!a : (Object.keys(m) as (keyof Marco)[]).some(k => Math.abs(m[k] - a[k]) > 1)) setMarco(m);
  };
  useLayoutEffect(() => { medir.current(); });
  useEffect(() => {
    if (!caja.current) return;
    const f = () => medir.current(), ro = new ResizeObserver(f); ro.observe(caja.current); addEventListener("resize", f);
    return () => { ro.disconnect(); removeEventListener("resize", f); };
  }, []);
  // Animaciones de la biblioteca que tiene ESTA escena (las avisa biblioteca-anim.js).
  const bib = useRef(new Set<string>());
  const hay = (n: string) => bib.current.has(n);
  const mandarFiguras = () => { const u = ultimas.current; enviar({ tipo: "figuras", lista: conAnim(u.figuras.map(x => conForma(x, u.v3)), u.vida, hay).map(x => { const don = x.narrador ? planoNarrador(x.id, u.v3) : null; return don ? { id: x.id, semilla: 7, plano3: don } : paraEscena(x, u.v3); }), columnas: u.columnas, asientos: u.asientos }); };
  useEffect(() => { if (v3 && listoRef.current) mandarFiguras(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [v3]);
  useEffect(() => {
    const pendientes = new Map<string, Record<string, unknown>>();
    const pedido = (id: string, m: Record<string, unknown>) => {
      if (!ultimas.current.figuras.some(x => x.id === id)) return;
      if (listoRef.current) enviar(m); else pendientes.set(id, m);
    };
    const f = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow || e.data?.origen !== "minifig") return;
      // También llega si la escena se recarga: se le vuelven a mandar las figuras.
      if (e.data.tipo === "vuelo" && typeof e.data.d === "number") ultimas.current.alVolar?.(e.data.d);
      if (e.data.tipo === "cabezas" && e.data.pos && typeof e.data.pos === "object") ultimas.current.alCabezas?.(aCaja(e.data.pos, marcoRef.current));
      if (e.data.tipo === "listo") { listoRef.current = true; setListo(true); mandarFiguras(); pendientes.forEach((m, id) => { if (ultimas.current.figuras.some(x => x.id === id)) enviar(m); }); pendientes.clear(); ultimas.current.alAviso?.({ tipo: "listo" }); }
      if ((e.data.tipo === "v3" || e.data.tipo === "figura") && typeof e.data.id === "string") ultimas.current.alAviso?.({ tipo: e.data.tipo, id: e.data.id });
      if (e.data.tipo === "sonido") sonarPoder(e.data.cual); // poderes: suena cuando sale el efecto
      if (e.data.tipo === "biblioteca" && Array.isArray(e.data.registradas)) { bib.current = new Set(e.data.registradas.filter((x: unknown) => typeof x === "string")); if (listoRef.current && ultimas.current.vida) mandarFiguras(); }
      avisoDelMotor(e.data);
    };
    addEventListener("message", f);
    // Gestos de la tienda global: solo los de las figuras de esta escena.
    const fuera = alPedirGesto(g => { pedido(g.jugador, { tipo: "momento", id: g.jugador, cual: g.gesto, prio: g.prioridad }); });
    // Vida automática (la decidió el aparato dueño de esa figura; aquí solo se dibuja).
    const fueraVida = alVida(v => {
      if (!listoRef.current || !ultimas.current.vida || !ultimas.current.figuras.some(x => x.id === v.jugador)) return;
      enviar({ tipo: "momento", id: v.jugador, cual: nombreVida(v, hay), prio: PRIORIDAD_VIDA, vel: v.vel, int: v.int, ...(v.dur ? { dur: v.dur } : {}) });
    });
    // Poderes (rueda o mando): la escena toca el clip del juego y dibuja sus efectos.
    const fueraPoder = alPedirPoder(p => { pedido(p.jugador, { tipo: "poder", id: p.jugador, poder: p.poder }); });
    // Palanca derecha del mando: gira a uno; sin decir a quién, solo si hay una figura sola (en un grupo no se sabe cuál).
    const fueraGiro = alPedirGiro((j, cuanto) => {
      // Con escenario, la palanca rodea la escena.
      if (listoRef.current && conLugar.current && ref.current?.getClientRects().length) { enviar({ tipo: "girarCamara", cuanto }); return true; }
      const l = ultimas.current.figuras, id = j ?? (l.length === 1 ? l[0]!.id : null);
      if (!listoRef.current || modoRef.current !== "sala" || !id || !l.some(x => x.id === id && !x.narrador) || !ref.current?.getClientRects().length) return false;
      enviar({ tipo: "girar", id, cuanto }); return true;
    });
    const fueraPreparar = alPrepararPoderes(j => { if (listoRef.current && ultimas.current.figuras.some(x => x.id === j)) enviar({ tipo: "preparar", id: j }); });
    return () => { removeEventListener("message", f); fuera(); fueraVida(); fueraPoder(); fueraPreparar(); fueraGiro(); };
  }, []);
  // Ciudad: quien camina empieza antes de recibir su casilla nueva (si no, la escena lo pondría de golpe al final).
  const movido = useRef(-1);
  useEffect(() => { if (listo && modo === "ciudad" && mover && mover.n !== movido.current) { movido.current = mover.n; enviar({ tipo: "mover", id: mover.id, camino: mover.camino }); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, mover?.n]);
  const firma = figuras.map(x => `${x.id}:${x.figura ? huella(x.figura) : "s" + x.semilla}:${x.foco ? 1 : 0}:${x.color ?? ""}:${x.columna ?? ""}:${x.casilla ?? ""}`).join("|") + "#" + (columnas ?? "") + "#" + (asientos ?? []).join(",");
  // Transformaciones (formas.ts): al cambiar la forma de alguien se vuelven a mandar las figuras.
  const formas = useVersionFormas();
  useEffect(() => { if (listo) mandarFiguras(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, firma, vida, formas]);
  useEffect(() => { if (listo && modo === "nave") enviar({ tipo: "nave", boton: boton ?? "quieto", tv: !!enTv }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, boton]);
  useEffect(() => { if (listo && (modo === "nave" || modo === "aldea") && expulsar) enviar({ tipo: "expulsar", id: expulsar }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, expulsar]);
  useEffect(() => { if (listo && modo === "aldea") enviar({ tipo: "aldea", luz: luz ?? "noche", ...(fuego ? { fuego } : {}) }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, luz, fuego]);
  useEffect(() => { if (listo && modo === "aldea" && matar) enviar({ tipo: "matar", id: matar }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, matar]);
  useEffect(() => { if (listo && modo === "ciudad" && casillas?.length) enviar({ tipo: "ciudad", casillas, corona: corona ?? -1 }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, corona, casillas?.length]);
  useEffect(() => { if (listo && modo === "ciudad") enviar({ tipo: "sigue", id: sigue ?? null }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, sigue]);
  useEffect(() => { if (listo && modo === "ronda" && ronda) enviar({ tipo: "ronda", ...ronda }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, firma, ronda?.etapa, ronda?.centro, ronda?.de, ronda?.a, JSON.stringify(ronda?.lugares)]);
  useEffect(() => { if (listo && traje !== undefined) enviar({ tipo: "traje", lugar: traje }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, traje]);
  useEffect(() => { if (listo && lugar !== undefined) enviar({ tipo: "lugar", lugar: null, ...lugar, margen: marco && [marco.l / marco.W, marco.t / marco.H, marco.w / marco.W, marco.h / marco.H] }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, lugar?.lugar, lugar?.hora, lugar?.clima, lugar?.camara, lugar?.vez, marco]);
  const llevaba = useRef(fiesta ?? 0);
  useEffect(() => { if (listo && (fiesta ?? 0) > llevaba.current) enviar({ tipo: "fiesta" }); llevaba.current = fiesta ?? 0; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [fiesta]);
  const frenteFirma = (frente ?? []).join(",");
  useEffect(() => { if (listo && modo === "sala") enviar({ tipo: "frente", ids: frenteFirma ? frenteFirma.split(",") : [] }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, frenteFirma]);
  const vistos = useRef(new Map<string, number>());
  useEffect(() => {
    if (!listo || !listoRef.current) return;
    for (const m of momentos ?? []) {
      const clave = `${m.id}:${m.cual}`;
      if (vistos.current.get(clave) === m.n) continue;
      const primera = !vistos.current.has(clave);
      vistos.current.set(clave, m.n);
      if (!primera || m.n > 0) enviar({ tipo: "momento", id: m.id, cual: m.cual });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, JSON.stringify(momentos ?? [])]);
  return (
    <div ref={caja} className={"escena3d" + (className ? " " + className : "") + (marco ? " llena" : "")} style={alto ? { height: alto } : undefined}>
      {montar && <iframe key={clave} ref={ref} style={marco ? { position: "absolute", left: -marco.l, top: -marco.t, width: marco.W, height: marco.H, maxWidth: "none" } : undefined} src={BASE + "escena.html?modo=" + (modo ?? "") + (modo === "hub" ? paramsCine() : "") + (sinPedestal ? "&pedestal=no" : "") + (arco ? "&arco=" + arco : "") + paramsEscena()} title="Escena con las figuras" tabIndex={-1}
        // Velocidad (28 nov): las figuras van desde que cargan los scripts (la escena baja los GLB nuevos mientras termina).
        onLoad={() => { if (!listoRef.current) mandarFiguras(); }} />}
      {!listo && <span className="escena3d-cargando" aria-live="polite">Armando figuras…</span>}
    </div>
  );
}

// ---------- Figura viva del personalizador ----------

/** Partes de la figura a las que se acerca la cámara (deben coincidir con ZONAS de tools/minifig/escena.js). */
export type ZonaFigura = "completa" | "pelo" | "casco" | "cabeza" | "cuello" | "cuello_frente" | "torso" | "brazos" | "manos" | "capa" | "cadera"
  | "piernas" | "pierna_der" | "pierna_izq" | "botas" | "objeto";
/** Lo que se le puede pedir a la figura viva desde los botones. */
export interface MandoFigura {
  /** Gira (radianes; positivo = a la derecha de quien mira). */
  girar(cuanto: number): void;
  /** Más de 1 acerca, menos de 1 aleja. */
  acercar(cuanto: number): void;
  gesto(cual: "parpadeo" | "sonrisa"): void;
  /** Hace un momento de nucleo/momentos.js (para probar poses). */
  probar(momento: string): void;
  /** Le pide al motor una figura: sin su traje de personaje (`soltar`) o una al azar (`azar`). null si falla. */
  pedir(tipo: "soltar" | "azar", datos: { figura?: FiguraV2; semilla?: number }): Promise<FiguraV2 | null>;
}

/**
 * Una sola figura grande sobre su base: se gira arrastrando, se acerca con la rueda o pellizcando, parpadea y sonríe sola.
 * Al cambiar `zona` la cámara va a esa parte. Al cambiar `figura` se redibuja sin recargar (con un saltito).
 */
export function FiguraViva({ figura, semilla, zona = "completa", mando, className, vida }: { figura?: FiguraV2 | null; semilla?: number; zona?: ZonaFigura; mando?: { current: MandoFigura | null }; className?: string;
  /** Contexto para la personalidad de la figura (perfiles.ts). Sin él, la figura se mueve como siempre. */
  vida?: Contexto }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [listo, setListo] = useState(false);
  const enviar = (m: object) => ref.current?.contentWindow?.postMessage({ origen: "alv", ...m }, location.origin);
  const actual = useRef({ figura, semilla, zona });
  actual.current = { figura, semilla, zona };
  // Pedidos al motor que esperan respuesta; los que llegan antes de «listo» esperan en la cola.
  const espera = useRef(new Map<string, (f: FiguraV2 | null) => void>());
  const cola = useRef<object[]>([]);
  const listoRef = useRef(false);
  // Animaciones de la biblioteca que el motor ya tiene (las avisa biblioteca-anim.js) y pausa de la vida automática
  // mientras se prueba un momento a mano.
  const bib = useRef(new Set<string>());
  const ocupado = useRef(0);
  const mandar = () => {
    const a = actual.current;
    // Al motor va solo la apariencia; la personalidad viaja como perillas (anim) y solo si se pidió `vida`.
    const anim = vida ? animPerfil(a.figura, n => bib.current.has(n)) : undefined;
    enviar({ tipo: "figuras", lista: [{ id: "yo", figura: soloApariencia(a.figura) ?? null, semilla: a.semilla, ...(anim ? { anim } : {}) }] });
  };
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow || e.data?.origen !== "minifig") return;
      if (e.data.tipo === "listo") { listoRef.current = true; setListo(true); mandar(); enviar({ tipo: "enfocar", zona: actual.current.zona }); cola.current.splice(0).forEach(enviar); }
      if (e.data.tipo === "biblioteca" && Array.isArray(e.data.registradas)) { bib.current = new Set(e.data.registradas.filter((x: unknown) => typeof x === "string")); if (listoRef.current) mandar(); }
      if ((e.data.tipo === "soltar" || e.data.tipo === "azar") && typeof e.data.pid === "string") {
        const r = espera.current.get(e.data.pid); espera.current.delete(e.data.pid);
        r?.(esFigura(e.data.figura) ? e.data.figura : null);
      }
    };
    addEventListener("message", f);
    return () => removeEventListener("message", f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const perfil = vida ? perfilEfectivo(figura) : null;
  const firma = (figura ? huella(figura) : "s" + semilla) + (vida ?? "");
  useEffect(() => { if (listo) mandar(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, firma]);
  useVidaPerfil({ activo: listo && !!vida, perfil, contexto: vida ?? "partida", id: "yo", enviar, hay: n => bib.current.has(n), ocupadoHasta: ocupado });
  useEffect(() => { if (listo) enviar({ tipo: "enfocar", zona }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [listo, zona]);
  useEffect(() => {
    if (!mando) return;
    mando.current = {
      girar: cuanto => enviar({ tipo: "girar", cuanto }),
      acercar: cuanto => enviar({ tipo: "acercar", cuanto }),
      gesto: cual => enviar({ tipo: "gesto", cual }),
      probar: momento => { ocupado.current = Date.now() + 6000; enviar({ tipo: "probar", cual: momento }); },
      pedir: (tipo, datos) => new Promise(ok => {
        const pid = tipo + Math.random().toString(36).slice(2);
        espera.current.set(pid, ok);
        const m = { tipo, pid, figura: datos.figura ?? null, semilla: datos.semilla };
        if (listoRef.current) enviar(m); else cola.current.push(m);
      }),
    };
    return () => { mando.current = null; };
  }, [mando]);
  return (
    <div className={"escena3d figura-viva" + (className ? " " + className : "")}>
      <iframe ref={ref} src={BASE + "escena.html?modo=editor" + paramsEscena()} title="Tu figura: arrastra para girarla" />
      {!listo && <span className="escena3d-cargando" aria-live="polite">Armando tu figura…</span>}
    </div>
  );
}

/** Un jugador listo para `Escena3D`: su figura, o una fija al azar por su id si aún no arma la suya. */
export const enEscena = (id: string, figura?: FiguraV2 | null): EnEscena => (figura ? { id, figura } : { id, semilla: semillaDe(id) });
