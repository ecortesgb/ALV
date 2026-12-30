/** Arte de cada mapa (configurador y carga), en public/arte/party. Un mapa sin arte sale con la portada. */
const CON_ARTE = new Set(["puerto", "mexico", "valle"]);
export function dibujoMapa(id: string): string {
  // Las páginas de minijuegos viven más adentro que la app: la raíz se saca de su ruta.
  const ruta = typeof location === "undefined" ? "" : location.pathname, i = ruta.indexOf("/tools/personajes/");
  return `${i >= 0 ? ruta.slice(0, i + 1) : import.meta.env.BASE_URL}arte/party/arena${CON_ARTE.has(id) ? "-" + id : ""}.webp`;
}

const r = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const o = (x: number, y: number, n: number, c: string) => `<circle cx="${x}" cy="${y}" r="${n}" fill="${c}"/>`;

/** El tutorial de la carga: dibujo, qué hacer y con qué botón (nombre del control de arena.js y cómo dice en pantalla táctil). */
const icono = (...cosas: string[]) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${cosas.join("")}</svg>`)}`;
export const PASOS_CARGA = [
  { titulo: "Salta", texto: "Bájate de la nave donde quieras.", boton: "a", tecla: "a", dedo: "Salta",
    dibujo: icono(p("M8 24a24 16 0 0 1 48 0z", "#ff8a2b"), p("M8 24l20 22M56 24l-20 22", "none\" stroke=\"#fff\" stroke-width=\"2"), o(32, 42, 6, "#ffd21a"), r(26, 48, 12, 12, "#3b9cff")) },
  { titulo: "Abre cofres", texto: "Ahí están las armas y las curas.", boton: "x", tecla: "E", dedo: "Abrir",
    dibujo: icono(r(10, 30, 44, 24, "#a8743f"), p("M10 30q0-18 22-18t22 18z", "#8a5a2a"), r(10, 29, 44, 5, "#ffd21a"), r(28, 30, 8, 11, "#ffd21a")) },
  { titulo: "Usa tu poder", texto: "Cada personaje trae el suyo. Se recarga solo.", boton: "r3", tecla: "B", dedo: "Poder",
    dibujo: icono(o(32, 32, 26, "#2a1b5c"), p("M36 6L16 36h13l-4 22 23-33H35z", "#ffd21a")) },
  { titulo: "Quédate en la zona", texto: "El círculo se cierra. Míralo en el mapa.", boton: "", tecla: "", dedo: "",
    dibujo: icono(o(32, 32, 27, "#5b2a86"), o(32, 32, 19, "#3f8f4a"), o(36, 28, 7, "#ffffff55"), p("M32 20a7 7 0 0 1 7 7c0 6-7 15-7 15s-7-9-7-15a7 7 0 0 1 7-7z", "#ff4a3a"), o(32, 27, 3, "#fff")) },
] as const;
export const CONSEJOS_CARGA = [
  "Cae lejos de los demás y sal con ventaja.",
  "Un cofre abierto ya no da nada: busca los cerrados.",
  "Agáchate para que te vean menos.",
  "El escudo se gasta antes que tu vida.",
  "No esperes a que la zona te alcance para moverte.",
  "Con el medidor lleno, tu poder puede cambiar la pelea.",
];
