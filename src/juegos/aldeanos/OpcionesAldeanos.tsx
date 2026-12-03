// Aldeanos: «Opciones del juego» del configurador. Mismo estilo que El impostor en la nave (`OpcionesNave`):
// a la izquierda, cuántos asesinos y qué papeles habrá con los jugadores de ahora; a la derecha, las reglas con interruptores.
import type { CSSProperties } from "react";
import { repartoPapeles, type RolAldeano } from "../../engine/aldeanos";
import { arteNave } from "../impostor/nave";
import "../impostor/opcionesNave.css";
import "./opcionesAldeanos.css";

/** Menos de esto no se juega: el reparto de papeles empieza en 5. */
const MINIMO = 5;

export const NOMBRE_PAPEL: Record<RolAldeano, string> = {
  asesino: "Asesino", aldeano: "Aldeano", detective: "Detective", suertudo: "Suertudo", doctor: "Doctor", pistolero: "Pistolero", paramedico: "Paramédico",
};
const ICONO_PAPEL: Record<RolAldeano, string> = { asesino: "🔪", aldeano: "🧑‍🌾", detective: "🕵️", suertudo: "🍀", doctor: "⚕️", pistolero: "🔫", paramedico: "🚑" };
const QUE_HACE: Record<string, string> = {
  detective: "Cada noche investiga a alguien y sabe si es asesino.",
  suertudo: "Sobrevive una vez si lo atacan.",
  doctor: "Cada noche protege a alguien (puede ser él); no repite dos noches seguidas.",
  pistolero: "Si muere o lo sacan, se lleva a alguien.",
  paramedico: "Una sola noche, la que elija, salva a quien ataquen.",
};

/** Cuántos asesinos y qué papeles habrá con `n` jugadores (para el resumen del configurador). */
export function resumenPapeles(n: number, especiales: boolean): { asesinos: number; papeles: string[] } {
  const r = repartoPapeles(Math.max(n, MINIMO), especiales);
  return { asesinos: r.asesinos, papeles: r.especiales.map(x => NOMBRE_PAPEL[x]) };
}

export interface OpcionesAldeanosProps {
  jugadores: number;
  revelar: boolean; alRevelar: (v: boolean) => void;
  votos: "visibles" | "secretos"; alVotos: (v: "visibles" | "secretos") => void;
  especiales: boolean; alEspeciales: (v: boolean) => void;
  castigo: boolean; alCastigo: (v: boolean) => void;
  drunk?: boolean;
}

export function OpcionesAldeanos(p: OpcionesAldeanosProps) {
  const pocos = p.jugadores < MINIMO;
  const r = repartoPapeles(Math.max(p.jugadores, MINIMO), p.especiales);
  const aldeanos = Math.max(0, p.jugadores - r.asesinos - r.especiales.length);
  return (
    <div className="onv oal" style={{ "--espacio": arteNave("espacio") } as CSSProperties}>
      <section className="on-bloque oal-papeles" aria-labelledby="oal-pap">
        <header className="on-cab"><span id="oal-pap" className="on-bt dsp">Papeles</span>
          <span className="on-elegida">{r.asesinos} {r.asesinos === 1 ? "asesino" : "asesinos"}</span></header>
        {pocos && <p className="oal-aviso">Aldeanos se juega desde {MINIMO}.</p>}
        <ul className="oal-lista">
          <li><span className="oal-ico" aria-hidden="true">{ICONO_PAPEL.asesino}</span><b className="dsp">{NOMBRE_PAPEL.asesino}</b><i>× {r.asesinos}</i></li>
          {r.especiales.map(x => (
            <li key={x}><span className="oal-ico" aria-hidden="true">{ICONO_PAPEL[x]}</span><span className="oal-txt"><b className="dsp">{NOMBRE_PAPEL[x]}</b>
              {p.especiales && <small>{QUE_HACE[x]}</small>}</span></li>
          ))}
          <li><span className="oal-ico" aria-hidden="true">{ICONO_PAPEL.aldeano}</span><b className="dsp">{NOMBRE_PAPEL.aldeano}</b>{!pocos && <i>× {aldeanos}</i>}</li>
        </ul>
      </section>

      <section className="on-bloque on-reglas-b" aria-labelledby="oal-reglas">
        <header className="on-cab"><span id="oal-reglas" className="on-bt dsp">Reglas</span></header>
        <Interruptor icono="📣" titulo="Decir el papel al salir" valor={p.revelar} alCambiar={p.alRevelar}
          detalle={p.revelar ? "Al morir o salir alguien se sabe qué era" : "Nadie sabe qué era hasta el final"} />
        <Interruptor icono="🤫" titulo="Votos secretos" valor={p.votos === "secretos"} alCambiar={x => p.alVotos(x ? "secretos" : "visibles")}
          detalle={p.votos === "secretos" ? "Votos en gris, sin decir de quién" : "Cada voto lleva el color de quien votó"} />
        <Interruptor icono="🎭" titulo="Papeles especiales" valor={p.especiales} alCambiar={p.alEspeciales}
          detalle={p.especiales ? "Detective, Suertudo y otros, según cuántos sean" : "Solo asesinos y aldeanos"} />
        <Interruptor icono={p.drunk ? "🍹" : "😬"} titulo="Castigo al bando que pierde" valor={p.castigo} alCambiar={p.alCastigo}
          detalle={p.castigo ? (p.drunk ? "Un trago de lo que tengas (el agua cuenta)" : "Un castigo leve del mazo") : "Solo puntos"} />
      </section>
    </div>
  );
}

/** Una regla: icono, título, qué significa lo elegido y un interruptor (mismas clases que El impostor). */
function Interruptor({ icono, titulo, valor, alCambiar, detalle }: { icono: string; titulo: string; valor: boolean; alCambiar: (v: boolean) => void; detalle: string }) {
  return (
    <button type="button" role="switch" aria-checked={valor} className={"on-regla" + (valor ? " si" : "")} onClick={() => alCambiar(!valor)}>
      <span className="on-regla-ico" aria-hidden="true">{icono}</span>
      <span className="on-regla-txt"><b className="dsp">{titulo}</b><small>{detalle}</small></span>
      <span className="on-sw" aria-hidden="true"><i /></span>
    </button>
  );
}
