// Aldeanos: tu papel (con la huella, como en la nave), quién ya lo vio y el aviso «¡Cae la noche!».
// Solo lee la vista pública y, en tu papel, lo privado de cada quien.
import { BotonMando } from "../../pantallas/azotea/Mando";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { colorDe, varsColor } from "../../app/colorJugador";
import { sonar } from "../../app/sonido";
import type { PrivadoAldeano } from "../../engine/aldeanos";
import type { Saga } from "../../app/medallon";
import { MedallonNivel } from "../../pantallas/medallon/MedallonNivel";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import { LectorHuella } from "../impostor/papelNave";
import { figuraPapel, precargarPapeles } from "./arte";
import { DESC_ROL, NOMBRE_ROL, TOQUE_ROL, cuantosAsesinos } from "./logica";
import "./aldeanos.css";

const persona = (v: Publico, miembros: Miembro[], id: string) => ({
  id, nombre: nombreDe(v, id), figura: miembros.find(m => m.id === id)?.figura, color: colorDe(id, v.jugadores.map(j => j.id)),
});

/** La tarjeta de tu papel, para el lector de huella. «papel»: con lo que hace; «noche»: con lo que significa tu toque; «dia»: solo lo que sabes. */
export function TarjetaPapel({ v, mio, modo = "papel" }: { v: Publico; mio: PrivadoAldeano | null; modo?: "papel" | "noche" | "dia" }) {
  if (!mio) return <span className="ns-l-det">Cargando…</span>;
  const comp = mio.companeros ?? [];
  const inv = (mio.investigados ?? []).slice(-4);
  return (
    <>
      {modo === "papel" ? <img className="al-figura" src={figuraPapel(mio.rol)} alt="" draggable={false} /> : <span className="ns-l-kick">Tu papel</span>}
      <b className={mio.rol === "asesino" ? "ns-l-imp" : "ns-l-pal"} style={{ "--n": NOMBRE_ROL[mio.rol].length } as CSSProperties}>{NOMBRE_ROL[mio.rol]}</b>
      {modo === "papel" && <span className="ns-l-det chico">{DESC_ROL[mio.rol]}</span>}
      {modo === "noche" && <span className="ns-l-det chico">{TOQUE_ROL[mio.rol]}</span>}
      {mio.rol === "asesino" && <span className="ns-l-det">{comp.length ? `Con ${comp.map(id => nombreDe(v, id)).join(" y ")}` : "Eres el único asesino."}</span>}
      {mio.rol === "detective" && inv.length > 0 && (
        <span className="ns-l-det chico">{inv.map(x => `${nombreDe(v, x.id)}: ${x.asesino ? "ASESINO" : "no"}`).join(" · ")}</span>
      )}
      {mio.rol === "doctor" && mio.ultimo && <span className="ns-l-det chico">Anoche protegiste a {nombreDe(v, mio.ultimo)}.</span>}
      {mio.rol === "suertudo" && mio.usado && <span className="ns-l-det chico">Ya usaste tu salvada.</span>}
    </>
  );
}

/**
 * Tu papel: tu medallón arriba y el lector de huella (el papel solo dentro del círculo mientras mantienes el dedo).
 * Por fuera todos se ven igual. Después de «Ya lo vi», quién falta; el administrador abre la primera noche.
 */
