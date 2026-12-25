// La sala en el aparato que es la pantalla de todos: el lobby se maneja con los celulares y la partida se ve como en la TV,
// sin secretos. En los demás aparatos es la sala de siempre.
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { ponerVe, usePantallaMando } from "../../app/pantallaMando";
import { Sala } from "../Sala";

const PantallaTv = lazy(() => import("../../roles/pantalla/Pantalla").then(m => ({ default: m.PantallaTv })));

export function SalaOPantalla({ codigo }: { codigo: string }) {
  const p = usePantallaMando(), soy = p.activa && p.sala?.codigo === codigo.toUpperCase();
  const [tv, setTv] = useState(false);
  const aTv = useCallback(() => setTv(true), []), aSala = useCallback(() => { setTv(false); ponerVe("menu"); }, []);
  useEffect(() => { if (!soy) setTv(false); }, [soy]);
  return soy && tv ? <Suspense fallback={null}><PantallaTv codigo={codigo} conMandos alTerminar={aSala} /></Suspense> : <Sala codigo={codigo} alPantalla={soy ? aTv : undefined} />;
}
