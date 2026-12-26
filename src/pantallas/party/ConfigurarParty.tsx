// ALV PARTY (Competitivo; Elías, 27 nov 2026): #/party/código. El configurador de los Mini-Juegos.
// Pasos (Elías, 27 nov noche): juego (por categoría o directo en el selector giratorio) → modo (solo si el juego lo pide)
// → escenario, y empieza. Proyectar se elige en el lobby: si la sala tiene Pantalla, el juego se abre ahí y cada celular
// queda como mando; si no, este aparato muestra el juego. Antes de empezar, todos ven el mini tutorial (CargaParty).
// XP y monedas las da el servidor al terminar (049/054); los logros salen de los resultados guardados (055).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { modoPedido, olvidarPedido, pedidoDe } from "../../app/pedidoJuego";
import { siguienteJuego, tituloSerie, useSerie } from "../../app/serie";
import { partidaDeSerie } from "../catalogo/serieAbrir";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import {
  AMBIENTES_PARTY, CLIMAS_PARTY, ESCENARIOS_PISTA, LUGARES_PARTY, MAX_JUGADORES_PARTY, MINIJUEGOS, MODALIDADES_PARTY, miniDe, motivoParty, salaParty,
  type AvisoParty, type ConfigParty, type ModalidadParty, type IdAmbiente, type IdLugar, type IdMini,
} from "../../content/party";
import { elegirCopa, tamanosCopa } from "../../content/copa";
import { NIVELES_RIVAL, RIVALES_SOLO, type NivelRival } from "../../content/rivales";
import { useSala } from "../../roles/sala";
import { useLatido } from "../../app/latido";
import { usePantallaMando } from "../../app/pantallaMando";
import { sostenidos } from "../../servicios/aparato";
import { usePantalla } from "../Sala";
import { srcArte } from "../TarjetasConfig";
import { Marco, Vacio, aviso } from "../comun";
import { Ico, type IcoId } from "../../ds/Ico";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import { FondoPartida } from "../../foro/FondoPartida";
import { CargaParty, EscuchaParty, avisarParty } from "./CargaParty";
import "../azotea/azotea.css";
import "../perfil/perfil.css";
import "../configurar.css";
import "../configurar-az.css";
import "../vitrinas.css";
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

