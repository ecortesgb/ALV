// Páginas especiales de personaje: sus versiones como una serie de cartas, más las especiales que le tocan (sitios.ts). Solo versiones que
// existen en el catálogo; si una no está, no sale. Datos puros, sin pantalla.
import { ambienteDe, type Lugar } from "./ambientes";

export interface Especial {
  id: string; saga: string; sub: string; /** Título de la serie. */ serie: string; lema: string; lugar: Lugar;
  /** Las cartas de la serie, en orden: figura y nombre corto. */ piezas: readonly (readonly [string, string])[];
  /** Huecos de cartas que aún no existen: qué tipo de carta va y de qué. */ huecos: readonly (readonly [string, string])[];
  /** Poder con el que la figura festeja, en orden de gusto. */ festejo: readonly string[];
}
export const ESPECIALES: readonly Especial[] = [
  { id: "iron-man", saga: "marvel", sub: "avengers", serie: "Salón de armaduras", lema: "Junta las ocho y enciende el taller",
    lugar: { ...ambienteDe("marvel", "avengers"), fondo: "tony", color: "#c4161c", color2: "#ffb13a", papel: "#07182a", efecto: "holograma" },
    piezas: [["tony-stark", "Tony Stark"], ["iron-man-clasico", "Clásico"], ["iron-man-mk1", "Mark 1"], ["iron-man-mk6", "Mark 6"], ["iron-man-mk7", "Mark 7"], ["iron-man-mk42", "Mark 42"], ["iron-man", "Heartbreaker"], ["hulkbuster", "Hulkbuster"]],
    huecos: [["Arte", "Portada de cine"], ["Arte", "Cómic clásico"]], festejo: ["volar", "pecho", "repulsor"] },
];
export const especialDe = (id: string): Especial | undefined => ESPECIALES.find(e => e.id === id);
export const especialesEn = (saga: string, sub?: string): readonly Especial[] => ESPECIALES.filter(e => e.saga === saga && (sub === undefined || e.sub === sub));
