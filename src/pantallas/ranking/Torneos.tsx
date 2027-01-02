// Parada «Torneos» de la sala de trofeos: la copa del elegido al centro y las ganadas en la vitrina (migración 041; Maestro v1.54, T13).
// (a) Torneo de la noche: las copas de la sala en la que estás, en vivo (engine/copas.ts con el historial de la sala).
// (b) Torneos que abre el administrador: tabla por Puntos ALV, tiempo restante y «a N PA de subir».
// Sin rondas ni llaves (etapa 3 si se piden).
import { Ico } from "../../ds/Ico";
import { useEffect, useMemo, useState } from "react";
import { calcularCopas, esResultado } from "../../engine/copas";
import { enlace, type SalaV } from "../../servicios/enlace";
import { VOTOS, votarNoche, votosDeLaNoche, type FilaSalon, type CategoriaVoto, type ConteoVoto, type FilaJugador } from "../../servicios/ranking";
import { cancelarTorneo, crearTorneo, cuentaRegresiva, tablaTorneo, torneosVigentes, type FilaTorneo, type ModalidadTorneo, type Torneo } from "../../servicios/torneos";
import { aviso, confirmar } from "../comun";
import { SubPestanas } from "../SeccionMenu";
import { arteHub } from "../azotea/Cabecera";
import { Arte, Fila, Podio } from "./Ranking";
import { FotoEnSala, Ventana, useSala } from "./Sala3D";

const MODALIDAD: Record<ModalidadTorneo, string> = { todas: "Todas las partidas", individual: "Individual", parejas: "Parejas", equipos: "Equipos" };

export function Torneos({ yo, nombre, admin, salon, alFama }: { yo: string; nombre: string; admin: boolean; salon: FilaSalon[]; alFama: () => void }) {
  const sala3d = useSala();
  const [lista, setLista] = useState<Torneo[] | null | undefined>(undefined);
  const [sala, setSala] = useState<SalaV | null | undefined>(undefined);
  const [vista, setVista] = useState<string | null>(null);
  const [tabla, setTabla] = useState<{ de: string; filas: FilaTorneo[] | null } | null>(null);
  const [, setTic] = useState(0);
  const cargar = () => torneosVigentes().then(setLista);
  useEffect(() => { void cargar(); }, []);
  useEffect(() => { let v = true; void enlace.miSala().then(x => { if (v) setSala(x); }); return () => { v = false; }; }, []);
  // La cuenta regresiva se mueve sola.
  useEffect(() => { const t = setInterval(() => setTic(n => n + 1), 30000); return () => clearInterval(t); }, []);
  const activo = lista?.find(t => t.estado === "activo"), cual = vista ?? activo?.id ?? (sala ? "noche" : lista?.[0]?.id) ?? null;
  const t = lista?.find(x => x.id === cual), copa = t ?? activo ?? lista?.find(x => x.estado === "proximo"), filas = tabla && tabla.de === t?.id ? tabla.filas : undefined, reloj = copa ? cuentaRegresiva(copa) : "";
  useEffect(() => { if (!t) return; let v = true; void tablaTorneo(t.id).then(f => { if (v) setTabla({ de: t.id, filas: f }); }); return () => { v = false; }; }, [t?.id]);
  useEffect(() => {
    if (lista === undefined) return;
    const ganadas = [...(lista ?? []).filter(x => x.estado === "terminado").map(x => ({ id: x.id, nombre: x.nombre, quienes: x.campeones ?? [] })),
      ...salon.filter(x => x.tipo === "torneo" && !lista?.some(l => l.estado === "terminado" && l.nombre === x.etiqueta)).map((x, i) => ({ id: `fama-${i}`, nombre: x.etiqueta, quienes: x.nombres }))]
      .map(x => ({ id: x.id, nombre: x.nombre, quien: x.quienes.join(" + ") || "Sin campeón", mia: x.quienes.includes(nombre) }));
    sala3d.pon({ torneo: { copa: copa ? { id: copa.id, nombre: copa.nombre, quien: copa.estado === "terminado" ? copa.campeones?.join(" + ") || reloj : reloj, mia: false } : null, vitrina: ganadas.sort((a, b) => +b.mia - +a.mia).slice(0, 4) } });
  }, [sala3d, lista, salon, copa?.id, reloj, nombre]);
  const opciones = [...(sala ? [{ id: "noche", texto: "La noche", largo: "Torneo de la noche" }] : []), ...(lista ?? []).map(x => ({ id: x.id, texto: x.nombre })), ...(admin ? [{ id: "abrir", texto: "+ Abrir", largo: "Abrir un torneo" }] : [])];
  const aviso_ = lista === undefined ? "Buscando torneos…" : lista === null ? "No se pudieron leer los torneos. Revisa tu conexión." : `No hay torneos abiertos. ${admin ? "Abre el primero con «+ Abrir»." : "Cuando el administrador abra uno, su copa aparece aquí."}`;
  return (
    <div className="rk-dos">
      {(filas ?? []).slice(0, 2).map((f, i) => f.puntos_alv > 0 && <FotoEnSala key={`${cual}-${f.id}`} sitio={`t${i}`} figura={f.figura} id={f.id} encuadre="cuerpo" />)}
      <Ventana alTocar={q => { if (!q.startsWith("c:")) return; if (q.startsWith("c:fama-")) alFama(); else setVista(q.slice(2)); }}>
        {sala3d.plana && ((filas?.length ?? 0) >= 3 ? <Podio filas={completas(filas!).slice(0, 3)} unidad="PA" yo={yo} /> : <span className="rk-plano"><Ico id="trofeo" color /></span>)}
      </Ventana>
      <section className="pf-bloque rk-tabla-caja" aria-label="Torneos">
        {opciones.length > 0 && <SubPestanas chico flechas={["vizq", "vder"]} etiqueta="Torneo" valor={cual} alElegir={setVista} opciones={opciones} />}
        {cual === "abrir" && admin ? <NuevoTorneo alCrear={() => { setVista(null); void cargar(); }} alCancelar={() => setVista(null)} />
          : cual === "noche" && sala ? <TorneoNoche sala={sala} yo={yo} />
          : t ? <TarjetaTorneo key={t.id} t={t} yo={yo} admin={admin} tabla={filas}
              alCancelar={async () => { if (await cancelarTorneo(t.id)) { aviso("Torneo cancelado."); setVista(null); void cargar(); } else aviso("No se pudo cancelar."); }} />
          : <p className="pf-suave rk-vacio" role="status">{aviso_}</p>}
      </section>
    </div>
  );
}
const completas = (l: FilaTorneo[]) => l.map(f => ({ ...f, lugar: f.posicion, valor: f.puntos_alv, mvp: 0, racha: 0, juegos: 0, victorias_azar: 0, victorias_deduccion: 0 }));

