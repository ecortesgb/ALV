// El navegador no deja sonar nada hasta que alguien toca esa pantalla (pasa en la tele, que se maneja desde el celular):
// si Don ALVur quiso hablar y no lo dejaron, se avisa. Cualquier toque o tecla lo activa.
import { useVozBloqueada } from "./vozNarrador";
import "./activar-voz.css";

export function ActivarVoz() {
  const callado = useVozBloqueada();
  return callado ? <button type="button" className="av-voz" data-firme><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.500-4H4zM16 9l5 6M21 9l-5 6" /></svg>Toca aquí para oír a Don ALVur</button> : null;
}
