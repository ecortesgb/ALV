// Botín de la Arena 2: cartuchos, rareza, cofres por tipo, suministros, bóveda, mochila y armas de héroe con dueño.
// Reglas puras; lo que se ve está en tools/personajes/minijuegos/arena-botin.js.
import { REGLAS, ritmo } from "../../content/arenaReglas";
import { ARMAS, LISTA_ARMAS, cabeOtra, esExtra, guarda, manoVacia, quitaArma, rayoMapa, sueltaArma, suelo, BATARANG, PYM, type Arena, type ArmaId, type Jugador, type V3 } from "./arena";
import { esHeroe, HEROE, type HeroeId } from "./arena-heroe";
import { MEDIO } from "./arena-mapa";

export const CON_CARTUCHO = ["pistola", "escopeta", "fusil", "precision"] as const;
export type ConCartucho = (typeof CON_CARTUCHO)[number];
/** Cargadores de reserva que caben por tipo. */
export const TOPE_CARGADORES = 5;
export const RAREZAS = [{ nombre: "Común", color: "#b8c2cc", dano: 1 }, { nombre: "Rara", color: "#4aa3ff", dano: 1.07 }, { nombre: "Épica", color: "#b45cff", dano: 1.13 }, { nombre: "Legendaria", color: "#ffb020", dano: 1.2 }] as const;
/** Milisegundos de partida en que baja cada suministro y lo que tarda en poder abrirse. */
export const SUMINISTROS = { en: [120_000, 240_000], baja: 9000 } as const;
export const BOVEDA = { segundos: 12, alcance: 3 } as const;
/** Lo que se le puede pedir a la mochila. Objetos: índice en LISTA_ARMAS, 90 el botiquín, 91 a 94 cartuchos. */
export const HACE = { usar: 0, tirar: 1, rapido: 2 } as const;
export const BOTIQUIN = 90, CARTUCHOS = 91;
export interface Paquete extends V3 { id: number; balas: Partial<Record<ConCartucho, number>>; /** Curación que trae (lo sueltan las cosas rotas). */ cura?: number }

export const conCartucho = (a: string): a is ConCartucho => (CON_CARTUCHO as readonly string[]).includes(a);
/** El disparo propio (rayos, telaraña) no gasta cartuchos: solo las armas de verdad. */
export const gasta = (e: Pick<Arena, "reglas">, j: Pick<Jugador, "propio">, a: ArmaId): a is ConCartucho => e.reglas.municion === "cartuchos" && conCartucho(a) && !(a === "pistola" && j.propio);
export const quedan = (e: Pick<Arena, "reglas">, j: Jugador, a: ArmaId) => j.balas[a] > 0 || (conCartucho(a) && (!gasta(e, j, a) || j.reserva[a] > 0));
export const suma = (j: Jugador, a: ConCartucho, n: number) => { j.reserva[a] = Math.min(ARMAS[a].cargador * TOPE_CARGADORES, j.reserva[a] + n); };
export function recarga(e: Arena, j: Jugador) {
  const a = j.arma, falta = ARMAS[a].cargador - j.balas[a];
  if (!gasta(e, j, a)) { j.balas[a] = ARMAS[a].cargador; return; }
  const n = Math.min(falta, j.reserva[a]); j.balas[a] += n; j.reserva[a] -= n;
}

export const esSuyo = (j: Pick<Jugador, "personaje">, a: ArmaId) => esHeroe(a) && HEROE[a].dueno.includes(j.personaje);
export const tiene = (j: Jugador, a: ArmaId) => j.armas.includes(a) || j.guardadas.includes(a);
/** El dueño la trae desde que empieza (salvo en «solo poderes»). */
export function deEntrada(e: Pick<Arena, "reglas">, j: Jugador) {
  if (e.reglas.pelea === "poderes") return;
  for (const h of Object.keys(HEROE) as HeroeId[]) if (HEROE[h].dueno.includes(j.personaje)) { j.armas.push(h); j.balas[h] = HEROE[h].usos; }
}

// ---------- Cofres ----------
const uno = <T,>(e: Arena, l: readonly T[]) => l[Math.floor(e.azar() * l.length)]!;
const HEROES = Object.keys(HEROE) as HeroeId[];
/** Cada cofre con su tipo: uno de cada cuatro es especial y el último a ras de piso es la bóveda. */
export function tiposDeCofre(e: Arena) {
  let boveda = -1; e.cofres.forEach((c, i) => { if (c.y === 0) boveda = i; });
  e.cofres.forEach((c, i) => {
    c.tipo = i === boveda ? "boveda" : i % 4 === 3 ? "especial" : "basico";
    c.rareza = c.tipo === "boveda" ? 3 : c.tipo === "especial" ? 1 + Math.floor(e.azar() * 2) : 0;
    if (c.tipo === "boveda") c.cerrado = true;
  });
}

