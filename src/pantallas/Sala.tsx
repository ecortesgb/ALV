// La sala en el celular (#/sala/código): espera, partida y resultados, en un solo lugar.
// El papel es del aparato: aquí siempre se juega. A quien tiene el control le sale además la barra del anfitrión.
// Sin pantalla (modo mesa), el celular del anfitrión también corre el motor y se queda encendido.
import { objetivosLargos } from "../engine/nucleo";
import { Ico } from "../ds/Ico";
import { useAvisoDeTurno, useCuentaAtras } from "../app/sonidosPartida";
import { AnfitrionCaido, EsperandoA } from "../juegos/general/espera";
import { useEffect, useMemo, useRef, useState } from "react";
import { Chip, Escaner, Panel, Reloj } from "../ds";
import { ir } from "../app/rutas";
import { refrescarSesion, useSesion } from "../app/sesion";
import type { PerfilGuardado } from "../servicios/perfiles";
import { abrirCambio, cambiarA } from "../app/cambioPerfil";
import { sonar } from "../app/sonido";
import { EscuchaParty } from "./party/CargaParty";
import { borrarVuelta, guardarVuelta } from "../app/volverJuego";
import { useAlControl } from "./party/alControl";
import { ControlesTablero, useRegresoMinijuego } from "../juegos/tablero/anfitrion";
import { enlace, esLocal, modoLocal, type SalaV } from "../servicios/enlace";
import type { FiguraV2 } from "../content/personaje";
import type { ColorJugador } from "../app/colorJugador";
import { FichaJugador } from "./lobby/Ficha";
import { AvisoCuarto } from "./lobby/Cuarto";
import { BotonMando } from "./azotea/Mando";
import { FondoPartida } from "../foro/FondoPartida";
import { ComoJugar, tocaExplicar } from "../juegos/general/ComoJugar";
import { anfitrionCaido, desconectados } from "../app/presencia";
import { useAnfitrionAusente } from "../app/latido";
import { sinMusica, useMusicaPartida } from "../app/musica";
import { elegirRelevo } from "../app/relevo";
import { conCartaTapada, manoRisa } from "../juegos/fisico/manoRisa";
import { latidosEnSala } from "../servicios/difusion";
import type { PresenciaPantalla } from "../servicios/tiempoReal";
import { sostenidos } from "../servicios/aparato";
import { hayNube } from "../servicios/cliente";
import { HerramientaCelular, type MiVista } from "../juegos/general/celular";
import { SelectorComodines } from "../juegos/general/SelectorComodines";
import { vistaDeJuego } from "../juegos/tablero/logica";
import { DonEnVivo } from "../juegos/navidad/DonEnVivo";
import { esPublico, marcador, nombreJuego, quedan, ultimaOportunidad, type Publico } from "../juegos/general/texto";
import { control, entregarCopas, jugada, useMotor } from "../roles/pantalla/motor";
import { AnuncioDiscusion, PapelNave, useAnuncioDiscusion } from "../juegos/impostor/papelNave";
import { DURA_EXPULSION } from "../juegos/impostor/nave";
import { AnuncioNoche, PapelAldeano, useAnuncioNoche } from "../juegos/aldeanos/papel";
import { letreroAldea } from "../juegos/aldeanos/logica";
import type { PrivadoAldeano } from "../engine/aldeanos";
import { esFinalDeJuego } from "../juegos/general/Copas";
import { arrancando, quitarArranque, useSala } from "../roles/sala";
import { Marco, aviso, confirmar } from "./comun";
import { colorDe, varsColor } from "../app/colorJugador";
import { apodoDe } from "../app/figura3d";
import { Lobby } from "./lobby/Lobby";
import { useColoresSala } from "./lobby/colores";
import { BotonCast } from "./lobby/Cast";
import { BotonCompleta, BotonTele } from "./lobby/BotonesPantalla";
import { BotonChatSala } from "./chat/BotonesChat";
import { EsperaGiro } from "../juegos/general/Mano";
import { conTurnoTv } from "./mesaEstado";
import { conEstudioRisa, soloEnPantalla } from "../juegos/navidad/EstudioRisa";
import { risaDeVista } from "../juegos/fisico/risa";
import { MesaJuego } from "./MesaJuego";
import { useGestosSala } from "../servicios/gestosSala";
import { calificar, esCalificable, leerCalificadas, marcarSubidas, pendientesDeSubir } from "../app/cartasCalificadas";
import { votarCarta } from "../servicios/votosCarta";
import { VotoCarta } from "../juegos/general/VotoCarta";
import { anotarCarta } from "../app/cartasSalieron";
import { claveJeopardy } from "../engine/navidad/jeopardy";
import { AccionesALaVista } from "./lobby/AccionesALaVista";
import { nivelEnSala, useNivelesSala } from "../servicios/aros";
import { MedallonNivel } from "./medallon/MedallonNivel";
import { esTele } from "../app/tele";
import { puedeEmpezar } from "../app/anfitrion";
import { soloMira } from "../app/conduzco";
import { activarPantalla, alcanceEn, anotarSala, olvidarSala, ponerVe, sirveDePantalla, usePantallaMando } from "../app/pantallaMando";
import { necesitaCelular } from "../app/necesitaCelular";
import { conBotones, type Respuesta } from "../juegos/general/contestaMando";
import { ponerForma, useForma } from "../app/forma";
import { quitarPase } from "../app/puerta";
import { useMandoDeSala } from "../servicios/mandoSala";
import { PanelAdmin } from "./PanelAdmin";
import { MandoCelular, MandoEspera } from "./mando/MandoCelular";
import { hayPantalla, olvidarMando, recordarMando, useSalaRecordada, useVerAqui, verAqui } from "./mando/vista";
import { esperaPantalla } from "../app/pantallaMia";
import { usePublicarNiveles } from "./medallon/nivelesPantalla";
import { esCpu, esInvitado } from "../servicios/invitados";

const listaDe = (x: unknown): string[] => (Array.isArray(x) ? x as string[] : []);

/** Mantiene la pantalla encendida mientras `activo` (la Pantalla y el celular que hace de Pantalla). */
export function useDespierta(activo: boolean) {
  useEffect(() => {
    if (!activo || !("wakeLock" in navigator)) return;
    let cerrojo: WakeLockSentinel | null = null, vivo = true;
    const pedir = () => { void navigator.wakeLock.request("screen").then(c => { if (vivo) cerrojo = c; else void c.release(); }).catch(() => { /* el navegador no lo permitió */ }); };
    pedir();
    const f = () => { if (document.visibilityState === "visible") pedir(); };
    document.addEventListener("visibilitychange", f);
    return () => { vivo = false; document.removeEventListener("visibilitychange", f); void cerrojo?.release(); };
  }, [activo]);
}

/** ¿Está conectada la Pantalla de la sala? `soyPantalla`: este aparato es la Pantalla y se anota. Sin `activo` o sin servidor: «desconocida». */
export function usePantalla(sala: SalaV | null, soyPantalla: boolean, activo: boolean, relevo = false): PresenciaPantalla {
  const [p, setP] = useState<PresenciaPantalla>("desconocida");
  useEffect(() => {
    setP("desconocida");
    if (!activo || !sala) return;
    return enlace.vigilarPantalla(sala, soyPantalla, setP, relevo);
  }, [sala?.id, soyPantalla, activo, relevo]); // eslint-disable-line react-hooks/exhaustive-deps
  return p;
}

/** Atributo `inert` (React 18 no lo conoce): quita el foco y los toques a todo lo de dentro. */
const inerte = (si: boolean): Record<string, string> => (si ? { inert: "" } : {});

/** Segundos que quedan, actualizados 4 veces por segundo solo si hay reloj. */
export function useQuedan(v: Publico | null): number {
  const [, set] = useState(0);
  const hay = !!v?.reloj && v.fase === "contestando" && !v.pausada;
  // En pausa se queda el último valor (antes marcaba 0 mientras estaba en pausa).
  const ultimo = useRef(0);
  useEffect(() => { if (!hay) return; const t = setInterval(() => set(x => x + 1), 250); return () => clearInterval(t); }, [hay]);
  if (v && hay) ultimo.current = quedan(v);
  else if (!v?.pausada) ultimo.current = 0;
  return ultimo.current;
}

/** P-03: true cuando ya pasó `fin` (marca de tiempo). Un solo temporizador, sin intervalos. */
export function useVencida(fin: number | null | undefined): boolean {
  const [, set] = useState(0);
  useEffect(() => {
    if (!fin) return;
    const t = setTimeout(() => set(x => x + 1), Math.max(0, fin - Date.now()) + 20);
    return () => clearTimeout(t);
  }, [fin]);
  return !!fin && Date.now() >= fin;
}

