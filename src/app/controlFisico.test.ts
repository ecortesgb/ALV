import { describe, expect, it } from "vitest";
import { controlVisto } from "./controlFisico";

const pad = (id: string, mapping = "standard", connected = true) => ({ id, mapping: mapping as GamepadMappingType, connected });
describe("control de Xbox", () => {
  it("reconoce el de Xbox con los nombres que da cada navegador, y otros por su nombre", () => {
    for (const id of ["Xbox 360 Controller (XInput STANDARD GAMEPAD)", "xinput", "Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)"]) expect(controlVisto([null, pad(id)])).toEqual({ nombre: "Control de Xbox", estandar: true });
    expect(controlVisto([pad("DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c)")])?.nombre).toBe("DualSense Wireless Controller");
    expect(controlVisto([pad("Volante", "")])).toEqual({ nombre: "Volante", estandar: false });
  });
  it("sin control, o con uno desconectado, no hay nada", () => { expect(controlVisto([])).toBeNull(); expect(controlVisto([null, pad("Xbox", "standard", false)])).toBeNull(); });
});
