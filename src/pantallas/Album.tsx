// El álbum (Elías, 31 dic 2026: «al entrar se abre el álbum y según lo que elijas se abre la página donde están las tarjetas»).
// Cuatro lugares y una sola lista de personajes, la misma del selector: la portada que se abre en los universos, la página de una
// saga, la página de un personaje (variantes y estilos, desde ahí se elige para jugar) y las de artes y tácticas.
// Tres separadores fijos (Personajes, Artes y Tácticas) saltan de una sección a otra; cada una tiene su portada interior.
// Lo que se repite está en AlbumPiezas.tsx; el movimiento, en albumMotion.ts.
// La biblioteca, con buscador, rarezas y repetidas, sigue en Coleccion.tsx.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { figuraActiva, leerCapsulas, useCapsulas } from "../app/figura3d";
import { useGiroLibre } from "../app/giroLibre";
import { arteCartaV2, portadaSaga, reintentarFoto, versionPortadas } from "../app/portadas";
import { href, ir, leerRuta } from "../app/rutas";
import { useSesion } from "../app/sesion";
import { movimientoReducido } from "../app/preferencias";
import { sonar } from "../app/sonido";
import { BIOS } from "../content/bios";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { cartaV2, edicionDe, NOMBRE_EDICION } from "../content/cartasV2";
import { ofertasPersonajes } from "../content/personajesTienda";
import { Icono } from "../ds";
import { ASPECTO_SAGA, banderaV3, cartaDe, cartasUnicas, esOtroEstilo, figurasDe, hermanosDe, leerV3, lugarDe, nombreSaga, numeroAlbum, ordenAlbum, personajeTalCual, principalDeFigura, principales, subsagaDe, subsagasCon, tarjetas, totalAlbum, trajeDe, useEstadoCatalogoV3, type CatalogoV3, type Principal } from "../personajes/integracion";
import { FichaPelea, Marca } from "../personajes/Sello";
import { cargarTienda, marcarVistas, useTienda } from "../servicios/tienda";
import { BioPersonaje, FiguraBio } from "./BioPersonaje";
import { CartaOculta, CartaPersonaje, REVERSO } from "./CartaPersonaje";
import { Biblioteca } from "./Coleccion";
import { Habilidades } from "./CartaV2";
import { Argollas, AuraViva, Avance, BrilloVivo, colorSeccion, Crece, PortadaSeccion, Rafaga, SelloChico, SelloCompleto, Separadores, useLlegada, type IdSeccion } from "./AlbumPiezas";
import { anotar, estaCompleto, hojaDe, inclina, paginasDelGiro, primeraDe, reciente, type Papel } from "./albumMotion";
import { acomodo, armarAlbum, avance, type CartaAlbum } from "./coleccionDatos";
import { useComprarEnTaller } from "./comprarEnTaller";
import { aviso } from "./comun";
import { Detalle, Frente, precioDe, useAccionesCarta } from "./DetalleCarta";
import { usePuedeUsar } from "./lobby/ElegirTraje";
import { guardarFiguraNueva } from "./Personalizar";
import { LogoSeccion } from "./Sagas";
import { SeccionMenu, SubPestanas } from "./SeccionMenu";
import { BotonMando, Gatillo } from "./azotea/Mando";
import "./tienda.css";
import "./coleccion.css";
import "./album.css";

type Usar = (id: string) => boolean;
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
/** Cambia de página sin sumar un paso a «Atrás» (de una variante a otra, de un personaje al de al lado, de una sección a otra). */
const cambiarA = (arg?: string) => { if (leerAlbum() === arg) return; reemplazo = true; location.replace(href("coleccion", arg)); };
const alAlbum = (arg?: string) => ir("coleccion", arg);
const leerAlbum = () => leerRuta(location.hash).arg;
let reemplazo = false;

/** «Atrás» sube un nivel del álbum. Si el nivel de arriba ya se visitó, regresa de verdad hasta él y no se acumulan pasos. */
function useSubir(arg: string | undefined) {
  const pila = useRef<(string | undefined)[]>([arg]), vuelve = useRef(false);
  useEffect(() => {
    const p = pila.current, quita = reemplazo; reemplazo = false;
    if (vuelve.current) { vuelve.current = false; const i = p.lastIndexOf(arg); if (i >= 0) { p.length = i + 1; return; } }
    if (p.at(-1) === arg) return;
    if (quita) p[p.length - 1] = arg; else if (p.length > 1 && p.at(-2) === arg) p.pop(); else p.push(arg);
  }, [arg]);
  return (arriba: string | undefined) => {
    // De un personaje se vuelve a la página de su saga de donde se salió, aunque fuera otro grupo.
    const p = pila.current, previo = p.at(-2), padre = arriba && previo && previo.split(".").slice(0, 2).join(".") === arriba.split(".").slice(0, 2).join(".") ? previo : arriba, i = p.lastIndexOf(padre, p.length - 2);
    if (p.length > 1 && i >= 0) { vuelve.current = true; history.go(i - p.length + 1); } else cambiarA(padre);
  };
}

