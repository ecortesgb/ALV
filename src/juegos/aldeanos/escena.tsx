// Aldeanos: la aldea en 3D (fogata al centro, cada quien en su tronco) que comparten el celular y la TV.
// De noche la luz es azul y el fuego baja; de día sube. Quien muere de noche cae hacia atrás; a quien votan sale volando.
// Solo lee la vista pública.
import { useEffect, useState, type CSSProperties } from "react";
import { colorDe, varsColor } from "../../app/colorJugador";
import { Escena3D, enEscena, type EnEscena, type Momento } from "../../app/figura3d";
import { useLugar3D } from "../../foro/ambiente";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import { fuegoDe, luzDe, revAldeanos, salidoDe } from "./logica";
import "../impostor/mesaNave.css";
import "./aldeanos.css";

export function EscenaAldea({ v, miembros, tv, yo }: { v: Publico; miembros: Miembro[]; tv?: boolean; yo?: string }) {
  const a = v.aldeanos!;
  const ids = v.jugadores.map(j => j.id);
  const salido = salidoDe(v);
  // Quien acaba de salir sigue en escena mientras se ve su caída o su vuelo.
  const enMesa = ids.filter(id => !a.eliminados.includes(id) || salido?.id === id);
  const [cabezas, setCabezas] = useState<Record<string, [number, number]>>({});
  const [vuela, setVuela] = useState<string | null>(null);
  const sale = salido?.como === "expulsar" ? salido.id : null;
  useEffect(() => {
    if (!sale) { setVuela(null); return; }
    const t = setTimeout(() => setVuela(sale), 1300);
    return () => clearTimeout(t);
  }, [sale, v.ronda]);
  const luz = luzDe(v), lugar = useLugar3D("noche", v.ronda, { lugar: "aldea", hora: luz === "dia" ? "dia" : "noche" });
  const r = revAldeanos(v);
  const momentos: { id: string; cual: Momento; n: number }[] = v.fase === "revelada" && r.fin && r.papeles
    ? enMesa.map(id => ({ id, n: v.ronda, cual: ((r.papeles![id] === "asesino") === (r.fin === "asesinos") ? "victoria" : "derrota") as Momento }))
    : [];
  const figuras: EnEscena[] = enMesa.map(id => ({ ...enEscena(id, miembros.find(m => m.id === id)?.figura ?? null), color: colorDe(id, ids)?.base, columna: ids.indexOf(id) }));
  return (
    <div className={"nm-mesa al-escena" + (tv ? " tv" : "")}>
      <Escena3D modo="aldea" figuras={figuras} columnas={ids.length} asientos={ids.map(id => colorDe(id, ids)?.base ?? "#4a5687")}
        luz={luz} lugar={lugar} fuego={fuegoDe(v)} matar={salido?.como === "matar" ? salido.id : undefined} expulsar={vuela}
        momentos={momentos} className="nm-3d" alCabezas={setCabezas} />
      <ul className="al-nombres" aria-label="Quién es quién">
        {enMesa.map(id => {
          const pos = cabezas[id];
          if (!pos) return null;
          return <li key={id} className={"al-nombre" + (id === yo ? " yo" : "")} style={{ ...varsColor(colorDe(id, ids)), left: `${pos[0] * 100}%`, top: `${pos[1] * 100}%` } as CSSProperties}>{nombreDe(v, id)}</li>;
        })}
      </ul>
    </div>
  );
}
