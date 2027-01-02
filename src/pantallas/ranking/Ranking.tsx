// Ranking «Sala de trofeos» (encargo 2027-01-01, pieza B): un pasillo de gala en 3D con cinco paradas (podio, récords,
// torneos, equipos y La Fama). La escena es una sola (escena3d.ts) y vive detrás; aquí están los paneles de cada parada,
// que funcionan igual sin 3D. Datos: ranking_jugadores y ranking_grupos (040). Los Puntos ALV los calcula el servidor.
import { Ico } from "../../ds/Ico";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { apodoDe, semillaDe, useFoto } from "../../app/figura3d";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { tituloPorNivel } from "../../engine/economia";
import { CATEGORIAS, RECORDS, VOTOS, fijarOcultarBebidas, leerOcultarBebidas, records, salonDeLaFama, type FilaSalon, type Record_, misGrupos, nombrarGrupo, rankingReconocimientos, type CategoriaVoto, type FilaVoto, type MiGrupo, fijarRankingGlobal, leerRankingGlobal, ordenarPor, rankingGrupos, rankingJugadores, cargarMisPuntos,
  type Categoria, type FilaGrupo, type FilaJugador, type FiltroRanking } from "../../servicios/ranking";
import { hayNube } from "../../servicios/cliente";
import { aviso, useAncho } from "../comun";
import { SeccionMenu, SubPestanas } from "../SeccionMenu";
import { BotonMando } from "../azotea/Mando";
import type { Parada } from "./escena3d";
import { FotoEnSala, ProveeSala, Ventana, usarSala, useSala } from "./Sala3D";
import { Torneos } from "./Torneos";
import { sonar } from "../../app/sonido";
import "./ranking.css";

const BASE = import.meta.env.BASE_URL;
const num = (n: number) => Math.max(0, Math.round(n)).toLocaleString("es-MX");
const MES = () => new Date().toLocaleDateString("es-MX", { month: "long", timeZone: "America/Mexico_City" });

const PARADAS: { id: Parada; texto: string; largo?: string }[] = [
  { id: "podio", texto: "Podio" }, { id: "records", texto: "Récords" }, { id: "torneos", texto: "Torneos" },
  { id: "equipos", texto: "Equipos", largo: "Parejas y equipos" }, { id: "fama", texto: "La Fama", largo: "Salón de la Fama" },
];

// Arte de Elías con respaldo: si la imagen no existe, se usa la otra (o nada).
const faltan = new Set<string>();
export function Arte({ nombre, alterno, className = "" }: { nombre: string; alterno?: string; className?: string }) {
  const [falta, setFalta] = useState(() => faltan.has(nombre));
  if (falta && !alterno) return null;
  return <img decoding="async" className={className} src={falta ? alterno : `${BASE}arte/ui/ranking/${nombre}.webp`} alt="" draggable={false}
    onError={() => { if (!falta) { faltan.add(nombre); setFalta(true); } }} />;
}
export const MEDALLA = ["medalla-oro", "medalla-plata", "medalla-bronce"] as const;

// Flechas de subida o bajada: comparan con la última vez que se abrió esta vista en el aparato.
const claveVista = (uid: string, v: string) => `alv-ranking-${uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)}-${v}`;
function leerPrevias(clave: string): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(clave) ?? "{}") as Record<string, number>; } catch { return {}; }
}
function guardarPrevias(clave: string, pos: Record<string, number>) { try { localStorage.setItem(clave, JSON.stringify(pos)); } catch { /* sin almacenamiento */ } }

