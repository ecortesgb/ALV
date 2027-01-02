// Vista previa de cada sección del menú: nombre, qué hay y un dato tuyo. El dato sale de lo que ya existe y solo se ve si
// de verdad cargó; sin dato no se inventa nada. Lo último leído se recuerda para que volver a asomarse no parpadee.
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import type { SeccionForo } from "../../foro/dibujos";
import { miProgresoLogros } from "../../servicios/logros";
import { ordenarPor, rankingJugadores } from "../../servicios/ranking";
import { useRecursos } from "../Recursos";

type Asomable = Exclude<SeccionForo, "jugar">;
export const VISTAS: Record<Asomable, { titulo: string; texto: string; entrar: string }> = {
  personaje: { titulo: "Tu personaje", texto: "Cambia de traje, cara y accesorios", entrar: "Entrar a Personaje" },
  tienda: { titulo: "Tienda", texto: "Sobres, trajes y comodines", entrar: "Entrar a Tienda" },
  coleccion: { titulo: "Colección", texto: "Tus cartas y las que te faltan", entrar: "Entrar a Colección" },
  ranking: { titulo: "Sala de trofeos", texto: "Quién va ganando la temporada", entrar: "Entrar a Ranking" },
  logros: { titulo: "Galería de logros", texto: "Retos por cumplir y sus premios", entrar: "Entrar a Logros" },
};

const DatoColeccion = lazy(() => import("./DatoColeccion"));
const recordado = new Map<string, [string, string]>();
/** El dato: la cifra grande y qué cuenta. */
export const Dato = ({ cifra, texto }: { cifra: string; texto: string }) => <p className="hub-dato"><b>{cifra}</b> {texto}</p>;

async function leer(sec: "ranking" | "logros", uid: string): Promise<[string, string] | null> {
  if (sec === "logros") {
    const l = await miProgresoLogros(); if (!l?.length) return null;
    return [`${l.filter(x => x.ganado).length} de ${l.length}`, "logros"];
  }
  const f = await rankingJugadores("amigos", true); if (!f) return null;
  const yo = ordenarPor(f, "puntos").find(x => x.id === uid || x.id === "demo-yo");
  return yo && yo.valor > 0 ? [`Vas ${yo.lugar}.º`, "entre tus amigos"] : null;
}

function DatoLeido({ sec, uid }: { sec: "ranking" | "logros"; uid: string }) {
  const clave = `${uid}/${sec}`, [d, setD] = useState(() => recordado.get(clave) ?? null);
  useEffect(() => {
    let vivo = true;
    leer(sec, uid).then(x => { if (x) recordado.set(clave, x); else recordado.delete(clave); if (vivo) setD(x); }, () => {});
    return () => { vivo = false; };
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return d && <Dato cifra={d[0]} texto={d[1]} />;
}

function DatoMonedas() {
  const r = useRecursos();
  return r.monedasListas ? <Dato cifra={r.monedas.toLocaleString("es-MX")} texto={r.monedas === 1 ? "moneda" : "monedas"} /> : null;
}

export function DatoSeccion({ sec, uid }: { sec: SeccionForo; uid: string }) {
  let d: ReactNode = null;
  if (sec === "ranking" || sec === "logros") d = <DatoLeido key={sec} sec={sec} uid={uid} />;
  else if (sec === "coleccion") d = <Suspense fallback={null}><DatoColeccion /></Suspense>;
  else if (sec === "tienda") d = <DatoMonedas />;
  // El hueco se aparta de una vez: el título no brinca cuando llega el dato.
  return d && <div className="hub-hueco">{d}</div>;
}
