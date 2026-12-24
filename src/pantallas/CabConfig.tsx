// Cabecera y botón de abajo del configurador (partida y ALV PARTY), con el estilo de videojuego: «Atrás», placa inclinada con
// el paso y el nombre de la sección, y ✕ para seguir.
import type { ReactNode } from "react";
import { BotonAtras, BotonMando } from "./azotea/Mando";

export function CabConfig({ paso, de, titulo, atras = "Atrás", atrasEs, alAtras, children }: {
  paso: number; de: number; titulo: string; atras?: string; /** A dónde regresa, para quien usa lector de pantalla. */ atrasEs?: string; alAtras?: () => void; children?: ReactNode;
}) {
  return (
    <header className="cz-cab">
      <BotonAtras onClick={alAtras} aria-label={atrasEs}>{atras}</BotonAtras>
      <h2 className="cz-tit" key={titulo}><span className="cz-tit-n" aria-label={`Paso ${paso} de ${de}`}>{paso}/{de}</span><span className="cz-tit-t">{titulo}</span></h2>
      <div className="cz-der">{children}</div>
    </header>
  );
}

/** ✕ Siguiente, Listo o ¡Comenzar! `falta` dice qué falta para poder tocarlo. */
export function SeguirConfig({ texto, falta, nota, grande, desactivado, onClick }: { texto: string; falta?: string | null; nota?: string; grande?: boolean; desactivado?: boolean; onClick: () => void }) {
  return <>
    {(falta || nota) && <p className={"cz-nota" + (falta ? " falta" : "")} role={falta ? "status" : undefined}>{falta ?? nota}</p>}
    <BotonMando b="x" grande className={"cz-seguir" + (grande ? " cz-comenzar" : "")} disabled={desactivado || !!falta} onClick={onClick}>{texto}</BotonMando>
  </>;
}
