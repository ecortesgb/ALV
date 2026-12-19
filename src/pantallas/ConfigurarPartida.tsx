// Configurar partida (Maestro v1.44): lo hace solo el anfitrión, después de que todos dan «¡Listo!».
// Estilo menú de juego de fiesta: arriba el nombre de la sección, en medio las tarjetas para elegir y abajo «Siguiente».
// Secciones: tipo de partida → (armar equipos, si aplica) → juego → opciones o instrumento → escenario → resumen.
// En el resumen cada parte se toca para cambiarla (y se regresa al resumen); desde ahí se inicia.
// `ConfigurarPartida` recibe los miembros y devuelve la configuración; no habla con la base.
// `PaginaConfigurar` (#/configurar/código) la envuelve: arranca la partida en la sala y regresa a ella.
import { guardarUltima, leerUltima } from "../app/ultimaPartida";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CONTENIDO } from "../content";
import { EJE_DE_MAZO, ESCENARIOS, JUEGOS, NIVELES_EJE, TEMAS_TRIVIA } from "../content/catalogo";
import { ARTE_ESCENARIOS, ARTE_JUEGOS, ARTE_TIPOS } from "../content/arteJuegos";
import { INSTRUMENTOS, JUEGOS_FISICO, MODALIDADES, MODALIDADES_JUEGO, admite } from "../content/configurar";
import { RISA, esRisa } from "../content/risa";
import { MOTORES_CON_COMODINES } from "../content/comodinesPartida";
import { GRUPOS_EQUIPOS, JUEGOS_CON_TEMPORIZADOR, armarArranque, armarGrupos, conParejas, intensidadVieja } from "../engine/nucleo";
import { adultoPorEjes, cartasPermitidas } from "../engine/filtros";
import { maxImpostores } from "../engine/partida";
import type { DefinicionJuego, EscenarioId, Modalidad, OpcionesPartida } from "../engine/types";
import { Boton } from "../ds";
import { colorJugador, varsColor } from "../app/colorJugador";
import { bandosIniciales, parejasIniciales } from "../app/bandos";
import { generosSala, type Genero } from "../servicios/cuenta";
import { ir } from "../app/rutas";
import { useSesion } from "../app/sesion";
import { sonar } from "../app/sonido";
import type { FiguraV2 } from "../content/personaje";
import { entregarCopas, iniciarPartida } from "../roles/pantalla/motor";
import { marcarArranque, useSala } from "../roles/sala";
import { usePuedeAbrir } from "../app/lobby";
import { esLocal, modoLocal } from "../servicios/enlace";
import { guardarPartidaPredeterminada, leerPartidaPredeterminada } from "../servicios/partidaPredeterminada";
import { mascaraSalieron, olvidarMazos, salieronDe } from "../app/cartasSalieron";
import { guardarQuitadas, leerQuitadas, mascaraQuitadas } from "../app/cartasQuitadas";
import { RevisarMazo } from "./RevisarMazo";
import { candado, colorDe, gente } from "./Catalogo";
import { SeccionIntensidad, ejesDeJuego, nivelMinimo, type ValorIntensidad } from "./Intensidad";
import { Categorias, Vitrinas, categoriasDe } from "./VitrinasJuego";
import { ArmarEquipos, gruposDe } from "./ArmarEquipos";
import { useTransmitirConfig, type EstadoConfig } from "./ConfigEnVivo";
import { BotonCast } from "./lobby/Cast";
import { usePantalla } from "./Sala";
import { ArteCfg, CartaEscenario, CartaTipo, SinArte, srcArte } from "./TarjetasConfig";
import { Marco, Vacio, aviso, confirmar } from "./comun";
import { FondoEscenario } from "./Fondos";
import { useRecursos } from "./Recursos";
import { MedallonJugador, RecursosAzotea, arteHub } from "./azotea/Cabecera";
import { EscenarioFondo } from "./azotea/Escenario";
import { useMomentoAzotea } from "./azotea/HubAzotea";
import { escenarioActual } from "./azotea/paquetes";
import "./azotea/azotea.css";
import "./perfil/perfil.css";
import "./configurar.css";
import { nombreCategoria } from "../juegos/impostor/papelNave";
import { OpcionesNave } from "../juegos/impostor/OpcionesNave";
import { OpcionesAldeanos, resumenPapeles } from "../juegos/aldeanos/OpcionesAldeanos";
import { NOMBRE_LARGO, OpcionesTablero } from "../juegos/tablero/OpcionesTablero";
import { limpiarOpcionesTablero } from "../engine/tablero/enPartida";
import { minutosTablero, rondasTablero, type IdMiniTablero, type OpcionesTablero as OpcTablero } from "../engine/tablero/tablero";
import "./configurar-az.css";

export interface MiembroConfig { id: string; nombre: string; figura?: FiguraV2 | null }

/** Lo que devuelve el configurador: con esto se llama a `iniciarPartida`. */
export interface PartidaConfigurada {
  juego: string;
  rondas: number;
  /** Temperatura, Voltaje y Drunk (Maestro v1.52). */
  ejes: ValorIntensidad;
  opciones: OpcionesPartida;
}

type Seccion = "tipo" | "grupos" | "juego" | "intensidad" | "opciones" | "escenario" | "resumen";

/** Nivel con que arranca el configurador (hasta que existan las reglas de la casa). */
export const EJES_INICIALES: ValorIntensidad = { temperatura: 1, voltaje: 1, drunk: false };

/** Candado del juego sin contar el nivel (el nivel se revisa en su sección). */
const candadoJuego = (j: DefinicionJuego, n: number) => candado(j, n, 4);

/** Si el juego pide más nivel del elegido (Dados HOT solo en Sobrecarga), la razón; si no, null. */
export function faltaNivel(juego: string, ejes: ValorIntensidad): string | null {
  const j = defJuego(juego);
  for (const eje of ejesDeJuego(juego)) {
    const min = nivelMinimo(juego, eje);
    if (ejes[eje] < min) return `${j?.nombre ?? "Este juego"} pide ${NIVELES_EJE[eje][min]}`;
  }
  return null;
}

/** Cuántas preguntas y retos hay para esta configuración (los mismos filtros del motor). */
export function cuentaCartas(miembros: { id: string; nombre: string }[], juego: string, rondas: number, opciones: OpcionesPartida) {
  const a = armarArranque(miembros, juego, rondas, 1, 1, opciones);
  const mazos = (defJuego(juego)?.mazo ?? "").split("+").filter(Boolean);
  if (!a || mazos.length === 0) return undefined;
  const de = (eje: string) => cartasPermitidas(a.cfg, CONTENIDO.cartas, mazos.filter(m => EJE_DE_MAZO[m] === eje)).length;
  return { preguntas: de("temperatura"), retos: de("voltaje") };
}

/** Las cartas que puede sacar esta configuración, antes de quitar ninguna (para «Revisar mazo»). */
export function cartasDelMazo(miembros: { id: string; nombre: string }[], juego: string, rondas: number, opciones: OpcionesPartida) {
  const mazos = (defJuego(juego)?.mazo ?? "").split("+").filter(Boolean);
  const a = mazos.length ? armarArranque(miembros, juego, rondas, 1, 1, opciones) : null;
  return a ? cartasPermitidas(a.cfg, CONTENIDO.cartas, mazos) : [];
}

const defJuego = (id: string) => JUEGOS.find(j => j.id === id);
const esImpostor = (j?: DefinicionJuego) => j?.motor === "rol-secreto";
const esAldeanos = (j?: DefinicionJuego) => j?.motor === "aldeanos";
/** Juegos con su propia sección «Opciones del juego», sin escenario ni mazo de cartas propio (El impostor y Aldeanos). */
const esTablero = (j?: DefinicionJuego) => j?.motor === "tablero";
/** Juegos con su propia pantalla de «Opciones del juego» (en lugar de «Modo de juego»). */
const conOpcionesPropias = (j?: DefinicionJuego) => esImpostor(j) || esAldeanos(j) || esTablero(j);
/** Juegos que se juegan en su propio lugar (la nave, la aldea): sin escenario. El tablero sí lo usa para lo social. */
const sinEscenario = (j?: DefinicionJuego) => esImpostor(j) || esAldeanos(j);

/** Una pareja sola en un juego hecho para parejas: juega sin rivales y no hay grupos que armar (Elías, 17 dic). */
const parejaSola = (tipo: Modalidad, n: number, juego?: string) => tipo === "parejas" && n === 2 && !!juego && !!defJuego(juego)?.soloParejas;

/** Por qué un tipo de partida no sirve con `n` jugadores (o null si sí). */
export function candadoTipo(tipo: Modalidad, n: number, juego?: string): string | null {
  if (parejaSola(tipo, n, juego)) return null;
  const m = MODALIDADES.find(x => x.id === tipo)!;
  if (n < m.minimo) return `Mínimo ${m.minimo}`;
  if (m.par && n % 2 !== 0) return "Número par";
  return null;
}

/** Por qué el juego no se puede jugar con `n` jugadores en ninguno de sus modos (o null si alguno sirve). */
export function candadoModo(juego: string, n: number): string | null {
  const modos = MODALIDADES_JUEGO[juego] ?? ["individual"];
  return modos.some(m => !candadoTipo(m, n, juego)) ? null : candadoTipo(modos[0]!, n);
}

/** Por qué el escenario no sirve con este juego (o null si sí). */
export function candadoEscenario(esc: EscenarioId | undefined, j?: DefinicionJuego): string | null {
  if (!esc || !j || j.lugares.length === 0) return null;
  const lugar = ESCENARIOS.find(e => e.id === esc)?.lugar;
  return lugar && !j.lugares.includes(lugar) ? "No en este lugar" : null;
}

