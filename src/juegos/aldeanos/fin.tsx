// Aldeanos: el final (ganadores, papeles de todos y castigo del bando que perdió). Lo usan la TV y el celular.
import type { CSSProperties } from "react";
import { urlArte } from "../../pantallas/comun";
import { colorDe, varsColor } from "../../app/colorJugador";
import { Burbuja } from "../../pantallas/Identidad";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import { arteNave } from "../impostor/nave";
import { caraPapel } from "./arte";
import { NOMBRE_ROL, revAldeanos, tituloFin } from "./logica";
import "./aldeanos.css";

const persona = (v: Publico, miembros: Miembro[], id: string) => ({
  id, nombre: nombreDe(v, id), figura: miembros.find(m => m.id === id)?.figura, color: colorDe(id, v.jugadores.map(j => j.id)),
});

/** Ganadores al frente y el papel de cada quien. */
export function FinAldeanos({ v, miembros, modo, yo, sinCastigos }: { v: Publico; miembros: Miembro[]; modo: "tv" | "celular"; yo?: string; sinCastigos?: boolean }) {
  const r = revAldeanos(v);
  const ids = v.jugadores.map(j => j.id);
  const papeles = r.papeles ?? {};
  const ganan = ids.filter(id => (papeles[id] === "asesino") === (r.fin === "asesinos"));
  const tam = modo === "tv" ? (ganan.length > 10 ? "3.6em" : ganan.length > 6 ? "5em" : "7em") : ganan.length > 8 ? "2.8em" : "3.6em";
  return (
    <section className={`nv-fin al-fin ${modo} ` + (r.fin === "asesinos" ? "rojo" : "salva")} aria-label="Final de la partida">
      <span className="nv-fin-arte" style={{ "--arte": urlArte(`aldeanos/gana-${r.fin === "asesinos" ? "asesinos" : "pueblo"}.webp`) } as CSSProperties} aria-hidden="true" />
      <span className="nv-fin-t dsp ol">{r.fin ? tituloFin(r.fin, v.aldeanos?.asesinos ?? 1) : "Fin de la partida"}</span>
      <ul className="nv-fin-ganan" aria-label="Ganadores">
        {ganan.map(id => <li key={id}><Burbuja p={persona(v, miembros, id)} tamano={tam} conNombre seleccionada={id === yo} /></li>)}
      </ul>
      <ul className="al-papeles" aria-label="Papel de cada quien">
        {ids.map(id => { const p = persona(v, miembros, id); const rol = papeles[id]; return (
          <li key={id} className={(rol === "asesino" ? "malo " : "") + (id === yo ? "yo" : "")} style={varsColor(p.color)}>
            <Burbuja p={p} tamano="2.2em" /><span><b className="dsp">{p.nombre}</b><small>{rol ? NOMBRE_ROL[rol] : ""}</small></span>
            {rol && <img decoding="async" className="al-cara" src={caraPapel(rol)} alt="" draggable={false} />}
          </li>); })}
      </ul>
      {!sinCastigos && <CastigosAldeanos v={v} miembros={miembros} modo={modo} yo={yo} />}
    </section>
  );
}

/** Castigo de cada quien del bando que perdió (si se eligió castigo). */
export function CastigosAldeanos({ v, miembros, modo, yo }: { v: Publico; miembros: Miembro[]; modo: "tv" | "celular"; yo?: string }) {
  const r = revAldeanos(v);
  // En el celular, el castigo propio va primero (con 9 o más la lista no cabe entera y hay que bajar).
  const castigos = Object.entries(r.castigos ?? {}).sort(([a], [b]) => modo === "celular" && yo ? Number(b === yo) - Number(a === yo) : 0);
  if (!castigos.length) return null;
  return (
    <div className="nv-castigos">
      <span className="nv-castigos-t dsp">Castigo para {r.fin === "asesinos" ? "el pueblo" : (v.aldeanos?.asesinos ?? 1) > 1 ? "los asesinos" : "el asesino"}</span>
      <ul>
        {castigos.map(([id, c]) => {
          const p = persona(v, miembros, id);
          return (
            <li key={id} className={id === yo ? "yo" : ""} style={varsColor(p.color)}>
              <Burbuja p={p} tamano={modo === "tv" ? "3.4em" : "2.6em"} />
              <span><b className="dsp">{p.nombre}</b><small style={c.anulado ? { textDecoration: "line-through", opacity: .6 } : undefined}>{c.texto}</small>
                {(c.anulado || c.doble || c.de) && <small>{c.anulado ? "◉ Cancelado con un comodín" : [c.de && `⇢ Era de ${nombreDe(v, c.de)}`, c.doble && "×2 Va dos veces"].filter(Boolean).join(" · ")}</small>}</span>
              <span className="nv-castigo-ico" style={{ "--arte": arteNave(c.trago ? "castigo-trago" : "castigo-leve") } as CSSProperties} aria-hidden="true" />
            </li>
          );
        })}
      </ul>
      <small className="nv-castigos-nota">No da ni quita puntos. Quien no quiera hacerlo, no lo hace.</small>
    </div>
  );
}