export function abreCofre(e: Arena, j: Jugador, i: number) {
  const c = e.cofres[i]!, tipo = c.tipo ?? "basico", rareza = c.rareza ?? 0, gordo = tipo === "suministros" || tipo === "boveda"; c.abierto = true; c.cerrado = false;
  // En «solo poderes» las cajas no dan armas de fuego ni accesorios: escudo o botiquín.
  const sinFuego = e.reglas.pelea === "poderes"; let guardada = false;
  if (!sinFuego) {
    const antes = j.arma, vacio = manoVacia(j), nueva = !tiene(j, c.arma);
    j.rareza[c.arma] = Math.max(j.rareza[c.arma] ?? 0, rareza);
    if (nueva) { guarda(j, c.arma); if (vacio || !j.armas.includes(antes)) { j.quiere = null; j.arma = c.arma; j.recargaHasta = 0; j.tiroDesde = e.t + 300; } else guardada = true; }
    j.balas[c.arma] = ARMAS[c.arma].cargador;
    if (conCartucho(c.arma)) suma(j, c.arma, ARMAS[c.arma].cargador * (gordo ? 4 : tipo === "especial" ? 2 : 1));
    for (const a of gordo ? CON_CARTUCHO : (["pistola"] as const)) suma(j, a, ARMAS[a].cargador * (gordo ? 2 : 1));
  }
  const x = sinFuego ? (c.extra === "botiquin" || c.extra === "batarang" ? "botiquin" : "escudo") : c.extra, extra = esExtra(x) && (j.prota === "garras" || (!j.armas.includes(x) && !cabeOtra(j))) ? "escudo" : x; // sin lugar para el accesorio, le toca escudo
  if (extra === "botiquin") j.botiquines = Math.min(3, j.botiquines + 1); else if (extra === "escudo") j.escudo = Math.min(100, j.escudo + 50); else { const d = extra === "pym" ? PYM : BATARANG; guarda(j, extra); j.balas[extra] = Math.min(d.tope, j.balas[extra] + d.trae); }
  if (gordo) { j.escudo = 100; j.botiquines = Math.min(3, j.botiquines + (tipo === "boveda" ? 2 : 1)); }
  // El objeto de héroe queda a un lado, en su caja: se toma aparte y no cambia lo que trae en la mano.
  if (!sinFuego && (gordo || (tipo === "especial" && e.azar() < 0.35))) e.sueltas.push({ id: ++e.cuenta, x: c.x + 1.3, y: c.y, z: c.z, arma: uno(e, HEROES), usos: 0, caja: true });
  e.eventos.push({ k: "cofre", j: j.id, i, arma: c.arma, extra, ...(guardada && { g: true as const }) });
}