export function Album({ arg }: { arg?: string }) {
  const t = useTienda(), puedeUsar = usePuedeUsar(true), subir = useSubir(arg);
  const { catalogo, estado, reintentar } = useEstadoCatalogoV3();
  // Las nuevas dejan de serlo al salir de verdad (React monta dos veces en desarrollo y las borraba al entrar).
  const dentro = useRef(false);
  useEffect(() => { dentro.current = true; void cargarTienda(); return () => { dentro.current = false; setTimeout(() => { if (!dentro.current) marcarVistas(); }); }; }, []);
  const lista = useMemo(() => catalogo ? tarjetas(catalogo.catalogo) : [], [catalogo]);
  const gente = useMemo(() => principales(lista), [lista]);
  const portadas = versionPortadas();
  const cartas = useMemo(() => armarAlbum(cartasUnicas(lista), t.cartas ?? {}, t.comodines), [lista, t.cartas, t.comodines, portadas]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Se abre al tocarlo, o solo si nadie lo toca; al volver de una página ya está abierto. */
  const [abierto, setAbierto] = useState(!!arg);
  useEffect(() => { if (abierto) return; if (arg) { setAbierto(true); return; } const r = setTimeout(() => { sonar("tapa"); setAbierto(true); }, 2400); return () => clearTimeout(r); }, [abierto, arg]);
  /** Un separador: desde la portada suma un paso; desde más adentro, cambia la página. */
  const aSeccion = (id: IdSeccion) => { const a = id === "personajes" ? undefined : id; if (a === arg) { if (!a && !abierto) { sonar("tapa"); setAbierto(true); } return; } if (!a) subir(undefined); else if (!arg) alAlbum(a); else cambiarA(a); };

  if (arg === "biblioteca") return <Biblioteca alAtras={() => subir(undefined)} />;
  if (arg === "artes" || arg === "comodines") return <PaginaCartas key={arg} tipo={arg} cartas={cartas.filter(c => c.tipo === (arg === "artes" ? "coleccionable" : "comodin"))} catalogo={catalogo} aSeccion={aSeccion} alAtras={() => subir(undefined)} />;
  if (arg && !catalogo) return <SeccionMenu clase="t-coleccionador ab" activa="coleccion" titulo="Álbum" alAtras={() => subir(undefined)}>
    <div className="ab-libro abierto"><Espera estado={estado} reintentar={reintentar} /></div></SeccionMenu>;
  if (arg?.startsWith("p.") && catalogo) {
    const id = arg.slice(2), quien = principalDeFigura(gente, id);
    if (quien) return <PaginaPersonaje quien={quien} id={id} gente={gente} catalogo={catalogo} puedeUsar={puedeUsar} subir={subir} aSeccion={aSeccion} />;
  }
  if (arg?.startsWith("s.")) {
    const [, saga = "", sub] = arg.split("."), suyos = gente.filter(p => p.cara.saga === saga);
    if (suyos.length) return <PaginaSaga key={saga} saga={saga} sub={sub} gente={suyos} sagas={[...new Set(gente.map(p => p.cara.saga))]} puedeUsar={puedeUsar} nuevas={t.nuevas} aSeccion={aSeccion} alAtras={() => subir(undefined)} />;
  }
  return <Portada gente={gente} cartas={cartas} abierto={abierto} alAbrir={() => { sonar("tapa"); setAbierto(true); }} aSeccion={aSeccion} nuevas={t.nuevas} puedeUsar={puedeUsar} estado={estado} hay={!!catalogo} reintentar={reintentar} />;
}

function Espera({ estado, reintentar }: { estado: string; reintentar: () => void }) {
  return <div className="co-nada" role="status">{estado === "cargando" ? <p>Cargando el álbum…</p>
    : <><p>Los personajes no están disponibles en esta sesión.</p>{banderaV3() && <button type="button" className="sm-b si" onClick={reintentar}>Reintentar</button>}</>}</div>;
}
/** Cuántas cartas recién ganadas hay entre estos personajes. */
const cuentaNuevas = (l: readonly Principal[], nuevas: ReadonlySet<string>) => new Set(l.flatMap(figurasDe).map(x => "personaje:" + cartaDe(x.id)).filter(c => nuevas.has(c))).size;
/** Cuántas cartas distintas hay: los estilos de una misma carta (Star-Lord) cuentan una vez, igual que en la biblioteca. */
const cuentaCartas = (l: readonly Principal[], puedeUsar: Usar) => { const f = l.flatMap(figurasDe).map(x => x.id); return { mias: new Set(f.filter(puedeUsar).map(cartaDe)).size, total: new Set(f.map(cartaDe)).size }; };

// ---------- Portada y universos ----------
const ULTIMO = "alv-album-ultimo";
const leerUltimo = () => { try { return localStorage.getItem(ULTIMO); } catch { return null; } };

const tonoSaga = (k: number) => 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][k % 8]! / 12);
function Portada({ gente, cartas, abierto, alAbrir, aSeccion, nuevas, puedeUsar, estado, hay, reintentar }: { gente: readonly Principal[]; cartas: readonly CartaAlbum[]; abierto: boolean; nuevas: ReadonlySet<string>; alAbrir: () => void; aSeccion: (id: IdSeccion) => void; puedeUsar: Usar; estado: string; hay: boolean; reintentar: () => void }) {
  const cuenta = (l: readonly Principal[]) => cuentaCartas(l, puedeUsar);
  const sagas = [...new Set(gente.map(p => p.cara.saga))], todo = cuenta(gente), resto = avance(cartas.filter(c => c.tipo !== "personaje"));
  const ultimo = principalDeFigura(gente, leerUltimo() ?? ""), global = { mias: todo.mias + resto.mias, total: todo.total + resto.total };
  const caraSaga = (s: string) => { const suyos = gente.filter(p => p.cara.saga === s); return (suyos.find(p => p.id === ASPECTO_SAGA[s]?.cara) ?? suyos[0]!).cara.foto; };
  return <SeccionMenu clase="t-coleccionador ab" activa="coleccion" titulo="Álbum">
    <div className="ab-mesa" data-cerrado={abierto ? undefined : ""}><div className={"ab-libro ab-portada" + (abierto ? " abierto" : "")}>
      <section className="ab-hoja izq" aria-label="Personajes">
        <PortadaSeccion id="personajes" {...todo} nuevas={cuentaNuevas(gente, nuevas)} arte={sagas.slice(0, 5).map(s => { const f = caraSaga(s); return f && <img key={s} src={f} alt="" decoding="async" draggable={false} onError={reintentarFoto} />; })} />
        <div className="ab-accesos">
          {ultimo && <button type="button" className="ab-seguir" onClick={() => alAlbum("p." + leerUltimo()!)}>{ultimo.cara.foto && <img src={ultimo.cara.foto} alt="" draggable={false} />}<span><small>Seguir en</small><b>{ultimo.nombre}</b></span></button>}
          <BotonMando b="t" onClick={() => alAlbum("biblioteca")}>Biblioteca</BotonMando>
          <BotonMando b="c" onClick={() => ir("tienda")}>Sobres</BotonMando>
        </div>
      </section>
      <Argollas />
      <section className="ab-hoja der" aria-label="Universos">
        <h2 className="ab-tit">Universos</h2>
        {!hay ? <Espera estado={estado} reintentar={reintentar} /> : <div className="ab-universos">
          {sagas.map((s, k) => {
            const suyos = gente.filter(p => p.cara.saga === s), a = cuenta(suyos), van = cuentaNuevas(suyos, nuevas), foto = portadaSaga(s), cara = caraSaga(s);
            return <button key={s} type="button" data-sin-clic className="ab-universo" data-primero={k ? undefined : ""} style={{ "--sg": ASPECTO_SAGA[s]?.color ?? "#6a49b8", "--k": k } as CSSProperties}
              onClick={e => { sonar("universo", tonoSaga(k)); if (foto) anotar("universo", { rect: e.currentTarget.getBoundingClientRect(), src: foto }); alAlbum("s." + s); }}
              aria-label={`${nombreSaga(s)}, ${plural(suyos.length, "personaje", "personajes")}${estaCompleto(a.mias, a.total) ? ", completo" : ""}${van ? `, ${plural(van, "nueva", "nuevas")}` : ""}`}>
              {foto ? <img className="fondo" src={foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} /> : cara && <img className="cara" src={cara} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}
              <span className="ab-logo"><LogoSeccion id={s} nombre={nombreSaga(s)} /></span>
              <progress value={a.mias} max={a.total} aria-hidden="true" />{van > 0 ? <i className="ab-mas" aria-hidden="true">+{van}</i> : estaCompleto(a.mias, a.total) && <SelloChico />}
            </button>;
          })}
        </div>}
      </section>
      <button type="button" className="ab-tapa" data-sin-clic data-b={abierto ? undefined : "x"} onClick={alAbrir} {...inclina} tabIndex={abierto ? -1 : 0} aria-hidden={abierto || undefined} aria-label="Abrir el álbum">
        <span className="ab-tapa-giro"><span className="ab-tapa-frente"><i className="ab-studs" aria-hidden="true" /><i className="ab-tapa-luz" aria-hidden="true" /><b>ALV</b><em>Collection</em><small>{global.total ? `${global.mias} de ${global.total}` : "Tu universo"}</small></span>
          <span className="ab-tapa-dentro" aria-hidden="true" /></span>
      </button>
      <Rafaga />
    </div><Separadores activa="personajes" alIr={aSeccion} /></div>
  </SeccionMenu>;
}

