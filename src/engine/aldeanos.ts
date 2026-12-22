// Aldeanos: versión de Hombre lobo / Mafia con asesinos. Motor propio que se apoya en la maquinaria de El impostor
// (papeles en la mesa, votación con «Nadie», castigos al final) pero con su propia mecánica de rondas:
// cada ronda es una NOCHE (todos tocan algo y los asesinos matan), un DÍA (discusión y votación) o un DISPARO
// (el pistolero que murió se lleva a alguien). Todo sale de la semilla y de las acciones: se reconstruye igual.
//
// Este archivo solo usa los valores de partida.ts dentro de funciones (hay un ciclo de importación): nada se
// evalúa al cargar el módulo.
import { crearAzar } from "./azar";
import { SALTAR_VOTO, azarDeRonda, castigosPara, empateDeVotos, ids, votantesDe, vivos, type CastigoNave, type Contenido, type EstadoPartida, type Mecanica, type Preparacion, type Puntuacion } from "./partida";
import type { OpcionesAldeanos } from "./types";

export type RolAldeano = "asesino" | "aldeano" | "detective" | "suertudo" | "doctor" | "pistolero" | "paramedico";
export type TipoRondaAldeanos = "noche" | "dia" | "disparo";
export type EtapaAldeanos = "papeles" | "noche" | "discusion" | "votar" | "disparo";

/** Lo público de la ronda (va en `seleccion`). `despues`: tras un disparo, lo que tocaba. */
export interface SeleccionAldeanos { tipo: TipoRondaAldeanos; noche: number; tirador?: string; despues?: "dia" | "noche" }

/** Lo privado de cada quien (va en `privado[jugador]`; solo lo ve él). */
export interface PrivadoAldeano {
  rol: RolAldeano;
  /** Asesinos: los otros asesinos. */
  companeros?: string[];
  /** Detective: a quiénes ha investigado y qué salió. */
  investigados?: { id: string; asesino: boolean }[];
  /** Doctor: a quién protegió la noche anterior (esta noche no puede repetir). */
  ultimo?: string;
  /** Suertudo y paramédico: ya gastaron su única salvada. */
  usado?: boolean;
}

export const OPCIONES_ALDEANOS: OpcionesAldeanos = { revelar: true, votos: "visibles", castigo: true, especiales: true };
export const opcionesAldeanos = (e: Pick<EstadoPartida, "cfg">): OpcionesAldeanos => ({ ...OPCIONES_ALDEANOS, ...e.cfg.aldeanos });
export const conAldeanos = (e: Pick<EstadoPartida, "motor">) => e.motor === "aldeanos";

/** Orden en que se muestran los papeles en juego. */
const ORDEN_ROLES: RolAldeano[] = ["asesino", "aldeano", "detective", "suertudo", "doctor", "pistolero", "paramedico"];

const privadoDe = (e: EstadoPartida, j: string) => e.privado[j] as PrivadoAldeano | undefined;
export const rolAldeano = (e: EstadoPartida, j: string): RolAldeano | undefined => privadoDe(e, j)?.rol;
const esAsesino = (e: EstadoPartida, j: string) => rolAldeano(e, j) === "asesino";
const seleccionDe = (e: EstadoPartida): SeleccionAldeanos => (e.seleccion as unknown as SeleccionAldeanos | undefined) ?? { tipo: "noche", noche: 1 };
const objetivoDe = (e: EstadoPartida, j: string) => (e.respuestas[j] as { objetivo?: unknown } | undefined)?.objetivo;

/** Cuántos asesinos y qué papeles especiales hay con `n` jugadores (con `especiales: false`, solo asesinos y aldeanos). */
export function repartoPapeles(n: number, especiales = true): { asesinos: number; especiales: RolAldeano[] } {
  const asesinos = n <= 6 ? 1 : n <= 12 ? 2 : 3;
  if (!especiales) return { asesinos, especiales: [] };
  const lista: RolAldeano[] = ["detective", "suertudo"];
  if (n >= 7) lista.push("doctor");
  if (n >= 10) lista.push("pistolero");
  if (n >= 13) lista.push("paramedico");
  return { asesinos, especiales: lista };
}

/** En qué etapa va la partida: la que ven la TV y los celulares. */
export function etapaAldeanos(e: EstadoPartida): EtapaAldeanos {
  if (e.naveEtapa === "papeles") return "papeles";
  if (e.naveEtapa === "discusion") return "discusion";
  const t = seleccionDe(e).tipo;
  return t === "noche" ? "noche" : t === "dia" ? "votar" : "disparo";
}

