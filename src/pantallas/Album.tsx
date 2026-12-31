// El álbum (Elías, 31 dic 2026: «al entrar se abre el álbum y según lo que elijas se abre la página donde están las tarjetas»).
// Cuatro lugares y una sola lista de personajes, la misma del selector: la portada que se abre en los universos, la página de una
// saga, la página de un personaje (variantes y estilos, desde ahí se elige para jugar) y las de artes y comodines.
// La biblioteca, con buscador, rarezas y repetidas, sigue en Coleccion.tsx.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { figuraActiva, leerCapsulas, useCapsulas } from "../app/figura3d";
import { useGiroLibre } from "../app/giroLibre";
import { portadaSaga, reintentarFoto, versionPortadas } from "../app/portadas";
import { href, ir } from "../app/rutas";
import { useSesion } from "../app/sesion";
import { sonar } from "../app/sonido";
import { BIOS } from "../content/bios";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { NUMEROS_PERSONAJES } from "../content/numerosPersonajes";
import { ofertasPersonajes, rarezaPersonaje } from "../content/personajesTienda";
import { NOMBRE_RAREZA } from "../content/rarezas";
import { Icono } from "../ds";
import { ASPECTO_SAGA, banderaV3, cartaDe, cartasUnicas, esOtroEstilo, figurasDe, hermanosDe, leerV3, lugarDe, nombreSaga, personajeTalCual, principalDeFigura, principales, subsagaDe, subsagasCon, tarjetas, trajeDe, useEstadoCatalogoV3, type CatalogoV3, type Principal } from "../personajes/integracion";
import { FichaPelea, Marca } from "../personajes/Sello";
import { cargarTienda, marcarVistas, useTienda } from "../servicios/tienda";
import { BioPersonaje, FiguraBio } from "./BioPersonaje";
import { CartaOculta, CartaPersonaje, REVERSO } from "./CartaPersonaje";
import { Biblioteca } from "./Coleccion";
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
/** Cambia de página sin sumar un paso a «Atrás» (de una variante a otra, de un personaje al de al lado). */
const cambiarA = (arg: string) => location.replace(href("coleccion", arg));
const alAlbum = (arg?: string) => ir("coleccion", arg);

/** «Atrás» sube un nivel del álbum. Si el nivel de arriba es de donde se venía, regresa de verdad y no se acumulan pasos. */
function useSubir(arg: string | undefined) {
  const pila = useRef<(string | undefined)[]>([arg]);
  useEffect(() => {
    const p = pila.current;
    if (p.at(-1) === arg) return;
    if (p.length > 1 && p.at(-2) === arg) p.pop(); else p.push(arg);
  }, [arg]);
  return (padre: string | undefined) => {
    const p = pila.current;
    if (p.length > 1 && p.at(-2) === padre) history.back();
    else { p[p.length - 1] = padre; location.replace(href("coleccion", padre)); }
  };
}

