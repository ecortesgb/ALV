import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ARENA, AMBIENTES_PARTY, CLIMAS_PARTY, CATEGORIAS_PARTY, ESCENARIOS_PISTA, LUGARES_PARTY, MINIJUEGOS, leerAvisoParty, motivoParty, salaParty, urlSolo, urlsParty } from "./party";

const PUBLICO = join(__dirname, "../../public");

describe("ALV PARTY", () => {
  it("ALVacío: escenario y parejas llegan a la TV y al aviso; lo inventado no", () => {
    const c = { juego: "plataforma", ambiente: "dia", modalidad: "parejas", lugar: "avion" } as const;
    const p = new URL(urlsParty(c, "ABCD", "https://x.test/").tv).searchParams; expect([p.get("modalidad"), p.get("escenario")]).toEqual(["parejas", "avion"]);
    const s = new URL(urlSolo({ ...c, nivel: "normal" }, "https://x.test/")).searchParams; expect([s.get("modalidad"), s.get("escenario")]).toEqual(["parejas", "avion"]);
    expect(new URL(urlsParty({ juego: "bala", ambiente: "dia", lugar: "avion" }, "ABCD", "https://x.test/").tv).searchParams.has("escenario")).toBe(false);
    expect(leerAvisoParty({ sala: "ABCD", ...c })?.lugar).toBe("avion"); expect(leerAvisoParty({ sala: "ABCD", ...c, lugar: "luna" })?.lugar).toBeUndefined();
  });
  it("cada minijuego tiene su TV, su portada, su tutorial, su categoría y el id que acepta la base (049, 054 y 081)", () => {
    // Se lee el archivo (la zona de personajes no se importa desde fuera; separacion.test.ts).
    const xp = readFileSync(join(__dirname, "../personajes/minijuegos/xpSala.ts"), "utf8");
    const ids = [...xp.slice(xp.indexOf("JUEGO_XP"), xp.indexOf("};", xp.indexOf("JUEGO_XP"))).matchAll(/"(mj-[a-z-]+)"/g)].map(m => m[1]);
    expect(MINIJUEGOS.map(m => m.idBase).sort()).toEqual(ids.sort());
    expect(new Set(MINIJUEGOS.map(m => m.tv)).size).toBe(MINIJUEGOS.length);
    const vite = readFileSync(join(__dirname, "../../vite.config.ts"), "utf8");
    for (const m of MINIJUEGOS) expect(vite).toContain(`"${m.tv.replace(".html", "")}"`);
    for (const m of MINIJUEGOS) {
      expect(existsSync(join(__dirname, "../../tools/personajes/minijuegos", m.tv))).toBe(true);
      expect(existsSync(join(PUBLICO, "arte", m.portada))).toBe(true);
      expect(m.tutorial).toHaveLength(3);
      for (const b of m.botones) expect(existsSync(join(PUBLICO, "arte/ui/mando", `x-${b === "stick2" ? "stick" : b}.webp`))).toBe(true);
      expect(CATEGORIAS_PARTY.some(c => c.id === m.categoria)).toBe(true);
    }
    for (const c of CATEGORIAS_PARTY) expect(MINIJUEGOS.some(m => m.categoria === c.id)).toBe(true);
    for (const a of AMBIENTES_PARTY) expect(existsSync(join(PUBLICO, "arte", a.arte))).toBe(true);
  });
  it("no deja empezar sin juego ni con valores raros", () => {
    expect(motivoParty({ ambiente: "noche" })).toBe("Elige un minijuego");
    expect(motivoParty({ juego: "bala", ambiente: "luna" as never })).toBe("Elige el escenario");
    expect(motivoParty({ juego: "bala", ambiente: "dia" })).toBeNull();
  });
  it("ofrece nuevos escenarios, decorados, horas y climas, y lleva sus ajustes a la TV", () => {
    expect(ESCENARIOS_PISTA.map(x => x.id)).toEqual(expect.arrayContaining(["alberca", "feria", "volcan", "barco", "tren"]));
    expect(LUGARES_PARTY.map(x => x.id)).toEqual(expect.arrayContaining(["ciudad", "playa", "desierto", "bosque-nevado"]));
    expect(AMBIENTES_PARTY.map(x => x.id)).toEqual(expect.arrayContaining(["amanecer", "dia", "atardecer", "noche", "azar"]));
    expect(CLIMAS_PARTY.map(x => x.id)).toEqual(expect.arrayContaining(["despejado", "nubes", "lluvia", "tormenta", "nieve", "niebla", "azar", "seco"]));
    const alv = (lugar: "mezcla" | "ring" | "playa" | "avion") => { const s = new URL(urlsParty({ juego: "plataforma", ambiente: "dia", lugar }, "ABCD", "https://x.test/").tv).searchParams; return [s.get("escenario"), s.get("lugar")]; };
    expect([alv("mezcla"), alv("ring"), alv("playa"), alv("avion")]).toEqual([["mezcla", null], ["ring", "ring"], ["azotea", "playa"], ["avion", "alturas"]]);
    const u = new URL(urlsParty({ juego: "bala", ambiente: "amanecer", clima: "lluvia", lugar: "playa" }, "ABCD", "https://x.test/").tv);
    expect([u.searchParams.get("ambiente"), u.searchParams.get("clima"), u.searchParams.get("lugar")]).toEqual(["amanecer", "lluvia", "playa"]);
    expect(new URL(urlsParty({ juego: "bala", ambiente: "dia", clima: "seco" }, "ABCD", "https://x.test/").tv).searchParams.get("clima")).toBe("seco");
  });
  it("pasa el formato mejor de tres, el torneo y rivales CPU validados", () => {
    const mejor3 = new URL(urlsParty({ juego: "bala", ambiente: "dia", formato: "mejor3", cpu: 4, nivel: "dificil" }, "ABCD", "https://x.test/").tv).searchParams;
    expect([mejor3.get("gana"), mejor3.get("bots"), mejor3.get("nivel"), mejor3.has("copa")]).toEqual(["2", "4", "dificil", false]);
    const torneo = new URL(urlsParty({ juego: "bala", ambiente: "dia", formato: "torneo", copa: ["bala", "alto", "piso"] }, "ABCD", "https://x.test/").tv).searchParams;
    expect(torneo.get("copa")).toBe("bala,alto,piso");
    expect(motivoParty({ juego: "bala", ambiente: "dia", cpu: 15 })).toBe("Elige los rivales del CPU");
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "dia", formato: "mejor3", clima: "lluvia", cpu: 2, nivel: "normal" })?.formato).toBe("mejor3");
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "dia", clima: "lava" })).toBeNull();
  });
  it("la TV y el mando quedan en la misma sala, con el ambiente", () => {
    const u = urlsParty({ juego: "paracaidas", ambiente: "atardecer" }, "ABCD", "https://x.test/ALV/", "Elías");
    const tv = new URL(u.tv), mando = new URL(u.mando);
    expect(tv.pathname).toBe("/ALV/tools/personajes/minijuegos/tv-paracaidas.html");
    expect(tv.searchParams.get("sala")).toBe("ABCD");
    expect(tv.searchParams.get("ambiente")).toBe("atardecer");
    expect(tv.searchParams.has("bots")).toBe(false);
    expect(mando.pathname).toBe("/ALV/tools/personajes/minijuegos/control.html");
    expect(mando.searchParams.get("sala")).toBe("ABCD");
    expect(mando.searchParams.get("nombre")).toBe("Elías");
    expect(mando.searchParams.get("entrar")).toBe("1");
  });
  it("el mando entra con el personaje que ya tiene y la TV sabe cuántos esperar", () => {
    const u = urlsParty({ juego: "bala", ambiente: "dia", jugadores: 3 }, "ABCD", "https://x.test/", "Ana", "iron-man");
    expect(new URL(u.mando).searchParams.get("personaje")).toBe("iron-man");
    expect(new URL(u.tv).searchParams.get("jugadores")).toBe("3");
    const raro = urlsParty({ juego: "bala", ambiente: "dia", jugadores: 40 }, "ABCD", "https://x.test/", "Ana", "<script>");
    expect(new URL(raro.mando).searchParams.has("personaje")).toBe(false);
    expect(new URL(raro.tv).searchParams.has("jugadores")).toBe(false);
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "noche", jugadores: 2 })?.jugadores).toBe(2);
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "noche", jugadores: 99 })?.jugadores).toBeUndefined();
    // ALV Tablero (2026-12-18): los minijuegos son de hasta 14 (Elías, 25 dic); 15 ya no.
    expect(new URL(urlsParty({ juego: "bala", ambiente: "dia", jugadores: 14 }, "ABCD", "https://x.test/").tv).searchParams.get("jugadores")).toBe("14");
    expect(new URL(urlsParty({ juego: "bala", ambiente: "dia", jugadores: 15 }, "ABCD", "https://x.test/").tv).searchParams.has("jugadores")).toBe(false);
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "noche", jugadores: 14 })?.jugadores).toBe(14);
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "noche", jugadores: 15 })?.jugadores).toBeUndefined();
  });
  it("el aviso que llega por la sala se valida antes de usarlo", () => {
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "noche" })).toEqual({ sala: "ABCD", juego: "bala", ambiente: "noche" });
    expect(leerAvisoParty({ sala: "abcd", juego: "bala", ambiente: "noche" })).toBeNull();
    expect(leerAvisoParty({ sala: "ABCI", juego: "bala", ambiente: "noche" })).toBeNull();
    expect(leerAvisoParty({ sala: "ABCD", juego: "javascript:", ambiente: "noche" })).toBeNull();
    expect(leerAvisoParty({ sala: "ABCD", juego: "plataforma", ambiente: "noche" })).toBeNull();
    expect(leerAvisoParty({ sala: "ABCD", juego: "plataforma", ambiente: "noche", modalidad: "equipos" })?.modalidad).toBe("equipos");
    expect(leerAvisoParty(null)).toBeNull();
  });
  it("desde el tablero, la TV y el mando saben a qué partida y sala de ALV volver", () => {
    const t = { partida: "8b1d6c2e-0000-4000-8000-000000000001", ronda: 3, codigo: "M97WXL" };
    const u = urlsParty({ juego: "bala", ambiente: "dia", tablero: t }, "ABCD", "https://x.test/", "Ana");
    for (const url of [u.tv, u.mando]) {
      const q = new URL(url).searchParams;
      expect([q.get("tablero"), q.get("ronda"), q.get("codigo")]).toEqual([t.partida, "3", "M97WXL"]);
    }
    const sin = urlsParty({ juego: "bala", ambiente: "dia" }, "ABCD", "https://x.test/", "Ana");
    expect(new URL(sin.mando).searchParams.has("tablero")).toBe(false);
    const malo = urlsParty({ juego: "bala", ambiente: "dia", tablero: { partida: "x y", ronda: 0, codigo: "https://mal" } }, "ABCD", "https://x.test/", "Ana");
    expect(new URL(malo.tv).searchParams.has("tablero")).toBe(false);
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "noche", tablero: t })?.tablero).toEqual(t);
    expect(leerAvisoParty({ sala: "ABCD", juego: "bala", ambiente: "noche", tablero: { ...t, codigo: "../../x" } })?.tablero).toBeUndefined();
  });
  it("código de sala de 4 letras sin I ni O", () => {
    for (let i = 0; i < 50; i++) expect(salaParty()).toMatch(/^[A-HJ-NP-Z]{4}$/);
  });
});