/** Copas de la sala en la que estás: se recalculan cada 20 s con lo que ya terminó. */
function TorneoNoche({ sala, yo }: { sala: SalaV; yo: string }) {
  const [hist, setHist] = useState<unknown[]>([]);
  useEffect(() => {
    let v = true;
    const leer = () => enlace.historial(sala).then(h => { if (v) setHist(h); });
    void leer();
    const t = setInterval(leer, 20000);
    return () => { v = false; clearInterval(t); };
  }, [sala.id]);
  const filas = useMemo(() => {
    const rs = hist.filter(esResultado);
    if (!rs.length) return [];
    const c = calcularCopas(rs), nombres = new Map(rs.flatMap(r => r.jugadores.map(j => [j.id, j.nombre] as const)));
    const orden = Object.entries(c.totales).sort((a, b) => b[1] - a[1]);
    let lugar = 0, previo: number | null = null;
    return orden.map(([id, pts], i) => {
      if (pts !== previo) { lugar = i + 1; previo = pts; }
      return { posicion: lugar, lugar, valor: pts, id, nombre: nombres.get(id) ?? "Jugador", nivel: 1, figura: null, puntos_alv: pts, victorias: 0, partidas: rs.length,
        mvp: 0, racha: 0, juegos: 0, victorias_azar: 0, victorias_deduccion: 0 } satisfies FilaJugador & { lugar: number; valor: number };
    });
  }, [hist]);
  return (
    <div className="rk-cuerpo-panel sm-desliza">
      <h2 className="pf-tit"><span>Torneo de la noche</span><small className="rk-periodo">Sala {sala.codigo} · en vivo</small></h2>
      {!filas.length ? <p className="pf-suave">Todavía no termina ningún juego en esta sala. La tabla se arma sola al terminar el primero.</p> : (
        <ol className="rk-tabla">{filas.map(f => <Fila key={f.id} f={f} unidad="pts" yo={yo} />)}</ol>
      )}
      <p className="rk-nota">Suma los puntos de cada juego de esta noche. Las copas se entregan al cerrar la sala.</p>
      <VotosNoche evento={sala.id} yo={yo} gente={filas.map(f => ({ id: f.id, nombre: f.nombre }))} />
    </div>
  );
}