// ---------- Páginas con bolsas ----------
interface Bolsa { clave: string; rareza: string; etiqueta: string; cara: ReactNode; /** Cuántas cartas hay detrás. */ pila?: number; marca?: string; nueva?: boolean; /** Descubierta: se inclina y brilla. La que falta se queda mate y quieta. */ mia: boolean; /** Recién ganada: cae en su lugar. */ llega?: boolean; /** Su ilustración, para tenerla lista antes de pasar la hoja. */ foto?: string; abrir: (e: HTMLElement) => void }

let ultimoRoce = 0;
/** Un roce suave al pasar el cursor o el foco (del teclado o del control) sobre una carta; nunca en ráfaga ni con el dedo. */
const roza = (e: { type: string; currentTarget: HTMLElement; pointerType?: string }) => {
  if (e.type === "focus" ? !e.currentTarget.matches(":focus-visible") : e.pointerType !== "mouse") return;
  const t = performance.now(); if (t - ultimoRoce > 70) { ultimoRoce = t; sonar("roce"); }
};
/** La saga de al lado, al acabarse las hojas. */
interface Vecina { nombre: string; ir: () => void }
/** Dos páginas (una en celular) con las bolsas que quepan; se pasa de hoja con el dedo, los botones o las flechas. */
function Bolsas({ lista, vacio, clave, portada, antes, despues, separadores, sello }: { /** Cae al completarla. */ sello?: ReactNode; lista: readonly Bolsa[]; vacio: string; /** Recuerda en qué hoja se quedó. */ clave: string;
  /** La portada interior de la sección: va en la primera página. */ portada?: ReactNode; antes?: Vecina; despues?: Vecina; separadores: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null), toque = useRef<number | null>(null), deslizo = useRef(false), previas = portada ? 1 : 0;
  const [m, setM] = useState({ columnas: 1, filas: 1, carta: 0, dos: false }), [primera, setPrimera] = useState(() => { const l = lista.findIndex(b => b.llega); return l >= 0 ? l : Number(sessionStorage.getItem("alv-hoja-" + clave) ?? -1); });
  /** La hoja que va girando: de cuál a cuál. Cada vuelta empieza de nuevo, aunque la anterior no haya acabado. */
  const [giro, setGiro] = useState<{ de: number; a: number } | null>(null), [entra, setEntra] = useState(true);
  useLayoutEffect(() => {
    const c = caja.current; if (!c) return;
    const medir = () => { const dos = c.clientWidth >= 760, ancho = dos ? (c.clientWidth - 64) / 2 : c.clientWidth; setM({ ...acomodo(ancho - 32, c.clientHeight - 30, dos ? 148 : 92, 12), dos }); };
    medir(); const ro = new ResizeObserver(medir); ro.observe(c); return () => ro.disconnect();
  }, []);
  useEffect(() => { if (!lista.some(b => b.llega)) return; const r = setTimeout(() => sonar("guardar"), 420); return () => clearTimeout(r); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const r = setTimeout(() => setEntra(false), 700); return () => clearTimeout(r); }, []);
  useEffect(() => { if (!giro) return; const r = setTimeout(() => setGiro(null), 450); return () => clearTimeout(r); }, [giro]);
  const porPagina = m.columnas * m.filas, paginas = Math.ceil(lista.length / porPagina) + previas, hojas = Math.max(1, Math.ceil(paginas / (m.dos ? 2 : 1))), hoja = Math.min(hojaDe(primera, porPagina, previas, m.dos), hojas - 1);
  const enfocar = useRef<"primera" | "ultima" | null>(null);
  const pasar = (d: number) => {
    const h = hoja + d; if (h < 0) return antes?.ir(); if (h >= hojas) return despues?.ir();
    const p = primeraDe(h, porPagina, previas, m.dos);
    sonar(d > 0 ? "hoja" : "hojaAtras"); setEntra(false); setGiro(movimientoReducido() ? null : { de: hoja, a: h }); setPrimera(p); try { sessionStorage.setItem("alv-hoja-" + clave, String(p)); } catch { /* nada */ }
    if (caja.current?.contains(document.activeElement)) enfocar.current = d > 0 ? "primera" : "ultima";
  };
  useEffect(() => { const l = caja.current?.querySelectorAll<HTMLElement>(".ab-hoja:not([inert]) .ab-bolsa > button"), e = enfocar.current; enfocar.current = null; if (e && l?.length) l[e === "primera" ? 0 : l.length - 1]!.focus({ preventScroll: true }); }, [hoja]);
  // Con la hoja quieta se bajan las ilustraciones de la siguiente: al pasarla ya están.
  useEffect(() => { const r = setTimeout(() => { const i = Math.max(0, primeraDe(hoja + 1, porPagina, previas, m.dos)); for (const b of lista.slice(i, i + porPagina * (m.dos ? 2 : 1))) if (b.foto) new Image().src = b.foto; }, 500); return () => clearTimeout(r); }, [hoja, porPagina, m.dos]); // eslint-disable-line react-hooks/exhaustive-deps
  const bolsa = (b: Bolsa | undefined, k: number, i: number) => <li key={b?.clave ?? "v" + k} className={"ab-bolsa" + (b ? "" : " vacia")} data-llega={b?.llega || undefined} style={{ "--k": Math.min(8, k) } as CSSProperties} {...(b?.mia ? inclina : undefined)}>
    {b && <button type="button" data-sin-clic data-primero={i ? undefined : ""} data-mia={b.mia || undefined} onPointerEnter={roza} onFocus={roza} data-rareza={b.rareza} data-pila={b.pila && b.pila > 1 ? Math.min(3, b.pila) : undefined} aria-label={b.etiqueta} onClick={e => { if (!deslizo.current) b.abrir(e.currentTarget); deslizo.current = false; }}>
      <span className="ab-cara">{b.cara}{b.mia && <i className="ab-brillo" aria-hidden="true" />}</span>
      {b.marca && <span className="ab-marca" aria-hidden="true">{b.marca}</span>}
      {b.nueva && <span className="t-cuantas nueva" aria-hidden="true">¡Nueva!</span>}
    </button>}
  </li>;
  const pagina = ({ n, papel, vieja }: { n: number; papel: Papel; vieja: boolean }) => {
    const lado = m.dos ? n % 2 ? "der" : "izq" : "sola", comun = { "data-papel": papel, ...(vieja ? { inert: "", "aria-hidden": true } : {}) }, ini = (n - previas) * porPagina;
    if (portada && !n) return <div key={n} className={"ab-hoja ab-bolsas con-portada " + lado} {...comun}>{portada}</div>;
    return <ul key={n} className={"ab-hoja ab-bolsas " + lado} {...comun} style={{ "--cw": `${m.carta}px`, "--cc": m.columnas, "--cf": m.filas } as CSSProperties}>
      {Array.from({ length: porPagina }, (_, k) => bolsa(lista[ini + k], k + (m.dos && n % 2 ? m.columnas : 0), ini + k - Math.max(0, primera)))}</ul>;
  };
  const vistas = giro && giro.a === hoja ? paginasDelGiro(giro.de, giro.a, m.dos) : (m.dos ? [hoja * 2, hoja * 2 + 1] : [hoja]).map(n => ({ n, papel: "quieta" as const, vieja: false }));
  const alFin = hoja === hojas - 1, alInicio = hoja === 0;
  return <>
    <div className="ab-mesa"><div ref={caja} className="ab-libro abierto ab-paginas" data-hojas onPointerDown={e => { toque.current = e.clientX; deslizo.current = false; }} onPointerCancel={() => { toque.current = null; }}
      onPointerUp={e => { const d = toque.current === null ? 0 : e.clientX - toque.current; toque.current = null; if (Math.abs(d) > 45) { deslizo.current = true; pasar(d < 0 ? 1 : -1); } }}>
      {!lista.length ? <div className="co-nada" role="status"><p>{vacio}</p></div> : m.carta > 0 && <div className={"ab-pliego" + (m.dos ? "" : " una")} data-entra={entra || undefined}>{vistas.map(pagina)}{m.dos && <Argollas />}</div>}
      <Crece /><Rafaga />{sello}
    </div>{separadores}</div>
    <nav className="co-hojas" aria-label="Hojas" style={{ visibility: hojas > 1 || antes || despues ? undefined : "hidden" }}>
      <button type="button" className="sm-b" data-sin-clic data-orilla={alInicio ? undefined : "izq"} disabled={alInicio && !antes} onClick={() => pasar(-1)}>{alInicio && antes ? `‹ ${antes.nombre}` : "Anterior"}</button>
      <span aria-live="polite">{hoja + 1} / {hojas}</span>
      <button type="button" className="sm-b" data-sin-clic data-orilla={alFin ? undefined : "der"} disabled={alFin && !despues} onClick={() => pasar(1)}>{alFin && despues ? `${despues.nombre} ›` : "Siguiente"}</button>
    </nav>
  </>;
}

