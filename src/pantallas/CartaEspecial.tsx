// Portada ya hecha de una carta coleccionable (nada de 3D). Su ficha está en Coleccion.tsx.
import { fotoEspecial, type CartaEspecial } from "../content/cartasEspeciales";
import "./sagas.css";

export function FotoEspecial({ carta }: { carta: CartaEspecial }) {
  return <span className="ce"><img src={fotoEspecial(carta.id) ?? undefined} alt="" width={600} height={840} decoding="async" draggable={false} /></span>;
}
