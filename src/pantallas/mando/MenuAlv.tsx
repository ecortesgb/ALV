// El menú del botón ALV (Elías, 26 dic 2026): cambia de sección, de modo o de perfil sin soltar el mando.
// Va dentro del mando, así que gira con él; se elige con el dedo o con las flechas y la equis.
import { Ico, type IcoId } from "../../ds/Ico";
import type { BotonMando } from "../../app/mando";

export type OpcionAlv = "mando" | "juegos" | "sala" | "tu" | "modo" | "perfil";
export const OPCIONES_ALV: { id: OpcionAlv; nombre: string; ico: IcoId }[] = [
  { id: "mando", nombre: "Mando", ico: "control" }, { id: "juegos", nombre: "Juegos", ico: "dado" }, { id: "sala", nombre: "Sala", ico: "tv" },
  { id: "tu", nombre: "Tú", ico: "antifaz" }, { id: "modo", nombre: "Cambiar modo", ico: "menu" }, { id: "perfil", nombre: "Cambiar perfil", ico: "cambio" },
];
const COLUMNAS = 3;

/** A dónde pasa la opción marcada con una flecha. En la orilla se queda donde está. */
export function moverEnMenu(i: number, b: BotonMando): number {
  const col = i % COLUMNAS, n = OPCIONES_ALV.length;
  if (b === "izq") return col > 0 ? i - 1 : i;
  if (b === "der") return col < COLUMNAS - 1 && i + 1 < n ? i + 1 : i;
  if (b === "arr") return i >= COLUMNAS ? i - COLUMNAS : i;
  if (b === "aba") return i + COLUMNAS < n ? i + COLUMNAS : i;
  return i;
}

export function MenuAlv({ marcada, alElegir }: { marcada: number; alElegir: (o: OpcionAlv) => void }) {
  return (
    <div className="pad-menu" role="dialog" aria-modal="true" aria-label="Menú de ALV">
      {OPCIONES_ALV.map((o, i) => <button key={o.id} type="button" className={i === marcada ? "on" : ""} onClick={() => alElegir(o.id)}><Ico id={o.ico} /><span>{o.nombre}</span></button>)}
    </div>
  );
}
