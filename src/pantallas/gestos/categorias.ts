// Orden del círculo de animaciones (Elías, 27 dic 2026: «simplificarlas a las 4 flechitas»): arriba Festejo, derecha Saludo,
// abajo Derrota e izquierda Baile, con hasta cuatro movimientos en cada una según el carácter del personaje (acciones.ts).
// Lo demás (transformarse, poderes, pelea y habilidades) va al centro, en «Poderes». Solo datos: el dibujo está en RuedaGestos.tsx.
import { claveClip } from "../../content/claveClip";
import { accionesDe, FLECHAS_ACCION, type Flecha, type SetRueda } from "../../personajes/integracion";

export type Categoria = "baile" | "festejo" | "saludo" | "derrota" | "poderes";
/** Tipo de ícono de un movimiento (RuedaGestos.tsx IconoTipo). */
export type TipoIcono = "rayo" | "fuego" | "vuelo" | "escudo" | "disparo" | "espada" | "magia" | "baile" | "burla" | "reaccion"
  | "golpe" | "patada" | "tecno" | "mente" | "fuerza" | "acrobacia" | "garras" | "festejo" | "poder" | "saludar" | "victoria"
  | "derrota" | "mas";
export interface Opcion { cual: string; txt: string; tipo: TipoIcono }

export const NOMBRE_CATEGORIA: Record<Categoria, string> = { baile: "Baile", festejo: "Festejo", saludo: "Saludo", derrota: "Derrota", poderes: "Poderes" };
export const CATEGORIA_FLECHA: Record<Flecha, Categoria> = { izq: "baile", arr: "festejo", der: "saludo", aba: "derrota" };
/** Los gajos se dibujan izquierda, arriba, derecha, abajo. */
export const FLECHAS_GAJO: readonly Flecha[] = ["izq", "arr", "der", "aba"];
/** Cuatro movimientos en su lugar: el primero arriba, luego derecha, izquierda y abajo. */
export const enCruz = <T,>(l: readonly T[]): T[] => (l.length === 4 ? FLECHAS_GAJO.map(f => l[FLECHAS_ACCION.indexOf(f)]!) : [...l]);

const ICONO_SET: Record<string, TipoIcono> = {
  vuelo: "vuelo", tecno: "tecno", mente: "mente", magia: "magia", fuerza: "fuerza", pelea: "golpe", garras: "garras",
  espada: "espada", pistola: "disparo", dospistolas: "disparo", rifle: "disparo", arco: "disparo", acrobacia: "acrobacia",
  base: "baile", gestos: "festejo", reacciones: "reaccion",
};
/** Ícono de un poder según el tipo de su efecto (poderes.ts). */
const ICONO_EFECTO: Record<string, TipoIcono> = {
  rayo: "rayo", hielo: "rayo", electrico: "rayo", fuego: "fuego", volar: "vuelo", escudo: "escudo", campo: "escudo",
  hechizo: "magia", golpe: "fuerza", onda: "fuerza", disparo: "disparo", velocidad: "vuelo", estirar: "acrobacia",
  telarana: "acrobacia", encoger: "poder", invisible: "poder", hormigas: "poder",
};

/** Ícono de un movimiento de un set: los de pelea y la base tienen su variante (patada, burla). */
function iconoMov(set: string, id: string): TipoIcono {
  if (id === "pelea-golpe2") return "patada";
  if (set === "base" && /burla/.test(id)) return "burla";
  return ICONO_SET[set] ?? "poder";
}

export interface RuedaArmada {
  /** Los cuatro del círculo, ya sin los vacíos; «poderes» va aparte, al centro. */
  principal: Categoria[];
  opciones: Record<Categoria, Opcion[]>;
}
const GESTO = { festejo: "victoria", saludo: "saludar", derrota: "derrota", especial: "especial" } as const;

/** Arma el círculo de un personaje: sus poderes ({id, nombre, tipo de efecto}), sus sets de movimientos y su id (por su carácter). */
export function armarRueda(poderes: { id: string; nombre: string; tipo?: string; recurso?: string }[], sets: SetRueda[], gestos?: Partial<Record<"saludar" | "victoria" | "derrota" | "especial", string | null>>, personaje = ""): RuedaArmada {
  const op: Record<Categoria, Opcion[]> = { baile: [], festejo: [], saludo: [], derrota: [], poderes: [] };
  const movs = sets.flatMap(s => s.movs.map(m => ({ ...m, set: s.set }))), deId = new Map(movs.map(m => [m.id, m]));
  const recurso = (g: keyof typeof GESTO) => gestos ? gestos[GESTO[g]] ?? null : undefined;
  const acciones = accionesDe(personaje, movs, { festejo: recurso("festejo"), saludo: recurso("saludo"), derrota: recurso("derrota"), especial: recurso("especial") });
  const vistos = new Set<string>(), clave = (r: string | null | undefined, si: string) => (r ? claveClip(r) : si);
  for (const f of FLECHAS_GAJO) for (const a of acciones[f]) {
    const m = a.id ? deId.get(a.id)! : null;
    op[CATEGORIA_FLECHA[f]].push(m ? { cual: "mov:" + m.id, txt: m.nombre, tipo: iconoMov(m.set, m.id) } : { cual: GESTO[a.g!], txt: a.nombre, tipo: a.g === "especial" ? "poder" : GESTO[a.g!] as TipoIcono });
    vistos.add(m ? clave(m.recurso, m.id) : clave(recurso(a.g!), a.g!));
  }
  // El resto, sin repetir el mismo clip con otro nombre.
  const agregar = (o: Opcion, r: string | null | undefined, id: string) => { const k = clave(r, id); if (r === null || vistos.has(k)) return; vistos.add(k); op.poderes.push(o); };
  for (const p of poderes) agregar({ cual: "poder:" + p.id, txt: p.nombre, tipo: ICONO_EFECTO[p.tipo ?? ""] ?? "poder" }, p.recurso, "poder:" + p.id);
  agregar({ cual: "especial", txt: "Especial", tipo: "poder" }, recurso("especial"), "especial");
  for (const m of movs) agregar({ cual: "mov:" + m.id, txt: m.nombre, tipo: iconoMov(m.set, m.id) }, m.recurso, m.id);
  return { principal: FLECHAS_GAJO.map(f => CATEGORIA_FLECHA[f]).filter(c => op[c].length > 0), opciones: op };
}

/** Una página de una categoría: hasta 8; si hay más, 7 y «Más» (que pasa a la siguiente y al final vuelve a la primera). */
export function pagina(lista: Opcion[], n: number): Opcion[] {
  if (lista.length <= 8) return lista;
  const paginas = Math.ceil(lista.length / 7), i = ((n % paginas) + paginas) % paginas;
  return [...lista.slice(i * 7, i * 7 + 7), { cual: "mas", txt: "Más", tipo: "mas" }];
}
