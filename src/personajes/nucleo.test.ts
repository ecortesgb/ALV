// Núcleo del sistema de personajes nuevo: ficha, figura v3, resolver a plano, compatibilidad y lógicas del motor.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { opciones, poner, quitar, type Piezas } from "./compat";
import { leerFicha, logicasQueFaltan } from "./ficha";
import { apodo, deCatalogo, leerFigura } from "./figura";
import { resolver, resolverClips, type Catalogo } from "./plano";
import type { Ficha, FiguraV3, Pieza } from "./tipos";

const FICHA = {
  id: "iron-man", nombre: "Iron Man", saga: "marvel", grupo: "avengers", bando: "heroe", familia: "minifig", rig: "esqueleto",
  glb: "iron-man.glb", fotos: { tarjeta: "iron-man-tarjeta.webp", busto: "iron-man-busto.webp" },
  huesos: { raiz: "Character", cadera: "Hips", torso: "Spine2", cuello: "Neck", cabeza: "Head", mano_der: "RightHand", mano_izq: "LeftHand" },
  animaciones: { mapa: { reposo: "Idle", entrada: "Fly_Intro", especial: "ChestBlast" }, respaldo: { saludo: "entrada" }, vida: ["Tiptoe"], sentado: null },
  medidas: { altura: 0.4, pies_en_cero: true, frente: "+Z" },
  carga: { colores_srgb: true, rugosidad: 0.4, metal: ["oro"] },
  origen: { fuente: "juego", juego: "LEGO Marvel Super Heroes", personaje_juego: "ironman", herramienta: "Figure Forge" },
  publica: false, calidad: { estado: "jugable" },
};
const ficha = (cambio: Record<string, unknown> = {}) => ({ ...structuredClone(FICHA), ...cambio });
const buena = (x = ficha()): Ficha => { const r = leerFicha(x); if (!r.ok) throw new Error(r.errores.join(", ")); return r.ficha; };

describe("ficha de producción", () => {
  it("acepta la ficha del contrato", () => expect(leerFicha(ficha()).ok).toBe(true));
  it("bloque juego opcional (§3, Codex 2026-11-26): sin él sigue valiendo; con él, solo <id>-juego.glb y acciones conocidas", () => {
    expect(buena().juego).toBeUndefined();
    const j = buena(ficha({ juego: { glb: "iron-man-juego.glb", clips: { caminar: "Walk", saltar: "Jump", ko: "KNOCKEDDOWN" } } }));
    expect(j.juego).toEqual({ glb: "iron-man-juego.glb", clips: { caminar: "Walk", saltar: "Jump", ko: "KNOCKEDDOWN" } });
    for (const malo of [{ glb: "otro-juego.glb", clips: { caminar: "Walk" } }, { glb: "../iron-man-juego.glb", clips: { caminar: "Walk" } },
      { glb: "iron-man-juego.glb", clips: { volar: "Fly" } }, { glb: "iron-man-juego.glb", clips: {} }, { glb: "iron-man-juego.glb", clips: { caminar: "<script>" } }]) {
      expect(leerFicha(ficha({ juego: malo })).ok, JSON.stringify(malo)).toBe(false);
    }
  });
  it("rechaza lo que no cuadra", () => {
    for (const malo of [{ id: "Iron Man" }, { familia: "gigante" }, { rig: "rigido" }, { glb: "../../secreto.glb" }, { glb: "https://x.com/a.glb" },
      { glb: "C:\\a.glb" }, { bando: "malo" }, { publica: true }, { calidad: { estado: "listo" } }]) {
      expect(leerFicha(ficha(malo)).ok, JSON.stringify(malo)).toBe(false);
    }
    expect(leerFicha(null).ok).toBe(false);
    expect(leerFicha(ficha({ animaciones: { mapa: {}, respaldo: {}, vida: [], sentado: null } })).ok).toBe(false); // sin reposo
    expect(leerFicha(ficha({ huesos: { raiz: "Character" } })).ok).toBe(false); // sin cabeza
  });
  it("solo las fichas de prueba pueden apuntar a otra carpeta", () => {
    const f = ficha({ glb: "../../referencias/hulk/hulk.glb" });
    expect(leerFicha(f).ok).toBe(false);
    expect(leerFicha(f, { rutasLibres: true }).ok).toBe(true);
  });
  it("acabado de plástico (Forge): solo si la ficha lo pide, y con nombres válidos", () => {
    expect(buena().carga).not.toHaveProperty("acabado");
    const carga = (x: object) => ficha({ carga: { colores_srgb: false, rugosidad: null, metal: [], ...x } });
    expect(buena(carga({ acabado: "plastico", satinado: ["ldraw-9103"] })).carga).toEqual({ colores_srgb: false, rugosidad: null, metal: [], acabado: "plastico", satinado: ["ldraw-9103"] });
    expect(buena(carga({ grano: { "ldraw-9104": 0.7 } })).carga.grano).toEqual({ "ldraw-9104": 0.7 });
    for (const malo of [{ grano: { "ldraw-9104": 5 } }, { grano: ["ldraw-9104"] }, { grano: { "<b>": 1 } }, { acabado: "cromo" }, { acabado: "plastico", satinado: ["<b>"] }]) expect(leerFicha(carga(malo)).ok, JSON.stringify(malo)).toBe(false);
  });
  it("dice qué lógicas faltan", () => expect(logicasQueFaltan(buena())).toEqual(["saludo", "victoria", "derrota"]));
});

