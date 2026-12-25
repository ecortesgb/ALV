// La hoja de «Dibújalo navideño». Quien tiene la palabra dibuja con el dedo, el lápiz o el ratón; la TV y los demás
// aparatos de la sala la ven en vivo. En un solo aparato, el dibujo se queda al pasar el teléfono.
import { useEffect, useRef, useState, type PointerEvent as Puntero } from "react";
import { createPortal } from "react-dom";
import { leerRuta } from "../../app/rutas";
import { ALTO_HOJA, enPedazos, GROSORES, leerTrazo, sumarTrazo, TINTAS, type Trazo } from "../../app/trazos";
import { abrirDifusion, type Difusion } from "../../servicios/difusion";
import "./pizarra.css";

const NOMBRES = ["Negro", "Rojo", "Verde", "Azul", "Naranja", "Café", "Borrador"];
/** Lo último dibujado en este aparato, por carta: sobrevive a pasar el teléfono. */
let guardada: { clave: string; hoja: Trazo[] } = { clave: "", hoja: [] };
const CADA_MS = 130;
/** Celular: ahí la hoja se abre a pantalla completa al empezar a dibujar (Elías, 24 dic: «la pantalla más grande»). */
const esChica = () => Math.min(innerWidth, innerHeight) <= 520;

function pintar(c: HTMLCanvasElement, hoja: readonly Trazo[]) {
  const g = c.getContext("2d"); if (!g) return;
  const e = c.width / 1000; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(e, 0, 0, e, 0, 0); g.lineCap = g.lineJoin = "round";
  for (const t of hoja) {
    const borra = t.t === TINTAS.length - 1; g.strokeStyle = TINTAS[t.t]!; g.lineWidth = GROSORES[t.g]! * (borra ? 2 : 1);
    g.beginPath(); g.moveTo(t.p[0]!, t.p[1]!); if (t.p.length === 2) g.lineTo(t.p[0]! + 0.1, t.p[1]!);
    for (let k = 2; k < t.p.length; k += 2) g.lineTo(t.p[k]!, t.p[k + 1]!);
    g.stroke();
  }
}

