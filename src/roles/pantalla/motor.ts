// El motor de la sala. Es el ÚNICO archivo fuera de src/engine que llama a `aplicar` (Maestro §22.1).
// Corre en el aparato que hace de Pantalla: la TV o laptop, o el celular del anfitrión si juegan sin pantalla.
// Lee las acciones guardadas en orden, las aplica y publica la vista pública y lo privado de cada celular.
// Si el aparato se recarga, repite arranque + acciones y queda igual (las acciones repetidas no cuentan dos veces).
// La lógica pura (reconstruir, aAccion, paraPublicar, reloj lógico) vive en engine/nucleo.ts, sin React ni navegador,
// para poder correrla también en el servidor. Aquí quedan los timers, la hora del aparato y el enlace con la base.
import { useEffect, useRef } from "react";
import { conVerdadReto, etapaVR, herramientaDe, juegoParaGuardar, puedeSortear, resultados, segundosTurno, type EstadoPartida } from "../../engine/partida";
import { datosDeRepeticion, datosPorJugador } from "../../engine/estadisticas";
import { armarArranque, ESPERA_MS, idAutoRevelar, idTiempo, paraPublicar, reconstruir, relojLogico, SUSPENSO_MS } from "../../engine/nucleo";
import { conCartasNuevas } from "../../servicios/tienda";
import { enlace, esLocal, modoLocal, type Miembro, type PartidaPub, type SalaV } from "../../servicios/enlace";
import { filasBot } from "../../engine/bot";
import { crearAzar } from "../../engine/azar";
import { sostenidos } from "../../servicios/aparato";
import type { OpcionesPartida } from "../../engine/types";
import { calcularCopas, esResultado } from "../../engine/copas";
import { esCpu } from "../../servicios/invitados";
import { vistaPublica } from "../../engine/vistas";
import { FOCO_MS, GIRA_MS } from "../../pantallas/mesaEstado";

/** Al abrir la ronda, la pantalla gira la herramienta y enfoca a quien le toca: ese rato no cuenta en el reloj. */
function presentaMs(e: EstadoPartida): number {
  if (e.fase !== "contestando" || !e.turnoDe || e.vr?.eleccion || Object.keys(e.respuestas).length || e.motor === "rol-secreto" || e.motor === "aldeanos" || e.motor === "tablero") return 0;
  return FOCO_MS + (e.motor === "botella" || e.motor === "ruleta" || puedeSortear(e) && herramientaDe(e) !== "orden" ? GIRA_MS : 0);
}

export { aAccion, conParejas, ESPERA_MS, paraPublicar, reconstruir, SUSPENSO_MS, type Arranque } from "../../engine/nucleo";
const nuevoId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).replace(/[^a-zA-Z0-9-]/g, "").slice(0, 40);

export function hayEsperaHumana(fase: EstadoPartida["fase"], pausada: boolean, esperados: readonly string[], contestaron: readonly string[], listos: boolean, botsAdicionales: readonly string[] = []): boolean {
  const bots = new Set(botsAdicionales);
  const pendientes = esperados.filter(id => !bots.has(id) && !contestaron.includes(id));
  return fase === "contestando" && !pausada && !listos && esperados.some(id => !bots.has(id) && contestaron.includes(id)) && pendientes.length > 0;
}

/**
 * El anfitrión arranca una partida: crea la fila y guarda el arranque como primera acción (solo la lee quien tiene el control).
 * `op`: lo que eligió en el configurador (tipo de partida, escenario, instrumento y opciones del juego).
 */
