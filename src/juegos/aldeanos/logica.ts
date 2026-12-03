// Aldeanos: lo que las pantallas deciden con la vista pública y con lo tuyo (sin React). Lo prueba logica.test.ts.
import type { EtapaAldeanos, PrivadoAldeano, RolAldeano, VistaAldeanos } from "../../engine/aldeanos";
import { nombreDe, type Publico } from "../general/texto";

export const NOMBRE_ROL: Record<RolAldeano, string> = {
  asesino: "Asesino", aldeano: "Aldeano", detective: "Detective", suertudo: "Suertudo", doctor: "Doctor", pistolero: "Pistolero", paramedico: "Paramédico",
};

/** Qué hace cada papel (lo que se lee en tu tarjeta, detrás de la huella). */
export const DESC_ROL: Record<RolAldeano, string> = {
  asesino: "Cada noche, con tus cómplices, eligen a quién matar. Que no te descubran.",
  aldeano: "No tienes poderes. Escucha, discute y vota para encontrar al asesino.",
  detective: "Cada noche investigas a alguien y sabes si es asesino.",
  suertudo: "Si te atacan, sobrevives una vez.",
  doctor: "Cada noche proteges a alguien (también a ti). No puedes repetir dos noches seguidas.",
  pistolero: "Si mueres o te sacan, te llevas a alguien contigo.",
  paramedico: "Una sola noche, la que tú elijas, salvas a quien ataquen.",
};

/** Qué significa tu toque de noche. Todos tocan a alguien para que nadie sepa quién tiene poder. */
export const TOQUE_ROL: Record<RolAldeano, string> = {
  asesino: "Tu toque: a quién matan.",
  aldeano: "Tu toque no hace nada. Solo despista.",
  detective: "Tu toque: a quién investigas.",
  suertudo: "Tu toque no hace nada. Solo despista.",
  doctor: "Tu toque: a quién proteges.",
  pistolero: "Tu toque no hace nada. Solo despista.",
  paramedico: "Solo cuenta si marcas la casilla. Si no, despista.",
};

export interface RevAldeanos {
  tipo?: "noche" | "dia" | "disparo"; muerto?: string | null; eliminado?: string | null; tirador?: string | null;
  fin?: "pueblo" | "asesinos" | null; pistolero?: boolean; papel?: RolAldeano; papeles?: Record<string, RolAldeano>;
  votos?: Record<string, number>; saltos?: number; empate?: boolean;
  castigos?: Record<string, { texto: string; trago: boolean; contacto?: boolean; anulado?: boolean; doble?: boolean; de?: string }>;
}
export const revAldeanos = (v: { revelado?: unknown }) => (v.revelado ?? {}) as RevAldeanos;

export const vivosDe = (ids: string[], a: Pick<VistaAldeanos, "eliminados">) => ids.filter(id => !a.eliminados.includes(id));

/** A quiénes puede tocar `yo` en esta etapa (lo mismo que valida el motor). */
export function objetivos(c: { etapa: EtapaAldeanos; yo: string; vivos: string[]; mio?: PrivadoAldeano | null }): string[] {
  const { etapa, yo, vivos, mio } = c;
  if (etapa !== "noche" && etapa !== "votar" && etapa !== "disparo") return [];
  const otros = vivos.filter(id => id !== yo);
  if (etapa !== "noche") return otros;
  switch (mio?.rol) {
    case "asesino": return otros.filter(id => !(mio.companeros ?? []).includes(id));
    case "doctor": return vivos.filter(id => id !== mio.ultimo);
    default: return otros;
  }
}

/** ¿Puede marcar «Usar mi salvada» esta noche? */
export const puedeReanimar = (mio?: PrivadoAldeano | null) => mio?.rol === "paramedico" && !mio.usado;

/** Lo que se manda de noche: el paramédico lleva además si usa su salvada. */
export function valorNoche(mio: PrivadoAldeano | null | undefined, objetivo: string, reanimar: boolean): { objetivo: string; reanimar?: boolean } {
  return mio?.rol === "paramedico" ? { objetivo, reanimar: puedeReanimar(mio) && reanimar } : { objetivo };
}

