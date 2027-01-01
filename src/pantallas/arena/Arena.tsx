// ALV Arena (Elías, 29 dic 2026: «debe ser una sección especial, lo más resaltante de ALV»). No es un minijuego más: tiene su
// botón en el inicio, su lugar entre las modalidades y esta pantalla. El juego vive en tools/personajes/minijuegos/arena.html.
// Siempre se entra por el lobby (#/arena → la sala); aquí solo se arma la partida (#/arena/código, desde PaginaParty).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { MAPAS, mapaValido, type MapaId } from "../../content/arenaMapas";
import { escribeReglas, ESTILOS, estiloDe, leerReglas, OPCIONES, REGLAS, resumenArena, ROTULOS, type Regla, type ReglasArena } from "../../content/arenaReglas";
import { MAX_JUGADORES_PARTY, type ConfigParty, type ModalidadParty } from "../../content/party";
import { NIVELES_RIVAL, nivelValido, type NivelRival } from "../../content/rivales";
import type { FiguraV2 } from "../../content/personaje";
import { BotonAtras, BotonMando, Ficha, Gatillo } from "../azotea/Mando";
import { MedallonNivel } from "../medallon/MedallonNivel";
import { useRecursos } from "../Recursos";
import { srcArte } from "../TarjetasConfig";
import { Ico, type IcoId } from "../../ds/Ico";
import "../azotea/azotea.css";
import "./arena.css";