/** `clave`: la carta de la mesa; al cambiar, hoja nueva. `dibuja`: este aparato es el de quien dibuja. */
export function Pizarra({ clave, dibuja }: { clave: string; dibuja: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null), dif = useRef<Difusion | null>(null), hoja = useRef<Trazo[]>([]), pend = useRef<Trazo | null>(null), n = useRef(1), ultimo = useRef(0);
  const [tinta, setTinta] = useState(0), [grosor, setGrosor] = useState(0), [vacia, setVacia] = useState(true), [grande, setGrande] = useState(false);
  // Al pasar a pantalla completa el lienzo es otro: se vuelve a pintar. Se cierra al acabar el turno.
  useEffect(() => { if (lienzo.current) pintar(lienzo.current, hoja.current); }, [grande]);
  useEffect(() => { if (!dibuja) setGrande(false); }, [dibuja, clave]);
  useEffect(() => { if (!grande) return; const f = (e: KeyboardEvent) => { if (e.key === "Escape") setGrande(false); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [grande]);
  const ver = () => { if (lienzo.current) pintar(lienzo.current, hoja.current); guardada = { clave, hoja: hoja.current }; setVacia(!hoja.current.length); };
  useEffect(() => {
    hoja.current = guardada.clave === clave ? guardada.hoja : []; n.current = 1 + Math.max(0, ...hoja.current.map(t => t.i)); pend.current = null; ver();
    const d = abrirDifusion(`dibujo-${leerRuta(location.hash).arg ?? "sala"}`, (e, x) => {
      // Quien dibuja puede tener la hoja en dos aparatos (la pantalla y su celular): cada uno también oye al otro.
      if (e === "pide") { if (dibuja && hoja.current.length) { d.enviar("limpia", { clave }); for (const t of enPedazos(hoja.current)) d.enviar("trazo", { clave, ...t }); } return; }
      if (x.clave !== clave) return;
      if (e === "limpia") hoja.current = []; else if (e === "trazo") { const t = leerTrazo(x); if (!t) return; hoja.current = sumarTrazo(hoja.current, t); n.current = Math.max(n.current, t.i + 1); } else return;
      ver();
    });
    dif.current = d; d.enviar("pide", { clave });
    return () => { d.cerrar(); dif.current = null; };
  }, [clave, dibuja]); // eslint-disable-line react-hooks/exhaustive-deps

  const punto = (ev: Puntero<HTMLCanvasElement>) => {
    const r = ev.currentTarget.getBoundingClientRect(), lim = (n: number, m: number) => Math.max(0, Math.min(m, Math.round(n * m)));
    const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    // En grande y con el celular parado, la hoja va girada un cuarto (pizarra.css): su largo corre hacia abajo.
    return grande && r.height > r.width ? [lim(y, 1000), lim(1 - x, ALTO_HOJA)] : [lim(x, 1000), lim(y, ALTO_HOJA)];
  };
  const mandar = () => { const t = pend.current; if (!t || !t.p.length) return; ultimo.current = Date.now(); for (const x of enPedazos([t])) dif.current?.enviar("trazo", { clave, ...x }); pend.current = { ...t, p: [] }; };
  const sumar = (p: number[]) => { const t = pend.current!; hoja.current = sumarTrazo(hoja.current, { ...t, p }); t.p.push(...p); ver(); if (Date.now() - ultimo.current > CADA_MS) mandar(); };
  const baja = (ev: Puntero<HTMLCanvasElement>) => { if (!dibuja) return; ev.preventDefault(); if (!grande && esChica()) { setGrande(true); return; } ev.currentTarget.setPointerCapture(ev.pointerId); pend.current = { i: n.current++, t: tinta, g: grosor, p: [] }; sumar(punto(ev)); };
  const mueve = (ev: Puntero<HTMLCanvasElement>) => { if (dibuja && pend.current && ev.buttons) sumar(punto(ev)); };
  const sube = () => { mandar(); pend.current = null; };
  const rehacer = (h: Trazo[]) => { hoja.current = h; ver(); dif.current?.enviar("limpia", { clave }); for (const t of enPedazos(h)) dif.current?.enviar("trazo", { clave, ...t }); };
  const cuerpo = (
    <div className={"dbj" + (dibuja ? " dibuja" : "") + (grande ? " grande" : "")}>
      <div className="dbj-hoja">
        <canvas ref={lienzo} width={1000} height={ALTO_HOJA} aria-label={dibuja ? "Hoja para dibujar" : "El dibujo"} onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube} />
        {vacia && <span className="dbj-vacia">{dibuja ? "Dibuja aquí" : "Aquí se verá el dibujo"}</span>}
      </div>
      {dibuja && <div className="dbj-barra" role="group" aria-label="Colores">
        {TINTAS.map((c, i) => <button key={c} type="button" className={"dbj-tinta" + (i === TINTAS.length - 1 ? " goma" : "")} aria-pressed={tinta === i} aria-label={NOMBRES[i]} title={NOMBRES[i]} style={{ background: c }} onClick={() => setTinta(i)}>{i === TINTAS.length - 1 ? "Borrar" : ""}</button>)}
        <button type="button" className="dbj-b dbj-grande" onClick={() => setGrande(g => !g)}>{grande ? "Listo" : "Más grande"}</button>
        <button type="button" className="dbj-b" aria-pressed={grosor === 1} onClick={() => setGrosor(g => 1 - g)}>Grueso</button>
        <button type="button" className="dbj-b" disabled={vacia} onClick={() => rehacer(hoja.current.slice(0, -1))}>Deshacer</button>
        <button type="button" className="dbj-b" disabled={vacia} onClick={() => rehacer([])}>Hoja nueva</button>
      </div>}
    </div>
  );
  // Fuera de la página para que nada de alrededor la recorte. Con el celular parado va acostada.
  return grande ? createPortal(<div className="D dbj-lleno" role="dialog" aria-modal="true" aria-label="Dibuja aquí"><div className="dbj-giro">{cuerpo}</div></div>, document.fullscreenElement ?? document.body) : cuerpo;
}
