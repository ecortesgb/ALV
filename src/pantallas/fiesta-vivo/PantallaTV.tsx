import { retoFiesta } from "../../content/fiestaVivo";
import { rankingFiesta, segundosFiesta, type Fiesta } from "../../engine/fiestaVivo";
import { Ico } from "../../ds/Ico";
import { LienzoReto, MesaReto, type GenteReto } from "../../juegos/navidad/MesaReto";
import { COLORES, GRUPOS } from "./Demo";

export function Marcador({ f }: { f: Fiesta }) {
  const lista = rankingFiesta(f);
  return <ol className="fv-marcador">
    {lista.map((j, i) => <li key={j.id}>
      <span className="fv-pos" style={{ background: COLORES[Number(j.id)-1] }}>
        {i > 0 && f.puntos[j.id] === f.puntos[lista[i-1]!.id] ? "-" : i+1}
      </span>
      <b>{j.nombre}</b><strong>{f.puntos[j.id]} pts</strong>
    </li>)}
  </ol>;
}

export function Enfrentamientos({ f, orden }: { f: Fiesta; orden: string[] }) {
  const nombres = orden.map(id => f.jugadores.find(j => j.id === id)?.nombre ?? "");
  if (!nombres.length) return null;
  return <section className="fv-enfrenta" aria-label="Enfrentamientos sorteados">
    <h3>Enfrentamientos</h3>
    <div>{nombres.filter((_, i) => i % 2 === 0).map((nombre, i) =>
      <p key={orden[i*2]}>{nombre}{nombres[i*2+1] ? " vs. " + nombres[i*2+1] : " · En espera"}</p>)}</div>
  </section>;
}

/** `gente`: con ella salen los personajes haciendo el reto; en la ventana de la TV va solo la mesa (ahí no corre la escena 3D). */
export function Presentacion({ f, ahora, fraseFinal, gente }: { f: Fiesta; ahora: number; fraseFinal: string; gente?: GenteReto }) {
  const r = retoFiesta(f.retos[f.ronda]!)!;
  const lista = rankingFiesta(f);
  const campeones = lista.filter(j => f.puntos[j.id] === f.puntos[lista[0]!.id]);
  const reloj = f.fase === "cuenta" || f.fase === "jugar" || f.fase === "pausa";
  if (f.fase === "final") return <div className="fv-pantalla fv-finale">
    <Ico id="medalla" color />
    <h1>{campeones.map(j => j.nombre).join(" y ")}</h1>
    <p>{campeones.length === 1 ? f.retos.length > 1 ? "Campeón de Fiesta en Vivo" : `¡Ganó «${r.nombre}»!` : "¡Empate en el primer lugar!"}</p>
    {fraseFinal && <p className="fv-don"><Ico id="megafono" color /> Don ALVur · {fraseFinal}</p>}
  </div>;
  return <div className={"fv-pantalla" + (reloj ? " fv-en-reloj" : "")}>
    <p className="fv-ronda">{f.retos.length > 1 ? `Reto ${f.ronda+1} de ${f.retos.length} · ` : ""}{GRUPOS[r.categoria]}</p>
    <h1>{r.nombre}</h1>
    {reloj ? <div className={"fv-reloj" + (segundosFiesta(f, ahora) <= 5 ? " urgente" : "")}>
      {segundosFiesta(f, ahora)}<small>{f.fase === "cuenta" ? "PREPÁRENSE" : f.fase === "pausa" ? "EN PAUSA" : "SEGUNDOS"}</small>
    </div> : f.fase === "resultado" ? <h2>¡Ronda terminada!</h2> : <div className="fv-instrucciones">
      <div className="fv-demo actuado">{gente ? <MesaReto id={r.id} gente={gente} /> : <LienzoReto id={r.id} />}</div>
      <div>
        <h3>Materiales</h3><p>{r.materiales.join(" · ")}</p>
        <h3>Cómo jugar</h3><ol>{r.pasos.map(p => <li key={p}>{p}</li>)}</ol>
        <p className="fv-gana"><Ico id="medalla" color /> {r.gana}</p>
        <p className="fv-seguridad"><Ico id="escudo" color /> {r.seguridad}</p>
      </div>
    </div>}
  </div>;
}

export function PantallaTV({ f, ahora, sorpresa, orden, fraseFinal }: {
  f: Fiesta; ahora: number; sorpresa: string; orden: string[]; fraseFinal: string;
}) {
  return <div className="fv-tv-contenido">
    <Presentacion f={f} ahora={ahora} fraseFinal={fraseFinal} />
    {f.fase !== "final" && <Enfrentamientos f={f} orden={orden} />}
    <Marcador f={f} />
    {sorpresa && <p className="fv-sorpresa" role="status">Premio: {sorpresa}</p>}
  </div>;
}
