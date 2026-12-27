import { describe, expect, it } from "vitest";
import { controlVisto, enOrden } from "./controlFisico";

const pad = (id: string, mapping = "standard", connected = true) => ({ id, mapping: mapping as GamepadMappingType, connected, axes: [0, 0, 0, 0], buttons: [] });
describe("control de Xbox", () => {
  it("reconoce el de Xbox con los nombres que da cada navegador, y otros por su nombre", () => {
    for (const id of ["Xbox 360 Controller (XInput STANDARD GAMEPAD)", "xinput", "Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)"]) expect(controlVisto([null, pad(id)])).toEqual({ nombre: "Control de Xbox", estandar: true });
    expect(controlVisto([pad("DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c)")])?.nombre).toBe("DualSense Wireless Controller");
    expect(controlVisto([pad("Volante", "")])).toEqual({ nombre: "Volante", estandar: false });
  });
  it("ordena el de Xbox que llega crudo por Bluetooth en Windows", () => {
    const de = (puestos: number[], ejes: Record<number, number> = {}) => ({ id: "Unknown Gamepad (Vendor: 045e Product: 0b13)", mapping: "", connected: true,
      axes: [0, 0, 0, -1, -1, 0, 0, 0, 0, 1227133568].map((v, i) => ejes[i] ?? v), buttons: Array.from({ length: 15 }, (_, i) => ({ pressed: puestos.includes(i), value: puestos.includes(i) ? 1 : 0 })) });
    const ap = (p: ReturnType<typeof de>) => enOrden(p).buttons.flatMap((b, i) => (b.pressed ? [i] : []));
    expect(ap(de([]))).toEqual([]);
    expect([0, 1, 3, 4, 6, 7, 10, 11, 12].map(b => ap(de([b]))[0])).toEqual([0, 1, 2, 3, 4, 5, 8, 9, 16]);
    expect([ap(de([], { 3: 1 })), ap(de([], { 4: 1 }))]).toEqual([[6], [7]]);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(k => ap(de([], { 9: (k * 2) / 7 - 1 })))).toEqual([[12], [12, 15], [15], [13, 15], [13], [13, 14], [14], [12, 14]]);
    expect(ap(de([], { 9: 0 }))).toEqual([]);
    expect(enOrden(de([], { 2: .5, 5: -.7 })).axes).toEqual([0, 0, .5, -.7]);
    expect(controlVisto([de([])])).toEqual({ nombre: "Control de Xbox", estandar: true });
  });
  it("sin control, o con uno desconectado, no hay nada", () => { expect(controlVisto([])).toBeNull(); expect(controlVisto([null, pad("Xbox", "standard", false)])).toBeNull(); });
});