/** El configurador. No habla con la base: devuelve la configuración con `alComenzar`. */
export function ConfigurarParty({ alComenzar, alCancelar, aviso: nota, solo, pedido, solaCon, jugadoresHumanos, modo, deSerie }: { /** Modalidad escogida en el catálogo. */ modo?: string | null; /** Juego de un torneo: minijuego y formato fijos, con los CPU de la sala. */ deSerie?: { titulo: string; cpu: number }; /** «Juego rápido»: empieza de una vez, con esta gente contando a quien juega. */ solaCon?: number | null; /** El minijuego que se eligió en el celular («copa»: cuántos). */ pedido?: string | null; alComenzar: (c: ConfigParty) => void; alCancelar: () => void; aviso?: string; jugadoresHumanos?: number;
  /** Jugar solo: el nivel de los rivales y cómo cambiarlo. */ solo?: { nivel: NivelRival; alNivel: (n: NivelRival) => void } }) {
  const ultima = useRef(leerUltima()).current;
  const [juego, setJuego] = useState<IdMini>(miniDe(pedido && pedido !== "copa" ? pedido : ultima.juego ?? "")?.id ?? MINIJUEGOS[0]!.id);
  const [ambiente, setAmbiente] = useState<IdAmbiente>(AMBIENTES_PARTY.some(a => a.id === ultima.ambiente) ? ultima.ambiente! : AMBIENTES_PARTY[0]!.id);
  const [clima, setClima] = useState(() => CLIMAS_PARTY.find(x => x.id === (ultima as Partial<ConfigParty>).clima)?.id ?? CLIMAS_PARTY[0]!.id);
  const [modalidad, setModalidad] = useState<ModalidadParty>(MODALIDADES_PARTY.some(x => x.id === ultima.modalidad) ? ultima.modalidad! : "solos");
  const [lugar, setLugar] = useState<IdLugar>(LUGARES_PARTY.some(l => l.id === ultima.lugar) ? ultima.lugar! : "mezcla");
  // Lo escogido en el catálogo manda; lo de la última vez solo vale si se entra sin haber escogido.
  const [formato, setFormato] = useState<NonNullable<ConfigParty["formato"]>>(pedido === "copa" ? "torneo" : modo === "mejor3" ? "mejor3" : solaCon || pedido || deSerie ? "normal" : (ultima as Partial<ConfigParty>).formato ?? "normal");
  const maxCpu = Math.max(solo ? 1 : 0, MAX_JUGADORES_PARTY - Math.max(1, jugadoresHumanos ?? 1));
  const [cpu, setCpu] = useState(() => Math.max(solo ? 1 : 0, Math.min(maxCpu, deSerie ? deSerie.cpu : solaCon ? solaCon - 1 : (ultima as Partial<ConfigParty>).cpu ?? (solo ? RIVALES_SOLO : 0))));
  useEffect(() => setCpu(n => Math.min(maxCpu, Math.max(solo ? 1 : 0, n))), [maxCpu, solo]);
  const [nivel, setNivel] = useState<NivelRival>(() => (ultima as Partial<ConfigParty>).nivel ?? "normal");
  const [tamanoCopa, setTamanoCopa] = useState(() => (ultima.copa?.length && tamanosCopa().includes(ultima.copa.length) ? ultima.copa.length : tamanosCopa()[0]!));
  const m = juego ? miniDe(juego) : undefined;
  const modalidadesDisponibles: ModalidadParty[] = m?.modalidades?.length ? m.modalidades : ["solos"];
  const escenarios = m?.lugares ? ESCENARIOS_PISTA : LUGARES_PARTY;
  const escenariosValidos = escenarios.length ? escenarios : LUGARES_PARTY;
  const idEscenario = escenariosValidos.some(x => x.id === lugar) ? lugar : (escenariosValidos[0]!.id as IdLugar);
  const ciclo = <T,>(items: readonly T[], actual: T, delta: number, set: (x: T) => void) => {
    const i = Math.max(0, items.indexOf(actual)); set(items[(i + delta + items.length) % items.length]!);
  };
  const comenzar = () => {
    const listaCopa = formato === "torneo" ? (ultima.copa?.length === tamanoCopa ? ultima.copa : elegirCopa(tamanoCopa)) : undefined;
    const c: ConfigParty = { juego: (listaCopa?.[0] ?? juego)!, ambiente, clima, formato, cpu, ...(cpu > 0 ? { nivel: solo?.nivel ?? nivel } : {}), modalidad: listaCopa ? "solos" : modalidadesDisponibles.includes(modalidad) ? modalidad : "solos", lugar: listaCopa ? "mezcla" : idEscenario, ...(listaCopa ? { copa: listaCopa } : {}) };
    const motivo = motivoParty(c);
    if (motivo) { aviso(motivo); return; }
    if (!listaCopa) guardarUltima(c);
    alComenzar(c);
  };
  const sola = useRef(!!solaCon);
  useEffect(() => { if (sola.current) { sola.current = false; comenzar(); } }); // al montar
  const jugarIndex = Math.max(0, MINIJUEGOS.findIndex(x => x.id === juego)), torneo = formato === "torneo";
  const actual = MINIJUEGOS[jugarIndex]!;
  const cambiarJuego = (d: number) => { setJuego(MINIJUEGOS[(jugarIndex + d + MINIJUEGOS.length) % MINIJUEGOS.length]!.id); sonar("clic"); };
  // Cada ajuste: su lista, el que está puesto y cómo se cambia. Las flechas dan la vuelta.
  const lista = <T extends string>(titulo: string, icono: IcoId, items: readonly { id: T; nombre: string; texto?: string }[], puesto: T, set: (x: T) => void): AjusteV => {
    const x = items.find(i => i.id === puesto) ?? items[0]!;
    return { titulo, icono, valor: x.nombre, detalle: x.texto, fijo: items.length < 2, mover: d => ciclo(items.map(i => i.id), x.id, d, set) };
  };
  const nivelRival = solo?.nivel ?? nivel, ponNivel = solo?.alNivel ?? setNivel, tamanos = tamanosCopa();
  const ajustes: AjusteV[] = [
    ...(deSerie ? [] : [lista("Formato", "trofeo", FORMATOS, formato, setFormato)]),
    ...(torneo ? [{ titulo: "Juegos del torneo", icono: "lista", valor: String(tamanoCopa), detalle: "Los escoge el juego; el último vale doble.", mover: (d: number) => ciclo(tamanos, tamanoCopa, d, setTamanoCopa) } as AjusteV]
      : [lista("Modalidad", "escudo", MODALIDADES_PARTY.filter(x => modalidadesDisponibles.includes(x.id)), modalidad, setModalidad)]),
    lista(m?.lugares && !torneo ? "Escenario" : "Lugar", "diana", torneo ? LUGARES_PARTY.filter(x => x.id === "mezcla") : escenariosValidos, idEscenario, setLugar),
    lista("Hora", "luna", AMBIENTES_PARTY, ambiente, setAmbiente),
    lista("Clima", "lluvia", CLIMAS_PARTY.filter(x => x.id !== "seco"), clima, setClima),
    { titulo: "Rivales del CPU", icono: "control", valor: String(cpu), detalle: solo ? undefined : jugadoresHumanos === 1 ? "Solo hay un celular conectado." : `Con ${jugadoresHumanos ?? 1} celulares.`, mover: d => setCpu(n => Math.min(maxCpu, Math.max(solo ? 1 : 0, n + d))) },
    ...(cpu > 0 ? [lista("Dificultad", "fuerza", NIVELES_RIVAL, nivelRival, ponNivel)] : []),
  ];

  return (
    <div className="cfg pt pp">
      <header className="pp-top"><BotonAtras onClick={alCancelar} /><h1>{deSerie?.titulo ?? (torneo ? "Torneo" : "Ajustes del partido")}</h1></header>
      <div className="pp-cuerpo">
        <section className="pp-juego" aria-label="Minijuego" style={{ "--vc": actual.color } as CSSProperties}>
          <img key={actual.id} src={srcArte(actual.portada)} alt="" draggable={false} decoding="async" />
          {!torneo && !deSerie && <><button type="button" data-b="l1" aria-label="Minijuego anterior" onClick={() => cambiarJuego(-1)}>L1</button><button type="button" data-b="r1" aria-label="Minijuego siguiente" onClick={() => cambiarJuego(1)}>R1</button></>}
          <div aria-live="polite"><b>{torneo ? "Copa ALV" : actual.nombre}</b><span>{torneo ? `${tamanoCopa} minijuegos seguidos, con puntos.` : actual.tutorial.at(-1)}</span></div>
        </section>
        <div className="pp-lista" data-mando>{ajustes.map(a => <Ajuste key={a.titulo} {...a} />)}</div>
      </div>
      <footer className="pp-pie"><p aria-live="polite">{nota ?? "Elige los ajustes y empieza el partido."}</p><BotonMando b="x" grande autoFocus onClick={comenzar}>Empezar</BotonMando></footer>
    </div>
  );
}

