// 👍/👎 a la carta de la mesa, desde el celular de cada jugador (sala en línea). Tocar el mismo otra vez quita el voto.
// Se ve al instante (marca de este aparato) y se manda a la nube sin esperar.
import { useState } from "react";
import { calificar, leerCalificadas } from "../../app/cartasCalificadas";
import { votarCarta } from "../../servicios/votosCarta";
import "./votoCarta.css";

const ico = (n: string) => <img decoding="async" src={`${import.meta.env.BASE_URL}arte/ui/partida/${n}.webp`} alt="" />;

export function VotoCarta({ carta }: { carta: string }) {
  const [marcas, setMarcas] = useState(leerCalificadas);
  const actual = marcas.get(carta);
  const dar = (voto: "mas" | "menos") => {
    const nuevas = calificar(carta, voto, marcas);
    setMarcas(nuevas);
    const ahora = nuevas.get(carta);
    void votarCarta(carta, ahora === "mas" ? 1 : ahora === "menos" ? -1 : 0);
  };
  return (
    <div className="vc" role="group" aria-label="Calificar esta carta">
      <button type="button" className="vc-b" aria-pressed={actual === "mas"} aria-label="Me gustó esta carta" onClick={() => dar("mas")}>{ico("hb-buena")}</button>
      <button type="button" className="vc-b" aria-pressed={actual === "menos"} aria-label="No me gustó esta carta" onClick={() => dar("menos")}>{ico("hb-mala")}</button>
    </div>
  );
}
