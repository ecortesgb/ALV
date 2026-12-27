// Don ALVur en 3D fuera de los minijuegos (Jeopardy). Si la entrega de personajes no lo trae, no se dibuja nada.
import { Escena3D, type Momento } from "../../app/figura3d";
import { useCatalogoV3 } from "../../personajes/integracion";

export function DonFigura({ cual, n, className, traje }: { cual?: Momento; n?: number; className?: string; /** De qué lugar va vestido. */ traje?: string }) {
  const hay = !!useCatalogoV3()?.narrador;
  if (!hay) return null;
  return <div className={className} aria-hidden="true"><Escena3D traje={traje} figuras={[{ id: "don-alvur", narrador: true }]} momentos={cual ? [{ id: "don-alvur", cual, n: n ?? 1 }] : []} alto="100%" /></div>;
}
