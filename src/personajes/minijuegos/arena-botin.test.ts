import { describe, expect, it } from "vitest";
import { REGLAS } from "../../content/arenaReglas";
import { ARMAS, crearArena, herir, LISTA_ARMAS, PASO, pasoArena, vistaDe, type Arena, type Jugador } from "./arena";
import { BOVEDA, CARTUCHOS, HACE, SUMINISTROS } from "./arena-botin";

const arena = (reglas = {}, personaje = "iron-man") => {
  const e = crearArena([0, 1, 2].map(i => ({ id: `j${i}`, nombre: `J${i}`, personaje: i ? "iron-man" : personaje, cpu: false })), 3, 0.4, false, true, { ...REGLAS, ...reglas });
  while (e.fase === "cuenta") pasoArena(e);
  const [a, b] = e.jugadores as [Jugador, Jugador]; Object.assign(a, { x: 40, z: 0, y: 0 }); Object.assign(b, { x: -40, z: 0, y: 0 }); Object.assign(e.jugadores[2]!, { x: 0, z: 60 }); return { e, a, b };
};
const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
const pide = (e: Arena, a: Jugador, hace: number, obj: number) => { a.e = { ...a.e, bolsa: a.e.bolsa + 1, obj: hace * 100 + obj }; pasoArena(e); };
const cofre = (e: Arena, a: Jugador, mas = {}) => { e.cofres = [{ x: a.x, y: a.y, z: a.z + 1, arma: "fusil", extra: "escudo", abierto: false, ...mas }]; a.e = { ...a.e, usa: a.e.usa + 1 }; pasoArena(e); };

