// Perfil «ficha del jugador» con el estilo de videojuego (tanda 4, 23 dic 2026; antes ALV_PERFIL_PROPUESTA.md): la figura
// parada en la columna de ladrillos de la pared del menú y sus paneles al lado, todo en una pantalla. Solo datos que ya
// existen; facción, tarjeta compartible y amigos son espacios reservados («Próximamente»), sin lógica.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { escribirCapsulas, figuraActiva, leerCapsulas, apodoDe, semillaDe, useCapsulas, useFoto, N_CAPSULAS, type Capsula } from "../../app/figura3d";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { tituloPorNivel } from "../../engine/economia";
import { sitioMenu } from "../../foro/ForoMenu";
import { CLAVE_PESTANA_TIENDA } from "../../servicios/aros";
import { enlace } from "../../servicios/enlace";
import { miProgresoLogros, type FilaLogro } from "../../servicios/logros";
import { useTienda } from "../../servicios/tienda";
import { aviso } from "../comun";
import { SeccionMenu, SubPestanas } from "../SeccionMenu";
import { useRecursos } from "../Recursos";
import { useMovimientos } from "../Social";
import { arteHub } from "../azotea/Cabecera";
import { EscenaAzotea } from "../azotea/EscenaAzotea";
import { AMBIENTE_FORO, AZOTEA } from "../azotea/paquetes";
import { BotonMando } from "../azotea/Mando";
import { RuedaFigura, type MandoRueda } from "../gestos/RuedaFigura";
import { Insignia } from "../logros/Logros";
import { ElegirAro } from "../medallon/Aros";
import "../logros/logros.css";
import "./ficha.css";

const num = (n: number) => Math.max(0, Math.round(n)).toLocaleString("es-MX");
const BASE = import.meta.env.BASE_URL;

type Pestana = "ficha" | "coleccion" | "amigos";
const PESTANAS = [{ id: "ficha", texto: "Ficha" }, { id: "coleccion", texto: "Colección" }, { id: "amigos", texto: "Amigos" }] as const satisfies readonly { id: Pestana; texto: string }[];

export function Perfil() {
  const s = useSesion();
  const r = useRecursos();
  const t = useTienda();
  const caps = useCapsulas(s.uid);
  const f = figuraActiva(caps);
  const rueda = useRef<MandoRueda>(null);
  const movs = useMovimientos();
  const [pestana, setPestana] = useState<Pestana>("ficha");
  const [lista, setLista] = useState<FilaLogro[] | null>(null);
  useEffect(() => { let v = true; void miProgresoLogros().then(x => { if (v) setLista(x); }); return () => { v = false; }; }, [s.uid]);
  const nombre = apodoDe(f) ?? s.nombre, titulo = tituloPorNivel(r.nivel);
  const ganados = (lista ?? []).filter(l => l.ganado).sort((a, b) => b.ganado!.localeCompare(a.ganado!));
  // Los que elegiste con «Destacar»; si no has elegido, los más recientes.
  const elegidos = ganados.filter(l => l.destacado), vitrina = (elegidos.length ? elegidos : ganados).slice(0, 3);
  const partidas = movs?.filter(m => m.tipo === "ganada" && m.motivo.startsWith("partida:")).length;
  const comodines = Object.values(t.comodines).reduce((a, n) => a + (n || 0), 0);
  const avance = Math.max(0, Math.min(1, r.costo ? r.xp / r.costo : 0));

  return (
    <SeccionMenu clase="pfj" titulo="Tu perfil" subs={<SubPestanas hombros etiqueta="Secciones del perfil" opciones={PESTANAS} valor={pestana} alElegir={setPestana} />}
      detras={<>
        <EscenaAzotea id={s.uid} figura={f} ambiente={AMBIENTE_FORO} plataforma={AZOTEA.plataforma} llegada={false} tope={innerHeight > innerWidth ? 2.8 : undefined /* en celular las pestañas le tapaban la cara a Hulk */} sitio={sitioMenu} onToque={(x, y) => rueda.current?.abrir(x, y)} />
        <RuedaFigura ref={rueda} jugador={s.uid} figura={f} pistaSobre=".pfj .az-figura" />
      </>}>
      <div className="pf-dos">
        <section className="pf-yo" aria-label="Tu personaje">
          <span className="pf-nivel" aria-label={`Nivel ${r.nivel}`}><small>Nivel</small><b>{r.nivel}</b></span>
          <span className="pf-nombres">
            <b>{nombre}</b>
            <small>@{s.nombre} · {titulo}{s.invitado && " · Prueba"}</small>
          </span>
          <BotonMando b="t" onClick={() => ir("personalizar")}>Cambiar</BotonMando>
        </section>

        <div className="pf-lado sm-cuerpo" key={pestana}>
          {pestana === "ficha" && <>
            <Bloque titulo={`Nivel ${r.nivel}`} extra={<span className="pf-falta">Faltan <b>{num(r.costo - r.xp)} XP</b> para el {r.nivel + 1}</span>}>
              <span className="pf-barra" role="img" aria-label={`${num(r.xp)} de ${num(r.costo)} XP`}><i style={{ width: `${avance * 100}%` }} /></span>
              <div className="pf-cifras">
                <span><b>{num(s.acumulada)}</b><small>XP acumulada</small></span>
                <span><b>{num(s.disponible)}</b><small>XP para gastar</small></span>
              </div>
            </Bloque>
            <ul className="pf-stats" aria-label="Estadísticas">
              <Stat arte="stat-partidas" valor={partidas == null ? "…" : partidas >= 500 ? "500+" : num(partidas)} texto="Partidas" />
              <Stat arte="stat-logros" valor={lista ? `${ganados.length}/${lista.length}` : "…"} texto="Logros" />
              <Stat arte="stat-figuras" valor={`${caps.slots.filter(Boolean).length}/${N_CAPSULAS}`} texto="Figuras" />
              <Stat arte="stat-comodines" valor={num(comodines)} texto="Comodines" />
            </ul>
            <Bloque titulo="Últimas XP">
              {movs && movs.length > 0 ? <ul className="pf-movs">{movs.slice(0, 5).map((m, i) => (
                <li key={i}><span>{m.motivo.replace("partida:", "Partida · ")}</span><b className={m.tipo === "ganada" ? "mas" : "menos"}>{m.tipo === "ganada" ? "+" : "−"}{num(m.xp)}</b></li>
              ))}</ul> : <p className="pf-suave">{movs ? "Tu primera XP llega al terminar tu primera partida." : "Leyendo…"}</p>}
            </Bloque>
          </>}

          {pestana === "coleccion" && <>
            <Bloque titulo="Tus figuras" extra={<span className="pf-falta">Toca una para jugar con ella</span>}>
              <div className="pf-favs">{caps.slots.map((c, i) => <Favorito key={i} i={i} c={c} uid={s.uid} activa={caps.activa === i} />)}</div>
            </Bloque>
            <ElegirAro alTienda={() => { try { sessionStorage.setItem(CLAVE_PESTANA_TIENDA, "aros"); } catch { /* nada */ } ir("tienda"); }} />
            <Bloque titulo="Logros destacados" extra={<button type="button" className="pf-enlace" onClick={() => ir("logros")}>Ver todos</button>}>
              <div className="pf-logros">
                {[0, 1, 2].map(i => {
                  const l = vitrina[i];
                  return <span key={i} className={"pf-logro" + (l ? "" : " vacio")} title={l?.descripcion ?? undefined}>
                    {l ? <Insignia l={l} /> : <span className="pf-hueco" aria-hidden="true" />}<small>{l?.nombre ?? "Por ganar"}</small>
                  </span>;
                })}
              </div>
            </Bloque>
          </>}

          {pestana === "amigos" && <>
            <Bloque titulo="Amigos" extra={<span className="pf-pronto">Próximamente</span>}><p className="pf-suave">Aquí verás a tus amigos, si están en línea y su nivel.</p></Bloque>
            <Bloque titulo="Facción" extra={<span className="pf-pronto">Próximamente</span>}><p className="pf-suave">Las facciones llegan pronto.</p></Bloque>
            <Bloque titulo="Tarjeta de jugador" extra={<span className="pf-pronto">Próximamente</span>}><TarjetaVista foto={f} id={s.uid} nombre={nombre} nivel={r.nivel} titulo={titulo} /></Bloque>
          </>}
        </div>
      </div>
    </SeccionMenu>
  );
}