type Rol = "todos" | "heroe" | "villano" | "otro";
const ROLES: readonly Rol[] = ["todos", "heroe", "villano", "otro"];
const NOMBRE_ROL: Record<Rol, string> = { todos: "Todos", heroe: "Héroes", villano: "Villanos", otro: "Otros" };

function PaginaSaga({ saga, sub, gente, sagas, puedeUsar, nuevas, aSeccion, alAtras }: { saga: string; sub?: string; gente: readonly Principal[]; /** Todas, en orden: al acabarse las hojas se sigue con la de al lado. */ sagas: readonly string[]; aSeccion: (id: IdSeccion) => void; puedeUsar: Usar; nuevas: ReadonlySet<string>; alAtras: () => void }) {
  const [rol, setRol] = useState<Rol>("todos");
  const subs = useMemo(() => subsagasCon(saga, gente.map(p => p.cara.id)), [gente, saga]), aqui = subs.find(s => s.id === sub);
  const roles = ROLES.filter(r => r === "todos" || gente.some(p => p.cara.bando === r));
  const lista = ordenAlbum(gente).filter(p => (!aqui || subsagaDe(p.cara.id, saga)?.id === aqui.id) && (rol === "todos" || p.cara.bando === rol));
  const lenguetas = [{ id: "", nombre: "Todos", color: ASPECTO_SAGA[saga]?.color ?? "#6a49b8" }, ...subs], en = Math.max(0, lenguetas.findIndex(l => l.id === (aqui?.id ?? "")));
  const irSub = (id: string) => { sonar("tic"); cambiarA("s." + saga + (id ? "." + id : "")); };
  const pasoSub = (d: number) => irSub(lenguetas[(en + d + lenguetas.length) % lenguetas.length]!.id);
  const tira = useRef<HTMLDivElement>(null);
  useEffect(() => { const c = tira.current, e = c?.querySelector<HTMLElement>("[aria-pressed=true]"); if (c && e) c.scrollTo({ left: e.offsetLeft - (c.clientWidth - e.offsetWidth) / 2, behavior: "smooth" }); }, [en]);
  const [llega] = useState(() => reciente("llega")?.clave), suyas = cuentaCartas(lista, puedeUsar), todas = rol === "todos";
  const bolsas = lista.map((p): Bolsa => {
    const f = figurasDe(p), t = puedeUsar(p.cara.id) ? p.cara : f.find(x => puedeUsar(x.id)) ?? p.cara, mia = puedeUsar(t.id), v = p.variantes.length;
    return { clave: p.id, mia, llega: !!llega && f.some(x => "personaje:" + cartaDe(x.id) === llega), foto: mia ? arteCartaV2(t.id)?.arte : undefined, rareza: edicionDe(t.id), pila: f.length, nueva: f.some(x => nuevas.has("personaje:" + cartaDe(x.id))), marca: v > 1 ? plural(v, "variante", "variantes") : f.length > 1 ? plural(f.length, "estilo", "estilos") : undefined,
      etiqueta: `${p.nombre}${v > 1 ? `, ${v} variantes` : ""}${mia ? "" : ", te falta"}. Ver su página`,
      cara: mia ? <CartaPersonaje tarjeta={t} conseguida estilo /> : <CartaOculta nombre={p.nombre} nivel={edicionDe(t.id)} figura={t.foto} />, abrir: e => { sonar("tomar"); anotar("carta", { rect: e.getBoundingClientRect() }); alAlbum("p." + t.id); } };
  });
  const vecina = (d: 1 | -1): Vecina | undefined => { const s = sagas[sagas.indexOf(saga) + d]; return s ? { nombre: nombreSaga(s), ir: () => { sonar(d > 0 ? "hoja" : "hojaAtras"); anotar("salto", { d, hojas: 1, color: ASPECTO_SAGA[s]?.color ?? "#6a49b8" }); cambiarA("s." + s); } } : undefined; };
  const fondo = portadaSaga(saga);
  return <SeccionMenu clase="t-coleccionador ab" activa="coleccion" titulo={nombreSaga(saga)} alAtras={alAtras}
    subs={subs.length > 1 ? <nav className="ab-lenguetas" aria-label="Grupos">
      <button type="button" className="mn-lr" data-b="l1" onClick={() => pasoSub(-1)} aria-label="Grupo anterior"><Gatillo b="l1" /></button>
      <div ref={tira}>{lenguetas.map(l => <button key={l.id} type="button" aria-pressed={l === lenguetas[en]} aria-label={l.nombre} style={{ "--sg": l.color } as CSSProperties} onClick={() => irSub(l.id)}>{l.id ? <Marca id={l.id} nombre={l.nombre} /> : l.nombre}</button>)}</div>
      <button type="button" className="mn-lr" data-b="r1" onClick={() => pasoSub(1)} aria-label="Grupo siguiente"><Gatillo b="r1" /></button>
    </nav> : undefined}
    extra={<div className="ab-extra">
      {roles.length > 2 && <BotonMando b="t" aria-label={`Viendo: ${NOMBRE_ROL[rol]}. Cambiar`} onClick={() => { sonar("tic"); setRol(roles[(roles.indexOf(rol) + 1) % roles.length]!); }}>{NOMBRE_ROL[rol]}</BotonMando>}
      <Avance {...suyas} nuevas={cuentaNuevas(lista, nuevas)} nombre={nombreSaga(saga)} /></div>}>
    <div className="ab-cuerpo" data-fondo={fondo ? "" : undefined} style={{ "--sg": aqui?.color ?? ASPECTO_SAGA[saga]?.color ?? "#6a49b8", "--fondo": fondo ? `url("${fondo}")` : undefined } as CSSProperties}><Bolsas key={saga + (aqui?.id ?? "") + rol} clave={saga + (aqui?.id ?? "") + rol} lista={bolsas} vacio="No hay personajes con este filtro." antes={vecina(-1)} despues={vecina(1)} sello={todas && <SelloCompleto clave={"s." + saga + (aqui ? "." + aqui.id : "")} {...suyas} />} separadores={<Separadores activa="personajes" alIr={aSeccion} />} /></div>
  </SeccionMenu>;
}

