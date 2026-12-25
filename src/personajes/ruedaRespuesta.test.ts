import { afterEach, describe, expect, it } from "vitest";
import { pedirGesto, reiniciarGestos, estadoGesto } from "../app/animaciones";
import { pedirPoder, reiniciarPoderes } from "../app/poderes";
import { conMovimientos } from "./movimientos";
import type { Catalogo } from "./plano";
import type { FiguraV3, Plano } from "./tipos";

afterEach(() => { reiniciarGestos(); reiniciarPoderes(); });
describe("cada toque del circulo responde", () => {
  it("un saludo corta especial sin esperar enfriamiento", () => {
    expect(pedirGesto("a", "especial", null, 1000)).toBe(true);
    expect(pedirGesto("a", "saludar", null, 1001)).toBe(true);
    expect(estadoGesto("a").gesto).toBe("saludar");
  });
  it("el ultimo poder entra aunque el anterior se pidio hace un milisegundo", () => {
    expect(pedirPoder("a", "uno", 1000)).toBe(true);
    expect(pedirPoder("a", "dos", 1001)).toBe(true);
  });
  it("cuatro gestos usan cuatro clips sin prestar otra familia", () => {
    const plano = { id:"a", familia:"minifig", glb:"https://ejemplo.test/a.glb", clips:{reposo:"IDLE",saludo:"CHEER",victoria:"CHEER",derrota:"KNOCKEDDOWN",especial:"CHEER"}, vida:["CLAP","Shrug"], movs:[], poderes:[] } as unknown as Plano;
    const f = { extensiones:{}, origen:{tipo:"catalogo",personaje:"a"} } as FiguraV3;
    const r = conMovimientos(plano,f,new Map() as Catalogo,null);
    const clips=["saludo","victoria","derrota","especial"].map(k=>r.clipsExt?.[k as "saludo"]?.clip??r.clips[k as "saludo"]);
    expect(new Set(clips).size).toBe(4);
  });
});
