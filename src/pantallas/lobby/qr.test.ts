// El QR se lee con la cámara: margen completo, pocos cuadros y sin huecos (Elías, 26 dic: «el qr de inicio no se lee»).
import { describe, expect, it } from "vitest";
import qrcode from "qrcode-generator";
import { MARGEN_QR, trazoQr } from "./Cast";

const LIGA = "https://ecortesgb.github.io/ALV/#/control/ABCDEFGHJKLMNPQRSTUVWXYZ";
describe("QR", () => {
  it("deja 4 cuadros blancos y la liga de la tele cabe en 33 cuadros", () => {
    expect(MARGEN_QR).toBe(4);
    expect(trazoQr(LIGA).n).toBe(33);
  });
  it("las tiras pintan exactamente los cuadros negros del código", () => {
    const { n, d } = trazoQr(LIGA), q = qrcode(0, "L"); q.addData(LIGA); q.make();
    const pintado = new Set<string>();
    for (const m of d.matchAll(/M(\d+) (\d+)h(\d+)/g)) for (let i = 0; i < +m[3]!; i++) pintado.add(`${+m[1]! + i},${m[2]}`);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) expect(pintado.has(`${x},${y}`)).toBe(q.isDark(y, x));
  });
});
