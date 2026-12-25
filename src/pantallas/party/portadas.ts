import type { IdMini, Minijuego } from "../../content/party";

/** Cada categoría enseña un juego propio al frente, también en Todos y Copa. */
const FRENTE: Record<string, IdMini> = {
  copa: "paracaidas", todos: "piso", reflejos: "bala", punteria: "martillazo", nervios: "alto", pelea: "plataforma",
};

export function portadasCategoria(id: string, juegos: readonly Minijuego[]): Minijuego[] {
  const frente = juegos.find(m => m.id === FRENTE[id]) ?? juegos[0];
  if (!frente) return [];
  const otras = juegos.filter(m => m.id !== frente.id).slice(0, 2);
  otras.splice(Math.floor((otras.length + 1) / 2), 0, frente);
  return otras;
}
