// ALVacío (Elías, 27 nov 2026): el cuarto libre se vuelve minijuego. Al iniciar se quitan las paredes y queda una
// plataforma en lo alto de un edificio; los personajes se empujan y se golpean para tirarse. Gana la ronda el último en
// pie (o el último equipo); la plataforma se encoge con el tiempo para que ninguna ronda se alargue.
// Lógica pura (sin DOM ni 3D): el cuerpo de cada personaje lo mueve cuarto.ts; aquí van rondas, quién cayó, puntos y podio.

/** equipos: dos bandos (hasta 4 contra 4). parejas: de dos en dos (hasta cuatro parejas). */
export type Modalidad = "solos" | "equipos" | "parejas";
export type Bando = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface ConfigPlataforma {
  rondas: number;
  /** Radio al empezar la ronda y radio mínimo. */
  radio: number; radioMin: number;
  /** Desde qué segundo se encoge y en qué segundo llega al mínimo. */
  encogeDesde: number; encogeHasta: number;
  /** Un golpe recibido hasta estos ms antes de caer cuenta como «te tiró». */
  creditoMs: number;
  /** Puntos: por ganar la ronda (cada miembro del equipo ganador) y por cada rival que tiras. */
  ptsRonda: number; ptsTirar: number;
  /** Pausa entre rondas (ms). */
  pausaMs: number;
}

export const CONFIG_PLATAFORMA: ConfigPlataforma = {
  rondas: 3, radio: 7.5, radioMin: 2.4, encogeDesde: 20, encogeHasta: 60,
  creditoMs: 3000, ptsRonda: 3, ptsTirar: 1, pausaMs: 3500,
};

export interface PartidaPlataforma {
  cfg: ConfigPlataforma;
  modalidad: Modalidad;
  ids: string[];
  /** Bando de cada quien; en solos, todos 0. */
  equipo: Record<string, Bando>;
  puntos: Record<string, number>;
  ronda: number;
  fase: "ronda" | "pausa" | "fin";
  vivos: Set<string>;
  /** ms en que empezó la ronda o la pausa (reloj de la TV). */
  desde: number;
  golpes: Record<string, { de: string; t: number }>;
}

export type EventoPlataforma =
  | { tipo: "ronda"; n: number }
  | { tipo: "fuera"; id: string; por: string | null }
  | { tipo: "ganaRonda"; ids: string[]; equipo: Bando | null }
  | { tipo: "fin"; ranking: { id: string; lugar: number; puntos: number }[] };

/** Cuántos bandos hay con esa gente. */
export const bandos = (m: Modalidad, cuantos: number): number => (m === "parejas" ? Math.max(2, Math.min(7, Math.ceil(cuantos / 2))) : m === "equipos" ? 2 : 1);
/** Reparte parejo: primero a quien eligió bando (si cabe), luego al que tenga menos gente. */
export function repartir(ids: readonly string[], m: Modalidad, pedidos: Readonly<Record<string, number>> = {}): Record<string, Bando> {
  const n = bandos(m, ids.length), cupo = Math.ceil(ids.length / n), van = Array<number>(n).fill(0), r: Record<string, Bando> = {};
  if (n > 1) for (const id of ids) { const b = pedidos[id]; if (b !== undefined && b >= 0 && b < n && van[b]! < cupo) { r[id] = b as Bando; van[b]!++; } }
  for (const id of ids) if (r[id] === undefined) { const b = van.indexOf(Math.min(...van)); r[id] = b as Bando; van[b]!++; }
  return r;
}
/** Arma la partida con quienes están (2 a 14). */
export function crearPlataforma(ids: readonly string[], modalidad: Modalidad, t: number, cfg: Partial<ConfigPlataforma> = {}, pedidos: Readonly<Record<string, number>> = {}): PartidaPlataforma | null {
  const lista = [...new Set(ids)].slice(0, 14);
  if (lista.length < 2) return null;
  const puntos: Record<string, number> = {};
  lista.forEach(id => { puntos[id] = 0; });
  return { cfg: { ...CONFIG_PLATAFORMA, ...cfg }, modalidad, ids: lista, equipo: repartir(lista, modalidad, pedidos), puntos, ronda: 0, fase: "pausa", vivos: new Set(), desde: t, golpes: {} };
}
export const porBandos = (p: Pick<PartidaPlataforma, "modalidad">) => p.modalidad !== "solos";

/** Empieza la siguiente ronda: todos vivos. */
export function iniciarRonda(p: PartidaPlataforma, t: number): EventoPlataforma[] {
  p.ronda += 1; p.fase = "ronda"; p.desde = t; p.vivos = new Set(p.ids); p.golpes = {};
  return [{ tipo: "ronda", n: p.ronda }];
}

