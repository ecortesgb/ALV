/** Dibujo de cada mapa de la Arena (configurador y carga), hecho con código. Un mapa sin dibujo sale con el genérico. */
const r = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const o = (x: number, y: number, n: number, c: string) => `<circle cx="${x}" cy="${y}" r="${n}" fill="${c}"/>`;
const svg = (cielo: string, ...cosas: string[]) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">${r(0, 0, 320, 200, cielo)}${cosas.join("")}</svg>`)}`;
const casa = (x: number, y: number, w: number, muro: string, techo: string) => r(x, y, w, 34, muro) + p(`M${x - 5} ${y}l${w / 2 + 5}-20 ${w / 2 + 5} 20z`, techo) + r(x + w / 2 - 6, y + 14, 12, 20, "#3b2618");

const DIBUJOS: Record<string, string> = {
  puerto: svg("#7fc4ee", o(268, 38, 18, "#fff1a8"), r(0, 118, 320, 82, "#2f6f9a"), r(0, 140, 320, 60, "#59626c"),
    r(20, 40, 8, 100, "#f0b52e"), r(20, 40, 96, 8, "#f0b52e"), r(100, 48, 3, 36, "#222"),
    r(48, 112, 62, 28, "#c23b30"), r(112, 112, 62, 28, "#2c6fb5"), r(80, 86, 62, 26, "#2f9358"),
    p("M176 130h132l-20 26h-96z", "#3a4152"), r(212, 106, 56, 24, "#e8e8ec"), r(248, 88, 14, 18, "#c23b30"),
    r(190, 164, 70, 22, "#e8702a")),
  mexico: svg("#f7b267", o(58, 46, 22, "#fff1a8"), p("M0 130l70-62 55 62z", "#8a5a7a"), p("M70 130l80-84 90 84z", "#6d4a78"), p("M134 63l16-17 17 17-10-4-7 6-7-6z", "#fff"), r(0, 130, 320, 70, "#d9a066"),
    casa(16, 122, 56, "#e0457b", "#8f3b25"), casa(86, 134, 50, "#2b9db0", "#8f3b25"), casa(240, 126, 60, "#f0b52e", "#8f3b25"),
    r(160, 108, 56, 62, "#efe2c4"), r(168, 76, 16, 32, "#efe2c4"), p("M166 76l10-16 10 16z", "#8f3b25"), o(188, 132, 10, "#3b2618"), r(178, 132, 20, 38, "#3b2618"),
    r(286, 96, 8, 46, "#2f7a46"), r(276, 108, 10, 8, "#2f7a46"), r(276, 98, 8, 18, "#2f7a46")),
  valle: svg("#f9c56b", o(40, 44, 24, "#fff4bd"), p("M0 110q70-46 150-8t170-22v120H0z", "#5aa552"), p("M0 150q90-34 180 0t140-6v56H0z", "#48913f"),
    p("M120 200q50-42 20-62t30-40h20q-44 24-14 44t4 58z", "#3f8fc4"), r(122, 150, 62, 9, "#8f5c36"),
    casa(36, 136, 46, "#f0b52e", "#2b7fb0"), casa(208, 150, 44, "#c08542", "#2b9db0"),
    r(262, 62, 34, 52, "#efe2c4"), p("M250 66h58l-12-14h-34zM256 88h46l-10-12h-26zM264 50h30l-15-18z", "#33456e"),
    o(104, 112, 17, "#2f7a46"), o(196, 108, 14, "#2f7a46"), o(20, 118, 20, "#2f7a46")),
};
const OTRO = svg("#6f7bb8", p("M0 140l90-70 60 50 60-60 110 80v60H0z", "#3b4376"), r(0, 160, 320, 40, "#2b3157"));
export const dibujoMapa = (id: string): string => DIBUJOS[id] ?? OTRO;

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