export function Ranking() {
  const s = useSesion();
  const ancho = useAncho();
  const [parada, setParada] = useState<Parada>("podio");
  const [modalidad, setModalidad] = useState<"parejas" | "equipos">("parejas");
  const [nombrando, setNombrando] = useState(false);
  const [record, setRecord] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroRanking>("amigos");
  const [temporada, setTemporada] = useState(true);
  const [cat, setCat] = useState<Categoria>("puntos");
  const [voto, setVoto] = useState<CategoriaVoto | null>(null);
  const [jugadores, setJugadores] = useState<FilaJugador[] | null | undefined>(undefined);
  const [grupos, setGrupos] = useState<FilaGrupo[] | null | undefined>(undefined);
  const [salon, setSalon] = useState<FilaSalon[] | null | undefined>(undefined);
  const [enGlobal, setEnGlobal] = useState<boolean | null>(null);

  useEffect(() => { void leerRankingGlobal().then(setEnGlobal); }, [s.uid]);
  useEffect(() => {
    if (parada !== "podio") return;
    let vivo = true; setJugadores(undefined);
    void rankingJugadores(filtro, temporada).then(f => { if (vivo) setJugadores(f); });
    return () => { vivo = false; };
  }, [parada === "podio", filtro, temporada]);
  useEffect(() => {
    if (parada !== "equipos") return;
    let vivo = true; setGrupos(undefined);
    void rankingGrupos(modalidad, filtro, temporada).then(f => { if (vivo) setGrupos(f); });
    return () => { vivo = false; };
  }, [parada === "equipos", modalidad, filtro, temporada]);
  // Las copas ganadas de la vitrina y La Fama salen de la misma lista.
  const conSalon = parada === "torneos" || parada === "fama";
  useEffect(() => { if (conSalon && !salon) void salonDeLaFama().then(setSalon); }, [conSalon]);
  useEffect(() => { void cargarMisPuntos(); }, []);

  const irA = useCallback((p: Parada) => { setParada(p); setRecord(null); setNombrando(false); }, []);
  const { mando, lienzo } = usarSala(parada, record, d => { const i = PARADAS.findIndex(p => p.id === parada); sonar("paso"); irA(PARADAS[(i + d + PARADAS.length) % PARADAS.length]!.id); });

  const alternarGlobal = async () => {
    const nuevo = !(enGlobal ?? true);
    if (await fijarRankingGlobal(nuevo)) { setEnGlobal(nuevo); aviso(nuevo ? "Ya apareces en el ranking Global." : "Ya no apareces en el Global. Tus amigos te siguen viendo."); }
    else aviso("No se pudo cambiar. Intenta de nuevo.");
  };

  const etiquetaTemporada = temporada ? `Temporada de ${MES()}` : "Histórico";
  // Con quién y de cuándo: van dentro del panel, arriba de la tabla.
  const filtros = (
    <div className="rk-filtros">
      <SubPestanas chico boton="c" etiqueta="Con quién comparar" valor={filtro} alElegir={setFiltro} opciones={[{ id: "amigos", texto: "Amigos", largo: "Amigos Legendarios Verdaderos" }, { id: "global", texto: "Global" }]} />
      {parada !== "records" && <SubPestanas chico boton="t" etiqueta="Periodo" valor={temporada ? "t" : "h"} alElegir={v => setTemporada(v === "t")} opciones={[{ id: "t", texto: "Temporada" }, { id: "h", texto: "Histórico" }]} />}
    </div>
  );
  const pie = filtro === "global" && enGlobal !== null && (
    <p className="rk-privacidad">
      {enGlobal ? "Apareces en el ranking Global." : "No apareces en el Global; solo te ven tus Amigos Legendarios Verdaderos."}
      <button type="button" className="sm-b" onClick={() => void alternarGlobal()}>{enGlobal ? "Ocultarme" : "Aparecer"}</button>
    </p>
  );
  const categorias = (
    <SubPestanas chico flechas={["vizq", "vder"]} etiqueta="Categoría" valor={voto ?? cat} opciones={[...CATEGORIAS, ...VOTOS].map(c => ({ id: c.id as Categoria | CategoriaVoto, texto: c.titulo }))}
      alElegir={c => { const v = VOTOS.find(x => x.id === c); if (v) setVoto(v.id); else { setCat(c as Categoria); setVoto(null); } }} />
  );
  return (
    <ProveeSala value={mando}>
      <SeccionMenu clase="rk" activa="ranking" titulo="Sala de trofeos" detras={lienzo} subs={<SubPestanas hombros etiqueta="Paradas de la sala" opciones={PARADAS} valor={parada} alElegir={irA} />}>
        {parada === "podio" && (voto
          ? <Reconocimientos categoria={voto} filtro={filtro} temporada={temporada} yo={s.uid} etiqueta={etiquetaTemporada} arriba={<>{filtros}{categorias}</>} pie={pie} />
          : <Jugadores filas={jugadores} cat={cat} arriba={<>{filtros}{categorias}</>} pie={pie}
              yo={s.uid} vista={`${cat === "puntos" ? "general" : "individual"}-${cat}-${filtro}-${temporada ? "t" : "h"}`} etiqueta={etiquetaTemporada} ancho={ancho} />)}
        {parada === "records" && <Records filtro={filtro} yo={s.uid} elegido={record} alElegir={setRecord} arriba={filtros} pie={pie} />}
        {parada === "torneos" && <Torneos yo={s.uid} nombre={s.nombre} admin={s.admin || !hayNube} salon={salon ?? []} alFama={() => irA("fama")} />}
        {parada === "equipos" && <Equipos filas={grupos} modalidad={modalidad} alModalidad={setModalidad} nombrando={nombrando} alNombrar={setNombrando} yo={s.uid} etiqueta={etiquetaTemporada} arriba={filtros} pie={pie}
          alGuardar={() => void rankingGrupos(modalidad, filtro, temporada).then(setGrupos)} />}
        {parada === "fama" && <Salon lista={salon} yo={s.nombre} />}
      </SeccionMenu>
    </ProveeSala>
  );
}

