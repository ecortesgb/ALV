// El motivo de un movimiento de XP viene de la base («partida:solo:mj-piso»): aquí se dice en español.
import { JUEGOS } from "../../content/catalogo";
import { ARENA, MINIJUEGOS } from "../../content/party";

const juego = (id: string) => id === "copas" ? "Copas de la noche"
  : [ARENA, ...MINIJUEGOS].find(m => m.id === id || m.idBase === id)?.nombre ?? JUEGOS.find(j => j.id === id)?.nombre ?? "Minijuego";

export function motivoXp(motivo: string): string {
  if (!motivo.startsWith("partida:")) return motivo;
  const resto = motivo.slice("partida:".length);
  return resto.startsWith("solo:") ? `Solo · ${juego(resto.slice(5))}` : `Partida · ${juego(resto)}`;
}
