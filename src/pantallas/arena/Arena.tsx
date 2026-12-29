// ALV Arena (Elías, 29 dic 2026: «debe ser una sección especial, lo más resaltante de ALV»). No es un minijuego más: tiene su
// botón en el inicio, su lugar entre las modalidades y esta pantalla. El juego vive en tools/personajes/minijuegos/arena.html.
import { useEffect, useState, useSyncExternalStore } from "react";
import { figuraActiva, FotoFigura, semillaDe, useCapsulas } from "../../app/figura3d";
import { abrirJuego, alCambiarJuego, juegoAbierto } from "../../app/marco";
import { movimientoReducido } from "../../app/preferencias";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { ARENA, MAX_JUGADORES_PARTY, urlSolo, type ConfigParty, type ModalidadParty } from "../../content/party";
import { NIVELES_RIVAL, nivelValido, type NivelRival } from "../../content/rivales";
import { personajeDeFigura } from "../../personajes/integracion";
import { MAPAS, mapaValido, type MapaId } from "../../personajes/minijuegos/arena-mapas";
import { BotonAtras, BotonMando, Gatillo } from "../azotea/Mando";
import { Marco, useAncho } from "../comun";
import { srcArte } from "../TarjetasConfig";
import type { FiguraV2 } from "../../content/personaje";
import { Tira, type Ajuste } from "../party/Tira";
import { Ico } from "../../ds/Ico";
import "../azotea/azotea.css";
import "../configurar.css";
import "../party/party.css";
import "./arena.css";

const BASE = () => new URL(import.meta.env.BASE_URL, location.href).href;
const EQUIPOS: { id: ModalidadParty; nombre: string }[] = [{ id: "solos", nombre: "Cada quien" }, { id: "parejas", nombre: "Parejas" }, { id: "equipos", nombre: "Equipos" }];
const CLAVE = "alv-arena-ultima";
interface Puesto { modalidad: ModalidadParty; cpu: number; nivel: NivelRival; mapa: MapaId }
function leer(): Puesto {
  try {
    const x = JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<Puesto>;
    return { modalidad: EQUIPOS.find(e => e.id === x.modalidad)?.id ?? "solos", cpu: Number.isInteger(x.cpu) ? x.cpu! : 9, nivel: nivelValido(x.nivel) ? x.nivel : "normal", mapa: mapaValido(x.mapa) ? x.mapa : "puerto" };
  } catch { return { modalidad: "solos", cpu: 9, nivel: "normal", mapa: "puerto" }; }
}

/** Entrada a Arena desde el inicio: con el arte grande y su propio botón (R1). */
export function BotonArena({ alEntrar }: { alEntrar: () => void }) {
  return <button type="button" className="ar-entrada" data-b="r1" onClick={alEntrar} aria-label="Entrar a Arena. Salta de la nave y quédate en pie">
    <img src={srcArte("party/arena.webp")} alt="" draggable={false} decoding="async" /><i>Nuevo</i><span><b>Arena</b><small>Salta de la nave y quédate en pie</small></span><Gatillo b="r1" /></button>;
}