export async function iniciarPartida(sala: SalaV, miembros: Miembro[], juego: string, rondas: number, intensidad: 1 | 2 | 3 | 4, op: OpcionesPartida = {}): Promise<boolean> {
  // Trivia: si un teléfono juega por varios (Local o personajes que sostiene el anfitrión), no hay reloj ni punto por rapidez.
  if (op.trivia && (esLocal(sala.id) || sostenidos.de(sala.id).some(id => miembros.some(m => m.id === id)))) op = { ...op, trivia: { ...op.trivia, sinRapidez: true } };
  // El impostor siempre se juega sentados a la mesa; antes, sin pasar por su configurador, salía la versión sencilla.
  if (juego === "impostor" && !op.impostor) op = { ...op, impostor: { cantidad: 1, tema: null, nave: true, papeles: true, votos: "visibles" } };
  if (conCartasNuevas()) op = { ...op, cartasNuevas: true };
  const arranque = armarArranque(miembros, juego, rondas, intensidad, 1 + Math.floor(Math.random() * 2000000000), op);
  if (!arranque) return false;
  const id = await enlace.crearPartida(sala, juego);
  if (!id) return false;
  return enlace.enviar(id, `arranque-${id}`.slice(0, 60), "control", { que: "arranque", ...arranque });
}

/** Comodines ya devueltos desde este aparato (el servidor además solo devuelve una vez cada uno). */
const devueltos = new Set<string>();

/**
 * Corre el motor mientras `activo`. `tic` cambia con cada aviso del servidor: ahí se leen y aplican las acciones nuevas.
 * `alTerminar` avisa una vez por partida (para refrescar la XP).
 */
