// La base acepta hasta 2,000 bytes por acción (`acciones_datos_check`). El arranque con 9 o más jugadores pasa de ahí y la
// partida no empezaba (Jeopardy con 13, Elías, 25 dic). Lo grande viaja en varias filas, insertadas juntas, y se une al leer.
interface Fila { id: string; jugador: string; tipo: string; datos: Record<string, unknown>; creada: string }

/** Desde este largo se parte. Holgado: en la base lo mismo ocupa más que su texto. */
export const LARGO_MAXIMO = 1000;
const POR_TROZO = 1500;

/** Los datos de cada fila que hay que insertar. Con lo chico, la misma fila de siempre. */
export function partir(id: string, datos: Record<string, unknown>): { id: string; datos: Record<string, unknown> }[] {
  // Todo en ASCII: un carácter es un byte.
  const texto = JSON.stringify(datos).replace(/[\u007f-\uffff]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  if (texto.length <= LARGO_MAXIMO) return [{ id, datos }];
  const n = Math.ceil(texto.length / POR_TROZO);
  return Array.from({ length: n }, (_, i) => ({ id: `${id.slice(0, 58)}-t${i}`, datos: { que: "trozo", de: id, i, n, t: texto.slice(i * POR_TROZO, (i + 1) * POR_TROZO) } }));
}

/** Une los trozos de cada acción en el lugar del primero. Si falta alguno o no se entiende, esa acción no existe todavía. */
export function unir<F extends Fila>(filas: F[]): F[] {
  if (!filas.some(f => f.datos.que === "trozo")) return filas;
  const grupos = new Map<string, F[]>();
  const clave = (f: F) => `${f.jugador}|${f.tipo}|${String(f.datos.de)}`;
  for (const f of filas) if (f.datos.que === "trozo") grupos.set(clave(f), [...(grupos.get(clave(f)) ?? []), f]);
  const vistos = new Set<string>(), salida: F[] = [];
  for (const f of filas) {
    if (f.datos.que !== "trozo") { salida.push(f); continue; }
    const k = clave(f);
    if (vistos.has(k)) continue;
    vistos.add(k);
    const g = [...grupos.get(k)!].sort((a, b) => Number(a.datos.i) - Number(b.datos.i));
    if (g.length !== f.datos.n || g.some((x, i) => x.datos.i !== i || typeof x.datos.t !== "string")) continue;
    try {
      const datos = JSON.parse(g.map(x => x.datos.t).join("")) as unknown;
      if (datos && typeof datos === "object" && !Array.isArray(datos)) salida.push({ ...f, id: String(f.datos.de), datos: datos as Record<string, unknown> });
    } catch { /* incompleto o ajeno: se ignora */ }
  }
  return salida;
}