export function Conexion({ red }: { red: string }) {
  if (red === "vivo") return null;
  return <span className="a-red" role="status">{red === "respaldo" ? "Reconectando…" : "Conectando…"}</span>;
}

function XpReto({ v, alDar, cerrar }: { v: Publico; alDar: (jugador: string, xp: number) => void; cerrar: () => void }) {
  const [quien, setQuien] = useState(v.jugadores[0]?.id ?? "");
  return (
    <div className="a-velo" onClick={cerrar}>
      <Panel className="a-dialogo a-pila" como="section"><div onClick={e => e.stopPropagation()} className="a-pila">
        <span className="dsp ol a-t2">XP por reto en vivo</span>
        <div className="a-fila a-envuelve">{v.jugadores.map(j => <Chip key={j.id} texto={j.nombre} seleccionado={quien === j.id} onClick={() => setQuien(j.id)} />)}</div>
        <div className="a-fila a-envuelve">{[10, 25, 50, 100].map(x => <button key={x} type="button" className="d-btn k-grn a-chico" onClick={() => { alDar(quien, x); cerrar(); }}><span className="dsp">+{x}</span></button>)}</div>
        <button type="button" className="a-plano" onClick={cerrar}>Cancelar</button>
      </div></Panel>
    </div>
  );
}

