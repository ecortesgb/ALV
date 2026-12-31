// Las cartas del selector, una sobre otra: se arrastran, se pasan con la rueda, las flechas o el mando; la del centro se voltea con un
// toque y se elige dejándola apretada. Solo se pintan las 9 cercanas y solo se mueven `transform` y `opacity`.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { movimientoReducido, vibrar } from "../app/preferencias";
import { sonar } from "../app/sonido";
import { SOSTENER_MS } from "../pantallas/azotea/sostener";
import { cercanas, distancia, lugarEnMazo, pasosArrastre } from "./mazoDatos";

export interface CartaMazo { clave: string; /** Qué figura enseña: al cambiar de estilo la carta da un giro corto. */ figura: string; etiqueta: string; frente: ReactNode; dorso: ReactNode; puedeElegir: boolean }

export function Mazo({ n, i, baraja, carta, volteada, alPasar, alVoltear, alElegir }: {
  n: number; i: number; /** Cambia con cada segmento: el mazo se junta y cae en su nuevo orden. */ baraja: string; carta: (j: number, alFrente: boolean) => CartaMazo; volteada: boolean;
  alPasar: (d: number) => void; alVoltear: () => void; alElegir: () => void;
}) {
  const caja = useRef<HTMLDivElement>(null), cartas = useRef(new Map<string, HTMLButtonElement>()), antes = useRef(new Map<string, number>());
  const [m, setM] = useState({ ancho: 0, carta: 0 }), [llena, setLlena] = useState(false);
  useLayoutEffect(() => {
    const c = caja.current!, medir = () => setM({ ancho: c.clientWidth, carta: Math.floor(Math.min(c.clientWidth * .56, (c.clientHeight - 14) * 5 / 7)) });
    medir(); const ro = new ResizeObserver(medir); ro.observe(c); return () => ro.disconnect();
  }, []);

  const pintadas = cercanas(i, n).map(j => ({ j, d: distancia(j, i, n), c: carta(j, j === i) }));
  const css = (d: number) => { const l = lugarEnMazo(d, m.ancho, m.carta); return { l, t: `translate(-50%, -50%) translate3d(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px, 0) rotate(${l.giro.toFixed(2)}deg) scale(${l.escala.toFixed(3)})` }; };
  const acomodar = (jala: number) => pintadas.forEach(({ d, c }) => {
    const e = cartas.current.get(c.clave); if (!e) return;
    const { l, t } = css(d + jala), de = antes.current.get(c.clave);
    // La que acaba de entrar o dio la vuelta por atrás aparece en su lugar, no cruza el mazo.
    e.style.transition = jala || de === undefined || Math.abs(de - d) > 4 ? "none" : "";
    e.style.transform = t; e.style.zIndex = String(l.z); e.style.opacity = String(l.opacidad);
  });
  const orden = pintadas.map(x => x.c.clave).join();
  useLayoutEffect(() => {
    if (!m.carta) return;
    acomodar(0); antes.current = new Map(pintadas.map(x => [x.c.clave, x.d]));
  }, [orden, i, m]); // eslint-disable-line react-hooks/exhaustive-deps

  const primera = useRef(baraja);
  useLayoutEffect(() => {
    if (primera.current === baraja || !m.carta) return;
    primera.current = baraja;
    if (movimientoReducido()) return;
    pintadas.forEach(({ d, c }) => cartas.current.get(c.clave)?.animate([
      { transform: `translate(-50%, -50%) translate3d(0, ${-m.carta * .08}px, 0) rotate(${d * 1.4}deg) scale(.8)`, opacity: d ? 0 : 1 }, { transform: css(d).t, opacity: css(d).l.opacidad },
    ], { duration: 340, delay: (d + 4) * 14, easing: "cubic-bezier(.2, .9, .3, 1.15)", fill: "backwards" }));
  }, [baraja, m]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Dedo, ratón y botón sostenido ----------
  const gesto = useRef<{ x: number; dedo: boolean; j: number; movio: boolean; ux: number; ut: number; v: number } | null>(null), reloj = useRef(0), cuadro = useRef(0), sinClic = useRef(0);
  const parar = () => { clearTimeout(reloj.current); reloj.current = 0; setLlena(false); };
  useEffect(() => () => { clearTimeout(reloj.current); cancelAnimationFrame(cuadro.current); }, []);
  useEffect(parar, [i]);
  const porCarta = Math.max(46, m.carta * .5);
  const baja = (e: PointerEvent<HTMLDivElement>) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-j]"); if (e.button > 0 || gesto.current) return;
    const dedo = e.pointerId >= 0, j = b ? Number(b.dataset.j) : -1;
    if (dedo) try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
    gesto.current = { x: e.clientX, dedo, j, movio: false, ux: e.clientX, ut: e.timeStamp, v: 0 };
    if (j !== i || !pintadas.find(x => x.j === i)?.c.puedeElegir) return;
    setLlena(true);
    reloj.current = window.setTimeout(() => { parar(); gesto.current = null; sinClic.current = Date.now(); vibrar(40); alElegir(); }, SOSTENER_MS);
  };
  const mueve = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesto.current; if (!g?.dedo) return;
    const dx = e.clientX - g.x, dt = e.timeStamp - g.ut;
    if (!g.movio && Math.abs(dx) > 10) { g.movio = true; parar(); }
    if (dt > 0) { g.v = (e.clientX - g.ux) / dt; g.ux = e.clientX; g.ut = e.timeStamp; }
    if (g.movio && n > 1) { cancelAnimationFrame(cuadro.current); cuadro.current = requestAnimationFrame(() => acomodar(Math.max(-3, Math.min(3, dx / porCarta)))); }
  };
  const sube = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesto.current; gesto.current = null; parar(); if (!g?.dedo) return;
    cancelAnimationFrame(cuadro.current); sinClic.current = Date.now();
    if (g.movio) { const d = n > 1 && e.type !== "pointercancel" ? pasosArrastre(e.clientX - g.x, e.timeStamp - g.ut > 80 ? 0 : g.v, porCarta) : 0; if (d % n) alPasar(d); else acomodar(0); return; }
    if (e.type === "pointercancel" || g.j < 0) return;
    if (g.j === i) alVoltear(); else alPasar(distancia(g.j, i, n));
  };
  const rueda = useRef(0);
  const cur = pintadas.find(x => x.j === i);

  return <div ref={caja} className="mz" role="group" aria-label="Mazo de personajes" onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube} onContextMenu={e => e.preventDefault()}
    onWheel={e => { const d = e.deltaY || e.deltaX, t = Date.now(); if (n < 2 || Math.abs(d) < 4 || t - rueda.current < 130) return; rueda.current = t; alPasar(d > 0 ? 1 : -1); }}
    onKeyDown={e => { if (e.key.toLowerCase() === "f" && cur) { sonar("voltear"); alVoltear(); } }}>
    {m.carta > 0 && pintadas.map(({ j, d, c }) => { const si = j === i; return <button key={c.clave} ref={e => { if (e) cartas.current.set(c.clave, e); else { cartas.current.delete(c.clave); antes.current.delete(c.clave); } }} type="button"
      className={"mz-carta" + (si && volteada ? " volteada" : "")} style={{ width: m.carta }} data-j={j} aria-pressed={si} aria-label={c.etiqueta} tabIndex={si ? 0 : -1}
      data-ir={!si && Math.abs(d) === 1 ? n === 2 ? "izq der" : d < 0 ? "izq" : "der" : undefined} data-sostener={si && c.puedeElegir ? "" : undefined} data-llenando={si && llena ? "" : undefined}
      // Sin puntero (flechas, mando o lector de pantalla): la de al lado pasa al frente; la del frente se elige.
      onClick={e => { if (e.detail !== 0 || Date.now() - sinClic.current < 60) return; if (!si) alPasar(d); else if (c.puedeElegir) alElegir(); }}>
      <span key={c.figura} className="mz-giro"><span className="mz-cara">{c.frente}</span>{si && <span className="mz-cara mz-dorso" aria-hidden={!volteada}>{c.dorso}</span>}</span>
    </button>; })}
  </div>;
}
