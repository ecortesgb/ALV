import { describe, expect, it } from "vitest";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { NUMEROS_PERSONAJES } from "../content/numerosPersonajes";
import { cartaDe, esOtroEstilo, estilosDe, trajesDe } from "./formas";
import { porPersonaje, type Tarjeta } from "./galeriaDatos";
import { SUBSAGAS, subsagaDe } from "./subsagas";
import { figurasDe, GRUPOS_VARIANTES, hermanosDe, lugarDe, porPrincipal, principales, SECCIONES } from "./variantes";

const sagaDe = (id: string) => Object.keys(SUBSAGAS).find(s => SUBSAGAS[s]!.some(g => g.ids.includes(id))) ?? "otros";
const t = (id: string): Tarjeta => ({ id, nombre: id, saga: sagaDe(id), grupo: sagaDe(id), bando: "heroe", familia: "minifig", tamano: "normal", foto: null, prueba: false });
/** Todas las figuras que conoce el código: fichas, números, trajes, estilos y grupos. */
const TODAS = [...new Set([...Object.keys(FICHAS_PERSONAJES), ...Object.keys(NUMEROS_PERSONAJES), ...GRUPOS_VARIANTES.flatMap(g => g.variantes.map(([id]) => id))]
  .flatMap(id => [id, ...trajesDe(id).map(([x]) => x), ...estilosDe(id)]))];
const lista = TODAS.map(t), todos = principales(lista);
const nombres = (id: string) => lugarDe(todos, id)!.principal;

describe("sección, personaje, variante y estilo", () => {
  it("cada figura del catálogo está en un solo personaje, variante y estilo", () => {
    expect(TODAS.length).toBeGreaterThan(200);
    expect(todos.flatMap(figurasDe).map(x => x.id).sort()).toEqual([...TODAS].sort());
    for (const id of TODAS) {
      const l = lugarDe(todos, id)!;
      expect(l.estilo.t.id, id).toBe(id);
      expect(l.variante.trajes.map(x => cartaDe(x.t.id)), id).toContain(cartaDe(id));
    }
    expect(new Set(todos.map(p => p.id)).size).toBe(todos.length);
  });
  it("el selector, que arma saga por saga, abre lo mismo que el álbum", () => {
    const gente = porPersonaje(lista);
    for (const id of TODAS) {
      const saga = gente.find(p => p.trajes.some(x => x.t.id === id))!.cara.saga;
      const a = lugarDe(todos, id)!, s = lugarDe(porPrincipal(gente.filter(p => p.cara.saga === saga)), id)!;
      expect([s.principal.id, s.variante.id, s.estilo.t.id], id).toEqual([a.principal.id, a.variante.id, a.estilo.t.id]);
    }
  });
  it("Spider-Man, Miles y Spider-Gwen son tres personajes seguidos de una sección; igual los Hulk", () => {
    for (const s of SECCIONES) {
      const l = s.personajes.map(id => nombres(id));
      expect(l.map(p => p.id)).toEqual(s.personajes);
      expect(hermanosDe(todos, l[1]!)).toEqual(l);
      const i = todos.indexOf(l[0]!); expect(todos.slice(i, i + l.length)).toEqual(l);
      expect(new Set(l.map(p => subsagaDe(p.cara.id, p.cara.saga)?.id)).size, s.id).toBe(1);
    }
    expect(nombres("spider-man")).toMatchObject({ nombre: "Spider-Man", proximas: [] });
    expect(figurasDe(nombres("spider-man")).map(x => x.id)).toEqual(["peter-parker", "spider-man", "spider-man-negro", "spider-man-maguire", "spider-man-maguire-rota", "spider-man-maguire-sin-mascara", ...estilosDe("spider-man-cientifico"), ...estilosDe("spider-man-holland")]);
    expect(nombres("gwen-stacy").id).toBe("spider-gwen");
    expect(hermanosDe(todos, nombres("thor"))).toEqual([]);
  });
  it("cada interpretación de cine sigue siendo variante de su personaje", () => {
    expect(nombres("joker-leto").variantes.map(v => v.corto)).toEqual(["Cómic", "El Caballero Oscuro", "Arthur Fleck", "Escuadrón Suicida"]);
    expect(nombres("batman-pattinson").id).toBe("batman");
  });
  it("si faltan figuras en el catálogo no estorba", () => {
    const l = principales(["miles-morales", "ant-man"].map(t));
    expect(l.map(p => p.variantes.length)).toEqual([1, 1]);
    expect(hermanosDe(l, lugarDe(l, "miles-morales")!.principal)).toEqual([]);
  });
  it("cada figura de los grupos está en un solo grupo", () => {
    const ids = GRUPOS_VARIANTES.flatMap(g => g.variantes.map(([id]) => id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("solo una figura es la dibujada en cada carta compartida; las demás avisan", () => {
    const con = TODAS.filter(id => estilosDe(cartaDe(id)).length);
    expect(con.filter(id => !esOtroEstilo(id)).sort()).toEqual(["ciclope", "ciclope-doomsday", "doctor-doom-doomsday", "gambito-pelicula", "groot-adolescente", "rescue", "spider-gwen", "spider-man-cientifico", "spider-man-holland", "spider-man-maguire", "star-lord-pelicula-casco", "wolverine-pelicula"]);
    expect(TODAS.filter(id => esOtroEstilo(id)).sort()).toEqual(["ciclope-chamarra", "ciclope-doomsday-chaqueta", "ciclope-doomsday-ojos", "ciclope-ojos-rojos", "doctor-doom-doomsday-blanco", "doctor-doom-doomsday-sin-capucha", "doctor-doom-doomsday-sin-mascara", "gambito-pelicula-cargado", "groot-adolescente-gancho", "groot-adolescente-seis-brazos", "groot-adolescente-sonriente", "gwen-stacy", "pepper-potts", "spider-man-cientifico-mascara", "spider-man-cientifico-traje", "spider-man-holland-arana", "spider-man-holland-arana-rostro", "spider-man-holland-clasico", "spider-man-holland-clasico-rostro", "spider-man-holland-golpeado", "spider-man-holland-golpeado-lentes", "spider-man-holland-golpeado-mascara", "spider-man-holland-rojo-azul-rostro", "spider-man-holland-rojo-negro", "spider-man-holland-rojo-negro-lentes", "spider-man-maguire-rota", "spider-man-maguire-sin-mascara", "star-lord-pelicula", "star-lord-pelicula-abierto", "wolverine-pelicula-limpio", "wolverine-pelicula-limpio-sin-mascara", "wolverine-pelicula-sin-mascara"]);
  });
});
