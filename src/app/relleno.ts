// Jugadores para completar la partida (Elías, 25 dic 2026): con nombre y personaje, los lleve el CPU o quien tiene el celular.
import type { FiguraV2 } from "../content/personaje";
import { catalogoParaEscena, trajeAlAzar } from "../personajes/integracion";
import { agregarInvitado, esCpu, leerInvitados, quitarInvitado } from "../servicios/invitados";
import { esLocal, modoLocal, type SalaV } from "../servicios/enlace";
import type { Relleno } from "./pedidoJuego";

export const NOMBRES_CPU = ["Chuy", "Lupita", "Beto", "Chela", "Nacho", "Pily", "Memo", "Toña", "Paco", "Güera", "Tavo", "Meche", "Rulo", "Lety"];
/** Nombres que nadie de la sala trae, en desorden. */
export function nombresLibres(n: number, ya: string[], azar: () => number = Math.random): string[] {
  const usados = new Set(ya.map(x => x.toLowerCase())), l = NOMBRES_CPU.filter(x => !usados.has(x.toLowerCase()));
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j]!, l[i]!]; }
  return Array.from({ length: n }, (_, i) => l[i] ?? `Jugador ${i + 1}`);
}
/** Para quedar en `r.n` rivales: a quién se quita y cuántos faltan. Solo sale el CPU; a quien se agregó por su nombre no se le toca. */
export function cuadrar(r: Relleno, cuentas: number, invitados: string[]): { quitar: string[]; faltan: number } {
  const cpus = invitados.filter(esCpu), fijos = cuentas + invitados.length - cpus.length;
  const caben = r.como === "cpu" ? Math.max(0, r.n + 1 - fijos) : 0, quedan = cpus.slice(0, caben);
  return { quitar: cpus.slice(caben), faltan: Math.max(0, r.n + 1 - fijos - quedan.length) };
}
/** «Juego rápido» en la pantalla: la sala queda con los rivales pedidos, sin sumarse a los de la partida anterior. */
export async function rellenarHasta(sala: SalaV, r: Relleno, cuentas: string[]): Promise<number> {
  const { quitar, faltan } = cuadrar(r, cuentas.length, leerInvitados(sala.id).map(x => x.id));
  quitar.forEach(id => quitarInvitado(sala.id, id));
  return faltan ? rellenar(sala, { ...r, n: faltan }, [...cuentas, ...leerInvitados(sala.id).map(x => x.nombre)]) : 0;
}
/** Los agrega a la sala. En «Los llevo yo» son Jugador 2, 3…: quien juega sabe cuál es el suyo. Devuelve cuántos entraron. */
export async function rellenar(sala: SalaV, r: Relleno, ya: string[]): Promise<number> {
  const cat = await Promise.race([catalogoParaEscena(), new Promise<null>(ok => setTimeout(() => ok(null), 4000))]).catch(() => null);
  const nombres = r.como === "cpu" ? nombresLibres(r.n, ya) : Array.from({ length: r.n }, (_, i) => `Jugador ${ya.length + i + 1}`);
  let van = 0;
  for (const nombre of nombres) {
    const figura = (cat && trajeAlAzar(cat, () => true) as unknown as FiguraV2 | null) || null;
    const ok = esLocal(sala.id) ? (r.como === "cpu" ? modoLocal.agregarBot(sala, { nombre, figura }) : modoLocal.agregar(sala, { nombre, figura })) : agregarInvitado(sala.id, { nombre, figura, cpu: r.como === "cpu" });
    if (ok) van++;
  }
  return van;
}