function PaginaCartas({ tipo, cartas, catalogo, aSeccion, alAtras }: { aSeccion: (id: IdSeccion) => void; tipo: "artes" | "comodines"; cartas: readonly CartaAlbum[]; catalogo: CatalogoV3 | null; alAtras: () => void }) {
  const t = useTienda(), [abierta, setAbierta] = useState<string | null>(null), [llega] = useState(() => reciente("llega")?.clave);
  const ofertas = useMemo(() => ofertasPersonajes([]), []), { ocupado, comprar, descartar } = useAccionesCarta(ofertas);
  const carta = cartas.find(c => c.clave === abierta), mias = cartas.filter(c => c.mia), a = avance(cartas), titulo = tipo === "artes" ? "Artes" : "Tácticas";
  const precio = (c: CartaAlbum) => precioDe(c, t.preciosReposicion, ofertas, t.personajes);
  const bolsas = cartas.map((c): Bolsa => ({ clave: c.clave, mia: c.mia, llega: c.clave === llega, pila: c.cuantas, rareza: c.edicion, cara: <Frente c={c} />, marca: c.cuantas > 1 ? "×" + c.cuantas : undefined, nueva: t.nuevas.has(c.clave), etiqueta: `${c.nombre}, ${NOMBRE_EDICION[c.edicion]}, ${c.mia ? "ver carta" : "te falta"}`,
    abrir: e => { if (c.mia) { sonar("tomar"); anotar("carta", { rect: e.getBoundingClientRect() }); setAbierta(c.clave); return; } const p = precio(c); if (p) void comprar(c, p, true); else { sonar("tic"); aviso("Esta carta sale en los sobres."); } } }));
  const van = cartas.filter(c => t.nuevas.has(c.clave)).length, abanico = [...mias, ...cartas.filter(c => !c.mia)].slice(0, 3);
  return <SeccionMenu clase="t-coleccionador ab" activa="coleccion" titulo={titulo} alAtras={alAtras} extra={<div className="ab-extra"><Avance {...a} nuevas={van} nombre={titulo} /></div>}
    fijo={carta?.mia && <Detalle c={carta} catalogo={catalogo} ocupado={ocupado} precio={precio(carta)} alComprar={comprar} alDescartar={descartar} alCerrar={() => setAbierta(null)}
      alPasar={mias.length > 1 ? d => { sonar("tic"); setAbierta(mias[(mias.indexOf(carta) + d + mias.length) % mias.length]!.clave); } : undefined} />}>
    <div className="ab-cuerpo" style={{ "--sg": colorSeccion(tipo) } as CSSProperties}><Bolsas clave={tipo} lista={bolsas} vacio="Las portadas no están disponibles en esta sesión." separadores={<Separadores activa={tipo} alIr={aSeccion} />}
      sello={<SelloCompleto clave={tipo} {...a} />}
      portada={<PortadaSeccion id={tipo} {...a} nuevas={van} arte={abanico.map(c => <span key={c.clave}><Frente c={c} /></span>)} />} /></div>
  </SeccionMenu>;
}

