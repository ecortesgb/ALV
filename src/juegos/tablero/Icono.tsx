// Íconos del tablero (casillas, objetos, moneda y corona), hechos con Gemini el 18 dic. Decorativos: el texto de al lado dice lo mismo.
import { archivoIcono, type IconoTablero } from "./logica";

export function IcoTb({ n, grande }: { n: IconoTablero; grande?: boolean }) {
  return <img className={"tb-ico" + (grande ? " grande" : "")} src={`${import.meta.env.BASE_URL}arte/${archivoIcono(n)}`}
    alt="" aria-hidden="true" decoding="async" draggable={false} width={256} height={256} />;
}