function TarjetaTorneo({ t, yo, admin, tabla, alCancelar }: { t: Torneo; yo: string; admin: boolean; tabla: FilaTorneo[] | null | undefined; alCancelar: () => void }) {
  const filas = completas(tabla ?? []);
  const mia = filas.find(f => f.id === yo);
  const arriba = mia && mia.lugar > 1 ? filas.filter(f => f.valor > mia.valor).at(-1) : undefined;
  return (
    <>
      <div className="rk-torneo-cab">
        <Arte nombre="torneo" alterno={arteHub("icono-ranking")} className="rk-torneo-ico" />
        <span className="rk-torneo-txt">
          <b>{t.nombre}</b>
          <small>{MODALIDAD[t.modalidad]} · {t.participantes} {t.participantes === 1 ? "participante" : "participantes"}{t.premio ? ` · Premio: ${t.premio}` : ""}</small>
        </span>
        <span className={`rk-reloj e-${t.estado}`}>{cuentaRegresiva(t)}</span>
      </div>
      {t.estado === "terminado" && t.campeones?.length ? <p className="rk-campeones">{t.campeones.length > 1 ? "Campeones" : "Campeón"}: <b>{t.campeones.join(", ")}</b></p> : null}
      {tabla === undefined ? <p className="pf-suave rk-vacio" role="status">Leyendo la tabla…</p>
          : tabla === null ? <p className="pf-suave rk-vacio">No se pudo leer la tabla.</p>
          : !filas.length ? <p className="pf-suave rk-vacio">Todavía nadie suma. Cada partida terminada {t.modalidad === "todas" ? "" : `en ${MODALIDAD[t.modalidad].toLowerCase()} `}cuenta.</p>
          : <>
              {t.estado === "activo" && mia && (mia.lugar === 1 ? <p className="rk-subir lider">Vas en primer lugar. ¡Que no te alcancen!</p>
                : arriba ? <p className="rk-subir">Estás a <b>{arriba.valor - mia.valor} PA</b> de alcanzar el lugar {arriba.lugar}.</p> : null)}
              <ol className="rk-tabla sm-desliza">{filas.slice(0, 20).map(f => <Fila key={f.id} f={f} unidad="PA" yo={yo} />)}
                {mia && mia.lugar > 20 && <><li className="rk-salto" aria-hidden="true">···</li><Fila f={mia} unidad="PA" yo={yo} /></>}
              </ol>
            </>}
      {admin && t.estado !== "terminado" && <button type="button" className="sm-b rk-al-pie" onClick={() => void confirmar({ titulo: `¿Cancelar «${t.nombre}»?`, texto: "Desaparece para todos.", si: "Cancelar torneo", no: "Dejarlo", peligro: true }).then(si => { if (si) alCancelar(); })}>Cancelar torneo</button>}
    </>
  );
}