export function Album({ arg }: { arg?: string }) {
  const t = useTienda(), puedeUsar = usePuedeUsar(true), subir = useSubir(arg);
  const { catalogo, estado, reintentar } = useEstadoCatalogoV3();
  useEffect(() => { void cargarTienda(); return marcarVistas; }, []);
  const lista = useMemo(() => catalogo ? tarjetas(catalogo.catalogo) : [], [catalogo]);
  const gente = useMemo(() => principales(lista), [lista]);
  const portadas = versionPortadas();
  const cartas = useMemo(() => armarAlbum(cartasUnicas(lista), t.cartas ?? {}, t.comodines), [lista, t.cartas, t.comodines, portadas]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Se abre solo cada vez que se entra desde el menú; al volver de una página ya está abierto. */
  const [abierto, setAbierto] = useState(!!arg);
  useEffect(() => { if (abierto) return; const r = setTimeout(() => { sonar("voltear"); setAbierto(true); }, 750); return () => clearTimeout(r); }, [abierto]);

  if (arg === "biblioteca") return <Biblioteca alAtras={() => subir(undefined)} />;
  if (arg === "artes" || arg === "comodines") return <PaginaCartas key={arg} tipo={arg} cartas={cartas.filter(c => c.tipo === (arg === "artes" ? "coleccionable" : "comodin"))} catalogo={catalogo} alAtras={() => subir(undefined)} />;
  if (arg && !catalogo) return <SeccionMenu clase="t-coleccionador ab" activa="coleccion" titulo="Álbum" alAtras={() => subir(undefined)}>
    <div className="ab-libro abierto"><Espera estado={estado} reintentar={reintentar} /></div></SeccionMenu>;
  if (arg?.startsWith("p.") && catalogo) {
    const id = arg.slice(2), quien = principalDeFigura(gente, id);
    if (quien) return <PaginaPersonaje quien={quien} id={id} gente={gente} catalogo={catalogo} puedeUsar={puedeUsar} subir={subir} />;
  }
  if (arg?.startsWith("s.")) {
    const [, saga = "", sub] = arg.split("."), suyos = gente.filter(p => p.cara.saga === saga);
    if (suyos.length) return <PaginaSaga key={saga} saga={saga} sub={sub} gente={suyos} puedeUsar={puedeUsar} nuevas={t.nuevas} alAtras={() => subir(undefined)} />;
  }
  return <Portada gente={gente} cartas={cartas} abierto={abierto} alAbrir={() => { sonar("voltear"); setAbierto(true); }} puedeUsar={puedeUsar} estado={estado} hay={!!catalogo} reintentar={reintentar} />;
}

function Espera({ estado, reintentar }: { estado: string; reintentar: () => void }) {
  return <div className="co-nada" role="status">{estado === "cargando" ? <p>Cargando el álbum…</p>
    : <><p>Los personajes no están disponibles en esta sesión.</p>{banderaV3() && <button type="button" className="sm-b si" onClick={reintentar}>Reintentar</button>}</>}</div>;
}
/** Cuántas cartas distintas hay: los estilos de una misma carta (Star-Lord) cuentan una vez, igual que en la biblioteca. */
const cuentaCartas = (l: readonly Principal[], puedeUsar: Usar) => { const f = l.flatMap(figurasDe).map(x => x.id); return { mias: new Set(f.filter(puedeUsar).map(cartaDe)).size, total: new Set(f.map(cartaDe)).size }; };
const Argollas = () => <span className="ab-argollas" aria-hidden="true"><i /><i /><i /></span>;
const Avance = ({ mias, total, nombre }: { mias: number; total: number; nombre: string }) => <span className="ab-avance"><b>{mias}<small> / {total}</small></b><progress value={mias} max={total || 1} aria-label={`Avance de ${nombre}`} /></span>;

// ---------- Portada y universos ----------
const ULTIMO = "alv-album-ultimo";
const leerUltimo = () => { try { return localStorage.getItem(ULTIMO); } catch { return null; } };

function Portada({ gente, cartas, abierto, alAbrir, puedeUsar, estado, hay, reintentar }: { gente: readonly Principal[]; cartas: readonly CartaAlbum[]; abierto: boolean; alAbrir: () => void; puedeUsar: Usar; estado: string; hay: boolean; reintentar: () => void }) {
  const cuenta = (l: readonly Principal[]) => cuentaCartas(l, puedeUsar);
  const sagas = [...new Set(gente.map(p => p.cara.saga))], todo = cuenta(gente);
  const artes = avance(cartas.filter(c => c.tipo === "coleccionable")), comodines = avance(cartas.filter(c => c.tipo === "comodin"));
  const ultimo = principalDeFigura(gente, leerUltimo() ?? ""), global = { mias: todo.mias + artes.mias + comodines.mias, total: todo.total + artes.total + comodines.total };
  return <SeccionMenu clase="t-coleccionador ab" activa="coleccion" titulo="Álbum">
    <div className={"ab-libro ab-portada" + (abierto ? " abierto" : "")}>
      <section className="ab-hoja izq" aria-label="Tu colección">
        <h2 className="ab-tit">Tu colección</h2>
        <div className="ab-global"><strong>{global.mias}<small> / {global.total}</small></strong><progress value={global.mias} max={global.total || 1} aria-label="Avance de toda la colección" /></div>
        <div className="ab-familias" role="group" aria-label="Tipos de carta">
          <span className="ab-familia"><b>Personajes</b><Avance {...todo} nombre="personajes" /></span>
          <button type="button" className="ab-familia" onClick={() => { sonar("paso"); alAlbum("artes"); }}><b>Artes</b><Avance {...artes} nombre="artes" /></button>
          <button type="button" className="ab-familia" onClick={() => { sonar("paso"); alAlbum("comodines"); }}><b>Tácticas</b><Avance {...comodines} nombre="comodines" /></button>
        </div>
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
            const suyos = gente.filter(p => p.cara.saga === s), a = cuenta(suyos), foto = portadaSaga(s), cara = (suyos.find(p => p.id === ASPECTO_SAGA[s]?.cara) ?? suyos[0]!).cara.foto;
            return <button key={s} type="button" className="ab-universo" data-primero={k ? undefined : ""} style={{ "--sg": ASPECTO_SAGA[s]?.color ?? "#6a49b8", "--k": k } as CSSProperties} onClick={() => { sonar("paso"); alAlbum("s." + s); }}
              aria-label={`${nombreSaga(s)}, ${plural(suyos.length, "personaje", "personajes")}`}>
              {foto ? <img className="fondo" src={foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} /> : cara && <img className="cara" src={cara} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}
              <span className="ab-logo"><LogoSeccion id={s} nombre={nombreSaga(s)} /></span>
              <progress value={a.mias} max={a.total} aria-hidden="true" />
            </button>;
          })}
        </div>}
      </section>
      <button type="button" className="ab-tapa" onClick={alAbrir} tabIndex={abierto ? -1 : 0} aria-hidden={abierto || undefined} aria-label="Abrir el álbum">
        <span className="ab-tapa-frente"><i className="ab-studs" aria-hidden="true" /><b>ALV</b><em>Collection</em><small>{global.total ? `${global.mias} de ${global.total}` : "Tu universo"}</small></span>
        <span className="ab-tapa-dentro" aria-hidden="true" />
      </button>
    </div>
  </SeccionMenu>;
}

