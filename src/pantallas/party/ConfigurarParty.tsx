// ALV PARTY (Competitivo; Elías, 27 nov 2026): #/party/código. El configurador de los Mini-Juegos.
// Pasos (Elías, 27 nov noche): juego (por categoría o directo en el selector giratorio) → modo (solo si el juego lo pide)
// → escenario, y empieza. Proyectar se elige en el lobby: si la sala tiene Pantalla, el juego se abre ahí y cada celular
// queda como mando; si no, este aparato muestra el juego. Antes de empezar, todos ven el mini tutorial (CargaParty).
// XP y monedas las da el servidor al terminar (049/054); los logros salen de los resultados guardados (055).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { olvidarPedido, pedidoDe } from "../../app/pedidoJuego";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import {
  AMBIENTES_PARTY, CATEGORIAS_PARTY, LUGARES_PARTY, MAX_JUGADORES_PARTY, MINIJUEGOS, MODALIDADES_PARTY, miniDe, motivoParty, salaParty,
  type AvisoParty, type ConfigParty, type ModalidadParty, type IdAmbiente, type IdCategoria, type IdLugar, type IdMini, type Minijuego,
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
import { BotonMando } from "../azotea/Mando";
import { CabConfig } from "../CabConfig";
import { FondoPartida } from "../../foro/FondoPartida";
import { CargaParty, EscuchaParty, avisarParty } from "./CargaParty";
import "../azotea/azotea.css";
import "../perfil/perfil.css";
import "../configurar.css";
import "../configurar-az.css";
import "../vitrinas.css";
import "./party.css";
import { portadasCategoria } from "./portadas";

type Seccion = "juego" | "copa" | "modo" | "lugar" | "nivel" | "escenario";
/** Pasos: «Modo de juego» solo si el minijuego se puede jugar solos o por equipos. Al elegir escenario, empieza. */
const ordenDe = (m?: Minijuego): Seccion[] => ["juego", ...((m?.modalidades?.length ?? 0) > 1 ? ["modo" as const] : []), ...(m?.lugares ? ["lugar" as const] : []), "escenario"];
/** Jugando solo se elige además qué tan buenos son los rivales. */
const ordenSolo = (m?: Minijuego): Seccion[] => { const [j, ...resto] = ordenDe(m); return [j!, "nivel", ...resto]; };
const TITULO: Record<Seccion, string> = { juego: "Elige el minijuego", copa: "¿Cuántos juegos?", modo: "Modo de juego", lugar: "Escenario", nivel: "Nivel de los rivales", escenario: "¿A qué hora?" };
/** Lo último que se configuró en este aparato (para «Otra vez»). */
const CLAVE = "alv-party-ultima";
function leerUltima(): Partial<ConfigParty> {
  try { const c = JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<ConfigParty>; return c && typeof c === "object" ? c : {}; } catch { return {}; }
}
function guardarUltima(c: ConfigParty) { try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch { /* sin almacenamiento */ } }

/** Portada de un minijuego (arte de Elías). */
function Portada({ m }: { m: Minijuego }) {
  return <img decoding="async" className="vt-img pt-img" src={srcArte(m.portada)} width={800} height={598} alt="" draggable={false} loading="lazy" />;
}

/** Categorías, más «Todos» para ir directo al selector con todos. */
function CategoriasParty({ alElegir, alCopa }: { alElegir: (c: IdCategoria | "todos") => void; alCopa: () => void }) {
  const cats = [{ id: "copa" as const, nombre: "Copa ALV", texto: "Varios minijuegos seguidos, con puntos y campeón.", color: "#ff7a1a" }, { id: "todos" as const, nombre: "Todos", texto: "Todos los minijuegos en el selector.", color: "#ffcf2e" }, ...CATEGORIAS_PARTY];
  return (
    <div className="vt-cats" data-mando role="list">
      {cats.map((c, i) => {
        const juegos = c.id === "copa" || c.id === "todos" ? MINIJUEGOS : MINIJUEGOS.filter(m => m.categoria === c.id);
        return (
          <button key={c.id} type="button" role="listitem" className={"vt-cat" + (c.id === "copa" ? " pt-copa" : "")} style={{ "--vc": c.color, "--i": i } as CSSProperties} onClick={() => (c.id === "copa" ? alCopa() : alElegir(c.id))}
            aria-label={c.id === "copa" ? `${c.nombre}. ${c.texto}` : `${c.nombre}: ${juegos.length} ${juegos.length === 1 ? "juego" : "juegos"}. ${c.texto}`}>
            <span className="vt-cat-fan" aria-hidden="true">
              {portadasCategoria(c.id, juegos).map((m, k, xs) => <span key={m.id} className="vt-cat-carta" style={{ "--k": k - (xs.length - 1) / 2, zIndex: k === Math.floor(xs.length / 2) ? 3 : 1 } as CSSProperties}><Portada m={m} /></span>)}
            </span>
            <span className="vt-cat-txt"><b>{c.nombre}</b><small>{c.id === "copa" ? tamanosCopa().join(" · ") : juegos.length}</small></span>
          </button>
        );
      })}
    </div>
  );
}