/** Fila lista para el podio y la tabla. */
type ConLugar = FilaJugador & { lugar: number; valor: number };

/** Podio de ladrillos y, al lado, la tabla con sus filtros. `filas` ya viene ordenado; undefined: cargando; null: sin conexión. */
function Tablero({ filas, titulo, etiqueta, unidad, yo, arriba, pie, vacio, previas = {}, tope = 20 }: {
  filas: ConLugar[] | null | undefined; titulo: string; etiqueta: string; unidad: string | ((n: number) => string); yo: string; arriba: ReactNode; pie: ReactNode; vacio: string; previas?: Record<string, number>; tope?: number;
}) {
  const lista = useRef<HTMLOListElement>(null);
  const suman = (filas ?? []).filter(f => f.valor > 0), mia = filas?.find(f => f.id === yo), visibles = (filas ?? []).slice(0, tope);
  const miaFuera = mia && !visibles.includes(mia), de = (n: number) => typeof unidad === "string" ? unidad : unidad(n);
  // La tabla abre donde estás tú; los tres primeros ya se ven en el podio.
  useEffect(() => {
    const l = lista.current, f = l?.querySelector<HTMLElement>(".rk-fila.yo"); if (l && f) l.scrollTop = Math.max(0, f.offsetTop - l.clientHeight / 2 + f.offsetHeight / 2);
  }, [filas]);
  const nota = filas === undefined ? "Leyendo el ranking…" : filas === null ? "No se pudo leer el ranking. Revisa tu conexión." : null;
  return (
    <div className="rk-dos">
      <Ventana>{suman.length ? <Podio filas={suman.slice(0, 3)} unidad={de} yo={yo} /> : (
        <div className="rk-podio-libre">
          {nota ? <p className="sm-aviso" role="status">{nota}</p> : <><b>El primer lugar está libre</b><BotonMando b="x" grande onClick={() => ir("modos")}>¡Jugar!</BotonMando></>}
        </div>
      )}</Ventana>
      <section className="pf-bloque rk-tabla-caja" aria-label={`${titulo}, ${etiqueta}`}>
        {arriba}
        <h2 className="pf-tit"><span>{titulo}</span><small className="rk-periodo">{etiqueta}</small></h2>
        {suman.length ? (
          <ol ref={lista} className="rk-tabla sm-desliza">
            {visibles.map(f => <Fila key={f.id} f={f} unidad={de(f.valor)} yo={yo} antes={previas[f.id]} />)}
            {miaFuera && <><li className="rk-salto" aria-hidden="true">···</li><Fila f={mia} unidad={de(mia.valor)} yo={yo} antes={previas[mia.id]} /></>}
          </ol>
        ) : <p className="pf-suave rk-vacio">{nota ? "" : vacio}</p>}
        {pie}
      </section>
    </div>
  );
}

/** Ranking de jugadores por una categoría. */
function Jugadores({ filas, cat, yo, vista, etiqueta, ancho, arriba, pie }: {
  filas: FilaJugador[] | null | undefined; cat: Categoria; yo: string; vista: string; etiqueta: string; ancho: boolean; arriba: ReactNode; pie: ReactNode;
}) {
  const orden = useMemo(() => (filas ? ordenarPor(filas, cat) : filas), [filas, cat]);
  const def = CATEGORIAS.find(c => c.id === cat)!;
  const clave = claveVista(yo, vista);
  // Lo de la visita anterior a esta misma tabla; se lee antes de guardar lo de hoy.
  const previas = useMemo(() => leerPrevias(clave), [clave]);
  useEffect(() => { if (orden?.length) guardarPrevias(clave, Object.fromEntries(orden.map(f => [f.id, f.lugar]))); }, [orden, clave]);
  return <Tablero filas={orden} titulo={def.titulo} etiqueta={etiqueta} unidad={def.unidad} yo={yo} arriba={arriba} pie={pie} previas={previas} tope={ancho ? 20 : 15}
    vacio={`Todavía nadie suma en «${def.titulo}» (${etiqueta.toLowerCase()}). Termina una partida y estrena la tabla.`} />;
}

function Retrato({ f, grande }: { f: Pick<FilaJugador, "id" | "figura">; grande?: boolean }) {
  const url = useFoto(f.figura, f.figura ? undefined : semillaDe(f.id), grande ? "cuerpo" : "busto");
  return <span className={grande ? "rk-cuerpo" : "rk-retrato"}>{url ? <img decoding="async" src={url} alt="" draggable={false} /> : <span className="rk-sin-foto" />}</span>;
}