describe("Carga de ALV PARTY", () => {
  it("abre directo, sin tarjetas antes: las reglas se explican en la pantalla del juego", () => {
    for (const f of ["CargaParty", "Solo"]) expect(readFileSync(join(__dirname, `../pantallas/party/${f}.tsx`), "utf8")).not.toContain("PantallaCarga");
  });
  it("ningún minijuego se abre cambiando de página: se perdería la pantalla completa", () => {
    for (const f of ["party/CargaParty.tsx", "party/alControl.ts", "party/ConfigurarParty.tsx", "party/Solo.tsx", "mando/VolverAlJuego.tsx", "catalogo/serieAbrir.ts"]) expect(readFileSync(join(__dirname, "../pantallas", f), "utf8")).not.toContain("location.assign");
  });
});

describe("ALVacío", () => {
  it("se juega solos o por equipos y pide elegir", () => {
    expect(motivoParty({ juego: "plataforma", ambiente: "noche" })).toBe("Elige individual o equipos");
    const u = urlsParty({ juego: "plataforma", ambiente: "dia", modalidad: "equipos" }, "ABCD", "https://x.test/");
    expect(new URL(u.tv).pathname).toBe("/tools/personajes/minijuegos/tv-plataforma.html");
    expect(new URL(u.tv).searchParams.get("modalidad")).toBe("equipos");
    expect(new URL(urlsParty({ juego: "bala", ambiente: "noche", modalidad: "equipos" }, "ABCD", "https://x.test/").tv).searchParams.has("modalidad")).toBe(false);
  });
});

