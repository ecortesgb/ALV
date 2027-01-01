// El fondo del álbum: vive fuera de las páginas, así al pasar de una a otra viaja de piso (el elevador del selector) en vez de volver a
// empezar. Encima va el efecto de la sección: pocas piezas, solo transform y opacity, y apagado con movimiento reducido.
import { useEffect, useRef, type CSSProperties } from "react";
import { movimientoReducido } from "../../app/preferencias";
import { Elevador } from "../../personajes/niveles/paraAlbum";
import type { Efecto, Lugar } from "./ambientes";

const CUANTAS: Readonly<Record<Efecto, number>> = { vinetas: 7, chispas: 16, rayos: 6, estrellas: 18, hilos: 9, humo: 5, holograma: 8, nada: 0 };
/** Lugar, tamaño y ritmo de cada pieza: siempre los mismos, repartidos sin que se note la cuenta. */
const pieza = (k: number): CSSProperties => ({ "--x": `${(k * 61.8 + 7) % 100}%`, "--y": `${(k * 38.2 + 11) % 100}%`, "--t": `${5 + k * 37 % 50 / 10}s`, "--r": `${-(k * 1.7 % 9)}s`, "--z": (.55 + k * 29 % 60 / 100).toFixed(2) } as CSSProperties);

/** `orden`: qué tan abajo está el lugar; al ir a uno mayor el fondo baja. */
export function Ambiente({ en, orden }: { en: Lugar; orden: number }) {
  const raiz = useRef<HTMLDivElement>(null), caja = useRef<HTMLDivElement>(null), sube = useRef<Elevador | null>(null), antes = useRef(orden);
  useEffect(() => {
    const e = sube.current = new Elevador(raiz.current!, caja.current!, { nivel: () => 1, suelo: () => ({ x: 0, y: 0 }), calma: movimientoReducido, alLlegar: () => {} }), mide = () => e.recoloca();
    addEventListener("resize", mide); return () => { removeEventListener("resize", mide); e.quita(); sube.current = null; };
  }, []);
  useEffect(() => { sube.current?.va(en.fondo, orden < antes.current ? -1 : 1); antes.current = orden; }, [en.fondo, orden]);
  return <div ref={raiz} className="ab-ambiente" aria-hidden="true" style={{ "--amb": en.color, "--amb2": en.color2 } as CSSProperties}>
    <div ref={caja} className="ab-pisos"><i><b /></i><i><b /></i></div>
    <div key={en.efecto} className="ab-efecto" data-efecto={en.efecto}>{Array.from({ length: CUANTAS[en.efecto] }, (_, k) => <i key={k} style={pieza(k)} />)}</div>
  </div>;
}