/** Quién gana con estos eliminados, o null si sigue. Si se acaban las rondas, ganan los asesinos. */
function finDe(e: EstadoPartida, eliminados: string[]): "pueblo" | "asesinos" | null {
  const siguen = ids(e).filter(j => !eliminados.includes(j));
  const as = siguen.filter(j => esAsesino(e, j)).length;
  if (as === 0) return "pueblo";
  return as >= siguen.length - as || e.ronda >= e.totalRondas ? "asesinos" : null;
}

/** Lo que la ronda que empieza (la siguiente a la revelada) trae: noche, día o disparo. */
function seleccionSiguiente(e: EstadoPartida): SeleccionAldeanos {
  const prev = e.seleccion as unknown as SeleccionAldeanos | undefined;
  if (!prev?.tipo) return { tipo: "noche", noche: 1 };
  const rev = (e.revelado ?? {}) as { pistolero?: boolean; muerto?: string | null; eliminado?: string | null };
  if (prev.tipo === "noche") {
    if (rev.pistolero && rev.muerto) return { tipo: "disparo", noche: prev.noche, tirador: rev.muerto, despues: "dia" };
    return { tipo: "dia", noche: prev.noche };
  }
  if (prev.tipo === "dia") {
    if (rev.pistolero && rev.eliminado) return { tipo: "disparo", noche: prev.noche, tirador: rev.eliminado, despues: "noche" };
    return { tipo: "noche", noche: prev.noche + 1 };
  }
  return prev.despues === "dia" ? { tipo: "dia", noche: prev.noche } : { tipo: "noche", noche: prev.noche + 1 };
}

/** Cierre de la partida: premios finales, papeles de todos y castigos al bando que perdió (suma a `puntos`). */
function cierre(e: EstadoPartida, c: Contenido | undefined, fin: "pueblo" | "asesinos", puntos: Record<string, number>) {
  for (const j of ids(e)) {
    if (fin === "asesinos" ? esAsesino(e, j) : !esAsesino(e, j)) puntos[j] = (puntos[j] ?? 0) + (fin === "asesinos" ? 5 : 3);
  }
  const papeles = Object.fromEntries(ids(e).map(j => [j, rolAldeano(e, j) ?? "aldeano"]));
  const perdedores = ids(e).filter(j => esAsesino(e, j) === (fin === "pueblo"));
  const castigos: Record<string, CastigoNave> | undefined = opcionesAldeanos(e).castigo && c ? castigosPara(e, c, perdedores, ["castigo-aldea"]) : undefined;
  return { papeles, ...(castigos ? { castigos } : {}) };
}

