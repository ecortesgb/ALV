// ALV PARTY (Competitivo; Elías, 27 nov 2026): #/party/código. El configurador de los Mini-Juegos.
// Pasos (Elías, 27 nov noche): juego (por categoría o directo en el selector giratorio) → modo (solo si el juego lo pide)
// → escenario, y empieza. Proyectar se elige en el lobby: si la sala tiene Pantalla, el juego se abre ahí y cada celular
// queda como mando; si no, este aparato muestra el juego. Lo abre CargaParty; las reglas las explica Don ALVur ahí mismo.
// XP y monedas las da el servidor al terminar (049/054); los logros salen de los resultados guardados (055).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { modoPedido, olvidarPedido, pedidoDe } from "../../app/pedidoJuego";
import { abrirJuego } from "../../app/marco";
import { siguienteJuego, tituloSerie, useSerie } from "../../app/serie";
import { partidaDeSerie } from "../catalogo/serieAbrir";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import {
  AMBIENTES_PARTY, CLIMAS_PARTY, ESCENARIOS_PISTA, LUGARES_CIUDAD, LUGARES_PARTY, MAX_JUGADORES_PARTY, MINIJUEGOS, miniDe, motivoParty, salaParty,
  type AvisoParty, type ConfigParty, type ModalidadParty, type IdAmbiente, type IdClima, type IdLugar, type IdMini,
} from "../../content/party";
import { elegirCopa, tamanosCopa } from "../../content/copa";
import { NIVELES_RIVAL, RIVALES_SOLO, type NivelRival } from "../../content/rivales";
import { urlSolo } from "../../content/party";
import { personajeDeFigura } from "../../personajes/integracion";
import { useSala } from "../../roles/sala";
import { useLatido } from "../../app/latido";
import { usePantallaMando } from "../../app/pantallaMando";
import { sostenidos } from "../../servicios/aparato";
import { usePantalla } from "../Sala";
import { srcArte } from "../TarjetasConfig";
import { Marco, Vacio, aviso } from "../comun";
import { Ico, type IcoId } from "../../ds/Ico";
import { BotonAtras, BotonMando, Gatillo } from "../azotea/Mando";
import { FondoPartida } from "../../foro/FondoPartida";
import { CargaParty, EscuchaParty, avisarParty } from "./CargaParty";
import "../azotea/azotea.css";
import "../perfil/perfil.css";
import "../configurar.css";
import "../configurar-az.css";
import "../vitrinas.css";
import "../../foro/fondo-partida.css";
import "./party.css";

const CLAVE = "alv-party-ultima";
function leerUltima(): Partial<ConfigParty> {
  try {
    const valor = JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<ConfigParty>;
    return valor && typeof valor === "object" ? valor : {};
  } catch { return {}; }
}
function guardarUltima(c: ConfigParty) {
  try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch { /* sin almacenamiento */ }
}

type Opcion<T extends string> = { id: T; nombre: string; texto: string };
/** Foto de cada opción, hecha con las escenas del juego (tools/…/vistas.html). «Al azar» y «Mezcla» no tienen: enseñan varias. */
const VISTA = (grupo: "lugar" | "hora" | "clima", id: string) => srcArte(`party/vistas/${grupo}-${id}.webp`);
const AL_AZAR = ["azar", "mezcla"];

