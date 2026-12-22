import { useGesto, type Gesto } from "../app/animaciones";

const SIMBOLO: Record<Gesto, string> = { saludar: "👋", victoria: "🏆", derrota: "💀", especial: "✨" };
/** Gesto que lanzó este jugador (rueda de gestos, aquí o en otro aparato): la ficha reacciona y sale su símbolo. */
export function GestoFicha({ id }: { id: string }) {
  const { gesto, n } = useGesto(id);
  return gesto ? <span key={n} className={"ms-gesto g-" + gesto} aria-hidden="true">{SIMBOLO[gesto]}</span> : null;
}
