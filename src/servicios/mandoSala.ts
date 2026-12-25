// El canal entre la pantalla de la sala y los celulares que la manejan (`mando-<sala>`, difusión sin guardar nada).
// La pantalla late con lo que enseña; los celulares laten con su id y mandan botones. La pantalla decide a quién le hace caso
// (alcanceDe) y lo que aprieta son sus propios botones: el servidor sigue validando cada acción con la cuenta del anfitrión.
import { useEffect, useMemo, useRef, useState } from "react";
import { leerAvisoPantalla, type AvisoPantalla } from "../app/pantallaMando";
import type { BotonMando } from "../app/mando";
import { abrirDifusion, type Difusion } from "./difusion";

export const LATIDO_MANDO_MS = 1500, SILENCIO_MANDO_MS = 6000;
const canal = (salaId: string) => `mando-${salaId}`;

export interface MandoDeSala { /** null: no hay pantalla que manejar. */ pantalla: AvisoPantalla | null; apretar: (b: BotonMando) => void; escribir: (t: string) => void; /** Abrir un juego en la pantalla; `n` distingue cada pedido. */ abrir: (juego: string, n: number) => void; /** El anfitrión le presta el control a alguien (null: lo recoge). */ prestar: (a: string | null) => void }

/** Lado del celular: avisa que está y oye a la pantalla. Sin `salaId`, no hace nada. */
export function useMandoDeSala(salaId: string | undefined, yo: string): MandoDeSala {
  const [pantalla, setPantalla] = useState<AvisoPantalla | null>(null), dif = useRef<Difusion | null>(null), visto = useRef(0);
  useEffect(() => {
    setPantalla(null); visto.current = 0;
    if (!salaId || !yo) return;
    const d = abrirDifusion(canal(salaId), (e, x) => {
      if (e === "adios") { visto.current = 0; setPantalla(null); return; }
      const a = e === "pantalla" ? leerAvisoPantalla(x) : null; if (!a) return;
      visto.current = Date.now(); setPantalla(p => (JSON.stringify(p) === JSON.stringify(a) ? p : a));
    });
    dif.current = d;
    const decir = () => { d.enviar("aqui", { id: yo }); if (visto.current && Date.now() - visto.current > SILENCIO_MANDO_MS) { visto.current = 0; setPantalla(null); } };
    decir(); const r = setInterval(decir, LATIDO_MANDO_MS);
    return () => { clearInterval(r); d.cerrar(); dif.current = null; };
  }, [salaId, yo]);
  return useMemo(() => ({ pantalla, apretar: b => dif.current?.enviar("boton", { id: yo, b }), escribir: t => dif.current?.enviar("texto", { id: yo, t }),
    abrir: (g, n) => dif.current?.enviar("abrir", { id: yo, g, n }), prestar: a => dif.current?.enviar("prestar", { id: yo, a }) }), [pantalla, yo]);
}

/** Lado de la pantalla. */
export function abrirPantallaDeMandos(salaId: string, al: { celulares: (ids: string[]) => void; boton: (id: string, b: unknown) => void; texto: (id: string, t: string) => void; abrir: (id: string, juego: unknown, n: number) => void; prestar: (id: string, a: string | null) => void }, aviso: () => AvisoPantalla | null): { avisar: () => void; cerrar: () => void } {
  const vistos = new Map<string, number>();
  const contar = () => { const ya = Date.now(); al.celulares([...vistos].filter(([, t]) => ya - t < SILENCIO_MANDO_MS).map(([id]) => id).sort()); };
  const d = abrirDifusion(canal(salaId), (e, x) => {
    const id = typeof x.id === "string" ? x.id.slice(0, 60) : ""; if (!id) return;
    if (e === "aqui") { const nuevo = !vistos.has(id); vistos.set(id, Date.now()); if (nuevo) contar(); }
    else if (e === "boton") al.boton(id, x.b);
    else if (e === "texto" && typeof x.t === "string") al.texto(id, x.t.slice(0, 120));
    else if (e === "abrir" && typeof x.n === "number") al.abrir(id, x.g, x.n);
    else if (e === "prestar") al.prestar(id, typeof x.a === "string" ? x.a.slice(0, 60) : null);
  });
  let antes = false;
  const avisar = () => { const a = aviso(); if (a) d.enviar("pantalla", { ...a }); else if (antes) d.enviar("adios"); antes = !!a; };
  const r = setInterval(() => { contar(); avisar(); }, LATIDO_MANDO_MS); avisar();
  return { avisar, cerrar: () => { clearInterval(r); if (antes) d.enviar("adios"); setTimeout(d.cerrar, 200); } };
}