const EQUIPOS: { id: ModalidadParty; nombre: string }[] = [{ id: "solos", nombre: "Cada quien" }, { id: "parejas", nombre: "Parejas" }, { id: "equipos", nombre: "Equipos" }];
const FOTO = (m: MapaId) => srcArte(`party/arena-${m}.webp`);
const ESTILO: Record<string, { icono: IcoId; linea: string }> = {
  clasica: { icono: "lista", linea: "Armas, poderes y cartuchos" },
  armas: { icono: "diana", linea: "Nada de poderes: pura puntería" },
  poderes: { icono: "rayo", linea: "Desde el salto y sin límite" },
  relampago: { icono: "reloj", linea: "5 minutos y poder rápido" },
};
/** Lo que se lee en cada placa: solo el valor, en palabras que se entienden sin rótulo. */
const PALABRAS: Record<Regla, Record<string, string>> = {
  clima: { dia: "Día", tarde: "Atardecer", noche: "Noche", lluvia: "Lluvia", niebla: "Niebla" },
  pelea: { todo: "Armas y poderes", armas: "Solo armas", poderes: "Solo poderes" },
  municion: { cartuchos: "Con cartuchos", infinita: "Balas sin fin" },
  poder: { normal: "Poder normal", rapido: "Poder rápido", infinito: "Poder sin límite" },
  recarga: { manual: "Recarga a mano", auto: "Recarga sola" },
  espera: { "60": "Poder al minuto", "30": "Poder a los 30 s", "0": "Poder al saltar" },
  relevo: { si: "Con relevo", no: "Sin relevo" },
  duracion: { normal: "9 min", corta: "5 min", larga: "14 min" },
  modo: { ultimo: "Último en pie", defensa: "Defensa" },
};
const MAS: { k: Exclude<Regla, "clima" | "duracion" | "modo">; icono: IcoId; color: string }[] = [
  { k: "pelea", icono: "estallido", color: "#c8332b" }, { k: "municion", icono: "diana", color: "#1f6fd0" }, { k: "recarga", icono: "cambio", color: "#23864a" },
  { k: "espera", icono: "reloj", color: "#7a3fc4" }, { k: "poder", icono: "rayo", color: "#c45f12" }, { k: "relevo", icono: "si", color: "#0f7c86" },
];
interface Placa { id: string; titulo: string; icono: IcoId; color: string; items: { id: string; nombre: string }[]; puesto: string; poner: (x: string) => void; cuenta?: boolean }
const CLAVE = "alv-arena-ultima";
interface Puesto { modalidad: ModalidadParty; cpu: number; nivel: NivelRival; mapa: MapaId; reglas: ReglasArena }
function leer(): Puesto {
  try {
    const x = JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<Puesto>;
    return { modalidad: EQUIPOS.find(e => e.id === x.modalidad)?.id ?? "solos", cpu: Number.isInteger(x.cpu) ? x.cpu! : 9, nivel: nivelValido(x.nivel) ? x.nivel : "normal", mapa: mapaValido(x.mapa) && x.reglas?.modo !== "defensa" ? x.mapa : "puerto",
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
  const ses = useSesion(), nivelMio = useRecursos().nivel, [p, setP] = useState(() => { const x = leer(); return cpuSala ? { ...x, cpu: cpuSala } : x; });
  const max = MAX_JUGADORES_PARTY - gente, min = Math.min(max, gente === 1 && p.reglas.modo !== "defensa" ? 1 : 0), cpu = Math.max(min, Math.min(max, p.cpu));
  const pon = (x: Partial<Puesto>) => setP(y => ({ ...y, ...x }));
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { /* sin almacenamiento */ } }, [p]);
  const [mas, setMas] = useState(false), [abre, setAbre] = useState<string | null>(null), [fila, setFila] = useState(0), [masFila, setMasFila] = useState(0), [flechas, setFlechas] = useState(false), [sorprendido, setSorprendido] = useState(0);
  const ya = useRef<HTMLDivElement>(null);
  const alBoton = () => ya.current?.querySelector("button")?.focus({ preventScroll: true });
  useEffect(() => { if (!mas && !abre) alBoton(); }, [mas, abre]);
  // Las fotos de los otros mapas se bajan cuando la pantalla ya está puesta.
  const [precarga, setPrecarga] = useState(false);
  useEffect(() => { const t = setTimeout(() => setPrecarga(true), 600); return () => clearTimeout(t); }, []);

  const regla = (k: Regla, icono: IcoId, color: string): Placa => ({ id: k, titulo: ROTULOS[k], icono, color, puesto: p.reglas[k], items: OPCIONES[k].map(o => ({ id: o.id, nombre: PALABRAS[k][o.id]! })), poner: x => setP(y => ({ ...y, reglas: { ...y.reglas, [k]: x } as ReglasArena })) });
  const defensa = p.reglas.modo === "defensa", cuantos = (n: number) => defensa ? (n === 0 ? "Sin compañeros" : n === 1 ? "1 compañero" : `${n} compañeros`) : n === 1 ? "1 rival" : `${n} rivales`;
  const placas: Placa[] = [
    // Defensa se juega por ahora solo en El puerto.
    { ...regla("modo", defensa ? "fuerza" : "estallido", "#0f7c86"), poner: x => setP(y => ({ ...y, mapa: x === "defensa" ? "puerto" : y.mapa, reglas: { ...y.reglas, modo: x as ReglasArena["modo"] } })) },
    regla("clima", "lluvia", "#1f6fd0"),
    ...(defensa ? [] : [{ id: "equipos", titulo: "Se juega", icono: "lista" as const, color: "#23864a", items: EQUIPOS, puesto: p.modalidad, poner: (x: string) => pon({ modalidad: x as ModalidadParty }) }]),
    { id: "rivales", titulo: defensa ? "Compañeros CPU" : "Rivales CPU", icono: "control", color: "#c8332b", cuenta: true, items: Array.from({ length: max - min + 1 }, (_, i) => ({ id: String(min + i), nombre: cuantos(min + i) })), puesto: String(cpu), poner: x => pon({ cpu: Number(x) }) },
    ...(cpu ? [{ id: "nivel", titulo: defensa ? "Nivel de los compañeros" : "Nivel de los rivales", icono: "fuerza" as const, color: "#7a3fc4", items: NIVELES_RIVAL.map(x => ({ id: x.id, nombre: x.nombre })), puesto: p.nivel, poner: (x: string) => pon({ nivel: x as NivelRival }) }] : []),
    regla("duracion", "reloj", "#c45f12"),
  ];
  const otras = MAS.map(m => regla(m.k, m.icono, m.color)), cambiados = MAS.filter(m => p.reglas[m.k] !== REGLAS[m.k]).length;
  const paso = (a: Placa, d: number) => { const i = a.items.findIndex(x => x.id === a.puesto); a.poner(a.items[(i + d + a.items.length) % a.items.length]!.id); sonar("clic"); };

  const estilo = estiloDe(p.reglas), va = ESTILOS.findIndex(e => e.id === estilo);
  const reglasEstilo = (i: number, y: ReglasArena): ReglasArena => { const e = ESTILOS[i]!; return { ...y, ...e.reglas, duracion: e.reglas.duracion ?? (estiloDe(y) === "relampago" ? "normal" : y.duracion) }; };
  const ponEstilo = (i: number) => { setP(y => ({ ...y, reglas: reglasEstilo((i + ESTILOS.length) % ESTILOS.length, y.reglas) })); sonar("clic"); };
  const ponMapa = (d: number) => { if (defensa) return; setP(y => ({ ...y, mapa: MAPAS[(MAPAS.findIndex(m => m.id === y.mapa) + d + MAPAS.length) % MAPAS.length]!.id })); sonar("clic"); };
  const comenzar = () => { sonar("exito"); alComenzar({ juego: "arena", ambiente: "dia", modalidad: defensa ? "solos" : p.modalidad, mapa: p.mapa, reglas: p.reglas, cpu, ...(cpu ? { nivel: p.nivel } : {}) }); };
  /** Mapa, clima y estilo de un jalón; la gente se queda. */
  const sorpresa = () => { const una = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]!;
    setP(y => ({ ...y, mapa: defensa ? "puerto" : una(MAPAS.filter(m => m.id !== y.mapa)).id, reglas: reglasEstilo(Math.floor(Math.random() * ESTILOS.length), { ...y.reglas, clima: una(OPCIONES.clima).id }) })); setSorprendido(n => n + 1); sonar("exito"); };

  // Filas que recorre el mando: el estilo y cada placa. El mapa va con LB y RB.
  const filas = ["estilo", ...placas.map(a => a.id)], f = Math.min(fila, filas.length - 1), aqui = flechas ? filas[f] : null;
  const cambiaFila = (d: number) => { setFlechas(true); setFila((f + d + filas.length) % filas.length); sonar("clic"); };
  const elige = (d: number) => { setFlechas(true); if (f === 0) ponEstilo(va < 0 ? 0 : va + d); else paso(placas[f - 1]!, d); };
  const lugar = MAPAS.find(m => m.id === p.mapa)!.nombre, abierta = [...placas, ...otras].find(a => a.id === abre);

  return <div className={"ar" + (sorprendido ? (sorprendido % 2 ? " gira-a" : " gira-b") : "")} data-mando onPointerDown={() => setFlechas(false)}>
    <div className="ar-fondo" aria-hidden="true">{MAPAS.map(m => (precarga || m.id === p.mapa) && <img key={m.id} src={FOTO(m.id)} alt="" draggable={false} decoding="async" className={m.id === p.mapa ? "on" : ""} />)}<i data-clima={p.reglas.clima} /></div>
    <header className="ar-top"><BotonAtras onClick={alVolver} /><h1>Arena</h1>
      <span className="ar-yo"><BotonMando b="t" onClick={() => { sorpresa(); alBoton(); }}>Sorpréndeme</BotonMando>
        <button type="button" data-b="sel" onClick={() => ir("perfil")} aria-label={`${ses.nombre}. Ver mi perfil`}><MedallonNivel id={ses.uid} figura={figura} nivel={nivelMio} tamano="var(--ar-aro)" /></button></span></header>
    <section className="ar-mapas" aria-label="Mapa" data-tira="">
      <button type="button" className="ar-lr" data-b="l1" aria-label="Mapa anterior" onClick={() => ponMapa(-1)}><Gatillo b="l1" /></button>
      {MAPAS.map(m => <button key={m.id} type="button" className="ar-mapa" disabled={defensa && m.id !== "puerto"} title={defensa && m.id !== "puerto" ? "Defensa se juega en El puerto" : undefined} aria-pressed={m.id === p.mapa} onClick={() => { pon({ mapa: m.id }); sonar("clic"); alBoton(); }}><img src={FOTO(m.id)} alt="" draggable={false} decoding="async" /><b>{m.nombre}</b></button>)}
      <button type="button" className="ar-lr" data-b="r1" aria-label="Mapa siguiente" onClick={() => ponMapa(1)}><Gatillo b="r1" /></button>
    </section>
    <section className={"ar-estilos" + (aqui === "estilo" ? " fila" : "")} aria-label="Estilo de partida" data-tira="">
      {ESTILOS.map((e, i) => <button key={e.id} type="button" aria-pressed={e.id === estilo} onClick={() => { ponEstilo(i); alBoton(); }}><Ico id={ESTILO[e.id]!.icono} /><b>{e.nombre}</b><small>{ESTILO[e.id]!.linea}</small></button>)}
    </section>
    <section className="ar-placas" aria-label="Ajustes de la partida" data-tira="">
      {placas.map(a => <PlacaLadrillo key={a.id} a={a} foco={aqui === a.id} paso={d => { paso(a, d); alBoton(); }} todas={() => setAbre(a.id)} />)}
      <button type="button" data-b="c" className="ar-mas" onClick={() => { setMas(true); setMasFila(0); sonar("clic"); }}><Ficha b="c" /><b>Más ajustes</b>{cambiados > 0 && <i>{cambiados} {cambiados === 1 ? "cambio" : "cambios"}</i>}</button>
    </section>
    <footer className="ar-pie"><p className="ar-frase" aria-live="polite">{resumenArena(lugar, p.reglas, p.modalidad, cpu, p.nivel)}</p>{nota && <p className="ar-nota">{nota}</p>}
      <div ref={ya}><BotonMando b="x" grande autoFocus onClick={comenzar}>¡A la nave!</BotonMando></div></footer>
    <Flechas fila={cambiaFila} elige={elige} />
    {abierta ? <Ventana titulo={abierta.titulo} cerrar={() => setAbre(null)}>
      <div className="ar-opciones">{abierta.items.map(x => <button key={x.id} type="button" autoFocus={x.id === abierta.puesto} aria-pressed={x.id === abierta.puesto} onClick={() => { abierta.poner(x.id); sonar("clic"); setAbre(null); }}>{x.nombre}</button>)}</div>
    </Ventana> : mas && <Ventana titulo="Más ajustes" cerrar={() => setMas(false)} listo>
      <div className="ar-rejilla" data-tira="">{otras.map((a, i) => <PlacaLadrillo key={a.id} a={a} foco={flechas && i === masFila} paso={d => paso(a, d)} todas={() => setAbre(a.id)} />)}</div>
      <Flechas fila={d => { setFlechas(true); setMasFila((masFila + d + otras.length) % otras.length); sonar("clic"); }} elige={d => { setFlechas(true); paso(otras[masFila]!, d); }} />
    </Ventana>}
  </div>;
}

