// Cuándo abre la pantalla un minijuego (Elías, 26 dic 2026): el celular que toca «¡Iniciar!» se va a su control y avisa «ya».
// Antes la pantalla no se enteraba: seguía con la explicación, se creía sin celulares y tapaba el juego con el QR.
/** `habia`: los celulares al empezar la explicación; `listos`: los que ya avisaron; `quedan`: los que siguen contestando. */
export function yaAbre(o: { anfitrion?: string; habia: string[]; listos: string[]; quedan: string[] }): boolean {
  if (o.listos.length > 0 && (o.habia.length === 0 || o.listos.includes(o.anfitrion ?? ""))) return true;
  return o.habia.length > 0 && o.habia.every(id => o.listos.includes(id) || !o.quedan.includes(id));
}