/** El configurador. No habla con la base: devuelve la configuración con `alComenzar`. */
export function ConfigurarParty({ alComenzar, alCancelar, aviso: nota, solo, pedido, solaCon, jugadoresHumanos, modo, deSerie, cpuSala = 0 }: { /** Los CPU que ya están en el lobby. */ cpuSala?: number; /** Modalidad escogida antes del juego. */ modo?: string | null; /** Juego de un torneo: minijuego y formato fijos, con los CPU de la sala. */ deSerie?: { titulo: string; cpu: number }; /** «Juego rápido»: empieza de una vez, con esta gente contando a quien juega. */ solaCon?: number | null; /** El minijuego que se eligió en el celular («copa»: cuántos). */ pedido?: string | null; alComenzar: (c: ConfigParty) => void; alCancelar: () => void; aviso?: string; jugadoresHumanos?: number;
  /** Jugar solo: el nivel de los rivales y cómo cambiarlo. */ solo?: { nivel: NivelRival; alNivel: (n: NivelRival) => void } }) {
  const ultima = useRef(leerUltima()).current;
  // El formato y los equipos se escogen antes (ElegirModalidad); aquí solo se ajusta el partido.
  const formato: NonNullable<ConfigParty["formato"]> = pedido === "copa" ? "torneo" : modo === "mejor3" ? "mejor3" : "normal", torneo = formato === "torneo";
  const modalidad: ModalidadParty = modo === "parejas" || modo === "equipos" ? modo : "solos";
  const minis = modalidad === "solos" ? MINIJUEGOS : MINIJUEGOS.filter(x => x.modalidades?.includes(modalidad));
  const [juego, setJuego] = useState<IdMini>(minis.find(x => x.id === (pedido && pedido !== "copa" ? pedido : ultima.juego))?.id ?? minis[0]!.id);
  const [ambiente, setAmbiente] = useState<IdAmbiente>(AMBIENTES_PARTY.some(a => a.id === ultima.ambiente) ? ultima.ambiente! : AMBIENTES_PARTY[0]!.id);
  const [clima, setClima] = useState(() => CLIMAS.find(x => x.id === ultima.clima)?.id ?? CLIMAS[0]!.id);
  const [lugar, setLugar] = useState<IdLugar>(LUGARES_PARTY.some(l => l.id === ultima.lugar) ? ultima.lugar! : "mezcla");
  const maxCpu = Math.max(solo ? 1 : 0, MAX_JUGADORES_PARTY - Math.max(1, jugadoresHumanos ?? 1));
  // Tú solo siempre llevas al menos un rival: sin él no habría contra quién jugar.
  const minCpu = solo || jugadoresHumanos === 1 ? 1 : 0;
  const [cpu, setCpu] = useState(() => Math.max(minCpu, Math.min(maxCpu, deSerie ? deSerie.cpu : solaCon ? solaCon - 1 : cpuSala || (jugadoresHumanos === 1 ? ultima.cpu || RIVALES_SOLO : ultima.cpu ?? (solo ? RIVALES_SOLO : 0)))));
  useEffect(() => setCpu(n => Math.min(maxCpu, Math.max(minCpu, n))), [maxCpu, minCpu]);
  const [nivel, setNivel] = useState<NivelRival>(() => ultima.nivel ?? "normal");
  const [tamanoCopa, setTamanoCopa] = useState(() => (ultima.copa?.length && tamanosCopa().includes(ultima.copa.length) ? ultima.copa.length : tamanosCopa()[0]!));
  const actual = miniDe(juego)!, pelea = !!actual.lugares && !torneo;
  const escenarios = torneo ? [] : pelea ? ESCENARIOS_PISTA : LUGARES_CIUDAD;
  const idEscenario = escenarios.some(x => x.id === lugar) ? lugar : "mezcla";
  const comenzar = () => {
    const listaCopa = torneo ? (ultima.copa?.length === tamanoCopa ? ultima.copa : elegirCopa(tamanoCopa)) : undefined;
    const c: ConfigParty = { juego: listaCopa?.[0] ?? juego, ambiente, clima, formato, cpu, ...(cpu > 0 ? { nivel: solo?.nivel ?? nivel } : {}), modalidad: listaCopa || !actual.modalidades?.includes(modalidad) ? "solos" : modalidad, lugar: listaCopa ? "mezcla" : idEscenario, ...(listaCopa ? { copa: listaCopa } : {}) };
    const motivo = motivoParty(c);
    if (motivo) { aviso(motivo); return; }
    if (!listaCopa) guardarUltima(c);
    alComenzar(c);
  };
  const sola = useRef(!!solaCon);
  useEffect(() => { if (sola.current) { sola.current = false; comenzar(); } }); // al montar
  const cambiarJuego = (d: number) => { const i = minis.findIndex(x => x.id === juego); setJuego(minis[(i + d + minis.length) % minis.length]!.id); sonar("clic"); };
  const nivelRival = solo?.nivel ?? nivel, ponNivel = solo?.alNivel ?? setNivel;
  // Un ajuste a la vez (Elías, 27 dic 2026: tres filas de fotos juntas estorbaban). Arriba y abajo cambian de ajuste, de lado se elige, y el fondo enseña cómo queda.
  const foto = (grupo: Grupo, l: readonly Opcion<string>[]) => l.map(x => ({ id: x.id, nombre: x.nombre, fotos: AL_AZAR.includes(x.id) ? l.filter(y => !AL_AZAR.includes(y.id)).slice(0, 4).map(y => VISTA(grupo, y.id)) : [VISTA(grupo, x.id)] }));
  const numeros = (l: number[]) => l.map(n => ({ id: String(n), nombre: String(n) }));
  const ajustes: Ajuste[] = [
    ...(torneo ? [{ titulo: "Juegos", icono: "lista" as const, items: numeros(tamanosCopa()), puesto: String(tamanoCopa), poner: (x: string) => setTamanoCopa(Number(x)) }] : []),
    ...(escenarios.length > 1 ? [{ titulo: "Lugar", icono: "foco" as const, items: foto("lugar", escenarios), puesto: idEscenario, poner: (x: string) => setLugar(x as IdLugar) }] : []),
    { titulo: "Hora", icono: "reloj", items: foto("hora", AMBIENTES_PARTY), puesto: ambiente, poner: x => setAmbiente(x as IdAmbiente) },
    { titulo: "Clima", icono: "lluvia", items: foto("clima", CLIMAS), puesto: clima, poner: x => setClima(x as IdClima) },
    { titulo: "Rivales CPU", icono: "control", items: numeros(Array.from({ length: maxCpu - minCpu + 1 }, (_, i) => minCpu + i)), puesto: String(cpu), poner: x => setCpu(Number(x)) },
    ...(cpu > 0 ? [{ titulo: "Nivel", icono: "fuerza" as const, items: NIVELES_RIVAL.map(x => ({ id: x.id, nombre: x.nombre })), puesto: nivelRival, poner: (x: string) => ponNivel(x as NivelRival) }] : []),
  ];
  const [abierto, setAbierto] = useState(0), va = Math.min(abierto, ajustes.length - 1), este = ajustes[va]!;
  const cambiaAjuste = (d: number) => { setAbierto((va + d + ajustes.length) % ajustes.length); sonar("clic"); };
  const mueve = (d: number) => { const l = este.items, i = l.findIndex(x => x.id === este.puesto); este.poner(l[(i + d + l.length) % l.length]!.id); sonar("clic"); };
  /** Escenario, hora y clima de un jalón. La gente y el nivel se quedan como están. */
  const sorpresa = () => { const una = <T extends { id: string }>(l: readonly T[]) => { const x = l.filter(y => !AL_AZAR.includes(y.id)); return x[Math.floor(Math.random() * x.length)]!.id; };
    if (escenarios.length > 1) setLugar(una(escenarios) as IdLugar); setAmbiente(una(AMBIENTES_PARTY) as IdAmbiente); setClima(una(CLIMAS) as IdClima); sonar("exito"); };
  return (
    <div className="cfg pt pp" data-mando style={{ "--vc": actual.color } as CSSProperties}>
      <Escena lugares={escenarios.map(x => x.id)} lugar={idEscenario} hora={ambiente} clima={clima} />
      <header className="pp-top"><BotonAtras onClick={alCancelar} /><h1>{deSerie?.titulo ?? (torneo ? "Torneo" : modalidad === "solos" ? "Arma el partido" : modalidad === "parejas" ? "Por parejas" : "Por equipos")}</h1><BotonMando b="t" onClick={sorpresa}>Sorpréndeme</BotonMando></header>
      <section className="pp-juego" aria-label="Minijuego">
        <img key={actual.id} src={srcArte(torneo ? "party/copa.webp" : actual.portada)} alt="" draggable={false} decoding="async" />
        <div aria-live="polite"><h2>{torneo ? "Copa ALV" : actual.nombre}</h2><p>{torneo ? `${tamanoCopa} minijuegos seguidos, con puntos.` : actual.descripcion}</p></div>
        {!torneo && !deSerie && minis.length > 1 && <span className="pp-otros"><button type="button" data-b="l1" aria-label="Minijuego anterior" onClick={() => cambiarJuego(-1)}><Gatillo b="l1" /></button><b>Otro juego</b><button type="button" data-b="r1" aria-label="Minijuego siguiente" onClick={() => cambiarJuego(1)}><Gatillo b="r1" /></button></span>}
      </section>
      <div className="pp-menu" role="tablist" aria-label="Ajustes del partido" data-tira="">
        {ajustes.map((a, i) => <button key={a.titulo} type="button" role="tab" aria-selected={i === va} onClick={() => { setAbierto(i); sonar("clic"); }}><Ico id={a.icono} /><span>{a.titulo}</span><b>{a.items.find(x => x.id === a.puesto)?.nombre}</b></button>)}
        <button type="button" className="pp-flecha" data-ir="arr" tabIndex={-1} aria-label="Ajuste anterior" onClick={() => cambiaAjuste(-1)} /><button type="button" className="pp-flecha" data-ir="aba" tabIndex={-1} aria-label="Ajuste siguiente" onClick={() => cambiaAjuste(1)} />
      </div>
      <Tira ajuste={este} mueve={mueve} />
      <footer className="pp-pie"><p aria-live="polite">{nota ?? "Así se verá la partida. Cambia lo que quieras y empieza."}</p><BotonMando b="x" grande autoFocus onClick={comenzar}>Empezar</BotonMando></footer>
    </div>
  );
}
const CLIMAS = CLIMAS_PARTY.filter(x => x.id !== "seco");

