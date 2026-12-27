// Lo común de las modalidades con marcador (al mejor de 3 y torneo): armar la serie, abrir el juego que sigue, decir por
// qué no se puede y leer quién ganó un reto con cosas.
import { abrirJuego } from "../../app/marco";
import { destinoPedido, leerItem, pedirJuego, type Pedido, type Relleno } from "../../app/pedidoJuego";
import { ir } from "../../app/rutas";
import { nuevaSerie, ponerSerie, serieDe } from "../../app/serie";
import { miniDe, urlSolo, type IdMini } from "../../content/party";
import { nivelValido } from "../../content/rivales";
import type { Fiesta } from "../../engine/fiestaVivo";
import { personajeDeFigura } from "../../personajes/integracion";
import { borrarRegreso } from "../../personajes/minijuegos/regresoTablero";
import { claveFiesta, genteDelLobby, recuperarFiesta } from "../fiesta-vivo/persistencia";
import { conRivales, itemConCpu } from "../formas/rapido";
import { tarjetaDe, type Tarjeta } from "../mando/catalogoMando";

export const partidaDeSerie = (salaId: string) => `serie-${salaId}`;
export const nombreItem = (x: string) => { const p = leerItem(x); return (p && tarjetaDe(p)?.nombre) || x; };

/** La ficha de lo escogido; un torneo junta lo que piden todos sus juegos. */
export function fichaDe(p: Pedido): Tarjeta {
  if (p.modo !== "torneo") return { ...tarjetaDe(p)!, p };
  const l = p.lista!.map(x => tarjetaDe(leerItem(x)!)!);
  return { ...l[0]!, p, nombre: `Torneo de ${l.length} juegos`, arte: "party/copa.webp", texto: l.map(x => x.nombre).join(" · "), min: Math.max(...l.map(x => x.min)), max: Math.min(...l.map(x => x.max)), pares: l.some(x => x.pares) };
}
/** Si faltan jugadores y el CPU sirve, el pedido lleva cuántos. Un minijuego los pide en su propia pantalla. */
export function completar(p: Pedido, n: number): Pedido {
  if (p.gente || p.modo === "handicap" || (p.tipo === "mini" && p.modo !== "torneo")) return p;
  const tot = conRivales(fichaDe(p), n, p.modo);
  return tot ? { ...p, gente: { como: "cpu", n: Math.min(13, tot - 1), ajustar: true } } : p;
}

/** Quita el reto que quedó guardado: si no, su podio viejo contaría para la serie. Los nombres y premios se quedan. */
export function olvidarReto(codigo: string) {
  try {
    const k = claveFiesta(codigo), x = sessionStorage.getItem(k);
    if (x) sessionStorage.setItem(k, JSON.stringify({ ...recuperarFiesta(x), f: null }));
  } catch { /* sin almacenamiento */ }
}

/** Por qué no se puede llevar ese marcador con la gente de la sala, o null. */
export function motivoSerie(p: Pedido, gente: { id: string; bot?: boolean }[], yo: string, local: boolean): string | null {
  if (!p.modo || p.modo === "parejas" || p.modo === "equipos") return null;
  const items = p.lista ?? [`${p.tipo}:${p.id}`];
  if (gente.some(m => m.bot) && !items.every(itemConCpu)) return "El CPU no puede con los retos ni con los juegos que se actúan o se dicen en voz alta.";
  if (p.modo !== "mejor3" && local && items.some(x => x.startsWith("mini:")) && gente.some(m => !m.bot && m.id !== yo))
    return "En un solo celular los minijuegos son contra el CPU. Quita a los demás o a los minijuegos.";
  return null;
}

/** Empieza el marcador que pide el pedido (o borra el que hubiera). El «mejor de 3» de un minijuego lo lleva el minijuego. */
export function armarSerie(sala: { id: string; codigo: string }, p: Pedido, ventajas: { id: string; nombre: string; puntos: number }[] = []) {
  olvidarReto(sala.codigo);
  try { borrarRegreso(localStorage, partidaDeSerie(sala.id)); } catch { /* sin almacenamiento */ }
  ponerSerie(p.modo === "torneo" && p.lista ? nuevaSerie(sala.id, "torneo", p.lista)
    : p.modo === "handicap" ? nuevaSerie(sala.id, "handicap", [`${p.tipo}:${p.id}`], ventajas)
    : p.modo === "mejor3" && p.tipo !== "mini" ? nuevaSerie(sala.id, "mejor3", [`${p.tipo}:${p.id}`]) : null);
}

const nivelSolo = () => { try { const n = localStorage.getItem("alv-solo-nivel"); return nivelValido(n) ? n : "normal"; } catch { return "normal"; } };

/** Abre el juego de la serie que toca. En un solo celular, el minijuego va directo contra los CPU de la sala. */
export function abrirDeSerie(o: { sala: { id: string; codigo: string }; local: boolean; item: string; miembros: { id: string; bot?: boolean; figura?: unknown }[]; yo: string; nombre: string; gente?: Relleno; ya?: boolean }) {
  const p = leerItem(o.item);
  if (!p) return;
  if (p.tipo === "reto") olvidarReto(o.sala.codigo);
  if (p.tipo === "mini" && o.local) {
    const s = serieDe(o.sala.id);
    if (!s || !miniDe(p.id)) return;
    abrirJuego(urlSolo({ juego: p.id as IdMini, ambiente: "azar", clima: "azar", nivel: nivelSolo(), cpu: o.miembros.filter(m => m.bot).length,
      tablero: { partida: partidaDeSerie(o.sala.id), ronda: s.hechas.length + 1, codigo: o.sala.codigo } },
      new URL(import.meta.env.BASE_URL, location.href).href, o.nombre, personajeDeFigura(o.miembros.find(m => m.id === o.yo)?.figura)));
    return;
  }
  pedirJuego(o.sala.codigo, { ...p, ...(o.gente ? { gente: o.gente } : {}) }, o.ya);
  ir(destinoPedido(p), o.sala.codigo);
}

/** Quién quedó en qué lugar en un reto ya terminado (mismos puntos, mismo lugar). */
export function lugaresDeReto(f: Fiesta, miembros: { id: string; nombre: string }[]): { id: string; nombre: string; lugar: number }[] {
  const gente = genteDelLobby(miembros), pts = (id: string) => f.puntos[id] ?? 0;
  return f.jugadores.flatMap(j => {
    const m = gente.find(g => g.nombre === j.nombre);
    return m ? [{ id: m.id, nombre: m.nombre, lugar: 1 + f.jugadores.filter(o => pts(o.id) > pts(j.id)).length }] : [];
  });
}