/** Tres columnas de ladrillos con las figuras paradas encima. */
export function Podio({ filas, unidad, yo }: { filas: ConLugar[]; unidad: string | ((n: number) => string); yo: string }) {
  // Orden visual: 2.º, 1.º, 3.º
  const lugares = [filas[1], filas[0], filas[2]];
  return (
    <section className="rk-podio" aria-label="Podio">
      {lugares.map((f, i) => {
        const puesto = i === 1 ? 1 : i === 0 ? 2 : 3;
        if (!f) return <span key={i} className={`rk-escalon p${puesto} vacio`} />;
        return (
          <div key={f.id} className={`rk-escalon p${puesto}` + (f.id === yo ? " yo" : "")}>
            <Retrato f={f} grande />
            <div className="rk-placa">
              <b>{apodoDe(f.figura) ?? f.nombre}</b>
              <small>{num(f.valor)} {typeof unidad === "string" ? unidad : unidad(f.valor)}</small>
              <span className="rk-puesto" aria-label={`Lugar ${f.lugar}`}>{f.lugar}</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function Fila({ f, unidad, yo, antes }: { f: FilaJugador & { lugar: number; valor: number }; unidad: string; yo: string; antes?: number }) {
  const cambio = antes == null ? 0 : antes - f.lugar;
  const apodo = apodoDe(f.figura);
  return (
    <li className={"rk-fila" + (f.id === yo ? " yo" : "") + (f.lugar <= 3 && f.valor > 0 ? ` top${f.lugar}` : "")}>
      <b className="rk-pos">{f.lugar}</b>
      <span className={"rk-marco" + (f.rareza_titulo ? ` r-${f.rareza_titulo}` : "")}><Retrato f={f} /></span>
      <span className="rk-nombre">
        <b>{apodo ?? f.nombre}{f.id === yo && <em>Tú</em>}</b>
        <small>{apodo ? `@${f.nombre} · ` : ""}Niv. {f.nivel} · {f.titulo ? <i className={`rk-tlogro r-${f.rareza_titulo ?? "comun"}`}>{f.titulo}</i> : tituloPorNivel(f.nivel)}</small>
      </span>
      {cambio !== 0 && <span className={"rk-cambio " + (cambio > 0 ? "sube" : "baja")} aria-label={cambio > 0 ? `Subió ${cambio}` : `Bajó ${-cambio}`}>
        <i aria-hidden="true" />{Math.abs(cambio)}
      </span>}
      <span className="rk-valor"><b>{num(f.valor)}</b><small>{unidad}</small></span>
    </li>
  );
}

/** Placas de ladrillo en la pared y, al lado, la tabla completa o el taller para nombrar a los tuyos. */
function Equipos({ modalidad, alModalidad, nombrando, alNombrar, alGuardar, ...resto }: { filas: FilaGrupo[] | null | undefined; modalidad: "parejas" | "equipos"; alModalidad: (m: "parejas" | "equipos") => void; nombrando: boolean; alNombrar: (si: boolean) => void; yo: string; etiqueta: string; arriba: ReactNode; pie: ReactNode; alGuardar: () => void }) {
  const sala = useSala(), { filas, yo } = resto;
  useEffect(() => sala.pon({ equipos: (filas ?? []).slice(0, 6).map(g => ({ lugar: g.posicion, nombre: g.nombre_grupo ?? g.nombres.join(" + "), linea: `${num(g.puntos_alv)} PA · ${g.victorias} ${g.victorias === 1 ? "victoria" : "victorias"}`, color: g.color ?? null, emoji: g.emoji ?? null, mia: g.integrantes.includes(yo) })) }), [sala, filas, yo]);
  const cual = <SubPestanas chico flechas={["vizq", "vder"]} etiqueta="Parejas o equipos" valor={modalidad} alElegir={alModalidad} opciones={[{ id: "parejas", texto: "Parejas" }, { id: "equipos", texto: "Equipos" }]} />;
  return (
    <div className="rk-dos">
      <Ventana>{sala.plana && <span className="rk-plano"><Ico id="trofeo" color /></span>}</Ventana>
      {nombrando ? <MisGrupos key={modalidad} modalidad={modalidad} arriba={cual} alGuardar={alGuardar} alVolver={() => alNombrar(false)} />
        : <Grupos {...resto} modalidad={modalidad} arriba={<>{resto.arriba}{cual}</>} pie={<>{resto.pie}<button type="button" className="sm-b rk-al-pie" onClick={() => alNombrar(true)}>{modalidad === "parejas" ? "Nombrar a tus parejas" : "Nombrar a tus equipos"}</button></>} />}
    </div>
  );
}

function Grupos({ filas, modalidad, yo, etiqueta, arriba, pie }: { filas: FilaGrupo[] | null | undefined; modalidad: "parejas" | "equipos"; yo: string; etiqueta: string; arriba: ReactNode; pie: ReactNode }) {
  const titulo = modalidad === "parejas" ? "Mejores parejas" : "Mejores equipos";
  const nota = filas === undefined ? "Leyendo el ranking…" : filas === null ? "No se pudo leer el ranking. Revisa tu conexión." : filas.length ? null
    : `Todavía no hay ${modalidad} con partidas (${etiqueta.toLowerCase()}). Jueguen una partida ${modalidad === "parejas" ? "en parejas" : "por equipos"} para estrenar esta tabla.`;
  return (
    <section className="pf-bloque rk-tabla-caja" aria-label={`${titulo}, ${etiqueta}`}>
      {arriba}
      <h2 className="pf-tit"><span>{titulo}</span><small className="rk-periodo">{etiqueta}</small></h2>
      {nota ? <p className="pf-suave rk-vacio" role="status">{nota}</p> : <ol className="rk-tabla sm-desliza">
        {(filas ?? []).map(g => (
          <li key={g.integrantes.join("+")} className={"rk-fila grupo" + (g.integrantes.includes(yo) ? " yo" : "") + (g.posicion <= 3 ? ` top${g.posicion}` : "")}>
            <b className="rk-pos">{g.posicion}</b>
            {g.emoji ? <span className="rk-emoji" style={{ borderColor: g.color ?? undefined }} aria-hidden="true">{g.emoji}</span> : null}
            <span className="rk-nombre">
              <b style={g.color ? { color: g.color } : undefined}>{g.nombre_grupo ?? g.nombres.join(" + ")}</b>
              {g.nombre_grupo && <small>{g.nombres.join(" + ")}</small>}
              <small>{g.victorias} {g.victorias === 1 ? "victoria" : "victorias"} · {g.partidas} {g.partidas === 1 ? "partida" : "partidas"} · {g.porcentaje}%{g.racha > 1 ? ` · racha de ${g.racha}` : ""}</small>
            </span>
            <span className="rk-valor"><b>{num(g.puntos_alv)}</b><small>PA</small></span>
          </li>
        ))}
      </ol>}
      {pie}
    </section>
  );
}

/** Ranking por votos de la noche (043, D6). */
function Reconocimientos({ categoria, filtro, temporada, yo, etiqueta, arriba, pie }: { categoria: CategoriaVoto; filtro: FiltroRanking; temporada: boolean; yo: string; etiqueta: string; arriba: ReactNode; pie: ReactNode }) {
  const [filas, setFilas] = useState<ConLugar[] | null | undefined>(undefined);
  useEffect(() => {
    let v = true; setFilas(undefined);
    void rankingReconocimientos(filtro, categoria, temporada).then((fs: FilaVoto[] | null) => { if (v) setFilas(fs && fs.map(f => ({ ...f, lugar: f.posicion, valor: f.votos, puntos_alv: 0, victorias: 0, partidas: 0, mvp: 0, racha: 0, juegos: 0, victorias_azar: 0, victorias_deduccion: 0 }))); });
    return () => { v = false; };
  }, [categoria, filtro, temporada]);
  const def = VOTOS.find(v => v.id === categoria)!;
  return <Tablero filas={filas} titulo={def.titulo} etiqueta={etiqueta} unidad={n => (n === 1 ? "voto" : "votos")} yo={yo} arriba={arriba} pie={pie}
    vacio={`Todavía nadie recibe votos de «${def.titulo}». Se vota al final de cada noche, en la parada Torneos.`} />;
}

const COLORES = ["#ff3b6b", "#ffc21a", "#2ee6d6", "#4f8dff", "#a35cff", "#7ff7a0", "#ff8a1f", "#ffffff"];
const EMOJIS = ["👑", "🔥", "⚡", "🦁", "🐍", "🦄", "💀", "🎯", "🍕", "🚀", "🌮", "🎉"];

/** Ponle nombre, color y emoji a tus parejas y equipos (043, D4). */
function MisGrupos({ modalidad, arriba, alGuardar, alVolver }: { modalidad: "parejas" | "equipos"; arriba: ReactNode; alGuardar: () => void; alVolver: () => void }) {
  const [lista, setLista] = useState<MiGrupo[] | null | undefined>(undefined);
  const [editando, setEditando] = useState<string | null>(null);
  const [nombre, setNombre] = useState(""); const [color, setColor] = useState(COLORES[0]!); const [emoji, setEmoji] = useState(EMOJIS[0]!);
  useEffect(() => { void misGrupos().then(setLista); }, []);
  const mios = (lista ?? []).filter(g => g.modalidad === modalidad);
  const abrir = (g: MiGrupo) => { setEditando(g.grupo); setNombre(g.nombre ?? ""); setColor(g.color ?? COLORES[0]!); setEmoji(g.emoji ?? EMOJIS[0]!); };
  const guardar = async (g: MiGrupo) => {
    const error = await nombrarGrupo(g.grupo, nombre.trim(), color, emoji);
    if (error) { aviso(error); return; }
    aviso("Guardado."); setEditando(null); void misGrupos().then(setLista); alGuardar();
  };
  return (
    <section className="pf-bloque rk-tabla-caja" aria-label={`Tus ${modalidad}`}>
      {arriba}
      <h2 className="pf-tit"><span>Tus {modalidad}</span></h2>
      {!mios.length ? <p className="pf-suave rk-vacio" role="status">{lista === undefined ? "Buscando tus grupos…" : lista === null ? "No se pudieron leer tus grupos." : `Todavía no tienes ${modalidad}. Jueguen una partida ${modalidad === "parejas" ? "en parejas" : "por equipos"} y aquí le pones nombre, color y emoji.`}</p>
        : <ul className="rk-misgrupos-lista sm-desliza">
        {mios.map(g => (
          <li key={g.grupo}>
            {editando === g.grupo ? (
              <div className="rk-grupo-editor">
                <input value={nombre} maxLength={30} onChange={e => setNombre(e.target.value)} placeholder="Nombre" aria-label="Nombre" />
                <div className="rk-paleta" role="group" aria-label="Color">{COLORES.map(c => <button key={c} type="button" className={c === color ? "si" : ""} style={{ background: c }} aria-label={c} onClick={() => setColor(c)} />)}</div>
                <div className="rk-paleta emojis" role="group" aria-label="Emoji">{EMOJIS.map(e => <button key={e} type="button" className={e === emoji ? "si" : ""} onClick={() => setEmoji(e)}>{e}</button>)}</div>
                <div className="rk-nuevo-acciones"><button type="button" className="sm-b" onClick={() => setEditando(null)}>Cancelar</button>
                  <button type="button" className="sm-b si" disabled={nombre.trim().length < 2} onClick={() => void guardar(g)}>Guardar</button></div>
              </div>
            ) : (
              <button type="button" className="rk-migrupo" onClick={() => abrir(g)}>
                <span className="rk-emoji" style={{ borderColor: g.color ?? undefined }} aria-hidden="true">{g.emoji ?? "＋"}</span>
                <span className="rk-nombre"><b style={g.color ? { color: g.color } : undefined}>{g.nombre ?? "Sin nombre"}</b><small>{g.integrantes.join(" + ")} · {g.partidas} partidas</small></span>
                <span className="rk-editar">Editar</span>
              </button>
            )}
          </li>
        ))}
      </ul>}
      <button type="button" className="sm-b rk-al-pie" onClick={alVolver}>Volver a la tabla</button>
    </section>
  );
}

/** Cómo se llena cada pedestal vacío. */
const COMO: Record<string, string> = {
  "rey-del-caos": "Juega partidas completas: cuenta cada una que termines.", incansable: "Cumple los retos en vez de pasarlos.", sobreviviente: "Quédate hasta el final: cada ronda jugada suma.",
  desafortunado: "Este llega solo: pierde varias partidas seguidas.", traicionero: "Que te toque ser el impostor en los juegos de deducción.", bromista: "Haz reír: se vota al final de la noche, en la parada Torneos.",
  noctambulo: "Juega entre las 11 de la noche y las 5 de la mañana.", fiestero: "Solo cuenta en partidas con Drunk, y nunca da puntos ni XP.",
};

/** Récords históricos (044). El fiestero solo cuenta partidas con Drunk y nunca da puntos ni XP (D7). */
function Records({ filtro, yo, elegido, alElegir, arriba, pie }: { filtro: FiltroRanking; yo: string; elegido: string | null; alElegir: (c: string | null) => void; arriba: ReactNode; pie: ReactNode }) {
  const sala = useSala();
  const [lista, setLista] = useState<Record_[] | null | undefined>(undefined);
  const [oculto, setOculto] = useState<boolean | null>(null);
  const cargar = () => records(filtro).then(setLista);
  useEffect(() => { let v = true; setLista(undefined); void records(filtro).then(l => { if (v) setLista(l); }); return () => { v = false; }; }, [filtro]);
  useEffect(() => { void leerOcultarBebidas().then(setOculto); }, []);
  useEffect(() => { if (lista !== undefined) sala.pon({ records: RECORDS.map(d => { const r = lista?.find(x => x.clave === d.clave); return { clave: d.clave, titulo: d.titulo, linea: r ? `${r.nombre} · ${num(r.valor)}` : null, mio: r?.id === yo }; }) }); }, [sala, lista, yo]);
  const alternar = async () => {
    const nuevo = !oculto;
    if (await fijarOcultarBebidas(nuevo)) { setOculto(nuevo); aviso(nuevo ? "Tu estadística de bebidas ya no se muestra." : "Tu estadística de bebidas se vuelve a mostrar."); void cargar(); }
    else aviso("No se pudo cambiar.");
  };
  const i = RECORDS.findIndex(d => d.clave === elegido), d = RECORDS[i], r = d && lista?.find(x => x.clave === d.clave);
  const elige = (c: string) => { sonar(lista?.find(x => x.clave === c)?.id === yo ? "logro" : "revelar"); alElegir(c); };
  const pasa = (k: 1 | -1) => elige(RECORDS[(i + k + RECORDS.length) % RECORDS.length]!.clave);
  return (
    <div className="rk-dos">
      <Ventana alTocar={q => { if (q.startsWith("r:") && lista) elige(q.slice(2)); }} alPasar={d ? pasa : undefined}>
        {sala.plana && <span className="rk-plano"><Ico id={d?.ico ?? "trofeo"} color /></span>}
      </Ventana>
      <section className="pf-bloque rk-tabla-caja" aria-label="Récords">
        {arriba}
        {lista === undefined ? <p className="pf-suave rk-vacio" role="status">Buscando récords…</p> : lista === null ? <p className="pf-suave rk-vacio" role="status">No se pudieron leer los récords. Revisa tu conexión.</p>
          : d ? (
            <div className={"rk-detalle" + (r?.id === yo ? " yo" : "")} key={d.clave}>
              <div className="rk-detalle-cab">
                <button type="button" className="rk-paso" data-ir="vizq" onClick={() => pasa(-1)} aria-label="Récord anterior">‹</button>
                <h2><Ico id={d.ico} color /><span>{d.titulo}</span></h2>
                <button type="button" className="rk-paso" data-ir="vder" data-primero="" onClick={() => pasa(1)} aria-label="Récord siguiente">›</button>
              </div>
              <p className="rk-detalle-txt">{d.texto}</p>
              {r ? <>
                <div className="rk-detalle-quien"><Retrato f={r} /><span><small>Lo tiene</small><b>{r.nombre}{r.id === yo && <em>Tú</em>}</b></span><span className="rk-marca"><b>{num(r.valor)}</b><small>{d.unidad}</small></span></div>
                {/* El fiestero no se persigue: la bebida nunca se premia ni se reta (D7). */}
                {r.id !== yo && d.clave !== "fiestero" && <span className="rk-avance" aria-hidden="true"><i style={{ width: `${Math.min(100, r.valor ? r.mio / r.valor * 100 : 0)}%` }} /></span>}
                <p className="rk-nota">{d.clave === "fiestero" ? `Solo por diversión.${r.id === yo ? "" : ` Tú llevas ${num(r.mio)}.`}` : r.id === yo ? "Es tuyo. ¡Que nadie te lo quite!" : `Tú llevas ${num(r.mio)}. Te faltan ${num(r.valor - r.mio + 1)} para quitárselo.`}</p>
              </> : <p className="rk-detalle-libre"><b>Pedestal libre</b>{COMO[d.clave]}</p>}
              <BotonMando b="t" className="rk-al-pie" onClick={() => alElegir(null)}>Ver todos</BotonMando>
            </div>
          ) : <>
            <h2 className="pf-tit"><span>Récords de siempre</span><small className="rk-periodo">{lista.filter(x => x.id === yo).length} de {RECORDS.length} tuyos</small></h2>
            <ul className="rk-records sm-desliza">
              {RECORDS.map((x, k) => { const q = lista.find(y => y.clave === x.clave); return (
                <li key={x.clave}><button type="button" data-primero={k ? undefined : ""} className={"rk-record" + (q?.id === yo ? " yo" : "") + (q ? "" : " libre")} onClick={() => elige(x.clave)}>
                  <Ico id={x.ico} color /><span><b>{x.titulo}</b><small>{q ? `${q.id === yo ? "Tú" : q.nombre} · ${num(q.valor)} ${x.unidad}` : "Libre"}</small></span>
                </button></li>
              ); })}
            </ul>
          </>}
        {oculto !== null && (!d || d.clave === "fiestero") && <p className={"rk-privacidad" + (d ? "" : " en-lista")}><span>{oculto ? "Tu estadística de bebidas está oculta." : "Tus bebidas se muestran en «El fiestero»."}</span>
          <button type="button" className="sm-b" onClick={() => void alternar()}>{oculto ? "Mostrar bebidas" : "Ocultar bebidas"}</button></p>}
        {pie}
      </section>
    </div>
  );
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesTexto = (e: string) => { const [a, m] = e.split("-"); return `${MESES[Number(m) - 1] ?? ""} ${a}`; };

/** Salón de la Fama (044): retratos de los campeones de cada temporada, mejores parejas y equipos, y campeones de torneos. */
function Salon({ lista, yo }: { lista: FilaSalon[] | null | undefined; yo: string }) {
  const sala = useSala();
  const meses = useMemo(() => [...new Set((lista ?? []).filter(x => x.tipo !== "torneo").map(x => x.etiqueta))], [lista]);
  const torneos = useMemo(() => (lista ?? []).filter(x => x.tipo === "torneo"), [lista]);
  const [vista, setVista] = useState<string | null>(null);
  const cual = vista ?? meses[0] ?? (torneos.length ? "torneos" : null), enTorneos = cual === "torneos";
  const podio = useMemo(() => (enTorneos ? [] : (lista ?? []).filter(x => x.etiqueta === cual && x.tipo === "temporada").sort((a, b) => a.posicion - b.posicion)), [lista, cual]);
  const grupos = useMemo(() => (enTorneos ? [] : (lista ?? []).filter(x => x.etiqueta === cual && (x.tipo === "pareja" || x.tipo === "equipo"))), [lista, cual]);
  useEffect(() => sala.pon({ fama: {
    podio: enTorneos ? torneos.slice(0, 3).map((t, i) => ({ lugar: i + 1, nombre: t.nombres.join(", "), linea: t.etiqueta })) : podio.slice(0, 3).map((x, i) => ({ lugar: i + 1, nombre: x.nombres[0] ?? "", linea: `${num(x.valor)} PA` })),
    grupos: (["pareja", "equipo"] as const).map(t => grupos.find(g => g.tipo === t)).map((g, i) => ({ titulo: i ? "Mejor equipo" : "Mejor pareja", nombre: g ? g.nombres.join(" + ") : "Por coronar" })),
  } }), [sala, podio, grupos, torneos, enTorneos]);
  const cuadros = (enTorneos ? torneos : podio).slice(0, 3), nota = lista === undefined ? "Abriendo el Salón de la Fama…" : lista === null ? "No se pudo leer el Salón de la Fama. Revisa tu conexión." : !lista.length ? "Los marcos esperan. El Salón se llena al cerrar cada mes y cada torneo: el primer campeón se corona el día 1 del próximo mes." : null;
  return (
    <div className="rk-dos">
      {cuadros.map((x, i) => <FotoEnSala key={`${cual}-${i}`} sitio={`f${i}`} figura={x.figura} id={x.nombres[0] ?? ""} encuadre="busto" />)}
      <Ventana>{sala.plana && (podio.length ? <Podio unidad="PA" yo="" filas={podio.slice(0, 3).map((x, i) => ({ posicion: x.posicion, lugar: x.posicion, valor: x.valor, id: `${cual}-${i}`, nombre: x.nombres[0] ?? "", nivel: 1, figura: x.figura,
        puntos_alv: x.valor, victorias: 0, partidas: 0, mvp: 0, racha: 0, juegos: 0, victorias_azar: 0, victorias_deduccion: 0 }))} /> : <span className="rk-plano"><Ico id="trofeo" color /></span>)}</Ventana>
      <section className="pf-bloque rk-tabla-caja" aria-label="Salón de la Fama">
        {cual && <SubPestanas chico flechas={["vizq", "vder"]} etiqueta="Temporada" valor={cual} alElegir={setVista} opciones={[...meses.map(m => ({ id: m, texto: mesTexto(m) })), ...(torneos.length ? [{ id: "torneos", texto: "Torneos" }] : [])]} />}
        <h2 className="pf-tit"><span>{enTorneos ? "Campeones de torneos" : cual ? `Temporada de ${mesTexto(cual)}` : "Salón de la Fama"}</span></h2>
        {nota ? <p className="pf-suave rk-vacio" role="status">{nota}</p> : <ol className="rk-tabla sm-desliza">
          {(enTorneos ? torneos : podio).map((x, i) => (
            <li key={i} className={"rk-fila" + (x.nombres.includes(yo) ? " yo" : "") + (!enTorneos && x.posicion <= 3 ? ` top${x.posicion}` : enTorneos ? " top1" : "")}>
              <b className="rk-pos">{enTorneos ? 1 : x.posicion}</b>{!enTorneos && <span className="rk-marco"><Retrato f={{ id: x.nombres[0] ?? "", figura: x.figura }} /></span>}
              <span className="rk-nombre"><b>{x.nombres.join(", ")}</b>{enTorneos && <small>{x.etiqueta}</small>}</span><span className="rk-valor"><b>{num(x.valor)}</b><small>PA</small></span>
            </li>
          ))}
          {grupos.map((g, i) => <li key={`g${i}`} className={"rk-fila grupo sin-pos" + (g.nombres.includes(yo) ? " yo" : "")}><span className="rk-nombre"><small>{g.tipo === "pareja" ? "Mejor pareja" : "Mejor equipo"}</small><b>{g.nombres.join(" + ")}</b></span><span className="rk-valor"><b>{num(g.valor)}</b><small>PA</small></span></li>)}
        </ol>}
      </section>
    </div>
  );
}
