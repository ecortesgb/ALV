// ALV Arena (Elías, 29 dic 2026: «debe ser una sección especial, lo más resaltante de ALV»). No es un minijuego más: tiene su
// botón en el inicio, su lugar entre las modalidades y esta pantalla. El juego vive en tools/personajes/minijuegos/arena.html.
// Siempre se entra por el lobby (#/arena → la sala); aquí solo se arma la partida (#/arena/código, desde PaginaParty).
import { useEffect, useState, useSyncExternalStore } from "react";
import { alCambiarJuego, juegoAbierto } from "../../app/marco";
import { movimientoReducido } from "../../app/preferencias";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { dibujoMapa } from "../../content/arenaDibujos";
import { MAPAS, mapaValido, type MapaId } from "../../content/arenaMapas";
import { escribeReglas, ESTILOS, estiloDe, leerReglas, OPCIONES, REGLAS, ROTULOS, type Regla, type ReglasArena } from "../../content/arenaReglas";
import { ARENA, MAX_JUGADORES_PARTY, type ConfigParty, type ModalidadParty } from "../../content/party";
import { NIVELES_RIVAL, nivelValido, type NivelRival } from "../../content/rivales";
import type { FiguraV2 } from "../../content/personaje";
import { BotonAtras, BotonMando, Gatillo } from "../azotea/Mando";
import { MedallonNivel } from "../medallon/MedallonNivel";
import { useRecursos } from "../Recursos";
import { useAncho } from "../comun";
import { srcArte } from "../TarjetasConfig";
import { Tira, type Ajuste } from "../party/Tira";
import { Ico, type IcoId } from "../../ds/Ico";
import "../azotea/azotea.css";
import "../configurar.css";
import "../party/party.css";
import "./arena.css";

const BASE = () => new URL(import.meta.env.BASE_URL, location.href).href;
const EQUIPOS: { id: ModalidadParty; nombre: string }[] = [{ id: "solos", nombre: "Cada quien" }, { id: "parejas", nombre: "Parejas" }, { id: "equipos", nombre: "Equipos" }];
const ICONO_REGLA: Record<Regla, IcoId> = { clima: "lluvia", pelea: "estallido", municion: "diana", recarga: "cambio", poder: "rayo", espera: "reloj", relevo: "si", duracion: "reloj" };
const CLAVE = "alv-arena-ultima";
interface Puesto { modalidad: ModalidadParty; cpu: number; nivel: NivelRival; mapa: MapaId; reglas: ReglasArena }
function leer(): Puesto {
  try {
    const x = JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<Puesto>;
    return { modalidad: EQUIPOS.find(e => e.id === x.modalidad)?.id ?? "solos", cpu: Number.isInteger(x.cpu) ? x.cpu! : 9, nivel: nivelValido(x.nivel) ? x.nivel : "normal", mapa: mapaValido(x.mapa) ? x.mapa : "puerto",
      reglas: leerReglas(x.reglas && escribeReglas(x.reglas)) };
  } catch { return { modalidad: "solos", cpu: 9, nivel: "normal", mapa: "puerto", reglas: REGLAS }; }
}

/** Entrada a Arena desde el inicio: con el arte grande y su propio botón (R1). */
export function BotonArena({ alEntrar }: { alEntrar: () => void }) {
  return <button type="button" className="ar-entrada" data-b="r1" onClick={alEntrar} aria-label="Entrar a Arena. Salta de la nave y quédate en pie">
    <img src={srcArte("party/arena.webp")} alt="" draggable={false} decoding="async" /><i>Nuevo</i><span><b>Arena</b><small>Salta de la nave y quédate en pie</small></span><Gatillo b="r1" /></button>;
}

