// Los juegos por tema (Elías, 25 dic 2026): «ya no está el modo navidad, todos deben agruparse por temática». Un juego puede
// estar en dos temas; el primero de la lista le da su color. Los minijuegos y los retos con vasos, globos y pelotas se suman
// en catalogoMando.ts, que arma la lista completa.
export type IdCategoria = "familiares" | "fiesta" | "fisicos" | "logica" | "engano" | "creativos" | "minijuegos" | "pareja";
export interface CategoriaJuego { id: IdCategoria; nombre: string; lema: string; color: string; juegos: string[] }

export const CATEGORIAS: readonly CategoriaJuego[] = [
  { id: "familiares", nombre: "Familiares", lema: "Para todas las edades", color: "#e0313b",
    juegos: ["tablero", "regalos", "jeopardy", "globos-vasos", "mimica-navidad", "dibujalo", "tararea", "congelados", "momia-navidena", "galleta-frente", "bienvenida"] },
  { id: "minijuegos", nombre: "Minijuegos", lema: "Con tu personaje, en la pantalla", color: "#ff7a1a", juegos: [] },
  { id: "logica", nombre: "Lógica y trivia", lema: "Saber, pensar y contestar rápido", color: "#2f7fd6",
    juegos: ["trivia", "jeopardy", "lista", "dame-tres", "prohibida", "sin-decirla", "pinzas", "al-reves", "termina-frase", "rima-o-paga"] },
  { id: "engano", nombre: "¿Quién miente?", lema: "Descubre al que esconde algo", color: "#8a4fd8",
    juegos: ["impostor", "aldeanos", "verdadera", "mejor-respuesta"] },
  { id: "fisicos", nombre: "Físicos", lema: "Moverse, soplar y tirar", color: "#1fa35c",
    juegos: ["reto-lugar", "sopla-y-tira", "pasala", "el-mantel", "para-el-reloj", "al-contrario", "globos-vasos", "congelados", "momia-navidena", "galleta-frente", "fisico"] },
  { id: "creativos", nombre: "Actuar y dibujar", lema: "Mímica, dibujo y teatro", color: "#e8a417",
    juegos: ["mimica", "dibujalo", "mimica-navidad", "tararea", "retrato-hablado", "el-taxi", "sombras", "chisme"] },
  { id: "fiesta", nombre: "Fiesta", lema: "Preguntas, confesiones y risa", color: "#e2338f",
    juegos: ["verdad-reto", "yo-nunca", "mas-probable", "que-prefieres", "no-te-rias", "palabra-prohibida", "ni-si-ni-no"] },
  { id: "pareja", nombre: "En pareja", lema: "De dos en dos", color: "#c2255c", juegos: ["conoces", "dados-hot"] },
];
export const categoriaDe = (juego: string) => CATEGORIAS.find(c => c.juegos.includes(juego));