// ---------- Páginas con bolsas ----------
interface Bolsa { clave: string; rareza: string; etiqueta: string; cara: ReactNode; /** Cuántas cartas hay detrás. */ pila?: number; marca?: string; nueva?: boolean; abrir: () => void }

/** Dos páginas (una en celular) con las bolsas que quepan; se pasa de hoja con el dedo, los botones o las flechas. */
function Bolsas({ lista, vacio, clave }: { lista: readonly Bolsa[]; vacio: string; /** Recuerda en qué hoja se quedó. */ clave: string }) {
  const caja = useRef<HTMLDivElement>(null), toque = useRef<number | null>(null), deslizo = useRef(false);
  const [m, setM] = useState({ columnas: 1, filas: 1, carta: 0, dos: false }), [primera, setPrimera] = useState(() => Number(sessionStorage.getItem("alv-hoja-" + clave)) || 0), [paso, setPaso] = useState(1);
  useLayoutEffect(() => {
    const c = caja.current; if (!c) return;
    const medir = () => { const dos = c.clientWidth >= 760, ancho = dos ? (c.clientWidth - 64) / 2 : c.clientWidth; setM({ ...acomodo(ancho - 32, c.clientHeight - 30, dos ? 148 : 92, 12), dos }); };
    medir(); const ro = new ResizeObserver(medir); ro.observe(c); return () => ro.disconnect();
  }, []);
  const porPagina = m.columnas * m.filas, por = porPagina * (m.dos ? 2 : 1), hojas = Math.max(1, Math.ceil(lista.length / por)), hoja = Math.min(Math.floor(primera / por), hojas - 1);
  const enfocar = useRef<"primera" | "ultima" | null>(null);
  const pasar = (d: number) => {
    const h = hoja + d; if (h < 0 || h >= hojas) return;
    sonar("voltear"); setPaso(d); setPrimera(h * por); try { sessionStorage.setItem("alv-hoja-" + clave, String(h * por)); } catch { /* nada */ }
    if (caja.current?.contains(document.activeElement)) enfocar.current = d > 0 ? "primera" : "ultima";
  };
  useEffect(() => { const l = caja.current?.querySelectorAll<HTMLElement>(".ab-bolsa > button"), e = enfocar.current; enfocar.current = null; if (e && l?.length) l[e === "primera" ? 0 : l.length - 1]!.focus(); }, [hoja]);
  const pagina = (n: number, lado: string) => <ul className={"ab-hoja ab-bolsas " + lado} style={{ "--cw": `${m.carta}px`, "--cc": m.columnas, "--cf": m.filas } as CSSProperties}>
    {Array.from({ length: porPagina }, (_, k) => lista[hoja * por + n * porPagina + k]).map((b, k) => <li key={b?.clave ?? "v" + k} className={"ab-bolsa" + (b ? "" : " vacia")}>
      {b && <button type="button" data-primero={n || k ? undefined : ""} data-rareza={b.rareza} data-pila={b.pila && b.pila > 1 ? Math.min(3, b.pila) : undefined} aria-label={b.etiqueta} onClick={() => { if (!deslizo.current) b.abrir(); deslizo.current = false; }}>
        <span className="ab-cara">{b.cara}</span>
        {b.marca && <span className="ab-marca" aria-hidden="true">{b.marca}</span>}
        {b.nueva && <span className="t-cuantas nueva" aria-hidden="true">¡Nueva!</span>}
      </button>}
    </li>)}
  </ul>;
  return <>
    <div ref={caja} className="ab-libro abierto ab-paginas" data-hojas onPointerDown={e => { toque.current = e.clientX; deslizo.current = false; }} onPointerCancel={() => { toque.current = null; }}
      onPointerUp={e => { const d = toque.current === null ? 0 : e.clientX - toque.current; toque.current = null; if (Math.abs(d) > 45) { deslizo.current = true; pasar(d < 0 ? 1 : -1); } }}>
      {!lista.length ? <div className="co-nada" role="status"><p>{vacio}</p></div> : m.carta > 0 && <div key={hoja} className="ab-pliego" data-paso={paso}>{pagina(0, m.dos ? "izq" : "sola")}{m.dos && <><Argollas />{pagina(1, "der")}</>}</div>}
    </div>
    <nav className="co-hojas" aria-label="Hojas" style={{ visibility: hojas > 1 ? undefined : "hidden" }}>
      <button type="button" className="sm-b" data-orilla="izq" disabled={hoja === 0} onClick={() => pasar(-1)}>Anterior</button>
      <span aria-live="polite">{hoja + 1} / {hojas}</span>
      <button type="button" className="sm-b" data-orilla="der" disabled={hoja === hojas - 1} onClick={() => pasar(1)}>Siguiente</button>
    </nav>
  </>;
}

