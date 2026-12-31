// #/elegir · Elegir personaje rápido (Elías, 23 dic: «al entrar directamente te deje elegir rápidamente un personaje para ya
// comenzar a jugar, como en LEGO Party que se arma o desarma al entrar y cambiar rápido»). Una figura grande en la escena de
// la sala (modo «sala»: al cambiar de personaje la vieja se desarma y la nueva se arma pieza por pieza), las fotos de los
// personajes para tocar, «Al azar» y «¡A jugar!». Primero los logos de las sagas; dentro, sus personajes, y al tocar uno,
// sus trajes y transformaciones (Elías, 27 dic 2026). Mientras baja el 3D se ve su foto ya hecha. Al entrar por un perfil rápido o con una cuenta nueva se pasa por aquí;
// de aquí se puede ir a personalizar a fondo. Guarda sin pisar figuras armadas a mano (elegirRapidoDatos.ts).
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Escena3D, enEscena, escribirCapsulas, figuraActiva, leerCapsulas, useCapsulas } from "../app/figura3d";
import { ir } from "../app/rutas";
import { artePersonaje, reintentarFoto } from "../app/portadas";
import { edicionDe } from "../content/cartasV2";
import { rarezaPersonaje } from "../content/personajesTienda";
import { BrilloRareza } from "./BrilloRareza";
import { useSesion } from "../app/sesion";
import { sonar } from "../app/sonido";
import type { FiguraV2 } from "../content/personaje";
import { Icono, RaizDS } from "../ds";
import { sitioMenu } from "../foro/ForoMenu";
import { cartaDe, leerV3, nombreSaga, personajeTalCual, personajesElegibles, porPersonaje, tarjetas, trajeDe, useEstadoCatalogoV3 } from "../personajes/integracion";
import { enlace } from "../servicios/enlace";
import { dondeGuardar } from "./elegirRapidoDatos";
import { BotonMando } from "./azotea/Mando";
import { usePuedeUsar } from "./lobby/ElegirTraje";
import { guardarFiguraNueva, irTrasElegir } from "./Personalizar";
import { CartaOculta } from "./CartaPersonaje";
import { CartaV2, hayCartaV2 } from "./CartaV2";
import { useComprarEnTaller } from "./comprarEnTaller";
import { LogoSeccion, RejillaSagas } from "./Sagas";
import "./elegirRapido.css";

