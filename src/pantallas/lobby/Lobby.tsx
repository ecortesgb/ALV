// Lobby (Elías, 22 nov; estilo de videojuego del 23 dic): cada quien en su columna de piezas, parado en su podio. El
// administrador (anfitrión) siempre es J1 rojo; los demás por orden de entrada y género. Cada jugador elige con cuál de
// sus 3 figuras juega y da «¡Listo!». El administrador además puede sacar a alguien, dar listo por alguien y «Continuar» a
// la configuración de la partida. Los botones van abajo con su ficha: ✕ sigue, □ cambia, △ opciones, ○ sale.
import { campeones, metaSerie, otraSerie, ponerSerie, serieDe, siguienteJuego, sumar, tituloSerie, useSerie, type Serie } from "../../app/serie";
import { pedirJuego } from "../../app/pedidoJuego";
import { borrarRegreso, leerRegreso, lugaresDeSerie } from "../../personajes/minijuegos/regresoTablero";
import { abrirDeSerie, nombreItem, partidaDeSerie } from "../catalogo/serieAbrir";
import { rellenar } from "../../app/relleno";
import { leerForma } from "../../app/forma";
import { cambiarControl, cambiarFiguraInvitado, esInvitado } from "../../servicios/invitados";
import { marcador } from "../../juegos/general/texto";
import { NieveTemporada } from "../clima/Nieve";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { escribirCapsulas, leerCapsulas, apodoDe, useCapsulas, useFoto, N_CAPSULAS, figuraActiva } from "../../app/figura3d";
import { ir } from "../../app/rutas";
import { elegirArena, vaAArena } from "../../app/salaArena";
import { leerUltima } from "../../app/ultimaPartida";
import { BotonAtras, BotonMando, Ficha, Gatillo } from "../azotea/Mando";
import { enlace, esLocal, figuraEnSalasSinNube, modoLocal, type Miembro, type SalaV } from "../../servicios/enlace";
import { PersonajeLocal, type DatosPersonaje } from "./PersonajeLocal";
import { ElegirComoAgregar } from "./AgregarEnAparato";
import { abrirEspejo, crearPerfilEnAparato, entrarPerfilEnAparato, sostenidos, traerGrupoFiesta, type CuentaEnAparato, type Espejo } from "../../servicios/aparato";
import { almacenDemo, leerGuardados, olvidarPerfil, perfilesLibres, recordarPerfil, slugPerfil, juntarPerfiles, perfilesNube, type PerfilGuardado } from "../../servicios/perfiles";
import { esFiesta } from "../../servicios/fiesta";
import { hayNube } from "../../servicios/cliente";
import { colorDe, varsColor } from "../../app/colorJugador";
import { BotonCast } from "./Cast";
import { BotonCompleta, BotonTele } from "./BotonesPantalla";
import { BotonChatSala } from "../chat/BotonesChat";
import { BotonInvitar, HojaQr, QrUnirse } from "./QrUnirse";
import { DonResultado } from "../../juegos/navidad/DonEnVivo";
import { sirveDePantalla, usePantallaMando } from "../../app/pantallaMando";
import { GuiaDon } from "../GuiaDon";
import { ConfigEnVivo, useConfigEnVivo } from "../ConfigEnVivo";
import type { PresenciaPantalla } from "../../servicios/tiempoReal";
import type { Publico } from "../../juegos/general/texto";
import { nombreJuego } from "../../juegos/general/texto";
import { PodioJuego } from "../../juegos/general/Copas";
import { Marco, aviso, confirmar, useAncho } from "../comun";
import { CUPO_LOBBY, Pedestales, foroDeLugares, lugaresLobby, preparados } from "../SalaEspera";
import "../azotea/azotea.css";
import "./partida.css";
import "./lobby.css";
import { FondoLobby } from "../../foro/FondoLobby";
import { RuedaFigura, type MandoRueda } from "../gestos/RuedaFigura";
import { useVidaVarios } from "../../app/vidaVarios";
import { NumeroLetrero, useCelebracion } from "../LetreroVivo";

/** 053: la sala espejo de la nube de un lobby local (una sola vez aunque se pida dos veces). Null si no se pudo. */
const pidiendoEspejo = new Map<string, Promise<Espejo | null>>();
export function asegurarEspejo(sala: SalaV): Promise<Espejo | null> {
  const ya = modoLocal.espejo(sala);
  if (ya) return Promise.resolve(ya);
  if (!hayNube || !modoLocal.esCuenta(sala.anfitrionId)) return Promise.resolve(null);
  let p = pidiendoEspejo.get(sala.codigo);
  if (!p) {
    p = abrirEspejo().then(e => { if (e) modoLocal.fijarEspejo(sala, e); else pidiendoEspejo.delete(sala.codigo); return e; });
    pidiendoEspejo.set(sala.codigo, p);
  }
  return p;
}

/** 053: pasar del lobby en línea (o de la espera) al lobby de un solo aparato, con tu cuenta como P1. */
export function jugarEnEsteAparato(yo: { id: string; nombre: string; figura: Miembro["figura"] }) {
  const sl = modoLocal.abrir(yo);
  void asegurarEspejo(sl);
  ir("sala", sl.codigo);
}