/** Los de una saga, grupo por grupo. */
function enOrden(gente: readonly Principal[], saga: string): Principal[] {
  const subs = subsagasCon(saga, gente.map(p => p.cara.id)), orden = (p: Principal) => subs.findIndex(s => s.id === subsagaDe(p.cara.id, saga)?.id);
  return [...gente].sort((a, b) => orden(a) - orden(b));
}

type Rol = "todos" | "heroe" | "villano" | "otro";
const ROLES: readonly Rol[] = ["todos", "heroe", "villano", "otro"];
const NOMBRE_ROL: Record<Rol, string> = { todos: "Todos", heroe: "Héroes", villano: "Villanos", otro: "Otros" };

function PaginaSaga({ saga, sub, gente, puedeUsar, nuevas, alAtras }: { saga: string; sub?: string; gente: readonly Principal[]; puedeUsar: Usar; nuevas: ReadonlySet<string>; alAtras: () => void }) {
  const [rol, setRol] = useState<Rol>("todos");
  const subs = useMemo(() => subsagasCon(saga, gente.map(p => p.cara.id)), [gente, saga]), aqui = subs.find(s => s.id === sub);
  const roles = ROLES.filter(r => r === "todos" || gente.some(p => p.cara.bando === r));
  const lista = enOrden(gente, saga).filter(p => (!aqui || subsagaDe(p.cara.id, saga)?.id === aqui.id) && (rol === "todos" || p.cara.bando === rol));
  const lenguetas = [{ id: "", nombre: "Todos", color: ASPECTO_SAGA[saga]?.color ?? "#6a49b8" }, ...subs], en = Math.max(0, lenguetas.findIndex(l => l.id === (aqui?.id ?? "")));
  const irSub = (id: string) => { sonar("tic"); cambiarA("s." + saga + (id ? "." + id : "")); };
  const pasoSub = (d: number) => irSub(lenguetas[(en + d + lenguetas.length) % lenguetas.length]!.id);
  const tira = useRef<HTMLDivElement>(null);
  useEffect(() => { const c = tira.current, e = c?.querySelector<HTMLElement>("[aria-pressed=true]"); if (c && e) c.scrollTo({ left: e.offsetLeft - (c.clientWidth - e.offsetWidth) / 2, behavior: "smooth" }); }, [en]);
  const bolsas = lista.map((p): Bolsa => {
    const f = figurasDe(p), t = puedeUsar(p.cara.id) ? p.cara : f.find(x => puedeUsar(x.id)) ?? p.cara, mia = puedeUsar(t.id), v = p.variantes.length;
    return { clave: p.id, rareza: rarezaPersonaje(cartaDe(t.id)), pila: f.length, nueva: f.some(x => nuevas.has("personaje:" + cartaDe(x.id))), marca: v > 1 ? plural(v, "variante", "variantes") : f.length > 1 ? plural(f.length, "estilo", "estilos") : undefined,
      etiqueta: `${p.nombre}${v > 1 ? `, ${v} variantes` : ""}${mia ? "" : ", te falta"}. Ver su página`,
      cara: mia ? <CartaPersonaje tarjeta={t} conseguida estilo /> : <CartaOculta nombre={p.nombre} nivel={rarezaPersonaje(t.id)} figura={t.foto} />, abrir: () => { sonar("voltear"); alAlbum("p." + t.id); } };
  });
  return <SeccionMenu clase="t-coleccionador ab" activa="coleccion" titulo={nombreSaga(saga)} alAtras={alAtras}
    subs={subs.length > 1 ? <nav className="ab-lenguetas" aria-label="Grupos">
      <button type="button" className="mn-lr" data-b="l1" onClick={() => pasoSub(-1)} aria-label="Grupo anterior"><Gatillo b="l1" /></button>
      <div ref={tira}>{lenguetas.map(l => <button key={l.id} type="button" aria-pressed={l === lenguetas[en]} aria-label={l.nombre} style={{ "--sg": l.color } as CSSProperties} onClick={() => irSub(l.id)}>{l.id ? <Marca id={l.id} nombre={l.nombre} /> : l.nombre}</button>)}</div>
      <button type="button" className="mn-lr" data-b="r1" onClick={() => pasoSub(1)} aria-label="Grupo siguiente"><Gatillo b="r1" /></button>
    </nav> : undefined}
    extra={<div className="ab-extra">
      {roles.length > 2 && <BotonMando b="t" aria-label={`Viendo: ${NOMBRE_ROL[rol]}. Cambiar`} onClick={() => { sonar("tic"); setRol(roles[(roles.indexOf(rol) + 1) % roles.length]!); }}>{NOMBRE_ROL[rol]}</BotonMando>}
      <Avance {...cuentaCartas(lista, puedeUsar)} nombre={nombreSaga(saga)} /></div>}>
    <div className="ab-cuerpo" style={{ "--sg": aqui?.color ?? ASPECTO_SAGA[saga]?.color ?? "#6a49b8" } as CSSProperties}><Bolsas key={saga + (aqui?.id ?? "") + rol} clave={saga + (aqui?.id ?? "") + rol} lista={bolsas} vacio="No hay personajes con este filtro." /></div>
  </SeccionMenu>;
}

