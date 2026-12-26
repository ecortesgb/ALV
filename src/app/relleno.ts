// Jugadores para completar la partida (Elías, 25 dic 2026): con nombre y personaje, los lleve el CPU o quien tiene el celular.
import type { FiguraV2 } from "../content/personaje";
import { catalogoParaEscena, trajeAlAzar } from "../personajes/integracion";
import { agregarInvitado } from "../servicios/invitados";
import { esLocal, modoLocal, type SalaV } from "../servicios/enlace";
import type { Relleno } from "./pedidoJuego";

export const NOMBRES_CPU = ["Chuy", "Lupita", "Beto", "Chela", "Nacho", "Pily", "Memo", "Toña", "Paco", "Güera", "Tavo", "Meche", "Rulo", "Lety"];
/** Nombres que nadie de la sala trae, en desorden. */
export function nombresLibres(n: number, ya: string[], azar: () => number = Math.random): string[] {
  const usados = new Set(ya.map(x => x.toLowerCase())), l = NOMBRES_CPU.filter(x => !usados.has(x.toLowerCase()));
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j]!, l[i]!]; }
  return Array.from({ length: n }, (_, i) => l[i] ?? `Jugador ${i + 1}`);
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
