// La Pantalla (#/tv/código): la laptop o TV que todos ven. No juega: corre el motor y dibuja lo público.
// Sin QR (Elías, 18 nov): quien abre ALV entra al lobby único con «¡Jugar!». Tiene controles de respaldo para quien tiene el control.
import { TemporadaNavidad } from "../../pantallas/navidad/Navidad";
import { useCuentaAtras } from "../../app/sonidosPartida";
import { AnfitrionCaido, EsperandoA } from "../../juegos/general/espera";
import { useEffect, useMemo, useState } from "react";
import { nivelYAro, useMiAro, useNivelesSala } from "../../servicios/aros";
import { usePublicarNiveles } from "../../pantallas/medallon/nivelesPantalla";
import { cancionesDe, useFondoTema } from "../../app/temas";
import { sinMusica, tocarFanfarria, useMusicaPartida } from "../../app/musica";
import { RaizDS, Reloj } from "../../ds";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { enlace, esLocal } from "../../servicios/enlace";
import { EscenaTv } from "../../juegos/general/tv";
import { EmotesVolando } from "../../juegos/general/Emotes";
import { ComodinTv } from "../../juegos/general/ComodinTv";
import { esPublico, marcador, nombreDe, nombreJuego, ultimaOportunidad } from "../../juegos/general/texto";
import { Conexion, useDespierta, usePantalla, useQuedan, useVencida } from "../../pantallas/Sala";
import { Posiciones, esFinalDeJuego } from "../../juegos/general/Copas";
import { confirmar } from "../../pantallas/comun";
import { FichaJugador } from "../../pantallas/lobby/Ficha";
import { QrUnirse } from "../../pantallas/lobby/QrUnirse";
import { FondoCuarto, FondoMesa } from "../../pantallas/lobby/Cuarto";
import { FondoEscenario } from "../../pantallas/Fondos";
import { escucharSalirPantalla, latidosEnSala } from "../../servicios/difusion";
import { anfitrionCaido } from "../../app/presencia";
import { ConfigEnVivo, useConfigEnVivo } from "../../pantallas/ConfigEnVivo";
import { MesaJuego } from "../../pantallas/MesaJuego";
import "../../pantallas/lobby/cast.css";
import { colorDe, varsColor } from "../../app/colorJugador";
import { CUPO_LOBBY, Pedestales, TodosListos, lugaresSala, preparados } from "../../pantallas/SalaEspera";
import { claseLobby, LOBBY_NUEVO } from "../../pantallas/lobby/version";
import { Confeti, NumeroLetrero, useCelebracion } from "../../pantallas/LetreroVivo";
import "../../pantallas/azotea/azotea.css";
import "../../pantallas/perfil/perfil.css";
import "../../pantallas/lobby/lobby.css";
import { useColoresSala } from "../../pantallas/lobby/colores";
import { useSala } from "../sala";
import { AvisoLogro } from "../../pantallas/AvisoLogro";
import { control, useMotor } from "./motor";
import { CargaParty, useAvisoParty } from "../../pantallas/party/CargaParty";
import { useGestosSala } from "../../servicios/gestosSala";
import { letreroAldea } from "../../juegos/aldeanos/logica";