function PaginaCartas({ tipo, cartas, catalogo, alAtras }: { tipo: "artes" | "comodines"; cartas: readonly CartaAlbum[]; catalogo: CatalogoV3 | null; alAtras: () => void }) {
  const t = useTienda(), [abierta, setAbierta] = useState<string | null>(null);
  const ofertas = useMemo(() => ofertasPersonajes([]), []), { ocupado, comprar, descartar } = useAccionesCarta(ofertas);
  const carta = cartas.find(c => c.clave === abierta), mias = cartas.filter(c => c.mia), a = avance(cartas), titulo = tipo === "artes" ? "Artes" : "Tácticas";
  const precio = (c: CartaAlbum) => precioDe(c, t.preciosReposicion, ofertas, t.personajes);
  const bolsas = cartas.map((c): Bolsa => ({ clave: c.clave, rareza: c.rareza, cara: <Frente c={c} />, marca: c.cuantas > 1 ? "×" + c.cuantas : undefined, nueva: t.nuevas.has(c.clave), etiqueta: `${c.nombre}, ${NOMBRE_RAREZA[c.rareza]}, ${c.mia ? "ver carta" : "te falta"}`,
    abrir: () => { if (c.mia) { sonar("voltear"); setAbierta(c.clave); return; } const p = precio(c); if (p) void comprar(c, p, true); else { sonar("tic"); aviso("Esta carta sale en los sobres."); } } }));
  return <SeccionMenu clase="t-coleccionador ab" activa="coleccion" titulo={titulo} alAtras={alAtras} extra={<div className="ab-extra"><Avance {...a} nombre={titulo} /></div>}
    fijo={carta?.mia && <Detalle c={carta} catalogo={catalogo} ocupado={ocupado} precio={precio(carta)} alComprar={comprar} alDescartar={descartar} alCerrar={() => setAbierta(null)}
      alPasar={mias.length > 1 ? d => { sonar("tic"); setAbierta(mias[(mias.indexOf(carta) + d + mias.length) % mias.length]!.clave); } : undefined} />}>
    <div className="ab-cuerpo" style={{ "--sg": tipo === "artes" ? "#c9962a" : "#7a4fe0" } as CSSProperties}><Bolsas clave={tipo} lista={bolsas} vacio="Las portadas no están disponibles en esta sesión." /></div>
  </SeccionMenu>;
}

