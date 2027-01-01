// El álbum (Elías, 31 dic 2026: «debería sentirse como un álbum físico interactivo, que agrupa todo»): un solo libro. Se abre en su índice
// y de ahí se baja por sus hojas: la saga, la sección, la página especial y el personaje. «Atrás» sube un nivel a la vez y pasar de una
// página a otra gira una sola hoja. Cada sección junta todas sus cartas: personajes, artes y tácticas (album/sitios.ts dice dónde va cada una).
// Marvel es la muestra: tiene portada, un fondo por sección y la página especial de Iron Man. Las demás sagas abren sus hojas directo.
// Las páginas están en album/; lo que se repite, en AlbumPiezas.tsx; el movimiento, en albumMotion.ts.
// La biblioteca, con buscador, rarezas y repetidas, sigue en Coleccion.tsx.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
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
import { ASPECTO_SAGA, banderaV3, cartaDe, esOtroEstilo, figurasDe, hermanosDe, leerV3, lugarDe, nombreSaga, numeroAlbum, ordenAlbum, personajeTalCual, principalDeFigura, principales, subsagaDe, subsagasCon, tarjetas, totalAlbum, trajeDe, useEstadoCatalogoV3, type CatalogoV3, type Principal } from "../personajes/integracion";
import { FichaPelea, Marca } from "../personajes/Sello";
import { cargarTienda, marcarVistas, useTienda } from "../servicios/tienda";
import { BioPersonaje, FiguraBio } from "./BioPersonaje";
import { CartaOculta, CartaPersonaje, REVERSO } from "./CartaPersonaje";
import { Biblioteca } from "./Coleccion";
import { Habilidades } from "./CartaV2";
import { Ambiente } from "./album/Ambiente";
import { ambienteDe, CARA_SECCION, CON_SECCION, type Lugar } from "./album/ambientes";
import { abrirEn, Bolsas, type Bolsa, type Vecina } from "./album/Bolsas";
import { Entrada, type Renglon } from "./album/Entrada";
import { especialDe, especialesEn } from "./album/especiales";
import { anotarHoja } from "./album/hoja";
import { PaginaEspecial } from "./album/PaginaEspecial";
import { ReversoCarta } from "./album/ReversoCarta";
import { Lenguetas, PortadaSaga, type Cuenta, type Lengueta, type Tramo } from "./album/Seccion";
import { especialDeCarta, mezclar, SIN_SAGA, sitioDe } from "./album/sitios";
import { useSueltas } from "./album/useSueltas";
import { colorSaga, fondoDe, logoSaga, lugarDeSaga, urlArte } from "../personajes/niveles/paraAlbum";
import { Argollas, AuraViva, Avance, BrilloVivo, SelloCompleto, useLlegada } from "./AlbumPiezas";
import { anotar, inclina, reciente } from "./albumMotion";
import { armarAlbum, avance, type CartaAlbum } from "./coleccionDatos";
import { useComprarEnTaller } from "./comprarEnTaller";
import { aviso } from "./comun";
import { paso } from "./mesa/paso";
import { usePuedeUsar } from "./lobby/ElegirTraje";
import { guardarFiguraNueva } from "./Personalizar";
import { LogoSeccion } from "./Sagas";
import { SeccionMenu, SubPestanas } from "./SeccionMenu";
import { BotonMando } from "./azotea/Mando";
import "./tienda.css";
import "./coleccion.css";
import "./album.css";
import "./album/niveles.css";

type Usar = (id: string) => boolean;
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
/** Cambia de página sin sumar un paso a «Atrás» (de una variante a otra, de un personaje al de al lado, de una sección a otra). */
const cambiarA = (arg?: string) => { if (leerAlbum() === arg) return; reemplazo = true; location.replace(href("coleccion", arg ?? "album")); };
const alAlbum = (arg?: string) => ir("coleccion", arg ?? "album");
/** El índice del libro es «album»; sin nada, la dirección es la de la mesa (mesa/Mesa.tsx). */
const raiz = (arg?: string) => arg === "album" ? undefined : arg;
const leerAlbum = () => raiz(leerRuta(location.hash).arg);
let reemplazo = false;