export const aldeanos: Mecanica = {
  preparar(e): Preparacion {
    let privado = e.privado;
    if (e.ronda === 1 || Object.keys(privado).length === 0) {
      // Los papeles se reparten UNA vez, con el azar de la semilla.
      const azar = azarDeRonda(e), js = ids(e);
      const { asesinos, especiales } = repartoPapeles(js.length, opcionesAldeanos(e).especiales);
      const mezclados = azar.mezclar(js);
      const malos = mezclados.slice(0, asesinos);
      const roles = new Map<string, RolAldeano>();
      mezclados.forEach((j, i) => roles.set(j, i < asesinos ? "asesino" : especiales[i - asesinos] ?? "aldeano"));
      privado = {};
      for (const j of js) {
        const rol = roles.get(j)!;
        privado[j] = {
          rol,
          ...(rol === "asesino" ? { companeros: malos.filter(x => x !== j) } : {}),
          ...(rol === "detective" ? { investigados: [] } : {}),
          ...(rol === "suertudo" || rol === "paramedico" ? { usado: false } : {}),
        } satisfies PrivadoAldeano;
      }
    }
    const seleccion = seleccionSiguiente(e);
    return { privado, seleccion: seleccion as unknown as Record<string, unknown>, ...(seleccion.tipo === "dia" ? { naveEtapa: "discusion" as const } : {}) };
  },
  quienes(e) {
    if (e.naveEtapa) return [];
    const s = seleccionDe(e);
    return s.tipo === "disparo" ? (s.tirador ? [s.tirador] : []) : votantesDe(e, vivos(e));
  },
  // Segunda vuelta: un empate del día entre personas se vota otra vez, sin los empatados.
  desempate: e => (seleccionDe(e).tipo === "dia" ? empateDeVotos(e, votantesDe(e, vivos(e)), vivos(e)) : null),
  valida(e, j, v) {
    const s = seleccionDe(e), quedan = vivos(e);
    if (s.tipo === "dia") return typeof v === "string" && (v === SALTAR_VOTO || (v !== j && (e.desempate ? e.desempate.candidatos : quedan).includes(v)));
    if (!v || typeof v !== "object") return false;
    const x = v as { objetivo?: unknown; reanimar?: unknown };
    const vivoOtro = typeof x.objetivo === "string" && x.objetivo !== j && quedan.includes(x.objetivo);
    if (s.tipo === "disparo") return vivoOtro;
    const p = privadoDe(e, j);
    switch (p?.rol) {
      case "asesino": return vivoOtro && !esAsesino(e, x.objetivo as string);
      case "doctor": return typeof x.objetivo === "string" && quedan.includes(x.objetivo) && x.objetivo !== p.ultimo;
      case "paramedico": return typeof x.reanimar === "boolean" && (!p.usado || x.reanimar === false);
      case "detective": case "aldeano": case "suertudo": case "pistolero": return vivoOtro;
      default: return false;
    }
  },
  puntuar(e, c): Puntuacion {
    const s = seleccionDe(e), op = opcionesAldeanos(e), quedan = vivos(e);
    const puntos: Record<string, number> = {};

    if (s.tipo === "dia") {
      const votos: Record<string, number> = {};
      let saltos = 0;
      for (const j of quedan) {
        const v = e.respuestas[j] as string | undefined;
        if (v === SALTAR_VOTO) saltos++;
        else if (v) votos[v] = (votos[v] ?? 0) + 1;
      }
      const max = Math.max(0, ...Object.values(votos));
      const masVotados = Object.keys(votos).filter(k => votos[k] === max);
      // Empate entre personas, o «Nadie» con tantos votos o más que el más votado: nadie sale.
      const eliminado = max > 0 && masVotados.length === 1 && max > saltos ? masVotados[0]! : null;
      const eliminados = eliminado ? [...(e.eliminados ?? []), eliminado] : [...(e.eliminados ?? [])];
      const fin = finDe(e, eliminados);
      for (const j of quedan) {
        const voto = e.respuestas[j] as string | undefined;
        if (esAsesino(e, j)) puntos[j] = j !== eliminado ? 1 : 0; // sobrevivir a la votación
        else puntos[j] = voto && esAsesino(e, voto) ? 1 : 0; // votar por un asesino
      }
      const final = fin ? cierre(e, c, fin, puntos) : {};
      const pistolero = !fin && !!eliminado && rolAldeano(e, eliminado) === "pistolero";
      return {
        puntos, eliminados,
        revelado: {
          tipo: "dia", votos, saltos, eliminado, empate: masVotados.length > 1 || (max > 0 && saltos >= max), fin,
          ...(e.desempate ? { desempate: e.desempate } : {}),
          ...(pistolero ? { pistolero: true } : {}),
          ...(eliminado && op.revelar ? { papel: rolAldeano(e, eliminado) } : {}),
          ...final,
        },
      };
    }

    if (s.tipo === "disparo") {
      const o = s.tirador ? objetivoDe(e, s.tirador) : undefined;
      const muerto = typeof o === "string" && quedan.includes(o) ? o : null;
      const eliminados = muerto ? [...(e.eliminados ?? []), muerto] : [...(e.eliminados ?? [])];
      const fin = finDe(e, eliminados);
      const final = fin ? cierre(e, c, fin, puntos) : {};
      return {
        puntos, eliminados,
        revelado: { tipo: "disparo", tirador: s.tirador ?? null, muerto, fin, ...(muerto && op.revelar ? { papel: rolAldeano(e, muerto) } : {}), ...final },
      };
    }

    // Noche. La víctima es la más elegida por los asesinos vivos; si empatan, el azar de la semilla decide.
    const privado: Record<string, unknown> = Object.fromEntries(ids(e).map(j => [j, { ...(e.privado[j] as object) }]));
    const mio = (j: string) => privado[j] as PrivadoAldeano;
    const cuenta: Record<string, number> = {};
    for (const j of quedan) {
      const o = objetivoDe(e, j);
      if (esAsesino(e, j) && typeof o === "string" && quedan.includes(o) && !esAsesino(e, o)) cuenta[o] = (cuenta[o] ?? 0) + 1;
    }
    const max = Math.max(0, ...Object.values(cuenta));
    const empatados = Object.keys(cuenta).filter(k => cuenta[k] === max);
    const victima = empatados.length === 0 ? null : empatados.length === 1 ? empatados[0]! : crearAzar(e.semilla * 977 + e.ronda * 131 + 11).elegir(empatados);
    let salvada = false;
    const quien = (rol: RolAldeano) => quedan.find(j => rolAldeano(e, j) === rol);
    // Doctor: salva si protegió a la víctima. Siempre anota a quién protegió (esta noche no se repite).
    const doctor = quien("doctor");
    if (doctor) {
      const o = objetivoDe(e, doctor);
      if (typeof o === "string") { mio(doctor).ultimo = o; if (o === victima) salvada = true; }
      else delete mio(doctor).ultimo;
    }
    // Paramédico: su única salvada se gasta en cuanto la elige, salve o no.
    const para = quien("paramedico");
    if (para && !mio(para).usado && (e.respuestas[para] as { reanimar?: unknown } | undefined)?.reanimar === true) {
      mio(para).usado = true;
      if (victima) salvada = true;
    }
    // Suertudo: sobrevive una vez (solo se gasta si nadie más lo salvó).
    if (victima && !salvada && rolAldeano(e, victima) === "suertudo" && !mio(victima).usado) { mio(victima).usado = true; salvada = true; }
    const muerto = victima && !salvada ? victima : null;
    // Detective: lo que investigó se queda solo en su privado.
    const detective = quien("detective");
    const inv = detective ? objetivoDe(e, detective) : undefined;
    if (detective && typeof inv === "string") mio(detective).investigados = [...(mio(detective).investigados ?? []), { id: inv, asesino: esAsesino(e, inv) }];
    const eliminados = muerto ? [...(e.eliminados ?? []), muerto] : [...(e.eliminados ?? [])];
    const fin = finDe(e, eliminados);
    const final = fin ? cierre(e, c, fin, puntos) : {};
    const pistolero = !fin && !!muerto && rolAldeano(e, muerto) === "pistolero";
    return {
      puntos, eliminados, privado,
      revelado: {
        tipo: "noche", muerto, fin,
        ...(pistolero ? { pistolero: true } : {}),
        ...(muerto && op.revelar ? { papel: rolAldeano(e, muerto) } : {}),
        ...final,
      },
    };
  },
};