export function PapelAldeano({ v, mio, miembros, yo, vi, alVisto, soyAnfitrion, alNoche, local, nivelDe }: {
  v: Publico; mio: PrivadoAldeano | null; miembros: Miembro[]; yo: string; vi: boolean; alVisto: () => void;
  soyAnfitrion: boolean; alNoche: () => void; local?: boolean;
  /** Nivel y aro de cada quien para el medallón nuevo (sin esto, sin medalla). */ nivelDe?: (id: string) => { nivel: number | null; aro: Saga | null };
}) {
  useEffect(precargarPapeles, []);
  const a = v.aldeanos!;
  const ids = v.jugadores.map(j => j.id);
  const vistos = a.vistos ?? [];
  const faltan = ids.filter(id => !vistos.includes(id));
  if (vi || !mio) {
    return (
      <section className="ns-papel espera al-papel" aria-label="Papeles">
        <span className="ns-kick">Papeles repartidos</span>
        <span className="ns-t2">{faltan.length ? "Esperando a que todos vean su papel" : "Todos vieron su papel"}</span>
        <ul className="ns-vistos" aria-label="Quién ya vio su papel">
          {ids.map(id => { const p = persona(v, miembros, id); return (
            <li key={id} className={vistos.includes(id) ? "si" : ""} style={varsColor(p.color)}>
              <MedallonNivel id={id} figura={p.figura} nombre={p.nombre} {...(nivelDe?.(id) ?? {})} color={p.color} tamano="calc(var(--ns-v) * 1.2)" />
              <span className="ns-v-nom">{p.nombre}</span>{vistos.includes(id) && <span className="ns-v-ok" aria-label="Ya lo vio">✓</span>}
            </li>); })}
        </ul>
        {soyAnfitrion ? (
          <>
            {faltan.length > 0 && <small className="ns-nota">Faltan: {faltan.map(id => nombreDe(v, id)).join(", ")}. {local ? "" : "Puedes empezar sin esperar."}</small>}
            <BotonMando b="x" grande className="pt-momento ns-bloque ns-discutir" disabled={!!local && faltan.length > 0} onClick={alNoche}>¡Que caiga la noche!</BotonMando>
          </>
        ) : <p className="ns-espera a-pulso" role="status">El administrador abre la primera noche en cuanto todos lo vean.</p>}
      </section>
    );
  }
  const yoP = persona(v, miembros, yo);
  return (
    <section className="ns-papel ns-lector-pant al-papel" aria-label="Tu papel" style={varsColor(yoP.color)}>
      <div className="ns-yo">
        <MedallonNivel id={yo} figura={yoP.figura} nombre={yoP.nombre} {...(nivelDe?.(yo) ?? {})} color={yoP.color} resaltar tamano="calc(var(--ns-b) * 1.25)" />
        <b className="ns-yo-nom">{yoP.nombre}</b>
      </div>
      <LectorHuella><TarjetaPapel v={v} mio={mio} /></LectorHuella>
      <p className="ns-l-ayuda">Hay {cuantosAsesinos(a.asesinos)} en la aldea. Que nadie más vea la pantalla.</p>
      <BotonMando b="x" grande className="pt-momento ns-bloque" onClick={alVisto}>Ya lo vi</BotonMando>
    </section>
  );
}

/** ¿Acaba de caer la noche? true durante 2.4 s cuando la etapa pasa de «papeles» a «noche». */
export function useAnuncioNoche(v: Publico | null): boolean {
  const antes = useRef(v?.aldeanos?.etapa);
  const [ver, setVer] = useState(false);
  const etapa = v?.aldeanos?.etapa;
  useEffect(() => {
    const prev = antes.current; antes.current = etapa;
    if (prev !== "papeles" || etapa !== "noche") return;
    setVer(true); sonar("epica");
    const t = setTimeout(() => setVer(false), 2400);
    return () => clearTimeout(t);
  }, [etapa]);
  return ver;
}

/** «¡Cae la noche!»: aviso a pantalla completa (TV y celulares). */
export function AnuncioNoche({ modo }: { modo: "tv" | "celular" }) {
  return (
    <div className={`ns-anuncio al-anuncio ${modo}`} role="status" aria-live="assertive">
      <span className="al-anuncio-luna" aria-hidden="true" />
      <b className="ns-anuncio-t dsp ol">¡Cae la noche!</b>
      <small>Cada quien toca a alguien en su celular. Nadie sabe quién tiene poder.</small>
    </div>
  );
}

/** true una vez que pasaron `ms` desde que se reveló esta ronda (para dejar ver la caída o la salida antes del final). */
export function useTrasRevelar(v: Publico, ms: number): boolean {
  const [listo, setListo] = useState(false);
  useEffect(() => {
    setListo(false);
    if (v.fase !== "revelada") return;
    const t = setTimeout(() => setListo(true), ms);
    return () => clearTimeout(t);
  }, [v.fase, v.ronda, ms]);
  return listo;
}