/** «Atrás» sube un nivel del álbum. Si el nivel de arriba ya se visitó, regresa de verdad hasta él y no se acumulan pasos. Cada paso
 *  del historial lleva su número, así la cuenta no se pierde aunque se use el «Atrás» del navegador. */
function useSubir(arg: string | undefined) {
  const pila = useRef<(string | undefined)[]>([arg]), deMesa = useRef(!!arg && paso.a === arg).current;
  useEffect(() => {
    const p = pila.current, quita = reemplazo, n = (history.state as { album?: number } | null)?.album; reemplazo = false;
    if (n !== undefined && n < p.length && p[n] === arg) { p.length = n + 1; return; }
    if (p.at(-1) !== arg) { if (quita) p[p.length - 1] = arg; else p.push(arg); }
    history.replaceState({ ...history.state, album: p.length - 1 }, "");
  }, [arg]);
  return (arriba: string | undefined) => {
    if (deMesa && pila.current.length === 1) { paso.a = null; history.back(); return; } // se abrió desde la mesa: ahí se regresa
    // De un personaje se vuelve a la página de su saga de donde se salió, aunque fuera otro grupo.
    const p = pila.current, previo = p.at(-2), padre = previo?.startsWith("e.") && arg?.startsWith("p.") ? previo : arg?.startsWith("p.") && arriba && previo && previo.split(".").slice(0, 2).join(".") === arriba.split(".").slice(0, 2).join(".") ? previo : arriba, i = p.lastIndexOf(padre, p.length - 2);
    if (p.length > 1 && i >= 0) history.go(i - p.length + 1); else cambiarA(padre);
  };
}

/** Lo que no es de ninguna saga. */
const OTROS_MUNDOS = { nombre: "Otros mundos", color: "#8a4bf0", color2: "#4fe3ff", papel: "#1a1038", fondo: "feria" };
const esSuelta = (c: CartaAlbum) => c.tipo !== "personaje";