function Bloque({ titulo, extra, children }: { titulo: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="pf-bloque" aria-label={titulo}>
      <h2 className="pf-tit"><span>{titulo}</span>{extra}</h2>
      {children}
    </section>
  );
}

function Stat({ arte, valor, texto }: { arte: string; valor: string; texto: string }) {
  return <li className="pf-stat"><img decoding="async" src={`${BASE}arte/ui/perfil/${arte}.webp`} alt="" draggable={false} onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = arteHub("icono-logros"); }} /><b>{valor}</b><small>{texto}</small></li>;
}

/** Una de las 3 figuras guardadas. Tocarla la vuelve la predeterminada (la que juega); vacía, abre el taller. */
function Favorito({ i, c, uid, activa }: { i: number; c: Capsula | null; uid: string; activa: boolean }) {
  const foto = useFoto(c?.figura ?? null, undefined, "busto");
  const nombre = c ? apodoDe(c.figura) ?? (c.nombre || `Figura ${i + 1}`) : "Vacío";
  const usar = () => {
    if (!c) { ir("personalizar"); return; }
    if (activa) return;
    escribirCapsulas(uid, { ...leerCapsulas(uid), activa: i });
    void enlace.activarCapsula(i + 1);
    aviso(`Ahora juegas con ${nombre}`);
  };
  return (
    <button type="button" className={"pf-fav" + (activa ? " activa" : "") + (c ? "" : " vacio")} onClick={usar} aria-pressed={c ? activa : undefined}
      aria-label={c ? (activa ? `${nombre}, la figura con la que juegas` : `Jugar con ${nombre}`) : `Espacio ${i + 1} vacío. Crear figura`}>
      <span className="pf-fav-foto">{c ? (foto ? <img decoding="async" src={foto} alt="" draggable={false} /> : <span className="pf-cargando" />) : <span className="pf-mas">+</span>}</span>
      <small>{c ? nombre : "Crear"}</small>
      {activa && <em className="pf-sello">En juego</em>}
    </button>
  );
}

/** Vista previa de la tarjeta de jugador. Descargarla y compartirla llega después. */
function TarjetaVista({ foto, id, nombre, nivel, titulo }: { foto: ReturnType<typeof figuraActiva>; id: string; nombre: string; nivel: number; titulo: string }) {
  const url = useFoto(foto, foto ? undefined : semillaDe(id));
  return (
    <div className="pf-tarjeta">
      <span className="pf-carta" aria-hidden="true">
        <span className="pf-carta-foto">{url && <img decoding="async" src={url} alt="" draggable={false} />}</span>
        <span className="pf-carta-pie"><b>{nombre}</b><small>Nivel {nivel}<br />{titulo}</small></span>
      </span>
      <p className="pf-suave">Así se verá la tarjeta que podrás compartir.</p>
    </div>
  );
}