export function useMotor(sala: SalaV | null, partida: PartidaPub | null, activo: boolean, tic: number, alTerminar?: () => void) {
  const ref = useRef<{ id: string; publicada: number; reloj: { clave: string; fin: number } | null; espera: { clave: string; fin: number } | null; turno?: { clave: string; fin: number; extra?: number; total?: number } | null; pausaDesde?: number; cerrada: boolean; suspenso?: ReturnType<typeof setTimeout>; tiempo?: ReturnType<typeof setTimeout>; bot?: ReturnType<typeof setTimeout>; control?: string | null }>({ id: "", publicada: 0, reloj: null, espera: null, cerrada: false });
  const ocupado = useRef(false), repetir = useRef(false);
  useEffect(() => {
    if (!activo || !sala || !partida || partida.terminada) return;
    const paso = async () => {
      if (ocupado.current) { repetir.current = true; return; }
      ocupado.current = true;
      try {
        const m = ref.current;
        if (m.id !== partida.id) { clearTimeout(m.suspenso); clearTimeout(m.tiempo); ref.current = { id: partida.id, publicada: 0, reloj: null, espera: null, cerrada: false }; }
        const yo = ref.current;
        const filas = await enlace.acciones(partida.id);
        const e = reconstruir(filas, sala.anfitrionId);
        if (!e || yo.cerrada) return;
        // Comodín de la colección que el motor no aceptó (llegó tarde, ya no era su turno…): el servidor lo devuelve una vez.
        for (const f of filas) if (f.tipo === "comodin" && !e.accionesVistas.includes(f.id) && !devueltos.has(f.id)) { devueltos.add(f.id); void enlace.devolverComodin(f.id); }
        const reloj = relojLogico(e);
        const botsCpu = esLocal(sala.id) ? [...modoLocal.bots(sala), ...e.cfg.jugadores.map(j => j.id).filter(esCpu)] : e.cfg.jugadores.map(j => j.id).filter(esCpu);
        const vp = vistaPublica(e);
        const hayEspera = hayEsperaHumana(e.fase, !!e.pausada, vp.esperados, vp.contestaron, reloj.listos, botsCpu);
        const { claveReloj, conReloj, listos, claveEspera, claveTurno } = reloj;
        // Relevo del anfitrión: al cambiar quién lleva la partida, sus relojes empiezan de nuevo (los de este aparato pueden ser viejos).
        if (yo.control !== undefined && yo.control !== (e.control ?? null)) { yo.reloj = null; yo.turno = null; yo.espera = null; yo.pausaDesde = undefined; }
        yo.control = e.control ?? null;
        // Pausa: los relojes se congelan. Al reanudar, su fin se recorre lo que duró la pausa (antes el turno empezaba de cero
        // y el reloj de la ronda seguía corriendo; auditoría 27 nov).
        if (e.pausada) yo.pausaDesde ??= Date.now();
        else if (yo.pausaDesde !== undefined) {
          const d = Date.now() - yo.pausaDesde;
          yo.pausaDesde = undefined;
          for (const r of [yo.reloj, yo.turno, yo.espera]) if (r) r.fin += d;
        }
        // Temporizador por turno: cuando cambia el turno se rearma; al vencer se manda «tiempo» (el mismo id en cada aparato).
        if (!claveTurno) { if (!e.pausada) yo.turno = null; }
        else if (yo.turno?.clave !== claveTurno) { yo.turno = { clave: claveTurno, fin: Date.now() + segundosTurno(e) * 1000 + presentaMs(e), extra: e.efectos?.extra ?? 0, total: segundosTurno(e) }; yo.publicada = 0; }
        // Prórroga (comodín): el turno que corre suma los segundos nuevos.
        else if ((e.efectos?.extra ?? 0) > (yo.turno.extra ?? 0)) { const d = (e.efectos?.extra ?? 0) - (yo.turno.extra ?? 0); yo.turno.fin += d * 1000; yo.turno.total = (yo.turno.total ?? 0) + d; yo.turno.extra = e.efectos?.extra ?? 0; yo.publicada = 0; }
        clearTimeout(yo.tiempo);
        if (yo.turno && !e.pausada) { const t = yo.turno; yo.tiempo = setTimeout(() => { void enlace.enviar(partida.id, idTiempo(partida.id, t.clave), "control", { que: "tiempo" }); }, Math.max(0, t.fin - Date.now())); }
        if (conReloj && yo.reloj?.clave !== claveReloj) { yo.reloj = { clave: claveReloj, fin: Date.now() + e.segundos! * 1000 + presentaMs(e) }; yo.publicada = 0; }
        // P-03: ya contestó alguien pero no todos. Desde ese momento corren 20 s; pasados, el celular del anfitrión ofrece esperar o seguir sin el ausente.
        if (!hayEspera) yo.espera = null;
        else if (yo.espera?.clave !== claveEspera) yo.espera = { clave: claveEspera, fin: Date.now() + ESPERA_MS };
        // Solo lo que este aparato no ha publicado (o lo que falló). No se compara con `partida.version`: dentro de una
        // repetición la `partida` de este cierre es vieja y, con el respaldo Local (sin pausas entre avisos), publicaba sin fin
        // y congelaba la pantalla al iniciar (Elías, 24 nov).
        if (e.version > yo.publicada) {
          const { publico, privados } = paraPublicar(e, e.fase === "contestando" ? yo.reloj?.fin ?? null : null, yo.espera?.fin ?? null, yo.turno?.fin ?? null, yo.turno?.total);
          if (await enlace.publicar(partida.id, e.version, publico, privados)) yo.publicada = e.version;
        }
        // Todos contestaron: 2 s de suspenso y la revelación sale sola (decisión 1 de §21.4).
        clearTimeout(yo.suspenso);
        if (listos) yo.suspenso = setTimeout(() => { void enlace.enviar(partida.id, idAutoRevelar(partida.id, e), "control", { que: "revelar" }); }, SUSPENSO_MS);
        // Jugadores de prueba (Local): contestan solos, de uno en uno y con una pausa corta para que se vea correr el juego.
        // Cada respuesta avisa a la sala y este mismo paso vuelve a correr con la siguiente.
        clearTimeout(yo.bot);
        // Mientras sale «cómo jugar» (y la presentación) esperan a «¡Iniciar!»: si contestaran, la pantalla se cerraría sola.
        if (e.fase !== "terminada" && !(e.cfg.explicar && !e.comenzada)) {
          const bots = esLocal(sala.id) ? [...modoLocal.bots(sala), ...e.cfg.jugadores.map(j => j.id).filter(esCpu)] : e.cfg.jugadores.map(j => j.id).filter(esCpu);
          // Marca de prueba: con `localStorage["alv-bots-empate"] = "1"` los falsos fuerzan un empate en la votación del día (para ver la segunda vuelta).
          const empate = (() => { try { return localStorage.getItem("alv-bots-empate") === "1"; } catch { return false; } })();
          const [fila] = bots.length ? filasBot(e, bots, crearAzar(Math.floor(Math.random() * 2000000000)), { empate }) : [];
          if (fila) yo.bot = setTimeout(() => {
            const id = `bot-${e.version}-${fila.jugador}`.slice(0, 60);
            if (esLocal(sala.id)) void modoLocal.enviarComo(partida.id, fila.jugador, id, fila.tipo, fila.datos);
            else if (fila.tipo === "contestar" || fila.tipo === "carta" || fila.tipo === "pista") void enlace.enviar(partida.id, id, "control", { que: "por", jugador: fila.jugador, tipo: fila.tipo, datos: fila.datos });
          }, (presentaMs(e) || (conVerdadReto(e) && etapaVR(e) === "calificar" ? 6000 : 500)) + Math.random() * 600); // primero gira la botella y se lee la carta
        }
        if (e.fase === "terminada") {
          yo.cerrada = true;
          const datos = datosPorJugador(e), rep = datosDeRepeticion(filas, sala.anfitrionId);
          for (const [j, x] of Object.entries(rep)) datos[j] = { ...datos[j], ...x };
          await enlace.terminar(partida.id, juegoParaGuardar(e), e.cfg.jugadores.length, resultados(e).map(r => ({
            jugador: r.jugador, rondas: r.rondas, retos: r.retos, lugar: r.lugar, puntos: r.puntos, ...(datos[r.jugador] ? { datos: { ...datos[r.jugador] } } : {}),
          })));
          alTerminar?.();
        }
      } finally {
        ocupado.current = false;
        if (repetir.current) { repetir.current = false; void paso(); }
      }
    };
    void paso();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, sala?.id, partida?.id, partida?.terminada, tic]);
  useEffect(() => () => { clearTimeout(ref.current.suspenso); clearTimeout(ref.current.tiempo); clearTimeout(ref.current.bot); }, []);
}