export function Album({ arg: pedido }: { arg?: string }) {
  const arg = raiz(pedido);
  const t = useTienda(), puedeUsar = usePuedeUsar(true), subir = useSubir(arg);
  const { catalogo, estado, reintentar } = useEstadoCatalogoV3();
  // Las nuevas dejan de serlo al salir de verdad (React monta dos veces en desarrollo y las borraba al entrar).
  const dentro = useRef(false);
  useEffect(() => { dentro.current = true; void cargarTienda(); return () => { dentro.current = false; setTimeout(() => { if (!dentro.current) marcarVistas(); }); }; }, []);
  // El libro empieza cerrado; quien llega directo a una página, o vuelve de una, ya lo tiene abierto.
  const [abierto, setAbierto] = useState(!!arg);
  useEffect(() => { if (arg) setAbierto(true); }, [arg]);
  const lista = useMemo(() => catalogo ? tarjetas(catalogo.catalogo) : [], [catalogo]);
  const gente = useMemo(() => principales(lista), [lista]);
  const portadas = versionPortadas();
  const sueltas = useMemo(() => armarAlbum([], t.cartas ?? {}, t.comodines).filter(esSuelta), [t.cartas, t.comodines, portadas]); // eslint-disable-line react-hooks/exhaustive-deps
  const sagas = useMemo(() => [...new Set(gente.map(p => p.cara.saga))], [gente]);
  const ventas = useMemo(() => ofertasPersonajes(lista), [lista]), jugar = useJugar(catalogo), comprar = useComprarEnTaller(ventas);

  // Los artes ya van cada uno en su sección; la liga guardada abre la biblioteca con todos juntos.
  if (arg === "biblioteca" || arg === "artes") return <Biblioteca key={arg} tipo={arg === "artes" ? "coleccionable" : undefined} alAtras={() => subir(undefined)} />;

  // ---------- Dónde se está: de aquí salen la página y su fondo ----------
  const [tipo, uno = "", dos] = arg?.startsWith("p.") || arg?.startsWith("e.") ? [arg[0], arg.slice(2)] : arg?.split(".") ?? [];
  const quien = tipo === "p" || tipo === "e" ? principalDeFigura(gente, uno) : undefined, especial = tipo === "e" && quien ? especialDe(uno) : undefined, deSerie = quien && especialDe(quien.id), enSerie = deSerie?.piezas.some(p => p[0] === uno) ? deSerie : undefined;
  const saga = quien?.cara.saga ?? (tipo === "s" && sagas.includes(uno) ? uno : undefined), sub = quien && saga ? subsagaDe(quien.cara.id, saga)?.id : tipo === "s" ? dos : undefined;
  const deSaga = (s: string) => gente.filter(p => p.cara.saga === s), suyos = saga ? deSaga(saga) : [], subs = saga ? subsagasCon(saga, suyos.map(p => p.cara.id)) : [], deSub = (id: string) => suyos.filter(p => subsagaDe(p.cara.id, saga!)?.id === id);
  const cartasDe = (s: string, x?: string) => sueltas.filter(c => { const k = sitioDe(c); return k.saga === s && (!x || k.sub === x); });
  const sinSaga = sueltas.filter(c => !sagas.includes(sitioDe(c).saga));
  const lugar: Lugar = especial?.lugar ?? enSerie?.lugar ?? (saga ? ambienteDe(saga, sub) : arg === SIN_SAGA ? { ...OTROS_MUNDOS, efecto: "estrellas" } : { fondo: "otros", color: "#2f63ff", color2: "#ffd23f", papel: "#141a3c", efecto: "nada" });
  const orden = saga ? (sagas.indexOf(saga) + 1) * 100 + (sub ? 2 + subs.findIndex(x => x.id === sub) * 2 + (especial || enSerie ? 1 : 0) : 0) : arg === SIN_SAGA ? 9900 : 0;
  const cuenta = (l: readonly Principal[], c: readonly CartaAlbum[]): Cuenta => { const a = cuentaCartas(l, puedeUsar), b = avance(c); return { mias: a.mias + b.mias, total: a.total + b.total, nuevas: cuentaNuevas(l, t.nuevas) + c.filter(x => t.nuevas.has(x.clave)).length }; };

  // ---------- El orden de las hojas: índice, cada saga con sus secciones y sus páginas especiales, y lo que no tiene saga ----------
  const paginas = [...sagas.flatMap(s => [{ arg: "s." + s, nombre: nombreSaga(s) }, ...(CON_SECCION.has(s) ? subsagasCon(s, deSaga(s).map(p => p.cara.id)) : []).flatMap(x => [{ arg: `s.${s}.${x.id}`, nombre: x.nombre },
    ...especialesEn(s, x.id).flatMap(e => { const p = gente.find(q => q.id === e.id); return p ? [{ arg: "e." + e.id, nombre: p.nombre }] : []; })])]), ...(sinSaga.length ? [{ arg: SIN_SAGA, nombre: OTROS_MUNDOS.nombre }] : [])];
  /** Pasa a otra página girando una hoja. `entra`: suma un paso a «Atrás». */
  const hojaA = (a: string | undefined, d: 1 | -1, entra = false) => { sonar(d > 0 ? "hoja" : "hojaAtras"); anotarHoja(d); if (a) abrirEn(a, d); if (entra) alAlbum(a); else if (a) cambiarA(a); else subir(undefined); };
  const enArg = saga && tipo === "s" && !CON_SECCION.has(saga) ? "s." + saga : arg, aqui = paginas.findIndex(x => x.arg === enArg);
  const junto = (d: 1 | -1): Vecina | undefined => { const x = paginas[aqui + d]; return aqui < 0 ? undefined : x ? { nombre: x.nombre, ir: () => hojaA(x.arg, d) } : d < 0 ? { nombre: "Índice", ir: () => hojaA(undefined, -1) } : undefined; };
  const arriba = (a: string | undefined) => () => { anotarHoja(-1); sonar("hojaAtras"); subir(a); };
  /** Arriba, las secciones de la saga. Con página propia, la primera es su portada. */
  const lenguetas = (propia: boolean) => {
    if (!saga || subs.length < 2) return undefined;
    const l: Lengueta[] = [{ id: "", nombre: propia ? "Portada" : "Todos", color: ASPECTO_SAGA[saga]?.color ?? "#6a49b8" }, ...subs], en = Math.max(0, l.findIndex(x => x.id === (sub ?? "")));
    return <Lenguetas lista={l} en={en} alIr={k => { if (k === en && !especial) return; const a = `s.${saga}${l[k]!.id ? "." + l[k]!.id : ""}`; sonar("separador"); if (propia) { anotarHoja(k > en ? 1 : -1); abrirEn(a, 1); } cambiarA(a); }} />;
  };

  const pagina = () => {
    if (catalogo && especial && quien) return <PaginaEspecial key={arg} clave={arg!} e={especial} quien={quien} sueltas={sueltas.filter(c => especialDeCarta(c) === especial)} nuevas={t.nuevas} catalogo={catalogo} puedeUsar={puedeUsar} comprar={comprar} jugar={jugar} subs={lenguetas(true)}
      verCarta={(id, de) => { sonar("tomar"); anotar("carta", { rect: de.getBoundingClientRect() }); alAlbum("p." + id); }} antes={junto(-1)} despues={junto(1)} alAtras={arriba(`s.${especial.saga}.${especial.sub}`)} />;
    if (catalogo && tipo === "p" && quien) return <PaginaPersonaje quien={quien} id={uno} gente={gente} catalogo={catalogo} puedeUsar={puedeUsar} arriba={enSerie && "e." + enSerie.id} subir={subir} jugar={jugar} />;
    if (catalogo && arg === SIN_SAGA) return <PaginaSuelta cartas={sinSaga} nuevas={t.nuevas} catalogo={catalogo} antes={junto(-1)} alAtras={arriba(undefined)} />;
    if (catalogo && saga && tipo === "s") {
      const propia = CON_SECCION.has(saga), enSub = subs.some(x => x.id === sub);
      if (propia && !enSub) {
        const tramos = subs.map((x): Tramo => ({ clave: `s.${saga}.${x.id}`, nombre: x.nombre, marca: x.id, fondo: ambienteDe(saga, x.id).fondo, color: x.color, foto: (deSub(x.id).find(p => p.id === CARA_SECCION[x.id]) ?? deSub(x.id)[0])?.cara.foto ?? null, ...cuenta(deSub(x.id), cartasDe(saga, x.id)), abrir: () => hojaA(`s.${saga}.${x.id}`, 1, true) }));
        return <PortadaSaga key={saga} saga={saga} cuenta={cuenta(suyos, cartasDe(saga))} tramos={tramos} antes={{ nombre: "Índice", ir: () => hojaA(undefined, -1) }} despues={junto(1)} alAtras={arriba(undefined)} />;
      }
      return <PaginaSaga key={saga} saga={saga} sub={enSub ? sub : undefined} gente={suyos} sueltas={cartasDe(saga, enSub ? sub : undefined)} catalogo={catalogo} propia={propia} subs={lenguetas(propia)} color={subs.find(x => x.id === sub)?.color} antes={junto(-1)} despues={junto(1)} puedeUsar={puedeUsar} nuevas={t.nuevas}
        entra={a => hojaA(a, 1, true)} alAtras={arriba(propia ? "s." + saga : undefined)} />;
    }
    const renglon = (id: string, nombre: string, l: readonly Principal[], c: readonly CartaAlbum[], color: string, fondo: string, logo?: string): Renglon => ({ id, nombre, color, fondo, logo, ...cuenta(l, c), abrir: () => hojaA(id, 1, true) });
    const indice = [...sagas.map(s => renglon("s." + s, nombreSaga(s), deSaga(s), cartasDe(s), colorSaga(s), fondoDe(lugarDeSaga(s), true), urlArte(logoSaga(s)))), ...(catalogo && sinSaga.length ? [renglon(SIN_SAGA, OTROS_MUNDOS.nombre, [], sinSaga, OTROS_MUNDOS.color, fondoDe(OTROS_MUNDOS.fondo, true))] : [])];
    const id = leerUltimo(), u = id ? lugarDe(gente, id) : undefined, caras = sagas.slice(0, 5).flatMap(s => { const l = deSaga(s); return (l.find(p => p.id === ASPECTO_SAGA[s]?.cara) ?? l[0])?.cara.foto ?? []; });
    return <Entrada abierto={abierto} alAbrir={() => setAbierto(true)} alCerrar={() => setAbierto(false)} indice={indice} total={cuenta(gente, catalogo ? sueltas : [])} gente={caras} ultimo={u && id ? { id, nombre: u.estilo.t.nombre, foto: u.estilo.t.foto } : null} primera={indice[0]} espera={catalogo ? undefined : <Espera estado={estado} reintentar={reintentar} />} />;
  };
  return <><Ambiente en={lugar} orden={orden} />{pagina()}</>;
}