// ---------- Un personaje: variantes, estilos y ficha ----------
function PaginaPersonaje({ quien, id, gente, catalogo, puedeUsar, subir }: { quien: Principal; id: string; gente: readonly Principal[]; catalogo: CatalogoV3; puedeUsar: Usar; subir: (padre: string | undefined) => void }) {
  const { uid } = useSesion(), caps = useCapsulas(uid), comprar = useComprarEnTaller();
  const { variante, estilo } = lugarDe([quien], id)!, t = estilo.t, carta = cartaDe(id), saga = t.saga, sub = subsagaDe(quien.cara.id, saga);
  const libre = puedeUsar(id), enJuego = personajeTalCual(figuraActiva(caps)) === id, nivel = rarezaPersonaje(carta), numero = NUMEROS_PERSONAJES[carta], h = FICHAS_PERSONAJES[carta], conBio = !!BIOS[carta];
  useEffect(() => { try { localStorage.setItem(ULTIMO, id); } catch { /* sin almacenamiento */ } }, [id]);
  const [en3d, setEn3d] = useState(false), [vista, setVista] = useState<"datos" | "pelea" | "bio">("datos"), [medias, setMedias] = useState(0), giro = useRef<HTMLSpanElement>(null);
  useEffect(() => setMedias(0), [id]);
  const voltear = (n: number) => { sonar("voltear"); setMedias(x => x + n); };
  useGiroLibre(giro, voltear, !en3d);
  const bio = conBio && vista === "bio";
  const ver = (x: string) => { if (x !== id) { sonar("tic"); cambiarA("p." + x); } };
  /** De cada variante, el estilo que se puede usar; si ninguno, el que la representa. */
  const caraDe = (v: typeof variante) => puedeUsar(v.cara.id) ? v.cara.id : v.trajes.find(x => puedeUsar(x.t.id))?.t.id ?? v.cara.id;
  const vecinos = useMemo(() => enOrden(gente.filter(p => p.cara.saga === saga), saga), [gente, saga]), n = vecinos.indexOf(quien), hermanos = hermanosDe(vecinos, quien);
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
  const padre = "s." + saga + (sub && gente.some(p => p.cara.saga === saga && subsagaDe(p.cara.id, saga)?.id !== sub.id) ? "." + sub.id : "");
  return <SeccionMenu clase="t-coleccionador ab ab-quien" activa="coleccion" titulo={quien.nombre} alAtras={() => subir(padre)}
    subs={hermanos.length > 0 && <nav className="ab-hermanos" aria-label={`Sección ${quien.seccion!.nombre}`} style={{ "--sg": sub?.color ?? "#6a49b8" } as CSSProperties}>
      {hermanos.map(p => <button key={p.id} type="button" aria-pressed={p === quien} onClick={() => { if (p !== quien) { setVista("datos"); ver(caraDe(p.variantes[0]!)); } }}>
        {p.cara.foto && <img src={p.cara.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}<b>{p.nombre}</b></button>)}</nav>}
    extra={<div className="ab-extra"><span className="ab-lugar">{sub ? <Marca id={sub.id} nombre={sub.nombre} /> : <LogoSeccion id={saga} nombre={nombreSaga(saga)} />}</span>
      {vecinos.length > 1 && <span className="ab-vecinos"><button type="button" className="sm-b" data-ir="izq" onClick={() => pasoVecino(-1)} aria-label="Personaje anterior">‹</button><small>{n + 1} / {vecinos.length}</small><button type="button" className="sm-b" data-ir="der" onClick={() => pasoVecino(1)} aria-label="Personaje siguiente">›</button></span>}</div>}>
    <div className="ab-libro abierto ab-ficha" style={{ "--sg": sub?.color ?? ASPECTO_SAGA[saga]?.color ?? "#6a49b8" } as CSSProperties}>
      <section className="ab-hoja izq" aria-label="Carta">
        <div className="ab-vitrina" data-rareza={nivel}>
          {en3d && libre ? <FiguraBio key={id} id={id} catalogo={catalogo} />
            : <button type="button" className="ab-carta" aria-label="Voltear la carta" onClick={() => voltear(1)}><span key={id} ref={giro} className="co-giro" style={{ "--giro": medias * 180 + "deg" } as CSSProperties}>
              <span className="co-cara">{libre ? <CartaPersonaje tarjeta={t} conseguida revelada estilo /> : <CartaOculta nombre={t.nombre} nivel={nivel} figura={t.foto} />}</span><img className="co-cara co-dorso" src={REVERSO} alt="" /></span></button>}
        </div>
        {libre && <BotonMando b="t" className="ab-3d" aria-pressed={en3d} onClick={() => { sonar("clic"); setEn3d(!en3d); }}>{en3d ? "Ver la carta" : "Ver en 3D"}</BotonMando>}
      </section>
      <Argollas />
      <section className="ab-hoja der" aria-label="Ficha">
        {(nv > 1 || quien.proximas.length > 0) && <div className="ab-fila"><h3>Variantes</h3><div className="ab-tira" role="group" aria-label="Variantes">
          {quien.variantes.map((v, i) => <button key={v.id} type="button" className="ab-ficha-v" aria-pressed={v === variante} data-b={nv > 1 && i === (kv + 1) % nv ? "r1" : nv > 1 && i === (kv - 1 + nv) % nv ? "l1" : undefined} aria-label={v.corto} onClick={() => ver(caraDe(v))}>
            {v.cara.foto && <img className={v.trajes.some(x => puedeUsar(x.t.id)) ? undefined : "sombra"} src={v.cara.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}<b>{v.corto}</b></button>)}
          {quien.proximas.map(p => <span key={p} className="ab-ficha-v pronto" aria-label={`${p}, próximamente`}>{quien.cara.foto && <img className="sombra" src={quien.cara.foto} alt="" draggable={false} />}<i aria-hidden="true"><Icono id="lock" /></i><b>{p}</b></span>)}
        </div></div>}
        {nt > 1 && <div className="ab-fila"><h3>Estilos</h3><div className="ab-tira" role="group" aria-label={`Estilos de ${variante.corto}`}>
          {variante.trajes.map((x, i) => <button key={x.t.id} type="button" className="ab-ficha-v estilo" aria-pressed={x === estilo} data-ir={[i === (k - 1 + nt) % nt && "arr", i === (k + 1) % nt && "aba"].filter(Boolean).join(" ") || undefined} aria-label={x.texto + (puedeUsar(x.t.id) ? "" : ", te falta")} onClick={() => ver(x.t.id)}>
            {x.t.foto && <img className={puedeUsar(x.t.id) ? undefined : "sombra"} src={x.t.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}{!puedeUsar(x.t.id) && <i aria-hidden="true"><Icono id="lock" /></i>}<b>{x.texto}</b></button>)}
        </div></div>}
        <div className="ab-renglon"><p className="co-ficha" data-rareza={nivel}><b>{NOMBRE_RAREZA[nivel]}</b><span>{t.nombre}</span>{numero && <span>{esOtroEstilo(id) ? "Estilo de la carta " : ""}N.º {numero}</span>}</p>
        <SubPestanas chico etiqueta="Qué ver" valor={vista === "bio" && !conBio ? "datos" : vista} opciones={[{ id: "datos", texto: "Datos" }, { id: "pelea", texto: "Pelea" }, ...(conBio ? [{ id: "bio" as const, texto: "Bio" }] : [])]} alElegir={v => { sonar("tic"); setVista(v); if (v === "bio" && libre) setEn3d(true); }} /></div>
        <div className="ab-texto sm-desliza ap-vitrina-info">
          {vista === "pelea" ? <FichaPelea id={carta} /> : bio ? <BioPersonaje id={carta} catalogo={catalogo} /> : h && <dl className="ce-ficha">
            <div><dt>Quién es</dt><dd>{h.descripcion}</dd></div>
            <div><dt>Primera aparición</dt><dd>{h.primera}</dd></div>
            {h.autores && <div><dt>Creado por</dt><dd>{h.autores}</dd></div>}
            <div className="ce-dato"><dt>Dato curioso</dt><dd>{h.dato}</dd></div>
          </dl>}
        </div>
        <div className="ab-acciones">{libre ? <BotonMando b="x" className="ab-jugar" disabled={enJuego} onClick={() => void jugar()}>{enJuego ? "Es tu personaje" : "Jugar con este"}</BotonMando>
          : <BotonMando b="x" className="ab-jugar" onClick={() => comprar(id, t.nombre)}>Conseguir</BotonMando>}</div>
      </section>
    </div>
  </SeccionMenu>;
}