/** Selector giratorio: la vitrina del centro crece; flechas, deslizar, teclado o tocar una de lado. */
function SelectorParty({ juegos, color, elegido, alElegir, solo }: { solo?: boolean; juegos: Minijuego[]; color: string; elegido?: IdMini; alElegir: (id: IdMini) => void }) {
  const n = juegos.length;
  const [i, setI] = useState(() => Math.max(0, juegos.findIndex(m => m.id === elegido)));
  const girar = (k: number) => { sonar("clic"); setI(x => (((x + k) % n) + n) % n); };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); girar(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); girar(-1); }
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });
  const toque = useRef<number | null>(null);
  const movido = useRef(false);
  const actual = juegos[i]!;
  return (
    <div className="vt" style={{ "--vc": color } as CSSProperties}>
      <div className="vt-cab" key={actual.id} aria-live="polite">
        <b className="vt-nombre">{actual.nombre}</b>
        <span className="vt-datos"><span>{solo ? `Contra ${RIVALES_SOLO} rivales` : `2 a ${MAX_JUGADORES_PARTY} jugadores`}</span><span>{actual.duracion}</span><span>Botón: {actual.mando}</span></span>
        <p className="vt-desc">{actual.descripcion}</p>
      </div>
      <div className="vt-escena"
        onPointerDown={e => { toque.current = e.clientX; movido.current = false; }}
        onPointerMove={e => { if (toque.current !== null && Math.abs(e.clientX - toque.current) > 12) movido.current = true; }}
        onPointerUp={e => { const x = toque.current; toque.current = null; if (x === null) return; const dx = e.clientX - x; if (Math.abs(dx) > 40) girar(dx < 0 ? 1 : -1); }}>
        <span className="vt-plataforma" aria-hidden="true" />
        {juegos.map((m, k) => {
          let d = k - i; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
          return (
            <button key={m.id} type="button" tabIndex={d === 0 ? 0 : -1} aria-hidden={d !== 0}
              className={"vt-caja" + (d === 0 ? " centro" : "") + (m.id === elegido ? " elegida" : "") + (Math.abs(d) > 2 ? " lejos" : "")}
              style={{ "--d": d, "--ad": Math.abs(d) } as CSSProperties}
              onClick={() => { if (movido.current) return; if (d === 0) alElegir(m.id); else girar(d); }}
              aria-label={d === 0 ? `Elegir ${m.nombre}` : `Ver ${m.nombre}`}>
              <span className="vt-cristal"><Portada m={m} /><span className="vt-brillo" aria-hidden="true" /></span>
              <span className="vt-placa">{m.nombre}</span>
            </button>
          );
        })}
      </div>
      <div className="vt-mando">
        <button type="button" className="mn-lr" data-b="l1" onClick={() => girar(-1)} aria-label="Minijuego anterior" disabled={n < 2}>L1</button>
        <BotonMando b="x" grande className="cz-seguir" onClick={() => alElegir(actual.id)}>¡Este!</BotonMando>
        <button type="button" className="mn-lr" data-b="r1" onClick={() => girar(1)} aria-label="Siguiente minijuego" disabled={n < 2}>R1</button>
      </div>
      <div className="vt-puntos" aria-hidden="true">{juegos.map((m, k) => <i key={m.id} className={k === i ? "on" : ""} />)}</div>
    </div>
  );
}

