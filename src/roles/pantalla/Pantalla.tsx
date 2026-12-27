// La Pantalla (#/tv/código): la laptop o TV que todos ven. No juega: corre el motor y dibuja lo público.
// Sin QR (Elías, 18 nov): quien abre ALV entra al lobby único con «¡Jugar!». Tiene controles de respaldo para quien tiene el control.
import { Ico } from "../../ds/Ico";
import { NieveTemporada } from "../../pantallas/clima/Nieve";
import { useCuentaAtras } from "../../app/sonidosPartida";
import { AnfitrionCaido, EsperandoA } from "../../juegos/general/espera";
import { useEffect, useMemo, useState } from "react";
import { nivelEnSala, useNivelesSala } from "../../servicios/aros";
import { usePublicarNiveles } from "../../pantallas/medallon/nivelesPantalla";
import { cancionesDe, useFondoTema } from "../../app/temas";
import { sinMusica, tocarFanfarria, useMusicaPartida } from "../../app/musica";
import { RaizDS, Reloj } from "../../ds";
import { href, ir } from "../../app/rutas";
import { refrescarSesion, useSesion } from "../../app/sesion";
import { enlace, esLocal } from "../../servicios/enlace";
import { EscenaTv, type ManejoTv } from "../../juegos/general/tv";
import { EmotesVolando } from "../../juegos/general/Emotes";
import { ComodinTv } from "../../juegos/general/ComodinTv";
import { esPublico, marcador, nombreDe, nombreJuego, ultimaOportunidad } from "../../juegos/general/texto";
import { Conexion, useDespierta, usePantalla, useQuedan, useVencida } from "../../pantallas/Sala";
import { Posiciones, esFinalDeJuego } from "../../juegos/general/Copas";
import { confirmar } from "../../pantallas/comun";
import { FichaJugador } from "../../pantallas/lobby/Ficha";
import { QrUnirse } from "../../pantallas/lobby/QrUnirse";
import { BotonMando, PistaMando, Ficha } from "../../pantallas/azotea/Mando";
import { FondoPared } from "../../pantallas/lobby/Cuarto";
import { FondoLobby } from "../../foro/FondoLobby";
import { FondoPartida } from "../../foro/FondoPartida";
import { escucharSalirPantalla, latidosEnSala } from "../../servicios/difusion";
import { anfitrionCaido } from "../../app/presencia";
import { ConfigEnVivo, useConfigEnVivo } from "../../pantallas/ConfigEnVivo";
import { conEstudioRisa } from "../../juegos/navidad/EstudioRisa";
import { MesaJuego } from "../../pantallas/MesaJuego";
import "../../pantallas/lobby/cast.css";
import { colorDe, varsColor } from "../../app/colorJugador";
import { CUPO_LOBBY, Pedestales, foroDeLugares, lugaresLobby, preparados } from "../../pantallas/SalaEspera";
import { NumeroLetrero, useCelebracion } from "../../pantallas/LetreroVivo";
import "../../pantallas/azotea/azotea.css";
import "../../pantallas/perfil/perfil.css";
import "../../pantallas/lobby/lobby.css";
import { useColoresSala } from "../../pantallas/lobby/colores";
import { useSala } from "../sala";
import { AvisoLogro } from "../../pantallas/AvisoLogro";
import { control, jugada, useMotor } from "./motor";
import { PanelAdmin } from "../../pantallas/PanelAdmin";
import { quitarPase } from "../../app/puerta";
import { Caja, ElegirAmbiente, ElegirHerramienta } from "../../pantallas/Herramientas";
import { activarPantalla, anotarSala, olvidarSala, ponerVe, usePantallaMando } from "../../app/pantallaMando";
import { PausaSinMando } from "../../pantallas/mando/PausaSinMando";
import { tocaExplicar } from "../../juegos/general/ComoJugar";
import { CargaParty, useAvisoParty } from "../../pantallas/party/CargaParty";
import { useGestosSala } from "../../servicios/gestosSala";
import { letreroAldea } from "../../juegos/aldeanos/logica";
import { vistaDeJuego } from "../../juegos/tablero/logica";
import { FranjaTablero } from "../../juegos/tablero/franja";

