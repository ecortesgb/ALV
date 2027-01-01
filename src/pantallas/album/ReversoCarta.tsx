// El reverso de una carta que ya es tuya (Elías, 31 dic 2026): quién es y sus habilidades, no el dorso de ALV. El dorso queda para la
// tienda, donde sí es sorpresa.
import { BIOS } from "../../content/bios";
import { cartaV2, edicionDe, NOMBRE_EDICION } from "../../content/cartasV2";
import { FICHAS_PERSONAJES } from "../../content/fichasPersonajes";
import { cartaDe } from "../../personajes/integracion";
import { Habilidades } from "../CartaV2";

export function ReversoCarta({ id, nombre }: { id: string; nombre: string }) {
  const c = cartaDe(id), f = FICHAS_PERSONAJES[id] ?? FICHAS_PERSONAJES[c], b = BIOS[c], v = cartaV2(id), nivel = edicionDe(id);
  return <span className="co-cara co-dorso ab-reverso" data-rareza={nivel}><span className="cab"><b>{v?.nombre ?? nombre}</b><small>{[v?.real, NOMBRE_EDICION[nivel]].filter(Boolean).join(" · ")}</small></span>
    {f && <span className="q">{f.descripcion}</span>}<Habilidades id={id} />
    {b ? <span className="cita">«{b.frases[0]}»</span> : f && <span className="cita">{f.dato}</span>}{f && <small className="debut">{f.primera}</small>}</span>;
}