/** Arma la partida. Devuelve la configuración con `alComenzar`; `gente`: cuántas personas van a jugar. */
export function ArmarArena({ gente, cpuSala = 0, figura, nota, alComenzar, alVolver }: { gente: number; /** Los CPU que ya están en el lobby. */ cpuSala?: number; figura?: FiguraV2 | null; nota: string; alComenzar: (c: ConfigParty) => void; alVolver: () => void }) {
  const ses = useSesion(), nivelMio = useRecursos().nivel, ancho = useAncho(), [p, setP] = useState(() => { const x = leer(); return cpuSala ? { ...x, cpu: cpuSala } : x; }), [abierto, setAbierto] = useState(0);
  const max = MAX_JUGADORES_PARTY - gente, min = Math.min(max, gente === 1 ? 1 : 0), cpu = Math.max(min, Math.min(max, p.cpu));
  const pon = (x: Partial<Puesto>) => setP(y => ({ ...y, ...x }));
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { /* sin almacenamiento */ } }, [p]);
  const regla = (k: Regla): Ajuste => ({ titulo: ROTULOS[k], icono: ICONO_REGLA[k], items: [...OPCIONES[k]], puesto: p.reglas[k], poner: x => setP(y => ({ ...y, reglas: { ...y.reglas, [k]: x } as ReglasArena })) });
  const ajustes: Ajuste[] = [
    { titulo: "Mapa", icono: "foco", items: MAPAS.map(m => ({ id: m.id, nombre: m.nombre, fotos: [dibujoMapa(m.id)] })), puesto: p.mapa, poner: x => pon({ mapa: x as MapaId }) },
    regla("clima"),
    { titulo: "Se juega", icono: "lista", items: EQUIPOS, puesto: p.modalidad, poner: x => pon({ modalidad: x as ModalidadParty }) },
    { titulo: "Rivales CPU", icono: "control", items: Array.from({ length: max - min + 1 }, (_, i) => ({ id: String(min + i), nombre: String(min + i) })), puesto: String(cpu), poner: x => pon({ cpu: Number(x) }) },
    ...(cpu ? [{ titulo: "Nivel", icono: "fuerza" as const, items: NIVELES_RIVAL.map(x => ({ id: x.id, nombre: x.nombre })), puesto: p.nivel, poner: (x: string) => pon({ nivel: x as NivelRival }) }] : []),
    regla("pelea"), regla("municion"), regla("recarga"), regla("poder"), regla("espera"), regla("relevo"), regla("duracion"),
  ];
  const va = Math.min(abierto, ajustes.length - 1), este = ajustes[va]!;
  const cambia = (d: number) => { setAbierto((va + d + ajustes.length) % ajustes.length); sonar("clic"); };
  const mueve = (d: number) => { const l = este.items, i = l.findIndex(x => x.id === este.puesto); este.poner(l[(i + d + l.length) % l.length]!.id); sonar("clic"); };
  const estilo = estiloDe(p.reglas), ponEstilo = (i: number) => { pon({ reglas: { ...ESTILOS[(i + ESTILOS.length) % ESTILOS.length]!.reglas, clima: p.reglas.clima, duracion: p.reglas.duracion } }); sonar("clic"); };
  const va_ = ESTILOS.findIndex(e => e.id === estilo);
  const comenzar = () => { sonar("exito"); alComenzar({ juego: "arena", ambiente: "dia", modalidad: p.modalidad, mapa: p.mapa, reglas: p.reglas, cpu, ...(cpu ? { nivel: p.nivel } : {}) }); };
  // En la computadora se ve de fondo una partida de verdad entre el CPU; el celular guarda la pila para jugar.
  const [vivo] = useState(() => ancho && !matchMedia("(pointer:coarse)").matches && !movimientoReducido()), [listo, setListo] = useState(false), jugando = useSyncExternalStore(alCambiarJuego, juegoAbierto);
  useEffect(() => { if (!vivo) return; const t = setTimeout(() => setListo(true), 700); return () => clearTimeout(t); }, [vivo]);
  const mapa = MAPAS.find(m => m.id === p.mapa)!;
  /** Mapa y clima de un jalón, como en los otros minijuegos; la gente y las reglas se quedan. */
  const sorpresa = () => { const una = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]!;
    setP(y => ({ ...y, mapa: una(MAPAS).id, reglas: { ...y.reglas, clima: una(OPCIONES.clima).id } as ReglasArena })); sonar("exito"); };
  return <div className="cfg pt pp ar" data-mando>
    <div className="pp-escena" aria-hidden="true"><img src={srcArte("party/arena.webp")} alt="" draggable={false} />{listo && !jugando && <iframe src={`${BASE()}tools/personajes/minijuegos/arena.html?alv=1&solo=1&transmite=1&fondo=1&gente=8&nave=no&mapa=${p.mapa}`} title="Arena de fondo" tabIndex={-1} />}</div>
    <header className="pp-top"><BotonAtras onClick={alVolver} /><h1>Arena</h1>
      <span className="ar-yo"><BotonMando b="t" onClick={sorpresa}>Sorpréndeme</BotonMando>
        <button type="button" data-b="sel" onClick={() => ir("perfil")} aria-label={`${ses.nombre}. Ver mi perfil`}><MedallonNivel id={ses.uid} figura={figura} nivel={nivelMio} tamano="var(--ar-aro)" /></button></span></header>
    <section className="pp-juego" aria-label="Mapa y estilo">
      <img key={p.mapa} src={dibujoMapa(p.mapa)} alt="" draggable={false} />
      <div aria-live="polite"><h2>{mapa.nombre}</h2><p>{ARENA.descripcion}</p></div>
      <span className="pp-otros" data-tira="">
        <button type="button" data-b="l1" aria-label="Estilo anterior" onClick={() => ponEstilo(va_ < 0 ? 0 : va_ - 1)}><Gatillo b="l1" /></button>
        <b aria-live="polite">{ESTILOS[va_]?.nombre ?? "A tu gusto"}</b>
        <button type="button" data-b="r1" aria-label="Estilo siguiente" onClick={() => ponEstilo(va_ + 1)}><Gatillo b="r1" /></button>
      </span>
    </section>
    <div className="pp-menu" role="tablist" aria-label="Cómo será la partida" data-tira="">
      {ajustes.map((a, i) => <button key={a.titulo} type="button" role="tab" aria-selected={i === va} onClick={() => { setAbierto(i); sonar("clic"); }}><Ico id={a.icono} /><span>{a.titulo}</span><b>{a.items.find(x => x.id === a.puesto)?.nombre}</b></button>)}
      <button type="button" className="pp-flecha" data-ir="arr" tabIndex={-1} aria-label="Ajuste anterior" onClick={() => cambia(-1)} /><button type="button" className="pp-flecha" data-ir="aba" tabIndex={-1} aria-label="Ajuste siguiente" onClick={() => cambia(1)} />
    </div>
    <Tira ajuste={este} mueve={mueve} />
    <footer className="pp-pie"><p aria-live="polite">{nota}</p><BotonMando b="x" grande autoFocus onClick={comenzar}>¡A la nave!</BotonMando></footer>
  </div>;
}