/** Silueta de cada escenario de ALVacío. */
const TRAZOS: Record<IdLugar, ReactNode> = {
  mezcla: <><path d="M14 22h16l26 36h22M14 58h16l8-11M48 33l8-11h22" /><path d="M70 12l12 10-12 10M70 48l12 10-12 10" /></>,
  azotea: <><ellipse cx="50" cy="34" rx="36" ry="13" /><path d="M14 34v9c0 7 16 13 36 13s36-6 36-13v-9M34 57v17M66 57v17" /></>,
  ring: <><path d="M12 62h76v10H12zM16 62V20M84 62V20M16 28h68M16 40h68M16 52h68" /></>,
  rascacielos: <><path d="M34 76V14h32v62M22 76h56M43 26h4M53 26h4M43 38h4M53 38h4M43 50h4M53 50h4M43 62h4M53 62h4M50 14V4" /></>,
  avion: <><path d="M8 40c8-8 20-9 30-9h42l10-15 4 1-4 25c-1 5-5 7-10 7H26c-8 0-15-3-18-9z" /><path d="M46 40l20 30h10L66 40M26 36h6M40 36h6M54 36h6" /></>,
};
const DibujoLugar = ({ id }: { id: IdLugar }) => <span className="pt-cuantos pt-lugar" aria-hidden="true"><svg viewBox="0 0 100 80">{TRAZOS[id]}</svg></span>;

/** Tarjeta de elección simple (escenario, dónde se ve, práctica). */
function Opcion({ nombre, texto, color, elegida, alTocar, children }: { nombre: string; texto?: string; color?: string; elegida: boolean; alTocar: () => void; children?: ReactNode }) {
  return (
    <button type="button" className={"pt-op" + (elegida ? " on" : "")} style={{ "--pc": color ?? "#ffcf2e" } as CSSProperties} aria-pressed={elegida} onClick={alTocar}>
      {children}
      <b>{nombre}</b>
      {texto && <small>{texto}</small>}
    </button>
  );
}

