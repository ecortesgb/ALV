import { NUMEROS_PERSONAJES } from "../content/numerosPersonajes";
import { rarezaPersonaje } from "../content/personajesTienda";
import { nombreSaga, type Tarjeta } from "../personajes/integracion";

export type FiltroAlbum = "todos" | "conseguidos" | "pendientes";
const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Las figuras iniciales son parte de la colección aunque no se registren como compra. */
export const conseguidoEnAlbum = (t: Pick<Tarjeta, "id">, adquiridos: ReadonlySet<string>) =>
  rarezaPersonaje(t.id) === "comun" || adquiridos.has(t.id);

/** Busca en todo el catálogo, sin modificar su orden ni las ofertas del servidor. */
export function filtrarAlbum(lista: readonly Tarjeta[], consulta: string, filtro: FiltroAlbum, adquiridos: ReadonlySet<string>): Tarjeta[] {
  const q = consulta.trim();
  const n = /^#?\s*\d+$/.test(q) ? Number(q.replace(/^#\s*/, "")) : null;
  const terminos = normalizar(q).split(" ").filter(Boolean);
  return lista.filter(t => {
    const conseguida = conseguidoEnAlbum(t, adquiridos);
    if (filtro === "conseguidos" && !conseguida || filtro === "pendientes" && conseguida) return false;
    if (n !== null) return NUMEROS_PERSONAJES[t.id] === n;
    if (!q) return true;
    if (!terminos.length) return false;
    const texto = normalizar([t.nombre, t.id, t.familia, t.saga, t.grupo, nombreSaga(t.saga), nombreSaga(t.grupo)].join(" "));
    const compacto = texto.replace(/ /g, "");
    return terminos.every(termino => texto.includes(termino) || compacto.includes(termino));
  });
}
