// Las cuatro respuestas como botones del control: ✕ azul, ○ rojo, △ verde y □ amarillo, siempre en el mismo lugar. En el
// celular son enormes (se contesta sin leer de nuevo, viendo la pantalla) y en la TV llevan el mismo color y la misma ficha.
import { vibrar } from "../../app/preferencias";
import { sonar } from "../../app/sonido";
import { Ficha, type Simbolo } from "../../pantallas/azotea/Mando";
import "./botonera.css";

/** El botón de cada respuesta, por su lugar. */
export const FICHAS: readonly Simbolo[] = ["x", "o", "t", "c"];

/**
 * `mia`: la que ya eligió este celular. `fija`: después de elegir ya no se cambia. `compacta`: en renglones bajos, para
 * convivir con otros botones. `conTecla`: responde a ✕ ○ △ □ del control (apágalo si esas teclas ya hacen otra cosa).
 */
export function Botonera({ opciones, mia, fija = false, compacta = false, conTecla = true, alElegir }: {
  opciones: readonly string[]; mia?: number | null; fija?: boolean; compacta?: boolean; conTecla?: boolean; alElegir: (i: number) => void;
}) {
  const ya = mia != null;
  return (
    <div className={"bt4" + (compacta ? " compacta" : "") + (ya ? " ya" : "") + (fija ? " fija" : "")} role="group" aria-label="Respuestas">
      {opciones.map((t, i) => (
        <button key={i} type="button" className={`bt4-b ${FICHAS[i]}` + (mia === i ? " mia" : "") + (t.length > 34 ? " muy-larga" : t.length > 18 ? " larga" : "")} data-b={conTecla ? FICHAS[i] : undefined} data-firme
          aria-pressed={mia === i} disabled={fija && ya} onClick={() => { sonar("tic"); vibrar(25); alElegir(i); }}>
          <Ficha b={FICHAS[i]!} /><span>{t}</span>
        </button>
      ))}
    </div>
  );
}