/** Cómo se verá: el escenario escogido, con la luz de la hora y el clima encima. Lo que va al azar se va turnando. */
function Escena({ lugares, lugar, hora, clima }: { lugares: readonly IdLugar[]; lugar: IdLugar; hora: IdAmbiente; clima: IdClima }) {
  const [k, setK] = useState(0), azar = [lugar, hora, clima].some(x => AL_AZAR.includes(x));
  useEffect(() => { if (!azar) return; const t = setInterval(() => setK(n => n + 1), 2200); return () => clearInterval(t); }, [azar]);
  const de = <T extends string>(x: T, l: readonly T[]): T => { const r = l.filter(y => !AL_AZAR.includes(y)); return AL_AZAR.includes(x) && r.length ? r[k % r.length]! : x; };
  const sitio = lugares.length ? de(lugar, lugares) : "ciudad", h = de(hora, AMBIENTES_PARTY.map(x => x.id)), c = de(clima, CLIMAS.map(x => x.id));
  return <div className="pp-escena" data-hora={h} data-clima={c} aria-hidden="true"><img key={sitio} src={VISTA("lugar", sitio)} alt="" draggable={false} decoding="async" /><i className="pp-luz" /><i className="pp-cielo" /></div>;
}

type Grupo = "lugar" | "hora" | "clima";
interface Ajuste { titulo: string; icono: IcoId; items: { id: string; nombre: string; fotos?: string[] }[]; puesto: string; poner: (x: string) => void }
/** Las opciones del ajuste abierto, con la elegida al centro. Se pasa con las flechas del mando, las de los lados o el dedo. */
function Tira({ ajuste: a, mueve }: { ajuste: Ajuste; mueve: (d: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const f = ref.current, b = f?.querySelector<HTMLElement>("[aria-pressed=true]"); if (f && b) f.scrollTo({ left: b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); }, [a.puesto, a.titulo]);
  const lado = (d: number) => <button type="button" className="pp-lado" data-ir={d < 0 ? "izq" : "der"} aria-label={`${a.titulo}: ${d < 0 ? "anterior" : "siguiente"}`} onClick={() => mueve(d)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg></button>;
  return <section className={"pp-tira" + (a.items[0]?.fotos ? "" : " letras")} aria-label={a.titulo} data-tira="">{lado(-1)}
    <div key={a.titulo} ref={ref}>{a.items.map(x => <button key={x.id} type="button" tabIndex={-1} aria-pressed={x.id === a.puesto} aria-label={`${a.titulo}: ${x.nombre}`} onClick={() => { a.poner(x.id); sonar("clic"); }}>
      {x.fotos && (x.fotos.length > 1 ? <span className="pp-varias">{x.fotos.map(f => <img key={f} src={f} alt="" draggable={false} decoding="async" />)}</span> : <img src={x.fotos[0]} alt="" draggable={false} decoding="async" />)}<b>{x.nombre}</b></button>)}</div>{lado(1)}</section>;
}

/** Los que no son anfitrión: el anfitrión elige; cuando empiece, su mando sale solo. Por si acaso, entrar con código. */
function Unirse({ nombre }: { nombre: string }) {
  const [codigo, setCodigo] = useState("");
  const limpio = codigo.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  const entrar = () => {
    if (limpio.length !== 4) { aviso("El código tiene 4 letras."); return; }
    const u = new URL("tools/personajes/minijuegos/control.html", new URL(import.meta.env.BASE_URL, location.href));
    u.search = new URLSearchParams({ sala: limpio, nombre: nombre.slice(0, 16) }).toString();
    abrirJuego(u.href);
  };
  return (
    <div className="pt-proy">
      <h2 className="lb-res-tit">El anfitrión elige el minijuego</h2>
      <p className="pt-nota">Cuando empiece, tu celular se vuelve tu mando. Si no pasa, escribe el código de 4 letras que sale en la pantalla.</p>
      <form className="pt-unirse" onSubmit={e => { e.preventDefault(); entrar(); }}>
        <input className="pt-input dsp" value={limpio} onChange={e => setCodigo(e.target.value)} placeholder="ABCD" maxLength={4} autoCapitalize="characters" autoComplete="off" aria-label="Código del minijuego" />
        <BotonMando b="x" type="submit" grande className="cz-seguir">Entrar</BotonMando>
      </form>
    </div>
  );
}

/** #/party/código: el anfitrión configura; los demás esperan y oyen el aviso de empezar. */
export function PaginaParty({ codigo }: { codigo: string }) {
  const ses = useSesion();
  const s = useSala(codigo, ses.uid);
  const soyAnfitrion = !!s.sala && s.sala.anfitrionId === ses.uid;
  // ¿Se proyecta? Lo decide el lobby: con Pantalla conectada, el juego va ahí y este aparato es mando.
  const pantalla = usePantalla(s.sala, false, !!s.sala);
  const conPantalla = pantalla === "presente";
  useLatido(soyAnfitrion ? s.sala?.id : undefined, ses.uid);
  const [pedido] = useState(() => pedidoDe(codigo, "mini")), [modo] = useState(() => modoPedido(codigo, "mini"));
  // ¿Este minijuego es el que toca en un torneo?
  const serie = useSerie(s.sala?.id ?? ""), deSerie = !!serie && !!pedido && siguienteJuego(serie) === `mini:${pedido}`;
  // Los CPU del lobby entran como rivales del minijuego: no traen celular y nadie debe esperarlos.
  const cpuSala = s.miembros.filter(m => m.bot).length;
  useEffect(() => olvidarPedido("mini"), []);
  const [carga, setCarga] = useState<AvisoParty | null>(null);
  // Aquí cada quien juega con su propio celular (Elías, 24 dic): los que se agregaron en este aparato no cuentan como mando,
  // o la pantalla se quedaría esperándolos.
  const mandos = usePantallaMando(), dePantalla = mandos.activa && mandos.sala?.codigo === codigo.toUpperCase();
  const sinCelular = soyAnfitrion && s.sala ? sostenidos.de(s.sala.id).filter(id => id !== ses.uid && s.miembros.some(m => m.id === id && !m.bot)) : [];
  const nombresSin = sinCelular.map(id => s.miembros.find(m => m.id === id)!.nombre).join(", ");
  const jugadoresHumanos = Math.min(MAX_JUGADORES_PARTY, Math.max(1, dePantalla && mandos.celulares.length ? mandos.celulares.length : s.miembros.length - sinCelular.length - cpuSala));
  // Nadie más y sin pantalla: se juega aquí mismo contra el CPU, sin esperar celulares (antes era «Jugar solo»).
  const aquiSolo = !conPantalla && !dePantalla && jugadoresHumanos === 1;
  const comenzar = (c: ConfigParty) => {
    if (aquiSolo && c.cpu) {
      sonar("exito");
      abrirJuego(urlSolo({ ...c, nivel: c.nivel ?? "normal", ...(deSerie && s.sala ? { tablero: { partida: partidaDeSerie(s.sala.id), ronda: serie.hechas.length + 1, codigo: s.sala.codigo } } : {}) },
        new URL(import.meta.env.BASE_URL, location.href).href, ses.nombre, personajeDeFigura(s.miembros.find(m => m.id === ses.uid)?.figura)));
      return;
    }
    // Mandos que se esperan: cada miembro del lobby (sin Pantalla, este aparato muestra el juego y también es mando).
    const a: AvisoParty = { ...c, sala: salaParty(), jugadores: jugadoresHumanos,
      ...(deSerie && s.sala ? { tablero: { partida: partidaDeSerie(s.sala.id), ronda: serie.hechas.length + 1, codigo: s.sala.codigo } } : {}) };
    sonar("exito");
    if (s.sala) avisarParty(s.sala.id, a);
    setCarga(a);
  };
  let cuerpo: ReactNode;
  if (s.error) cuerpo = <Vacio titulo="No se pudo abrir" texto={s.error}><BotonMando b="x" grande className="cz-seguir" onClick={() => ir("jugar")}>Volver</BotonMando></Vacio>;
  else if (!s.sala) cuerpo = <p className="cz-nota a-pulso" role="status">Preparando ALV PARTY…</p>;
  else if (!soyAnfitrion) cuerpo = <><Unirse nombre={ses.nombre} /><EscuchaParty salaId={s.sala.id} figura={s.miembros.find(m => m.id === ses.uid)?.figura} /></>;
  else cuerpo = <>
    <ConfigurarParty key={cpuSala} cpuSala={cpuSala} pedido={pedido} modo={modo} deSerie={deSerie ? { titulo: tituloSerie(serie), cpu: cpuSala } : undefined} jugadoresHumanos={jugadoresHumanos} alComenzar={comenzar} alCancelar={() => ir("sala", codigo)}
      aviso={nombresSin ? `Aquí cada quien juega con su celular. ${nombresSin}: ${sinCelular.length > 1 ? "escaneen" : "escanea"} el QR del lobby para entrar.` : conPantalla ? "Se juega en la pantalla del lobby; tu celular será tu mando." : aquiSolo ? "Se juega aquí contra el CPU." : "Se juega en este aparato; los demás entran con su celular."} />
    {carga && <CargaParty aviso={carga} rol={conPantalla ? "mando" : "tv"} nombre={ses.nombre} soloMuestra={dePantalla} soyAnfitrion figura={s.miembros.find(m => m.id === ses.uid)?.figura} />}
  </>;
  return <Marco clase={"az cfg-pagina" + (s.error || !s.sala ? " a-centro" : "")} fondo={<FondoPartida escena="accion" />}>{cuerpo}</Marco>;
}


