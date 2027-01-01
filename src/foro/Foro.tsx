// Fondo de piezas del menú (motor.ts). Baja three.js solo una vez (el mismo archivo que usa la figura) y, mientras llega o
// si el aparato no puede con 3D, queda el muro de piezas dibujado con CSS (.fr-foro en foro.css).
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { calidadAzotea, movimientoReducido } from "../app/preferencias";
import type { ForoLobby } from "./lobby";
import type { Escena, MotorForo, PuntoPodio } from "./motor";
import { ENCUADRE, type VistaForo } from "./vista";
import "./foro.css";

const TRES = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
let tres: Promise<unknown> | null = null;
export function cargarTres(): Promise<unknown> {
  const w = window as unknown as { THREE?: unknown };
  return tres ??= w.THREE ? Promise.resolve(w.THREE) : new Promise((ok, mal) => {
    const s = document.createElement("script"); s.src = TRES;
    s.onload = () => ok(w.THREE); s.onerror = () => { tres = null; s.remove(); mal(new Error("three.js no cargó")); };
    document.head.appendChild(s);
  });
}

/** Baja la pared antes de que se vea (mientras corre la barra de la pantalla de inicio). */
export function precargarForo() { void cargarTres().catch(() => {}); void import("./motor").catch(() => {}); }

/** Dónde poner la figura mientras no hay foro 3D (o si no puede cargar). */
const estimado = (vista: VistaForo = "inicio"): PuntoPodio => { const v = innerHeight > innerWidth; return { x: innerWidth * (.5 - ENCUADRE[vista][v ? "alto" : "ancho"].x), y: innerHeight * (v ? .6 : .78), alto: innerHeight * (v ? .28 : .42) }; };

export interface MandoForo {
  ir(s: Escena, x?: number, y?: number): void;
  ola(): void;
  vista(v: VistaForo): void;
  fiesta(): void;
  /** Avisa dónde van los pies de la figura cada vez que se mueven. */ alPodio(f: (p: PuntoPodio) => void): () => void;
}

export const Foro = forwardRef<MandoForo, { pausa?: boolean; /** Fondo de la partida: abre con este dibujo, sin columna. */ partida?: Escena; /** El lobby: columnas y podios de cada jugador. */ lobby?: ForoLobby }>(function Foro({ pausa = false, partida, lobby }, mando) {
  const lienzo = useRef<HTMLCanvasElement>(null), motor = useRef<MotorForo | null>(null);
  const oyentes = useRef(new Set<(p: PuntoPodio) => void>());
  const [listo, setListo] = useState(false);
  const pausaRef = useRef(pausa); pausaRef.current = pausa;
  const deQue = useRef(partida); deQue.current = partida;
  const salon = useRef(lobby); salon.current = lobby;
  // Lo que se pidió antes de que llegara three.js: así abre directo en la sección (al entrar por su dirección).
  const pedido = useRef<{ esc?: Escena; vista?: VistaForo }>({});
  useEffect(() => {
    const caja = lienzo.current; if (!caja) return;
    let vivo = true;
    const tactil = matchMedia("(pointer: coarse)").matches;
    void Promise.all([cargarTres(), import("./motor")]).then(([T, m]) => {
      if (!vivo) return;
      const f = m.crearForo(T, caja, { calidad: calidadAzotea(tactil), tactil, quieto: movimientoReducido(), partida: !!deQue.current || !!salon.current, inicial: deQue.current ?? pedido.current.esc, lobby: salon.current });
      if (pedido.current.vista) f.vista(pedido.current.vista);
      motor.current = f; f.alPodio(p => oyentes.current.forEach(o => o(p))); f.pausa(pausaRef.current); setListo(true);
    }).catch(e => console.warn("foro:", e));
    return () => { vivo = false; motor.current?.destruir(); motor.current = null; };
  }, []);
  useEffect(() => { motor.current?.pausa(pausa); }, [pausa]);
  const claveSalon = JSON.stringify(lobby);
  useEffect(() => { if (salon.current) motor.current?.lobby(salon.current); }, [claveSalon]);
  useImperativeHandle(mando, () => ({
    ir: (s, x, y) => { pedido.current.esc = s; motor.current?.ir(s, x, y); },
    vista: v => { pedido.current.vista = v; motor.current?.vista(v); },
    ola: () => motor.current?.ola(),
    fiesta: () => motor.current?.fiesta(),
    alPodio(f) { oyentes.current.add(f); if (motor.current) motor.current.alPodio(f)(); else f(estimado(pedido.current.vista)); return () => { oyentes.current.delete(f); }; },
  }), []);
  return <div className={"fr-foro" + (listo ? " listo" : "")} data-esc={lobby ? "lobby" : partida} aria-hidden="true"><canvas ref={lienzo} /></div>;
});
