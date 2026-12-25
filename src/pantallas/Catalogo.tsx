// Catálogo por intención (Maestro §21.3): filas por lo que se antoja, y candado con su razón. Lo usan el configurador y las
// vitrinas; la pantalla suelta «Catálogo» y la ficha de juego se quitaron (Elías, 21 dic): esas direcciones van al lobby.
import type { DefinicionJuego } from "../engine/types";
import { enTemporadaNavidad, leerTemporada } from "../app/temporada";
import { JUEGOS_NAVIDAD } from "../content/configurar";

export const FILAS: { id: string; nombre: string; color: string; juegos: string[] }[] = [
  { id: "empezar", nombre: "Para empezar", color: "var(--fila-empezar)", juegos: ["bienvenida", "lista", "que-prefieres", "trivia"] },
  { id: "miente", nombre: "¿Quién miente?", color: "var(--fila-miente)", juegos: ["impostor", "aldeanos", "verdadera", "mejor-respuesta", "mas-probable"] },
  { id: "secretos", nombre: "Para soltar secretos", color: "var(--fila-secretos)", juegos: ["verdad-reto", "yo-nunca"] },
  { id: "reir", nombre: "Para reír", color: "var(--fila-reir)", juegos: ["mimica", "prohibida"] },
  { id: "competir", nombre: "A competir", color: "var(--fila-competir)", juegos: ["reto-lugar", "fisico"] },
  { id: "pareja", nombre: "En pareja", color: "var(--fila-pareja)", juegos: ["conoces", "dados-hot"] },
  // Juegos de risa de ALV FÍSICO (content/risa.ts).
  { id: "risa-palabras", nombre: "Risa con palabras", color: "var(--fila-reir)",
    juegos: ["pinzas", "sin-decirla", "ni-si-ni-no", "dame-tres", "rima-o-paga", "al-reves", "termina-frase", "chisme", "palabra-prohibida", "no-te-rias"] },
  { id: "risa-accion", nombre: "Risa en acción", color: "var(--fila-competir)",
    juegos: ["para-el-reloj", "al-contrario", "retrato-hablado", "el-taxi", "sombras", "sopla-y-tira", "pasala", "el-mantel"] },
];
/** Navidad en familia: va primero, solo en temporada (1 dic – 6 ene) y si no se apagó en Configuración. */
export const FILA_NAVIDAD = { id: "navidad", nombre: "Navidad en familia", color: "#e0313b", juegos: JUEGOS_NAVIDAD };
/** Dentro de NALVideños, por tipo de juego. */
export const FILAS_NAVIDAD = [
  { id: "nav-mesa", nombre: "Regalos y preguntas", color: "#e0313b", juegos: ["regalos", "jeopardy"] },
  { id: "nav-actuar", nombre: "Mímica, dibujo y villancicos", color: "#2f9e5b", juegos: ["mimica-navidad", "dibujalo", "tararea"] },
  { id: "nav-retos", nombre: "Retos en movimiento", color: "#2f7fd6", juegos: ["globos-vasos", "congelados", "momia-navidena", "galleta-frente"] },
];
export const filasCatalogo = (fecha = new Date(), pref = leerTemporada()) => (enTemporadaNavidad(fecha, pref) ? [FILA_NAVIDAD, ...FILAS] : FILAS);
export const NIVELES = ["", "Tranquilo", "Picante", "Sin filtro", "Salvaje"] as const;
export const colorDe = (id: string) => [...FILAS, FILA_NAVIDAD].find(f => f.juegos.includes(id))?.color ?? "var(--fila-empezar)";
export const gente = (j: DefinicionJuego) => `${j.minJugadores} a ${j.maxJugadores}`;
export const duracion = (j: DefinicionJuego) => (j.segundos ? "10 min" : j.motor === "rol-secreto" ? "15 min" : "8 min");

/** Por qué no se puede jugar ahora, o null si sí. */
export function candado(j: DefinicionJuego, jugadores: number, nivel: number): string | null {
  if (!j.motor) return "Pronto";
  if (jugadores < j.minJugadores) return j.minJugadores - jugadores === 1 ? "Falta 1" : `Faltan ${j.minJugadores - jugadores}`;
  if (jugadores > j.maxJugadores) return `Máximo ${j.maxJugadores}`;
  if (j.soloParejas && jugadores % 2 !== 0) return "Número par";
  if (nivel < j.intensidadMin) return `Nivel ${NIVELES[j.intensidadMin]}`;
  return null;
}
