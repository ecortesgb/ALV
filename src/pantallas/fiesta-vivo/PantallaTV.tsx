import type { CSSProperties } from "react";
import { retoFiesta } from "../../content/fiestaVivo";
import { avanceTanda, enTurno, rankingFiesta, segundosFiesta, siguenEnTurno, type Fiesta } from "../../engine/fiestaVivo";
import { FotoFigura, semillaDe } from "../../app/figura3d";
import { Ico } from "../../ds/Ico";
import type { Miembro } from "../../servicios/enlace";
import { LienzoReto, MesaReto } from "../../juegos/navidad/MesaReto";
import { COLORES, GRUPOS } from "./Demo";

export type GenteFiesta = readonly Pick<Miembro, "id" | "nombre" | "figura">[];
const EQUIPOS = [{ nombre: "Equipo rojo", color: "#e8343a" }, { nombre: "Equipo azul", color: "#2f7cf0" }];
export const nombreDe = (f: Fiesta, id: string) => f.jugadores.find(j => j.id === id)?.nombre ?? "";
const juntos = (n: string[]) => n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} y ${n.at(-1)}`;
export const nombreLado = (f: Fiesta, lado: string[], k: number) => f.tanda.forma === "equipos" ? EQUIPOS[k]!.nombre : juntos(lado.map(id => nombreDe(f, id)));
/** «12.4 s», «5 encestes», «No lo logró». */
export const textoMarca = (v: number | null, unidad: string) => v === null ? "No lo logró" : unidad === "segundos" ? `${v} s` : `${v} ${unidad}`;

function Cara({ f, id, gente, size }: { f: Fiesta; id: string; gente?: GenteFiesta; size: number }) {
  const g = gente?.find(x => x.nombre === nombreDe(f, id));
  return <FotoFigura figura={g?.figura} semilla={g?.figura ? undefined : semillaDe(g?.id ?? id)} size={size} nombre={nombreDe(f, id)} redondo encuadre="busto" />;
}

/** Quién juega ahora, en grande. Con `alGanar` cada lado es un botón para decir quién ganó. */
export function Toca({ f, gente, alGanar }: { f: Fiesta; gente?: GenteFiesta; alGanar?: (k: number) => void }) {
  const forma = f.tanda.forma, lados = enTurno(f), { va, de } = avanceTanda(f), siguen = siguenEnTurno(f);
  const que = forma === "duelo" ? va === de ? de > 1 ? "¡La final!" : "Duelo" : `Duelo ${va} de ${de}` : forma === "turnos" ? `Turno ${va} de ${de}` : forma === "equipos" ? "Equipo contra equipo" : "Todos a la vez";
  return <section className="fv-toca" data-forma={forma} aria-label="Quién juega">
    <p className="fv-toca-que"><b>{que}</b>{siguen && <span>Sigue: {siguen.map(l => nombreDe(f, l[0]!)).join(" contra ")}</span>}</p>
    <div className="fv-lados">
      {lados.map((l, k) => {
        const solo = l.length === 1, color = forma === "equipos" ? EQUIPOS[k]!.color : solo ? COLORES[Number(l[0]) - 1] : "#ffda42";
        const dentro = <>
          <span className="fv-caras">{l.map(id => <Cara key={id} f={f} id={id} gente={gente} size={solo ? 84 : 40} />)}</span>
          <span className="fv-lado-n"><b>{forma === "todos" ? `Los ${l.length} al mismo tiempo` : nombreLado(f, l, k)}</b>{!solo && <small>{juntos(l.map(id => nombreDe(f, id)))}</small>}{alGanar && <i><Ico id="medalla" color /> Ganó</i>}</span>
        </>;
        return alGanar ? <button key={k} type="button" className="fv-lado" style={{ "--fc": color } as CSSProperties} onClick={() => alGanar(k)} aria-label={`Ganó ${nombreLado(f, l, k)}`}>{dentro}</button>
          : <div key={k} className="fv-lado" style={{ "--fc": color } as CSSProperties}>{dentro}</div>;
      })}
    </div>
  </section>;
}

/** En la copa, los puntos; en un reto suelto, cómo va cada quien. Con `alAjustar` salen los botones para corregir. */
export function Marcador({ f, alAjustar }: { f: Fiesta; alAjustar?: (id: string, suma: number) => void }) {
  const lista = rankingFiesta(f), r = retoFiesta(f.retos[f.ronda]!)!, t = f.tanda, ahora = new Set(f.fase === "podio" || f.fase === "final" ? [] : enTurno(f).flat());
  const dePuntos = f.retos.length > 1 || f.fase === "final" || Object.keys(f.ajustes).length > 0 || !!alAjustar;
  return <ol className={"fv-marcador" + (alAjustar ? " corrige" : "")}>
    {(dePuntos ? lista : f.jugadores).map((j, i) => {
      const fuera = t.fuera.some(x => x.id === j.id);
      return <li key={j.id} className={ahora.has(j.id) && t.forma !== "todos" ? "ahora" : fuera && !dePuntos ? "fuera" : ""}>
        <span className="fv-pos" style={{ background: COLORES[Number(j.id) - 1] }}>{!dePuntos ? "" : i > 0 && f.puntos[j.id] === f.puntos[lista[i - 1]!.id] ? "=" : i + 1}</span>
        <b>{j.nombre}</b>
        {alAjustar && <button type="button" onClick={() => alAjustar(j.id, -1)} aria-label={`Quitar un punto a ${j.nombre}`}>−</button>}
        <strong>{dePuntos ? `${f.puntos[j.id]} pts` : ahora.has(j.id) ? "Juega" : t.forma === "duelo" ? fuera ? "Fuera" : "Sigue" : j.id in t.marcas ? textoMarca(t.marcas[j.id]!, r.unidad) : "Espera"}</strong>
        {alAjustar && <button type="button" onClick={() => alAjustar(j.id, 1)} aria-label={`Dar un punto a ${j.nombre}`}>+</button>}
      </li>;
    })}
  </ol>;
}

/** `actuado`: los personajes haciendo el reto; en la ventana de la TV va solo la mesa (ahí no corre la escena 3D). */
export function Presentacion({ f, ahora, fraseFinal, gente, actuado, alGanar }: { f: Fiesta; ahora: number; fraseFinal: string; gente?: GenteFiesta; actuado?: boolean; alGanar?: (k: number) => void }) {
  const r = retoFiesta(f.retos[f.ronda]!)!, lista = rankingFiesta(f), mejor = f.puntos[lista[0]!.id] ?? 0;
  const campeones = lista.filter(j => f.puntos[j.id] === mejor), copa = f.retos.length > 1;
  const reloj = f.fase === "cuenta" || f.fase === "jugar" || f.fase === "pausa";
  if (f.fase === "final") return <div className="fv-pantalla fv-finale">
    <Ico id="medalla" color />
    <h1>{mejor > 0 ? juntos(campeones.map(j => j.nombre)) : "Nadie sumó puntos"}</h1>
    {mejor > 0 && <p>{campeones.length > 1 ? "¡Comparten el primer lugar!" : copa ? "Campeón de la copa" : `¡Ganó «${r.nombre}»!`}</p>}
    {fraseFinal && <p className="fv-don"><Ico id="megafono" color /> Don ALVur · {fraseFinal}</p>}
  </div>;
  if (f.fase === "podio") return <div className="fv-pantalla fv-finale">
    <p className="fv-ronda">Reto {f.ronda + 1} de {f.retos.length}</p><h1>{r.nombre}</h1>
    <ol className="fv-lugares">{f.resultados.at(-1)!.map((g, i) => <li key={i}><b>{i + 1}º</b> {juntos(g.map(id => nombreDe(f, id)))} <strong>+{3 - i}</strong></li>)}</ol>
    {!f.resultados.at(-1)!.length && <p>Nadie sumó puntos en este reto.</p>}
    <p className="fv-gana">Sigue: {retoFiesta(f.retos[f.ronda + 1]!)?.nombre}</p>
  </div>;
  const lados = enTurno(f).flat(), actuan = lados.slice(0, 2).map(id => gente?.find(g => g.nombre === nombreDe(f, id))).filter(g => !!g);
  return <div className={"fv-pantalla" + (reloj ? " fv-en-reloj" : "")}>
    <p className="fv-ronda">{copa ? `Reto ${f.ronda + 1} de ${f.retos.length} · ` : ""}{GRUPOS[r.categoria]}</p>
    <h1>{r.nombre}</h1>
    <Toca f={f} gente={gente} alGanar={alGanar} />
    {reloj ? <div className={"fv-reloj" + (segundosFiesta(f, ahora) <= 5 ? " urgente" : "")}>
      {segundosFiesta(f, ahora)}<small>{f.fase === "cuenta" ? "PREPÁRENSE" : f.fase === "pausa" ? "EN PAUSA" : "SEGUNDOS"}</small>
    </div> : f.fase === "preparar" && <div className="fv-instrucciones">
      <div className="fv-demo actuado">{actuado ? <MesaReto id={r.id} gente={actuan} /> : <LienzoReto id={r.id} />}</div>
      <div>
        <h3>Materiales</h3><p>{r.materiales.join(" · ")}</p>
        <h3>Cómo jugar</h3><ol>{r.pasos.map(p => <li key={p}>{p}</li>)}</ol>
        <p className="fv-gana"><Ico id="medalla" color /> {r.gana}</p>
        <p className="fv-seguridad"><Ico id="escudo" color /> {r.seguridad}</p>
      </div>
    </div>}
  </div>;
}

export function PantallaTV({ f, ahora, sorpresa, fraseFinal, gente }: { f: Fiesta; ahora: number; sorpresa: string; fraseFinal: string; gente: GenteFiesta }) {
  return <div className="fv-tv-contenido">
    <Presentacion f={f} ahora={ahora} fraseFinal={fraseFinal} gente={gente} />
    <Marcador f={f} />
    {sorpresa && <p className="fv-sorpresa" role="status">Premio: {sorpresa}</p>}
  </div>;
}
