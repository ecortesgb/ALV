// Las cartas de arte y de táctica dentro de las secciones: su bolsa, su compra y la carta abierta. La que falta se ofrece si se vende
// suelta; si no, se dice que sale en los sobres.
import { useMemo, useState, type ReactNode } from "react";
import { sonar } from "../../app/sonido";
import { NOMBRE_EDICION } from "../../content/cartasV2";
import { ofertasPersonajes } from "../../content/personajesTienda";
import type { CatalogoV3 } from "../../personajes/integracion";
import { useTienda } from "../../servicios/tienda";
import { anotar, reciente } from "../albumMotion";
import type { CartaAlbum } from "../coleccionDatos";
import { aviso } from "../comun";
import { Detalle, Frente, precioDe, useAccionesCarta } from "../DetalleCarta";
import type { Bolsa } from "./Bolsas";

const TIPO = { personaje: "Personaje", coleccionable: "Arte", comodin: "Táctica" } as const;
export function useSueltas(cartas: readonly CartaAlbum[], catalogo: CatalogoV3 | null): { bolsa: (c: CartaAlbum) => Bolsa; detalle: ReactNode } {
  const t = useTienda(), [abierta, setAbierta] = useState<string | null>(null), [llega] = useState(() => reciente("llega")?.clave);
  const ofertas = useMemo(() => ofertasPersonajes([]), []), { ocupado, comprar, descartar } = useAccionesCarta(ofertas);
  const carta = cartas.find(c => c.clave === abierta), mias = cartas.filter(c => c.mia), precio = (c: CartaAlbum) => precioDe(c, t.preciosReposicion, ofertas, t.personajes);
  return {
    bolsa: c => ({ clave: c.clave, tipo: TIPO[c.tipo], mia: c.mia, llega: c.clave === llega, pila: c.cuantas, rareza: c.edicion, cara: <Frente c={c} />, marca: c.cuantas > 1 ? "×" + c.cuantas : undefined, nueva: t.nuevas.has(c.clave),
      etiqueta: `${c.nombre}, ${TIPO[c.tipo].toLowerCase()}, ${NOMBRE_EDICION[c.edicion]}, ${c.mia ? "ver carta" : "te falta"}`,
      abrir: e => { if (c.mia) { sonar("tomar"); anotar("carta", { rect: e.getBoundingClientRect() }); setAbierta(c.clave); return; } const p = precio(c); if (p) void comprar(c, p, true); else { sonar("tic"); aviso("Esta carta sale en los sobres."); } } }),
    detalle: carta?.mia && <Detalle c={carta} catalogo={catalogo} ocupado={ocupado} precio={precio(carta)} alComprar={comprar} alDescartar={descartar} alCerrar={() => setAbierta(null)}
      alPasar={mias.length > 1 ? d => { sonar("tic"); setAbierta(mias[(mias.indexOf(carta) + d + mias.length) % mias.length]!.clave); } : undefined} />,
  };
}