// ---------- Suministros, bóveda y cartuchos en el piso ----------
/** Un lugar a cielo abierto cerca de (x0, z0). */
export function lugarAbierto(e: Arena, x0: number, z0: number, r: number): { x: number; z: number } | null {
  const M = MEDIO - 4;
  for (let i = 0; i < 60; i++) {
    const a = e.azar() * Math.PI * 2, l = (r + i * 0.3) * Math.sqrt(e.azar()), x = x0 + Math.cos(a) * l, z = z0 + Math.sin(a) * l; if (Math.abs(x) > M || Math.abs(z) > M) continue;
    if ([[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([dx, dz]) => rayoMapa({ x: x + dx!, y: 60, z: z + dz! }, { x: 0, y: -1, z: 0 }, 61) < 59.9)) continue;
    return { x, z };
  }
  return null;
}

/** Al caer, deja sus cartuchos: lo que traía de reserva y en los cargadores. */
export function sueltaCartuchos(e: Arena, j: Jugador) {
  if (e.reglas.municion !== "cartuchos" || e.reglas.pelea === "poderes") return;
  const balas: Paquete["balas"] = {};
  for (const a of CON_CARTUCHO) { const n = j.reserva[a] + (tiene(j, a) && !(a === "pistola" && j.propio) ? j.balas[a] : 0); if (n > 0) balas[a] = n; j.reserva[a] = 0; }
  if (Object.keys(balas).length) e.paquetes.push({ id: ++e.cuenta, x: j.x, y: suelo(j.x, j.z, j.y), z: j.z, balas });
}

export function pasoBotin(e: Arena, dt: number) {
  // Suministros: bajan del cielo dentro de la zona y se abren al tocar tierra.
  const cuando = SUMINISTROS.en[e.lanzados];
  if (cuando !== undefined && e.t - e.desde >= cuando * ritmo(e.reglas) / ritmo(REGLAS)) {
    e.lanzados++; const l = lugarAbierto(e, e.zona.x, e.zona.z, Math.max(4, e.zona.r * 0.6));
    if (l) { e.cofres.push({ x: l.x, y: 0, z: l.z, arma: uno(e, ["fusil", "escopeta", "precision"] as const), extra: "escudo", abierto: false, tipo: "suministros", rareza: e.azar() < 0.5 ? 2 : 3, cerrado: true, listo: e.t + SUMINISTROS.baja }); e.eventos.push({ k: "aviso", que: "suministros" }); }
  }
  for (const c of e.cofres) if (c.listo && e.t >= c.listo) { c.cerrado = false; c.listo = 0; }
  // Bóveda: se abre quedándose cerca; dos del mismo equipo, en la mitad.
  const i = e.cofres.findIndex(c => c.tipo === "boveda" && !c.abierto);
  if (i >= 0) {
    const c = e.cofres[i]!, b = e.boveda, cerca = e.jugadores.filter(j => j.vivo && !j.noq && !j.cae && j.listo && Math.hypot(c.x - j.x, c.z - j.z) < BOVEDA.alcance && Math.abs(c.y - j.y) < 1.6);
    const de = cerca.find(j => j.equipo === b.equipo) ?? cerca[0];
    if (!de) b.k = Math.max(0, b.k - dt / BOVEDA.segundos);
    else {
      if (de.equipo !== b.equipo) Object.assign(b, { equipo: de.equipo, k: 0 });
      b.k += dt * Math.min(2, cerca.filter(j => j.equipo === de.equipo).length) / (e.reglas.duracion === "corta" ? BOVEDA.segundos * 2 / 3 : BOVEDA.segundos);
      if (b.k >= 1) { b.k = 0; abreCofre(e, de, i); e.eventos.push({ k: "aviso", que: "boveda", j: de.id }); }
    }
  }
  // Cartuchos: se toman al pasar encima.
  for (let k = e.paquetes.length - 1; k >= 0; k--) {
    const p = e.paquetes[k]!, j = e.jugadores.find(o => o.vivo && !o.noq && !o.cae && Math.hypot(p.x - o.x, p.z - o.z) < 1.6 && Math.abs(p.y - o.y) < 1.6);
    if (!j || (p.cura && j.vida >= j.vidaMax && !Object.keys(p.balas).length)) continue;
    if (p.cura) j.vida = Math.min(j.vidaMax, j.vida + p.cura);
    for (const [a, n] of Object.entries(p.balas) as [ConCartucho, number][]) suma(j, a, n);
    e.paquetes.splice(k, 1); e.eventos.push({ k: "cartuchos", j: j.id });
  }
}

// ---------- Mochila ----------
/** `pide` = acción × 100 + objeto. */
export function usaMochila(e: Arena, j: Jugador, pide: number) {
  const hace = Math.floor(pide / 100), obj = pide % 100, alLado = () => ({ x: j.x + Math.sin(j.e.yaw) * 3, z: j.z + Math.cos(j.e.yaw) * 3 });
  if (obj === BOTIQUIN) { if (hace === HACE.tirar && j.botiquines > 0) j.botiquines--; return; } // usarlo va por `cura`
  if (obj >= CARTUCHOS) {
    const a = CON_CARTUCHO[obj - CARTUCHOS]; if (hace !== HACE.tirar || !a || j.reserva[a] <= 0) return;
    const l = alLado(); e.paquetes.push({ id: ++e.cuenta, ...l, y: suelo(l.x, l.z, j.y), balas: { [a]: j.reserva[a] } }); j.reserva[a] = 0; return;
  }
  const a = LISTA_ARMAS[obj]; if (!a || !tiene(j, a)) return;
  const enMano = j.armas.includes(a);
  if (hace === HACE.tirar) {
    if (a === "pistola" || esSuyo(j, a) || j.fuera) return;
    if (!esExtra(a) && j.balas[a] > 0) sueltaArma(e, j, a, alLado());
    quitaArma(j, a); return;
  }
  if (hace === HACE.rapido && enMano) { if (a === "pistola") return; quitaArma(j, a); j.guardadas.push(a); return; }
  if (!enMano) { j.guardadas = j.guardadas.filter(x => x !== a); guarda(j, a); }
  if (hace === HACE.usar) j.quiere = a;
}
