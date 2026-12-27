// Cartas especiales de la colección (Elías, 27 dic 2026): portadas de cómics, películas y series recreadas con nuestras figuras. Títulos en inglés, como los originales.
// La imagen ya viene hecha y vive en el almacén privado (portadas/cartas/<id>.webp); sin acceso, la carta no aparece.
// ponytail: todas se ven; ganarlas o comprarlas pide una migración y la decisión de Elías.
import { portadaPrivada } from "../app/portadas";

export interface CartaEspecial { id: string; saga: string; titulo: string; tipo: "Cómic" | "Película" | "Serie"; personajes: string }
export const CARTAS_ESPECIALES: readonly CartaEspecial[] = [
  { id: "spider-man-debut", saga: "marvel", titulo: "The Amazing Spider-Man", tipo: "Cómic", personajes: "Spider-Man" },
  { id: "amazing-fantasy", saga: "marvel", titulo: "Amazing Fantasy", tipo: "Cómic", personajes: "Spider-Man y el Hombre de Arena" },
  { id: "hulk-340", saga: "marvel", titulo: "The Incredible Hulk", tipo: "Cómic", personajes: "Wolverine y Hulk" },
  { id: "x-men-1", saga: "marvel", titulo: "X-Men", tipo: "Cómic", personajes: "Magneto" },
  { id: "civil-war-7", saga: "marvel", titulo: "Civil War", tipo: "Cómic", personajes: "Capitán América contra Iron Man" },
  { id: "infinity-gauntlet", saga: "marvel", titulo: "The Infinity Gauntlet", tipo: "Cómic", personajes: "Thanos" },
  { id: "vengadores-unidos", saga: "marvel", titulo: "The Avengers", tipo: "Película", personajes: "Iron Man, Capitán América, Thor, Hulk, Black Widow y Hawkeye" },
  { id: "endgame", saga: "marvel", titulo: "Avengers: Endgame", tipo: "Película", personajes: "Capitán América, Tony Stark, Thor y su equipo" },
  { id: "civil-war", saga: "marvel", titulo: "Captain America: Civil War", tipo: "Película", personajes: "Los dos bandos de los Vengadores" },
  { id: "guardianes-2", saga: "marvel", titulo: "Guardians of the Galaxy Vol. 2", tipo: "Película", personajes: "Star-Lord, Gamora, Drax, Groot y Rocket" },
  { id: "moon-knight", saga: "marvel", titulo: "Moon Knight", tipo: "Serie", personajes: "Moon Knight" },
  { id: "doomsday-grupo", saga: "marvel", titulo: "Avengers: Doomsday", tipo: "Película", personajes: "Doctor Doom contra los héroes" },
  { id: "doomsday-doom", saga: "marvel", titulo: "Doomsday: Doctor Doom", tipo: "Película", personajes: "Doctor Doom" },
  { id: "batman-regreso", saga: "dc", titulo: "The Dark Knight Returns", tipo: "Cómic", personajes: "Batman" },
  { id: "action-comics", saga: "dc", titulo: "Action Comics", tipo: "Cómic", personajes: "Superman" },
  { id: "the-batman", saga: "dc", titulo: "The Batman", tipo: "Película", personajes: "Batman" },
  { id: "star-wars-esperanza", saga: "star-wars", titulo: "Star Wars: A New Hope", tipo: "Película", personajes: "Luke Skywalker y Darth Vader" },
  { id: "harry-potter-reliquias", saga: "harry-potter", titulo: "Harry Potter and the Deathly Hallows", tipo: "Película", personajes: "Harry, Hermione y Ron" },
  { id: "simpson-familia", saga: "simpsons", titulo: "The Simpsons", tipo: "Serie", personajes: "Homero, Marge y Bart" },
  { id: "volver-al-futuro", saga: "otros", titulo: "Back to the Future", tipo: "Película", personajes: "Marty McFly y Doc Brown" },
];
export const fotoEspecial = (id: string) => portadaPrivada(`cartas/${id}.webp`);
export const cartasDeSaga = (saga: string) => CARTAS_ESPECIALES.filter(c => c.saga === saga && fotoEspecial(c.id));