describe("jugar solo", () => {
  it("abre la TV del minijuego en este aparato, sin sala, con el nivel y el personaje", () => {
    const u = new URL(urlSolo({ juego: "plataforma", ambiente: "dia", nivel: "dificil" }, "https://alv.test/ALV/", "Un nombre larguísimo de prueba", "hulk"));
    expect(u.pathname).toBe("/ALV/tools/personajes/minijuegos/tv-plataforma.html");
    expect(Object.fromEntries(u.searchParams)).toEqual({ solo: "dificil", bots: "3", nivel: "dificil", ambiente: "dia", modo: "party", nombre: "Un nombre larguí", personaje: "hulk" });
  });
  it("un personaje raro no viaja en la dirección", () => {
    expect(new URL(urlSolo({ juego: "bala", ambiente: "noche", nivel: "facil" }, "https://alv.test/", "", "../x")).searchParams.has("personaje")).toBe(false);
  });
  it("Arena es su propia sección: tiene página y arte, y no sale entre los minijuegos", () => {
    expect(MINIJUEGOS).not.toContain(ARENA); expect(readFileSync(join(__dirname, "../../vite.config.ts"), "utf8")).toContain('"arena"');
    expect(existsSync(join(__dirname, "../../tools/personajes/minijuegos", ARENA.tv)) && existsSync(join(PUBLICO, "arte", ARENA.portada))).toBe(true);
  });
  it("Arena: cada quien en su aparato, la pantalla transmite y los equipos se completan", () => {
    const p = (u: string) => Object.fromEntries(new URL(u).searchParams), c = { juego: "arena" as const, ambiente: "dia" as const, jugadores: 3, cpu: 2 };
    const sin = urlsParty(c, "ABCD", "https://x.test/", "Ana", "thor", true, true), con = urlsParty({ ...c, modalidad: "equipos" }, "ABCD", "https://x.test/", "Ana", "thor", false, true);
    expect(p(sin.tv)).toMatchObject({ sala: "ABCD", crear: "si", gente: "5", equipo: "1", jugadores: "3", nombre: "Ana", personaje: "thor" }); expect(p(sin.tv)["transmite"]).toBeUndefined();
    expect(p(con.tv)).toMatchObject({ transmite: "1", gente: "6", equipo: "3" }); expect(p(con.mando)).toEqual({ sala: "ABCD", alv: "1", nombre: "Ana", personaje: "thor", manda: "1" });
    expect(p(urlSolo({ juego: "arena", ambiente: "dia", nivel: "dificil", cpu: 1, modalidad: "parejas" }, "https://x.test/", "Ana"))).toMatchObject({ solo: "1", gente: "4", equipo: "2", nivel: "dificil" });
    // El mapa llega igual a la TV, a los celulares y a quien juega solo; uno inventado no pasa.
    const mx = urlsParty({ ...c, mapa: "mexico" }, "ABCD", "https://x.test/", "Ana"), aviso = { sala: "ABCD", juego: "arena", ambiente: "dia", modalidad: "solos" };
    for (const u of [mx.tv, mx.mando, urlSolo({ juego: "arena", ambiente: "dia", nivel: "facil", mapa: "mexico" }, "https://x.test/", "Ana")]) expect(p(u).mapa).toBe("mexico");
    expect(leerAvisoParty({ ...aviso, mapa: "mexico" })?.mapa).toBe("mexico"); expect(leerAvisoParty({ ...aviso, mapa: "marte" })?.mapa).toBeUndefined();
    expect(leerAvisoParty({ sala: "ABCD", juego: "arena", ambiente: "dia", copa: ["arena", "bala", "piso"], formato: "torneo" })).toBeNull();
  });
});