/** Quién sale de escena al revelar, y cómo: cae de noche o en un disparo; sale volando si lo votan. */
export function salidoDe(v: Pick<Publico, "fase" | "revelado">): { id: string; como: "matar" | "expulsar" } | null {
  if (v.fase !== "revelada") return null;
  const r = revAldeanos(v);
  if (r.tipo === "dia") return r.eliminado ? { id: r.eliminado, como: "expulsar" } : null;
  return r.muerto ? { id: r.muerto, como: "matar" } : null;
}

/** Noche en papeles, noche y su revelado; día en lo demás. */
export function luzDe(v: Pick<Publico, "fase" | "revelado"> & { aldeanos?: VistaAldeanos }): "noche" | "dia" {
  if (v.fase === "revelada") return revAldeanos(v).tipo === "noche" ? "noche" : "dia";
  const e = v.aldeanos?.etapa;
  return e === "papeles" || e === "noche" ? "noche" : "dia";
}
export const fuegoDe = (v: Parameters<typeof luzDe>[0]): "vivo" | "bajo" => (luzDe(v) === "noche" ? "bajo" : "vivo");

/** Letrero de la ronda («Noche 2», «Día 2», «La aldea» mientras se reparten los papeles). */
export function letreroAldea(a: Pick<VistaAldeanos, "etapa" | "tipo" | "noche">): string {
  if (a.etapa === "papeles") return "La aldea";
  return a.tipo === "noche" ? `Noche ${a.noche}` : a.tipo === "dia" ? `Día ${a.noche}` : "Disparo";
}
export const cuantosAsesinos = (n: number) => `${n} ${n === 1 ? "asesino" : "asesinos"}`;
export const kickAldea = (a: Pick<VistaAldeanos, "etapa" | "tipo" | "noche" | "asesinos">) => `${letreroAldea(a)} · ${cuantosAsesinos(a.asesinos)}`;

export const tituloFin = (fin: "pueblo" | "asesinos", asesinos: number) =>
  fin === "pueblo" ? `¡El pueblo atrapó ${asesinos === 1 ? "al asesino" : "a los asesinos"}!` : `¡${asesinos === 1 ? "El asesino se quedó" : "Los asesinos se quedaron"} con la aldea!`;

/** Qué pasó al revelar (noche, día o disparo). */
export function desenlaceAldeanos(v: Publico): { titular: string; detalle?: string } {
  const r = revAldeanos(v), n = (id?: string | null) => nombreDe(v, id ?? undefined);
  const papel = r.papel ? `Su papel: ${NOMBRE_ROL[r.papel]}` : "";
  if (r.tipo === "dia") {
    const detalle = [papel, r.pistolero ? "¡Era el Pistolero! Se lleva a alguien." : ""].filter(Boolean).join(" · ");
    if (r.eliminado) return { titular: `${n(r.eliminado)} sale de la aldea`, ...(detalle ? { detalle } : {}) };
    return { titular: r.empate ? "Empate: nadie sale de la aldea" : "Nadie sale de la aldea" };
  }
  if (r.tipo === "disparo") {
    return r.muerto ? { titular: `${n(r.tirador)} se llevó a ${n(r.muerto)}`, ...(papel ? { detalle: papel } : {}) } : { titular: `${n(r.tirador)} no disparó` };
  }
  if (r.muerto) {
    const detalle = [papel, r.pistolero ? "¡Era el Pistolero! Se lleva a alguien." : ""].filter(Boolean).join(" · ");
    return { titular: `Amaneció: murió ${n(r.muerto)}`, ...(detalle ? { detalle } : {}) };
  }
  return { titular: "Nadie murió esta noche" };
}

/** ¿Ganó `yo`? Solo cuando ya hay final y se conocen los papeles. */
export function ganoYo(r: RevAldeanos, yo: string): boolean {
  const asesino = r.papeles?.[yo] === "asesino";
  return (r.fin === "asesinos") === asesino;
}
