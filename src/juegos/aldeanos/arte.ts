// Aldeanos: arte de los papeles y de los finales (`public/arte/aldeanos/`, hecho con Gemini; personajes originales).
import type { RolAldeano } from "../../engine/aldeanos";
import { srcArte } from "../../pantallas/TarjetasConfig";

/** Figura completa del papel. Es secreta: en la partida solo sale dentro del círculo de la huella o ya en el final. */
export const figuraPapel = (rol: RolAldeano) => srcArte(`aldeanos/${rol}.webp`);
/** Cara del papel, cuadrada y chica, para listas. */
export const caraPapel = (rol: RolAldeano) => srcArte(`aldeanos/cara-${rol}.webp`);

const ROLES: RolAldeano[] = ["asesino", "aldeano", "detective", "suertudo", "doctor", "pistolero", "paramedico"];
/** Baja las siete figuras antes de poner el dedo. Siempre todas: pedir solo la propia delataría el papel. */
export function precargarPapeles() { for (const r of ROLES) { const i = new Image(); i.decoding = "async"; i.src = figuraPapel(r); } }