/**
 * Pasos del configurador (Elías, 24 nov): juego → modo (si hay más de uno) → equipos → herramientas → intensidad →
 * escenario → resumen. El impostor pone en «Modo de juego» sus opciones y la categoría, y no pide escenario (la nave).
 */
export function ordenPasos(juego: string, conGrupos: boolean, social = true): Seccion[] {
  // ALV Tablero: sus opciones; Temperatura, Voltaje y lugar solo si hay casillas sociales.
  if (esTablero(defJuego(juego))) return ["juego", "tipo", ...(social ? ["intensidad" as const, "escenario" as const] : []), "resumen"];
  const imp = conOpcionesPropias(defJuego(juego));
  const conModo = imp || (MODALIDADES_JUEGO[juego]?.length ?? 1) > 1;
  const conHerramientas = !imp || JUEGOS_CON_TEMPORIZADOR.includes(juego);
  const conNivel = ejesDeJuego(juego).length > 0;
  return ["juego", ...(conModo ? ["tipo" as const] : []), ...(conGrupos ? ["grupos" as const] : []), ...(conHerramientas ? ["opciones" as const] : []),
    ...(conNivel ? ["intensidad" as const] : []), ...(imp || defJuego(juego)?.motor === "trivia" || (defJuego(juego)?.motor === "verdadera" || defJuego(juego)?.motor === "mejor") ? [] : ["escenario" as const]), "resumen"];
}

/** Revisa la configuración completa. Devuelve la razón por la que no se puede iniciar, o null. */
export function motivoConfig(c: PartidaConfigurada, miembros: { id: string; nombre: string }[]): string | null {
  const j = defJuego(c.juego);
  if (!j) return "Elige un juego";
  const tipo = c.opciones.modalidad ?? "individual";
  if (!admite(c.juego, tipo)) return `${j.nombre} no se juega en ${MODALIDADES.find(m => m.id === tipo)!.nombre}`;
  const t = candadoTipo(tipo, miembros.length, c.juego);
  if (t) return `${MODALIDADES.find(m => m.id === tipo)!.nombre}: ${t.toLowerCase()}`;
  if (!armarGrupos(conParejas(miembros), c.opciones, !!j.soloParejas)) return tipo === "sexos" ? "Falta decir de qué bando es cada quien" : "Revisa los equipos";
  const cj = candadoJuego(j, miembros.length);
  if (cj) return `${j.nombre}: ${cj.toLowerCase()}`;
  const cn = faltaNivel(c.juego, c.ejes);
  if (cn) return cn;
  const ce = candadoEscenario(c.opciones.escenario, j);
  if (ce) return `${j.nombre} no se juega en ${ESCENARIOS.find(e => e.id === c.opciones.escenario)?.nombre ?? "ese escenario"}`;
  return null;
}

/** Juegos que ya se jugaron en este aparato (para proponer «Cómo jugar» solo la primera vez). */
const CLAVE_JUGADOS = "alv-juegos-jugados";
function jugados(): string[] { try { return JSON.parse(localStorage.getItem(CLAVE_JUGADOS) ?? "[]") as string[]; } catch { return []; } }
export const yaJugado = (juego: string) => jugados().includes(juego);
function marcarJugado(juego: string) { try { localStorage.setItem(CLAVE_JUGADOS, JSON.stringify([...new Set([...jugados(), juego])].slice(-40))); } catch { /* sin almacenamiento: se vuelve a proponer */ } }

/** Sin repetir entre noches (Elías, 27 nov): se recuerda en este aparato si el anfitrión quiere solo cartas nuevas. Encendido por defecto. */
const CLAVE_NUEVAS = "alv-solo-cartas-nuevas";
function leerSoloNuevas(): boolean { try { return localStorage.getItem(CLAVE_NUEVAS) !== "no"; } catch { return true; } }
function guardarSoloNuevas(si: boolean) { try { localStorage.setItem(CLAVE_NUEVAS, si ? "si" : "no"); } catch { /* sin almacenamiento */ } }

/** Cuántas cartas puede sacar esta configuración y cuántas no han salido en este aparato. */
export function cuentaNuevas(miembros: { id: string; nombre: string }[], juego: string, rondas: number, opciones: OpcionesPartida, salieron: string[]) {
  const mazos = (defJuego(juego)?.mazo ?? "").split("+").filter(Boolean);
  const a = mazos.length ? armarArranque(miembros, juego, rondas, 1, 1, opciones) : null;
  if (!a) return undefined;
  const pool = cartasPermitidas(a.cfg, CONTENIDO.cartas, mazos);
  const ya = new Set(salieron);
  return { total: pool.length, nuevas: pool.filter(c => !ya.has(c.id)).length, mazos };
}

const LOBBY = (n: string) => `${import.meta.env.BASE_URL}arte/lobby/${n}.webp`;
/** Icono de cada sección: el de Elías (`sec-<sección>`) o, mientras llega, uno del HUB o del lobby. */
const ICONO_SECCION: Record<string, string | undefined> = {
  tipo: LOBBY("ico-cambiar-figura"), grupos: LOBBY("ico-dar-listo"), juego: arteHub("icono-jugar"), intensidad: arteHub("xp"),
  opciones: arteHub("ajustes"), escenario: undefined, resumen: LOBBY("ico-listo"),
};

/** Herramientas del juego físico (se usan durante la partida; aquí solo se presentan). */
const HERRAMIENTAS_FISICO_CFG = [
  { id: "dados", nombre: "Dados", detalle: "Dos dados con su suma.", icono: "herr-dados" },
  { id: "ruleta", nombre: "Ruleta", detalle: "Elige a alguien al azar.", icono: "herr-ruleta" },
  { id: "carta", nombre: "Carta", detalle: "Saca un naipe de póker.", icono: "herr-poker" },
  { id: "orden", nombre: "Orden", detalle: "Revuelve quién va primero.", icono: "herr-orden" },
  { id: "cronometro", nombre: "Cronómetro", detalle: "30 s, 1 min o 2 min.", icono: "herr-tiempo" },
  { id: "palabra", nombre: "Palabra", detalle: "Sale tapada, para mímica o descríbela.", icono: "herr-cartas" },
  { id: "pregunta", nombre: "Pregunta", detalle: "Una pregunta para alguien al azar.", icono: "termometro-2" },
];

/** Equipos por orden de llegada: A, B, A, B… */
const repartir = (ids: string[], cuantos: number) => Object.fromEntries(ids.map((id, i) => [id, GRUPOS_EQUIPOS[i % cuantos]!.id]));

/** Ilustración de un juego (o la placa de vidrio si todavía no tiene). */
function ArteJuego({ id, className = "" }: { id: string; className?: string }) {
  const arte = ARTE_JUEGOS[id];
  return arte ? <img decoding="async" className={className} src={srcArte(arte)} alt="" draggable={false} />
    : <SinArte className={className} />;
}

/** ¿Dos configuraciones son la misma partida? (para saber si lo que se ve ya es la predeterminada). */
export function mismaPartida(a: PartidaConfigurada, b: PartidaConfigurada | null | undefined): boolean {
  if (!b) return false;
  const o = (c: PartidaConfigurada) => JSON.stringify([c.juego, c.rondas, c.ejes.temperatura, c.ejes.voltaje, c.ejes.drunk, c.opciones.modalidad ?? "individual",
    c.opciones.escenario ?? null, c.opciones.temporizador ?? null, !!c.opciones.explicar, c.opciones.herramienta ?? null, c.opciones.impostor ?? null, c.opciones.aldeanos ?? null, c.opciones.trivia ?? null, c.opciones.tablero ?? null, !!c.opciones.votoSecreto, !!c.opciones.minoriaBebe, c.opciones.comodines !== false]);
  return o(a) === o(b);
}