const FORMATOS = [{ id: "normal", nombre: "Partida normal", texto: "Una partida y ya." }, { id: "mejor3", nombre: "Al mejor de 3", texto: "Gana quien llegue a 2." }, { id: "torneo", nombre: "Torneo", texto: "Varios juegos con puntos." }] as const;
interface AjusteV { titulo: string; icono: IcoId; valor: string; detalle?: string; /** Solo hay uno: no se cambia. */ fijo?: boolean; mover: (d: number) => void }
/** Una fila de ajuste, como en los juegos de futbol: nombre, y el valor entre dos flechas. */
function Ajuste({ titulo, icono, valor, detalle, fijo, mover }: AjusteV) {
  const ve = (d: number) => { mover(d); sonar("clic"); };
  return <div className="pp-fila"><Ico id={icono} /><span className="pp-que"><b>{titulo}</b>{detalle && <small>{detalle}</small>}</span>
    <button type="button" disabled={fijo} aria-label={`${titulo}: anterior`} onClick={() => ve(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button><strong aria-live="polite">{valor}</strong>
    <button type="button" disabled={fijo} aria-label={`${titulo}: siguiente`} onClick={() => ve(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button></div>;
}

/** Los que no son anfitrión: el anfitrión elige; cuando empiece, el tutorial sale solo. Por si acaso, entrar con código. */
function Unirse({ nombre }: { nombre: string }) {
  const [codigo, setCodigo] = useState("");
  const limpio = codigo.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  const entrar = () => {
    if (limpio.length !== 4) { aviso("El código tiene 4 letras."); return; }
    const u = new URL("tools/personajes/minijuegos/control.html", new URL(import.meta.env.BASE_URL, location.href));
    u.search = new URLSearchParams({ sala: limpio, nombre: nombre.slice(0, 16) }).toString();
    location.assign(u.href);
  };
  return (
    <div className="pt-proy">
      <h2 className="lb-res-tit">El anfitrión elige el minijuego</h2>
      <p className="pt-nota">Cuando empiece, aquí sale cómo se juega y tu celular se vuelve tu mando. Si no pasa, escribe el código de 4 letras que sale en la pantalla.</p>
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
  const cpuSala = deSerie ? s.miembros.filter(m => m.bot).length : 0;
  useEffect(() => olvidarPedido("mini"), []);
  const [carga, setCarga] = useState<AvisoParty | null>(null);
  // Aquí cada quien juega con su propio celular (Elías, 24 dic): los que se agregaron en este aparato no cuentan como mando,
  // o la pantalla se quedaría esperándolos.
  const mandos = usePantallaMando(), dePantalla = mandos.activa && mandos.sala?.codigo === codigo.toUpperCase();
  const sinCelular = soyAnfitrion && s.sala ? sostenidos.de(s.sala.id).filter(id => id !== ses.uid && s.miembros.some(m => m.id === id)) : [];
  const nombresSin = sinCelular.map(id => s.miembros.find(m => m.id === id)!.nombre).join(", ");
  const jugadoresHumanos = Math.min(MAX_JUGADORES_PARTY, Math.max(1, dePantalla && mandos.celulares.length ? mandos.celulares.length : s.miembros.length - sinCelular.length - cpuSala));
  const comenzar = (c: ConfigParty) => {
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
  else if (!soyAnfitrion) cuerpo = <><Unirse nombre={ses.nombre} /><EscuchaParty salaId={s.sala.id} rol="mando" figura={s.miembros.find(m => m.id === ses.uid)?.figura} /></>;
  else cuerpo = <>
    <ConfigurarParty pedido={pedido} modo={modo} deSerie={deSerie ? { titulo: tituloSerie(serie), cpu: cpuSala } : undefined} jugadoresHumanos={jugadoresHumanos} alComenzar={comenzar} alCancelar={() => ir("sala", codigo)}
      aviso={nombresSin ? `Aquí cada quien juega con su celular. ${nombresSin}: ${sinCelular.length > 1 ? "escaneen" : "escanea"} el QR del lobby para entrar.` : conPantalla ? "Se juega en la pantalla del lobby; tu celular será tu mando." : "Se juega en este aparato; los demás entran con su celular."} />
    {carga && <i data-en-juego="" hidden />}
    {carga && <CargaParty salaId={s.sala.id} aviso={carga} rol={conPantalla ? "mando" : "tv"} nombre={ses.nombre} soloMuestra={dePantalla} soyAnfitrion figura={s.miembros.find(m => m.id === ses.uid)?.figura} alCancelar={() => setCarga(null)} />}
  </>;
  return <Marco clase={"az cfg-pagina" + (s.error || !s.sala ? " a-centro" : "")} fondo={<FondoPartida escena="accion" />}>{cuerpo}</Marco>;
}


