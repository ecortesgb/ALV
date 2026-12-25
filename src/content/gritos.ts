// Quejidos y gritos de los minijuegos (Elías, 24 dic 2026): dos voces generales, de mujer y de hombre, grabadas en ElevenLabs.
// Archivos: public/audio/gritos/<m|h>-<golpe|cae>-<n>.mp3.
export type Grito = "golpe" | "cae";
export const GRITOS: Record<Grito, number> = { golpe: 5, cae: 3 };

const MUJERES = new Set(["avispa", "batgirl", "bellatrix-lestrange", "bellota", "black-widow", "bombon", "burbuja", "daisy", "elektra", "elsa", "emma-frost", "fenix", "gamora", "gata-negra", "gwen-stacy", "harley-quinn", "hermione-granger", "jean-grey", "lola-bunny", "marge-simpson", "mary-jane", "minnie-mouse", "miss-piggy", "mistica", "ms-marvel", "mujer-invisible", "mujer-maravilla", "mujer-maravilla-clasica", "pepper-potts", "psylocke", "raven", "rescue", "she-hulk", "sif", "spider-gwen", "spider-woman", "starfire", "tormenta", "viper"]);
const AGUDOS = new Set(["animal", "bart-simpson", "bellota", "bombon", "burbuja", "bugs-bunny", "daisy", "et", "fozzie", "gizmo", "jake", "lola-bunny", "marvin-marciano", "mickey-mouse", "minnie-mouse", "miss-piggy", "pato-donald", "pato-lucas", "piolin", "rocket", "silvestre", "sonic", "speedy-gonzalez", "taz", "yoda"]);

/** Con qué voz grita y a qué velocidad: los gigantes más grave, las caricaturas más agudo. `alto`: el de su figura (una minifigura mide 2.7). */
export function vozDeGrito(personaje: string, alto = 2.7): { voz: "m" | "h"; tono: number } {
  return { voz: MUJERES.has(personaje) ? "m" : "h", tono: alto > 3.6 ? 0.72 : AGUDOS.has(personaje) ? 1.35 : 1 };
}