/** Manda una acción de control (solo sirve si la cuenta tiene el control). */
export const control = (partida: string, que: string, extra: Record<string, unknown> = {}) => enlace.enviar(partida, nuevoId(), "control", { que, ...extra });
/** Manda una acción de jugador. */
export const jugada = (partida: string, tipo: "contestar" | "carta" | "pista", datos: Record<string, unknown>) => enlace.enviar(partida, nuevoId(), tipo, datos);

/**
 * Copas de la noche (Maestro 6A.11 C2): suma lo público de todos los juegos terminados de la sala y publica la ceremonia
 * como una partida especial «copas» que ven la Pantalla y todos los celulares. La entrega el anfitrión antes de cerrar.
 */
export async function entregarCopas(sala: SalaV, miembros: Miembro[]): Promise<boolean> {
  const copas = calcularCopas(((await enlace.historial(sala)) as unknown[]).filter(esResultado));
  const id = await enlace.crearPartida(sala, "copas");
  if (!id) return false;
  const jugadores = miembros.map(m => ({ id: m.id, nombre: m.nombre }));
  // Con la forma de una vista pública ya revelada, para que la sala y la Pantalla la dibujen como cualquier partida.
  const estado = {
    version: 1, juegoId: "copas", motor: "copas", ronda: 1, totalRondas: 1, fase: "revelada", jugadores,
    puntos: Object.fromEntries(jugadores.map(j => [j.id, copas.totales[j.id] ?? 0])),
    contestaron: [], esperados: [], cartasEnMano: {}, pistas: {}, xpReto: {}, ausentes: [], esperas: 0, pausada: false, copas,
  };
  await enlace.publicar(id, 1, estado, {});
  // 040: los ganadores quedan guardados y la partida «copas» se termina.
  await enlace.guardarCopas(id, {
    individual: copas.individual.map(l => ({ id: l.id, lugar: l.lugar, puntos: l.puntos })),
    ...(copas.parejas ? { parejas: copas.parejas.map(g => ({ nombre: g.nombre, jugadores: g.jugadores, puntos: g.puntos })) } : {}),
    ...(copas.equipos ? { equipos: copas.equipos.map(g => ({ nombre: g.nombre, jugadores: g.jugadores, puntos: g.puntos })) } : {}),
    ...(copas.alversus ? { alversus: copas.alversus.map(g => ({ nombre: g.nombre, jugadores: g.jugadores, puntos: g.puntos })) } : {}),
  });
  return true;
}