/** Arma la partida. Devuelve la configuración con `alComenzar`; `gente`: cuántas personas van a jugar. */
export function ArmarArena({ gente, figura, nota, alComenzar, alVolver, alAmigos }: { gente: number; figura?: FiguraV2 | null; nota: string; alComenzar: (c: ConfigParty) => void; alVolver: () => void; /** Sin sala: junta a los demás en el lobby. */ alAmigos?: () => void }) {
  const ses = useSesion(), ancho = useAncho(), [p, setP] = useState(leer), [abierto, setAbierto] = useState(0);
  const max = MAX_JUGADORES_PARTY - gente, min = Math.min(max, gente === 1 ? 1 : 0), cpu = Math.max(min, Math.min(max, p.cpu));
  const pon = (x: Partial<Puesto>) => setP(y => ({ ...y, ...x }));
  const ajustes: Ajuste[] = [
    { titulo: "Mapa", icono: "foco", items: MAPAS.map(m => ({ id: m.id, nombre: m.nombre })), puesto: p.mapa, poner: x => pon({ mapa: x as MapaId }) },
    { titulo: "Se juega", icono: "lista", items: EQUIPOS, puesto: p.modalidad, poner: x => pon({ modalidad: x as ModalidadParty }) },
    { titulo: "Rivales CPU", icono: "control", items: Array.from({ length: max - min + 1 }, (_, i) => ({ id: String(min + i), nombre: String(min + i) })), puesto: String(cpu), poner: x => pon({ cpu: Number(x) }) },
    ...(cpu ? [{ titulo: "Nivel", icono: "fuerza" as const, items: NIVELES_RIVAL.map(x => ({ id: x.id, nombre: x.nombre })), puesto: p.nivel, poner: (x: string) => pon({ nivel: x as NivelRival }) }] : []),
  ];
  const va = Math.min(abierto, ajustes.length - 1), este = ajustes[va]!;
  const cambia = (d: number) => { setAbierto((va + d + ajustes.length) % ajustes.length); sonar("clic"); };
  const mueve = (d: number) => { const l = este.items, i = l.findIndex(x => x.id === este.puesto); este.poner(l[(i + d + l.length) % l.length]!.id); sonar("clic"); };
  const comenzar = () => { try { localStorage.setItem(CLAVE, JSON.stringify({ ...p, cpu })); } catch { /* sin almacenamiento */ } sonar("exito"); alComenzar({ juego: "arena", ambiente: "dia", modalidad: p.modalidad, mapa: p.mapa, cpu, ...(cpu ? { nivel: p.nivel } : {}) }); };
  // En la computadora se ve de fondo una partida de verdad entre el CPU; el celular guarda la pila para jugar.
  const [vivo] = useState(() => ancho && !matchMedia("(pointer:coarse)").matches && !movimientoReducido()), [listo, setListo] = useState(false), jugando = useSyncExternalStore(alCambiarJuego, juegoAbierto);
  useEffect(() => { if (!vivo) return; const t = setTimeout(() => setListo(true), 700); return () => clearTimeout(t); }, [vivo]);
  return <div className="cfg pt pp ar" data-mando>
    <div className="pp-escena" aria-hidden="true"><img src={srcArte("party/arena.webp")} alt="" draggable={false} />{listo && !jugando && <iframe src={`${BASE()}tools/personajes/minijuegos/arena.html?alv=1&solo=1&transmite=1&fondo=1&gente=8&nave=no&mapa=${p.mapa}`} title="Arena de fondo" tabIndex={-1} />}</div>
    <header className="pp-top"><BotonAtras onClick={alVolver} /><span />{alAmigos ? <BotonMando b="t" onClick={alAmigos}>Con amigos</BotonMando> : <span />}</header>
    <section className="ar-lema"><h1>Arena</h1><p>{ARENA.descripcion}</p></section>
    <div className="pp-menu" role="tablist" aria-label="Cómo será la partida" data-tira="">
      {ajustes.map((a, i) => <button key={a.titulo} type="button" role="tab" aria-selected={i === va} onClick={() => { setAbierto(i); sonar("clic"); }}><Ico id={a.icono} /><span>{a.titulo}</span><b>{a.items.find(x => x.id === a.puesto)?.nombre}</b></button>)}
      <button type="button" className="pp-flecha" data-ir="arr" tabIndex={-1} aria-label="Ajuste anterior" onClick={() => cambia(-1)} /><button type="button" className="pp-flecha" data-ir="aba" tabIndex={-1} aria-label="Ajuste siguiente" onClick={() => cambia(1)} />
    </div>
    <div className="ar-tu"><FotoFigura figura={figura} semilla={figura ? undefined : semillaDe(ses.uid)} size={ancho ? 320 : 170} nombre={ses.nombre} /></div>
    <Tira ajuste={este} mueve={mueve} />
    <footer className="pp-pie"><p aria-live="polite">{nota}</p><BotonMando b="x" grande autoFocus onClick={comenzar}>¡A la nave!</BotonMando></footer>
  </div>;
}

/** #/arena: sin sala, contra el CPU y de inmediato. Con sala (#/arena/código) la arma PaginaParty. */
export function PaginaArena() {
  const ses = useSesion(), figura = figuraActiva(useCapsulas(ses.uid));
  return <Marco clase="az cfg-pagina" fondo={<></>}><ArmarArena gente={1} figura={figura} nota="Tú contra el CPU, aquí mismo." alVolver={() => ir("inicio")} alAmigos={() => ir("modos")}
    alComenzar={c => abrirJuego(urlSolo({ ...c, nivel: c.nivel ?? "normal" }, BASE(), ses.nombre, personajeDeFigura(figura)))} /></Marco>;
}