/** Guarda la figura para jugar con ella. */
function useJugar(catalogo: CatalogoV3 | null) {
  const { uid } = useSesion(), guardando = useRef(false);
  return async (id: string, nombre: string) => {
    if (guardando.current || !catalogo) return;
    const v3 = leerV3(trajeDe(catalogo, id)); if (!v3) { sonar("error"); aviso("No se pudo cargar este personaje."); return; }
    guardando.current = true;
    const ahora = leerCapsulas(uid), vacio = ahora.slots.findIndex(s => !s);
    const r = await guardarFiguraNueva(uid, ahora.activa ?? Math.max(0, vacio), v3, nombre).catch(() => "error" as const);
    guardando.current = false;
    if (r === "error") { sonar("error"); aviso("No se pudo guardar. Intenta otra vez."); return; }
    sonar("exito"); aviso(`Vas a jugar con ${nombre}.`);
  };
}

function Espera({ estado, reintentar }: { estado: string; reintentar: () => void }) {
  return <div className="co-nada" role="status">{estado === "cargando" ? <p>Cargando el álbum…</p>
    : <><p>Los personajes no están disponibles en esta sesión.</p>{banderaV3() && <button type="button" className="sm-b si" onClick={reintentar}>Reintentar</button>}</>}</div>;
}
/** Cuántas cartas recién ganadas hay entre estos personajes. */
const cuentaNuevas = (l: readonly Principal[], nuevas: ReadonlySet<string>) => new Set(l.flatMap(figurasDe).map(x => "personaje:" + cartaDe(x.id)).filter(c => nuevas.has(c))).size;
/** Cuántas cartas distintas hay: los estilos de una misma carta (Star-Lord) cuentan una vez, igual que en la biblioteca. */
const cuentaCartas = (l: readonly Principal[], puedeUsar: Usar) => { const f = l.flatMap(figurasDe).map(x => x.id); return { mias: new Set(f.filter(puedeUsar).map(cartaDe)).size, total: new Set(f.map(cartaDe)).size }; };

