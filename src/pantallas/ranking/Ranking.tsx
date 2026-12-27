// Ranking «salón de campeones» (ALV_PLAN_RANKING_LOGROS.md v2, etapa 1; Maestro v1.54, 14.3), con el estilo de videojuego
// (tanda 4, 23 dic 2026): podio de ladrillos con las tres figuras y tabla al lado, todo en una pantalla.
// Datos: ranking_jugadores y ranking_grupos (040). Los Puntos ALV los calcula el servidor.
import { Ico } from "../../ds/Ico";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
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
import { Torneos } from "./Torneos";
import "./ranking.css";

const BASE = import.meta.env.BASE_URL;
const num = (n: number) => Math.max(0, Math.round(n)).toLocaleString("es-MX");
const MES = () => new Date().toLocaleDateString("es-MX", { month: "long", timeZone: "America/Mexico_City" });

type Pestana = "general" | "individual" | "parejas" | "equipos" | "torneos" | "records" | "salon";
const PESTANAS: { id: Pestana; texto: string; largo?: string }[] = [
  { id: "general", texto: "General" }, { id: "individual", texto: "Individual" }, { id: "parejas", texto: "Parejas" },
  { id: "equipos", texto: "Equipos" }, { id: "torneos", texto: "Torneos" }, { id: "records", texto: "Récords" }, { id: "salon", texto: "La Fama", largo: "Salón de la Fama" },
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
  const [pestana, setPestana] = useState<Pestana>("general");
  const [filtro, setFiltro] = useState<FiltroRanking>("amigos");
  const [temporada, setTemporada] = useState(true);
  const [cat, setCat] = useState<Categoria>("victorias");
  const [voto, setVoto] = useState<CategoriaVoto | null>(null);
  const [jugadores, setJugadores] = useState<FilaJugador[] | null | undefined>(undefined);
  const [grupos, setGrupos] = useState<FilaGrupo[] | null | undefined>(undefined);
  const [enGlobal, setEnGlobal] = useState<boolean | null>(null);

  useEffect(() => { void leerRankingGlobal().then(setEnGlobal); }, [s.uid]);
  useEffect(() => {
    if (pestana !== "general" && pestana !== "individual") return;
    let vivo = true; setJugadores(undefined);
    void rankingJugadores(filtro, temporada).then(f => { if (vivo) setJugadores(f); });
    return () => { vivo = false; };
  }, [pestana === "general" || pestana === "individual", filtro, temporada]);
  useEffect(() => {
    if (pestana !== "parejas" && pestana !== "equipos") return;
    let vivo = true; setGrupos(undefined);
    void rankingGrupos(pestana, filtro, temporada).then(f => { if (vivo) setGrupos(f); });
    return () => { vivo = false; };
  }, [pestana, filtro, temporada]);
  useEffect(() => { void cargarMisPuntos(); }, []);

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
      {pestana !== "records" && <SubPestanas chico boton="t" etiqueta="Periodo" valor={temporada ? "t" : "h"} alElegir={v => setTemporada(v === "t")} opciones={[{ id: "t", texto: "Temporada" }, { id: "h", texto: "Histórico" }]} />}
    </div>
  );
  const pie = filtro === "global" && enGlobal !== null && (
    <p className="rk-privacidad">
      {enGlobal ? "Apareces en el ranking Global." : "No apareces en el Global; solo te ven tus Amigos Legendarios Verdaderos."}
      <button type="button" className="sm-b" onClick={() => void alternarGlobal()}>{enGlobal ? "Ocultarme" : "Aparecer"}</button>
    </p>
  );
  const categorias = pestana === "individual" && (
    <SubPestanas chico flechas={["vizq", "vder"]} etiqueta="Categoría" valor={voto ?? cat} opciones={[...CATEGORIAS, ...VOTOS].map(c => ({ id: c.id as Categoria | CategoriaVoto, texto: c.titulo }))}
      alElegir={c => { const v = VOTOS.find(x => x.id === c); if (v) setVoto(v.id); else { setCat(c as Categoria); setVoto(null); } }} />
  );
  return (
    <SeccionMenu clase="rk" activa="ranking" titulo="Salón de campeones" subs={<SubPestanas hombros etiqueta="Secciones del ranking" opciones={PESTANAS} valor={pestana} alElegir={setPestana} />}>
      {pestana === "individual" && voto
        ? <Reconocimientos categoria={voto} filtro={filtro} temporada={temporada} yo={s.uid} etiqueta={etiquetaTemporada} arriba={<>{filtros}{categorias}</>} pie={pie} />
        : (pestana === "general" || pestana === "individual") && (
          <Jugadores key={pestana} filas={jugadores} cat={pestana === "general" ? "puntos" : cat} arriba={<>{filtros}{categorias}</>} pie={pie}
            yo={s.uid} vista={`${pestana}-${pestana === "general" ? "puntos" : cat}-${filtro}-${temporada ? "t" : "h"}`} etiqueta={etiquetaTemporada} ancho={ancho} />
        )}
      {(pestana === "parejas" || pestana === "equipos") && <div className="sm-cuerpo rk-angosto"><Grupos filas={grupos} modalidad={pestana} yo={s.uid} etiqueta={etiquetaTemporada} arriba={filtros} pie={pie} />
        <MisGrupos key={pestana} modalidad={pestana} alGuardar={() => void rankingGrupos(pestana, filtro, temporada).then(setGrupos)} /></div>}
      {pestana === "torneos" && <div className="sm-cuerpo rk-angosto"><Torneos yo={s.uid} admin={s.admin || !hayNube} /></div>}
      {pestana === "records" && <div className="sm-cuerpo">{filtros}<Records filtro={filtro} yo={s.uid} />{pie}</div>}
      {pestana === "salon" && <div className="sm-cuerpo rk-angosto"><Salon /></div>}
    </SeccionMenu>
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
      {suman.length ? <Podio filas={suman.slice(0, 3)} unidad={de} yo={yo} /> : (
        <div className="rk-podio-libre">
          {nota ? <p className="sm-aviso" role="status">{nota}</p> : <><b>El primer lugar está libre</b><BotonMando b="x" grande onClick={() => ir("modos")}>¡Jugar!</BotonMando></>}
        </div>
      )}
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

function Grupos({ filas, modalidad, yo, etiqueta, arriba, pie }: { filas: FilaGrupo[] | null | undefined; modalidad: "parejas" | "equipos"; yo: string; etiqueta: string; arriba: ReactNode; pie: ReactNode }) {
  const titulo = modalidad === "parejas" ? "Mejores parejas" : "Mejores equipos";
  const nota = filas === undefined ? "Leyendo el ranking…" : filas === null ? "No se pudo leer el ranking. Revisa tu conexión." : filas.length ? null
    : `Todavía no hay ${modalidad} con partidas (${etiqueta.toLowerCase()}). Jueguen una partida ${modalidad === "parejas" ? "en parejas" : "por equipos"} para estrenar esta tabla.`;
  return (
    <section className="pf-bloque rk-tabla-caja" aria-label={`${titulo}, ${etiqueta}`}>
      {arriba}
      <h2 className="pf-tit"><span>{titulo}</span><small className="rk-periodo">{etiqueta}</small></h2>
      {nota ? <p className="pf-suave rk-vacio" role="status">{nota}</p> : <ol className="rk-tabla">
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
    vacio={`Todavía nadie recibe votos de «${def.titulo}». Se vota al final de cada noche, en la pestaña Torneos.`} />;
}

const COLORES = ["#ff3b6b", "#ffc21a", "#2ee6d6", "#4f8dff", "#a35cff", "#7ff7a0", "#ff8a1f", "#ffffff"];
const EMOJIS = ["👑", "🔥", "⚡", "🦁", "🐍", "🦄", "💀", "🎯", "🍕", "🚀", "🌮", "🎉"];

/** Ponle nombre, color y emoji a tus parejas y equipos (043, D4). */
function MisGrupos({ modalidad, alGuardar }: { modalidad: "parejas" | "equipos"; alGuardar: () => void }) {
  const [lista, setLista] = useState<MiGrupo[] | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [nombre, setNombre] = useState(""); const [color, setColor] = useState(COLORES[0]!); const [emoji, setEmoji] = useState(EMOJIS[0]!);
  useEffect(() => { void misGrupos().then(setLista); }, []);
  const mios = (lista ?? []).filter(g => g.modalidad === modalidad);
  if (!mios.length) return null;
  const abrir = (g: MiGrupo) => { setEditando(g.grupo); setNombre(g.nombre ?? ""); setColor(g.color ?? COLORES[0]!); setEmoji(g.emoji ?? EMOJIS[0]!); };
  const guardar = async (g: MiGrupo) => {
    const error = await nombrarGrupo(g.grupo, nombre.trim(), color, emoji);
    if (error) { aviso(error); return; }
    aviso("Guardado."); setEditando(null); void misGrupos().then(setLista); alGuardar();
  };
  return (
    <section className="pf-bloque rk-misgrupos" aria-label={`Tus ${modalidad}`}>
      <h2 className="pf-tit"><span>Tus {modalidad}</span></h2>
      <ul className="rk-misgrupos-lista">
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
      </ul>
    </section>
  );
}

/** Récords históricos (044). El fiestero solo cuenta partidas con Drunk y nunca da puntos ni XP (D7). */
function Records({ filtro, yo }: { filtro: FiltroRanking; yo: string }) {
  const [lista, setLista] = useState<Record_[] | null | undefined>(undefined);
  const [oculto, setOculto] = useState<boolean | null>(null);
  const cargar = () => records(filtro).then(setLista);
  useEffect(() => { setLista(undefined); void cargar(); }, [filtro]);
  useEffect(() => { void leerOcultarBebidas().then(setOculto); }, []);
  const alternar = async () => {
    const nuevo = !oculto;
    if (await fijarOcultarBebidas(nuevo)) { setOculto(nuevo); aviso(nuevo ? "Tu estadística de bebidas ya no se muestra." : "Tu estadística de bebidas se vuelve a mostrar."); void cargar(); }
    else aviso("No se pudo cambiar.");
  };
  if (lista === undefined) return <p className="sm-aviso" role="status">Buscando récords…</p>;
  if (lista === null) return <p className="sm-aviso" role="status">No se pudieron leer los récords.</p>;
  return (
    <>
      <ul className="rk-records">
        {RECORDS.map((d, i) => {
          const r = lista.find(x => x.clave === d.clave);
          return (
            <li key={d.clave} className={"rk-record" + (r?.id === yo ? " yo" : "") + (r ? "" : " libre")} style={{ "--i": i } as CSSProperties}>
              <span className="rk-record-emoji" aria-hidden="true"><Ico id={d.ico} color /></span>
              <b className="rk-record-tit">{d.titulo}</b>
              <small className="rk-record-txt">{d.texto}</small>
              {r ? <span className="rk-record-quien"><Retrato f={r} /><span><b>{r.nombre}{r.id === yo && <em>Tú</em>}</b><small>{num(r.valor)} {d.unidad}</small></span></span>
                : <span className="rk-record-quien vacio">Nadie todavía. ¡Es tuyo si lo quieres!</span>}
              {r && r.id !== yo && r.mio > 0 && <small className="rk-record-mio">Tú: {num(r.mio)}</small>}
            </li>
          );
        })}
      </ul>
      {oculto !== null && <p className="rk-privacidad">{oculto ? "Tu estadística de bebidas está oculta." : "Tu estadística de bebidas se muestra en «El fiestero»."}
        <button type="button" className="sm-b" onClick={() => void alternar()}>{oculto ? "Mostrarla" : "Ocultarla"}</button></p>}
    </>
  );
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesTexto = (e: string) => { const [a, m] = e.split("-"); return `${MESES[Number(m) - 1] ?? ""} ${a}`; };

/** Salón de la Fama (044): fotos fijas de campeones de temporada, parejas, equipos y torneos. */
function Salon() {
  const [lista, setLista] = useState<FilaSalon[] | null | undefined>(undefined);
  useEffect(() => { void salonDeLaFama().then(setLista); }, []);
  if (lista === undefined) return <p className="sm-aviso" role="status">Abriendo el Salón de la Fama…</p>;
  if (lista === null) return <p className="sm-aviso" role="status">No se pudo leer el Salón de la Fama.</p>;
  if (!lista.length) return <section className="pf-bloque rk-hueco"><p className="pf-suave">El Salón de la Fama se llena al cerrar cada mes y cada torneo. El primer campeón de temporada se corona el día 1 del próximo mes.</p></section>;
  const meses = [...new Set(lista.filter(x => x.tipo !== "torneo").map(x => x.etiqueta))];
  const torneos = lista.filter(x => x.tipo === "torneo");
  return (
    <>
      {meses.map(m => {
        const xs = lista.filter(x => x.etiqueta === m && x.tipo !== "torneo");
        const podio = xs.filter(x => x.tipo === "temporada");
        const grupos = xs.filter(x => x.tipo !== "temporada");
        return (
          <section key={m} className="pf-bloque rk-salon" aria-label={`Temporada de ${mesTexto(m)}`}>
            <h2 className="pf-tit"><span>Temporada de {mesTexto(m)}</span></h2>
            {podio.length > 0 && <Podio filas={podio.map((x, i) => ({ posicion: x.posicion, lugar: x.posicion, valor: x.valor, id: `${m}-${i}`, nombre: x.nombres[0] ?? "", nivel: 1, figura: x.figura,
              puntos_alv: x.valor, victorias: 0, partidas: 0, mvp: 0, racha: 0, juegos: 0, victorias_azar: 0, victorias_deduccion: 0 }))} unidad="PA" yo="" />}
            {grupos.length > 0 && <ul className="rk-salon-grupos">{grupos.map((g, i) => (
              <li key={i}><b>{g.tipo === "pareja" ? "Mejor pareja" : "Mejor equipo"}</b><small>{g.nombres.join(" + ")} · {num(g.valor)} PA</small></li>
            ))}</ul>}
          </section>
        );
      })}
      {torneos.length > 0 && (
        <section className="pf-bloque rk-salon" aria-label="Campeones de torneos">
          <h2 className="pf-tit"><span>Campeones de torneos</span></h2>
          <ul className="rk-salon-grupos">{torneos.map((t, i) => (
            <li key={i}><b>{t.etiqueta}</b><small>{t.nombres.join(", ")} · {num(t.valor)} PA</small></li>
          ))}</ul>
        </section>
      )}
    </>
  );
}