describe("arena 2: botín", () => {
  it("el cargador se llena de la reserva y sin reserva no recarga; infinita no la usa", () => {
    const { e, a } = arena(); a.balas.pistola = 0; a.reserva.pistola = 5; a.e = { ...a.e, recarga: 1 }; pasos(e, 1.5); expect([a.balas.pistola, a.reserva.pistola]).toEqual([5, 0]);
    a.balas.pistola = 0; a.e = { ...a.e, recarga: 2 }; pasos(e, 1.5); expect(a.balas.pistola).toBe(0);
    const i = arena({ municion: "infinita" }); i.a.balas.pistola = 0; i.a.e = { ...i.a.e, recarga: 1 }; pasos(i.e, 1.5); expect(i.a.balas.pistola).toBe(ARMAS.pistola.cargador);
  });
  it("quien cae suelta sus cartuchos y se toman al pasar", () => {
    const { e, a, b } = arena();
    a.reserva.pistola = 7; herir(e, a, 999, b); expect(e.paquetes).toHaveLength(1); Object.assign(b, { x: a.x, z: a.z }); const antes = b.reserva.pistola; pasoArena(e); expect(e.paquetes).toHaveLength(0); expect(b.reserva.pistola).toBeGreaterThan(antes);
  });
  it("el arma rara pega más, la de héroe sale de su cofre y en solo poderes no hay armas", () => {
    const { e, a } = arena(); cofre(e, a, { rareza: 3, tipo: "suministros" }); expect(a.rareza.fusil).toBe(3); expect(a.escudo).toBe(100); expect(e.sueltas.at(-1)?.caja).toBe(true);
    const p = arena({ pelea: "poderes" }, "thor"); expect(p.a.armas).toEqual(["pistola"]); cofre(p.e, p.a, { tipo: "suministros" }); expect(p.a.armas).toEqual(["pistola"]); expect(p.e.sueltas).toHaveLength(0);
  });
  it("los suministros bajan a los dos minutos y no se abren hasta tocar tierra", () => {
    const { e } = arena(); e.t = e.desde + SUMINISTROS.en[0]; const n = e.cofres.length; pasoArena(e); expect(e.cofres).toHaveLength(n + 1); expect(vistaDe(e, []).cofres[n]).toBe(2); pasos(e, SUMINISTROS.baja / 1000 + 0.1); expect(vistaDe(e, []).cofres[n]).toBe(0);
  });
  it("la bóveda se abre quedándose, en la mitad de tiempo con dos del equipo", () => {
    for (const [dos, s] of [[false, BOVEDA.segundos], [true, BOVEDA.segundos / 2]] as const) {
      const { e, a, b } = arena(); const c = e.cofres.find(x => x.tipo === "boveda")!; Object.assign(a, { x: c.x, z: c.z, y: c.y }); if (dos) Object.assign(b, { x: c.x, z: c.z, y: c.y, equipo: a.equipo }); else b.equipo = 1;
      pasos(e, s - 0.5); expect(c.abierto).toBe(false); pasos(e, 1); expect(c.abierto).toBe(true);
    }
  });
  it("la mochila guarda lo que no cabe, lo regresa, lo tira; la del dueño no se tira", () => {
    const { e, a } = arena({}, "capitan-america"); expect(a.armas).toContain("broquel"); const n = (id: string) => LISTA_ARMAS.indexOf(id as never);
    pide(e, a, HACE.tirar, n("broquel")); expect(a.armas).toContain("broquel");
    cofre(e, a); pide(e, a, HACE.rapido, n("fusil")); expect(a.guardadas).toEqual(["fusil"]); expect(vistaDe(e, []).j[0]!.mo?.g).toEqual([n("fusil")]);
    pide(e, a, HACE.usar, n("fusil")); pasos(e, 0.4); expect(a.arma).toBe("fusil"); pide(e, a, HACE.tirar, n("fusil")); expect(a.armas).not.toContain("fusil"); expect(e.sueltas.at(-1)?.arma).toBe("fusil");
    pide(e, a, HACE.tirar, CARTUCHOS + 2); expect(a.reserva.fusil).toBe(0); expect(e.paquetes).toHaveLength(1);
  });
  it("la CPU sin cartuchos cambia a lo que sí tiene", () => {
    const { e, a } = arena(); Object.assign(a, { cpu: true, propio: false }); a.armas.push("fusil"); a.balas.fusil = 30; a.balas.pistola = 0; a.reserva.pistola = 0; pasos(e, 1); expect(a.arma).toBe("fusil");
  });
  it("telaraña pega y da columpio, el repulsor tira al instante, el Mjolnir da un impulso por salto y al acabarse se rompe", () => {
    const { e, a, b } = arena(); Object.assign(b, { x: a.x, z: 8 }); const tira = (arma: "telarana" | "repulsor") => { a.armas = ["pistola", arma]; a.arma = arma; a.balas[arma] = 1; pasos(e, 1); a.e = { ...a.e, tiros: a.e.tiros + 1, v: e.t, yaw: 0, pitch: -0.05 }; pasoArena(e); };
    pasos(e, 0.5); tira("telarana"); expect(e.eventos.filter(x => x.k === "heroe").at(-1)).toMatchObject({ q: [b.id] }); expect(b.pegado).toBeGreaterThan(0); pasoArena(e); expect(a.armas).toEqual(["pistola"]); expect(e.eventos.some(x => x.k === "roto")).toBe(true);
    const v = b.vida; tira("repulsor"); expect(b.vida).toBeLessThan(v);
    a.armas = ["pistola", "telarana"]; a.balas.telarana = 5; pasoArena(e); expect(a.cable).toBe(true);
    a.armas = ["pistola", "martillo"]; a.arma = "martillo"; a.balas.martillo = 40; Object.assign(a, { piso: false, doble: true, y: 20, vy: 0 }); e.eventos.length = 0;
    for (const salta of [1, 2]) { a.e = { ...a.e, salta: a.e.salta + 1 }; pasoArena(e); expect(e.eventos.filter(x => x.k === "avienta"), `salto ${salta}`).toHaveLength(1); }
  });
});