export interface PropsLobby {
  sala: SalaV; miembros: Miembro[]; yo: string; soyAnfitrion: boolean; final: Publico | null; red: string;
  /** Id de la partida terminada: sus resultados se abren solos una sola vez. */ finalId?: string;
  /** Invitado: el celular del anfitrión no se oye (lobby que se quedó abierto, o se fue). */ sinAnfitrion?: boolean;
  refrescar: () => void; alSalir: () => void; alCopas: () => void; copando: boolean;
  /** ¿Hay una Pantalla conectada? (con ella se juega en pantalla externa). */
  pantalla?: PresenciaPantalla;
}

const CLAVE_RESULTADOS = "alv-resultados-vistos";
const leerResVistos = () => { try { return sessionStorage.getItem(CLAVE_RESULTADOS); } catch { return null; } };

export function Lobby({ sala, miembros, yo, soyAnfitrion, final, finalId = "", sinAnfitrion = false, red, refrescar, alSalir, alCopas, copando, pantalla = "desconocida" }: PropsLobby) {
  const ancho = useAncho(), enPantalla = usePantallaMando().activa;
  const p = preparados(miembros);
  const fiesta = useCelebracion(miembros.length ? p.todos : null);
  const [arena, setArena] = useState(() => vaAArena(sala.codigo));
  // Vida automática de TU figura (etapa 3): solo este aparato la decide y la manda a la sala; las demás llegan por la red.
  // Vida de los jugadores que sostiene este aparato: en Local, todos los de la sala; en línea, el suyo y los que agregó
  // aquí («Ya tengo cuenta», grupo fijo). Cada uno con su personalidad y a su ritmo (Personajes vivos).
  const sostengo = esLocal(sala.id) ? miembros : miembros.filter(m => m.id === yo || sostenidos.de(sala.id).includes(m.id));
  useVidaVarios({ activo: true, contexto: "lobby", jugadores: sostengo.map(m => ({ id: m.id, figura: m.figura ?? null })) });
  // Tocar tu figura abre la rueda de gestos (reemplaza al botón «Gestos»; Elías, 26 nov).
  const rueda = useRef<MandoRueda>(null);
  const tocarFigura = (_m: Miembro, x: number, y: number) => rueda.current?.abrir(x, y);
  const hayAdmin = miembros.some(m => m.anfitrion);
  // Sin nube (demostración, Modo Fiesta en la laptop): tu figura activa se copia a tu lugar en la sala para que los demás la vean.
  const misCapsulas = useCapsulas(yo);
  const enMiLugar = !hayNube && !esLocal(sala.id) && miembros.some(m => m.id === yo);
  useEffect(() => { if (enMiLugar) figuraEnSalasSinNube(yo, figuraActiva(misCapsulas)); }, [enMiLugar, yo, misCapsulas]);
  // Modo Local: un solo teléfono; el anfitrión agrega personajes sin cuenta y les cambia la figura.
  const local = esLocal(sala.id);
  const [editar, setEditar] = useState<{ tipo: "elegir" } | { tipo: "nuevo" } | { tipo: "celular" } | { tipo: "figura"; m: Miembro } | null>(null);
  // Jugadores por nombre: el perfil que está entrando («nuevo» mientras se crea), el error y el nombre que ya es de alguien.
  const [entrando, setEntrando] = useState<string | null>(null), [errorPerfil, setErrorPerfil] = useState<string | null>(null);
  const [existe, setExiste] = useState<string | null>(null);
  const conNube = hayNube && (!local || modoLocal.esCuenta(sala.anfitrionId)), memoria = conNube ? undefined : almacenDemo();
  const [todos, setTodos] = useState<PerfilGuardado[] | null>(null); // los del servidor (079)
  const abrirAgregar = () => { if (conNube) void perfilesNube(sala.codigo).then(setTodos); setErrorPerfil(null); setExiste(null); setEditar({ tipo: "elegir" }); };
  // La sala espejo se abre en cuanto el anfitrión entra a su lobby local, así también él gana sus puntos.
  useEffect(() => { if (local && soyAnfitrion) void asegurarEspejo(sala); }, [local, soyAnfitrion, sala]);
  // Modo Fiesta (Elías, 28 nov): cada lobby en línea que abre el anfitrión empieza con el grupo fijo de la laptop. Una sola
  // vez por sala (si saca a alguien, no vuelve al recargar).
  useEffect(() => {
    if (!esFiesta || local || !soyAnfitrion || !hayNube) return;
    const marca = "alv-grupo-" + sala.id;
    try { if (sessionStorage.getItem(marca)) return; sessionStorage.setItem(marca, "1"); } catch { return; }
    void traerGrupoFiesta({ id: sala.id, codigo: sala.codigo }, miembros.map(m => m.id)).then(n => { if (n) { aviso(`Entraron ${n} jugadores del grupo.`); refrescar(); } });
  }, [local, soyAnfitrion, sala.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Resultados de la partida que acaba de terminar: se abren solos una vez, encima de las cabinas; luego, con su botón.
  const [resVistos, setResVistos] = useState(leerResVistos);
  const verResultados = !!final && resVistos !== finalId;
  // Al mejor de 3 o torneo: el celular del anfitrión suma cada partida al terminar y ofrece la que sigue.
  const serie = useSerie(sala.id), sigue = serie && siguienteJuego(serie);
  // Una partida cuyos resultados ya se cerraron es vieja (de antes de la serie) y no se cuenta.
  useEffect(() => { if (!final || !finalId || !soyAnfitrion || finalId === leerResVistos()) return; const s = serieDe(sala.id); if (s && `juego:${final.juegoId}` === siguienteJuego(s)) ponerSerie(sumar(s, finalId, marcador(final))); }, [final, finalId, soyAnfitrion, sala.id]);
  // Al volver de un minijuego del torneo: su podio se lee una vez y se suma.
  useEffect(() => {
    const s = soyAnfitrion && miembros.length ? serieDe(sala.id) : null;
    const r = s && leerRegreso(localStorage, partidaDeSerie(sala.id));
    if (!s || !r) return;
    borrarRegreso(localStorage, partidaDeSerie(sala.id));
    if (!siguienteJuego(s)?.startsWith("mini:") || r.ronda !== s.hechas.length + 1) return;
    const l = lugaresDeSerie(r, miembros, yo);
    if (l.length) ponerSerie(sumar(s, `mini-${r.ronda}`, l)); else aviso("No se reconoció a nadie en el minijuego: no sumó puntos.");
  }, [soyAnfitrion, miembros.length, sala.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const seguirSerie = (item: string) => { cerrarResultados(); if (serie) ponerSerie({ ...serie, visto: serie.hechas.length }); abrirDeSerie({ sala, local: esLocal(sala.id), item, miembros, yo, nombre: miembros.find(m => m.id === yo)?.nombre ?? "Jugador" }); };
  /** El mismo juego con las mismas condiciones, sin volver a configurar (Elías, 26 dic 2026). Si ya no se recuerdan, abre sus ajustes. */
  const revancha = (id: string) => { cerrarResultados(); pedirJuego(sala.codigo, { tipo: "juego", id }, leerUltima(sala.codigo)?.juego === id); ir("configurar", sala.codigo); };
  const revanchaSerie = (x: Serie) => { const s = otraSerie(x); cerrarResultados(); ponerSerie(s); abrirDeSerie({ sala, local: esLocal(sala.id), item: s.juegos[0]!, miembros, yo, nombre: miembros.find(m => m.id === yo)?.nombre ?? "Jugador" }); };
  const salirResultados = () => { if (serie && !sigue) ponerSerie(null); cerrarResultados(); if (aRapido) ir("rapido"); };
  // «Juego rápido» en un solo aparato: al terminar se vuelve a los juegos, no al lobby.
  const aRapido = local && leerForma() === "rapido" && !serie;
  const cerrarResultados = () => { setResVistos(finalId); try { sessionStorage.setItem(CLAVE_RESULTADOS, finalId); } catch { /* sin almacenamiento */ } };
  // En línea: «Cambiar figura» abre tus figuras guardadas en un aviso de caja de bloques (igual que en Local, Elías 26 nov).
  const [verFiguras, setVerFiguras] = useState(false), [opciones, setOpciones] = useState(false), [gente, setGente] = useState(false);
  const otros = soyAnfitrion ? miembros.filter(m => m.id !== yo) : [];
  useEffect(() => { if (!otros.length) setGente(false); }, [otros.length]);
  useEffect(() => {
    if (!verFiguras && !opciones && !gente) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") { setVerFiguras(false); setOpciones(false); setGente(false); } };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [verFiguras, opciones, gente]);
  // En celulares (sin pantalla), los demás ven en vivo lo que el anfitrión va armando.
  const vivo = useConfigEnVivo(!soyAnfitrion && !local ? sala.id : undefined, pantalla !== "presente");
  const [vivoMin, setVivoMin] = useState(false);


  const listo = (m: Miembro) => {
    if (m.id === yo) void enlace.marcarListo(sala, !m.listo).then(refrescar);
    else void enlace.listoDe(sala, m.id, !m.listo).then(ok => { if (!ok) aviso("Falta activar esto en el servidor (038)."); refrescar(); });
  };
  const expulsar = async (m: Miembro) => {
    // Al CPU o a quien se agregó por su nombre se le saca de una vez: se vuelve a agregar con un toque.
    if (!seLleva(m) && !(await confirmar({ titulo: `¿Sacar a ${m.nombre} del lobby?`, si: "Sacar", peligro: true, lobby: colorDe(m.id, miembros.map(x => x.id)) }))) return;
    const ok = await enlace.expulsar(sala, m.id);
    if (!ok) aviso("Falta activar esto en el servidor (038).");
    refrescar();
  };

  const enAparato = () => { const m = miembros.find(x => x.id === yo); jugarEnEsteAparato({ id: yo, nombre: m?.nombre ?? "Jugador", figura: m?.figura ?? null }); };
  // Botones del administrador sobre cada jugador (como X / Y de la referencia).
  const puedeFigura = (m: Miembro) => local || esInvitado(m.id) || sostenidos.de(sala.id).includes(m.id);
  // Sin cuenta ni celular propio: lo lleva el CPU o quien tiene este aparato, y se cambia con un toque.
  const seLleva = (m: Miembro) => esInvitado(m.id) || (local && esLocal(m.id));
  const cambiarQuien = (m: Miembro) => { if (local) modoLocal.llevaCpu(sala, m.id, !m.bot); else cambiarControl(sala.id, m.id, !m.bot); aviso(m.bot ? `A ${m.nombre} lo llevas tú.` : `A ${m.nombre} lo lleva el CPU.`); refrescar(); };
  /** Lo que el administrador puede hacer con cada quien, con su nombre escrito (hoja «Jugadores»). */
  const botonesAdmin = (m: Miembro) => <span className="lb-admin">
    {seLleva(m) && <button type="button" onClick={() => cambiarQuien(m)}>{m.bot ? "Lo llevo yo" : "Que lo lleve el CPU"}</button>}
    {/* Personaje que juega en este aparato (su sesión vive aquí): el anfitrión también le cambia la figura (Elías, 28 nov). */}
    {puedeFigura(m) && <button type="button" onClick={() => { setGente(false); setEditar({ tipo: "figura", m }); }}>Figura</button>}
    {!local && !esInvitado(m.id) && <button type="button" onClick={() => listo(m)}>{m.listo ? "Quitar listo" : "Dar listo"}</button>}
    <BotonSacar m={m} sacar={m => void expulsar(m)} />
  </span>;
  // Mis botones, abajo y siempre en el mismo lugar.
  const mio = miembros.find(m => m.id === yo), sinListo = miembros.filter(m => !m.listo);
  const esperando = sinListo.length === 1 ? `Falta que ${sinListo[0]!.nombre} toque ¡Listo!` : `Faltan ${sinListo.length} por tocar ¡Listo!`;
  const cambiarFigura = () => { if (mio) { if (local) setEditar({ tipo: "figura", m: mio }); else setVerFiguras(true); } };
  const conOpciones = soyAnfitrion || (!local && !sinAnfitrion);

  // «Agregar jugador» en el primer lugar libre (hasta 14). En Local: con cuenta, cuenta existente o sin cuenta.
  // En línea (Elías, 27 nov): crea un personaje rápido que entra a esta sala. Si entra con su UsuarioN en su celular juega ahí;
  // si no, juega en el celular del anfitrión (se le pasa el turno).
  const agregaEnLinea = !local && soyAnfitrion;
  const libreLocal = (local || agregaEnLinea) && soyAnfitrion ? (i: number) => (i === miembros.length && miembros.length < CUPO_LOBBY
    ? <button type="button" className="lb-agregar" data-b="l1" onClick={abrirAgregar}><Gatillo b="l1" /><b>Agregar jugador</b></button> : null) : undefined;
  // A qué altura pisan las figuras: abajo deja lugar para la placa y mis botones.
  const pie = ancho ? (innerHeight < 480 ? .57 : .61) : innerHeight < 700 ? .505 : .575;
  const qrEnLugar = enPantalla && !local && miembros.length < CUPO_LOBBY;
  const lugares = lugaresLobby(miembros, !!libreLocal || qrEnLugar);
  // Celular: una columna por pantalla; la pared toma el color de quien se está viendo.
  const [viendo, setViendo] = useState(() => Math.max(0, miembros.findIndex(m => m.id === yo)));
  /** Si ese jugador es un perfil de este aparato, la próxima vez sale con su figura nueva. */
  const refrescarGuardado = (nombre: string, figura: Miembro["figura"]) => {
    const g = leerGuardados(memoria).find(x => x.slug === slugPerfil(nombre));
    if (g) recordarPerfil({ ...g, figura: figura ?? null }, memoria);
  };
  const guardarPersonaje = (d: DatosPersonaje) => {
    if (editar?.tipo === "figura") {
      const m = editar.m;
      if (local) modoLocal.figura(sala, m.id, d.figura);
      if (esInvitado(m.id)) { cambiarFiguraInvitado(sala.id, m.id, d.figura); setEditar(null); refrescar(); return; }
      // Una cuenta que juega en este aparato (personaje rápido o cuenta que entró aquí): la figura también se guarda en su
      // cuenta, así la ven la TV, la sala en línea y su HUB. En Local la sesión está registrada con la sala espejo.
      const salaSost = local ? modoLocal.espejo(sala)?.id : sala.id;
      if (hayNube && salaSost && sostenidos.de(salaSost).includes(m.id)) {
        void sostenidos.cambiarFigura(m.id, d.figura).then(ok => { if (ok) refrescarGuardado(m.nombre, d.figura); else aviso(`No se pudo guardar la figura de ${m.nombre}.`); refrescar(); });
      } else if (local) refrescarGuardado(m.nombre, d.figura);
      else aviso(`La figura de ${m.nombre} solo se puede cambiar desde su cuenta.`);
    }
    setEditar(null); refrescar();
  };
  const salaNube = () => (local ? asegurarEspejo(sala) : Promise.resolve<Espejo | null>({ id: sala.id, codigo: sala.codigo }));
  const SIN_SALA = { error: "No se pudo conectar con el servidor. Intenta otra vez." };
  /** Ya entró: se recuerda en el aparato y, en Local, ocupa su lugar en el lobby. */
  const perfilDentro = (slug: string, c: CuentaEnAparato, genero?: DatosPersonaje["genero"]) => {
    recordarPerfil({ slug, nombre: c.nombre, figura: c.figura }, memoria);
    if (local && !modoLocal.agregarCuenta(sala, { ...c, cuenta: "rapida", genero })) aviso(`No se pudo agregar (máximo ${CUPO_LOBBY}).`);
    setEditar(null); setExiste(null); refrescar();
  };
  /** Un perfil que ya existe: guardado en el aparato, o «Sí, soy yo» al escribir un nombre repetido. */
  const agregarPerfil = async (nombre: string, slug: string, figura: Miembro["figura"]) => {
    if (entrando) return;
    if (!conNube) {
      if (!modoLocal.agregar(sala, { nombre, figura })) aviso(`No se pudo agregar (máximo ${CUPO_LOBBY}).`);
      recordarPerfil({ slug, nombre, figura }, memoria); setEditar(null); refrescar(); return;
    }
    setEntrando(slug); setErrorPerfil(null);
    let r: Awaited<ReturnType<typeof entrarPerfilEnAparato>>;
    try { const e = await salaNube(); r = e ? await entrarPerfilEnAparato(slug, e, miembros.map(m => m.id)) : SIN_SALA; } catch { r = SIN_SALA; }
    setEntrando(null);
    if (r === "no-existe") { olvidarPerfil(slug, memoria); setErrorPerfil(`El perfil «${nombre}» ya no existe. Créalo otra vez con «Nuevo».`); return; }
    if ("error" in r) { setErrorPerfil(r.error); return; }
    perfilDentro(slug, r);
  };
  const crearJugador = async (d: DatosPersonaje) => {
    if (entrando) return;
    const slug = slugPerfil(d.nombre);
    setErrorPerfil(null); setExiste(null);
    if (!slug) { setErrorPerfil("Escribe un nombre de 2 a 16 letras o números."); return; }
    if (!conNube) {
      if (leerGuardados(memoria).some(p => p.slug === slug)) { setExiste(d.nombre); setErrorPerfil(`Ya hay un jugador «${d.nombre}». ¿Eres tú?`); return; }
      if (!modoLocal.agregar(sala, d)) aviso(`No se pudo agregar (máximo ${CUPO_LOBBY}).`);
      recordarPerfil({ slug, nombre: d.nombre, figura: d.figura }, memoria); setEditar(null); refrescar(); return;
    }
    setEntrando("nuevo");
    let r: Awaited<ReturnType<typeof crearPerfilEnAparato>>;
    try { const e = await salaNube(); r = e ? await crearPerfilEnAparato(d.nombre, d.figura, e) : SIN_SALA; } catch { r = SIN_SALA; }
    setEntrando(null);
    if (r === "existe") { setExiste(d.nombre); setErrorPerfil(`Ya hay un jugador «${d.nombre}». ¿Eres tú? Si no, agrega tu apellido o un número.`); return; }
    if ("error" in r) { setErrorPerfil(r.error); return; }
    perfilDentro(slug, r, d.genero);
  };
  const soyYo = () => {
    const slug = existe && slugPerfil(existe); if (!existe || !slug) return;
    void agregarPerfil(existe, slug, leerGuardados(memoria).find(p => p.slug === slug)?.figura ?? null);
  };
  return (
    <Marco clase="az lb" fondo={<FondoLobby foro={foroDeLugares(lugares, pie, ancho ? undefined : viendo)} fiesta={fiesta} />}>
      <NieveTemporada />
      <div className="lb-caja">
        <Carrusel ancho={ancho} mio={miembros.findIndex(m => m.id === yo)} alVer={setViendo}>
          <Pedestales miembros={miembros} lugares={lugares} yo={yo} sobre={m => soyAnfitrion && m.id !== yo ? <BotonSacar m={m} sacar={m => void expulsar(m)} enPlaca /> : null} libre={libreLocal} tocar={tocarFigura} vida="lobby" sala={sala.id} />
        </Carrusel>
        <header className="lb-top">
          <BotonAtras className="lb-salir" onClick={alSalir}>{local ? "Terminar" : soyAnfitrion ? "Cerrar" : "Salir"}</BotonAtras>
          <div className={"lb-banner" + (p.todos ? " todos" : "")} role="status" aria-live="polite">
            {/* El número late cuando entra o sale alguien (LetreroVivo, movimiento.css). */}
            <NumeroLetrero valor={miembros.length}>{miembros.length}/{CUPO_LOBBY}</NumeroLetrero>
            <span className="lb-banner-t">{arena && soyAnfitrion ? "Arena · " : ""}{p.todos ? "¡Todos listos!" : `${p.listos} listo${p.listos === 1 ? "" : "s"}`}</span>
          </div>
          <div className="lb-top-der">
            <BotonCompleta />{!local && <BotonChatSala sala={sala.id} />}{local && <BotonTele />}
            {soyAnfitrion && !local && <BotonCast sala={sala} pantalla={pantalla} className="lb-cast" />}
            {soyAnfitrion && !local && miembros.length < CUPO_LOBBY && <BotonInvitar codigo={sala.codigo} />}
          </div>
          {!verResultados && <GuiaDon tema="lobby" />}
          {/* Sobre el siguiente lugar libre: ahí aparece quien escanee, y no tapa a nadie (Elías, 24 dic). */}
          {qrEnLugar && <div className={"lb-qr-pantalla" + (lugares.length > 5 ? " angosto" : "")} style={{ "--lugar": miembros.length, "--lugares": lugares.length } as CSSProperties}><QrUnirse codigo={sala.codigo} /></div>}
          {red !== "vivo" && <span className="lb-red">{red === "respaldo" ? "Reconectando…" : "Conectando…"}</span>}
        </header>
        <footer className="lb-pie">
          {!ancho && <div className="lb-puntos" aria-hidden="true">{lugares.map(({ m, c }, i) => <i key={i} className={(i === viendo ? "si " : "") + (m ? (m.listo ? "listo" : "") : "libre")} style={varsColor(c)} />)}</div>}
          {mio && <div className="lb-botones">
            {mio.listo ? <BotonMando b="c" className="lb-b2" onClick={() => listo(mio)}>Ya no estoy listo</BotonMando>
              : <BotonMando b="c" className="lb-b2" onClick={cambiarFigura}>Cambiar figura</BotonMando>}
            {conOpciones && <BotonMando b="t" className="lb-b3" onClick={() => setOpciones(true)}>Opciones</BotonMando>}
            {otros.length > 0 && <button type="button" className="mn-b lb-b3 lb-b-gente" data-b="l2" onClick={() => setGente(true)}><Gatillo b="l2" /><b>Jugadores</b></button>}
            {!mio.listo ? <BotonMando b="x" grande className="lb-ya" onClick={() => listo(mio)}>¡Listo!</BotonMando>
              : soyAnfitrion && p.todos ? <BotonMando b="x" grande className="lb-ya lb-continuar" onClick={() => ir(arena ? "arena" : "modos", sala.codigo)}>{arena ? "A la Arena" : "Continuar"}</BotonMando>
              : <p className="lb-espera">{p.todos ? "El administrador arma la partida" : !hayAdmin ? "Esperando al administrador" : esperando}</p>}
          </div>}
        </footer>
      </div>
      <RuedaFigura ref={rueda} jugador={yo} figura={miembros.find(m => m.id === yo)?.figura} pistaSobre={sinAnfitrion || vivo || verResultados ? undefined : ".lb-l.yo .lb-toca"} />
      {/* Lobby abierto de otro día, o el anfitrión se fue: no dejar a nadie esperando sin saber qué hacer (auditoría, 23 dic). */}
      {sinAnfitrion && !vivo && (
        <div className="lb-sin-anf" role="status">
          <b>{miembros.find(m => m.anfitrion)?.nombre ?? "El anfitrión"} no está en el lobby</b>
          <p>Si vuelve, sigues aquí. Mientras, pueden jugar todos en este aparato.</p>
          <BotonMando b="t" onClick={enAparato}>Jugar en este aparato</BotonMando>
        </div>
      )}
      {vivo && <div className={"cv-lobby" + (vivoMin ? " min" : "")} role="button" tabIndex={0} aria-expanded={!vivoMin} onClick={() => setVivoMin(x => !x)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setVivoMin(x => !x); }}><ConfigEnVivo e={vivo} /></div>}
      {final && !verResultados && <button type="button" className="lb-ver-res" data-b="start" onClick={() => setResVistos(null)}><b><Ficha b="start" /> Resultados</b></button>}
      {final && verResultados && <DonResultado key={finalId} v={final} suena={sirveDePantalla()} />}
      {final && verResultados && (
        <div className="a-velo lb-res-velo" onClick={cerrarResultados}>
          <section className="lb-resultados" role="dialog" aria-modal="true" aria-label="Resultados de la partida anterior" onClick={e => e.stopPropagation()}>
            <h2 className="lb-res-tit">{nombreJuego(final.juegoId)}</h2>
            <PodioJuego v={final} miembros={miembros} modo="celular" />
            {serie && serie.hechas.includes(finalId) && <TablaSerie serie={serie} />}
            {soyAnfitrion && sigue && serie?.hechas.includes(finalId) ? <div className="lb-hoja-fila"><BotonMando b="t" onClick={() => { ponerSerie(null); cerrarResultados(); }}>Terminar aquí</BotonMando><BotonMando b="x" grande autoFocus onClick={() => seguirSerie(sigue)}>{serie.formato === "torneo" ? `Sigue ${nombreItem(sigue)}` : "Siguiente partida"}</BotonMando></div>
              : soyAnfitrion ? <div className="lb-hoja-fila"><BotonAtras onClick={salirResultados}>Salir</BotonAtras>{!aRapido && <BotonMando b="t" onClick={() => { if (serie && !sigue) ponerSerie(null); cerrarResultados(); ir("modos", sala.codigo); }}>Otro juego</BotonMando>}
                <BotonMando b="x" grande className="pt-momento" autoFocus onClick={() => (serie && !sigue ? revanchaSerie(serie) : revancha(final.juegoId))}>Revancha</BotonMando></div>
              : <div className="lb-hoja-fila"><BotonMando b="x" grande className="pt-momento" autoFocus onClick={salirResultados}>Seguir</BotonMando></div>}
          </section>
        </div>
      )}
      {soyAnfitrion && serie && !verResultados && /^(mini|reto)-/.test(serie.hechas[serie.hechas.length - 1] ?? "") && (serie.visto ?? 0) < serie.hechas.length && (
        <div className="a-velo lb-res-velo">
          <section className="lb-resultados" role="dialog" aria-modal="true" aria-label="Marcador de la serie">
            <TablaSerie serie={serie} />
            <div className="lb-hoja-fila">{sigue ? <><BotonMando b="t" onClick={() => ponerSerie(null)}>Terminar aquí</BotonMando><BotonMando b="x" grande autoFocus onClick={() => seguirSerie(sigue)}>Sigue {nombreItem(sigue)}</BotonMando></>
              : <><BotonAtras onClick={() => ponerSerie(null)}>Salir</BotonAtras><BotonMando b="x" grande autoFocus onClick={() => revanchaSerie(serie)}>Revancha</BotonMando></>}</div>
          </section>
        </div>
      )}
      {opciones && (
        <div className="a-velo" onClick={() => setOpciones(false)}>
          <section className="lb-hoja" role="dialog" aria-modal="true" aria-label="Opciones" onClick={e => e.stopPropagation()}>
            <h2 className="lb-res-tit">Opciones</h2>
            {!local && !sinAnfitrion && <button type="button" className="lb-op" onClick={enAparato}><b>Jugar en este aparato</b><small>Todos juegan en este aparato y cada cuenta gana sus puntos.</small></button>}
            {soyAnfitrion && arena && <button type="button" className="lb-op" onClick={() => { elegirArena(null); setArena(false); setOpciones(false); }}><b>Jugar otra cosa</b><small>Quita Arena y deja elegir modalidad y juego.</small></button>}
            {soyAnfitrion && <button type="button" className="lb-op" disabled={copando} onClick={() => { setOpciones(false); alCopas(); }}><b>{copando ? "Entregando…" : "Entregar copas"}</b><small>Termina la sesión y anuncia a los ganadores de la noche.</small></button>}
            {soyAnfitrion && <button type="button" className="lb-op no" onClick={() => { setOpciones(false); alSalir(); }}><b>{local ? "Terminar sesión" : "Cerrar lobby"}</b><small>Todos salen.</small></button>}
            {/* El celular de mando no tiene gatillos: por aquí también se llega. */}
            {otros.length > 0 && <button type="button" className="lb-op" onClick={() => { setOpciones(false); setGente(true); }}><b>Jugadores</b><small>Sacar a alguien, cambiar su figura o quién lo lleva.</small></button>}
            <BotonAtras autoFocus onClick={() => setOpciones(false)} />
          </section>
        </div>
      )}
      {gente && (
        <div className="a-velo" onClick={() => setGente(false)}>
          <section className="lb-hoja lb-hoja-gente" role="dialog" aria-modal="true" aria-label="Jugadores" onClick={e => e.stopPropagation()}>
            <h2 className="lb-res-tit">Jugadores</h2>
            <ul className="lb-op-gente" data-mando>{otros.map(m => <li key={m.id} style={varsColor(colorDe(m.id, miembros.map(x => x.id)))}><b>{m.nombre}</b>{botonesAdmin(m)}</li>)}</ul>
            <BotonAtras onClick={() => setGente(false)} />
          </section>
        </div>
      )}
      {verFiguras && (
        <div className="a-velo" onClick={() => setVerFiguras(false)}>
          <section className="lb-hoja" style={varsColor(colorDe(yo, miembros.map(x => x.id)))} role="dialog" aria-modal="true" aria-label="Tu figura" onClick={e => e.stopPropagation()}>
            <h2 className="lb-res-tit">Tu figura</h2>
            <ElegirFigura uid={yo} alCambiar={refrescar} bloqueado={!!mio?.listo} />
            <div className="lb-hoja-fila">
              <BotonMando b="c" onClick={() => ir("personalizar")}>Personalizar</BotonMando>
              <BotonAtras autoFocus onClick={() => setVerFiguras(false)} />
            </div>
          </section>
        </div>
      )}
      {editar?.tipo === "elegir" && <ElegirComoAgregar perfiles={perfilesLibres(juntarPerfiles(leerGuardados(memoria), todos), miembros.map(m => m.nombre))} entrando={entrando} error={errorPerfil}
        conQr={!local} alCerrar={() => setEditar(null)} alPerfil={p => void agregarPerfil(p.nombre, p.slug, p.figura ?? null)}
        alElegir={t => { setErrorPerfil(null); if (t === "cpu" || t === "yo") { void rellenar(sala, { como: t, n: 1 }, miembros.map(m => m.nombre)).then(n => { if (!n) aviso(`No se pudo agregar (máximo ${CUPO_LOBBY}).`); refrescar(); }); setEditar(null); return; } setEditar({ tipo: t }); }} />}
      {editar?.tipo === "celular" && <HojaQr codigo={sala.codigo} alCerrar={() => setEditar(null)} />}
      {editar?.tipo === "nuevo" && <PersonajeLocal titulo="Jugador nuevo" rapido ocupado={!!entrando} error={errorPerfil} alListo={d => void crearJugador(d)} alCerrar={() => { if (!entrando) setEditar(null); }}
        extra={existe && <button type="button" className="pl-chip si" disabled={!!entrando} onClick={soyYo}>Sí, soy yo</button>} />}
      {editar?.tipo === "figura" && <PersonajeLocal titulo={`Figura de ${editar.m.nombre}`} soloFigura inicial={{ figura: editar.m.figura, nombre: editar.m.nombre }}
        color={colorDe(editar.m.id, miembros.map(x => x.id))} propio={editar.m.id === yo} alListo={guardarPersonaje} alCerrar={() => setEditar(null)} />}
    </Marco>
  );
}

/** Cómo va el torneo o el mejor de 3, junto al podio de la partida. */
function TablaSerie({ serie }: { serie: Serie }) {
  const c = campeones(serie), que = serie.formato === "torneo" ? "puntos" : "ganadas";
  return <section className="lb-serie" aria-label="Marcador de la serie"><h3>{c.length ? `${c.length > 1 ? "Empate" : "Campeón"}: ${c.map(x => x.nombre).join(" y ")}` : tituloSerie(serie)}</h3>
    <ol>{serie.marcador.slice(0, 6).map(x => <li key={x.id}><span>{x.nombre}</span><b>{x.puntos}</b></li>)}</ol><small>{serie.formato === "torneo" ? "Primero 5 puntos, segundo 3, tercero 2 y los demás 1. El último vale doble." : `Partidas ${que}. Gana quien llegue a ${metaSerie(serie.formato)}.`}</small></section>;
}

/** Celular: los lugares en fila, uno por pantalla; arranca en el tuyo y avisa cuál se ve. En compu caben todos. */
function Carrusel({ ancho, mio, alVer, children }: { ancho: boolean; mio: number; alVer: (i: number) => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { const el = ref.current; if (el && !ancho && mio >= 0) { el.scrollLeft = mio * el.clientWidth; alVer(mio); } }, [mio, ancho]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section ref={ref} className={"lb-escenario" + (ancho ? "" : " lb-carrusel")} aria-label={ancho ? "Lugares del lobby" : "Lugares del lobby: desliza para ver a los demás"}
      onScroll={ancho ? undefined : e => alVer(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>{children}</section>
  );
}

/** «Sacar», con su nombre escrito. En la placa del jugador se toca; con el control se llega por «Jugadores». */
const BotonSacar = ({ m, sacar, enPlaca }: { m: Miembro; sacar: (m: Miembro) => void; enPlaca?: boolean }) =>
  <button type="button" className="lb-sacar" data-tira={enPlaca ? "" : undefined} onClick={() => sacar(m)} aria-label={`Sacar a ${m.nombre} del lobby`}><Trazo d="M6 6l12 12M18 6L6 18" /><b>Sacar</b></button>;

const Trazo = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

/** Tus 3 figuras guardadas en carrusel con flechas: la elegida es con la que juegas (la misma que en Personalizar). */
function ElegirFigura({ uid, alCambiar, bloqueado }: { uid: string; alCambiar: () => void; bloqueado: boolean }) {
  const caps = useCapsulas(uid);
  const llenas = caps.slots.map((c, i) => ({ c, i })).filter(x => x.c);
  const pos = Math.max(0, llenas.findIndex(x => x.i === caps.activa));
  const elegir = (i: number) => {
    if (bloqueado || i === caps.activa || !caps.slots[i]) return;
    escribirCapsulas(uid, { ...leerCapsulas(uid), activa: i });
    void enlace.activarCapsula(i + 1).then(alCambiar);
  };
  const paso = (d: number) => { if (llenas.length > 1) elegir(llenas[(pos + d + llenas.length) % llenas.length]!.i); };
  if (!llenas.length) return <p className="lb-nota">Todavía no guardas ninguna. Hazla en «Personalizar».</p>;
  return (
    <div className={"lb-figs" + (bloqueado ? " bloqueado" : "")} role="group" aria-label="Elige tu figura">
      <small>{bloqueado ? "Quita el listo para cambiarla" : `Guardadas ${llenas.length}/${N_CAPSULAS}`}</small>
      <div className="lb-figs-fila">
        <button type="button" className="lb-flecha" onClick={() => paso(-1)} disabled={bloqueado || llenas.length < 2} aria-label="Figura anterior">‹</button>
        {caps.slots.map((c, i) => c && <Miniatura key={i} figura={c.figura} activa={caps.activa === i} nombre={apodoDe(c.figura) ?? (c.nombre || `Figura ${i + 1}`)} onClick={() => elegir(i)} bloqueado={bloqueado} />)}
        <button type="button" className="lb-flecha" onClick={() => paso(1)} disabled={bloqueado || llenas.length < 2} aria-label="Figura siguiente">›</button>
      </div>
    </div>
  );
}

function Miniatura({ figura, activa, nombre, onClick, bloqueado }: { figura: Parameters<typeof useFoto>[0]; activa: boolean; nombre: string; onClick: () => void; bloqueado: boolean }) {
  const foto = useFoto(figura, undefined, "busto");
  return (
    <button type="button" className={"lb-mini-fig" + (activa ? " activa" : "")} onClick={onClick} disabled={bloqueado && !activa} aria-pressed={activa} aria-label={activa ? `${nombre}, con la que juegas` : `Jugar con ${nombre}`}>
      {foto ? <img decoding="async" src={foto} alt="" draggable={false} /> : <span className="lb-cargando" />}
    </button>
  );
}
