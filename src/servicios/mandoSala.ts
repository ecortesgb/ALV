// El canal entre la pantalla de la sala y los celulares que la manejan (`mando-<sala>`, difusión sin guardar nada).
// La pantalla late con lo que enseña; los celulares laten con su id y mandan botones. La pantalla decide a quién le hace caso
// (alcanceDe) y lo que aprieta son sus propios botones: el servidor sigue validando cada acción con la cuenta del anfitrión.
import { useEffect, useMemo, useRef, useState } from "react";
import { leerAvisoPantalla, type AvisoPantalla, type BotonPestana } from "../app/pantallaMando";
import type { BotonMando } from "../app/mando";
import { ajustesMando, recibirMando } from "../app/mandoAjustes";
import { abrirDifusion } from "./difusion";
import { azarCorto, crearDirecto, crearFiltro } from "./directo";
import { esFiesta } from "./fiesta";

export const LATIDO_MANDO_MS = 1500, SILENCIO_MANDO_MS = 6000;
const canal = (salaId: string) => `mando-${salaId}`;
type Datos = Record<string, unknown>;
const SEGUIDOS: ReadonlySet<string> = new Set(["pantalla", "texto"]);

// Este celular ya es el mando y su pantalla no contesta: lo dice en su latido.
let enEspera = false;
export const ponerEnEspera = (si: boolean) => { enEspera = si; };
/** ¿Es el latido de mi propio celular, detenido en el mando esperando una pantalla? */
export const esMiMandoEnEspera = (e: string, x: Record<string, unknown>, yo: string) => e === "aqui" && !!yo && x.id === yo && x.espera === true;
/** Una computadora que todavía no es pantalla oye si el celular de esta misma cuenta la está esperando. */
export function oirMandoEnEspera(salaId: string, yo: string, alOir: () => void): () => void {
  let ya = false;
  return abrirDifusion(canal(salaId), (e, x) => { if (!ya && esMiMandoEnEspera(e, x, yo)) { ya = true; alOir(); } }).cerrar;
}

/** El canal de siempre con el wifi directo encima: todo va por los dos caminos y cuenta el que llegue primero (directo.ts). */
function abrirDoble(salaId: string, lado: "pantalla" | "celular", yo: string, alMensaje: (e: string, x: Datos) => void) {
  const v = azarCorto(), pasa = crearFiltro(SEGUIDOS); let n = 0;
  const recibir = (e: string, x: Datos) => { if (pasa(x._v, x._n, e)) alMensaje(e, x); };
  const d = abrirDifusion(canal(salaId), (e, x) => {
    if (e === "rtc") { dir?.senal(x); return; }
    if (e === "aqui" && typeof x.id === "string") dir?.oir(x.id);
    recibir(e, x);
  });
  const dir = esFiesta ? null : crearDirecto({ lado, yo, mandar: s => d.enviar("rtc", { ...s }), alMensaje: (de, texto) => {
    let m: { e?: unknown; x?: unknown }; try { m = JSON.parse(texto); } catch { return; }
    if (typeof m?.e !== "string" || m.e === "rtc" || !m.x || typeof m.x !== "object") return;
    recibir(m.e, lado === "pantalla" ? { ...m.x, id: de } : m.x as Datos); // quién habla lo dice el enlace
  } });
  return {
    enviar: (e: string, x: Datos = {}) => { const y = { ...x, _v: v, _n: ++n }; dir?.enviar(JSON.stringify({ e, x: y })); d.enviar(e, y); },
    directos: () => dir?.sanos() ?? [],
    cerrar: () => { dir?.cerrar(); d.cerrar(); },
  };
}

export interface MandoDeSala { /** null: no hay pantalla que manejar. */ pantalla: AvisoPantalla | null; apretar: (b: BotonMando | BotonPestana) => void; escribir: (t: string) => void; /** Abrir un juego en la pantalla; `n` distingue cada pedido. */ abrir: (juego: string, n: number) => void; /** El anfitrión le presta el control a alguien (null: lo recoge). */ prestar: (a: string | null) => void; /** El anfitrión le pide a la pantalla que suelte la sala: todos siguen en su celular. */ soltar: () => void; /** La pantalla se despidió: ya no hay que esperarla. */ fin: boolean }

