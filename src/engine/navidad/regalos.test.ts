import { describe, expect, it } from "vitest";
import { crearAzar } from "../azar";
import { MAX_ROBOS, controlRegalos, crearRegalos, limpiarDesc, puedeRobar, type EstadoRegalos } from "./regalos";

const J = ["ana", "beto", "caro", "dani"];
const nuevo = (primeroCambia = true) => crearRegalos(J, crearAzar(7), primeroCambia);
const abrir = (t: EstadoRegalos, desc = "Taza") => controlRegalos(t, "abrir", { desc });
const robar = (t: EstadoRegalos, regalo: string) => controlRegalos(t, "robar", { regalo });

describe("Robo de regalos", () => {
  it("sortea el orden y empieza el primero", () => {
    const t = nuevo();
    expect([...t.orden].sort()).toEqual([...J].sort());
    expect(t.activo).toBe(t.orden[0]);
    expect(t.etapa).toBe("jugando");
  });

  it("abrir crea el regalo del activo y pasa al siguiente", () => {
    const t = abrir(nuevo(), "  Taza de Santa  ");
    expect(t.regalos).toEqual([{ id: "r1", desc: "Taza de Santa", de: t.orden[0], robos: 0 }]);
    expect(t.activo).toBe(t.orden[1]);
  });

  it("no abre sin descripción y recorta a 40", () => {
    const t = nuevo();
    expect(abrir(t, "")).toBe(t);
    expect(abrir(t, "    ")).toBe(t);
    expect(controlRegalos(t, "abrir", {})).toBe(t);
    expect(abrir(t, "x".repeat(300)).regalos[0]!.desc).toHaveLength(40);
    expect(limpiarDesc("<b>hola</b>")).toBe("<b>hola</b>"); // se muestra como texto, no se interpreta
  });

  it("robar pasa el regalo, suma un robo y deja activa a la persona robada", () => {
    let t = abrir(nuevo());
    const [p0, p1] = t.orden as [string, string];
    t = robar(t, "r1");
    expect(t.regalos[0]).toMatchObject({ de: p1, robos: 1 });
    expect(t.activo).toBe(p0);
    expect(t.prohibido).toBe("r1");
  });

  it("no se puede robar de vuelta el que te acaban de quitar, ni uno propio, ni uno que no existe", () => {
    let t = abrir(nuevo());
    t = robar(t, "r1");
    expect(robar(t, "r1")).toBe(t);
    expect(robar(t, "r9")).toBe(t);
    const t2 = abrir(t, "Calcetines"); // p0 abre r2; ahora le toca a orden[2]
    expect(t2.activo).toBe(t2.orden[2]);
    const t3 = robar(t2, "r2");
    expect(robar(t3, "r2")).toBe(t3); // prohibido
  });

  it("con 3 robos queda congelado", () => {
    let t = abrir(nuevo());          // p0: r1
    t = robar(t, "r1");               // p1 roba (1); p0 activo
    t = abrir(t, "Bufanda");          // p0: r2; turno de p2
    t = robar(t, "r1");               // p2 roba r1 (2); p1 activo
    t = abrir(t, "Galletas");         // p1: r3; turno de p3
    t = robar(t, "r1");               // p3 roba r1 (3): congelado; p2 activo
    expect(t.regalos[0]!.robos).toBe(MAX_ROBOS);
    expect(puedeRobar(t, "r1")).toBe(false);
    expect(robar(t, "r1")).toBe(t);
  });

  it("al final el primero puede cambiar o quedarse", () => {
    let t = nuevo();
    for (let i = 0; i < J.length; i++) t = abrir(t, `Regalo ${i}`);
    expect(t.etapa).toBe("cambio-final");
    expect(t.activo).toBe(t.orden[0]);
    const cambio = robar(t, "r2");
    expect(cambio.etapa).toBe("final");
    expect(cambio.regalos.find(r => r.id === "r2")!.de).toBe(t.orden[0]);
    expect(cambio.regalos.find(r => r.id === "r1")!.de).toBe(t.orden[1]);
    expect(controlRegalos(t, "quedarse", {}).etapa).toBe("final");
  });

  it("sin «el primero cambia», termina al abrir el último", () => {
    let t = nuevo(false);
    for (let i = 0; i < J.length; i++) t = abrir(t, `Regalo ${i}`);
    expect(t.etapa).toBe("final");
    expect(t.activo).toBeNull();
  });

  it("deshacer regresa exactamente al paso anterior; sin pasos no hace nada", () => {
    const t0 = nuevo();
    expect(controlRegalos(t0, "deshacer", {})).toBe(t0);
    const t1 = abrir(t0);
    const t2 = robar(t1, "r1");
    const atras = controlRegalos(t2, "deshacer", {});
    expect({ ...atras, historial: [] }).toEqual({ ...t1, historial: [] });
    const atras2 = controlRegalos(atras, "deshacer", {});
    expect({ ...atras2, historial: [] }).toEqual({ ...t0, historial: [] });
  });

  it("una partida de 8 con robos al azar siempre termina con un regalo distinto para cada quien", () => {
    for (let s = 1; s <= 40; s++) {
      const az = crearAzar(s), js = Array.from({ length: 8 }, (_, i) => `j${i}`);
      let t = crearRegalos(js, az, s % 2 === 0);
      for (let paso = 0; paso < 500 && t.etapa !== "final"; paso++) {
        const robables = t.regalos.filter(r => puedeRobar(t, r.id));
        const n = robables.length && az.siguiente() < 0.5 ? robar(t, az.elegir(robables).id)
          : t.etapa === "cambio-final" ? controlRegalos(t, "quedarse", {}) : abrir(t, `R${paso}`);
        expect(n).not.toBe(t);
        t = n;
      }
      expect(t.etapa).toBe("final");
      expect(new Set(t.regalos.map(r => r.de)).size).toBe(8);
      expect(t.regalos).toHaveLength(8);
    }
  });
});