export function Sala({ codigo, alPantalla }: { codigo: string; /** Este aparato es la pantalla de todos: al empezar la partida se pasa a la vista de TV. */ alPantalla?: () => void }) {
  const ses = useSesion();
  const s = useSala(codigo, ses.uid);
  // Colores del lobby (anfitrión P1 rojo; los demás por entrada y género) y los miembros en orden de lugares.
  const ordenados = useColoresSala(s.sala, s.miembros);
  // Gestos de la figura (rueda de gestos): los ve toda la sala y la TV.
  useGestosSala(s.sala?.id, alPantalla ? "" /* la pantalla solo oye: los gestos salen del celular */ : ses.uid, s.miembros);
  const soyAnfitrion = !!s.sala && s.sala.anfitrionId === ses.uid;
  // Modo Local: un solo teléfono. Juega quien lo tiene en la mano (`enMano`); vacío = el anfitrión.
  const local = esLocal(s.sala?.id);
  const [enMano, setEnMano] = useState("");
  // En línea (Elías, 27 nov): el celular del anfitrión juega por los personajes rápidos que creó, salvo los que ya entraron en
  // su propio celular (su celular late por un canal; el del anfitrión lo oye). Los demás de la sala juegan cada quien en el suyo.
  const [enSuCelular, setEnSuCelular] = useState<string[]>([]);
  const salaId = s.sala?.id;
  // Nivel y aro de cada quien (072; sin ella, solo el mío) para los medallones nuevos.
  const niveles = useNivelesSala(local ? null : salaId ?? null, s.miembros.filter(m => !m.invitado).map(m => m.id));
  const nivelDe = useMemo(() => (id: string) => nivelEnSala(niveles, id, ses.uid, ses.nivel), [niveles, ses.uid, ses.nivel]);
  usePublicarNiveles(nivelDe); // todas las burbujas y fichas de la partida toman de aquí su aro y su medalla
  // Celulares como mandos (24 dic): la computadora del anfitrión es la pantalla; los celulares la oyen y la manejan.
  const deCompu = useMemo(sirveDePantalla, []), soyPantalla = !!alPantalla;
  const mandoSala = useMandoDeSala(!local && !deCompu && !soyPantalla ? salaId : undefined, ses.uid), aviso1 = mandoSala.pantalla;
  const aqui = useVerAqui(), formaMia = useForma(), recordada = useSalaRecordada(), eraMando = !deCompu && !soyPantalla && !local && recordada?.codigo === codigo.toUpperCase();
  useEffect(() => { if (mandoSala.fin) olvidarMando(); }, [mandoSala.fin]);
  const [tardaPantalla, setTardaPantalla] = useState(false), sinAviso = eraMando && !aviso1;
  useEffect(() => { setTardaPantalla(false); if (!sinAviso) return; const t = setTimeout(() => setTardaPantalla(true), 20_000); return () => clearTimeout(t); }, [sinAviso]);
  // Empieza un minijuego: este celular pasa a su control, que es el mismo mando.
  const alControl = useAlControl({ salaId: local || soyPantalla ? undefined : salaId, mando: (!!aviso1 || eraMando) && !aqui, listo: s.miembros.some(m => m.id === ses.uid), soyAnfitrion, nombre: ses.nombre, figura: s.miembros.find(m => m.id === ses.uid)?.figura });
  useEffect(() => { hayPantalla(!!aviso1); if (aviso1 && salaId) recordarMando({ id: salaId, codigo }); return () => hayPantalla(false); }, [!!aviso1]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.sala && soyAnfitrion && !local && deCompu) { anotarSala({ id: s.sala.id, codigo: s.sala.codigo, anfitrion: ses.uid }); if (esTele()) activarPantalla(true); } }, [s.sala?.id, soyAnfitrion, local, deCompu]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.cerrada && salaId) { olvidarSala(salaId); olvidarMando(); borrarVuelta(); if (soyPantalla) { quitarPase(); ir("inicio"); } } }, [s.cerrada, salaId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Quién se ha oído alguna vez en esta sala: quien ya se oyó y calla se cayó (aviso al anfitrión).
  const [oidos, setOidos] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => { setOidos(new Set()); }, [salaId]);
  useEffect(() => { if (enSuCelular.some(id => !oidos.has(id))) setOidos(new Set([...oidos, ...enSuCelular])); }, [enSuCelular]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!salaId || local || !ses.uid) return;
    // Todos laten y todos oyen: el anfitrión sabe quién se cayó y los demás saben si se cayó él.
    return latidosEnSala(salaId, ses.uid, true, ids => setEnSuCelular(prev => (prev.join() === ids.join() ? prev : ids)));
  }, [salaId, local, ses.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  // Lobby: el invitado sabe si el anfitrión no está (lobby que se quedó abierto de otro día). Se le da un momento para oírse.
  const anfitrionAusente = useAnfitrionAusente(!!s.sala && !local && !soyAnfitrion && s.red === "vivo", !!s.sala && enSuCelular.includes(s.sala.anfitrionId), salaId);
  const aquiJuegan = !local && s.sala && s.sala.anfitrionId === ses.uid
    ? [...sostenidos.de(s.sala.id).filter(id => s.miembros.some(m => m.id === id) && !enSuCelular.includes(id)), ...s.miembros.filter(m => m.invitado && esInvitado(m.id) && !esCpu(m.id)).map(m => m.id)] : [];
  // «Compartido»: este celular juega por varios (Local, o el anfitrión con personajes que juegan aquí).
  const compartido = local || aquiJuegan.length > 0;
  // Los jugadores de prueba (Local) contestan solos: el teléfono nunca se les pasa.
  const esBot = (id: string) => esCpu(id) || !!s.miembros.find(m => m.id === id)?.bot;
  const enAparato = (id: string) => (local && !esBot(id)) || id === s.sala?.anfitrionId || aquiJuegan.includes(id);
  const pasarA = (id: string) => { if (local) modoLocal.pasarA(id); else sostenidos.pasarA(id); };
  // Local: la pantalla de carga se ve una vez por partida, antes de pasar el teléfono.
  const [cargaVista, setCargaVista] = useState("");
  // Local, El impostor en la nave: quiénes ya vieron su palabra antes de la primera vuelta (Elías, 24 nov).
  // «Ya la vi» nunca va al motor; se guarda en la sesión del navegador para que una recarga no repita la ronda.
  const [vistos, setVistos] = useState<{ pid: string; ids: string[] }>({ pid: "", ids: [] });
  const v = s.partida && !s.partida.terminada && esPublico(s.partida.estado) ? s.partida.estado : null;
  // ALV Tablero con un juego en curso: `vj` es la vista de ese juego; sin él, la misma `v`.
  const vj = v && vistaDeJuego(v);
  // Sin repetir entre noches: el aparato del anfitrión (donde se configura) anota cada carta que sale en la mesa.
  const cartaMesa = soyAnfitrion ? vj?.carta?.id : undefined;
  useEffect(() => { anotarCarta(cartaMesa); }, [cartaMesa]);
  // El Jeopardy también: cada pregunta que se abre no vuelve a salir hasta que se acaben las demás.
  const jp = soyAnfitrion && v?.navidad?.juego === "jeopardy" ? v.navidad : null, abierta = jp?.etapa.e === "pregunta" ? claveJeopardy(jp.casillas[jp.etapa.casilla]?.id ?? "") : undefined;
  useEffect(() => { anotarCarta(abierta); }, [abierta]);
  // Calificar cartas (Elías, 16 dic): 👍/👎 del anfitrión a la carta de la mesa; se recuerda en este aparato y se ve en «Revisar mazo».
  const [calificadas, setCalificadas] = useState(leerCalificadas);
  const votoCarta = esCalificable(cartaMesa) ? calificadas.get(cartaMesa) : undefined;
  // En línea, con sesión: lo que este aparato ya había calificado se sube una sola vez a la nube, sin bloquear nada.
  useEffect(() => {
    if (!salaId || local || !ses.uid) return;
    const pendientes = pendientesDeSubir(leerCalificadas());
    if (!pendientes.length) return;
    void (async () => {
      for (const p of pendientes) if (!(await votarCarta(p.carta, p.voto))) return;
      marcarSubidas();
    })();
  }, [salaId, local, ses.uid]);
  const final = s.partida?.terminada && esPublico(s.partida.estado) ? s.partida.estado : null;
  // El impostor en la nave, papeles en la mesa (Elías, 24 nov): «Ya lo vi» se marca al instante y «¡A discutir!» se anuncia.
  const [vistoYo, setVistoYo] = useState("");
  const anuncioNave = useAnuncioDiscusion(v);
  // Aldeanos: «¡Cae la noche!» al pasar de papeles a la primera noche.
  const anuncioNoche = useAnuncioNoche(v);
  // Relevo: con pantalla, el motor corre en la TV. Si el anfitrión termina la partida, su celular también la procesa,
  // así la partida se cierra aunque la TV se haya apagado o desconectado (antes se quedaba trabada).
  const [relevo, setRelevo] = useState(false);
  // «Seguir sin pantalla»: el anfitrión decide seguir con los celulares; su celular lleva la partida y avisa a los demás (estado «relevo»).
  const [sinTv, setSinTv] = useState(false);
  // Los demás celulares: si calla el del anfitrión, ahí se detuvo la partida. Si este es el relevo que él nombró, la lleva.
  const sinAnfitrion = !soyAnfitrion && !local && s.sala?.modo === "mesa" && !!v && anfitrionCaido(s.sala.anfitrionId, oidos, enSuCelular, v.control ?? undefined);
  const suplente = s.miembros.find(m => m.relevo)?.id ?? null;
  const llevo = sinAnfitrion && suplente === ses.uid && v.juegoId !== "copas";
  const otroLleva = sinAnfitrion && !llevo && suplente && enSuCelular.includes(suplente) ? s.miembros.find(m => m.id === suplente)?.nombre : undefined;
  /** Quien maneja la partida en este momento: el anfitrión o su relevo. */
  const mando = soyAnfitrion || llevo;
  // Con la pantalla de mandos, la partida corre en ella: el celular del anfitrión no la lleva a la vez.
  const corroMotor = !aviso1 && (llevo || soyAnfitrion && (s.sala?.modo === "mesa" || relevo || sinTv));
  useMotor(s.sala, s.partida, corroMotor, s.tic, () => void refrescarSesion());
  useDespierta(corroMotor && !!v || !!aviso1);
  // ALV Tablero: al volver del minijuego, el podio guardado en este aparato va al motor (una vez).
  useRegresoMinijuego(v, s.partida?.id ?? "", mando, control);
  // Con pantalla (modo tv) la partida solo avanza si la Pantalla está. Sin ella, el celular no deja contestar ni avanzar.
  // ¿Hay una Pantalla conectada? Con ella se juega «en pantalla externa» (Elías, 24 nov); se vigila siempre (no en Local).
  const pantalla = usePantalla(s.sala, false, !!s.sala && !local, sinTv);
  const sinPantalla = s.sala?.modo === "tv" && !!v && pantalla === "ausente";
  const conPantalla = pantalla === "presente" || !!aviso1 && aviso1.ve !== "mesa";
  const quedanS = useQuedan(v);
  // Sonidos: cuenta atrás de los últimos 5 s (si hay pantalla, suena en ella) y «te toca» en el celular de quien le toca.
  const hayReloj = !!v?.reloj && v.fase === "contestando" && !v.pausada;
  useCuentaAtras(hayReloj ? Math.ceil(quedanS) : null, hayReloj && !conPantalla);
  // Música: con TV suena allá; sin TV, solo en el celular que lleva la partida (varios a la vez sonarían desfasados).
  useMusicaPartida(v ? (sinMusica(v.motor) || conPantalla || !mando ? "calla" : "suena") : null);
  useAvisoDeTurno(v?.turnoDe, ses.uid, !compartido && !!v);
  // Anfitrión: avisa al instante si se cayó el celular de alguien a quien se espera (no hace falta que venza la espera).
  const sinConexion = mando && !local && v?.fase === "contestando" && !v.pausada
    ? desconectados({ candidatos: v.esperados.filter(j => !v.contestaron.includes(j)), vistos: oidos, oyendo: enSuCelular, excluir: [ses.uid, ...aquiJuegan] }) : [];
  // Relevo del anfitrión (Elías, 17 dic): mientras juega, su celular nombra a alguien conectado para que lleve la partida si se cae.
  const pidRelevo = v && v.juegoId !== "copas" ? s.partida?.id ?? "" : "";
  const nombrar = soyAnfitrion && !local && s.sala?.modo === "mesa" && v && pidRelevo
    ? elegirRelevo({ jugadores: v.jugadores.map(j => j.id), anfitrion: ses.uid, oyendo: enSuCelular, excluir: aquiJuegan, actual: suplente }) : null;
  useEffect(() => {
    if (!nombrar || !s.sala) return;
    void enlace.nombrarRelevo(s.sala, nombrar).then(ok => { if (ok) void control(pidRelevo, "relevo", { jugador: nombrar }); });
  }, [nombrar, pidRelevo]); // eslint-disable-line react-hooks/exhaustive-deps
  // Al notar la caída se vuelve a leer la sala, por si se perdió el aviso de quién es el relevo.
  useEffect(() => { if (sinAnfitrion) s.refrescar(); }, [sinAnfitrion]); // eslint-disable-line react-hooks/exhaustive-deps
  // El relevo toma el control al caerse el anfitrión; el anfitrión lo recupera al volver.
  useEffect(() => { if (llevo && pidRelevo) void control(pidRelevo, "pasar-control", { jugador: ses.uid }); }, [llevo, pidRelevo]); // eslint-disable-line react-hooks/exhaustive-deps
  const loTieneOtro = soyAnfitrion && !local && !!v?.control && v.control !== ses.uid;
  useEffect(() => { if (loTieneOtro && pidRelevo) void control(pidRelevo, "pasar-control", { jugador: ses.uid }); }, [loTieneOtro, pidRelevo]); // eslint-disable-line react-hooks/exhaustive-deps
  // Juegos de risa en un solo teléfono: rondas en las que quien tenía la carta tapada ya lo regresó.
  const [turnoRisaListo, setTurnoRisaListo] = useState("");
  const esperaVencida = useVencida(v?.fase === "contestando" && !v.pausada ? v.espera?.fin : null);
  const atrapadoId = v ? ultimaOportunidad(v)?.jugador ?? "" : "";
  const [adivinaEnMano, setAdivinaEnMano] = useState("");
  useEffect(() => {
    setAdivinaEnMano("");
    if (!atrapadoId) return;
    const t = setTimeout(() => setAdivinaEnMano(atrapadoId), DURA_EXPULSION);
    return () => clearTimeout(t);
  }, [atrapadoId]);
  const [copando, setCopando] = useState(false), [xpReto, setXpReto] = useState(false), [panel, setPanel] = useState(false);
  const terminada = !!s.partida?.terminada;
  useEffect(() => { if (terminada) { sonar("exito"); void refrescarSesion(); } }, [terminada, s.partida?.id]);
  useEffect(() => { setRelevo(false); }, [s.partida?.id]);
  // Al volver al lobby (o al cambiar de partida), el teléfono regresa al anfitrión.
  useEffect(() => { if (compartido && !v) { pasarA(""); setEnMano(""); } }, [compartido, !!v, s.partida?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Lobby: cada quien marca «¡Listo!» y el anfitrión inicia la partida cuando quiera (Elías, 18 nov).
  const listoYo = !!s.miembros.find(m => m.id === ses.uid)?.listo;
  // El anfitrión anuncia su lobby mientras esté abierto: quien abre ALV entra sin código.
  useEffect(() => { if (!s.sala || !soyAnfitrion) return; return enlace.anunciarLobby(s.sala); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [s.sala?.id, soyAnfitrion]);
  // Al empezar una partida, cada quien se quita el «listo» para la siguiente espera.
  const enJuego = !!s.partida && !s.partida.terminada;
  useEffect(() => { if (enJuego && listoYo && s.sala) void enlace.marcarListo(s.sala, false).then(s.refrescar); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [enJuego, s.partida?.id, listoYo]);
  const hayJuego = !!v;
  // Si este celular se cierra a media partida, al abrir ALV ofrece volver. Con la pantalla aquí, el minijuego ya terminó.
  const conMando = !!aviso1, sigueJuego = hayJuego && conMando && v!.juegoId !== "copas";
  useEffect(() => { if (conMando) borrarVuelta("url"); }, [conMando]);
  useEffect(() => {
    if (!sigueJuego) { if (s.listo && !hayJuego) borrarVuelta("codigo"); return; }
    guardarVuelta(codigo); const r = setInterval(() => guardarVuelta(codigo), 30_000); return () => clearInterval(r);
  }, [sigueJuego, s.listo, hayJuego, codigo]);
  useEffect(() => { if (hayJuego) quitarArranque(codigo); }, [hayJuego, codigo]);
  // Si la partida no llega en 12 s, se vuelve a pintar (sale el lobby y nadie se queda atorado).
  const [, setReintento] = useState(0);
  useEffect(() => { if (hayJuego || !arrancando(codigo)) return; const t = setTimeout(() => setReintento(x => x + 1), 12_100); return () => clearTimeout(t); }, [hayJuego, codigo]);
  // Soy la pantalla: la partida se ve como en la TV, salvo que alguien juegue en este aparato y tenga algo secreto.
  const traen = usePantallaMando().celulares, conCelular = traen.includes(ses.uid) || traen.length > 0 && !!vj && !vj.jugadores.some(j => j.id === ses.uid); // o cambió de perfil y aquí ya nadie juega
  const enTv = !!vj && soyPantalla && (soloEnPantalla(vj) && risaDeVista(vj)?.muestra !== "tapada" || aquiJuegan.length === 0 && conCelular);
  useEffect(() => { if (!soyPantalla) return; if (enTv) alPantalla!(); else ponerVe(v ? "mesa" : "menu"); }, [soyPantalla, enTv, !!v]); // eslint-disable-line react-hooks/exhaustive-deps
  const nRuleta = v?.ruleta?.n ?? 0;
  useEffect(() => { if (v?.ruleta && nRuleta > 0) aviso(`Ruleta: ${v.jugadores.find(j => j.id === v.ruleta!.jugador)?.nombre ?? ""} · ${v.ruleta.texto}`); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [nRuleta]);

  if (s.error) return <AvisoCuarto titulo="No se pudo entrar" texto={s.error}><BotonMando b="x" grande className="pt-momento" onClick={() => ir("inicio")}>Volver</BotonMando></AvisoCuarto>;
  if (s.cerrada) return <AvisoCuarto titulo="La sala se cerró" texto="El anfitrión terminó la sesión."><BotonMando b="x" grande className="pt-momento" onClick={() => ir("inicio")}>Ir al inicio</BotonMando></AvisoCuarto>;
  // Este celular ya es mando de esta sala: mientras su pantalla vuelve sigue siendo el mando.
  const esperando = (partida: boolean, toca: boolean) => esperaPantalla({ eraMando, forma: formaMia, conecta: !!aviso1, verAqui: aqui, partida, toca, tarda: tardaPantalla });
  if (!s.sala && esperando(false, false)) return <MandoEspera codigo={codigo} yo={ses.uid} tarda={tardaPantalla} alSalir={() => { olvidarMando(); ir("inicio"); }} />;
  if (!s.sala) return <AvisoCuarto titulo="Entrando al lobby…" />;
  // Auditoría 28 nov: al iniciar, la sala ya no enseña el lobby unos segundos mientras llega la partida.
  if (!v && !aviso1 && arrancando(codigo)) return <AvisoCuarto titulo="Empezando la partida…" />;
  if (!v && !s.listo && !s.partida && s.miembros.length === 0) return <AvisoCuarto titulo="Entrando al lobby…" />;
  const sala = s.sala, pid = s.partida?.id ?? "";

  const salir = async () => {
    const caja = { lobby: colorDe(ses.uid, s.miembros.map(m => m.id)) };
    if (!(await confirmar(local ? { titulo: "¿Terminar la sesión local?", texto: "Todos salen de este aparato. Las cuentas se quedan con sus puntos; los personajes sin cuenta se borran.", si: "Terminar sesión", peligro: true, ...caja }
      : soyAnfitrion ? { titulo: "¿Cerrar la sala?", texto: "Todos salen y la sesión termina.", si: "Cerrar sala", peligro: true, ...caja } : { titulo: "¿Salir de la sala?", si: "Salir", ...caja }))) return;
    olvidarMando(); borrarVuelta();
    await (soyAnfitrion ? enlace.cerrar(sala) : enlace.salir(sala));
    // Quien manejaba una pantalla vuelve a elegir la modalidad; su pantalla regresa sola al código.
    if (aviso1 && puedeEmpezar(ses)) { ponerForma(null); ir("formas"); } else ir("inicio");
  };
  // Cambiar de perfil desde el mando: un toque. La cuenta de antes queda a un lado para regresar igual de fácil, y si era la
  // del anfitrión, su otro perfil se queda con el control de la pantalla.
  const cambiarPerfil = async (p?: PerfilGuardado) => {
    if (v) { aviso("Primero terminen la partida."); return; }
    const c = { nombre: ses.nombre, figura: s.miembros.find(m => m.id === ses.uid)?.figura ?? null, ...(soyAnfitrion ? { alEntrar: (id: string) => mandoSala.prestar(id) } : { salirSala: () => enlace.salir(sala) }) };
    if (ses.invitado && hayNube && !(await confirmar({ titulo: p ? `¿Entrar como ${p.nombre}?` : "¿Cambiar de perfil?", si: p ? "Entrar" : "Cambiar", texto: "Entraste sin cuenta: no podrás volver a este apodo ni a su XP." }))) return;
    if (!p) { abrirCambio(c); return; }
    aviso(`Entrando como ${p.nombre}…`);
    const e = await cambiarA(p, c); if (e) aviso(e);
  };
  const terminarPartida = async () => {
    if (!(await confirmar({ titulo: "¿Terminar la partida?", texto: "Se reparten los puntos como van.", si: "Terminar", peligro: true }))) return;
    await control(pid, "terminar");
    if (sala.modo === "tv") setRelevo(true);
  };

  // El control total del anfitrión: en su celular de mando, en el juego completo y en la pantalla.
  const controlTotal = panel && v && mando && v.juegoId !== "copas" ? <PanelAdmin v={v} miembros={s.miembros} mandar={(q, d) => void control(s.partida?.id ?? "", q, d)} alCerrar={() => setPanel(false)} alTerminar={() => void terminarPartida().then(() => setPanel(false))} /> : null;

  // ---------- Celular como mando: lo que pasa se ve en la pantalla ----------
  const explicando = !!v && tocaExplicar(v);
  if (aviso1 && !aqui && (soyAnfitrion || explicando || aviso1.ve !== "mesa")) {
    const secreto = !!vj && risaDeVista(vj)?.muestra === "tapada" && !!((s.secreto as { mio?: { secreto?: string } | null } | null)?.mio?.secreto);
    const opciones = { explicando, soloPantalla: !!vj && soloEnPantalla(vj), secreto, ultimaOportunidad: v ? ultimaOportunidad(v)?.jugador : undefined, mando: true };
    const invitadoNecesita = aviso1.ve === "tv" && soyAnfitrion && !!v && s.miembros.some(m => m.invitado && !esCpu(m.id) && enAparato(m.id) && necesitaCelular(vj!, m.id, { ...opciones, secreto: true }));
    const pide = aviso1.ve === "tv" && !!v && (necesitaCelular(vj!, ses.uid, opciones) || invitadoNecesita);
    const alcance = alcanceEn(ses.uid, aviso1.alcance);
    // Mientras el celular es mando también sirven tus comodines (Mesero, Candado, Doble castigo…): SELECT sostenido.
    const sm = (s.secreto ?? {}) as { misComodines?: unknown; misObjetivos?: unknown; misGratis?: unknown; puedoMandar?: unknown };
    const miMando: MiVista = { yo: ses.uid, mio: null, miRespuesta: null, miMano: [], misComodines: Array.isArray(sm.misComodines) ? sm.misComodines as string[] : [],
      misObjetivos: objetivosLargos(sm.misObjetivos, v?.jugadores ?? []), misGratis: listaDe(sm.misGratis), puedoMandar: listaDe(sm.puedoMandar), partida: s.partida?.id, cuenta: !local };
    // Contestar con los botones: por su dueño y por los invitados que juegan desde este celular.
    const pid = s.partida?.id ?? "", juegoMando = vj && aviso1.ve === "tv" && conBotones(vj) ? { v: vj, gente: [ses.uid, ...(soyAnfitrion ? s.miembros.filter(m => m.invitado && !esCpu(m.id) && enAparato(m.id)).map(m => m.id) : [])],
      mandar: (j: string, r: Respuesta) => (j === ses.uid ? jugada(pid, r.tipo, r.datos) : control(pid, "por", { jugador: j, tipo: r.tipo, datos: r.datos })) } : undefined;
    if (!pide || alControl.aviso) return <>{controlTotal}
      <MandoCelular juego={juegoMando} pantalla={aviso1} alcance={alcance} miembros={ordenados} yo={ses.uid} enLobby={!v} cargando={explicando || !!alControl.aviso} apretar={mandoSala.apretar} escribir={mandoSala.escribir} abrir={mandoSala.abrir} prestar={mandoSala.prestar} codigo={codigo} alControl={mando && v && v.juegoId !== "copas" ? () => mandoSala.apretar("start") : undefined}
        alListo={() => void enlace.marcarListo(sala, !listoYo).then(s.refrescar)} alSalir={() => void salir()} alCambiarPerfil={p => void cambiarPerfil(p)}
        comodines={v?.comodines && v.jugadores.some(j => j.id === ses.uid) ? en => <SelectorComodines v={v} mi={miMando} mandar={(t, d) => jugada(s.partida?.id ?? "", t, d)} enMando={en} /> : undefined} />
    </>;
  }

  const meToca = !!vj && necesitaCelular(vj, ses.uid, { explicando, soloPantalla: soloEnPantalla(vj), secreto: true });
  if (s.miembros.some(m => m.id === ses.uid) && esperando(!!v, meToca)) return <MandoEspera codigo={codigo} yo={ses.uid} miembros={ordenados} tarda={tardaPantalla} alSalir={() => void salir()} alCambiarPerfil={p => void cambiarPerfil(p)} />;

  // ---------- En partida ----------
  if (v) {
    // Local: a quién le toca el teléfono. Mientras alguien deba contestar, a él; si no, al anfitrión.
    const anf = sala.anfitrionId;
    const pendientes = v.fase === "contestando" ? v.esperados.filter(j => !v.contestaron.includes(j) && enAparato(j)) : [];
    const mano = enMano || anf;
    const idPartida = s.partida?.id ?? "";
    const yaVieron = vistos.pid === idPartida ? vistos.ids : leerVistos(idPartida);
    const naveSala = !!v.impostor?.palabras;
    // Menú de la partida en las pantallas sin barra del anfitrión (pasar el teléfono, papeles) y para quien no es
    // anfitrión: así nadie se queda atorado sin poder pausar o salir (Elías, 27 nov).
    const menu = v.juegoId === "copas" ? undefined : mando
      ? <MenuPartida pausada={!!v.pausada} alPausar={() => void control(pid, v.pausada ? "reanudar" : "pausar")} alTerminar={() => void terminarPartida()} alSalir={() => void salir()} salirTxt={local ? "Terminar sesión" : soyAnfitrion ? "Cerrar sala" : "Salir de la sala"} />
      : <MenuPartida alSalir={() => void salir()} salirTxt="Salir de la sala" />;
    // Local: «¡A discutir!» se ve antes de pasar el teléfono al primer turno.
    if (compartido && naveSala && anuncioNave) return <Marco clase="az pt ns-marco" fondo={<FondoPartida partida={s.partida?.id} v={v} oscuro />} fijo={menu}><AnuncioDiscusion modo="celular" /></Marco>;
    if (compartido && anuncioNoche) return <Marco clase="az pt ns-marco" fondo={<FondoPartida partida={s.partida?.id} v={v} oscuro />} fijo={menu}><AnuncioNoche modo="celular" /></Marco>;
    const etapaNave = naveSala ? v.impostor!.etapa : null;
    const verPalabra = compartido && !!v.impostor?.nave && !naveSala && v.ronda === 1 && v.fase === "contestando" && v.impostor.etapa === "pistas" && Object.keys(v.pistas).length === 0;
    const faltaVer = verPalabra ? v.jugadores.map(j => j.id).find(id => enAparato(id) && !yaVieron.includes(id)) : undefined;
    // Local, papeles de la nave: el teléfono pasa por cada quien que no ha visto su papel.
    const faltaPapel = compartido && etapaNave === "papeles" ? v.jugadores.map(j => j.id).find(id => enAparato(id) && !(v.impostor!.vistos ?? []).includes(id)) : undefined;
    // Local, Aldeanos: lo mismo con su papel.
    const papelesAldea = v.aldeanos?.etapa === "papeles";
    const faltaPapelAldea = compartido && papelesAldea ? v.jugadores.map(j => j.id).find(id => enAparato(id) && !(v.aldeanos!.vistos ?? []).includes(id)) : undefined;
    // Última oportunidad del impostor: el teléfono pasa a él cuando ya se vio la expulsión.
    const adivinando = adivinaEnMano && enAparato(adivinaEnMano) && ultimaOportunidad(v)?.jugador === adivinaEnMano ? adivinaEnMano : undefined;
    // Juegos de risa: primero quien tiene la carta tapada (o quien falta de parar su reloj); luego, el anfitrión.
    const claveRisa = `${idPartida}:${v.ronda}`;
    const risaEn = compartido ? manoRisa(vj!, { enAparato, anfitrion: anf, turnoListo: turnoRisaListo === claveRisa }) : undefined;
    const sigue = faltaPapel ?? faltaPapelAldea ?? faltaVer ?? risaEn ?? pendientes[0] ?? adivinando ?? anf;
    // Pantalla de carga: en Local siempre aquí; con la sala de espera de la nave también en línea (antes de la sala).
    if ((compartido || (naveSala && !(conPantalla && !mando))) && tocaExplicar(v) && cargaVista !== idPartida) {
      return <Marco clase="az pt" fondo={<FondoPartida partida={s.partida?.id} v={v} />}><ComoJugar v={v} modo="celular" menu={menu} presentar={(compartido && !conPantalla) || (mando && conPantalla) ? { sala: sala.id, miembros: s.miembros } : undefined} aviso={conPantalla} alCerrar={() => { setCargaVista(idPartida); if (mando) void control(idPartida, "comenzar"); }} /></Marco>;
    }
    if (compartido && mano !== sigue && v.juegoId !== "copas") {
      const m = s.miembros.find(x => x.id === sigue);
      return pasaTelefono({ v, menu, nombre: m?.nombre ?? "el siguiente", id: sigue, figura: m?.figura ?? null, color: colorDe(sigue, v.jugadores.map(j => j.id)), nivel: nivelDe(sigue),
        alListo: () => { s.vaciarSecreto(); pasarA(sigue === anf ? "" : sigue); setEnMano(sigue === anf ? "" : sigue); s.refrescar(); } });
    }
    // Papeles de la nave: cada quien ve el suyo (en Local, por turnos); luego el anfitrión abre la discusión.
    if (etapaNave === "papeles" && (!compartido || mano === (faltaPapel ?? anf))) {
      const quien = compartido ? mano : ses.uid;
      const sec = (s.secreto ?? {}) as { mio?: { rol?: string; tema?: string; palabra?: string; companeros?: string[]; pista?: string } | null };
      const vi = (v.impostor!.vistos ?? []).includes(quien) || vistoYo === `${idPartida}:${quien}`;
      return (
        <Marco clase="az pt ns-marco" fondo={<FondoPartida partida={s.partida?.id} v={v} oscuro />} fijo={menu}>
          <div className="pt-caja">
            <PapelNave v={v} mio={sec.mio ?? null} miembros={s.miembros} yo={quien} vi={vi} local={compartido} nivelDe={nivelDe}
              alVisto={() => { setVistoYo(`${idPartida}:${quien}`); void jugada(idPartida, "carta", { que: "visto" }); }}
              soyAnfitrion={mando && (!compartido || quien === anf)} alDiscutir={() => void control(idPartida, "discutir")} />
          </div>
        </Marco>
      );
    }
    // Papeles de Aldeanos: cada quien ve el suyo (en Local, por turnos); luego el anfitrión abre la primera noche.
    if (papelesAldea && (!compartido || mano === (faltaPapelAldea ?? anf))) {
      const quien = compartido ? mano : ses.uid;
      const sec = (s.secreto ?? {}) as { mio?: PrivadoAldeano | null };
      const vi = (v.aldeanos!.vistos ?? []).includes(quien) || vistoYo === `${idPartida}:${quien}`;
      return (
        <Marco clase="az pt ns-marco" fondo={<FondoPartida partida={s.partida?.id} v={v} oscuro />} fijo={menu}>
          <div className="pt-caja">
            <PapelAldeano v={v} mio={sec.mio ?? null} miembros={s.miembros} yo={quien} vi={vi} local={compartido} nivelDe={nivelDe}
              alVisto={() => { setVistoYo(`${idPartida}:${quien}`); void jugada(idPartida, "carta", { que: "visto" }); }}
              soyAnfitrion={mando && (!compartido || quien === anf)} alNoche={() => void control(idPartida, "discutir")} />
          </div>
        </Marco>
      );
    }
    if (faltaVer && mano === faltaVer) {
      const m = s.miembros.find(x => x.id === mano);
      const sec = (s.secreto ?? {}) as { mio?: { rol?: string; palabra?: string; tema?: string } | null };
      const mio = sec.mio ?? null;
      const imp = mio?.rol === "impostor";
      const listo = () => { const ids = [...yaVieron, mano]; guardarVistos(idPartida, ids); setVistos({ pid: idPartida, ids }); };
      return (
        <Marco clase="az lb pt-aviso" fondo={<FondoPartida partida={s.partida?.id} v={v} />} fijo={menu}>
          <div className="a-pasa-caja nv-ver" style={{ "--pj": colorDe(mano, v.jugadores.map(j => j.id))?.base ?? "#ffc21a" } as React.CSSProperties}>
            <span className="nv-ver-t dsp ol">{m?.nombre ?? "Tu turno"}: tu palabra secreta</span>
            {mio ? <Escaner secreto={imp ? "Eres el impostor" : mio.palabra ?? "…"} encabezado={imp ? "TU PAPEL" : "PALABRA CLASIFICADA"} detalle={`Tema: ${mio.tema ?? v.carta?.texto ?? ""}`} />
              : <p className="a-suave">Cargando…</p>}
            <p className="a-suave">Mantén el dedo para verla. Cuando la memorices, suelta y toca «Ya la vi».</p>
            <BotonMando b="x" grande className="pt-momento" disabled={!mio} onClick={listo}>Ya la vi</BotonMando>
          </div>
        </Marco>
      );
    }
    const yo = compartido ? mano : ses.uid;
    const yoNombre = s.miembros.find(x => x.id === yo)?.nombre ?? ses.nombre;
    const estoy = v.jugadores.some(j => j.id === yo);
    const faltan = v.esperados.filter(j => !v.contestaron.includes(j));
    const sec = (s.secreto ?? {}) as { mio?: unknown; miRespuesta?: unknown; miMano?: string[]; misComodines?: string[]; misObjetivos?: unknown; misGratis?: unknown; puedoMandar?: unknown };
    // Comodines de la colección (Maestro v1.72): los usa la cuenta que tiene el teléfono en su turno, con SU sesión.
    // En un solo aparato se pagan en la sala espejo de la nube; quien juega sin cuenta no tiene colección.
    const clienteTurno = yo === ses.uid ? null : sostenidos.cliente(yo);
    const espejoLocal = local && s.sala && hayNube ? modoLocal.espejo(s.sala)?.id ?? null : null;
    const conCuenta = yo === ses.uid || !!clienteTurno;
    const mi: MiVista = { tele: conPantalla, yo, mio: sec.mio ?? null, miRespuesta: sec.miRespuesta ?? null, miMano: sec.miMano ?? [],
      misComodines: Array.isArray(sec.misComodines) ? sec.misComodines : [],
      misObjetivos: objetivosLargos(sec.misObjetivos, v.jugadores), misGratis: listaDe(sec.misGratis), puedoMandar: listaDe(sec.puedoMandar), partida: pid, cliente: clienteTurno, espejo: espejoLocal,
      cuenta: conCuenta && (!local || !!espejoLocal) };
    const ultima = esFinalDeJuego(v);
    // Ceremonia de copas de la noche: sin ronda, sin barra del anfitrión ni marcador; al final se cierra la sala.
    const copas = v.juegoId === "copas";
    // Juegos de mesa: el celular va como la lámina (juegos/general/mano.css). La carga y la hoja de dibujo conservan lo suyo.
    const mz = !copas && !tocaExplicar(v) && (conTurnoTv(v) || conPantalla && !!(v.impostor || v.aldeanos || v.tablero || v.navidad) || v.motor === "fisico" && (conPantalla || !mando) && !conEstudioRisa(v));
    const conGiro = (x: JSX.Element) => (mz && conPantalla ? <EsperaGiro v={v}>{x}</EsperaGiro> : x);
    const ids = v.jugadores.map(j => j.id);
    const figDe = (id: string) => s.miembros.find(x => x.id === id)?.figura ?? null;
    const ico = (n: string) => `${import.meta.env.BASE_URL}arte/ui/${n}.webp`;
    const icoP = (n: string) => <img decoding="async" src={ico(`partida/${n}`)} alt="" />;
    return (
      <Marco clase={mz ? "az pt mz" + (conPantalla ? " tv" : "") : "az pt"} fondo={mz ? <></> : <FondoPartida partida={s.partida?.id} v={v} />} fijo={mando && !copas ? (
        // Herramientas del anfitrión (Elías, 28 nov): ya no son una barra fija que tapa el juego; un botón abajo a la
        // izquierda que solo ve el anfitrión las abre. «Siguiente ronda» sigue a la vista cuando toca.
        <nav className={"pt-host" + (sinPantalla ? " a-sin-pantalla" : "")} aria-label="Controles del anfitrión" {...inerte(sinPantalla)}>
          {v.aldeanos?.etapa === "discusion" && v.fase === "contestando" && !sinPantalla && <BotonMando b="t" grande className="pt-momento" onClick={() => void control(pid, "discutir")}>¡A votar!</BotonMando>}
          {v.tablero && !sinPantalla && <ControlesTablero v={v} pid={pid} salaId={sala.id} codigo={sala.codigo} conPantalla={conPantalla} nombre={ses.nombre} figura={s.miembros.find(m => m.id === ses.uid)?.figura} control={control} alMando={aviso1 ? a => { alControl.poner(a); verAqui(false); } : undefined} />}
          {v.fase === "revelada" && !sinPantalla && (ultimaOportunidad(v)
            ? <BotonMando b="x" grande className="pt-momento" onClick={() => void control(pid, "saltar")}>No contestó</BotonMando>
            : <BotonMando b="x" grande className="pt-momento" onClick={() => void control(pid, "siguiente")}>{v.anidada ? (esFinalDeJuego(vj!) ? "Al tablero" : "Siguiente") : ultima ? "Ver resultados" : "Siguiente ronda"}</BotonMando>)}
          <HerramientasAnfitrion pausada={!!v.pausada}>
            {local && esCalificable(cartaMesa) && (<>
              <button type="button" className="pt-hb" aria-pressed={votoCarta === "mas"} onClick={() => setCalificadas(calificar(cartaMesa, "mas", calificadas))}>{icoP("hb-buena")}<small>{votoCarta === "mas" ? "Gustó" : "Buena"}</small></button>
              <button type="button" className="pt-hb" aria-pressed={votoCarta === "menos"} onClick={() => setCalificadas(calificar(cartaMesa, "menos", calificadas))}>{icoP("hb-mala")}<small>{votoCarta === "menos" ? "Fuera" : "Mala"}</small></button>
            </>)}
            <button type="button" className="pt-hb" onClick={() => setPanel(true)}><Ico id="control" color /><small>Control</small></button>
            <button type="button" className="pt-hb" onClick={() => void control(pid, v.pausada ? "reanudar" : "pausar")}>{icoP(v.pausada ? "hb-seguir" : "hb-pausa")}<small>{v.pausada ? "Seguir" : "Pausar"}</small></button>
            {/* ALV Tablero tiene sus propios controles (saltar minijuego, jugar por, sacar): estos tres no le aplican. */}
            {v.anidada && <button type="button" className="pt-hb" onClick={() => void control(pid, "tablero-mj-saltar", { ronda: v.tablero!.ronda })}><img decoding="async" src={ico("configurar/omitir")} alt="" /><small>Saltar juego</small></button>}
            {(!v.tablero || v.anidada) && !v.navidad && <button type="button" className="pt-hb" onClick={() => void (v.fase === "contestando" || ultimaOportunidad(v) ? control(pid, "saltar") : control(pid, "siguiente"))}><img decoding="async" src={ico("configurar/omitir")} alt="" /><small>Saltar</small></button>}
            {!v.tablero && !v.navidad && <button type="button" className="pt-hb" onClick={() => void control(pid, "ruleta")}><img decoding="async" src={ico("configurar/herr-ruleta")} alt="" /><small>Ruleta</small></button>}
            {soyAnfitrion && !local && !v.tablero && <button type="button" className="pt-hb" onClick={() => setXpReto(true)}><img decoding="async" src={ico("hub/xp")} alt="" /><small>XP reto</small></button>}
            {/* Terminar y salir solo en el celular del anfitrión (Elías, 24 nov): ya no van abajo del juego para todos. */}
            <button type="button" className="pt-hb" onClick={() => void terminarPartida()}>{icoP("hb-terminar")}<small>Terminar</small></button>
            <button type="button" className="pt-hb peligro" onClick={() => void salir()}>{icoP("hb-cerrar")}<small>{local ? "Cerrar" : soyAnfitrion ? "Cerrar sala" : "Salir"}</small></button>
          </HerramientasAnfitrion>
        </nav>
      ) : menu}>
        <div className={"pt-caja" + (mando && !copas ? " con-barra" : "")}>
          <AccionesALaVista clave={`${v.ronda}-${v.fase}-${v.carta?.id ?? ""}`} />
          <header className="pt-top">
            <div className="lb-banner pt-banner">
              {!copas && <span className="lb-banner-n">{v.aldeanos ? letreroAldea(v.aldeanos) : v.impostor ? `Vuelta ${v.ronda}` : `${vj!.ronda}/${vj!.totalRondas}`}</span>}
              <span className={"lb-banner-t" + (nombreJuego(vj!.juegoId).length > 15 ? " largo" : "")}>{nombreJuego(vj!.juegoId)}</span>
            </div>
            {mz && conPantalla && estoy && <div className="mz-yo"><FichaJugador id={yo} figura={figDe(yo)} nombre={yoNombre} color={colorDe(yo, ids)} tamano={54} yo nuevo={nivelDe(yo)} soloCara /><b>{yoNombre}</b><em>{v.puntos[yo] ?? 0} {Math.abs(v.puntos[yo] ?? 0) === 1 ? "pt" : "pts"}</em></div>}
            {v.reloj && v.fase === "contestando" && <Reloj segundos={quedanS} total={v.reloj.total} pausado={v.pausada} style={{ width: 56, height: 56 }} />}
            <Conexion red={s.red} />
            {soyAnfitrion && !local && !copas && <BotonCast sala={sala} pantalla={pantalla} className="pt-cast" />}
            {local ? <BotonTele className="pt-cast" /> : <BotonChatSala sala={sala.id} />}<BotonCompleta />
          </header>
          {/* Tu ficha: tu cabina, tus puntos, tu lugar y tus comodines. */}
          {estoy && !copas && !(mz && conPantalla) && (conPantalla || v.motor === "trivia") && (() => {
            const m = marcador(v).find(j => j.id === yo), cartas = v.cartasEnMano[yo] ?? 0;
            return <FichaJugador className="pt-mia" id={yo} figura={figDe(yo)} nombre={yoNombre} color={colorDe(yo, ids)} tamano={72} yo nuevo={nivelDe(yo)}>
              <span className="fj-datos"><span><Ico id="trofeo" color /> <b>{v.puntos[yo] ?? 0}</b></span>{m && <span><Ico id="medalla" color /> <b>{m.lugar}.º</b></span>}{cartas > 0 && <span><Ico id="rayo" color /> <b>{cartas}</b></span>}</span>
            </FichaJugador>;
          })()}
          {sinAnfitrion && !copas && <AnfitrionCaido nombre={s.miembros.find(m => m.id === sala.anfitrionId)?.nombre ?? "el anfitrión"} relevo={otroLleva} soyYo={llevo} />}
          {!mando && !sinPantalla && (!sinAnfitrion || otroLleva) && <EsperandoA v={v} vencida={esperaVencida} yo={yo} />}
          {sinPantalla && <div className="pt-aviso" role="alert"><b>La pantalla se desconectó</b><p>La partida espera. {soyAnfitrion ? "Abre la pantalla otra vez o sigue con los celulares." : "Lo que ya enviaste se conserva. El anfitrión puede seguir sin pantalla."}</p>{soyAnfitrion && <div className="pt-fila"><BotonMando b="x" grande className="pt-momento" onClick={() => setSinTv(true)}>Seguir sin pantalla</BotonMando></div>}</div>}
          {/* Si solo falto yo, no hay a quién esperar: el aviso nada más empujaba mi botón hacia abajo (23 dic). */}
          {mando && !sinPantalla && !(yo === ses.uid && faltan.join() === yo) && (esperaVencida || sinConexion.length > 0) && v.fase === "contestando" && (
            <div className="pt-aviso en-fila" role="alert">
              <b>{sinConexion.length > 0 ? `Se desconectó: ${sinConexion.map(j => v.jugadores.find(p => p.id === j)?.nombre ?? "alguien").join(", ")}` : `Falta contestar: ${faltan.map(j => v.jugadores.find(p => p.id === j)?.nombre ?? "alguien").join(", ")}`}</b>
              {sinConexion.length > 0 && <p>Su celular dejó de responder. Espera a que vuelva o sigue sin quien falta.</p>}
              <div className="pt-fila">
                {/* Sin ficha ni tecla: ✕ y □ ya son de tus respuestas y Enter no debe sacar a nadie. */}
                <button type="button" className="pt-chico" onClick={() => void control(pid, "esperar")}>Esperar</button>
                {/* En ALV Tablero «seguir sin él» es sacarlo de la partida (el motor ignora «seguir-sin»); conserva su lugar. */}
                {(!v.tablero || v.anidada || sinConexion.length > 0) && <button type="button" className="pt-chico si" onClick={() => { if (v.tablero && sinConexion.length > 0) for (const j of sinConexion) void control(pid, "tablero-salio", { jugador: j }); else void control(pid, "seguir-sin"); }}>{v.tablero && sinConexion.length > 0 ? "Sacarlo de la partida" : "Seguir sin él"}</button>}
              </div>
            </div>
          )}
          {v.fase === "revelada" && v.ausentes?.includes(yo) && <div className="pt-aviso" role="status"><b>La ronda se cerró sin tu respuesta</b><p>No sumaste puntos en esta ronda. Sigues en la partida y juegas la siguiente.</p></div>}
          {/* Mesa (Elías, 24 nov): en celulares, todos a los lados con sus puntos y reacciones; tu herramienta al centro. */}
          {(() => {
            const juego = estoy || mando && (!soloMira(vj!.motor) || tocaExplicar(v)) ? <div className={"pt-juego" + (sinPantalla ? " a-espera-tv" : "")} {...inerte(sinPantalla)}>{mando && !conPantalla && !tocaExplicar(v) && <DonEnVivo v={v} />}{conGiro(<HerramientaCelular v={v} mi={mi} miembros={s.miembros} sinCarga={compartido || (conPantalla && !mando)} alComenzar={mando ? () => void control(pid, "comenzar") : undefined} presentar={mando && conPantalla ? { sala: sala.id, miembros: s.miembros } : undefined} mandar={async (t, d) => !sinPantalla && jugada(pid, t, d)} controlar={mando && !sinPantalla ? (q, d) => void control(pid, q, d) : undefined} escenario={mando && !conPantalla} />)}</div>
              : mando ? <div className="pt-aviso" role="status"><b>Tú conduces</b>{v.carta?.texto && <p>{v.carta.texto}</p>}<p>{v.fase === "contestando" ? `Contestaron ${v.contestaron.length} de ${v.esperados.length}.` : "Ya salió el resultado."} Pausar, saltar y terminar están en Herramientas.</p></div>
              : <div className="pt-aviso"><b>Juegas en la siguiente</b><p>Llegaste con la partida empezada. Mira la pantalla.</p></div>;
            // Trivia: con las caras de todos a los lados, los botones de respuesta se salían de la pantalla (25 dic).
            // El impostor con papeles en la mesa ya muestra a todos en su tablero: sin la mesa de los lados (Elías, 24 nov).
            return !copas && !conPantalla && !v.impostor?.palabras && !v.aldeanos && !v.tablero && !v.navidad && v.motor !== "trivia" && !(mando && conEstudioRisa(vj!)) ? <MesaJuego v={v} miembros={s.miembros} yo={yo} modo="celular">{juego}</MesaJuego> : juego;
          })()}
          {/* Calificar la carta (18 dic): en línea, cada jugador desde su celular. */}
          {!local && !copas && estoy && esCalificable(v.carta?.id) && <VotoCarta key={v.carta!.id} carta={v.carta!.id} />}
          {risaEn === yo && conCartaTapada(vj!) && <BotonMando b="x" grande className="pt-momento pt-turno-listo" onClick={() => setTurnoRisaListo(claveRisa)}>Terminé mi turno</BotonMando>}
          {/* Con pantalla externa, el marcador y la tarjeta grande se ven en la TV: aquí solo lo tuyo. */}
          {conPantalla && !copas && <p className="pt-mira" role="status"><Ico id="tv" color /> Mira la pantalla: aquí solo va lo tuyo.</p>}
          {/* En la partida, terminar y salir van en la barra del anfitrión; solo la ceremonia de copas cierra aquí. */}
          {copas && <div className="pt-salidas">
            <BotonMando b="x" grande className="pt-momento" onClick={() => void salir()}>{local ? "Terminar sesión" : soyAnfitrion ? "Cerrar sala" : "Salir de la sala"}</BotonMando>
          </div>}
        </div>
        {/* ALV Tablero: los demás celulares también abren su mando cuando el anfitrión empieza el minijuego. */}
        {v.tablero && !local && !mando && <EscuchaParty salaId={sala.id} figura={s.miembros.find(m => m.id === ses.uid)?.figura} />}
        {controlTotal}
        {xpReto && <XpReto v={v} cerrar={() => setXpReto(false)} alDar={(j, x) => { void enlace.darXp(sala, j, x).then(ok => { if (ok) { void control(pid, "xp-reto", { jugador: j, xp: x }); aviso(`+${x} XP para ${v.jugadores.find(p => p.id === j)?.nombre ?? ""}`); } else aviso("No se pudo dar la XP."); }); }} />}
      </Marco>
    );
  }

  // ---------- Espera: lobby estilo fiesta (pantallas/lobby/Lobby.tsx) ----------
  // Si el administrador te sacó del lobby, ya no apareces en la lista.
  if (s.miembros.length > 0 && !s.miembros.some(m => m.id === ses.uid)) return <AvisoCuarto titulo="Saliste del lobby" texto="El administrador te sacó del lobby."><BotonMando b="x" grande className="pt-momento" onClick={() => ir("inicio")}>Ir al inicio</BotonMando></AvisoCuarto>;
  const copasNoche = async () => {
    if (!(await confirmar({ titulo: "¿Entregar las copas?", texto: "Se suman los puntos de todos los juegos de la noche y se anuncian los ganadores.", si: "Entregar copas" }))) return;
    setCopando(true);
    let ok = false;
    try { ok = await entregarCopas(sala, s.miembros); } catch { ok = false; } finally { setCopando(false); }
    if (!ok) aviso("No se pudieron entregar las copas. Intenta otra vez."); else { sonar("exito"); s.refrescar(); }
  };
  return <>
    <Lobby sala={sala} miembros={ordenados} yo={ses.uid} soyAnfitrion={soyAnfitrion} final={final} finalId={final ? s.partida?.id ?? "" : ""} sinAnfitrion={anfitrionAusente} red={s.red} refrescar={s.refrescar}
      alSalir={() => void salir()} alCopas={() => void copasNoche()} copando={copando} pantalla={soyPantalla ? "presente" : pantalla} />
    {/* ALV PARTY: si el anfitrión empieza un minijuego, aquí sale el tutorial y este celular se vuelve mando. */}
    {!local && !soyAnfitrion && <EscuchaParty salaId={sala.id} figura={s.miembros.find(m => m.id === ses.uid)?.figura} />}
  </>;
}

/** Local: tapa la pantalla entre turnos para que nadie vea lo de otro. Es función y no componente para que el foro 3D de atrás siga vivo. */
function pasaTelefono({ v, nombre, id, figura, color, nivel, alListo, menu }: { v: Publico; nombre: string; id: string; figura: FiguraV2 | null; color: ColorJugador | null; nivel: { nivel: number | null }; alListo: () => void; menu?: React.ReactNode }) {
  return (
    <Marco clase="az lb pt-aviso" fondo={<FondoPartida v={v} />} fijo={menu}>
      {/* Caja de bloques del lobby del color del jugador, con el medallón del HUB (Elías, 25 nov). */}
      <div className="a-pasa-caja pasa-n" style={varsColor(color)}>
        <span className="pasa-t">Pásale el teléfono a</span>
        <MedallonNivel id={id} figura={figura} nombre={apodoDe(figura) ?? nombre} nivel={nivel.nivel} color={color} resaltar tamano="clamp(140px, 28dvh, 210px)" />
        <b className="pasa-nom">{nombre}</b>
        <p className="pasa-nota">Que nadie más vea la pantalla.</p>
        <BotonMando b="x" grande className="pt-momento" onClick={alListo}>Soy {nombre}</BotonMando>
      </div>
    </Marco>
  );
}

const claveVistos = (pid: string) => `alv-vistos-${pid}`;
function leerVistos(pid: string): string[] {
  try { const x = JSON.parse(sessionStorage.getItem(claveVistos(pid)) ?? "[]"); return Array.isArray(x) ? x.filter((i): i is string => typeof i === "string") : []; } catch { return []; }
}
function guardarVistos(pid: string, ids: string[]) { try { sessionStorage.setItem(claveVistos(pid), JSON.stringify(ids)); } catch { /* sin almacenamiento: se recuerda mientras siga abierta */ } }

/** Botón de herramientas del anfitrión: cerrado solo ocupa un botón abajo a la izquierda; abierto muestra las
 *  herramientas encima. Se cierra al elegir una, con Escape o tocando fuera. */
function HerramientasAnfitrion({ pausada, children }: { pausada: boolean; children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    caja.current?.querySelector<HTMLElement>(".pt-host-fila button")?.focus({ preventScroll: true }); // con control, las flechas ya caen en las herramientas
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    addEventListener("keydown", tecla); addEventListener("pointerdown", fuera);
    return () => { removeEventListener("keydown", tecla); removeEventListener("pointerdown", fuera); };
  }, [abierto]);
  return (
    <div ref={caja} className={"pt-herr" + (abierto ? " abierto" : "")}>
      {abierto && <div className="pt-host-fila" onClick={e => { if ((e.target as HTMLElement).closest("button")) setAbierto(false); }}>{children}</div>}
      <button type="button" className="pt-herr-btn" data-b="l1" aria-expanded={abierto} aria-label={abierto ? "Cerrar herramientas del anfitrión" : "Herramientas del anfitrión"} onClick={() => setAbierto(a => !a)}>
        {abierto ? <b className="pt-hb-txt"><Ico id="no" /></b> : <img decoding="async" src={`${import.meta.env.BASE_URL}arte/ui/configurar/sec-herramienta.webp`} alt="" />}<small>{abierto ? "Ocultar" : pausada ? "En pausa" : "Herramientas"}</small>
      </button>
    </div>
  );
}

/** Menú de la partida (botón ☰ arriba a la izquierda): pausar y terminar (anfitrión) y salir. Cada opción confirma lo suyo. */
function MenuPartida({ pausada, alPausar, alTerminar, alSalir, salirTxt }: { pausada?: boolean; alPausar?: () => void; alTerminar?: () => void; alSalir: () => void; salirTxt: string }) {
  const [abierto, setAbierto] = useState(false);
  const elegir = (f: () => void) => () => { setAbierto(false); f(); };
  return (
    <div className="pt-menu">
      <button type="button" className="pt-menu-btn" data-b="l1" aria-label="Menú de la partida" aria-expanded={abierto} onClick={() => setAbierto(a => !a)}><Ico id={abierto ? "no" : "menu"} /></button>
      {abierto && (
        <div className="pt-menu-caja" role="menu" ref={e => e?.querySelector("button")?.focus({ preventScroll: true })}>
          {alPausar && <button type="button" role="menuitem" onClick={elegir(alPausar)}><Ico id={pausada ? "play" : "pausa"} color /> {pausada ? "Seguir" : "Pausar"}</button>}
          {alTerminar && <button type="button" role="menuitem" onClick={elegir(alTerminar)}><Ico id="alto" color /> Terminar partida</button>}
          <button type="button" role="menuitem" className="peligro" onClick={elegir(alSalir)}><Ico id="salir" /> {salirTxt}</button>
        </div>
      )}
    </div>
  );
}
