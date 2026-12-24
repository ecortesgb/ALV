import { Ico, type IcoId } from "../ds/Ico";
import { useGesto, type Gesto } from "../app/animaciones";

const SIMBOLO: Record<Gesto, IcoId> = { saludar: "mano", victoria: "trofeo", derrota: "calavera", especial: "brillo" };
/** Gesto que lanzó este jugador (rueda de gestos, aquí o en otro aparato): la ficha reacciona y sale su símbolo. */
export function GestoFicha({ id }: { id: string }) {
  const { gesto, n } = useGesto(id);
  return gesto ? <span key={n} className={"ms-gesto g-" + gesto} aria-hidden="true"><Ico id={SIMBOLO[gesto]} color /></span> : null;
}
