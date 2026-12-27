// #/elegir · Elegir personaje rápido (Elías, 23 dic: «al entrar directamente te deje elegir rápidamente un personaje para ya
// comenzar a jugar, como en LEGO Party que se arma o desarma al entrar y cambiar rápido»). Una figura grande en la escena de
// la sala (modo «sala»: al cambiar de personaje la vieja se desarma y la nueva se arma pieza por pieza), las fotos de los
// personajes para tocar, «Al azar» y «¡A jugar!». Al entrar por un perfil rápido o con una cuenta nueva se pasa por aquí;
// de aquí se puede ir a personalizar a fondo. Guarda sin pisar figuras armadas a mano (elegirRapidoDatos.ts).
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Escena3D, enEscena, escribirCapsulas, figuraActiva, leerCapsulas, useCapsulas } from "../app/figura3d";
import { ir } from "../app/rutas";
import { useSesion } from "../app/sesion";
import { sonar } from "../app/sonido";
import type { FiguraV2 } from "../content/personaje";
import { RaizDS } from "../ds";
import { sitioMenu } from "../foro/ForoMenu";
import { leerV3, nombreSaga, personajeTalCual, personajesElegibles, tarjetas, trajeDe, trajesDe, useEstadoCatalogoV3 } from "../personajes/integracion";
import { enlace } from "../servicios/enlace";
import { dondeGuardar } from "./elegirRapidoDatos";
import { BotonMando } from "./azotea/Mando";
import { usePuedeUsar } from "./lobby/ElegirTraje";
import { guardarFiguraNueva, irTrasElegir } from "./Personalizar";
import { SubPestanas } from "./SeccionMenu";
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
  const sagas = useMemo(() => [...new Set(lista.map(t => t.saga))], [lista]);
  const [saga, setSaga] = useState<string | null>(null);
  const vista = saga ? lista.filter(t => t.saga === saga) : lista;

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
  const trajes = sel ? trajesDe(sel).filter(([id]) => lista.some(t => t.id === id)) : [];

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
    const otros = vista.filter(t => t.id !== sel);
    const t = otros[Math.floor(Math.random() * otros.length)];
    if (t) elegir(t.id);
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
        {figura && <Escena3D modo="sala" figuras={enLaEscena} columnas={1} className="er-3d" alAviso={d => { if (d.tipo !== "listo") setArmado(selRef.current); }} />}
        {figura && elegida && armado !== sel && <p className="er-llega" role="status" key={`llega-${sel}`}><i aria-hidden="true" />Armando a {elegida.nombre}…</p>}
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
            <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
            <SubPestanas etiqueta="Sagas" chico opciones={[{ id: "", texto: "Todos" }, ...sagas.map(s => ({ id: s as string, texto: nombreSaga(s) }))]} valor={saga ?? ""} alElegir={v => setSaga(v || null)} />
            {trajes.length > 1 && <SubPestanas etiqueta="Trajes" chico opciones={trajes.map(([id, texto]) => ({ id, texto }))} valor={sel!} alElegir={elegir} />}
            </div>
            <div className="er-tira" ref={tira} role="listbox" aria-label="Personajes" data-mando>
              {vista.map((t, i) => (
                <button key={t.id} type="button" role="option" aria-selected={t.id === sel} className={"er-ficha" + (t.id === sel ? " on" : "")}
                  style={{ "--k": Math.min(i, 20) } as CSSProperties} onClick={() => elegir(t.id)} title={t.nombre}>
                  {t.foto ? <img src={t.foto} alt="" loading="lazy" decoding="async" /> : <span className="er-sinfoto" aria-hidden="true">?</span>}
                  <span className="er-ficha-n">{t.nombre}</span>
                </button>
              ))}
            </div>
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
