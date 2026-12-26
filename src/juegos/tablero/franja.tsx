// ALV Tablero: aviso de que el juego en pantalla es el que cierra la ronda del tablero.
import type { Publico } from "../general/texto";
import "./tablero.css";

export function FranjaTablero({ v }: { v: Publico }) {
  if (!v.anidada || !v.tablero) return null;
  return <span className="tb-franja" role="status">ALV Tablero · ronda {Math.min(v.tablero.ronda, v.tablero.totalRondas)} de {v.tablero.totalRondas}</span>;
}
