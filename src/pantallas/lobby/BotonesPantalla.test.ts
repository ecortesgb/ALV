import { expect, it } from "vitest";
import { aparatoDe } from "./BotonesPantalla";
it("reconoce el aparato para dar los pasos correctos", () => {
  expect(aparatoDe("Mozilla/5.0 (Linux; Android 14) Chrome/130", 5)).toBe("android");
  expect(aparatoDe("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)", 5)).toBe("iphone");
  expect(aparatoDe("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 5)).toBe("iphone"); // iPad
  expect(aparatoDe("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 0)).toBe("compu");
});
