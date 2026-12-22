// «Saltar» la presentación de concursantes (diseño 2026-12-21): el celular del anfitrión avisa y la TV pasa a las tarjetas.
// Canal propio de la sala (no el de los latidos de la TV, `pantalla-<sala>`). Solo aviso visual: si se pierde, la TV
// termina su presentación sola.
import { abrirDifusion } from "../servicios/difusion";

const canal = (sala: string) => `presentacion-${sala}`;

/** Avisa a los demás aparatos de la sala que se saltó la presentación. */
export function avisarSalto(sala: string): void {
  const d = abrirDifusion(canal(sala));
  d.enviar("saltar");
  // Con nube el canal tarda en conectarse: se deja abierto un rato para que salga el aviso.
  setTimeout(() => d.cerrar(), 2000);
}

/** Escucha «saltar» de esta sala. Devuelve la función para dejar de escuchar. */
export function alSaltar(sala: string, f: () => void): () => void {
  const d = abrirDifusion(canal(sala), e => { if (e === "saltar") f(); });
  return () => d.cerrar();
}
