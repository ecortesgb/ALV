import { describe, expect, it } from "vitest";
import { crearAzar } from "../azar";
import { controlRegalos, crearRegalos, esEstadoRegalos, puedeTomar, type EstadoRegalos } from "./regalos";
const nuevo = (n = 2, semilla = 7) => crearRegalos(Array.from({ length: n }, (_, i) => `j${i}`), crearAzar(semilla));
const tirar = (t: EstadoRegalos) => controlRegalos(t, "tirar", {});
const tomar = (t: EstadoRegalos, regalo: string) => controlRegalos(t, "tomar", { regalo });
function par(): EstadoRegalos {
  for (let s = 1; s < 100; s++) { const t = tirar(nuevo(2, s)); if (t.etapa === "elegir") return t; }
  throw new Error("Sin par");
}
describe("Robo de regalos con dado", () => {
  it("sortea y crea un regalo de color fijo por persona en el centro", () => {
    const t = nuevo(8);
    expect(new Set(t.orden).size).toBe(8);
    expect(t.activo).toBe(t.orden[0]); expect(t.etapa).toBe("tirar"); expect(t.vuelta).toBe(1);
    expect(t.regalos).toHaveLength(8); expect(t.regalos.every(r => r.de === null)).toBe(true);
    expect(new Set(t.regalos.map(r => r.color)).size).toBe(8);
  });
  it("par deja elegir e impar pasa sin regalo", () => {
    const vistos = new Set<string>();
    for (let s = 1; s <= 30; s++) {
      const t0 = nuevo(2, s), t = tirar(t0);
      expect(t.ultimo!.n).toBe(1); expect(t.ultimo!.jugador).toBe(t0.activo);
      expect(t.ultimo!.valor).toBeGreaterThanOrEqual(1); expect(t.ultimo!.valor).toBeLessThanOrEqual(6);
      if (t.ultimo!.valor % 2 === 0) {
        expect(t.etapa).toBe("elegir"); expect(t.activo).toBe(t0.activo); expect(t.ultimo!.que).toBe("eligiendo");
      } else {
        expect(t.etapa).toBe("tirar"); expect(t.activo).toBe(t0.orden[1]); expect(t.ultimo!.que).toBe("nada");
      }
      vistos.add(t.ultimo!.que);
    }
    expect(vistos.size).toBe(2);
  });
  it("toma del centro o de alguien más; nunca propio, inexistente ni fuera de etapa", () => {
    const t = par(), r = t.regalos[0]!;
    const fin = tomar(t, r.id);
    expect(fin.regalos[0]).toEqual({ ...r, de: t.activo });
    expect(fin.ultimo).toMatchObject({ que: "tomo", regalo: r.id, de: null });
    const ajeno: EstadoRegalos = { ...t, regalos: t.regalos.map(x => ({ ...x, de: t.orden[1]! })) };
    expect(tomar(ajeno, r.id).ultimo).toMatchObject({ de: t.orden[1], que: "tomo" });
    const propio: EstadoRegalos = { ...t, regalos: t.regalos.map(x => ({ ...x, de: t.activo })) };
    expect(puedeTomar(propio, r.id)).toBe(false); expect(tomar(propio, r.id)).toBe(propio);
    expect(tomar(t, "no-existe")).toBe(t);
    const t0 = nuevo(); expect(tomar(t0, r.id)).toBe(t0); expect(tirar(t)).toBe(t);
  });
  it("centro vacío permite robar; si todo es propio pasa sin regalos; una opción requiere elección", () => {
    const t = par(), antes = controlRegalos(t, "deshacer", {});
    const vacio = { ...antes, regalos: antes.regalos.map(r => ({ ...r, de: antes.activo })) };
    const n = tirar(vacio); expect(n.ultimo!.que).toBe("sin-regalos"); expect(n.activo).toBe(n.orden[1]);
    const ajeno = { ...antes, regalos: antes.regalos.map(r => ({ ...r, de: antes.orden[1]! })) };
    expect(tirar(ajeno).etapa).toBe("elegir");
    const unica = { ...t, regalos: t.regalos.map((r, i) => ({ ...r, de: i ? t.activo : null })) };
    expect(unica.regalos.filter(r => puedeTomar(unica, r.id))).toHaveLength(1);
    expect(tomar(unica, unica.regalos[0]!.id).ultimo!.que).toBe("tomo");
  });
  it("deshacer elección y tirada restaura el mismo número y n", () => {
    const t = par(), elegido = tomar(t, t.regalos[0]!.id);
    expect(controlRegalos(elegido, "deshacer", {})).toEqual(t);
    const antes = controlRegalos(t, "deshacer", {}); expect(tirar(antes)).toEqual(t);
    expect(controlRegalos(antes, "deshacer", {})).toBe(antes);
  });
  for (const n of [2, 8]) it(`tres tiradas por persona con ${n}, deterministas y máximo 24`, () => {
    function jugar() {
      let t = nuevo(n); const cuenta: Record<string, number> = {};
      while (t.etapa !== "final") {
        if (t.etapa === "tirar") { cuenta[t.activo!] = (cuenta[t.activo!] ?? 0) + 1; t = tirar(t); }
        else t = tomar(t, t.regalos.find(r => puedeTomar(t, r.id))!.id);
      }
      expect(Object.values(cuenta)).toEqual(Array(n).fill(3)); expect(t.tiradas).toBe(n * 3);
      expect(t.tiradas).toBeLessThanOrEqual(24); expect(t.activo).toBeNull(); expect(tirar(t)).toBe(t);
      return t;
    }
    expect(jugar()).toEqual(jugar());
  });
  it("acumula varios regalos y deja robar el mismo sin congelarlo", () => {
    let t = par();
    const activo = t.activo!;
    for (const regalo of t.regalos) {
      t = tomar({ ...t, activo, etapa: "elegir" }, regalo.id);
    }
    expect(t.regalos.filter(r => r.de === activo)).toHaveLength(2);
    const id = t.regalos[0]!.id;
    for (let robo = 0; robo < 8; robo++) {
      const quien = t.orden.find(j => j !== t.regalos[0]!.de)!;
      const elegir: EstadoRegalos = { ...t, activo: quien, etapa: "elegir" };
      expect(puedeTomar(elegir, id)).toBe(true);
      t = tomar(elegir, id);
      expect(t.regalos[0]!.de).toBe(quien);
    }
  });
  it("la ultima tirada par espera su eleccion para terminar", () => {
    let ultima: EstadoRegalos | undefined;
    for (let semilla = 1; semilla < 100 && !ultima; semilla++) {
      let t = nuevo(2, semilla);
      while (t.tiradas < 6) {
        t = t.etapa === "tirar" ? tirar(t) : tomar(t, t.regalos.find(r => puedeTomar(t, r.id))!.id);
      }
      if (t.etapa === "elegir") ultima = t;
    }
    expect(ultima!.etapa).toBe("elegir");
    expect(ultima!.ultimo!.n).toBe(6);
    const final = tomar(ultima!, ultima!.regalos.find(r => puedeTomar(ultima!, r.id))!.id);
    expect(final.etapa).toBe("final");
    expect(final.ultimo!.que).toBe("tomo");
    expect(final.tiradas).toBe(6);
  });
  it("rechaza estado viejo sin romper ni aceptar controles", () => {
    const viejo = { juego: "regalos", etapa: "jugando", regalos: [], historial: [] };
    expect(esEstadoRegalos(viejo)).toBe(false); expect(esEstadoRegalos(nuevo())).toBe(true);
    expect(controlRegalos(viejo as unknown as EstadoRegalos, "tirar", {})).toBe(viejo);
  });
});