/** Lado del celular: avisa que está y oye a la pantalla. Sin `salaId`, no hace nada. `mirar`: solo ve si hay pantalla, sin contar como conectado. */
export function useMandoDeSala(salaId: string | undefined, yo: string, mirar = false): MandoDeSala {
  const [pantalla, setPantalla] = useState<AvisoPantalla | null>(null), [fin, setFin] = useState(false), dif = useRef<ReturnType<typeof abrirDoble> | null>(null), visto = useRef(0);
  useEffect(() => {
    setPantalla(null); setFin(false); visto.current = 0;
    if (!salaId || !yo) return;
    const d = abrirDoble(salaId, "celular", yo, (e, x) => {
      if (e === "adios") { visto.current = 0; setPantalla(null); if (x.fin === true) setFin(true); return; }
      const a = e === "pantalla" ? leerAvisoPantalla(x) : null; if (!a) return;
      const { mando, ...resto } = a; if (mando && a.alcance.anfitrion === yo) recibirMando(mando);
      visto.current = Date.now(); setFin(false); setPantalla(p => (JSON.stringify(p) === JSON.stringify(resto) ? p : resto));
    });
    dif.current = d;
    const decir = () => { if (!mirar) d.enviar("aqui", { id: yo, m: ajustesMando(), ...(enEspera ? { espera: true } : {}) }); if (visto.current && Date.now() - visto.current > SILENCIO_MANDO_MS) { visto.current = 0; setPantalla(null); } };
    decir(); const r = setInterval(decir, LATIDO_MANDO_MS);
    return () => { clearInterval(r); d.cerrar(); dif.current = null; };
  }, [salaId, yo, mirar]);
  return useMemo(() => ({ pantalla, apretar: b => dif.current?.enviar("boton", { id: yo, b }), escribir: t => dif.current?.enviar("texto", { id: yo, t }),
    abrir: (g, n) => dif.current?.enviar("abrir", { id: yo, g, n }), prestar: a => dif.current?.enviar("prestar", { id: yo, a }), soltar: () => dif.current?.enviar("soltar", { id: yo }), fin }), [pantalla, yo, fin]);
}

/** Lado de la pantalla. */
export function abrirPantallaDeMandos(salaId: string, al: { celulares: (ids: string[]) => void; boton: (id: string, b: unknown) => void; /** Cómo tiene su mando ese celular. */ mando: (id: string, a: unknown) => void; texto: (id: string, t: string) => void; abrir: (id: string, juego: unknown, n: number) => void; prestar: (id: string, a: string | null) => void; soltar: (id: string) => void }, aviso: () => Omit<AvisoPantalla, "directos"> | null): { avisar: () => void; cerrar: () => void } {
  const vistos = new Map<string, number>();
  const contar = () => { const ya = Date.now(); al.celulares([...vistos].filter(([, t]) => ya - t < SILENCIO_MANDO_MS).map(([id]) => id).sort()); };
  const d = abrirDoble(salaId, "pantalla", azarCorto(), (e, x) => {
    const id = typeof x.id === "string" ? x.id.slice(0, 60) : ""; if (!id) return;
    if (e === "aqui") { const nuevo = !vistos.has(id); vistos.set(id, Date.now()); al.mando(id, x.m); if (nuevo) contar(); }
    else if (e === "boton") al.boton(id, x.b);
    else if (e === "texto" && typeof x.t === "string") al.texto(id, x.t.slice(0, 120));
    else if (e === "abrir" && typeof x.n === "number") al.abrir(id, x.g, x.n);
    else if (e === "soltar") al.soltar(id);
    else if (e === "prestar") al.prestar(id, typeof x.a === "string" ? x.a.slice(0, 60) : null);
  });
  let antes = false;
  const avisar = () => { const a = aviso(); if (a) d.enviar("pantalla", { ...a, directos: d.directos() }); else if (antes) d.enviar("adios", { fin: true }); antes = !!a; };
  const r = setInterval(() => { contar(); avisar(); }, LATIDO_MANDO_MS); avisar();
  return { avisar, cerrar: () => { clearInterval(r); if (antes) d.enviar("adios", aviso() ? {} : { fin: true }); setTimeout(d.cerrar, 200); } };
}
