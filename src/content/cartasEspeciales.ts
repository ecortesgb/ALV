// Cartas especiales de la colección (Elías, 27 dic 2026): portadas de cómics, películas y series recreadas con nuestras figuras. Títulos en inglés, como los originales.
// La imagen ya viene hecha y vive en el almacén privado (portadas/cartas/<id>.webp); sin acceso, la carta no aparece.
// Salen en los sobres con su rareza (la misma lista está en la migración 083).
import { portadaPrivada } from "../app/portadas";
import type { Rareza } from "./rarezas";

/** `personajes`: los que salen en nuestra carta. `numero`: el del cómic, o el nombre de la obra si la carta se titula distinto. Las fechas de cómic son las de portada; las de cine, el estreno en Estados Unidos. */
export interface CartaEspecial { id: string; rareza: Rareza; saga: string; titulo: string; tipo: "Cómic" | "Película" | "Serie"; numero?: string; fecha: string; autores: string; personajes: string; primera?: string; dato: string }
export const CARTAS_ESPECIALES: readonly CartaEspecial[] = [
  { id: "spider-man-debut", rareza: "comun", saga: "marvel", titulo: "The Amazing Spider-Man", tipo: "Cómic", numero: "The Amazing Spider-Man #1", fecha: "Marzo de 1963", autores: "Stan Lee y Steve Ditko", personajes: "Spider-Man",
    primera: "J. Jonah Jameson y el Camaleón salen por primera vez en este número.", dato: "Aquí Spider-Man conoce a los 4 Fantásticos." },
  { id: "amazing-fantasy", rareza: "legendaria", saga: "marvel", titulo: "Amazing Fantasy", tipo: "Cómic", numero: "Amazing Fantasy #15", fecha: "Agosto de 1962", autores: "Stan Lee y Steve Ditko", personajes: "Spider-Man y el Hombre de Arena",
    primera: "Primera aparición de Spider-Man.", dato: "Fue el último número de la revista en los años sesenta. En la portada original carga a un ladrón; aquí el papel es del Hombre de Arena." },
  { id: "hulk-340", rareza: "epica", saga: "marvel", titulo: "The Incredible Hulk", tipo: "Cómic", numero: "The Incredible Hulk #340", fecha: "Febrero de 1988", autores: "Peter David y Todd McFarlane", personajes: "Wolverine y Hulk",
    primera: "Hulk nació en The Incredible Hulk #1 (mayo de 1962) y Wolverine debutó completo en el #181 (noviembre de 1974).", dato: "En su primer cómic Hulk era gris y solo se transformaba de noche." },
  { id: "x-men-1", rareza: "rara", saga: "marvel", titulo: "X-Men", tipo: "Cómic", numero: "X-Men #1", fecha: "Octubre de 1991", autores: "Chris Claremont y Jim Lee", personajes: "Magneto",
    primera: "Magneto salió por primera vez en el X-Men #1 original (septiembre de 1963).", dato: "Récord Guinness: el cómic más vendido, con 8.1 millones de copias." },
  { id: "civil-war-7", rareza: "rara", saga: "marvel", titulo: "Civil War", tipo: "Cómic", numero: "Civil War #7 de 7", fecha: "Enero de 2007", autores: "Mark Millar y Steve McNiven", personajes: "Capitán América y Iron Man",
    dato: "Es el final de la historia: el Capitán América se rinde al ver los daños de la pelea. Se atrasó y salió a la venta el 21 de febrero de 2007." },
  { id: "infinity-gauntlet", rareza: "legendaria", saga: "marvel", titulo: "The Infinity Gauntlet", tipo: "Cómic", numero: "The Infinity Gauntlet #1 de 6", fecha: "Julio de 1991", autores: "Jim Starlin y George Pérez", personajes: "Thanos",
    primera: "Thanos salió por primera vez en Iron Man #55 (febrero de 1973).", dato: "Jim Starlin, quien escribió esta historia, es también el creador de Thanos." },
  { id: "vengadores-unidos", rareza: "comun", saga: "marvel", titulo: "The Avengers", tipo: "Película", fecha: "4 de mayo de 2012", autores: "Joss Whedon", personajes: "Iron Man, Capitán América, Thor, Hulk, Black Widow y Hawkeye",
    dato: "Fue la primera película de Marvel en pasar de mil millones de dólares; lo logró en 19 días." },
  { id: "endgame", rareza: "epica", saga: "marvel", titulo: "Avengers: Endgame", tipo: "Película", fecha: "26 de abril de 2019", autores: "Anthony y Joe Russo", personajes: "Capitán América, Tony Stark, Thor, Black Widow, Bruce Banner, Capitana Marvel, Hawkeye, Rocket, War Machine, Ant-Man y Thanos",
    dato: "Fue la película más taquillera del mundo de julio de 2019 a marzo de 2021, cuando Avatar recuperó el lugar." },
  { id: "civil-war", rareza: "comun", saga: "marvel", titulo: "Captain America: Civil War", tipo: "Película", fecha: "6 de mayo de 2016", autores: "Anthony y Joe Russo", personajes: "Capitán América, Falcon, Bruja Escarlata, Soldado del Invierno y Hawkeye contra Iron Man, War Machine, Black Widow, Vision y Black Panther",
    primera: "Primera vez del Spider-Man de Tom Holland y de Black Panther en las películas de Marvel.", dato: "Abre la Fase 3 de las películas de Marvel." },
  { id: "guardianes-2", rareza: "comun", saga: "marvel", titulo: "Guardians of the Galaxy Vol. 2", tipo: "Película", fecha: "5 de mayo de 2017", autores: "James Gunn", personajes: "Star-Lord, Gamora, Drax, Groot y Rocket",
    dato: "Tiene cinco escenas en los créditos. En la película Groot es un bebé; aquí sale adulto." },
  { id: "moon-knight", rareza: "comun", saga: "marvel", titulo: "Moon Knight", tipo: "Serie", fecha: "30 de marzo de 2022", autores: "Jeremy Slater", personajes: "Moon Knight",
    primera: "Moon Knight salió por primera vez en Werewolf by Night #32 (agosto de 1975).", dato: "La serie tiene seis episodios." },
  { id: "doomsday-grupo", rareza: "epica", saga: "marvel", titulo: "Avengers: Doomsday", tipo: "Película", fecha: "18 de diciembre de 2026", autores: "Anthony y Joe Russo", personajes: "Doctor Doom, Magneto, Loki, Mística, Gambito, Mr. Fantástico, Cíclope, Black Panther, Mujer Invisible, Thor y Capitán América",
    dato: "Junta a los Vengadores, los 4 Fantásticos y los X-Men. Primero se había anunciado para mayo de 2026." },
  { id: "doomsday-doom", rareza: "rara", saga: "marvel", titulo: "Doomsday: Doctor Doom", tipo: "Película", numero: "Avengers: Doomsday", fecha: "18 de diciembre de 2026", autores: "Anthony y Joe Russo", personajes: "Doctor Doom",
    primera: "Doctor Doom salió por primera vez en Fantastic Four #5 (julio de 1962).", dato: "Lo interpreta Robert Downey Jr., que antes fue Iron Man." },
  { id: "batman-regreso", rareza: "epica", saga: "dc", titulo: "The Dark Knight Returns", tipo: "Cómic", numero: "The Dark Knight Returns #1 de 4", fecha: "Febrero de 1986", autores: "Frank Miller, Klaus Janson y Lynn Varley", personajes: "Batman",
    dato: "La serie se llamaba Batman: The Dark Knight; «The Dark Knight Returns» era solo el título de este primer número." },
  { id: "action-comics", rareza: "legendaria", saga: "dc", titulo: "Action Comics", tipo: "Cómic", numero: "Action Comics #1", fecha: "Junio de 1938", autores: "Jerry Siegel y Joe Shuster", personajes: "Superman y Shaggy",
    primera: "Primera aparición de Superman.", dato: "Costaba 10 centavos; en 2024 una copia se vendió en 6 millones de dólares. Shaggy es un invitado nuestro." },
  { id: "the-batman", rareza: "rara", saga: "dc", titulo: "The Batman", tipo: "Película", fecha: "4 de marzo de 2022", autores: "Matt Reeves", personajes: "Batman",
    dato: "Robert Pattinson es un Batman que apenas lleva dos años combatiendo el crimen." },
  { id: "star-wars-esperanza", rareza: "epica", saga: "star-wars", titulo: "Star Wars: A New Hope", tipo: "Película", fecha: "25 de mayo de 1977", autores: "George Lucas", personajes: "Luke Skywalker y Darth Vader",
    dato: "Se estrenó solo como Star Wars. «A New Hope» se agregó al texto inicial en el reestreno de abril de 1981." },
  { id: "harry-potter-reliquias", rareza: "rara", saga: "harry-potter", titulo: "Harry Potter and the Deathly Hallows Part 2", tipo: "Película", fecha: "15 de julio de 2011", autores: "David Yates", personajes: "Harry Potter, Hermione Granger y Ron Weasley",
    dato: "Es la última de las ocho películas y la más corta: 130 minutos." },
  { id: "simpson-familia", rareza: "comun", saga: "simpsons", titulo: "The Simpsons", tipo: "Serie", fecha: "17 de diciembre de 1989", autores: "Matt Groening", personajes: "Homero, Marge y Bart",
    primera: "La familia salió antes, en cortos de The Tracey Ullman Show (19 de abril de 1987).", dato: "Homero, Marge, Lisa y Maggie se llaman como la familia de su creador. Bart no: es «brat», malcriado, revuelto." },
  { id: "volver-al-futuro", rareza: "rara", saga: "otros", titulo: "Back to the Future", tipo: "Película", fecha: "3 de julio de 1985", autores: "Robert Zemeckis", personajes: "Marty McFly y Doc Brown",
    dato: "En los primeros guiones la máquina del tiempo era un refrigerador, no un DeLorean." },
  { id: "amazing-spider-man", rareza: "epica", saga: "marvel", titulo: "The Amazing Spider-Man", tipo: "Película", fecha: "3 de julio de 2012", autores: "Marc Webb", personajes: "Spider-Man",
    dato: "Se filmó en 3D con cámaras RED Epic. Andrew Garfield volvió al papel en Spider-Man: No Way Home." },
];
export const fotoEspecial = (id: string) => portadaPrivada(`cartas/${id}.webp`);
export const cartaEspecial = (id: string) => CARTAS_ESPECIALES.find(c => c.id === id) ?? null;
