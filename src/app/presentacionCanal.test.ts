import { describe, expect, it, vi } from "vitest";
import { alSaltar, avisarSalto } from "./presentacionCanal";

// Sin nube: el canal va por BroadcastChannel, como en la demostración.
vi.mock("../servicios/cliente", () => ({ cliente: null, hayNube: false }));

const espera = (ms: number) => new Promise(r => setTimeout(r, ms));

describe("Saltar la presentación", () => {
  it("el aviso llega y se puede dejar de escuchar", async () => {
    const f = vi.fn();
    const cerrar = alSaltar("S9", f);
    avisarSalto("S9"); await espera(50);
    expect(f).toHaveBeenCalledTimes(1);
    cerrar(); avisarSalto("S9"); await espera(50);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("no llega a otra sala", async () => {
    const f = vi.fn(); const cerrar = alSaltar("S1", f);
    avisarSalto("S2"); await espera(50);
    expect(f).not.toHaveBeenCalled(); cerrar();
  });
});
