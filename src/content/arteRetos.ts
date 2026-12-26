import { RETOS_FIESTA } from "./fiestaVivo";

/** Rutas relativas a public/arte para las portadas de retos. */
export const ARTE_RETOS: Record<string, string> = Object.fromEntries(
  RETOS_FIESTA.map(({ id }) => [id, `retos/${id}.webp`])
);

export const ARTE_CATEGORIAS: Record<string, string> = {
  familiares: "categorias/familiares.webp",
  fiesta: "categorias/fiesta.webp",
  fisicos: "categorias/fisicos.webp",
  logica: "categorias/logica.webp",
  engano: "categorias/engano.webp",
  creativos: "categorias/creativos.webp",
  minijuegos: "categorias/minijuegos.webp",
  pareja: "categorias/pareja.webp",
};

export const ARTE_FORMAS: Record<string, string> = {
  mando: "categorias/forma-mando.webp",
  solo: "categorias/forma-solo.webp",
  rapido: "categorias/forma-rapido.webp",
};