export function ElegirRapido() {
  const { uid } = useSesion();
  const caps = useCapsulas(uid);
  const { catalogo: cat, estado, reintentar } = useEstadoCatalogoV3();
  const puedeUsar = usePuedeUsar(true);
  const [ancho, setAncho] = useState(() => innerWidth >= 860);
  useEffect(() => { const f = () => setAncho(innerWidth >= 860); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);

  // Los que puede usar, en el orden de la galería (por saga).
  const lista = useMemo(() => {
    if (!cat) return [];
    const ok = new Set(personajesElegibles(cat, puedeUsar));
    return tarjetas(cat.catalogo).filter(t => ok.has(t.id));
  }, [cat, puedeUsar]);
  // Con los trajes que todavía no tiene: esos salen con candado y se compran ahí mismo.
  const personajes = useMemo(() => {
    if (!cat) return [];
    const ok = new Set(personajesElegibles(cat, () => true));
    return porPersonaje(tarjetas(cat.catalogo).filter(t => ok.has(t.id)));
  }, [cat]);
  const libre = useMemo(() => new Set(lista.map(t => t.id)), [lista]);
  const comprar = useComprarEnTaller();
  const [saga, setSaga] = useState<string | null>(null);
  const [grupo, setGrupo] = useState<string | null>(null);
  const deSaga = saga ? personajes.filter(p => p.cara.saga === saga) : personajes;
  // Una saga grande (Marvel) se parte en sus equipos.
  const equipo = (p: (typeof personajes)[number]) => (p.cara.grupo === saga || p.cara.grupo.startsWith("otros") ? "otros" : p.cara.grupo);
  const grupos = saga && deSaga.length > 30 ? [...new Set(deSaga.map(equipo))].sort((a, b) => +(a === "otros") - +(b === "otros")) : [];
  const vista = grupo ? deSaga.filter(p => equipo(p) === grupo) : deSaga;

  // Empieza con su personaje de ahora (si es uno del catálogo tal cual); si no tiene, uno al azar.
  const actual = figuraActiva(caps);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    if (sel || !lista.length) return;
    const ya = personajeTalCual(actual);
    setSel(ya && lista.some(t => t.id === ya) ? ya : lista[Math.floor(Math.random() * lista.length)]!.id);
  }, [lista, actual, sel]);
  const figura = useMemo(() => (cat && sel ? trajeDe(cat, sel) : null), [cat, sel]);
  // El personaje baja de la nube (1 a 3 s): mientras no está armado, se dice cuál viene.
  const [armado, setArmado] = useState<string | null>(null);
  const selRef = useRef<string | null>(null);
  selRef.current = sel;
  const elegida = lista.find(t => t.id === sel) ?? null;
  const quien = personajes.find(p => p.trajes.some(x => x.t.id === sel)) ?? null;
  const trajes = saga && quien?.cara.saga === saga ? quien.trajes : [];

  // La figura va parada en la columna de la pared.
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => sitioMenu(p => {
    const e = raiz.current?.closest<HTMLElement>(".er"); if (!e) return;
    // En el modo «sala» de la escena la figura mide 64 % del cuadro.
    e.style.setProperty("--fx", `${p.x.toFixed(1)}px`); e.style.setProperty("--fy", `${p.y.toFixed(1)}px`); e.style.setProperty("--fh", `${Math.max(120, p.alto / .64).toFixed(1)}px`);
  }), []);

  // La tira se mueve sola para que el elegido quede a la vista.
  const tira = useRef<HTMLDivElement>(null);
  useEffect(() => { tira.current?.querySelector<HTMLElement>(".er-ficha.on")?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }, [sel, saga]);

  const [guardando, setGuardando] = useState(false);
  const elegir = (id: string) => { if (id !== sel) { sonar("clic"); setSel(id); } };
  const azar = () => {
    const otros = vista.filter(p => p !== quien && libre.has(p.id));
    const p = otros[Math.floor(Math.random() * otros.length)];
    if (p) elegir(p.id);
  };
  const jugar = async () => {
    if (!uid || !cat || !sel || !figura || guardando) return;
    const v3 = leerV3(figura);
    if (!v3) return;
    setGuardando(true);
    const ahora = leerCapsulas(uid);
    const espacios = ahora.slots.map(c => (c ? { vacio: false, personaje: personajeTalCual(c.figura), armado: !personajeTalCual(c.figura) } : { vacio: true, personaje: null, armado: false }));
    const d = dondeGuardar(espacios, ahora.activa, sel);
    if (d.accion === "activar") { escribirCapsulas(uid, { ...ahora, activa: d.espacio }); void enlace.activarCapsula(d.espacio + 1); }
    if (d.accion === "guardar") await guardarFiguraNueva(uid, d.espacio, v3, elegida?.nombre ?? "Mi personaje");
    sonar("exito");
    irTrasElegir();
  };

  const enLaEscena = figura ? [{ ...enEscena(uid || "yo", figura as unknown as FiguraV2), color: "#ffd54a", columna: 0, arma: true }] : [];
  return (
    <RaizDS ancho={ancho} className="alv az sm er" style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      <h1 className="er-tit">Elige tu personaje</h1>
      <div className="er-escena" ref={raiz}>
        {figura && <Escena3D modo="sala" figuras={enLaEscena} columnas={1} className={"er-3d" + (armado === sel ? "" : " espera")} alAviso={d => { if (d.tipo !== "listo") setArmado(selRef.current); }} />}
        {figura && elegida?.foto && armado !== sel && <img key={`foto-${sel}`} className="er-foto" src={elegida.foto} alt="" decoding="async" draggable={false} />}
        {figura && elegida && !elegida.foto && armado !== sel && <p className="er-llega" role="status" key={`llega-${sel}`}><i aria-hidden="true" />Armando a {elegida.nombre}…</p>}
        {elegida && <p key={elegida.id} className="er-nombre">{elegida.nombre}</p>}
      </div>

      <section className={"er-panel" + (trajes.length > 1 ? " con-trajes" : "")} aria-label="Personajes">
        {!cat && estado === "cargando" && <p className="er-aviso" role="status">Cargando personajes…</p>}
        {!cat && estado === "sin-acceso" && (
          <div className="er-aviso" role="alert">
            <p>No se pudieron cargar los personajes. Revisa tu conexión.</p>
            <button type="button" className="sm-b si" onClick={reintentar}>Reintentar</button><button type="button" className="sm-b" onClick={irTrasElegir}>Seguir sin elegir</button>
          </div>
        )}
        {cat && (
          <>
            {!saga ? <><p className="er-sub">Escoge una saga</p><RejillaSagas personajes={personajes} alElegir={x => { sonar("clic"); setSaga(x); setGrupo(null); }} /></> : <>
              <div className={"er-saga" + (grupos.length > 1 ? " con-grupos" : "")}>
                <BotonMando b="o" onClick={() => { sonar("tic"); setSaga(null); setGrupo(null); }}>Sagas</BotonMando>
                <span className="er-saga-logo"><LogoSeccion id={saga} nombre={nombreSaga(saga)} /></span>
                {grupos.length > 1 && <div className="er-grupos" data-una="" role="group" aria-label="Equipos">
                  {[null, ...grupos].map(g => <button key={g ?? "todos"} type="button" aria-pressed={grupo === g} onClick={() => { sonar("tic"); setGrupo(g); }}>
                    {g === null ? "Todos" : g === "otros" ? "Otros" : <LogoSeccion id={g} nombre={nombreSaga(g)} />}</button>)}
                </div>}
              </div>
              <div className="er-tira" ref={tira} role="listbox" aria-label={`Personajes de ${nombreSaga(saga)}`} data-mando>
                {vista.map((p, i) => {
                  const on = p === quien, abre = libre.has(p.id) ? p.id : p.trajes.find(x => libre.has(x.t.id))?.t.id; // nada libre: se compra ahí mismo
                  // De lo bloqueado solo se ve el nombre.
                  const t = (on ? elegida : p.trajes.find(x => x.t.id === abre)?.t) ?? p.cara, v2 = !!abre && hayCartaV2(t.id), arte = abre && !v2 ? artePersonaje(cartaDe(t.id)) : null, foto = arte ?? t.foto;
                  return <button key={p.id} type="button" role="option" aria-selected={on} className={"er-ficha" + (on ? " on" : "") + (v2 ? " con-arte" : arte ? " con-arte br-carta" : abre ? "" : " con-arte")} data-rareza={arte ? rarezaPersonaje(t.id) : undefined}
                    style={{ "--k": Math.min(i, 20) } as CSSProperties} onClick={() => { if (!abre) comprar(p.id, p.nombre); else if (!on) elegir(abre); }} title={p.nombre} aria-label={p.nombre + (abre ? "" : ", por conseguir")}>
                    {!abre ? <CartaOculta nombre={p.nombre} nivel={edicionDe(t.id)} figura={t.foto} /> : v2 ? <CartaV2 tarjeta={t} /> : foto ? <img src={foto} alt="" loading="lazy" decoding="async" onError={reintentarFoto} /> : <span className="er-sinfoto" aria-hidden="true">?</span>}
                    {arte && <BrilloRareza id={t.id} nivel={rarezaPersonaje(t.id)} />}
                    <span className="er-ficha-n">{p.nombre}</span>
                    {p.trajes.length > 1 && <span className="er-cuantos" aria-label={`${p.trajes.length} trajes`}>{p.trajes.length}</span>}
                  </button>;
                })}
              </div>
              {trajes.length > 1 && <div className="er-trajes" data-una="" role="group" aria-label={`Trajes de ${quien!.nombre}`}>
                {trajes.map(({ t, texto }) => <button key={t.id} type="button" className={"er-traje" + (t.id === sel ? " on" : "")} aria-pressed={t.id === sel}
                  aria-label={texto + (libre.has(t.id) ? "" : ", por conseguir")} onClick={() => (libre.has(t.id) ? elegir(t.id) : comprar(t.id, t.nombre))}>
                  {t.foto && <img className={libre.has(t.id) ? undefined : "er-sombra"} src={t.foto} alt="" decoding="async" />}<span>{texto}</span>{!libre.has(t.id) && <i aria-hidden="true"><Icono id="lock" /></i>}
                </button>)}
              </div>}
            </>}
          </>
        )}
        <div className="er-pie">
          <BotonMando b="c" onClick={azar} disabled={!vista.length}>Al azar</BotonMando>
          <BotonMando b="t" onClick={() => ir("personalizar")}>Personalizar</BotonMando>
          <BotonMando b="x" grande className="er-jugar" onClick={() => void jugar()} disabled={!figura || guardando} aria-busy={guardando || undefined}>{guardando ? "Entrando…" : "¡A jugar!"}</BotonMando>
        </div>
      </section>
    </RaizDS>
  );
}