export function PantallaTv({ codigo }: { codigo: string }) {
  const ses = useSesion();
  const s = useSala(codigo, ses.uid);
  // Aro y medalla de nivel de cada quien en todos los medallones de la TV (072; sin ella, aro blanco).
  const nivelesTv = useNivelesSala(esLocal(s.sala?.id) ? null : s.sala?.id ?? null, s.miembros.map(m => m.id));
  const miAroTv = useMiAro();
  const nivelDeTv = useMemo(() => (id: string) => nivelYAro(nivelesTv, id, ses.uid, ses.nivel, miAroTv), [nivelesTv, ses.uid, ses.nivel, miAroTv]);
  usePublicarNiveles(nivelDeTv);
  const ordenados = useColoresSala(s.sala, s.miembros);
  // La TV solo escucha los gestos de los jugadores (no tiene figura propia).
  useGestosSala(s.sala?.id, "", s.miembros);
  const tengoControl = !!s.sala && s.sala.anfitrionId === ses.uid;
  // El motor corre siempre en el celular del anfitrión (Elías, 24 nov); la Pantalla solo muestra. Las salas viejas
  // «con pantalla» (modo tv) siguen corriéndolo aquí.
  useMotor(s.sala, s.partida, tengoControl && s.sala?.modo === "tv", s.tic);
  useDespierta(true);
  usePantalla(s.sala, true, true); // se anota como la Pantalla: los celulares saben si está
  const v = s.partida && !s.partida.terminada && esPublico(s.partida.estado) ? s.partida.estado : null;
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
    return latidosEnSala(salaId, "", false, ids => {
      setOyendo(a => (a.join() === ids.join() ? a : ids));
      setOidos(a => (ids.every(id => a.has(id)) ? a : new Set([...a, ...ids])));
    });
  }, [salaId]);
  const sinAnfitrion = s.sala?.modo === "mesa" && !!v && anfitrionCaido(s.sala.anfitrionId, oidos, oyendo, v.control ?? undefined);
  const relevo = sinAnfitrion ? s.miembros.find(m => m.relevo && oyendo.includes(m.id))?.nombre : undefined;
  // Si esta pantalla es del anfitrión, también anuncia el lobby.
  useEffect(() => { if (!s.sala || !tengoControl) return; return enlace.anunciarLobby(s.sala); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [s.sala?.id, tengoControl]);
  const [ruleta, setRuleta] = useState<{ quien: string; texto: string } | null>(null);
  const nRuleta = v?.ruleta?.n ?? 0;
  useEffect(() => {
    if (!v?.ruleta || nRuleta === 0) return;
    setRuleta({ quien: nombreDe(v, v.ruleta.jugador), texto: v.ruleta.texto });
    const t = setTimeout(() => setRuleta(null), 9000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nRuleta]);

  // Con el estilo del lobby (Elías, 23 nov): el cuarto de fondo y los componentes de cada juego en vidrio (`az pt`).
  // En partida, el fondo es el escenario elegido (Elías, 24 nov); en el lobby y las copas, el cuarto.
  const escPartida = v && v.juegoId !== "copas" && v.escenario ? v.escenario : null;
  // En el lobby, la TV muestra en grande lo que el anfitrión va armando.
  const vivoTv = useConfigEnVivo(s.sala?.id, !v);
  // Dejar de proyectar (Elías, 24 nov): este aparato vuelve a ser normal. También si el anfitrión lo pide desde su celular.
  const dejar = () => ir(s.sala ? "sala" : "inicio", s.sala?.codigo);
  // «¡Todos listos!» se celebra solo al pasar a todos listos, no al abrir la TV con todos listos.
  const fiesta = useCelebracion(s.sala && s.miembros.length ? preparados(s.miembros).todos : null);
  useEffect(() => { if (!s.sala) return; return escucharSalirPantalla(s.sala.id, dejar); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [s.sala?.id]);
  // Resultados (Elías, 26 nov): el fondo del tema del ganador y ~8 s de su canción (temas.ts). Con empate, el cuarto.
  // ALV PARTY: el anfitrión empezó un minijuego; esta Pantalla enseña el tutorial y abre la TV del juego.
  const [avisoParty] = useAvisoParty(s.sala?.id);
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
  const fondoTv = escPartida ? <FondoEscenario escenario={escPartida} />
    : fondoGanador ? <div className="d-bg a-fondo-alv a-fondo-tema" aria-hidden="true"><div className="a-fa-capa" style={{ "--arte-g": fondoGanador, "--arte-c": fondoGanador } as React.CSSProperties} /><div className="a-fa-capa" style={{ background: "linear-gradient(180deg, rgba(5,6,12,.55), rgba(5,6,12,.35) 40%, rgba(5,6,12,.7))" }} /></div>
    : <FondoMesa />;
  const marco = (hijos: React.ReactNode) => <RaizDS ancho className={"alv a-tv az pt" + (escPartida ? " pt-esc" : "")}>{fondoTv}{hijos}
    <button type="button" className="cs-boton on tv-dejar" onClick={dejar} aria-label="Dejar de proyectar"><span aria-hidden="true">✕</span> Dejar de proyectar</button>
    <AvisoLogro tv={s.sala?.id ?? ""} /><TemporadaNavidad /></RaizDS>;
  if (s.error || s.cerrada) return marco(<div className="lb-vacio a-tv-msj"><b>{s.cerrada ? "La sala se cerró" : "No se pudo abrir la pantalla"}</b>{s.error && <p>{s.error}</p>}<button type="button" className="lb-listo" onClick={() => ir("inicio")}>Ir al inicio</button></div>);
  if (!s.sala) return marco(<div className="lb-vacio a-tv-msj"><b>Abriendo la sala…</b></div>);
  const pid = s.partida?.id ?? "";
  // ALV Tablero: el minijuego de cada ronda se abre igual, con la partida en curso.
  if (avisoParty && (!v || (v.tablero && avisoParty.tablero?.partida === s.partida?.id))) return marco(<CargaParty aviso={avisoParty} rol="tv" />);

  if (v) {
    const ultima = esFinalDeJuego(v);
    // Ceremonia de copas: sin ronda, marcador ni controles de partida; quien tiene el control puede cerrar la sala.
    const copas = v.juegoId === "copas";
    // Mesa con los personajes a los lados (Elías, 24 nov). El impostor ya pone a todos en su escena.
    // ALV Tablero: la ciudad ocupa todo y trae su propio marcador.
    const conMesa = !copas && !v.impostor && !v.aldeanos && !v.tablero && !v.navidad;
    const cerrar = async () => { if (s.sala && await confirmar({ titulo: "¿Cerrar la sala?", texto: "Todos salen y la sesión termina.", si: "Cerrar sala", peligro: true })) { await enlace.cerrar(s.sala); ir("inicio"); } };
    return marco(<>
      <header className="a-tv-top">
        {!copas && <div className="lb-banner pt-banner tv-banner">
          {/* Late al cambiar de ronda (LetreroVivo, movimiento.css). */}
          <NumeroLetrero valor={v.ronda + (v.impostor?.etapa ?? "") + (v.aldeanos?.etapa ?? "")}>{v.aldeanos ? letreroAldea(v.aldeanos) : v.impostor?.etapa === "papeles" ? "La nave" : v.impostor ? `Vuelta ${v.ronda}` : `${v.ronda}/${v.totalRondas}`}</NumeroLetrero>
          <span className="lb-banner-t">{nombreJuego(v.juegoId)}</span>
        </div>}
        <Conexion red={s.red} />
        {v.reloj && v.fase === "contestando" && <Reloj segundos={quedanS} total={v.reloj.total} pausado={v.pausada} style={{ width: "6.5em", height: "6.5em" }} />}
      </header>
      <main className="a-tv-main">{conMesa ? <MesaJuego v={v} miembros={s.miembros} modo="tv"><EscenaTv v={v} miembros={s.miembros} sala={s.sala?.id} /></MesaJuego> : <EscenaTv v={v} miembros={s.miembros} sala={s.sala?.id} />}{v.fase === "revelada" && v.ausentes?.length > 0 && <p className="a-tv-sub">Sin respuesta en esta ronda: {v.ausentes.map(j => nombreDe(v, j)).join(", ")}</p>}</main>
      <EmotesVolando v={v} />
      {!copas && sinAnfitrion && <AnfitrionCaido nombre={s.miembros.find(m => m.id === s.sala?.anfitrionId)?.nombre ?? "el anfitrión"} relevo={relevo} tv />}
      {!copas && (!sinAnfitrion || relevo) && <EsperandoA v={v} vencida={esperaVencida} tv />}
      {!copas && <ComodinTv v={v} miembros={s.miembros} />}
      {/* Sin la barra de puntos al repartir papeles: tapaba la lista de quién ya vio el suyo. */}
      {!copas && !conMesa && !v.tablero && !v.navidad && v.impostor?.etapa !== "papeles" && v.aldeanos?.etapa !== "papeles" && <footer className="a-tv-pie">
        <ul className="a-tv-marcador" aria-label="Marcador">
          {/* Fichas con la cabina de cada jugador (pantallas/lobby/Ficha.tsx) y sus puntos. */}
          {marcador(v).map(j => <li key={j.id} className="tv-ficha" style={varsColor(colorDe(j.id, v.jugadores.map(x => x.id)))}>
            <FichaJugador id={j.id} figura={s.miembros.find(m => m.id === j.id)?.figura} nombre={j.nombre} color={colorDe(j.id, v.jugadores.map(x => x.id))} tamano={v.jugadores.length > 5 ? 54 : 64}>
              <span className="fj-datos"><span>🏆 <b>{j.puntos}</b></span>{(v.cartasEnMano[j.id] ?? 0) > 0 && <span>⚡ <b>{v.cartasEnMano[j.id]}</b></span>}</span>
            </FichaJugador>
          </li>)}
        </ul>
      </footer>}
      {v.pausada && <div className="a-tv-velo"><span className="tv-pausa">Pausa</span></div>}
      {ruleta && <div className="a-tv-velo" onClick={() => setRuleta(null)}><div className="d-pnl a-tv-ruleta"><img decoding="async" className="tv-ruleta-ico" src={`${import.meta.env.BASE_URL}arte/ui/configurar/herr-ruleta.webp`} alt="" /><span className="lb-banner-t">Ruleta de castigos</span><span className="dsp ol a-tv-t1">{ruleta.quien}</span><span className="a-tv-sub">{ruleta.texto}</span></div></div>}
      {tengoControl && copas && <div className="a-tv-respaldo" aria-label="Controles de respaldo"><button type="button" onClick={() => void cerrar()}>Cerrar sala</button></div>}
      {tengoControl && !copas && v.impostor?.etapa !== "papeles" && v.aldeanos?.etapa !== "papeles" && (
        <div className="a-tv-respaldo" aria-label="Controles de respaldo">
          <button type="button" onClick={() => void control(pid, v.pausada ? "reanudar" : "pausar")}>{v.pausada ? "Seguir" : "Pausar"}</button>
          {v.aldeanos?.etapa === "discusion" && v.fase === "contestando" && <button type="button" onClick={() => void control(pid, "discutir")}>¡A votar!</button>}
          {v.tablero || v.navidad ? null : v.fase === "contestando" ? <button type="button" onClick={() => void control(pid, "saltar")}>Saltar</button>
            : ultimaOportunidad(v) ? <button type="button" onClick={() => void control(pid, "saltar")}>No contestó</button>
            : <button type="button" onClick={() => void control(pid, "siguiente")}>{ultima ? "Resultados" : "Siguiente"}</button>}
          <button type="button" onClick={() => void confirmar({ titulo: "¿Terminar la partida?", texto: "Se reparten los puntos como van.", si: "Terminar", peligro: true }).then(ok => { if (ok) void control(pid, "terminar"); })}>Terminar</button>
        </div>
      )}
    </>);
  }

  // Lobby nuevo en la TV (Elías, 26 nov): el mismo cuarto, cabinas, plataformas, J1/J2 y barra de nombres que en los
  // celulares, sin paneles ni botones. Los resultados de la partida anterior siguen con la vista de siempre.
  if (!final && LOBBY_NUEVO) {
    const pr = preparados(s.miembros);
    return (
      <RaizDS ancho className={"alv a-tv az lb tv-lb" + claseLobby}>
        <FondoCuarto />
        <div className="a-scroll"><div className="lb-caja">
          <header className="lb-top">
            <div className={"lb-banner" + (pr.todos ? " todos" : "") + (fiesta ? " mov-celebra" : "")} role="status" aria-live="polite">
              <NumeroLetrero valor={s.miembros.length} conocido={s.miembros.length > 0}>{s.miembros.length}/{CUPO_LOBBY}</NumeroLetrero>
              <span className="lb-banner-t">{pr.todos ? "¡Todos listos!" : `${pr.listos} listo${pr.listos === 1 ? "" : "s"}`}</span>
              <small className="lb-banner-s">{pr.todos ? "El administrador arma la partida" : esLocal(s.sala?.id) ? "Abre ALV en tu celular y toca «¡Jugar!»" : "Escanea el QR con tu celular para unirte"}</small>
            </div>
            {fiesta && <Confeti />}
            <span className="lb-red"><Conexion red={s.red} /></span>
          </header>
          <section className="lb-escenario" style={{ "--lugares": lugaresSala(ordenados.length) } as React.CSSProperties}>
            <Pedestales miembros={ordenados} className="lb-pedestales" fiesta={{ escenarios: true }} vida="tv" sala={s.sala?.id} />
          </section>
        </div></div>
        {vivoTv && <div className="cv-tv"><ConfigEnVivo e={vivoTv} grande /></div>}
        {/* QR para unirse (solo en línea y con lugar): el celular entra con su nombre y elige su personaje. */}
        {!vivoTv && s.sala && !esLocal(s.sala.id) && s.miembros.length < CUPO_LOBBY && <QrUnirse codigo={s.sala.codigo} />}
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
        <span className="lb-banner-t">{final ? `Resultados · ${nombreJuego(final.juegoId)}` : `${s.miembros.filter(m => m.listo).length} listos`}</span>
        <small className="lb-banner-s">{final ? "Marquen «¡Listo!» para la siguiente" : "Abre ALV en tu celular y toca «¡Jugar!»"}</small>
      </div>
      <Conexion red={s.red} />
    </header>
    <main className="a-tv-main a-tv-lobby">
      {final ? <Posiciones v={final} miembros={s.miembros} grande /> : (
        <div className="a-tv-elenco">
          <Pedestales miembros={ordenados} className="lb-pedestales" fiesta={{ escenarios: true }} vida="tv" sala={s.sala?.id} />
          {!s.miembros.length && <span className="dsp ol a-tv-t2">Abre ALV y toca «¡Jugar!» para entrar</span>}
        </div>
      )}
      <TodosListos miembros={s.miembros} />
    </main>
  </>);
}