/** Cuánto lleva encogida: 0 al empezar a encogerse, 1 al llegar al mínimo; negativo mientras está completa. */
export function avanceEn(p: PartidaPlataforma, t: number): number {
  const c = p.cfg, s = p.fase === "ronda" ? (t - p.desde) / 1000 : -1e9;
  return Math.min(1, (s - c.encogeDesde) / (c.encogeHasta - c.encogeDesde));
}
/** Radio de la plataforma en el ms t (se encoge entre encogeDesde y encogeHasta). */
export function radioEn(p: PartidaPlataforma, t: number): number {
  const c = p.cfg, k = Math.max(0, Math.min(1, avanceEn(p, t)));
  return c.radio - (c.radio - c.radioMin) * k;
}

/** Alguien le pegó a alguien (de cuarto.ts): queda anotado por si cae pronto. */
export function anotarGolpe(p: PartidaPlataforma, de: string, a: string, t: number) {
  if (p.fase === "ronda" && p.vivos.has(a) && p.ids.includes(de)) p.golpes[a] = { de, t };
}

/** Cayó de la plataforma. Da el punto a quien lo tiró (si fue rival) y revisa si la ronda terminó. */
export function alCaer(p: PartidaPlataforma, id: string, t: number): EventoPlataforma[] {
  if (p.fase !== "ronda" || !p.vivos.has(id)) return [];
  p.vivos.delete(id);
  const g = p.golpes[id];
  const por = g && t - g.t <= p.cfg.creditoMs && g.de !== id && !(porBandos(p) && p.equipo[g.de] === p.equipo[id]) ? g.de : null;
  if (por) p.puntos[por] = (p.puntos[por] ?? 0) + p.cfg.ptsTirar;
  return [{ tipo: "fuera", id, por }, ...revisar(p, t)];
}

/** ¿Terminó la ronda? (queda uno o un solo equipo; o no queda nadie). */
function revisar(p: PartidaPlataforma, t: number): EventoPlataforma[] {
  const vivos = [...p.vivos];
  const equipos = new Set(vivos.map(id => p.equipo[id]));
  const termina = porBandos(p) ? equipos.size <= 1 : vivos.length <= 1;
  if (!termina) return [];
  p.fase = "pausa"; p.desde = t;
  if (!vivos.length) return [{ tipo: "ganaRonda", ids: [], equipo: null }];
  const eq = porBandos(p) ? p.equipo[vivos[0]!]! : null;
  const ganan = eq === null ? vivos : p.ids.filter(id => p.equipo[id] === eq);
  ganan.forEach(id => { p.puntos[id] = (p.puntos[id] ?? 0) + p.cfg.ptsRonda; });
  return [{ tipo: "ganaRonda", ids: ganan, equipo: eq }];
}

/** Quien se va a media ronda cuenta como fuera (sin punto para nadie). */
export function salioDePartida(p: PartidaPlataforma, id: string, t: number): EventoPlataforma[] {
  if (p.fase !== "ronda" || !p.vivos.has(id)) return [];
  p.vivos.delete(id); delete p.golpes[id];
  return revisar(p, t);
}

/** Después de la pausa: siguiente ronda o fin con el podio. */
export function avanzarPlataforma(p: PartidaPlataforma, t: number): EventoPlataforma[] {
  if (p.fase !== "pausa" || t - p.desde < (p.ronda ? p.cfg.pausaMs : 0)) return [];
  if (p.ronda >= p.cfg.rondas) { p.fase = "fin"; return [{ tipo: "fin", ranking: rankingPlataforma(p) }]; }
  return iniciarRonda(p, t);
}

/** Podio por puntos; empates comparten lugar (1, 1, 3...). */
export function rankingPlataforma(p: PartidaPlataforma): { id: string; lugar: number; puntos: number }[] {
  const orden = [...p.ids].sort((a, b) => (p.puntos[b] ?? 0) - (p.puntos[a] ?? 0));
  return orden.map((id, i) => {
    const pts = p.puntos[id] ?? 0;
    const lugar = orden.findIndex(o => (p.puntos[o] ?? 0) === pts) + 1;
    return { id, lugar: i === 0 ? 1 : lugar, puntos: pts };
  });
}

/** Cuánto crece el escenario según lo anchos que sean los que juegan (sus radios): 1 con minifiguras, hasta 1.6 con gigantes. */
export function tallaDeEscenario(radios: readonly number[]): number {
  const ocupan = radios.reduce((s, r) => s + r * r, 0);
  return Math.max(1, Math.min(1.6, Math.sqrt(ocupan / 2.9)));
}