describe("lógicas a clips", () => {
  it("usa la propia, luego su respaldo y luego el de la familia", () => {
    expect(resolverClips(buena())).toEqual({
      reposo: "Idle", entrada: "Fly_Intro", especial: "ChestBlast",
      saludo: "Fly_Intro",   // respaldo del personaje: saludo → entrada
      victoria: "Idle",      // familia: victoria → reposo
      derrota: "Idle",
    });
  });
  it("no se cicla", () => {
    const f = buena(ficha({ animaciones: { mapa: { reposo: "Idle" }, respaldo: { saludo: "victoria", victoria: "saludo" }, vida: [], sentado: null } }));
    expect(resolverClips(f).saludo).toBeUndefined();
  });
});

describe("figura v3", () => {
  it("se crea desde el catálogo y conserva el estilo de movimiento", () => {
    const antes = { ...deCatalogo(buena()), momentos: { paquete: "vuelo", espera: "flotar", victoria: "despegue", derrota: "x", punto: "y" } };
    const f = deCatalogo(buena(), antes);
    expect(f.origen).toEqual({ tipo: "catalogo", personaje: "iron-man", version: "base", revision: 1 });
    expect(f.momentos.paquete).toBe("vuelo");
    expect(leerFigura(f)).toEqual(f);
  });
  it("rechaza lo que no es v3 o viene inflado", () => {
    const f = deCatalogo(buena());
    expect(leerFigura({ ...f, version: 2 })).toBeNull();
    expect(leerFigura({ ...f, familia: "otra" })).toBeNull();
    expect(leerFigura({ ...f, piezas: { pierna: { id: "x1" } } })).toBeNull();
    expect(leerFigura({ ...f, extensiones: { relleno: "x".repeat(9000) } })).toBeNull();
    expect(leerFigura("hola")).toBeNull();
  });
  it("el apodo se limpia", () => {
    const f = deCatalogo(buena());
    expect(apodo({ ...f, extensiones: { alv: { apodo: "  Tony\nStark del futuro y más allá " } } })).toBe("TonyStark del futuro y m");
  });
});

describe("plano", () => {
  const cat: Catalogo = new Map([["iron-man", { ficha: buena(), base: "http://127.0.0.1:4193/catalogo/iron-man/" }]]);
  it("resuelve la URL, la escala y los clips", () => {
    const p = resolver("ana", deCatalogo(buena()), cat)!;
    expect(p.glb).toBe("http://127.0.0.1:4193/catalogo/iron-man/iron-man.glb");
    expect(p.huesos.cabeza).toBe("Head");
    expect(p.clips.especial).toBe("ChestBlast");
    expect(p.escala).toBeGreaterThan(0);
  });
  it("sin el personaje en el catálogo no hay plano", () => {
    const otra: FiguraV3 = { ...deCatalogo(buena()), origen: { tipo: "catalogo", personaje: "hulk", version: "base", revision: 1 } };
    expect(resolver("ana", otra, cat)).toBeNull();
  });
});

describe("compatibilidad", () => {
  const pz = (id: string, parte: Pieza["parte"], extra: Partial<Pieza> = {}): Pieza =>
    ({ id, nombre: id, familia: "minifig", parte, glb: id + ".glb", clase: [], ocupa: [], requiere: [], excluye: [], basico: false, publica: false, ...extra });
  const piezas: Piezas = new Map([
    pz("torso-liso", "torso", { clase: ["cuello-capa"], basico: true }),
    pz("torso-armadura", "torso", { basico: true }),
    pz("capa-superman", "capa", { ocupa: ["espalda", "nuca"], requiere: ["cuello-capa"] }),
    pz("mochila", "mochila", { ocupa: ["espalda"] }),
    pz("pelo-largo", "cabello", { clase: ["pelo-largo"], ocupa: ["craneo"] }),
    pz("casco-cerrado", "sombrero", { ocupa: ["craneo", "cara"] }),
    pz("capa-hulk", "capa", { familia: "bigfig" }),
  ].map(p => [p.id, p]));
  const base: FiguraV3 = { version: 3, familia: "minifig", origen: { tipo: "creado" }, piezas: {}, momentos: { paquete: null, espera: "a", victoria: "b", derrota: "c", punto: "d" }, extensiones: {} };

  it("la capa necesita un torso que la sostenga", () => {
    expect(poner(base, "capa-superman", piezas)).toBeNull();
    const con = poner(base, "torso-liso", piezas)!.figura;
    expect(poner(con, "capa-superman", piezas)!.figura.piezas.capa).toEqual({ id: "capa-superman" });
  });
  it("lo que ocupa el mismo espacio se quita, con aviso", () => {
    let f = poner(base, "torso-liso", piezas)!.figura;
    f = poner(f, "capa-superman", piezas)!.figura;
    const r = poner(f, "mochila", piezas)!;
    expect(r.quitadas).toEqual(["capa-superman"]);
    expect(r.aviso).toBe(true);
    expect(r.figura.piezas.capa).toBeUndefined();
  });
  it("cambiar una pieza de la misma parte no avisa", () => {
    const f = poner(base, "torso-liso", piezas)!.figura;
    const r = poner(f, "torso-armadura", piezas)!;
    expect(r.aviso).toBe(false);
    expect(r.quitadas).toEqual(["torso-liso"]);
  });
  it("quitar el torso se lleva la capa", () => {
    let f = poner(base, "torso-liso", piezas)!.figura;
    f = poner(f, "capa-superman", piezas)!.figura;
    const r = quitar(f, "torso", piezas);
    expect(r.quitadas).toEqual(["torso-liso", "capa-superman"]);
    expect(r.aviso).toBe(true);
  });
  it("opciones da el estado y el motivo; otra familia no aparece", () => {
    const f = poner(base, "pelo-largo", piezas)!.figura;
    const ops = opciones(f, "capa", piezas);
    expect(ops.map(o => [o.pieza.id, o.estado])).toEqual([["capa-superman", "no"]]);
    expect(opciones(f, "sombrero", piezas)[0]).toMatchObject({ estado: "disponible", motivo: "Se quita: pelo-largo" });
    expect(opciones(base, "torso", piezas, true).length).toBe(2);
  });
  it("no cambia la figura original", () => {
    const copia = structuredClone(base);
    poner(base, "torso-liso", piezas);
    expect(base).toEqual(copia);
  });
});