export function ConfigurarPartida({ miembros, alIniciar, alCancelar, iniciando, inicial, abrirEnResumen = true, predeterminada, modoFisico, modoTablero, local, alEntregarCopas, alFondo, generos, alEstadoVivo, nombreAnfitrion, cabExtra }: {
  /** Configuración en vivo: cada cambio, para transmitirlo a los demás. */
  alEstadoVivo?: (e: EstadoConfig) => void;
  nombreAnfitrion?: string;
  /** Algo más en la cabecera (el botón «cast»). */
  cabExtra?: ReactNode;
  /** Se entró por «Juego físico» en Modos de juego: arranca con ese juego y la categoría de competencias. */
  modoFisico?: boolean;
  /** Se entró por «ALV Tablero» en Modos: arranca con ese juego. */
  modoTablero?: boolean;
  /** Sala Local (un solo aparato): el tablero juega «Para el reloj» en lugar de los minijuegos con mando. */
  local?: boolean;
  /** Con `inicial`: abrir directo en el resumen (si no, en el paso 1 con lo de `inicial` ya marcado). */
  abrirEnResumen?: boolean;
  /** Solo administrador: la partida predeterminada guardada en su cuenta y cómo guardarla o quitarla. */
  predeterminada?: { actual: PartidaConfigurada | null; alGuardar: (c: PartidaConfigurada) => void; alQuitar: () => void; guardando?: boolean };
  miembros: MiembroConfig[];
  /** Género de cada quien (para ALVersus). undefined mientras se lee; sin nube, {}. */
  generos?: Record<string, Genero>;
  /** «Terminar la noche»: entrega las copas de todos los juegos jugados (solo el anfitrión). */
  alEntregarCopas?: () => void;
  /** Fondo de la página: en la sección «Escenario» el del escenario elegido (null = Ciudad ALV); fuera de ella, undefined. */
  alFondo?: (escenario: EscenarioId | null | undefined) => void;
  alIniciar: (c: PartidaConfigurada) => void;
  alCancelar?: () => void;
  iniciando?: boolean;
  /** Para «Otra partida»: arranca con lo de la vez pasada (y abre directo en el resumen). */
  inicial?: PartidaConfigurada;
}) {
  const n = miembros.length;
  const r = useRecursos();
  const ids = useMemo(() => miembros.map(m => m.id), [miembros]);
  // Orden (Elías, 24 nov): juego → modo → equipos → herramientas → intensidad → escenario → resumen (ver `ordenPasos`).
  // Por ALV Tablero solo hay un juego: se abre directo en sus opciones.
  const [sec, setSec] = useState<Seccion>(inicial && abrirEnResumen ? "resumen" : modoTablero && !inicial ? "tipo" : "juego");
  // Si se entró a una sección desde el resumen, «Listo» regresa al resumen.
  const [desdeResumen, setDesdeResumen] = useState(false);
  const cuerpo = useRef<HTMLDivElement>(null);
  useEffect(() => { cuerpo.current?.scrollTo({ top: 0 }); }, [sec]);
  const [tipo, setTipo] = useState<Modalidad>(inicial?.opciones.modalidad ?? "individual");
  const [cuantosEquipos, setCuantosEquipos] = useState(2);
  const [grupos, setGrupos] = useState<Record<string, string>>(inicial?.opciones.grupos ?? {});
  // Nombre que el anfitrión le pone a cada equipo, pareja o bando (vacío = el de siempre).
  const [nombres, setNombres] = useState<Record<string, string>>(inicial?.opciones.nombres ?? {});
  const [juego, setJuego] = useState(inicial?.juego ?? (modoTablero ? "tablero" : modoFisico ? JUEGOS_FISICO[0]! : "impostor"));
  const [ejes, setEjes] = useState<ValorIntensidad>(inicial?.ejes ?? EJES_INICIALES);
  const adulto = adultoPorEjes(ejes);
  const [rondas, setRondas] = useState(inicial?.rondas ?? 8);
  // Con `inicial`, el instrumento que corresponde a su herramienta o turno.
  const [instrumento, setInstrumento] = useState<string | undefined>(() => (INSTRUMENTOS[inicial?.juego ?? ""] ?? [])
    .find(x => (inicial?.opciones.herramienta && x.herramienta === inicial.opciones.herramienta) || (inicial?.opciones.turno && x.turno === inicial.opciones.turno))?.id);
  const [impostores, setImpostores] = useState(inicial?.opciones.impostor?.cantidad ?? 1);
  // El impostor en la nave (Elías, 24 nov): categoría de la nave, votos a la vista o secretos, revelar al expulsar,
  // pista para el impostor y castigo al bando que pierde. De la vez pasada solo sirven las categorías de la nave.
  const impInicial = inicial?.opciones.impostor;
  const [tema, setTema] = useState<string | null>(typeof impInicial?.tema === "string" && CONTENIDO.temas.some(t => t.id === impInicial.tema && t.soloNave) ? impInicial.tema : null);
  const [votosNave, setVotosNave] = useState<"visibles" | "secretos">(impInicial?.votos === "secretos" ? "secretos" : "visibles");
  const [revelarNave, setRevelarNave] = useState(impInicial?.revelar !== false);
  const [adivinaNave, setAdivinaNave] = useState(impInicial?.adivina !== false);
  const [bufonNave, setBufonNave] = useState(impInicial?.bufon === true);
  const [pistaNave, setPistaNave] = useState(impInicial?.pista === true);
  const [castigoNave, setCastigoNave] = useState(impInicial?.castigo !== false);
  // Aldeanos: decir el papel al salir, votos, papeles especiales y castigo al bando que pierde.
  const aldInicial = inicial?.opciones.aldeanos;
  const [revelarAld, setRevelarAld] = useState(aldInicial?.revelar !== false);
  const [votosAld, setVotosAld] = useState<"visibles" | "secretos">(aldInicial?.votos === "secretos" ? "secretos" : "visibles");
  const [castigoAld, setCastigoAld] = useState(aldInicial?.castigo !== false);
  const [especialesAld, setEspecialesAld] = useState(aldInicial?.especiales !== false);
  const [escenario, setEscenario] = useState<EscenarioId | undefined>(inicial?.opciones.escenario);
  // ¿Quién es más probable?: votos a la vista o secretos (Elías, 27 nov). Sin repetir entre noches: solo cartas nuevas.
  const [votoSecreto, setVotoSecreto] = useState(inicial?.opciones.votoSecreto === true);
  // ¿Qué prefieres?: la minoría bebe algo (Elías, 27 nov, 1B). Apagado de inicio.
  const [minoriaBebe, setMinoriaBebe] = useState(inicial?.opciones.minoriaBebe === true);
  // Comodines de la colección (Elías, 27 nov, Maestro v1.72): el anfitrión decide si se usan. Encendidos de inicio.
  const [comodines, setComodines] = useState(inicial?.opciones.comodines !== false);
  const [soloNuevas, setSoloNuevas] = useState(leerSoloNuevas);
  // Trivia ALV: temas elegidos (al menos uno) y castigo al último lugar.
  const [temas, setTemas] = useState<string[]>(inicial?.opciones.trivia?.temas ?? TEMAS_TRIVIA.map(t => t.id));
  const [castigoTrivia, setCastigoTrivia] = useState(inicial?.opciones.trivia?.castigo === true);
  // ALV Tablero: largo, casillas sociales y minijuegos que pueden salir.
  const tabInicial = limpiarOpcionesTablero(inicial?.opciones.tablero);
  const [largoTab, setLargoTab] = useState<OpcTablero["largo"]>(tabInicial.largo);
  const [socialTab, setSocialTab] = useState(tabInicial.social);
  const [minisTab, setMinisTab] = useState<IdMiniTablero[]>(tabInicial.minijuegos);
  const [deCero, setDeCero] = useState(0);
  // «Revisar mazo» (Elías, 16 dic): cartas que este anfitrión quitó en su aparato.
  const [quitadas, setQuitadas] = useState(leerQuitadas);
  const [revisando, setRevisando] = useState(false);
  // Categoría abierta en «Elige el juego» (null: las tarjetas de categoría). En Físico abre directo la de competencias.
  // ALV FÍSICO (Elías, 27 nov): en ese modo solo salen los juegos físicos (herramientas de complemento).
  // Los juegos de risa (content/risa.ts) solo salen en ALV FÍSICO; ahí se abre la lista de categorías (competir y las dos de risa).
  const cats = useMemo(() => categoriasDe(id => id in MODALIDADES_JUEGO && (modoFisico ? JUEGOS_FISICO.includes(id) : !esRisa(id))), [modoFisico]);
  const catDe = (id: string) => cats.find(c => c.juegos.includes(id))?.id ?? null;
  const [filtro, setFiltro] = useState<string | null>(null);

  // Temporizador por turno (herramienta opcional, 6A.11 C6). null: sin tiempo.
  const [temporizador, setTemporizador] = useState<number | null>(inicial?.opciones.temporizador ?? null);
  const conTemporizador = JUEGOS_CON_TEMPORIZADOR.includes(juego);
  const conComodines = !!defJuego(juego)?.motor && MOTORES_CON_COMODINES.includes(defJuego(juego)!.motor!);
  // «Cómo jugar»: se propone explicar si en este aparato nunca se ha jugado ese juego; el anfitrión puede omitirlo.
  // Pantalla de carga siempre al iniciar (Elías, 24 nov): ya no se elige en el resumen.
  const explicarFinal = true;
  const j = defJuego(juego);
  const instrumentos = INSTRUMENTOS[juego] ?? [];
  const inst = instrumentos.find(i => i.id === instrumento) ?? instrumentos[0];
  const maxImp = maxImpostores(n);
  const conGrupos = tipo === "equipos" || tipo === "sexos" || (tipo === "parejas" && !parejaSola(tipo, n, juego));

  // Al cambiar de tipo, grupos de arranque (el anfitrión los puede cambiar antes de iniciar): equipos alternados;
  // parejas por orden de llegada; ALVersus según el género de cada quien («Prefiero no decirlo» al bando con menos gente).
  useEffect(() => {
    if (tipo === "equipos") setGrupos(g => (ids.every(id => GRUPOS_EQUIPOS.some(x => x.id === g[id])) ? g : repartir(ids, cuantosEquipos)));
    if (tipo === "parejas") setGrupos(g => parejasIniciales(ids, g));
    if (tipo === "sexos" && generos) setGrupos(g => bandosIniciales(ids, generos, g));
  }, [tipo, ids, generos]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (impostores > maxImp) setImpostores(maxImp); }, [maxImp, impostores]);
  // La categoría Adultos solo con Temperatura en Extremo: si baja, se vuelve «Al azar».
  useEffect(() => { if (ejes.temperatura < 3 && tema && CONTENIDO.temas.find(t => t.id === tema)?.adulto) setTema(null); }, [ejes.temperatura, tema]);
  // El juego manda: si no admite el modo elegido, se pasa al primero que sí admite y sirve con quienes están.
  useEffect(() => {
    if (admite(juego, tipo)) return;
    const modos = MODALIDADES_JUEGO[juego] ?? ["individual"];
    setTipo(modos.find(m => !candadoTipo(m, n, juego)) ?? modos[0]!);
  }, [juego]); // eslint-disable-line react-hooks/exhaustive-deps

  const opciones: OpcionesPartida = {
    modalidad: tipo,
    ...(conGrupos ? { grupos: Object.fromEntries(ids.filter(id => grupos[id]).map(id => [id, grupos[id]!])) } : {}),
    ...(conGrupos && Object.values(nombres).some(x => x.trim()) ? { nombres: Object.fromEntries(Object.entries(nombres).filter(([, x]) => x.trim()).map(([g, x]) => [g, x.trim()])) } : {}),
    ...(escenario && !sinEscenario(j) && !(esTablero(j) && !socialTab) ? { escenario } : {}),
    ...(inst?.turno ? { turno: inst.turno } : {}),
    ...(inst?.herramienta ? { herramienta: inst.herramienta } : {}),
    ...(esImpostor(j) ? { impostor: { cantidad: Math.min(impostores, maxImp), tema, nave: true, papeles: true, votos: votosNave, revelar: revelarNave, pista: pistaNave, castigo: castigoNave, adivina: adivinaNave, bufon: bufonNave } } : {}),
    ...(esAldeanos(j) ? { aldeanos: { revelar: revelarAld, votos: votosAld, castigo: castigoAld, especiales: especialesAld } } : {}),
    ...(j?.motor === "trivia" ? { trivia: { temas, castigo: castigoTrivia } } : {}),
    ...(esTablero(j) ? { tablero: { largo: largoTab, social: socialTab, minijuegos: minisTab, ...(local ? { sinControles: true } : {}) } } : {}),
    ...(explicarFinal ? { explicar: true } : {}),
    ...(temporizador && conTemporizador ? { temporizador } : {}),
    ...(votoSecreto && j?.motor === "senalar" ? { votoSecreto: true } : {}),
    ...(minoriaBebe && j?.motor === "votacion" ? { minoriaBebe: true } : {}),
    ...(!comodines && conComodines ? { comodines: false } : {}),
    ejes,
  };
  const config: PartidaConfigurada = { juego, rondas, ejes, opciones };
  // Las rondas que de verdad se juegan: en juegos por turnos en orden se redondean al número de jugadores.
  const rondasReales = armarArranque(miembros, juego, rondas, 1, 1, opciones)?.rondas ?? rondas;
  const mazosJuego = (j?.mazo ?? "").split("+").filter(Boolean);
  // Lo quitado no va en `opciones` (no se guarda con la partida predeterminada): se suma al contar y al comenzar.
  const sinDejar = mascaraQuitadas(mazosJuego, quitadas);
  const conQuitadas: OpcionesPartida = sinDejar ? { ...opciones, quitadas: sinDejar } : opciones;
  const cuenta = useMemo(() => cuentaCartas(miembros, juego, rondas, conQuitadas), [miembros, juego, rondas, JSON.stringify(conQuitadas)]); // eslint-disable-line react-hooks/exhaustive-deps
  const nuevas = useMemo(() => cuentaNuevas(miembros, juego, rondas, conQuitadas, salieronDe(mazosJuego)), [miembros, juego, rondas, JSON.stringify(conQuitadas), deCero]); // eslint-disable-line react-hooks/exhaustive-deps
  const conMazo = !!nuevas && nuevas.total > 0 && !conOpcionesPropias(j);
  const motivo = motivoConfig(config, miembros);
  const gruposOk = !!armarGrupos(conParejas(miembros), opciones, !!j?.soloParejas);

  // Pasos sin nada que elegir se saltan (modo con uno solo, herramientas sin nada, intensidad sin ejes); El impostor
  // no pide modo ni escenario.
  const orden = ordenPasos(juego, conGrupos, !esTablero(j) || socialTab);
  const k = Math.max(0, orden.indexOf(sec));
  // El fondo de la página es la azotea hasta el paso Escenario; desde ahí, el escenario elegido.
  const kEsc = orden.indexOf("escenario");
  const fondoEsc = kEsc >= 0 && k >= kEsc ? escenario ?? null : undefined;
  useEffect(() => { alFondo?.(fondoEsc); }, [fondoEsc, alFondo]);
  // Un escenario que ya no sirve con el juego (o El impostor, que juega en la nave) se quita.
  useEffect(() => { if (escenario && (sinEscenario(j) || candadoEscenario(escenario, j))) setEscenario(undefined); }, [juego]); // eslint-disable-line react-hooks/exhaustive-deps
  const falta = (s: Seccion): string | null => {
    if (s === "tipo") return candadoTipo(tipo, n, juego);
    if (s === "grupos" && tipo === "equipos") {
      if (ids.some(id => !GRUPOS_EQUIPOS.slice(0, cuantosEquipos).some(g => g.id === grupos[id]))) return "Falta acomodar a alguien de la banca";
      if (GRUPOS_EQUIPOS.slice(0, cuantosEquipos).some(g => !ids.some(id => grupos[id] === g.id))) return "Cada equipo necesita al menos una persona";
    }
    if (s === "grupos") return gruposOk ? null : tipo === "sexos" ? (generos ? "Toca Ellas o Ellos en cada quien" : "Acomodando bandos…") : tipo === "parejas" ? "Cada pareja necesita dos" : "Cada equipo necesita gente";
    if (s === "juego") return j ? candadoJuego(j, n) ?? candadoModo(juego, n) : "Elige un juego";
    if (s === "escenario") return candadoEscenario(escenario, j);
    if (s === "intensidad") return faltaNivel(juego, ejes);
    return null;
  };
  const siguiente = () => {
    // Desde el resumen se regresa al resumen, salvo que el tipo nuevo pida armar equipos antes.
    // Si desde el resumen se cambió el juego, se siguen sus pasos (sus opciones, modo, herramientas) antes de volver.
    const cambioJuego = sec === "juego" && juego !== juegoAlEditar.current;
    if (desdeResumen && !(sec === "tipo" && conGrupos) && !cambioJuego) { setDesdeResumen(false); setSec("resumen"); return; }
    if (cambioJuego) setDesdeResumen(false);
    setSec(orden[Math.min(orden.length - 1, k + 1)]!);
  };
  const atras = () => {
    // Dentro de una categoría, «Atrás» regresa a las categorías.
    if (sec === "juego" && filtro) { setFiltro(null); return; }
    if (desdeResumen) { setDesdeResumen(false); setSec("resumen"); return; }
    if (k <= 0) alCancelar?.(); else setSec(orden[k - 1]!);
  };
  const juegoAlEditar = useRef(juego);
  // «Cargar la predeterminada» desde el resumen: pone todo como en la guardada (lo mismo que hace `inicial` al abrir).
  const cargar = (c: PartidaConfigurada) => {
    const o = c.opciones, imp = o.impostor;
    setJuego(c.juego); setEjes(c.ejes ?? EJES_INICIALES); setRondas(c.rondas);
    setTipo(o.modalidad ?? "individual"); setGrupos(o.grupos ?? {}); setNombres(o.nombres ?? {}); setEscenario(o.escenario);
    setInstrumento((INSTRUMENTOS[c.juego] ?? []).find(x => (o.herramienta && x.herramienta === o.herramienta) || (o.turno && x.turno === o.turno))?.id);
    setTemporizador(o.temporizador ?? null);
    setImpostores(imp?.cantidad ?? 1);
    setTema(typeof imp?.tema === "string" && CONTENIDO.temas.some(t => t.id === imp.tema && t.soloNave) ? imp.tema : null);
    setVotosNave(imp?.votos === "secretos" ? "secretos" : "visibles"); setRevelarNave(imp?.revelar !== false);
    setPistaNave(imp?.pista === true); setCastigoNave(imp?.castigo !== false);
    setVotoSecreto(o.votoSecreto === true);
    setMinoriaBebe(o.minoriaBebe === true);
    setComodines(o.comodines !== false);
    const ald = o.aldeanos;
    setRevelarAld(ald?.revelar !== false); setVotosAld(ald?.votos === "secretos" ? "secretos" : "visibles");
    setCastigoAld(ald?.castigo !== false); setEspecialesAld(ald?.especiales !== false);
    setTemas(o.trivia?.temas ?? TEMAS_TRIVIA.map(t => t.id)); setCastigoTrivia(o.trivia?.castigo === true);
    const tab = limpiarOpcionesTablero(o.tablero);
    setLargoTab(tab.largo); setSocialTab(tab.social); setMinisTab(tab.minijuegos);
  };
  const editar = (s: Seccion) => { juegoAlEditar.current = juego; if (s === "juego") setFiltro(catDe(juego)); setDesdeResumen(true); setSec(s); };
  // Elegir y seguir (Elías, 24 nov): en pasos de una sola elección, tocar la tarjeta avanza sola tras una pausa corta.
  const [avanzar, setAvanzar] = useState(0);
  const avanzado = useRef(0); // cada toque avanza una sola vez (aunque el efecto se vuelva a correr)
  useEffect(() => {
    if (!avanzar || avanzar === avanzado.current) return;
    avanzado.current = avanzar;
    const t = setTimeout(() => { if (!falta(sec)) siguiente(); }, 260);
    return () => clearTimeout(t);
  }, [avanzar]); // eslint-disable-line react-hooks/exhaustive-deps
  const color = (id: string) => colorJugador(ids.indexOf(id));
  // Pasos donde tocar ya elige y sigue: no llevan botón «Siguiente».
  const soloTocar = sec === "escenario" || sec === "juego" || (sec === "tipo" && !conOpcionesPropias(j));

  const TITULO: Record<Seccion, string> = {
    tipo: conOpcionesPropias(j) ? "Opciones del juego" : "Modo de juego", grupos: tipo === "sexos" ? "Ellas y ellos" : tipo === "parejas" ? "Arma las parejas" : "Arma los equipos", juego: cats.find(c => c.id === filtro)?.nombre ?? "Elige el juego",
    intensidad: "Intensidad", opciones: "Herramientas", escenario: "¿Dónde juegan?", resumen: "¡Todo listo!",
  };

  let contenido: ReactNode;
  if (sec === "tipo" && esTablero(j)) {
    contenido = <OpcionesTablero jugadores={n} largo={largoTab} alLargo={setLargoTab} social={socialTab} alSocial={setSocialTab} minijuegos={minisTab} alMinijuegos={setMinisTab} local={local} />;
  } else if (sec === "tipo" && esAldeanos(j)) {
    contenido = <OpcionesAldeanos jugadores={n} drunk={ejes.drunk} revelar={revelarAld} alRevelar={setRevelarAld} votos={votosAld} alVotos={setVotosAld}
      especiales={especialesAld} alEspeciales={setEspecialesAld} castigo={castigoAld} alCastigo={setCastigoAld} />;
  } else if (sec === "tipo" && esImpostor(j)) {
    // El impostor solo se juega individual (Maestro 6A.12): aquí van sus opciones y la categoría con imagen (Elías, 24 nov).
    contenido = <OpcionesNave jugadores={n} maxImpostores={maxImp} adulto={ejes.temperatura === 3} drunk={ejes.drunk} impostores={impostores} alImpostores={setImpostores}
      tema={tema} alTema={setTema} votos={votosNave} alVotos={setVotosNave} revelar={revelarNave} alRevelar={setRevelarNave}
      pista={pistaNave} alPista={setPistaNave} castigo={castigoNave} alCastigo={setCastigoNave} adivina={adivinaNave} alAdivina={setAdivinaNave} bufon={bufonNave} alBufon={setBufonNave} />;
  } else if (sec === "tipo") {
    // Solo los modos que admite el juego elegido (Maestro 6A.12). Tocar uno elige y sigue.
    contenido = (
      <div className="cfg-tipos" role="radiogroup" aria-label="Modo de juego">
        {MODALIDADES.filter(m => admite(juego, m.id)).map((m, i) => <CartaTipo key={m.id} id={m.id} indice={i} nombre={m.nombre} texto={m.gana} elegida={tipo === m.id} bloqueada={candadoTipo(m.id, n, juego)}
          onClick={() => { setTipo(m.id); setAvanzar(x => x + 1); }} />)}
      </div>
    );
  } else if (sec === "grupos") {
    // Banca y placas con arrastre (Elías, 24 nov): equipos, parejas o bandos, con nombre editable por grupo.
    contenido = <ArmarEquipos tipo={tipo as "equipos" | "parejas" | "sexos"} miembros={miembros} grupos={grupos} alGrupos={setGrupos}
      cuantos={cuantosEquipos} alCuantos={x => { setCuantosEquipos(x); setGrupos(repartir(ids, x)); }} nombres={nombres} alNombres={setNombres} color={color} />;
  } else if (sec === "juego") {
    // Categorías y vitrinas giratorias (Elías, 24 nov). Con candado los juegos que no sirven con quienes están o en el escenario.
    const categoria = cats.find(c => c.id === filtro);
    contenido = categoria
      ? <Vitrinas categoria={categoria} elegido={juego} candado={d => candadoJuego(d, n) ?? candadoModo(d.id, n)}
          alElegir={id => { if (id !== juego) { setJuego(id); setInstrumento(undefined); } setAvanzar(x => x + 1); }} />
      : <Categorias categorias={cats} actual={cats.find(c => c.juegos.includes(juego))?.id} alElegir={setFiltro} />;
  } else if (sec === "intensidad") {
    contenido = <SeccionIntensidad juego={juego} valor={ejes} alCambiar={setEjes} cuenta={cuenta} sinCastigo={!(j?.motor === "trivia" ? castigoTrivia : esAldeanos(j) ? castigoAld : castigoNave)} />;
  } else if (sec === "opciones") {
    contenido = (
      <div className={"cfg-opciones" + (j?.motor === "trivia" ? " cfg-trivia" : "")}>
        <div className="cfg-opciones-arte" style={{ "--tc": colorDe(juego) } as CSSProperties}>
          <ArteJuego id={juego} className="cfg-opciones-img" />
          <span className="cfg-cinta dsp ol">{j?.nombre}</span>
        </div>
        <div className="a-pila cfg-opciones-lado">
          {conOpcionesPropias(j) ? <>
            {conTemporizador && <section className="a-pila"><span className="cfg-sub dsp ol"><ArteCfg nombre="herr-tiempo" className="cfg-sub-ico" />Temporizador</span>
              <div className="a-fila a-envuelve">{[null, 20, 30, 60, 90].map(x => (
                <button key={x ?? 0} type="button" className={"cfg-tiempo" + (temporizador === x ? " on" : "")} aria-pressed={temporizador === x} onClick={() => setTemporizador(x)}>{x ? `${x} s` : "Sin tiempo"}</button>
              ))}</div>
              <p className="a-nota">{esAldeanos(j)
                ? (temporizador ? `Cada discusión dura ${temporizador} s; al acabarse se abre la votación.` : "Sin tiempo: el anfitrión abre la votación cuando quiera.")
                : temporizador ? `Cada turno dura ${temporizador} s; si se acaba, el turno pasa al siguiente.` : "Sin tiempo por turno: si alguien tarda, el anfitrión decide esperar o seguir."}</p>
            </section>}
          </> : <>
            {j?.motor === "fisico" && RISA[j.id] ? <section className="a-pila"><span className="cfg-sub dsp ol">Lo que necesitan</span>
              <ul className="a-nota">{RISA[j.id]!.material.map(m => <li key={m}>{m}</li>)}</ul>
              <p className="a-nota">El cronómetro ({RISA[j.id]!.segundos} s), {RISA[j.id]!.etiqueta.toLowerCase()} y castigo salen en la pantalla. Tú das los puntos.</p>
            </section> : j?.motor === "fisico" ? <section className="a-pila"><span className="cfg-sub dsp ol">Herramientas en tu celular</span>
              <div className="cfg-temas grandes">
                {HERRAMIENTAS_FISICO_CFG.map(x => (
                  <div key={x.id} className="cfg-tema">
                    <ArteCfg nombre={x.icono} className="cfg-tema-ico" />
                    <span><b className="dsp">{x.nombre}</b><small>{x.detalle}</small></span>
                  </div>
                ))}
              </div>
              <p className="a-nota">Durante la partida tú das o quitas puntos y usas estas herramientas cuando quieras; todos ven lo que sale.</p>
            </section> : instrumentos.length > 0 && <section className="a-pila"><span className="cfg-sub dsp ol">¿Con qué se juega?</span>
              <div className="cfg-temas grandes">
                {instrumentos.map(x => (
                  <button key={x.id} type="button" className={"cfg-tema" + (inst?.id === x.id ? " on" : "")} aria-pressed={inst?.id === x.id} onClick={() => setInstrumento(x.id)}>
                    <ArteCfg nombre={`herr-${x.id}`} className="cfg-tema-ico" />
                    <span><b className="dsp">{x.nombre}</b><small>{x.detalle}</small></span>
                  </button>
                ))}
              </div>
            </section>}
            {conTemporizador && <section className="a-pila"><span className="cfg-sub dsp ol"><ArteCfg nombre="herr-tiempo" className="cfg-sub-ico" />Temporizador</span>
              <div className="a-fila a-envuelve">{[null, 20, 30, 60, 90].map(x => (
                <button key={x ?? 0} type="button" className={"cfg-tiempo" + (temporizador === x ? " on" : "")} aria-pressed={temporizador === x} onClick={() => setTemporizador(x)}>{x ? `${x} s` : "Sin tiempo"}</button>
              ))}</div>
              <p className="a-nota">{temporizador ? `Cada turno dura ${temporizador} s; si se acaba, el turno pasa al siguiente.` : "Sin tiempo por turno: si alguien tarda, el anfitrión decide esperar o seguir."}</p>
            </section>}
            {j?.motor === "trivia" && <section className="a-pila"><span className="cfg-sub dsp ol">Temas · {temas.length === TEMAS_TRIVIA.length ? "todos" : `${temas.length} de ${TEMAS_TRIVIA.length}`}</span>
              <div className="a-fila a-envuelve cfg-temas">{TEMAS_TRIVIA.map(t => {
                const on = temas.includes(t.id);
                return <button key={t.id} type="button" className={"cfg-tiempo" + (on ? " on" : "")} aria-pressed={on}
                  onClick={() => setTemas(xs => (xs.includes(t.id) ? (xs.length > 1 ? xs.filter(x => x !== t.id) : xs) : [...xs, t.id]))}>{t.emoji} {t.nombre}</button>;
              })}</div>
            </section>}
            {j?.motor === "trivia" && <section className="a-pila"><span className="cfg-sub dsp ol">Último lugar</span>
              <div className="a-fila a-envuelve">{([[false, "Sin castigo"], [true, "Con castigo"]] as const).map(([x, t]) => (
                <button key={t} type="button" className={"cfg-tiempo" + (castigoTrivia === x ? " on" : "")} aria-pressed={castigoTrivia === x} onClick={() => setCastigoTrivia(x)}>{t}</button>
              ))}</div>
              <p className="a-nota">{castigoTrivia ? "Cumple un castigo según el Voltaje." : "15 s por pregunta; en un solo teléfono, sin reloj."}</p>
            </section>}
            {j?.motor === "senalar" && <section className="a-pila"><span className="cfg-sub dsp ol">Votos</span>
              <div className="a-fila a-envuelve">{([[false, "A la vista"], [true, "Secretos"]] as const).map(([x, t]) => (
                <button key={t} type="button" className={"cfg-tiempo" + (votoSecreto === x ? " on" : "")} aria-pressed={votoSecreto === x} onClick={() => setVotoSecreto(x)}>{t}</button>
              ))}</div>
              <p className="a-nota">{votoSecreto ? "Al revelar solo se ve cuántos votos tuvo cada quien. Nadie sabe por quién votaste." : "Al revelar se ve quién votó por quién."}</p>
            </section>}
            {conComodines && <section className="a-pila"><span className="cfg-sub dsp ol">Comodines</span>
              <div className="a-fila a-envuelve">{([[true, "Se pueden usar"], [false, "Sin comodines"]] as const).map(([x, t]) => (
                <button key={t} type="button" className={"cfg-tiempo" + (comodines === x ? " on" : "")} aria-pressed={comodines === x} onClick={() => setComodines(x)}>{t}</button>
              ))}</div>
              <p className="a-nota">{comodines ? "Cada quien puede usar los comodines de su colección que sirven en este juego, uno por turno. Si no tiene, puede comprarlo ahí mismo." : "En esta partida nadie usa comodines."}</p>
            </section>}
            {j?.motor === "votacion" && <section className="a-pila"><span className="cfg-sub dsp ol">La minoría</span>
              <div className="a-fila a-envuelve">{([[false, "Sin castigo"], [true, "Bebe algo"]] as const).map(([x, t]) => (
                <button key={t} type="button" className={"cfg-tiempo" + (minoriaBebe === x ? " on" : "")} aria-pressed={minoriaBebe === x} onClick={() => setMinoriaBebe(x)}>{t}</button>
              ))}</div>
              <p className="a-nota">{minoriaBebe ? "Quien quede en la minoría bebe algo: lo que quiera, agua vale. No da puntos." : "La minoría no tiene castigo."}</p>
            </section>}
            {conMazo && <section className="a-pila"><span className="cfg-sub dsp ol">Cartas</span>
              <div className="a-fila a-envuelve">{([[true, "Solo cartas nuevas"], [false, "Todas"]] as const).map(([x, t]) => (
                <button key={t} type="button" className={"cfg-tiempo" + (soloNuevas === x ? " on" : "")} aria-pressed={soloNuevas === x} onClick={() => { setSoloNuevas(x); guardarSoloNuevas(x); }}>{t}</button>
              ))}</div>
              <p className="a-nota">{nuevas!.nuevas} de {nuevas!.total} cartas no han salido en este aparato{soloNuevas ? ". Salen primero; cuando se acaben, vuelven las demás." : "."}</p>
              {nuevas!.nuevas < nuevas!.total && <button type="button" className="cfg-tiempo" onClick={() => void (async () => {
                if (!(await confirmar({ titulo: "¿Empezar el mazo de cero?", texto: `Las cartas de ${j?.nombre ?? "este juego"} vuelven a contar como nuevas en este aparato.`, si: "Empezar de cero" }))) return;
                olvidarMazos(nuevas!.mazos); setDeCero(x => x + 1);
              })()}>Empezar el mazo de cero</button>}
            </section>}
            <section className="a-pila"><span className="cfg-sub dsp ol">{j?.motor === "trivia" ? "Preguntas" : j?.motor === "verdadera" ? "Datos" : j?.motor === "mejor" ? "Preguntas" : "Rondas"}</span><div className="a-fila a-envuelve">{[5, 8, 12].map(x => (
              <button key={x} type="button" className={"cp-num dsp ol" + (rondas === x ? " on" : "")} aria-pressed={rondas === x} onClick={() => setRondas(x)}>{x}</button>
            ))}</div></section>
          </>}
        </div>
      </div>
    );
  } else if (sec === "escenario") {
    contenido = (
      <div className="cfg-escs">
        <CartaEscenario id="ciudad" nombre="Ciudad ALV" texto="Sin escenario: cartas de cualquier lugar." emoji="🌃" color="#5fb4ff" elegida={!escenario} onClick={() => { setEscenario(undefined); setAvanzar(x => x + 1); }} />
        {ESCENARIOS.filter(e => e.activo && (!e.adulto || adulto)).map(e => (
          // El juego ya está elegido: los escenarios donde no se juega salen con candado y la razón.
          <CartaEscenario key={e.id} id={e.id} nombre={e.nombre} texto={e.ambientacion} emoji={e.emoji} color={e.color} elegida={escenario === e.id}
            bloqueada={candadoEscenario(e.id, j)} onClick={() => { setEscenario(e.id); setAvanzar(x => x + 1); }} />
        ))}
      </div>
    );
  } else {
    // Resumen estilo «panel de vidrio» (Elías, 25 nov): el juego grande a la izquierda; a la derecha nivel, opciones
    // (y modo y escenario en los juegos que los usan) y abajo los jugadores con «Editar jugadores».
    const m = MODALIDADES.find(x => x.id === tipo)!;
    const esc = ESCENARIOS.find(e => e.id === escenario);
    const sinCastigoJuego = (esImpostor(j) && !castigoNave) || (esAldeanos(j) && !castigoAld) || (j?.motor === "trivia" && !castigoTrivia);
    const usa = esTablero(j) && !socialTab ? [] : ejesDeJuego(juego).filter(e => !(sinCastigoJuego && e === "voltaje"));
    const pap = resumenPapeles(n, especialesAld);
    const chicas = [
      // ALV Tablero «Sin lo social»: sin nivel (no hay verdades ni retos).
      ...(esTablero(j) && !socialTab ? [] : [
      <Casilla key="nivel" titulo="Nivel" valor={usa.map(x => NIVELES_EJE[x][ejes[x]]).join(" · ") || "Sin nivel"}
          detalle={(ejes.drunk ? "Drunk encendido" : "Drunk apagado") + (cuenta && usa.length && !conOpcionesPropias(j) ? ` · ${[usa.includes("temperatura") ? `${cuenta.preguntas} preguntas` : "", usa.includes("voltaje") ? `${cuenta.retos} retos` : ""].filter(Boolean).join(" y ")}` : "")}
          ico={usa.length === 2
            ? <span className="rz-doble"><ArteCfg nombre={`termometro-${ejes.temperatura}`} alterno={arteHub("xp")} /><ArteCfg nombre={`voltimetro-${ejes.voltaje}`} alterno={arteHub("xp")} /></span>
            : <ArteCfg nombre={usa[0] === "voltaje" ? `voltimetro-${ejes.voltaje}` : `termometro-${ejes.temperatura}`} alterno={arteHub("xp")} />}
          alTocar={() => editar("intensidad")} />]),
      esTablero(j) ? <Casilla key="opc" titulo="Opciones" valor={`~${minutosTablero(n, largoTab)} min`}
        detalle={`${NOMBRE_LARGO[largoTab]} · ${rondasTablero(n, largoTab)} rondas · ${socialTab ? "con lo social" : "sin lo social"} · ${local ? "Para el reloj" : `${minisTab.length} ${minisTab.length === 1 ? "minijuego" : "minijuegos"}`}`}
        ico={<ArteCfg nombre="sec-herramienta" alterno={arteHub("ajustes")} />} alTocar={() => editar("tipo")} />
      : j?.motor === "trivia" ? <Casilla key="opc" titulo="Temas" valor={temas.length === TEMAS_TRIVIA.length ? "Todos" : `${temas.length} ${temas.length === 1 ? "tema" : "temas"}`}
        detalle={castigoTrivia ? "Con castigo" : `${rondas} preguntas`} ico={<ArteCfg nombre="herr-cartas" alterno={arteHub("ajustes")} />} alTocar={() => editar("opciones")} />
      : j?.motor === "mejor" ? <Casilla key="opc" titulo="Preguntas" valor="Todos los temas" detalle={`${rondas} preguntas`} ico={<ArteCfg nombre="herr-cartas" alterno={arteHub("ajustes")} />} alTocar={() => editar("opciones")} />
      : j?.motor === "verdadera" ? <Casilla key="opc" titulo="Datos" valor="Todos los temas" detalle={`${rondas} datos`} ico={<ArteCfg nombre="herr-cartas" alterno={arteHub("ajustes")} />} alTocar={() => editar("opciones")} />
      : <Casilla key="opc" titulo={conOpcionesPropias(j) ? "Opciones" : "Herramienta"} valor={esAldeanos(j) ? `${pap.asesinos} ${pap.asesinos === 1 ? "asesino" : "asesinos"}` : esImpostor(j) ? `${Math.min(impostores, maxImp)} ${Math.min(impostores, maxImp) === 1 ? "impostor" : "impostores"}` : inst?.nombre ?? "—"}
        detalle={esAldeanos(j) ? `${pap.papeles.length ? pap.papeles.join(", ") : "Solo asesinos y aldeanos"} · votos ${votosAld === "visibles" ? "a la vista" : "secretos"}${revelarAld ? "" : " · sin revelar"}${castigoAld ? " · con castigo" : ""}` : esImpostor(j) ? `${nombreCategoria(tema)} · votos ${votosNave === "visibles" ? "a la vista" : "secretos"}${revelarNave ? "" : " · sin revelar"}${pistaNave ? " · con pista" : ""}${castigoNave ? " · con castigo" : ""}` : `${rondasReales} rondas${temporizador && conTemporizador ? ` · ⏱ ${temporizador} s` : ""}${votoSecreto && j?.motor === "senalar" ? " · votos secretos" : ""}${minoriaBebe && j?.motor === "votacion" ? " · la minoría bebe" : ""}${conComodines && !comodines ? " · sin comodines" : ""}${conMazo && soloNuevas ? " · cartas nuevas" : ""}`}
        ico={<ArteCfg nombre={conOpcionesPropias(j) ? "sec-herramienta" : `herr-${inst?.id ?? "cartas"}`} alterno={arteHub("ajustes")} />} alTocar={() => editar(conOpcionesPropias(j) ? "tipo" : "opciones")} />,
      // Herramientas de El impostor (Elías, 25 nov): se ve aunque no se use el temporizador.
      ...(conOpcionesPropias(j) && conTemporizador ? [
        <Casilla key="herr" titulo="Herramientas" valor={temporizador ? `${temporizador} s ${esAldeanos(j) ? "por discusión" : "por turno"}` : "Sin temporizador"}
          detalle={esAldeanos(j) ? (temporizador ? "Al acabarse se abre la votación" : "El anfitrión abre la votación") : temporizador ? "Si se acaba, el turno pasa al siguiente" : "Cada quien se toma su tiempo"}
          ico={<ArteCfg nombre="herr-tiempo" alterno={arteHub("ajustes")} />} alTocar={() => editar("opciones")} />,
      ] : []),
      // ALV Tablero: el escenario cuenta solo con lo social (filtra las verdades y los retos por lugar).
      ...(esTablero(j) && socialTab ? [<Casilla key="esc" titulo="Escenario" valor={esc ? esc.nombre : "Ciudad ALV"} detalle={esc ? esc.ambientacion : "Sin escenario"} img={ARTE_ESCENARIOS[escenario ?? "ciudad"] ? srcArte(ARTE_ESCENARIOS[escenario ?? "ciudad"]!) : undefined} alTocar={() => editar("escenario")} />] : []),
      ...(conOpcionesPropias(j) ? [] : [
        <Casilla key="modo" titulo="Modo" valor={m.nombre} detalle={conGrupos ? (gruposOk ? "Equipos listos" : "Falta armar equipos") : m.gana} img={srcArte(ARTE_TIPOS[tipo])} alTocar={() => editar("tipo")} />,
        ...(j?.motor === "trivia" || j?.motor === "verdadera" || j?.motor === "mejor" ? [] : [<Casilla key="esc" titulo="Escenario" valor={esc ? esc.nombre : "Ciudad ALV"} detalle={esc ? esc.ambientacion : "Sin escenario"} img={ARTE_ESCENARIOS[escenario ?? "ciudad"] ? srcArte(ARTE_ESCENARIOS[escenario ?? "ciudad"]!) : undefined} alTocar={() => editar("escenario")} />]),
      ]),
    ];
    contenido = (
      <div className="rz">
        <h2 className="rz-titulo dsp"><span>¡Todo listo!</span><small> – Configuración del juego</small></h2>
        <div className="rz-panel">
          <div className={"rz-col" + (conMazo && j?.motor !== "trivia" && j?.motor !== "verdadera" && j?.motor !== "mejor" ? " con-mazo" : "")}>
            <Casilla titulo="Juego" valor={j?.nombre ?? "—"} detalle={j ? `${gente(j)} jugadores` : undefined} arte={<ArteJuego id={juego} />} alTocar={() => editar("juego")} grande />
            {conMazo && j?.motor !== "trivia" && j?.motor !== "verdadera" && j?.motor !== "mejor" && <button type="button" className="rz-editar rz-mazo dsp" onClick={() => setRevisando(true)}>Revisar mazo · {nuevas!.total} cartas</button>}
          </div>
          <div className="rz-lado">
            <div className={"rz-chicas n" + chicas.length}>{chicas}</div>
            <div className={"cfg-casilla rz-gente" + (miembros.length > 8 ? " muchos" : "")}>
              <span className="cfg-casilla-t dsp">Jugadores<span className="rz-act"> activos</span></span>
              <ul className="rz-burbujas" aria-label={`${n} jugadores`}>{miembros.map(x => <li key={x.id} style={varsColor(color(x.id))}><MedallonJugador id={x.id} figura={x.figura} estrella={ids.indexOf(x.id) + 1} tamano="var(--rz-b)" /><span className="rz-nom">{x.nombre}</span></li>)}</ul>
              {alCancelar && <button type="button" className="rz-editar dsp" onClick={alCancelar}>Editar jugadores</button>}
            </div>
          </div>
        </div>
        {motivo && <p className="a-error rz-motivo" role="alert">{motivo}</p>}
      </div>
    );
  }

  // Configuración en vivo para los demás (Elías, 24 nov): lo mismo que se ve aquí, ya en texto.
  const escNombre = escenario ? ESCENARIOS.find(e => e.id === escenario)?.nombre ?? "" : "Ciudad ALV";
  const vivo: EstadoConfig = {
    quien: nombreAnfitrion ?? "", paso: TITULO[sec], escenario: escenario ?? null, escenarioNombre: escNombre, juego, juegoNombre: j?.nombre ?? "",
    modo: MODALIDADES.find(m => m.id === tipo)?.nombre ?? "",
    grupos: conGrupos ? gruposDe(tipo as "equipos" | "parejas" | "sexos", n, cuantosEquipos).map(g => ({
      nombre: nombres[g.id]?.trim() || (tipo === "parejas" ? miembros.filter(m => grupos[m.id] === g.id).map(m => m.nombre).join(" y ") || g.nombre : g.nombre),
      jugadores: miembros.filter(m => grupos[m.id] === g.id).map(m => m.nombre) })) : [],
    herramienta: esAldeanos(j) ? `${resumenPapeles(n, especialesAld).asesinos} ${resumenPapeles(n, especialesAld).asesinos === 1 ? "asesino" : "asesinos"}` : esImpostor(j) ? `${Math.min(impostores, maxImp)} ${Math.min(impostores, maxImp) === 1 ? "impostor" : "impostores"}` : inst?.nombre ?? "",
    nivel: ejesDeJuego(juego).map(x => NIVELES_EJE[x][ejes[x]]).join(" · ") + (ejes.drunk ? " · Drunk" : ""),
  };
  const claveVivo = JSON.stringify(vivo);
  useEffect(() => { alEstadoVivo?.(vivo); }, [claveVivo]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="cfg">
      <header className="cfg-cab">
        <div className="cfg-cab-fila">
          <button type="button" className="pf-atras cfg-volver" onClick={atras} aria-label={desdeResumen ? "Volver al resumen" : k <= 0 ? "Volver a la sala" : "Atrás"}><span aria-hidden="true">◀</span>{desdeResumen ? "Resumen" : "Atrás"}</button>
          {alEntregarCopas && k === 0 && !desdeResumen && <button type="button" className="cfg-copas" onClick={alEntregarCopas} aria-label="Entregar copas"><ArteCfg nombre="copas" alterno={arteHub("icono-ranking")} className="cfg-copas-ico" /><span className="cfg-copas-txt">Entregar copas</span></button>}
          {cabExtra}
          <RecursosAzotea monedas={r.monedas} puntos={r.puntos} />
        </div>
        <div className="cfg-cab-titulo" hidden={sec === "resumen"}>
          <h2 className="pf-tit cfg-titulo" key={sec}><span><ArteCfg nombre={`sec-${sec === "grupos" ? "equipos" : sec === "opciones" ? "herramienta" : sec}`} alterno={ICONO_SECCION[sec]} className="cfg-tit-ico" /><span className="cfg-tit-txt">{TITULO[sec]}</span></span></h2>
          <ol className="cfg-avance" aria-label={`Paso ${k + 1} de ${orden.length}`}>{orden.map((s, x) => <li key={s} className={x === k ? "on" : x < k ? "hecho" : ""} />)}</ol>
        </div>
      </header>
      <div className="cfg-cuerpo" ref={cuerpo} key={sec}>{contenido}</div>
      {revisando && <RevisarMazo cartas={cartasDelMazo(miembros, juego, rondas, opciones)} quitadas={quitadas}
        alCambiar={q => { setQuitadas(q); guardarQuitadas(q); }} alCerrar={() => setRevisando(false)} />}
      <footer className="cfg-pie">
        {sec === "tipo" && !conOpcionesPropias(j) && <p className="cfg-pie-info" aria-live="polite"><b className="dsp">{MODALIDADES.find(x => x.id === tipo)!.nombre}:</b> {MODALIDADES.find(x => x.id === tipo)!.gana}</p>}
        {sec === "resumen" && predeterminada && (
          // Partida predeterminada (solo administrador): cargarla si hay otra, guardarla o quitarla.
          <div className="cfg-pred rz-pred">
            {mismaPartida(config, predeterminada.actual)
              ? <><span className="cfg-pred-txt"><ArteCfg nombre="sec-resumen" alterno={LOBBY("ico-listo")} className="cfg-pred-ico" />Es tu partida predeterminada</span>
                <button type="button" className="cfg-pred-btn" disabled={predeterminada.guardando} onClick={predeterminada.alQuitar}>Quitar</button></>
              : <>{predeterminada.actual
                  ? <span className="cfg-pred-txt"><span className="rz-alt">Alternativas:</span>
                    <button type="button" className="rz-cargar" onClick={() => cargar(predeterminada.actual!)}>Cargar la predeterminada<i aria-hidden="true">▾</i></button></span>
                  : <span className="cfg-pred-txt">Sin partida predeterminada</span>}
                <button type="button" className="cfg-pred-btn on" disabled={predeterminada.guardando || !!motivo} onClick={() => predeterminada.alGuardar(config)}>{predeterminada.guardando ? "Guardando…" : "Guardar como predeterminada"}</button></>}
          </div>
        )}
        {sec === "resumen"
          ? <BotonPie principal texto={iniciando ? "Iniciando…" : "¡Comenzar!"} sub={motivo ?? `${j?.nombre ?? ""} · ${n} jugadores`} desactivado={!!motivo || !!iniciando} onClick={() => { marcarJugado(juego); alIniciar(conMazo ? { ...config, opciones: { ...conQuitadas, ...(soloNuevas && mascaraSalieron() ? { yaSalieron: mascaraSalieron() } : {}) } } : config); }} />
          : soloTocar ? null // tocar la tarjeta ya elige y sigue
          : <BotonPie listo={desdeResumen} texto={desdeResumen ? "Listo" : "Siguiente"} sub={falta(sec) ?? undefined} desactivado={!!falta(sec)} onClick={siguiente} />}
      </footer>
    </div>
  );
}