export function PantallaTv({ codigo, conMandos = false, alTerminar }: { codigo: string; /** La computadora del anfitrión, manejada desde los celulares (SalaOPantalla). */ conMandos?: boolean; alTerminar?: () => void }) {
  const ses = useSesion();
  const s = useSala(codigo, ses.uid);
  // Aro y medalla de nivel de cada quien en todos los medallones de la TV (072; sin ella, aro blanco).
  const nivelesTv = useNivelesSala(esLocal(s.sala?.id) ? null : s.sala?.id ?? null, s.miembros.map(m => m.id));
  const nivelDeTv = useMemo(() => (id: string) => nivelEnSala(nivelesTv, id, ses.uid, ses.nivel), [nivelesTv, ses.uid, ses.nivel]);
  usePublicarNiveles(nivelDeTv);
  const ordenados = useColoresSala(s.sala, s.miembros);
  // La TV solo escucha los gestos de los jugadores (no tiene figura propia).
  useGestosSala(s.sala?.id, "", s.miembros);
  const tengoControl = !!s.sala && s.sala.anfitrionId === ses.uid;
  // El motor corre siempre en el celular del anfitrión (Elías, 24 nov); la Pantalla solo muestra. Las salas viejas
  // «con pantalla» (modo tv) siguen corriéndolo aquí.
  useMotor(s.sala, s.partida, tengoControl && (conMandos || s.sala?.modo === "tv"), s.tic, () => void refrescarSesion());
  useDespierta(true);
  usePantalla(s.sala, true, true); // se anota como la Pantalla: los celulares saben si está
  const vMesa = s.partida && !s.partida.terminada && esPublico(s.partida.estado) ? s.partida.estado : null;
  // ALV Tablero con un juego en curso: se dibuja ese juego; `vMesa` sigue siendo la partida completa.
  const v = vMesa && vistaDeJuego(vMesa);
  const final = s.partida?.terminada && esPublico(s.partida.estado) ? s.partida.estado : null;
  const quedanS = useQuedan(v);
  const hayReloj = !!v?.reloj && v.fase === "contestando" && !v.pausada;
  useCuentaAtras(hayReloj ? Math.ceil(quedanS) : null, hayReloj);
  useMusicaPartida(v && !sinMusica(v.motor) && v.juegoId !== "copas" ? "suena" : null);
  const esperaVencida = useVencida(v?.fase === "contestando" && !v.pausada ? v.espera?.fin : null);
  // La partida corre en el celular del anfitrión: si calla, la TV lo dice (solo escucha, no late).
  const [oyendo, setOyendo] = useState<string[]>([]), [oidos, setOidos] = useState<ReadonlySet<string>>(new Set());
  const salaId = s.sala?.id;
  useEffect(() => {
    setOyendo([]); setOidos(new Set());
    if (!salaId) return;
    return latidosEnSala(salaId, conMandos ? ses.uid : "", conMandos, ids => {
      setOyendo(a => (a.join() === ids.join() ? a : ids));
      setOidos(a => (ids.every(id => a.has(id)) ? a : new Set([...a, ...ids])));
    });
  }, [salaId]);
  const sinAnfitrion = s.sala?.modo === "mesa" && !!v && anfitrionCaido(s.sala.anfitrionId, oidos, oyendo, v.control ?? undefined);
  const relevo = sinAnfitrion ? s.miembros.find(m => m.relevo && oyendo.includes(m.id))?.nombre : undefined;
  // Si esta pantalla es del anfitrión, también anuncia el lobby.
  useEffect(() => { if (!s.sala || !tengoControl) return; return enlace.anunciarLobby(s.sala); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [s.sala?.id, tengoControl]);
  // Abrir la pantalla con la cuenta del anfitrión la vuelve la pantalla de todos, manejada desde los celulares.
  const mia = tengoControl && !!s.sala && !esLocal(s.sala.id);
  useEffect(() => { if (!mia || conMandos || !s.sala) return; anotarSala({ id: s.sala.id, codigo: s.sala.codigo, anfitrion: ses.uid }); activarPantalla(true); location.replace(href("sala", s.sala.codigo)); }, [mia]); // eslint-disable-line react-hooks/exhaustive-deps
  const deTurno = (() => {
    const n = v?.navidad; if (!n) return [];
    if (n.juego === "regalos") return n.activo ? [n.activo] : [];
    const p = n.etapa.e === "elegir" ? n.participantes[n.turno]?.id : undefined;
    return p ? v.grupos?.find(g => g.id === p)?.jugadores ?? [p] : [];
  })();
  useEffect(() => { if (conMandos) ponerVe("tv", deTurno); }, [conMandos, deTurno.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  // Cerraron la sala desde el celular: la pantalla vuelve a su código para conectarse otra vez (Elías, 26 dic).
  useEffect(() => { if (conMandos && s.cerrada && s.sala) { olvidarSala(s.sala.id); quitarPase(); ir("inicio"); } }, [conMandos, s.cerrada]); // eslint-disable-line react-hooks/exhaustive-deps
  const acabo = conMandos && s.listo && !v;
  useEffect(() => { if (acabo) alTerminar?.(); }, [acabo]); // eslint-disable-line react-hooks/exhaustive-deps
  const [herr, setHerr] = useState(false), [panel, setPanel] = useState(false), [menu, setMenu] = useState(false);
  // Tras cambiar de perfil manda otro celular: lo secreto (respuestas) sigue sin salir en la pantalla.
  const traen = usePantallaMando().celulares, traeCelular = traen.includes(ses.uid) || traen.length > 0 && !!v && !v.jugadores.some(j => j.id === ses.uid);
  const [ruleta, setRuleta] = useState<{ quien: string; texto: string } | null>(null);
  const nRuleta = v?.ruleta?.n ?? 0;
  useEffect(() => {
    if (!v?.ruleta || nRuleta === 0) return;
    setRuleta({ quien: nombreDe(v, v.ruleta.jugador), texto: v.ruleta.texto });
    const t = setTimeout(() => setRuleta(null), 9000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nRuleta]);

  // Estilo de videojuego (Elías, 23 dic): foro de piezas de cada juego atrás y placas de tinta encima (`az pt`).
  // En partida, la pared la elige foroDePartida (juego, momento y lugar); en el lobby sigue el cuarto.
  // En el lobby, la TV muestra en grande lo que el anfitrión va armando.
  const vivoTv = useConfigEnVivo(s.sala?.id, !v);
  // Dejar de proyectar (Elías, 24 nov): este aparato vuelve a ser normal. También si el anfitrión lo pide desde su celular.
  const dejar = () => { activarPantalla(false); ir(s.sala ? "sala" : "inicio", s.sala?.codigo); };
  // «¡Todos listos!» se celebra solo al pasar a todos listos, no al abrir la TV con todos listos.
  const fiesta = useCelebracion(s.sala && s.miembros.length ? preparados(s.miembros).todos : null);
  useEffect(() => { if (!s.sala) return; return escucharSalirPantalla(s.sala.id, dejar); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [s.sala?.id]);
  // Resultados (Elías, 26 nov): el fondo del tema del ganador y ~8 s de su canción (temas.ts). Con empate, el cuarto.
  // ALV PARTY: el anfitrión empezó un minijuego; esta Pantalla abre la TV del juego.
  const avisoParty = useAvisoParty(s.sala?.id);
  const podio = final ? marcador(final) : [];
  const ganador = podio.length && podio.filter(j => j.lugar === 1).length === 1 ? podio[0]!.id : null;
  const figuraGanador = ganador ? s.miembros.find(m => m.id === ganador)?.figura ?? null : null;
  const fondoGanador = useFondoTema(figuraGanador, "g").css;
  const idFinal = final ? s.partida?.id ?? "" : "";
  useEffect(() => {
    if (!idFinal || !figuraGanador) return;
    let vivo = true;
    void cancionesDe(figuraGanador).then(l => { if (vivo && l.length) tocarFanfarria(l[Math.floor(Math.random() * l.length)]!); });
    return () => { vivo = false; };
    // Una vez por partida terminada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idFinal, ganador]);
  const fondoTv = v ? <FondoPartida partida={s.partida?.id} v={v} />
    : fondoGanador ? <div className="d-bg a-fondo-alv a-fondo-tema" aria-hidden="true"><div className="a-fa-capa" style={{ "--arte-g": fondoGanador, "--arte-c": fondoGanador } as React.CSSProperties} /><div className="a-fa-capa" style={{ background: "linear-gradient(180deg, rgba(5,6,12,.55), rgba(5,6,12,.35) 40%, rgba(5,6,12,.7))" }} /></div>
    : final ? <FondoPartida escena="podio" /> : <FondoPared />;
  const marco = (hijos: React.ReactNode) => <RaizDS ancho className={"alv a-tv az pt"}>{fondoTv}{hijos}
    {!conMandos && <button type="button" className="cs-boton on tv-dejar" onClick={dejar} aria-label="Dejar de proyectar"><span aria-hidden="true">✕</span> Dejar de proyectar</button>}
    <AvisoLogro tv={s.sala?.id ?? ""} /><NieveTemporada /></RaizDS>;
  if (s.error || s.cerrada) return marco(<div className="lb-vacio a-tv-msj"><b>{s.cerrada ? "La sala se cerró" : "No se pudo abrir la pantalla"}</b>{s.error && <p>{s.error}</p>}<BotonMando b="x" grande className="pt-momento" onClick={() => ir("inicio")}>Ir al inicio</BotonMando></div>);
  if (!s.sala) return marco(<div className="lb-vacio a-tv-msj"><b>Abriendo la sala…</b></div>);
  const pid = s.partida?.id ?? "";
  // ALV Tablero: el minijuego de cada ronda se abre igual, con la partida en curso.
  if (avisoParty && (!v || (vMesa?.tablero && avisoParty.tablero?.partida === s.partida?.id))) return marco(<CargaParty aviso={avisoParty} rol="tv" soloMuestra />);

  if (v) {
    const ultima = esFinalDeJuego(v);
    const siguiente = ultima ? (vMesa?.anidada ? "Al tablero" : "Resultados") : "Siguiente";
    // Ceremonia de copas: sin ronda, marcador ni controles de partida; quien tiene el control puede cerrar la sala.
    const copas = v.juegoId === "copas";
    // Mesa con los personajes a los lados (Elías, 24 nov). El impostor ya pone a todos en su escena.
    // ALV Tablero: la ciudad ocupa todo y trae su propio marcador.
    const mandar = (t: "contestar" | "carta" | "pista", d: Record<string, unknown>) => jugada(pid, t, d);
    const secreto = s.secreto as { mio?: { respuesta?: string } | null } | null;
    // Lo secreto del anfitrión solo sale aquí si no trae celular; la respuesta del Jeopardy va tapada con su botón.
    const manejo: ManejoTv | undefined = conMandos ? { mandar, controlar: (q, d) => void control(pid, q, d), alComenzar: () => void control(pid, "comenzar"),
      mi: { yo: ses.uid, mio: traeCelular ? { respuesta: secreto?.mio?.respuesta } : secreto?.mio ?? null, miRespuesta: null, miMano: [] } } : undefined;
    const conMesa = !conEstudioRisa(v) && (!copas && !v.impostor && !v.aldeanos && !v.tablero && !v.navidad);
    const terminar = async () => { if (await confirmar({ titulo: "¿Terminar la partida?", texto: "Se reparten los puntos como van.", si: "Terminar", peligro: true })) { setPanel(false); setMenu(false); void control(pid, "terminar"); } };
    const cerrar = async () => { if (s.sala && await confirmar({ titulo: "¿Cerrar la sala?", texto: "Todos salen y la sesión termina.", si: "Cerrar sala", peligro: true })) { await enlace.cerrar(s.sala); ir("inicio"); } };
    return marco(<>
      <header className="a-tv-top">
        {!copas && <div className="lb-banner pt-banner tv-banner">
          {/* Late al cambiar de ronda (LetreroVivo, movimiento.css). */}
          <NumeroLetrero valor={v.ronda + (v.impostor?.etapa ?? "") + (v.aldeanos?.etapa ?? "")}>{v.aldeanos ? letreroAldea(v.aldeanos) : v.impostor?.etapa === "papeles" ? "La nave" : v.impostor ? `Vuelta ${v.ronda}` : `${v.ronda}/${v.totalRondas}`}</NumeroLetrero>
          <span className="lb-banner-t">{nombreJuego(v.juegoId)}</span>
        </div>}
        {vMesa && <FranjaTablero v={vMesa} />}
        <Conexion red={s.red} />
        {v.reloj && v.fase === "contestando" && <Reloj segundos={quedanS} total={v.reloj.total} pausado={v.pausada} style={{ position: "fixed", zIndex: 3, right: "3vw", top: "10vh", width: "clamp(80px, 15vh, 180px)", height: "clamp(80px, 15vh, 180px)" }} />}
      </header>
      <main className="a-tv-main">{conMesa ? <MesaJuego v={v} miembros={s.miembros} modo="tv"><EscenaTv v={v} miembros={s.miembros} sala={s.sala?.id} manejo={manejo} /></MesaJuego> : <EscenaTv v={v} miembros={s.miembros} sala={s.sala?.id} manejo={manejo} />}{v.fase === "revelada" && v.motor !== "trivia" && v.ausentes?.length > 0 && <p className="a-tv-sub">Sin respuesta en esta ronda: {v.ausentes.map(j => nombreDe(v, j)).join(", ")}</p>}</main>
      <EmotesVolando v={v} />
      {!copas && sinAnfitrion && <AnfitrionCaido nombre={s.miembros.find(m => m.id === s.sala?.anfitrionId)?.nombre ?? "el anfitrión"} relevo={relevo} tv />}
      {!copas && (!sinAnfitrion || relevo) && <EsperandoA v={v} vencida={esperaVencida} tv />}
      {!copas && <ComodinTv v={v} miembros={s.miembros} />}
      {/* Sin la barra de puntos al repartir papeles: tapaba la lista de quién ya vio el suyo. */}
      {!copas && !conMesa && !conEstudioRisa(v) && !v.tablero && !v.navidad && v.impostor?.etapa !== "papeles" && v.aldeanos?.etapa !== "papeles" && <footer className="a-tv-pie">
        <ul className="a-tv-marcador" aria-label="Marcador">
          {/* Fichas con la cabina de cada jugador (pantallas/lobby/Ficha.tsx) y sus puntos. */}
          {marcador(v).map(j => <li key={j.id} className="tv-ficha" style={varsColor(colorDe(j.id, v.jugadores.map(x => x.id)))}>
            <FichaJugador id={j.id} figura={s.miembros.find(m => m.id === j.id)?.figura} nombre={j.nombre} color={colorDe(j.id, v.jugadores.map(x => x.id))} tamano={v.jugadores.length > 5 ? 54 : 64}>
              <span className="fj-datos"><span><Ico id="trofeo" color /> <b>{j.puntos}</b></span>{(v.cartasEnMano[j.id] ?? 0) > 0 && <span><Ico id="rayo" color /> <b>{v.cartasEnMano[j.id]}</b></span>}</span>
            </FichaJugador>
          </li>)}
        </ul>
      </footer>}
      {herr && tengoControl && <Caja titulo="Herramientas" alCerrar={() => setHerr(false)}>{v.herramienta && v.fase === "contestando" && <><h3 className="ff-sub">A quién le toca</h3><ElegirHerramienta v={v} alMover={() => setHerr(false)} alElegir={herramienta => { setHerr(false); void control(pid, "admin-herramienta", { herramienta }); }} /></>}<h3 className="ff-sub">El fondo</h3><ElegirAmbiente /></Caja>}
      {menu && manejo && tengoControl && <div className="sm-tapa tv-menu" role="dialog" aria-modal="true" aria-label="Juego en pausa"><div>
        <h2>Pausa</h2>
        {(() => {
          const sale = (f?: () => unknown) => { setMenu(false); void Promise.resolve(control(pid, "reanudar")).then(f); };
          return <div className="tv-menu-b">
            <BotonMando b="x" grande onClick={() => sale()}>Seguir jugando</BotonMando>
            <BotonMando b="c" onClick={() => { setMenu(false); setPanel(true); }}>Puntos y jugadores</BotonMando>
            {vMesa?.anidada ? <BotonMando b="t" onClick={() => sale(() => control(pid, "tablero-mj-saltar", { ronda: vMesa.tablero!.ronda }))}>Saltar juego</BotonMando>
              : !v.tablero && !v.navidad && v.fase === "contestando" ? <BotonMando b="t" onClick={() => sale(() => control(pid, "saltar"))}>Saltar ronda</BotonMando> : null}
            <BotonMando b="o" onClick={() => void terminar()}>Terminar partida</BotonMando>
          </div>;
        })()}
      </div></div>}
      {v.pausada && !menu && <div className="a-tv-velo"><span className="tv-pausa">Pausa</span></div>}
      {ruleta && <div className="a-tv-velo" onClick={() => setRuleta(null)}><div className="d-pnl a-tv-ruleta"><img decoding="async" className="tv-ruleta-ico" src={`${import.meta.env.BASE_URL}arte/ui/configurar/herr-ruleta.webp`} alt="" /><span className="lb-banner-t">Ruleta de castigos</span><span className="dsp ol a-tv-t1">{ruleta.quien}</span><span className="a-tv-sub">{ruleta.texto}</span></div></div>}
      {tengoControl && copas && <div className="a-tv-respaldo" aria-label="Controles de respaldo"><button type="button" onClick={() => void cerrar()}>Cerrar sala</button></div>}
      {tengoControl && !copas && v.impostor?.etapa !== "papeles" && v.aldeanos?.etapa !== "papeles" && (
        <div className={"a-tv-respaldo" + (conMandos ? " firme" : "")} aria-label="Controles de respaldo">
          {conMandos && !v.pausada ? null
            : <button type="button" data-b={conMandos ? "start" : "t"} onClick={() => void control(pid, v.pausada ? "reanudar" : "pausar")}><Ficha b={conMandos ? "start" : "t"} /> {v.pausada ? "Seguir" : "Pausar"}</button>}
          {v.aldeanos?.etapa === "discusion" && v.fase === "contestando" && <button type="button" data-b="x" data-firme="" onClick={() => void control(pid, "discutir")}>¡A votar!</button>}
          {!conMandos && vMesa?.anidada && <button type="button" onClick={() => void control(pid, "tablero-mj-saltar", { ronda: vMesa.tablero!.ronda })}>Saltar juego</button>}
          {v.tablero || v.navidad ? null : v.fase === "contestando" ? !conMandos && <button type="button" data-b="c" onClick={() => void control(pid, "saltar")}><Ficha b="c" /> Saltar</button>
            : ultimaOportunidad(v) ? <button type="button" data-b="c" onClick={() => void control(pid, "saltar")}><Ficha b="c" /> No contestó</button>
            : !conMandos && <button type="button" data-b="x" onClick={() => void control(pid, "siguiente")}><Ficha b="x" /> {siguiente}</button>}
          {!conMandos && <button type="button" onClick={() => void terminar()}>Terminar</button>}
        </div>
      )}
      {/* Con mandos la pantalla queda limpia: qué abre R1 y L1, y «Siguiente» al terminar la ronda. START pausa sin anunciarse (Elías, 26 dic). */}
      {conMandos && tengoControl && !copas && !v.pausada && v.impostor?.etapa !== "papeles" && v.aldeanos?.etapa !== "papeles" && <>
        <div className="tv-pistas">
          {v.motor !== "fisico" && v.motor !== "tablero" && !tocaExplicar(v) && <PistaMando b="l1" onClick={() => setHerr(true)}>Herramientas</PistaMando>}
          {v.comodines && traeCelular && <PistaMando b="r1">Comodines</PistaMando>}
          <button type="button" className="tv-start" data-b="start" tabIndex={-1} aria-label="Pausa y opciones" onClick={() => { setMenu(true); void control(pid, "pausar"); }} />
        </div>
        {!v.tablero && !v.navidad && v.fase === "revelada" && !ultimaOportunidad(v) && <BotonMando b="x" grande className="tv-sig" onClick={() => void control(pid, "siguiente")}>{siguiente}</BotonMando>}
      </>}
      {conMandos && tengoControl && !copas && s.sala && <PausaSinMando key={pid} pausada={!!vMesa!.pausada} puede={!tocaExplicar(v) && !(ultima && v.fase === "revelada")} jugadores={vMesa!.jugadores.map(j => j.id)} miembros={s.miembros} codigo={s.sala.codigo} pausar={si => void control(pid, si ? "pausar" : "reanudar")} />}
      {panel && tengoControl && !copas && <PanelAdmin v={vMesa!} miembros={s.miembros} mandar={(q, d) => void control(pid, q, d)} alCerrar={() => { setPanel(false); if (conMandos && v.pausada) setMenu(true); }}
        alTerminar={() => void terminar()} />}
    </>);
  }

  // Lobby en la TV: la misma pared de piezas, podios y placas que en los celulares, sin botones.
  if (!final) {
    const pr = preparados(s.miembros), lugares = lugaresLobby(ordenados);
    const conQr = !vivoTv && !!s.sala && !esLocal(s.sala.id) && s.miembros.length < CUPO_LOBBY;
    return (
      <RaizDS ancho className="alv a-tv az lb tv-lb">
        <FondoLobby foro={foroDeLugares(lugares, .58)} fiesta={fiesta} />
        <div className="a-scroll"><div className="lb-caja">
          <section className="lb-escenario"><Pedestales miembros={ordenados} lugares={lugares} vida="tv" sala={s.sala?.id} /></section>
          <header className="lb-top">
            <div className={"lb-banner" + (pr.todos ? " todos" : "")} role="status" aria-live="polite">
              <NumeroLetrero valor={s.miembros.length} conocido={s.miembros.length > 0}>{s.miembros.length}/{CUPO_LOBBY}</NumeroLetrero>
              <span className="lb-banner-t">{pr.todos ? "¡Todos listos!" : `${pr.listos} listo${pr.listos === 1 ? "" : "s"}`}</span>
            </div>
            <span className="lb-red"><Conexion red={s.red} /></span>
          </header>
        </div></div>
        {vivoTv && <div className="cv-tv"><ConfigEnVivo e={vivoTv} grande /></div>}
        {/* QR para unirse (solo en línea y con lugar): el celular entra con su nombre y elige su personaje. */}
        {!vivoTv && <div className="tv-lb-tira">
          {conQr && <QrUnirse codigo={s.sala.codigo} />}
          {(pr.todos || !conQr) && <p className="lb-espera">{pr.todos ? "El administrador arma la partida" : "Abre ALV en tu celular y toca «¡Jugar!»"}</p>}
        </div>}
        <button type="button" className="cs-boton on tv-dejar" onClick={dejar} aria-label="Dejar de proyectar"><span aria-hidden="true">✕</span> Dejar de proyectar</button>
        <AvisoLogro tv={s.sala?.id ?? ""} />
      </RaizDS>
    );
  }

  return marco(<>
    {vivoTv && <div className="cv-tv"><ConfigEnVivo e={vivoTv} grande /></div>}
    <header className="a-tv-top">
      <div className="lb-banner pt-banner tv-banner">
        <span className="lb-banner-n">{s.miembros.length}/{CUPO_LOBBY}</span>
        <span className="lb-banner-t">Resultados · {nombreJuego(final.juegoId)}</span>
        <small className="lb-banner-s">Marquen «¡Listo!» para la siguiente</small>
      </div>
      <Conexion red={s.red} />
    </header>
    <main className="a-tv-main a-tv-lobby"><Posiciones v={final} miembros={s.miembros} grande /></main>
  </>);
}