describe("lógicas del motor (tools/personajes/logicas.js)", () => {
  const ctx: Record<string, unknown> = {};
  ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(readFileSync("tools/personajes/logicas.js", "utf8"), ctx);
  const L = ctx.LogicasALV as { logicaDe(c: unknown): string; LOGICAS: string[]; velocidadClip(v?: unknown): number };
  it("vida no repite el clip efectivo aunque tenga otro alias", () => {
    const elegir = (ctx.LogicasALV as { elegirVida(op: {cual:string;clip:string}[],ultimo:string,azar:number):string|null }).elegirVida;
    expect(elegir([{cual:"victoria",clip:"CHEER"},{cual:"CHEER",clip:"CHEER"},{cual:"CLAP",clip:"CLAP"}],"CHEER",0)).toBe("CLAP");
    expect(elegir([{cual:"victoria",clip:"CHEER"}],"CHEER",0)).toBeNull();
  });
  it("una acción que ya terminó se reinicia aunque todavía se esté apagando; a media animación sube desde su peso (E3)", () => {
    const R = (ctx.LogicasALV as { debeReiniciar(esActual: boolean, peso: number, terminada: boolean): boolean }).debeReiniciar;
    expect(R(false, 0.6, true)).toBe(true);   // WAVE pedido a 0.1 s de terminar: antes se quedaba en su último cuadro
    expect(R(false, 0.6, false)).toBe(false); // se apagaba a media animación: sigue desde su tiempo y su peso
    expect(R(false, 0, false)).toBe(true);    // sin peso: desde el principio
    expect(R(true, 1, false)).toBe(true);     // la misma que suena (lógica de bucle): como siempre
  });
  describe("brazos que se meten en el cuerpo", () => {
    type P = [number, number, number];
    const { apartarBrazo: A, giroHacia: G } = ctx.LogicasALV as {
      apartarBrazo(puntos: P[], hombro: P, torso: P[], cabeza: { base: P; eje: P } | null, lado: number, s: number, memoria?: { salida?: number[] | null }): number[] | null;
      giroHacia(de: number[], a: number[], tope: number): number[];
    };
    // Torso de 14 cm de ancho abajo, 8 arriba y 7.5 de fondo, viendo a +z; el brazo izquierdo sale de +x.
    const torso: P[] = [[0.045, 0.1, 0.037], [-0.045, 0.1, 0.037], [0.045, 0.1, -0.037], [-0.045, 0.1, -0.037], [0.072, 0, 0.037], [-0.072, 0, 0.037], [0.072, 0, -0.037], [-0.072, 0, -0.037]];
    const hombro: P = [0.065, 0.085, 0], cabeza = { base: [0, 0.12, 0] as P, eje: [0, 1, 0] as P };
    const girado = (q: number[], p: P): P => {
      const [x, y, z, w] = q as [number, number, number, number], a = p[0] - hombro[0], b = p[1] - hombro[1], c = p[2] - hombro[2];
      const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
      return [a + w * tx + y * tz - z * ty + hombro[0], b + w * ty + z * tx - x * tz + hombro[1], c + w * tz + x * ty - y * tx + hombro[2]];
    };
    const angulo = (q: number[]) => 2 * Math.acos(Math.min(1, Math.abs(q[3]!)));
    it("la mano metida en el pecho sale por enfrente y el largo del brazo no cambia", () => {
      const mano: P = [0.02, 0.04, 0.022], q = A([mano], hombro, torso, cabeza, 1, 1)!, m = girado(q, mano);
      expect(m[2]).toBeGreaterThan(0.037 - 0.0045);
      expect(Math.hypot(m[0] - hombro[0], m[1] - hombro[1], m[2] - hombro[2])).toBeCloseTo(Math.hypot(0.045, 0.045, 0.022), 6);
    });
    it("la que entró por la espalda sale por la espalda", () => {
      const mano: P = [0.02, 0.04, -0.022];
      expect(girado(A([mano], hombro, torso, cabeza, 1, 1)!, mano)[2]).toBeLessThan(-0.037 + 0.0045);
    });
    it("la que se mete en la cabeza sale de la cabeza", () => {
      const mano: P = [0.035, 0.16, 0.02], m = girado(A([mano], hombro, torso, cabeza, 1, 1)!, mano);
      expect(Math.hypot(m[0], m[2])).toBeGreaterThan(0.053 - 0.0045);
    });
    it("no toca la que está afuera ni la que apenas roza", () => {
      expect(A([[0.02, 0.04, 0.09]], hombro, torso, cabeza, 1, 1)).toBeNull();
      expect(A([[0.02, 0.04, 0.035]], hombro, torso, cabeza, 1, 1)).toBeNull();
    });
    it("nunca gira el brazo más del tope, por hundida que esté la mano", () => {
      for (const z of [-0.03, -0.01, 0, 0.01, 0.03]) for (const x of [-0.05, 0, 0.05]) {
        const q = A([[x, 0.03, z]], hombro, torso, cabeza, 1, 1); if (q) expect(angulo(q)).toBeLessThanOrEqual(0.9 + 1e-6);
      }
    });
    it("a media profundidad sigue saliendo por donde venía", () => {
      const adelante = {}, atras = {};
      A([[0.02, 0.04, 0.02]], hombro, torso, cabeza, 1, 1, adelante); A([[0.02, 0.04, -0.02]], hombro, torso, cabeza, 1, 1, atras);
      const medio: P = [0.02, 0.04, 0];
      expect(girado(A([medio], hombro, torso, cabeza, 1, 1, adelante)!, medio)[2]).toBeGreaterThan(0);
      expect(girado(A([medio], hombro, torso, cabeza, 1, 1, atras)!, medio)[2]).toBeLessThan(0);
    });
    it("el giro avanza sin pasar del tope y llega exacto cuando le alcanza", () => {
      const meta = [0, Math.sin(0.4), 0, Math.cos(0.4)];
      expect(angulo(G([0, 0, 0, 1], meta, 0.1))).toBeCloseTo(0.1, 6);
      expect(G([0, 0, 0, 1], meta, 2)).toEqual(meta);
      expect(angulo(G([0, 0, 0, 1], meta.map(x => -x), 0.1))).toBeCloseTo(0.1, 6); // el mismo giro con el signo contrario
    });
    it("el motor la aplica en cada cuadro, después del mezclador, y la copia publicada es igual", () => {
      const m = readFileSync("tools/personajes/motor-personajes.js", "utf8");
      expect(m).toMatch(/brazos\.soltar\(\); const r = avanzar\(dt\); brazos\.apartar\(dt\); return r;/);
      for (const f of ["logicas.js", "motor-personajes.js"]) expect(readFileSync("public/personajes/" + f, "utf8"), f).toBe(readFileSync("tools/personajes/" + f, "utf8"));
    });
  });
  it("el festejo que atraviesa la cabeza se cambia por el limpio, salvo en gigantes o si la figura no lo trae", () => {
    const C = (ctx.LogicasALV as { clipLimpio(c: string | undefined, f: string, t: (n: string) => boolean): string | undefined }).clipLimpio;
    expect(C("CELEBRATION3", "minifig", n => n === "CHEER")).toBe("CHEER");
    expect(C("CELEBRATION3", "minifig", () => false)).toBe("CELEBRATION3");
    expect(C("CELEBRATION3", "bigfig", () => true)).toBe("CELEBRATION3");
    expect(C("TAUNT1", "minifig", () => true)).toBe("TAUNT1");
    expect(C(undefined, "minifig", () => true)).toBeUndefined();
    for (const d of ["tools", "public"]) {
      expect(readFileSync(d + "/personajes/motor-personajes.js", "utf8"), d).toMatch(/clips\[l\] = L\.clipLimpio\(/);
      expect(readFileSync(d + "/personajes/minijuegos/figuras-mj.js", "utf8"), d).toMatch(/LogicasALV\.clipLimpio\(mapa\.victoria/);
    }
  });
  it("los dientes sueltos no se dibujan ni vuelven al pegar una cara como pieza", () => {
    for (const d of ["tools", "public"]) {
      const js = readFileSync(d + "/personajes/motor-personajes.js", "utf8");
      expect(js, d).toMatch(/if \(o\.userData\.alvDientes\) \{ o\.visible = false; o\.userData\.alvFuera = true; return; \}/);
      expect(js, d).toContain("c.visible = !c.userData.alvFuera;");
    }
  });
  it("los clips del juego van siempre a velocidad 1, aunque el perfil o el gesto pidan otra (cómico 1.22, tímido 0.82)", () => {
    for (const v of [1.22, 1.15, 0.82, 0.5, 1.6, undefined, NaN]) expect(L.velocidadClip(v)).toBe(1);
    // Las dos escenas que dibujan figuras v3 la usan (app: adaptador de escena.js; galería y «Mi personaje»: escena-personajes.js).
    // (El camino v2 de escena.js conserva su velocidad: es para las tablas rígidas del motor viejo.)
    for (const f of ["tools/minifig/escena.js", "public/minifig/escena.js"]) { const js = readFileSync(f, "utf8"); expect(js, f).toMatch(/const vel = Lg && Lg\.velocidadClip \? Lg\.velocidadClip\(op\.vel\) : 1;/); expect(js, f).toMatch(/e\.v3\.tocar\(clip, \{ vel \}\)\) && !e\.v3\.tocar\(l, \{ vel, \.\.\.mz \}\)/); }
    for (const f of ["tools/personajes/escena-personajes.js", "public/personajes/escena-personajes.js"]) expect(readFileSync(f, "utf8"), f).toMatch(/p\.tocar\(d\.cual, \{ vel: window\.LogicasALV && window\.LogicasALV\.velocidadClip \? window\.LogicasALV\.velocidadClip\(d\.vel\) : 1 \}\)/);
  });
  describe("transformación (Banner ↔ Hulk)", () => {
    type Paso = { alto: number; ancho: number; giro: number; brillo: number; tiembla: number; fin: boolean };
    const T = ctx.LogicasALV as { transformacion(a: number, b: number, t: number, cambio: number | null): Paso; cargaTransformacion(a: number, b: number): number };
    const recorrer = (a: number, b: number) => {
      const c = T.cargaTransformacion(a, b), antes: Paso[] = [], despues: Paso[] = [];
      for (let t = 0; t <= c; t += 0.01) antes.push(T.transformacion(a, b, t, null));
      for (let t = c; t <= c + 1; t += 0.01) despues.push(T.transformacion(a, b, t, c));
      return { c, antes, despues };
    };
    it("crece desde la altura de Banner hasta la de Hulk sin desaparecer nunca", () => {
      const { antes, despues } = recorrer(2.65, 4.1);
      expect(antes[0]!.alto).toBeCloseTo(2.65, 5);
      expect(Math.min(...antes.map(x => x.alto), ...despues.map(x => x.alto))).toBeGreaterThanOrEqual(2.65 - 1e-6);
      expect(Math.max(...despues.map(x => x.alto))).toBeLessThan(4.1 * 1.15); // rebote chico: cabe en la cámara
      expect(despues.at(-1)).toMatchObject({ fin: true, giro: 0, brillo: 0 });
      expect(despues.at(-1)!.alto).toBeCloseTo(4.1, 5);
    });
    it("Hulk se achica hasta Banner, y nunca baja de su altura más de lo que dura el rebote", () => {
      const { antes, despues } = recorrer(4.1, 2.65);
      expect(antes[0]!.alto).toBeCloseTo(4.1, 5);
      expect(Math.min(...despues.map(x => x.alto))).toBeGreaterThan(2.65 * 0.85);
      expect(despues.at(-1)!.alto).toBeCloseTo(2.65, 5);
    });
    it("el cambio de cuerpo es a la misma altura y al mismo giro (no brinca), también si la otra tardó en bajar", () => {
      for (const [a, b] of [[2.65, 4.1], [4.1, 2.65], [2.65, 2.7]] as const) for (const tarda of [0, 0.7]) {
        const c = T.cargaTransformacion(a, b) + tarda, x = T.transformacion(a, b, c, null), y = T.transformacion(a, b, c, c);
        expect(Math.abs(x.alto - y.alto)).toBeLessThan(0.06); expect(Math.abs(x.giro - y.giro)).toBeLessThan(0.01);
      }
    });
    it("si miden lo mismo (Tony e Iron Man) es un giro corto que termina de frente", () => {
      const { c, despues } = recorrer(2.65, 2.7);
      expect(c).toBeLessThan(0.4);
      expect(despues.at(-1)).toMatchObject({ fin: true, giro: 0 });
    });
  });
  describe("transformarse por piezas", () => {
    type Pz = { u: number; escala: number; lejos: number };
    const L = ctx.LogicasALV as {
      grupoDePieza(n: string[]): string; pasoCapullo(t: number): { teje: number; giro: number; listo: boolean };
      pasoPiezas(m: string, g: string[], a: number, b: number, t: number, t0: number | null): { alto: number; piezas: Record<string, Pz>; listo: boolean };
      pasoSalida(i: number, t: number): { lejos: number; escala: number };
    };
    const G = ["cabeza", "brazoI", "brazoD", "cuerpo"];
    it("reconoce las partes en minifigura y en figura grande", () => {
      const de = (n: string, ...p: string[]) => L.grupoDePieza([n, ...p]);
      expect([de("LeftArm_2"), de("HandRight_6"), de("Hips_18"), de("RightLeg_20"), de("Body_13"), de("Backplate_10"), de("Head_16")]).toEqual(["brazoI", "brazoD", "piernas", "piernas", "cuerpo", "cuerpo", "cabeza"]);
      expect(de("TT_FACE_HULK_100000", "Head")).toBe("cabeza"); expect(de("TT_HEARTBREAKERHELMET_200005", "Hat")).toBe("cabeza");
      expect(de("TT_BACKPACK_VENOM_200000", "Spine2", "Spine1", "Hips")).toBe("cuerpo");
    });
    it("Banner espera temblando si Hulk no ha bajado, y luego cambia los brazos antes que el torso y la cabeza", () => {
      const nada = L.pasoPiezas("partes", G, 2.65, 4.1, 5, null);
      expect(nada.listo).toBe(false); expect(nada.alto).toBeCloseTo(2.65, 1);
      const x = L.pasoPiezas("partes", G, 2.65, 4.1, 0.4 + 0.4, 0.4);
      expect(x.piezas.brazoD!.u).toBe(1); expect(x.piezas.brazoI!.u).toBeGreaterThan(0); expect(x.piezas.cuerpo!.u).toBe(0); expect(x.piezas.cabeza!.u).toBe(0);
      expect(L.pasoPiezas("partes", G, 2.65, 4.1, 3, 0.4)).toMatchObject({ listo: true, piezas: { cabeza: { escala: 1 } } });
    });
    it("al terminar mide justo lo que sigue en el cambio de cuerpo (no brinca)", () => {
      const T = ctx.LogicasALV as { transformacion(a: number, b: number, t: number, c: number, m: string): { alto: number } };
      for (const [a, b] of [[2.65, 4.1], [4.1, 2.65]] as const)
        expect(L.pasoPiezas("partes", G, a, b, 3, 0.4).alto).toBeCloseTo(T.transformacion(a, b, 3, 3, "partes").alto, 5);
    });
    it("las piezas de la armadura llegan de lejos a su lugar exacto, y al quitarla se van", () => {
      const x = L.pasoPiezas("armadura", G, 2.65, 2.7, 0.3, 0.3), y = L.pasoPiezas("armadura", G, 2.65, 2.7, 4, 0.3);
      for (const g of G) { expect(x.piezas[g]!.lejos).toBe(1); expect(y.piezas[g]).toEqual({ u: 1, escala: 1, lejos: 0 }); }
      expect(L.pasoSalida(0, 0)).toEqual({ lejos: 0, escala: 1 }); expect(L.pasoSalida(4, 0.8)).toEqual({ lejos: 1, escala: 0 });
    });
    it("el capullo se cierra antes de cambiar de cuerpo y la figura queda de frente", () => {
      expect(L.pasoCapullo(0)).toMatchObject({ teje: 0, giro: 0, listo: false });
      const x = L.pasoCapullo(1); expect(x.teje).toBe(1); expect(x.listo).toBe(true); expect(x.giro % (2 * Math.PI)).toBeCloseTo(0, 6);
    });
  });
  it("mide la pose congelada con que empiezan los golpes del juego", () => {
    const P = (ctx.LogicasALV as { pausaInicial(p: { times: number[]; values: number[] }[]): number }).pausaInicial;
    const fija = { times: [0, 3], values: [0, 0, 0, 1, 0, 0, 0, 1] };
    expect(P([fija, { times: [0, 1.5, 2], values: [0.5, 0, 0, 0.86, 0.51, 0, 0, 0.86, 0, 0, 0, 1] }])).toBe(1.5);
    expect(P([{ times: [0, 0.1], values: [0.5, 0, 0, 0.86, 0, 0, 0, 1] }])).toBe(0); // se mueve desde el principio
    expect(P([fija])).toBe(0);
  });
  it("traduce momentos, gestos y vida", () => {
    expect(["espera", "punto", "victoria", "derrota", "saludar", "especial"].map(L.logicaDe)).toEqual(["reposo", "victoria", "victoria", "derrota", "saludo", "especial"]);
    expect(L.logicaDe("lib:gesture_wave")).toBe("saludo");
    expect(L.logicaDe("lib:celebration_cheer")).toBe("victoria");
    expect(L.logicaDe("cabeza-baja")).toBe("derrota");
    expect(L.logicaDe("furia")).toBe("especial");
  });
  it("cada id de la biblioteca cae en la misma lógica que su respaldo de ALV (todos los pares de perfiles-animacion.json)", () => {
    const pares: [string, string][] = [];
    JSON.parse(readFileSync("src/content/perfiles-animacion.json", "utf8"), (_k, v) => {
      if (v && typeof v === "object" && !Array.isArray(v) && typeof v.lib === "string" && typeof v.respaldo === "string") pares.push([v.lib, v.respaldo]);
      return v;
    });
    expect(pares.length).toBeGreaterThan(5);
    for (const [lib, respaldo] of pares) expect(L.logicaDe(lib), `${lib} → como ${respaldo}`).toBe(L.logicaDe(respaldo));
    expect(L.logicaDe("lib:reaction_confused")).toBe("derrota");
    expect(L.logicaDe("lib:personality_restless")).toBe("reposo");
  });
  it("las animaciones de ALV que usa la vida caen donde deben", () => {
    const esperado: Record<string, string> = { respirar: "reposo", saludar: "saludo", "salto-puno": "victoria", "puno-arriba": "victoria", baile: "victoria",
      flexionar: "victoria", mareo: "derrota", "cabeza-baja": "derrota", pisoton: "derrota" };
    for (const [n, l] of Object.entries(esperado)) expect(L.logicaDe(n), n).toBe(l);
  });
  it("lo desconocido es reposo y nunca truena", () => {
    for (const x of ["nada", "", null, 5, "lib:", "__proto__", "constructor"]) expect(L.LOGICAS).toContain(L.logicaDe(x));
    expect(L.logicaDe("constructor")).toBe("reposo");
  });
});

describe("cruces y compensación (lógica pura en vm)", () => {
  type Cruce = { entrante: string; pesoEntranteInicial: number; pesosSalientesIniciales: Map<string, number>; t: number; pesos: Map<string, number> };
  type Frente = { valor: number; logica: string; velocidad: number; t: number };
  const ctx: Record<string, unknown> = {};
  ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(readFileSync("tools/personajes/logicas.js", "utf8"), ctx);
  const L = ctx.LogicasALV as {
    pasoCruce(e: Cruce, dt: number, mezcla: number): Cruce;
    pasoCompensacion(e: Frente | undefined, meta: number, logica: string, dt: number, mezcla: number): Frente;
  };
  const iniciar = (entrante: string, pesos: Map<string, number>): Cruce => ({
    entrante, pesos, pesoEntranteInicial: pesos.get(entrante) || 0,
    pesosSalientesIniciales: new Map([...pesos].filter(([a]) => a !== entrante)), t: 0,
  });
  const sumaUno = (e: Cruce) => expect([...e.pesos.values()].reduce((s, w) => s + w, 0)).toBeCloseTo(1, 12);

  it("la suma es 1 en cada paso, también con dt irregular y después de terminar", () => {
    let e = iniciar("saludo", new Map([["reposo", 0.7], ["victoria", 0.3]]));
    for (const dt of [0, 0.016, 0.07, 0.014, 0.1, 0.05, 0.1, 0.5]) {
      e = L.pasoCruce(e, dt, 0.35);
      sumaUno(e);
      for (const w of e.pesos.values()) { expect(w).toBeGreaterThanOrEqual(0); expect(w).toBeLessThanOrEqual(1); }
    }
    expect(e.pesos.get("saludo")).toBe(1);
    expect(e.pesos.get("reposo")).toBe(0);
    expect(e.pesos.get("victoria")).toBe(0);
  });
  it("interrumpir varias veces no sube ninguna saliente y conserva sus proporciones", () => {
    let e = L.pasoCruce(iniciar("saludo", new Map([["reposo", 1]])), 0.14, 0.35);
    for (const siguiente of ["victoria", "derrota", "especial"]) {
      const anteriores = e.pesos;
      e = iniciar(siguiente, anteriores);
      for (const dt of [0, 0.035, 0.035]) {
        const previo = e.pesos;
        e = L.pasoCruce(e, dt, 0.35);
        sumaUno(e);
        for (const [a, w] of previo) if (a !== siguiente) expect(e.pesos.get(a)!).toBeLessThanOrEqual(w);
      }
      expect(e.pesos.get("reposo")! / e.pesos.get("saludo")!).toBeCloseTo(1.5);
    }
  });
  it("una entrante con peso 0.4 parte de 0.4 y llega a 1 en 0.35 * 0.6 segundos", () => {
    const base = iniciar("saludo", new Map([["saludo", 0.4], ["reposo", 0.2], ["victoria", 0.4]]));
    let e = L.pasoCruce(base, 0, 0.35);
    expect(e.pesos.get("saludo")).toBe(0.4);
    e = L.pasoCruce(e, 0.105, 0.35);
    expect(e.pesos.get("saludo")).toBeCloseTo(0.7);
    sumaUno(e);
    e = L.pasoCruce(e, 0.105, 0.35);
    expect(e.pesos.get("saludo")).toBe(1);
    expect(base.t).toBe(0);
    expect([...base.pesos]).toEqual([["saludo", 0.4], ["reposo", 0.2], ["victoria", 0.4]]);
  });
  it("mezcla 0 apaga TODAS las salientes, incluidas las de cruces anteriores", () => {
    const e = L.pasoCruce(iniciar("especial", new Map([["reposo", 0.4], ["saludo", 0.4], ["victoria", 0.2]])), 0, 0);
    expect([...e.pesos]).toEqual([["especial", 1], ["reposo", 0], ["saludo", 0], ["victoria", 0]]);
    sumaUno(e);
  });
  it("la compensación llega linealmente a su meta en 0.35 s, hacia ambos lados", () => {
    for (const meta of [-0.7, 0.7]) {
      let e = L.pasoCompensacion(undefined, meta, "reposo", 0, 0.35);
      for (let i = 1; i <= 7; i++) {
        e = L.pasoCompensacion(e, meta, "reposo", 0.05, 0.35);
        expect(e.valor).toBeCloseTo(meta * i / 7, 12);
      }
      e = L.pasoCompensacion(e, 0, "saludo", 0, 0.35);
      expect(e.valor).toBeCloseTo(meta);
      for (let i = 1; i <= 7; i++) {
        e = L.pasoCompensacion(e, 0, "saludo", 0.05, 0.35);
        expect(e.valor).toBeCloseTo(meta * (1 - i / 7), 12);
      }
    }
  });
  it("al interrumpir la compensación parte del valor actual y sigue metas móviles sin congelar los gestos", () => {
    let e = L.pasoCompensacion(undefined, 0.7, "reposo", 0.175, 0.35);
    expect(e.valor).toBeCloseTo(0.35);
    const antes = e;
    e = L.pasoCompensacion(e, 0, "saludo", 0.05, 0.35);
    expect(e.valor).toBeCloseTo(0.3);
    expect(antes.valor).toBeCloseTo(0.35);
    const previo = e.valor;
    e = L.pasoCompensacion(e, -0.7, "saludo", 0.05, 0.35);
    expect(e.valor).toBeCloseTo(previo - 0.05);
    e = L.pasoCompensacion(e, -0.7, "saludo", 0.3, 0.35);
    const terminado = e.valor;
    e = L.pasoCompensacion(e, 0.7, "saludo", 0.05, 0.35);
    // Terminada la rampa del cambio de lógica, sigue la meta móvil como siempre (dt·6), sin el límite lineal.
    expect(e.valor - terminado).toBeCloseTo((0.7 - terminado) * 0.3);
    const neutro = L.pasoCompensacion(undefined, 0, "reposo", 0.4, 0.35);
    expect(L.pasoCompensacion(neutro, 0.7, "reposo", 0.05, 0.35).valor).toBeGreaterThan(0);
  });
});

describe("motor: repetición, reentrada y retorno automático", () => {
  // Dobles mínimos de r128: tiempo independiente del peso y finished con la última pose retenida.
  class Accion {
    time = 0; weight = 1; enabled = true; paused = false; activa = false; clampWhenFinished = false;
    reinicios = 0; paradas = 0; vel = 1; loop = 0;
    constructor(readonly nombre: string, readonly clip: { name: string; duration?: number } = { name: nombre, duration: 1 }) {}
    getClip() { return { duration: 1, ...this.clip }; }
    reset() { this.time = 0; this.paused = false; this.enabled = true; this.reinicios++; return this; }
    play() { this.activa = true; return this; }
    stop() { this.activa = false; this.paradas++; return this.reset(); }
    isRunning() { return this.activa && this.enabled && !this.paused; }
    setEffectiveWeight(w: number) { this.weight = w; return this; }
    setEffectiveTimeScale(v: number) { this.vel = v; return this; }
    setLoop(loop: number) { this.loop = loop; return this; }
  }
  async function preparar() {
    const acciones = new Map<string, Accion>();
    const pesosAlActualizar: number[] = [];
    let finished: (e: { action: Accion }) => void = () => {};
    class Mixer {
      clipAction(c: { name: string }) {
        if (!acciones.has(c.name)) acciones.set(c.name, new Accion(c.name, c));
        return acciones.get(c.name)!;
      }
      addEventListener(_nombre: string, fn: typeof finished) { finished = fn; }
      update(dt: number) {
        pesosAlActualizar.push([...acciones.values()].filter(a => a.activa && a.enabled).reduce((s, a) => s + a.weight, 0));
        for (const a of [...acciones.values()]) {
          if (!a.isRunning()) continue;
          a.time += dt * a.vel;
          if (a.loop === 1 && a.time >= 1) { a.time = 1; a.paused = a.clampWhenFinished; finished({ action: a }); }
        }
        return this;
      }
    }
    const obj = { name: "", userData: {}, scale: { setScalar() {} }, position: { y: 0 }, traverse() {}, updateMatrixWorld() {}, getObjectByName(n:string) { return n === "Head" ? {} : undefined; } };
    const ctx: Record<string, unknown> = { THREE: {
      GLTFLoader: class {}, SkeletonUtils: { clone: () => obj }, AnimationMixer: Mixer, Vector3: class {}, LoopRepeat: 2, LoopOnce: 1,
      Box3: class { min = { y: 0 }; max = { x: 1 }; setFromObject() { return this; } },
      PropertyBinding: { parseTrackName: (name: string) => ({nodeName: name.split(".")[0], propertyName:name.split(".")[1]}) },
      AnimationClip: class { constructor(readonly name:string, readonly duration:number, readonly tracks:unknown[]) {} },
    } };
    ctx.self = ctx;
    vm.createContext(ctx);
    for (const f of ["logicas.js", "motor-personajes.js"]) vm.runInContext(readFileSync(`tools/personajes/${f}`, "utf8"), ctx);
    const motor = ctx.MotorPersonajes as {
      MEZCLA: number;
      cache: Map<string, unknown>;
      crear(p: unknown): Promise<{ tocar(c: string, op?: { mezcla?: number; vel?: number }): boolean; tocarExt(glb:string, clip:string, op?:unknown):Promise<number>; update(dt: number): void; estado(): { logica: string; tiempo: number; clip:string } }>;
    };
    motor.cache.set("prueba.glb", Promise.resolve({ scene: obj, animations: ["Idle", "Wave", "Cheer"].map(name => ({ name, duration: 1 })) }));
    const p = await motor.crear({ id: "prueba", glb: "prueba.glb", clips: { reposo: "Idle", saludo: "Wave", victoria: "Cheer" } });
    return { p, motor, acciones, pesosAlActualizar, mezcla: motor.MEZCLA };
  }
  it("una descarga vieja no corta un gesto o un poder pedido despues", async () => {
    const {p,motor}=await preparar();
    let completar!:(g:unknown)=>void;
    motor.cache.set("lento.glb",new Promise(ok=>{completar=ok;}));
    const vieja=p.tocarExt("lento.glb","Lento");
    p.tocar("saludo");
    completar({animations:[{name:"Lento",duration:1,tracks:[{name:"Head.quaternion"}]}]});
    expect(await vieja).toBe(0);
    expect(p.estado().logica).toBe("saludo");
    motor.cache.set("lento2.glb",new Promise(ok=>{completar=ok;}));
    const vieja2=p.tocarExt("lento2.glb","Lento");
    motor.cache.set("rapido.glb",Promise.resolve({animations:[{name:"Rapido",duration:1,tracks:[{name:"Head.quaternion"}]}]}));
    expect(await p.tocarExt("rapido.glb","Rapido")).toBe(1);
    completar({animations:[{name:"Lento",duration:1,tracks:[{name:"Head.quaternion"}]}]});
    expect(await vieja2).toBe(0);
    expect(p.estado().clip).toContain("Rapido");
  });
  it("repetir el mismo gesto en curso no reinicia tiempo, velocidad ni pesos (E1)", async () => {
    const { p, acciones } = await preparar();
    p.tocar("saludo"); p.update(0.14);
    const a = acciones.get("Wave")!, antes = [a.time, a.weight, a.reinicios, a.vel];
    expect(p.tocar("hola", { vel: 2 })).toBe(true);
    expect([a.time, a.weight, a.reinicios, a.vel]).toEqual(antes);
  });
  it("reentrar desde 0.4 conserva el tiempo y sube desde su peso actual; las salientes se detienen en 0 (E2/E3)", async () => {
    const { p, acciones, pesosAlActualizar, mezcla } = await preparar();
    expect(mezcla).toBe(0.35);
    p.tocar("saludo"); p.update(0.14);
    const a = acciones.get("Wave")!, tiempo = a.time, reinicios = a.reinicios;
    p.tocar("victoria");
    expect(a.weight).toBeCloseTo(0.4);
    p.tocar("saludo");
    expect(a.time).toBe(tiempo); expect(a.reinicios).toBe(reinicios); expect(a.weight).toBeCloseTo(0.4);
    p.update(0.105); expect(a.weight).toBeCloseTo(0.7);
    p.update(0.105); expect(a.weight).toBe(1);
    expect(acciones.get("Idle")!.activa).toBe(false);
    expect(acciones.get("Idle")!.weight).toBe(0);
    expect(acciones.get("Idle")!.paradas).toBe(1);
    for (const suma of pesosAlActualizar) expect(suma).toBeCloseTo(1, 12);
  });
  it("finished vuelve a reposo con cruce y otro gesto inmediato con mezcla 0 apaga también el clip terminado", async () => {
    const { p, acciones } = await preparar();
    p.tocar("saludo", { mezcla: 0 }); p.update(1);
    expect(p.estado().logica).toBe("reposo");
    p.update(0.14);
    expect(acciones.get("Wave")!.weight).toBeCloseTo(0.6);
    expect(acciones.get("Idle")!.weight).toBeCloseTo(0.4);
    p.tocar("victoria", { mezcla: 0 });
    for (const nombre of ["Wave", "Idle"]) {
      expect(acciones.get(nombre)!.weight).toBe(0);
      expect(acciones.get(nombre)!.activa).toBe(false);
    }
    expect(acciones.get("Cheer")!.weight).toBe(1);
    p.tocar("saludo", { mezcla: 0 });
    expect(p.estado().tiempo).toBe(0); // al volver desde peso 0 sí reinicia
  });
  it("pedir otra vez un clip que ya terminó y todavía pesa lo reinicia desde su peso y el gesto se ve completo", async () => {
    const { p, acciones } = await preparar();
    p.tocar("saludo", { mezcla: 0 }); p.update(1); p.update(0.14);
    const a = acciones.get("Wave")!, reinicios = a.reinicios;
    expect(a.paused).toBe(true);
    p.tocar("saludo");
    // Antes se quedaba en su último cuadro, emitía «finished» al instante y volvía a reposo: el gesto no se veía.
    expect(a.time).toBe(0); expect(a.reinicios).toBe(reinicios + 1);
    expect(a.weight).toBeCloseTo(0.6); expect(a.paused).toBe(false);
    p.update(0.01);
    expect(p.estado().logica).toBe("saludo");
  });
});
