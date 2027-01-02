// Cuántas cartas llevas, con la misma cuenta que la mesa de Colección. Aparte para que el catálogo no pese en el arranque.
import { useMemo } from "react";
import { cartasUnicas, tarjetas, useEstadoCatalogoV3 } from "../../personajes/integracion";
import { useTienda } from "../../servicios/tienda";
import { armarAlbum, avance } from "../coleccionDatos";
import { usePuedeUsar } from "../lobby/ElegirTraje";
import { Dato } from "./VistaPrevia";

export default function DatoColeccion() {
  const t = useTienda(), puedeUsar = usePuedeUsar(true), { catalogo } = useEstadoCatalogoV3();
  const a = useMemo(() => catalogo && t.cartas ? avance(armarAlbum(cartasUnicas(tarjetas(catalogo.catalogo)), t.cartas, t.comodines, puedeUsar)) : null,
    [catalogo, t.cartas, t.comodines, t.personajes, t.catalogoPersonajes]); // eslint-disable-line react-hooks/exhaustive-deps
  return a?.total ? <Dato cifra={`${a.mias} de ${a.total}`} texto="cartas" /> : null;
}