/** Una casilla del resumen: se toca para cambiar esa parte. */

function Casilla({ titulo, valor, detalle, img, arte, ico, grande, alTocar }: { titulo: string; valor: string; detalle?: string; img?: string; arte?: ReactNode; ico?: ReactNode; /** La del juego: grande, a la izquierda. */ grande?: boolean; alTocar: () => void }) {
  return (
    <button type="button" className={"cfg-casilla" + (grande ? " rz-juego" : "")} onClick={alTocar} aria-label={`${titulo}: ${valor}. Cambiar`}>
      <span className="cfg-casilla-t dsp">{titulo}</span>
      <span className="cfg-casilla-img">{img ? <img decoding="async" src={img} alt="" draggable={false} /> : arte ?? <span className="cfg-casilla-ico" aria-hidden="true">{ico}</span>}</span>
      <b className="dsp ol">{valor}</b>
      {detalle && <small>{detalle}</small>}
      <span className="cfg-cambiar">Cambiar</span>
    </button>
  );
}

/** Botón del pie: vidrio para avanzar, dorado para iniciar. `sub` dice qué falta. */
function BotonPie({ texto, sub, principal, listo, desactivado, onClick }: { texto: string; sub?: string; principal?: boolean; listo?: boolean; desactivado?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={"cfg-sig" + (principal ? " principal" : listo ? " listo" : "")} disabled={desactivado} onClick={onClick}>
      <span className="cfg-sig-txt"><b>{texto}</b>{sub && <small>{sub}</small>}</span>
      <span className="cfg-sig-flecha" aria-hidden="true">▶</span>
    </button>
  );
}