const ULTIMO = "alv-album-ultimo";
const leerUltimo = () => { try { return localStorage.getItem(ULTIMO); } catch { return null; } };

type Rol = "todos" | "heroe" | "villano" | "otro";
const ROLES: readonly Rol[] = ["todos", "heroe", "villano", "otro"];
const NOMBRE_ROL: Record<Rol, string> = { todos: "Todos", heroe: "Héroes", villano: "Villanos", otro: "Otros" };

function PaginaSaga({ saga, sub, gente, sueltas, catalogo, propia, subs, color, antes, despues, puedeUsar, nuevas, entra, alAtras }: { saga: string; sub?: string; gente: readonly Principal[]; /** Sus artes y tácticas. */ sueltas: readonly CartaAlbum[]; catalogo: CatalogoV3; /** La saga tiene portada y cada sección su página. */ propia: boolean; subs?: ReactNode; /** El de su sección. */ color?: string;
  antes?: Vecina; despues?: Vecina; puedeUsar: Usar; nuevas: ReadonlySet<string>; /** A una página de más adentro. */ entra: (arg: string) => void; alAtras: () => void }) {
  const [rol, setRol] = useState<Rol>("todos"), { bolsa: bolsaSuelta, detalle } = useSueltas(sueltas, catalogo);
  const roles = ROLES.filter(r => r === "todos" || gente.some(p => p.cara.bando === r)), todas = rol === "todos";
  const lista = ordenAlbum(gente).filter(p => (!sub || subsagaDe(p.cara.id, saga)?.id === sub) && (todas || p.cara.bando === rol)), deAqui = todas ? sueltas : [];
  const [llega] = useState(() => reciente("llega")?.clave), a = cuentaCartas(lista, puedeUsar), b = avance(deAqui), suyas = { mias: a.mias + b.mias, total: a.total + b.total };
  const bolsaDe = (p: Principal): Bolsa => {
    const f = figurasDe(p), t = puedeUsar(p.cara.id) ? p.cara : f.find(x => puedeUsar(x.id)) ?? p.cara, mia = puedeUsar(t.id), v = p.variantes.length, especial = propia && !!especialDe(p.id);
    return { clave: p.id, tipo: "Personaje", mia, llega: !!llega && f.some(x => "personaje:" + cartaDe(x.id) === llega), foto: mia ? arteCartaV2(t.id)?.arte : undefined, rareza: edicionDe(t.id), pila: f.length, nueva: f.some(x => nuevas.has("personaje:" + cartaDe(x.id))), marca: especial ? "★ Su página" : v > 1 ? plural(v, "variante", "variantes") : f.length > 1 ? plural(f.length, "estilo", "estilos") : undefined,
      etiqueta: `${p.nombre}${v > 1 ? `, ${v} variantes` : ""}${mia ? "" : ", te falta"}. Ver su página`,
      cara: mia ? <CartaPersonaje tarjeta={t} conseguida estilo /> : <CartaOculta nombre={p.nombre} nivel={edicionDe(t.id)} figura={t.foto} />, abrir: e => { if (especial) { entra("e." + p.id); return; } sonar("tomar"); anotar("carta", { rect: e.getBoundingClientRect() }); alAlbum("p." + t.id); } };
  };
  // Las de una página especial van allá, no en estas bolsas; aquí solo cuentan.
  const bolsas = mezclar(lista, p => p.id, propia ? deAqui.filter(c => !especialDeCarta(c)) : deAqui).map(x => "variantes" in x ? bolsaDe(x) : bolsaSuelta(x));
  const amb = ambienteDe(saga, sub), fondo = propia ? fondoDe(amb.fondo) : portadaSaga(saga), arg = "s." + saga + (sub ? "." + sub : ""), clave = arg + (todas ? "" : rol);
  return <SeccionMenu limpia clase={"t-coleccionador ab" + (propia ? " ab-dentro" : "")} activa="coleccion" titulo={nombreSaga(saga)} alAtras={alAtras} subs={subs} fijo={detalle}
    extra={<div className="ab-extra">
      {roles.length > 2 && <BotonMando b="t" aria-label={`Viendo: ${NOMBRE_ROL[rol]}. Cambiar`} onClick={() => { sonar("tic"); setRol(roles[(roles.indexOf(rol) + 1) % roles.length]!); }}>{NOMBRE_ROL[rol]}</BotonMando>}
      <Avance {...suyas} nuevas={cuentaNuevas(lista, nuevas) + deAqui.filter(c => nuevas.has(c.clave)).length} nombre={nombreSaga(saga)} /></div>}>
    <div className="ab-cuerpo" data-fondo={fondo ? "" : undefined} data-seccion={propia ? "" : undefined} style={{ "--papel": amb.papel, "--sg2": amb.color2, "--sg": color ?? ASPECTO_SAGA[saga]?.color ?? "#6a49b8", "--fondo": fondo ? `url("${fondo}")` : undefined } as CSSProperties}>
      <Bolsas key={clave} clave={clave} lista={bolsas} vacio="No hay personajes con este filtro." antes={antes} despues={despues} encima={todas && <SelloCompleto clave={arg} {...suyas} />} /></div>
  </SeccionMenu>;
}