/** Fin de hoy, en 7 días o fin de mes, en hora de México. */
function finDe(opcion: "hoy" | "semana" | "mes"): Date {
  const ahora = new Date();
  if (opcion === "semana") return new Date(ahora.getTime() + 7 * 86400e3);
  const mx = new Date(ahora.toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
  const desfase = ahora.getTime() - mx.getTime();
  const objetivo = opcion === "hoy" ? new Date(mx.getFullYear(), mx.getMonth(), mx.getDate() + 1) : new Date(mx.getFullYear(), mx.getMonth() + 1, 1);
  return new Date(objetivo.getTime() + desfase);
}

function NuevoTorneo({ alCrear, alCancelar }: { alCrear: () => void; alCancelar: () => void }) {
  const [nombre, setNombre] = useState("");
  const [modalidad, setModalidad] = useState<ModalidadTorneo>("todas");
  const [duracion, setDuracion] = useState<"hoy" | "semana" | "mes">("semana");
  const [premio, setPremio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const enviar = async () => {
    setEnviando(true);
    const error = await crearTorneo(nombre.trim(), modalidad, new Date(), finDe(duracion), premio.trim());
    setEnviando(false);
    if (error) { aviso(error); return; }
    aviso(`Torneo «${nombre.trim()}» abierto.`);
    setNombre(""); setPremio(""); alCrear();
  };
  return (
    <div className="rk-cuerpo-panel sm-desliza rk-nuevo">
      <h2 className="pf-tit"><span>Abrir un torneo</span><span className="pf-pronto">Solo administrador</span></h2>
      <label>Nombre<input value={nombre} maxLength={60} onChange={e => setNombre(e.target.value)} placeholder="ALV Champions" /></label>
      <label>Cuentan las partidas de<select value={modalidad} onChange={e => setModalidad(e.target.value as ModalidadTorneo)}>
        {(Object.keys(MODALIDAD) as ModalidadTorneo[]).map(m => <option key={m} value={m}>{MODALIDAD[m]}</option>)}</select></label>
      <SubPestanas chico etiqueta="Duración" valor={duracion} alElegir={setDuracion} opciones={[{ id: "hoy", texto: "Hasta hoy" }, { id: "semana", texto: "7 días" }, { id: "mes", texto: "Fin de mes" }]} />
      <label>Premio (texto, opcional)<input value={premio} maxLength={80} onChange={e => setPremio(e.target.value)} placeholder="Insignia de campeón" /></label>
      <p className="rk-nota">Empieza ahora. Suma los Puntos ALV de cada partida terminada hasta el final. Al terminar, quien tenga más gana el logro «Campeón».</p>
      <div className="rk-nuevo-acciones">
        <button type="button" className="sm-b" onClick={alCancelar}>Cancelar</button>
        <button type="button" className="sm-b si" disabled={enviando || nombre.trim().length < 3} onClick={() => void enviar()}>{enviando ? "Abriendo…" : "Abrir torneo"}</button>
      </div>
    </div>
  );
}

/** Votación de la noche (043, D6): cada quien vota una vez por categoría y puede cambiar su voto. Nadie ve quién votó. */
function VotosNoche({ evento, yo, gente }: { evento: string; yo: string; gente: { id: string; nombre: string }[] }) {
  const [conteo, setConteo] = useState<ConteoVoto[] | null>(null);
  const [abierta, setAbierta] = useState<CategoriaVoto | null>(null);
  const cargar = () => votosDeLaNoche(evento).then(setConteo);
  useEffect(() => { void cargar(); }, [evento]);
  const otros = gente.filter(g => g.id !== yo);
  if (!otros.length) return null;
  const votar = async (c: CategoriaVoto, id: string) => {
    const error = await votarNoche(evento, c, id);
    if (error) { aviso(error); return; }
    setAbierta(null); void cargar();
  };
  return (
    <div className="rk-votacion">
      <h3>Vota por los de esta noche</h3>
      <div className="rk-votos-lista">
        {VOTOS.map(v => {
          const mio = conteo?.find(x => x.categoria === v.id)?.mi_voto ?? null;
          const lider = conteo?.filter(x => x.categoria === v.id && x.votado).sort((a, b) => b.votos - a.votos)[0];
          return (
            <div key={v.id} className={"rk-voto" + (abierta === v.id ? " abierta" : "")}>
              <button type="button" className="rk-voto-cab" onClick={() => setAbierta(a => (a === v.id ? null : v.id))} aria-expanded={abierta === v.id}>
                <Ico id={v.ico} color /><b>{v.titulo}</b>
                <small>{mio ? `Votaste por ${gente.find(g => g.id === mio)?.nombre ?? "alguien"}` : "Sin votar"}{lider?.nombre ? ` · Va ganando ${lider.nombre}` : ""}</small>
              </button>
              {abierta === v.id && <div className="rk-voto-opciones">{otros.map(g => (
                <button key={g.id} type="button" className={g.id === mio ? "si" : ""} aria-pressed={g.id === mio} onClick={() => void votar(v.id, g.id)}>{g.nombre}</button>
              ))}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