/**
 * #/configurar/código: el anfitrión configura y arranca la partida de su sala; al iniciar vuelve a la sala.
 * Los demás ven que el anfitrión está configurando. Si ya hay una partida en curso, regresa a la sala.
 */
export function PaginaConfigurar({ codigo }: { codigo: string }) {
  const ses = useSesion();
  const s = useSala(codigo, ses.uid);
  const [iniciando, setIniciando] = useState(false);
  const [fondoEsc, setFondoEsc] = useState<EscenarioId | null | undefined>(undefined);
  const momento = useMomentoAzotea();
  const az = escenarioActual();
  const soyAnfitrion = !!s.sala && s.sala.anfitrionId === ses.uid;
  const [generos, setGeneros] = useState<Record<string, Genero> | undefined>(undefined);
  // Modo por el que se entró (Modos de juego lo deja en la pestaña). En Físico, la predeterminada no se usa si es de otro juego.
  const [modoFisico] = useState(() => { try { return sessionStorage.getItem("alv-modo") === "fisico"; } catch { return false; } });
  const [modoTablero] = useState(() => { try { return sessionStorage.getItem("alv-modo") === "tablero"; } catch { return false; } });
  // Partida predeterminada (solo administrador): se lee antes de abrir el configurador.
  const esAdmin = usePuedeAbrir(ses.uid);
  // «Repetir la última partida»: lo recordado de esta sala (se lee una vez; debe ir antes de los return de abajo).
  const [ultima] = useState(() => leerUltima(codigo));
  const [pred, setPred] = useState<PartidaConfigurada | null | undefined>(undefined);
  const [guardandoPred, setGuardandoPred] = useState(false);
  // Dónde se juega (Elías, 24 nov): presencia de la Pantalla para el botón «cast», y la configuración en vivo para los demás.
  const salaLocal = esLocal(s.sala?.id);
  const pantalla = usePantalla(s.sala, false, !!s.sala && !salaLocal);
  const [vivo, setVivo] = useState<EstadoConfig | null>(null);
  useTransmitirConfig(soyAnfitrion && !salaLocal ? s.sala?.id : undefined, vivo);
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => { if (vivo) setPred(p => (p === undefined ? null : p)); }, 4000);
    void leerPartidaPredeterminada().then(p => { if (vivo) setPred(p); });
    return () => { vivo = false; clearTimeout(t); };
  }, [ses.uid]);
  const salaId = s.sala?.id, cuantos = s.miembros.length;
  // Se vuelve a leer si entra o sale alguien (para ALVersus).
  // En Local los personajes viven en el teléfono: su género sale de ahí, no de la nube.
  useEffect(() => {
    if (!salaId || !soyAnfitrion || !s.sala) return;
    if (esLocal(salaId)) setGeneros(modoLocal.generos(s.sala) as Record<string, Genero>);
    else void generosSala(salaId).then(setGeneros);
  }, [salaId, soyAnfitrion, cuantos]); // eslint-disable-line react-hooks/exhaustive-deps
  const enCurso = !!s.partida && !s.partida.terminada;
  useEffect(() => { if (enCurso && !iniciando) { marcarArranque(codigo); ir("sala", codigo); } }, [enCurso, iniciando, codigo]);
  // Mientras abre, el mismo fondo de la azotea que la página (nunca la ciudad vieja del marco común).
  const fondoAz = <div className="cfg-fondo"><EscenarioFondo ambiente={az.ambientes[momento]} momento={momento} velo={az.velo} /></div>;
  if (s.error) return <Marco clase={`az pf cfg-pagina a-centro m-${momento}`} fondo={fondoAz}><Vacio titulo="No se pudo abrir" texto={s.error}><Boton color="amarillo" texto="Volver" icono="back" onClick={() => ir("jugar")} /></Vacio></Marco>;
  // El anfitrión espera la predeterminada y a los jugadores: con ellos se decide si abre en el resumen o en el paso 1.
  if (!s.sala || (soyAnfitrion && (pred === undefined || s.miembros.length === 0))) return <Marco clase={`az pf cfg-pagina a-centro m-${momento}`} fondo={fondoAz}><p className="a-suave a-pulso cfg-abriendo" role="status">Preparando la partida…</p></Marco>;
  const sala = s.sala;
  // Si la predeterminada no sirve con quienes están (faltan jugadores, número par…), se abre en el paso 1 con ella marcada.
  // Lo recordado solo sirve si es del modo por el que se entró (Físico: sus juegos; ALV Tablero: el tablero).
  const delModo = (juego: string) => (modoTablero ? juego === "tablero" : !modoFisico || JUEGOS_FISICO.includes(juego));
  const predSirve = !!pred && !motivoConfig(pred, s.miembros) && delModo(pred.juego);
  // «Repetir la última partida»: si ya se jugó una en esta sala, el configurador abre en su resumen (basta «¡Comenzar!»).
  const ultimaSirve = !!ultima && !motivoConfig(ultima, s.miembros) && delModo(ultima.juego);
  const guardarPred = async (c: PartidaConfigurada | null) => {
    setGuardandoPred(true);
    const err = await guardarPartidaPredeterminada(c);
    setGuardandoPred(false);
    if (err) { aviso(err); return; }
    setPred(c); sonar("exito");
    aviso(c ? "Partida predeterminada guardada." : "Partida predeterminada quitada.");
  };
  const iniciar = async (c: PartidaConfigurada) => {
    setIniciando(true);
    const ok = await iniciarPartida(sala, s.miembros, c.juego, c.rondas, intensidadVieja(c.ejes), c.opciones);
    setIniciando(false);
    if (!ok) { aviso("No se pudo iniciar. Intenta otra vez."); return; }
    sonar("exito");
    guardarUltima(c, codigo);
    marcarArranque(codigo);
    ir("sala", codigo);
  };
  // Fin de la noche: se suman todos los juegos terminados y la ceremonia sale en la Pantalla y en cada celular.
  const copas = async () => {
    if (!(await confirmar({ titulo: "¿Entregar las copas?", texto: "Se suman los puntos de todos los juegos de la noche y se anuncian los ganadores.", si: "Entregar copas" }))) return;
    setIniciando(true);
    const ok = await entregarCopas(sala, s.miembros);
    setIniciando(false);
    if (!ok) { aviso("No se pudieron entregar las copas. Intenta otra vez."); return; }
    sonar("exito");
    ir("sala", codigo);
  };
  return (
    <Marco clase={`az pf cfg-pagina m-${momento}`} fondo={<div className="cfg-fondo">{fondoEsc !== undefined
      ? <FondoEscenario escenario={fondoEsc} />
      : <EscenarioFondo ambiente={az.ambientes[momento]} momento={momento} velo={az.velo} />}</div>}>
      {soyAnfitrion
        ? <ConfigurarPartida miembros={s.miembros} generos={generos} alEstadoVivo={setVivo} nombreAnfitrion={ses.nombre}
          cabExtra={!salaLocal ? <>
            <button type="button" className="cfg-cambiar-modo" onClick={() => ir("modos", codigo)} title="Cambiar de modo sin salir del lobby">Cambiar modo</button>
            <BotonCast sala={sala} pantalla={pantalla} className="cfg-cast" />
          </> : undefined} inicial={ultimaSirve ? ultima : pred && delModo(pred.juego) ? pred : undefined} abrirEnResumen={ultimaSirve || predSirve}
          modoFisico={modoFisico} modoTablero={modoTablero} local={salaLocal}
          predeterminada={esAdmin ? { actual: pred ?? null, guardando: guardandoPred, alGuardar: c => void guardarPred(c), alQuitar: () => void guardarPred(null) } : undefined} iniciando={iniciando} alIniciar={c => void iniciar(c)} alCancelar={() => ir("sala", codigo)} alEntregarCopas={() => void copas()} alFondo={setFondoEsc} />
        : <Vacio titulo="El anfitrión está configurando" texto="En cuanto toque «Iniciar», empieza la partida."><Boton color="amarillo" texto="Volver a la sala" icono="back" onClick={() => ir("sala", codigo)} /></Vacio>}
    </Marco>
  );
}
