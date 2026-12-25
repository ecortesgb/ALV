// Ilustraciones de los juegos y escenarios para las tarjetas del configurador (archivos en `public/arte/`).
// Un juego sin ilustración se dibuja con rayos de cómic y su emoji. Solo datos.

/** Juego → archivo dentro de `public/arte/`. Se agregan conforme se generan. Las de Elías (18 nov) traen el nombre dibujado abajo. */
export const ARTE_JUEGOS: Record<string, string> = {
  impostor: "juegos/impostor.webp",
  "verdad-reto": "juegos/verdad-reto.webp",
  mimica: "juegos/mimica.webp",
  "que-prefieres": "juegos/que-prefieres.webp",
  "mas-probable": "juegos/mas-probable.webp",
  "yo-nunca": "juegos/yo-nunca.webp",
  conoces: "juegos/conoces.webp",
  aldeanos: "juegos/aldeanos.webp",
  // Trivia ALV todavía no está en el catálogo del motor (Maestro 16.8, 6A): la imagen queda lista para cuando se construya.
  trivia: "juegos/trivia.webp",
  // Portadas hechas con Gemini (17 dic): las de ALV Físico van en un patio de fiesta de día.
  "verdadera": "juegos/verdadera.webp",
  "mejor-respuesta": "juegos/mejor-respuesta.webp",
  "bienvenida": "juegos/bienvenida.webp",
  "prohibida": "juegos/prohibida.webp",
  "reto-lugar": "juegos/reto-lugar.webp",
  "fisico": "juegos/fisico.webp",
  "lista": "juegos/lista.webp",
  "reloj": "juegos/reloj.webp",
  "ruleta": "juegos/ruleta.webp",
  "dados-hot": "juegos/dados-hot.webp",
  "pinzas": "juegos/pinzas.webp",
  "sin-decirla": "juegos/sin-decirla.webp",
  "ni-si-ni-no": "juegos/ni-si-ni-no.webp",
  "para-el-reloj": "juegos/para-el-reloj.webp",
  "dame-tres": "juegos/dame-tres.webp",
  "al-reves": "juegos/al-reves.webp",
  "termina-frase": "juegos/termina-frase.webp",
  "sombras": "juegos/sombras.webp",
  // Navidad en familia (22 dic 2026), con su Gemini (originales en arte-portadas/navidad).
  regalos: "juegos/regalos.webp", jeopardy: "juegos/jeopardy.webp", "mimica-navidad": "juegos/mimica-navidad.webp", tararea: "juegos/tararea.webp",
  dibujalo: "juegos/retrato-hablado.webp", "globos-vasos": "juegos/sopla-y-tira.webp",
  congelados: "juegos/congelados.webp", "momia-navidena": "juegos/momia-navidena.webp", "galleta-frente": "juegos/galleta-frente.webp",
  // ALV Tablero (18 dic): la ciudad de noche con el camino de casillas.
  tablero: "juegos/tablero.webp",
  "al-contrario": "juegos/al-contrario.webp",
  "chisme": "juegos/chisme.webp",
  "rima-o-paga": "juegos/rima-o-paga.webp",
  "retrato-hablado": "juegos/retrato-hablado.webp",
  "el-taxi": "juegos/el-taxi.webp",
  "sopla-y-tira": "juegos/sopla-y-tira.webp",
  "pasala": "juegos/pasala.webp",
  "el-mantel": "juegos/el-mantel.webp",
  "palabra-prohibida": "juegos/palabra-prohibida.webp",
  "no-te-rias": "juegos/no-te-rias.webp",
};

/** Tipo de partida → ilustración (las 4 de Elías, recortadas dentro de su marco; el marco lo dibuja la app). */
export const ARTE_TIPOS: Record<"individual" | "parejas" | "equipos" | "sexos", string> = {
  individual: "tipos/individual.webp", parejas: "tipos/parejas.webp", equipos: "tipos/equipos.webp", sexos: "tipos/sexos.webp",
};

/** Escenario → archivo dentro de `public/arte/` (tarjeta del configurador). */
export const ARTE_ESCENARIOS: Record<string, string> = {
  ciudad: "azotea-pedestal-noche-1100.webp",
  alverca: "escenario-alberca-1100.webp",
  fogata: "escenario-patio-fogata-1100.webp",
  parque: "escenario-cancha-1100.webp",
};

/** Escenario → nombre base del fondo de pantalla (`-1920.webp` y `-1100.webp`). Sin imagen = la azotea del HUB según la hora. */
export const FONDO_ESCENARIO: Record<string, string> = {
  alverca: "escenario-alberca",
  fogata: "escenario-patio-fogata",
  parque: "escenario-cancha",
};

export const EMOJI_JUEGO: Record<string, string> = {
  bienvenida: "👋", "verdad-reto": "🔥", conoces: "💞", mimica: "🎭", prohibida: "🤐", impostor: "🕵️", aldeanos: "🔪",
  "reto-lugar": "🏅", lista: "⚡", reloj: "🍾", "yo-nunca": "🙊", "mas-probable": "👉", "que-prefieres": "🤔", trivia: "❓", verdadera: "🤥", "mejor-respuesta": "🏆",
  ruleta: "🎡", "dados-hot": "🎲", fisico: "💪", regalos: "🎁", jeopardy: "🎄",
  "mimica-navidad": "🎅", tararea: "🎶", dibujalo: "🎨", "globos-vasos": "🎈", congelados: "⛄", "momia-navidena": "🧻", "galleta-frente": "🍪",
  pinzas: "📎", "sin-decirla": "🤐", "ni-si-ni-no": "🙅", "para-el-reloj": "⏱️", "dame-tres": "3️⃣", "al-reves": "🔄", "termina-frase": "💬",
  "al-contrario": "🙃", chisme: "👂", "rima-o-paga": "🎤", "retrato-hablado": "✏️", "el-taxi": "🚕", sombras: "🔦", "sopla-y-tira": "🥤",
  pasala: "💧", "el-mantel": "🍽️", "palabra-prohibida": "🚫", "no-te-rias": "😐",
};
