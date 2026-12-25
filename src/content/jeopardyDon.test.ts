import { expect, it } from "vitest";
import { FRASES_JEOPARDY, fraseJeopardy, type HechoJeopardy } from "./jeopardyDon";
import { GRABADAS } from "./narradorVoz";

it("las frases del Jeopardy existen grabadas, sin repetir la anterior y sin pícaras en tono familiar", () => {
  for (const h of Object.keys(FRASES_JEOPARDY) as HechoJeopardy[]) {
    for (const v of FRASES_JEOPARDY[h]) expect(GRABADAS.some(g => g.v === v), v).toBe(true);
    for (let i = 0; i < 40; i++) {
      const g = fraseJeopardy(h, "familiar", FRASES_JEOPARDY[h][0], () => i / 40);
      expect(g.p).toBeFalsy(); expect(g.v).not.toBe(FRASES_JEOPARDY[h][0]);
    }
  }
});