/** Las cartas que no son de ninguna saga. */
function PaginaSuelta({ cartas, nuevas, catalogo, antes, alAtras }: { cartas: readonly CartaAlbum[]; nuevas: ReadonlySet<string>; catalogo: CatalogoV3; antes?: Vecina; alAtras: () => void }) {
  const { bolsa, detalle } = useSueltas(cartas, catalogo), a = avance(cartas), o = OTROS_MUNDOS;
  return <SeccionMenu limpia clase="t-coleccionador ab" activa="coleccion" titulo={o.nombre} alAtras={alAtras} fijo={detalle} extra={<div className="ab-extra"><Avance {...a} nuevas={cartas.filter(c => nuevas.has(c.clave)).length} nombre={o.nombre} /></div>}>
    <div className="ab-cuerpo" data-fondo="" data-seccion="" style={{ "--papel": o.papel, "--sg": o.color, "--sg2": o.color2, "--fondo": `url("${fondoDe(o.fondo)}")` } as CSSProperties}>
      <Bolsas clave={SIN_SAGA} lista={cartas.map(bolsa)} vacio="Aún no hay cartas aquí." antes={antes} encima={<SelloCompleto clave={SIN_SAGA} {...a} />} /></div>
  </SeccionMenu>;
}

// ---------- Un personaje: variantes, estilos y ficha ----------
function PaginaPersonaje({ quien, id, gente, catalogo, puedeUsar, arriba, subir, jugar }: { /** La página especial de donde sale, si es de una serie. */ arriba?: string; jugar: (id: string, nombre: string) => Promise<void>; quien: Principal; id: string; gente: readonly Principal[]; catalogo: CatalogoV3; puedeUsar: Usar; subir: (padre: string | undefined) => void }) {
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
  // La variante y el estilo elegidos siempre a la vista en su tira.
  const ficha = useRef<HTMLElement>(null);
  useEffect(() => ficha.current?.querySelectorAll<HTMLElement>(".ab-tira").forEach(c => { const e = c.querySelector<HTMLElement>("[aria-pressed=true]"); if (e) c.scrollTo({ left: e.offsetLeft - (c.clientWidth - e.offsetWidth) / 2, behavior: movimientoReducido() ? "auto" : "smooth" }); }), [id]);
  const padre = arriba ?? "s." + saga + (sub && gente.some(p => p.cara.saga === saga && subsagaDe(p.cara.id, saga)?.id !== sub.id) ? "." + sub.id : "");
  return <SeccionMenu limpia clase="t-coleccionador ab ab-quien" activa="coleccion" titulo={quien.nombre} alAtras={() => subir(padre)}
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
            <span className="co-cara">{libre && <AuraViva nivel={nivel} />}{libre ? <CartaPersonaje tarjeta={t} conseguida revelada estilo /> : <CartaOculta nombre={t.nombre} nivel={nivel} figura={t.foto} />}{libre && <BrilloVivo nivel={nivel} />}</span>{libre ? <ReversoCarta id={id} nombre={t.nombre} /> : <img className="co-cara co-dorso" src={REVERSO} alt="" />}</span></button>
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
        <div className="ab-acciones">{libre ? <BotonMando b="x" className="ab-jugar" disabled={enJuego} onClick={() => void jugar(id, t.nombre)}>{enJuego ? "Es tu personaje" : "Jugar con este"}</BotonMando>
          : <BotonMando b="x" className="ab-jugar" onClick={() => comprar(id, t.nombre)}>Conseguir</BotonMando>}</div>
      </section>
    </div></div>
  </SeccionMenu>;
}