/** El configurador. No habla con la base: devuelve la configuración con `alComenzar`. */
export function ConfigurarParty({ alComenzar, alCancelar, aviso: nota, solo, pedido }: { /** El minijuego que se eligió en el celular («copa»: cuántos). */ pedido?: string | null; alComenzar: (c: ConfigParty) => void; alCancelar: () => void; aviso?: string;
  /** Jugar solo: el nivel de los rivales y cómo cambiarlo. */ solo?: { nivel: NivelRival; alNivel: (n: NivelRival) => void } }) {
  const ultima = useRef(leerUltima()).current;
  const [sec, setSec] = useState<Seccion>(pedido === "copa" ? "copa" : pedido ? ordenDe(miniDe(pedido))[1]! : "juego");
  const [filtro, setFiltro] = useState<IdCategoria | "todos" | null>(pedido && pedido !== "copa" ? "todos" : null);
  const [juego, setJuego] = useState<IdMini | undefined>(miniDe(pedido && pedido !== "copa" ? pedido : ultima.juego ?? "")?.id);
  const [ambiente, setAmbiente] = useState<IdAmbiente>(AMBIENTES_PARTY.some(a => a.id === ultima.ambiente) ? ultima.ambiente! : "noche");
  const [modalidad, setModalidad] = useState<ModalidadParty>(MODALIDADES_PARTY.some(x => x.id === ultima.modalidad) ? ultima.modalidad! : "solos");
  const [lugar, setLugar] = useState<IdLugar>(LUGARES_PARTY.some(l => l.id === ultima.lugar) ? ultima.lugar! : "mezcla");
  const m = juego ? miniDe(juego) : undefined;
  /** Copa ALV: los juegos que salieron (al azar), o null si se juega uno solo. */
  const [copa, setCopa] = useState<IdMini[] | null>(() => (pedido === "copa" ? elegirCopa(tamanosCopa()[0]!) : null));
  const pasos = (x?: Minijuego, conCopa = !!copa): Seccion[] => (conCopa ? ["juego", "copa", ...(solo ? ["nivel" as const] : []), "escenario"] : solo ? ordenSolo(x) : ordenDe(x));
  const ORDEN = pasos(m);
  const k = Math.max(0, ORDEN.indexOf(sec));
  const conModo = ORDEN.includes("modo");

  const comenzar = (amb: IdAmbiente) => {
    const c: ConfigParty = copa ? { juego: copa[0]!, ambiente: amb, copa } : { juego: juego!, ambiente: amb, ...(conModo ? { modalidad } : {}), ...(m?.lugares ? { lugar } : {}) };
    const motivo = motivoParty(c);
    if (motivo) { aviso(motivo); return; }
    if (!copa) guardarUltima(c);
    alComenzar(c);
  };
  const siguiente = (orden = ORDEN) => setSec(orden[Math.min(orden.length - 1, orden.indexOf(sec) + 1)]!);
  const atras = () => {
    if (sec === "juego" && filtro) { setFiltro(null); return; }
    if (k <= 0) alCancelar(); else { if (sec === "copa") setCopa(null); setSec(ORDEN[k - 1]!); }
  };
  const irACopa = () => { sonar("clic"); setCopa(elegirCopa(tamanosCopa()[0]!)); setSec("copa"); };
  const elegirTamano = (n: number) => { setCopa(elegirCopa(n)); sonar("clic"); setTimeout(() => siguiente(), 220); };
  const elegirJuego = (id: IdMini) => { setJuego(id); sonar("clic"); setTimeout(() => siguiente(pasos(miniDe(id))), 220); };

  let contenido: ReactNode;
  if (sec === "juego") {
    if (filtro) {
      const cat = CATEGORIAS_PARTY.find(c => c.id === filtro);
      const juegos = filtro === "todos" ? MINIJUEGOS : MINIJUEGOS.filter(x => x.categoria === filtro);
      contenido = <SelectorParty key={filtro} juegos={juegos} color={cat?.color ?? "#ffcf2e"} elegido={juego} alElegir={elegirJuego} solo={!!solo} />;
    } else contenido = <CategoriasParty alElegir={setFiltro} alCopa={irACopa} />;
  } else if (sec === "copa") {
    contenido = (
      <div className="pt-ops pt-tamanos" data-mando role="group" aria-label="Cuántos juegos tiene la Copa">
        {tamanosCopa().map((n, i) => <Opcion key={n} nombre={i === 2 ? "Todos" : `${n} juegos`} texto={["Rápida, unos 6 minutos.", "La completa, unos 10 minutos.", "Los siete, unos 15 minutos."][i]} color={["#1fb35c", "#2f7bff", "#ff7a1a"][i]} elegida={copa?.length === n}
          alTocar={() => elegirTamano(n)}><span className="pt-cuantos" aria-hidden="true">{n}</span></Opcion>)}
      </div>
    );
  } else if (sec === "nivel" && solo) {
    contenido = (
      <div className="pt-ops pt-niveles" data-mando role="radiogroup" aria-label="Dificultad de los rivales">
        {NIVELES_RIVAL.map((n, i) => <Opcion key={n.id} nombre={n.nombre} texto={n.texto} color={n.color} elegida={solo.nivel === n.id}
          alTocar={() => { solo.alNivel(n.id); sonar("clic"); setTimeout(() => siguiente(), 220); }}>
          <span className="pt-nivel" aria-hidden="true">{NIVELES_RIVAL.map((_, k) => <i key={k} className={k <= i ? "on" : ""} />)}</span></Opcion>)}
      </div>
    );
  } else if (sec === "modo") {
    contenido = (
      <div className="pt-ops" data-mando role="radiogroup" aria-label="Modo de juego">
        {MODALIDADES_PARTY.filter(x => m?.modalidades?.includes(x.id)).map(x => <Opcion key={x.id} nombre={x.nombre} texto={x.texto} elegida={modalidad === x.id}
          alTocar={() => { setModalidad(x.id); sonar("clic"); setTimeout(() => siguiente(), 220); }}>
          <img decoding="async" className="pt-cielo pt-tipo" src={srcArte(`tipos/${x.id === "solos" ? "individual" : x.id}.webp`)} width={600} height={994} alt="" draggable={false} /></Opcion>)}
      </div>
    );
  } else if (sec === "lugar") {
    contenido = (
      <div className="pt-ops pt-lugares" data-mando role="radiogroup" aria-label="Escenario">
        {LUGARES_PARTY.map(l => <Opcion key={l.id} nombre={l.nombre} texto={l.texto} color={l.color} elegida={lugar === l.id}
          alTocar={() => { setLugar(l.id); sonar("clic"); setTimeout(() => siguiente(), 220); }}><DibujoLugar id={l.id} /></Opcion>)}
      </div>
    );
  } else {
    contenido = (
      <div className="pt-ops" data-mando role="radiogroup" aria-label="Hora del día">
        {AMBIENTES_PARTY.map(a => <Opcion key={a.id} nombre={a.nombre} texto={a.texto} color={a.color} elegida={ambiente === a.id}
          alTocar={() => { setAmbiente(a.id); sonar("clic"); setTimeout(() => comenzar(a.id), 220); }}>
          <img decoding="async" className="pt-cielo" src={srcArte(a.arte)} width={1100} height={602} alt="" draggable={false} loading="lazy" /></Opcion>)}
      </div>
    );
  }

  return (
    <div className="cfg pt">
      <CabConfig paso={k + 1} de={ORDEN.length} titulo={sec === "juego" && filtro && filtro !== "todos" ? CATEGORIAS_PARTY.find(c => c.id === filtro)!.nombre : TITULO[sec]} alAtras={atras}>
        <span className="pt-marca">{solo ? "Jugar solo" : "ALV PARTY"}</span>
      </CabConfig>
      <div className="cfg-cuerpo" key={sec}>{contenido}</div>
      <footer className="cfg-pie">
        {sec === "escenario" && <p className="cz-nota" aria-live="polite">{copa ? `Copa ALV · ${copa.length} juegos` : m?.nombre}{conModo ? ` · ${MODALIDADES_PARTY.find(x => x.id === modalidad)!.nombre}` : ""}{!copa && m?.lugares ? ` · ${LUGARES_PARTY.find(l => l.id === lugar)!.nombre}` : ""}{!copa && /[!?.]$/.test(m?.nombre ?? "") && !conModo ? "" : "."} {nota ?? "Toca la hora y empieza."}</p>}
      </footer>
    </div>
  );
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
  const [pedido] = useState(() => pedidoDe(codigo, "mini"));
  useEffect(() => olvidarPedido("mini"), []);
  const [carga, setCarga] = useState<AvisoParty | null>(null);
  // Aquí cada quien juega con su propio celular (Elías, 24 dic): los que se agregaron en este aparato no cuentan como mando,
  // o la pantalla se quedaría esperándolos.
  const mandos = usePantallaMando(), dePantalla = mandos.activa && mandos.sala?.codigo === codigo.toUpperCase();
  const sinCelular = soyAnfitrion && s.sala ? sostenidos.de(s.sala.id).filter(id => id !== ses.uid && s.miembros.some(m => m.id === id)) : [];
  const nombresSin = sinCelular.map(id => s.miembros.find(m => m.id === id)!.nombre).join(", ");
  const comenzar = (c: ConfigParty) => {
    // Mandos que se esperan: cada miembro del lobby (sin Pantalla, este aparato muestra el juego y también es mando).
    const esperados = Math.min(MAX_JUGADORES_PARTY, Math.max(1, dePantalla && mandos.celulares.length ? mandos.celulares.length : s.miembros.length - sinCelular.length));
    const a: AvisoParty = { ...c, sala: salaParty(), jugadores: esperados };
    sonar("exito");
    if (s.sala) avisarParty(s.sala.id, a);
    setCarga(a);
  };
  let cuerpo: ReactNode;
  if (s.error) cuerpo = <Vacio titulo="No se pudo abrir" texto={s.error}><BotonMando b="x" grande className="cz-seguir" onClick={() => ir("jugar")}>Volver</BotonMando></Vacio>;
  else if (!s.sala) cuerpo = <p className="cz-nota a-pulso" role="status">Preparando ALV PARTY…</p>;
  else if (!soyAnfitrion) cuerpo = <><Unirse nombre={ses.nombre} /><EscuchaParty salaId={s.sala.id} rol="mando" figura={s.miembros.find(m => m.id === ses.uid)?.figura} /></>;
  else cuerpo = <>
    <ConfigurarParty pedido={pedido} alComenzar={comenzar} alCancelar={() => ir("sala", codigo)}
      aviso={nombresSin ? `Aquí cada quien juega con su celular. ${nombresSin}: ${sinCelular.length > 1 ? "escaneen" : "escanea"} el QR del lobby para entrar.` : conPantalla ? "Se juega en la pantalla del lobby; tu celular será tu mando." : "Se juega en este aparato; los demás entran con su celular."} />
    {carga && <i data-en-juego="" hidden />}
    {carga && <CargaParty aviso={carga} rol={conPantalla ? "mando" : "tv"} nombre={ses.nombre} soloMuestra={dePantalla} figura={s.miembros.find(m => m.id === ses.uid)?.figura} alCancelar={() => setCarga(null)} />}
  </>;
  return <Marco clase={"az cfg-pagina" + (s.error || !s.sala ? " a-centro" : "")} fondo={<FondoPartida escena="accion" />}>{cuerpo}</Marco>;
}