// ---------- Un personaje: variantes, estilos y ficha ----------
function PaginaPersonaje({ quien, id, gente, catalogo, puedeUsar, subir, aSeccion }: { aSeccion: (id: IdSeccion) => void; quien: Principal; id: string; gente: readonly Principal[]; catalogo: CatalogoV3; puedeUsar: Usar; subir: (padre: string | undefined) => void }) {
  const { uid } = useSesion(), caps = useCapsulas(uid), comprar = useComprarEnTaller();
  const { variante, estilo } = lugarDe([quien], id)!, t = estilo.t, carta = cartaDe(id), saga = t.saga, sub = subsagaDe(quien.cara.id, saga);
  const libre = puedeUsar(id), enJuego = personajeTalCual(figuraActiva(caps)) === id, nivel = edicionDe(id), numero = numeroAlbum(carta), v2 = cartaV2(id), h = FICHAS_PERSONAJES[carta], conBio = !!BIOS[carta];
  useEffect(() => { try { localStorage.setItem(ULTIMO, id); } catch { /* sin almacenamiento */ } }, [id]);
  const [en3d, setEn3d] = useState(() => !movimientoReducido()), [vista, setVista] = useState<"datos" | "pelea" | "bio">("datos"), [medias, setMedias] = useState(0), giro = useRef<HTMLSpanElement>(null), caja = useRef<HTMLButtonElement>(null), vuela = useLlegada(caja, giro);
  // La figura sale de su carta: se pide cuando la carta ya llegó y nadie sigue pasando de una a otra. Una escena a la vez.
  const [pide, setPide] = useState<string | null>(null), [lista, setLista] = useState<string | null>(null), primeraVez = useRef(vuela);
  useEffect(() => { setLista(null); setPide(null); if (!en3d || !libre) return; const r = setTimeout(() => { primeraVez.current = false; setPide(id); }, primeraVez.current ? 700 : 300); return () => clearTimeout(r); }, [id, en3d, libre]);
  useEffect(() => { if (lista === id) sonar("figura"); }, [lista, id]);
  const conFigura = en3d && libre && lista === id;
  useEffect(() => setMedias(0), [id]);
  const voltear = (n: number) => { sonar("voltear"); setMedias(x => x + n); };
  useGiroLibre(giro, voltear, !conFigura);
  const bio = conBio && vista === "bio";
  const ver = (x: string) => { if (x !== id) { sonar("encaje"); cambiarA("p." + x); } };
  /** De cada variante, el estilo que se puede usar; si ninguno, el que la representa. */
  const caraDe = (v: typeof variante) => puedeUsar(v.cara.id) ? v.cara.id : v.trajes.find(x => puedeUsar(x.t.id))?.t.id ?? v.cara.id;
  const vecinos = useMemo(() => ordenAlbum(gente.filter(p => p.cara.saga === saga)), [gente, saga]), n = vecinos.indexOf(quien), hermanos = hermanosDe(vecinos, quien);
  const pasoVecino = (d: number) => { const p = vecinos[(n + d + vecinos.length) % vecinos.length]!; setVista("datos"); ver(caraDe(p.variantes[0]!)); };
  const k = variante.trajes.indexOf(estilo), kv = quien.variantes.indexOf(variante), nt = variante.trajes.length, nv = quien.variantes.length;
  const guardando = useRef(false);
  const jugar = async () => {
    if (guardando.current) return;
    const v3 = leerV3(trajeDe(catalogo, id)); if (!v3) { sonar("error"); aviso("No se pudo cargar este personaje."); return; }
    guardando.current = true;
    const ahora = leerCapsulas(uid), vacio = ahora.slots.findIndex(s => !s);
    const r = await guardarFiguraNueva(uid, ahora.activa ?? Math.max(0, vacio), v3, t.nombre).catch(() => "error" as const);
    guardando.current = false;
    if (r === "error") { sonar("error"); aviso("No se pudo guardar. Intenta otra vez."); return; }
    sonar("exito"); aviso(`Vas a jugar con ${t.nombre}.`);
  };
  // La variante y el estilo elegidos siempre a la vista en su tira.
  const ficha = useRef<HTMLElement>(null);
  useEffect(() => ficha.current?.querySelectorAll<HTMLElement>(".ab-tira").forEach(c => { const e = c.querySelector<HTMLElement>("[aria-pressed=true]"); if (e) c.scrollTo({ left: e.offsetLeft - (c.clientWidth - e.offsetWidth) / 2, behavior: movimientoReducido() ? "auto" : "smooth" }); }), [id]);
  const padre = "s." + saga + (sub && gente.some(p => p.cara.saga === saga && subsagaDe(p.cara.id, saga)?.id !== sub.id) ? "." + sub.id : "");
  return <SeccionMenu clase="t-coleccionador ab ab-quien" activa="coleccion" titulo={quien.nombre} alAtras={() => subir(padre)}
    subs={hermanos.length > 0 && <nav className="ab-hermanos" aria-label={`Sección ${quien.seccion!.nombre}`} style={{ "--sg": sub?.color ?? "#6a49b8" } as CSSProperties}>
      {hermanos.map(p => <button key={p.id} type="button" aria-pressed={p === quien} onClick={() => { if (p !== quien) { setVista("datos"); ver(caraDe(p.variantes[0]!)); } }}>
        {p.cara.foto && <img src={p.cara.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}<b>{p.nombre}</b></button>)}</nav>}
    extra={<div className="ab-extra"><span className="ab-lugar">{sub ? <Marca id={sub.id} nombre={sub.nombre} /> : <LogoSeccion id={saga} nombre={nombreSaga(saga)} />}</span>
      {vecinos.length > 1 && <span className="ab-vecinos"><button type="button" className="sm-b" data-ir="izq" onClick={() => pasoVecino(-1)} aria-label="Personaje anterior">‹</button><small>{n + 1} / {vecinos.length}</small><button type="button" className="sm-b" data-ir="der" onClick={() => pasoVecino(1)} aria-label="Personaje siguiente">›</button></span>}</div>}>
    <div className="ab-mesa"><div className="ab-libro abierto ab-ficha" style={{ "--sg": sub?.color ?? ASPECTO_SAGA[saga]?.color ?? "#6a49b8" } as CSSProperties}>
      <section className="ab-hoja izq" aria-label="Carta">
        <div className="ab-vitrina" data-rareza={nivel} data-ver={conFigura ? "figura" : "carta"} {...(libre ? inclina : undefined)}>
          <i key={"d-" + id} className="ab-destella" aria-hidden="true" />
          {pide === id && <div key={"f-" + id} className="ab-figura"><i aria-hidden="true" /><FiguraBio id={id} catalogo={catalogo} alLista={() => setLista(id)} /></div>}
          <button ref={caja} type="button" data-sin-clic className="ab-carta" aria-label="Voltear la carta" tabIndex={conFigura ? -1 : 0} aria-hidden={conFigura || undefined} onClick={() => voltear(1)}><span key={id} ref={giro} className="co-giro" style={{ "--giro": medias * 180 + "deg" } as CSSProperties}>
            <span className="co-cara">{libre && <AuraViva nivel={nivel} />}{libre ? <CartaPersonaje tarjeta={t} conseguida revelada estilo /> : <CartaOculta nombre={t.nombre} nivel={nivel} figura={t.foto} />}{libre && <BrilloVivo nivel={nivel} />}</span><img className="co-cara co-dorso" src={REVERSO} alt="" /></span></button>
        </div>
        {libre && <BotonMando b="t" className="ab-3d" aria-pressed={en3d} onClick={() => { sonar("clic"); setEn3d(!en3d); }}>{en3d ? "Ver la carta" : "Ver en 3D"}</BotonMando>}
      </section>
      <Argollas />
      <section ref={ficha} className="ab-hoja der" aria-label="Ficha">
        {(nv > 1 || quien.proximas.length > 0) && <div className="ab-fila"><h3>Variantes</h3><div className="ab-tira" role="group" aria-label="Variantes">
          {quien.variantes.map((v, i) => <button key={v.id} type="button" className="ab-ficha-v" aria-pressed={v === variante} data-b={nv > 1 && i === (kv + 1) % nv ? "r1" : nv > 1 && i === (kv - 1 + nv) % nv ? "l1" : undefined} aria-label={v.corto} onClick={() => ver(caraDe(v))}>
            {v.cara.foto && <img className={v.trajes.some(x => puedeUsar(x.t.id)) ? undefined : "sombra"} src={v.cara.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}<b>{v.corto}</b></button>)}
          {quien.proximas.map(p => <span key={p} className="ab-ficha-v pronto" aria-label={`${p}, próximamente`}>{quien.cara.foto && <img className="sombra" src={quien.cara.foto} alt="" draggable={false} />}<i aria-hidden="true"><Icono id="lock" /></i><b>{p}</b></span>)}
        </div></div>}
        {nt > 1 && <div className="ab-fila"><h3>Estilos</h3><div className="ab-tira" role="group" aria-label={`Estilos de ${variante.corto}`}>
          {variante.trajes.map((x, i) => <button key={x.t.id} type="button" className="ab-ficha-v estilo" aria-pressed={x === estilo} data-ir={[i === (k - 1 + nt) % nt && "arr", i === (k + 1) % nt && "aba"].filter(Boolean).join(" ") || undefined} aria-label={x.texto + (puedeUsar(x.t.id) ? "" : ", te falta")} onClick={() => ver(x.t.id)}>
            {x.t.foto && <img className={puedeUsar(x.t.id) ? undefined : "sombra"} src={x.t.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}{!puedeUsar(x.t.id) && <i aria-hidden="true"><Icono id="lock" /></i>}<b>{x.texto}</b></button>)}
        </div></div>}
        <div className="ab-renglon"><p className="co-ficha" data-rareza={nivel}><b>{NOMBRE_EDICION[nivel]}</b><span className="ab-nombre">{t.nombre}</span>{numero && <span>{esOtroEstilo(id) ? "Estilo de la carta " : ""}N.º {numero} de {totalAlbum()}</span>}</p>
        <SubPestanas chico etiqueta="Qué ver" valor={vista === "bio" && !conBio ? "datos" : vista} opciones={[{ id: "datos", texto: "Datos" }, { id: "pelea", texto: "Pelea" }, ...(conBio ? [{ id: "bio" as const, texto: "Bio" }] : [])]} alElegir={v => { sonar("tic"); setVista(v); if (v === "bio" && libre) setEn3d(true); }} /></div>
        <div key={carta + vista} className="ab-texto sm-desliza ap-vitrina-info">
          {vista === "pelea" ? <FichaPelea id={carta} /> : bio ? <BioPersonaje id={carta} catalogo={catalogo} /> : <><Habilidades id={id} />{h && <dl className="ce-ficha">
            {v2?.real && <div><dt>Nombre real</dt><dd>{v2.real}</dd></div>}
            <div><dt>Quién es</dt><dd>{h.descripcion}</dd></div>
            <div><dt>Primera aparición</dt><dd>{h.primera}</dd></div>
            {h.autores && <div><dt>Creado por</dt><dd>{h.autores}</dd></div>}
            <div className="ce-dato"><dt>Dato curioso</dt><dd>{h.dato}</dd></div>
          </dl>}</>}
        </div>
        <div className="ab-acciones">{libre ? <BotonMando b="x" className="ab-jugar" disabled={enJuego} onClick={() => void jugar()}>{enJuego ? "Es tu personaje" : "Jugar con este"}</BotonMando>
          : <BotonMando b="x" className="ab-jugar" onClick={() => comprar(id, t.nombre)}>Conseguir</BotonMando>}</div>
      </section>
    </div><Separadores activa="personajes" alIr={aSeccion} palanca={false} /></div>
  </SeccionMenu>;
}