/** Lo que aprietan las flechas del mando y del teclado. */
const Flechas = ({ fila, elige }: { fila: (d: number) => void; elige: (d: number) => void }) => <span className="ar-flechas">
  {([["arr", () => fila(-1)], ["aba", () => fila(1)], ["izq", () => elige(-1)], ["der", () => elige(1)]] as const).map(([d, f]) => <button key={d} type="button" data-ir={d} tabIndex={-1} aria-hidden="true" onClick={f} />)}
</span>;

/** Un ajuste como ladrillo: un toque pasa al siguiente valor; dejarlo apretado, o la flechita, enseña todos. */
function PlacaLadrillo({ a, foco, paso, todas }: { a: Placa; foco: boolean; paso: (d: number) => void; todas: () => void }) {
  const reloj = useRef(0), largo = useRef(false), suelta = () => clearTimeout(reloj.current);
  useEffect(() => suelta, []);
  const i = a.items.findIndex(x => x.id === a.puesto), nombre = a.items[i]?.nombre ?? "";
  return <div className={"ar-placa" + (foco ? " fila" : "")} style={{ "--c": a.color } as CSSProperties} data-ajuste={a.id}>
    {a.cuenta && <button type="button" className="ar-cuenta" aria-label="Un rival menos" disabled={i <= 0} onClick={() => paso(-1)}>−</button>}
    <button type="button" className="ar-valor" aria-label={`${a.titulo}: ${nombre}. Toca para cambiar`} onContextMenu={e => e.preventDefault()}
      onPointerDown={() => { largo.current = false; suelta(); reloj.current = window.setTimeout(() => { largo.current = true; todas(); }, 450); }} onPointerUp={suelta} onPointerLeave={suelta} onPointerCancel={suelta}
      onClick={() => { if (largo.current) { largo.current = false; return; } paso(1); }}><Ico id={a.icono} /><b key={a.puesto}>{nombre}</b></button>
    {a.cuenta ? <button type="button" className="ar-cuenta" aria-label="Un rival más" disabled={i >= a.items.length - 1} onClick={() => paso(1)}>+</button>
      : <button type="button" className="ar-todas" aria-label={`${a.titulo}: ver todas`} onClick={todas}>▾</button>}
  </div>;
}

function Ventana({ titulo, cerrar, listo, children }: { titulo: string; cerrar: () => void; listo?: boolean; children: ReactNode }) {
  return <div className="ar-velo-v" data-mando onClick={e => { if (e.target === e.currentTarget) cerrar(); }}>
    <div className="ar-ventana" role="dialog" aria-modal="true" aria-label={titulo}><h2>{titulo}</h2>{children}
      <footer><BotonMando b="o" onClick={cerrar}>Atrás</BotonMando>{listo && <BotonMando b="x" autoFocus onClick={cerrar}>Listo</BotonMando>}</footer></div>
  </div>;
}