/** Lo público de Aldeanos: cuántos asesinos y qué papeles hay (no quién), en qué etapa va y las reglas. Nunca trae respuestas ni papeles de nadie. */
export interface VistaAldeanos {
  asesinos: number;
  papeles: RolAldeano[];
  eliminados: string[];
  etapa: EtapaAldeanos;
  tipo: TipoRondaAldeanos;
  noche: number;
  tirador?: string;
  opciones: { revelar: boolean; votos: "visibles" | "secretos"; castigo: boolean };
  /** Papeles: quiénes ya vieron el suyo (sin decir cuál). */
  vistos?: string[];
  /** Día votando con votos visibles: quién votó a quién («saltar» = Nadie). */
  votosEnVivo?: Record<string, string>;
}

export function vistaAldeanos(e: EstadoPartida): VistaAldeanos {
  const s = seleccionDe(e), op = opcionesAldeanos(e), etapa = etapaAldeanos(e);
  const roles = Object.values(e.privado).map(p => (p as PrivadoAldeano).rol);
  return {
    asesinos: roles.filter(r => r === "asesino").length,
    papeles: ORDEN_ROLES.filter(r => roles.includes(r)),
    eliminados: [...(e.eliminados ?? [])],
    etapa, tipo: s.tipo, noche: s.noche,
    ...(s.tirador ? { tirador: s.tirador } : {}),
    opciones: { revelar: op.revelar, votos: op.votos, castigo: op.castigo },
    ...(etapa === "papeles" ? { vistos: [...(e.vistos ?? [])] } : {}),
    ...(op.votos === "visibles" && e.fase === "contestando" && etapa === "votar"
      ? { votosEnVivo: Object.fromEntries(Object.entries(e.respuestas).map(([j, v]) => [j, String(v)])) } : {}),
  };
}
