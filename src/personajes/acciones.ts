// Los movimientos de cada personaje en las cuatro flechas (Elías, 27 dic 2026): arriba festejo, derecha saludo, abajo derrota
// e izquierda baile; dentro de cada una, hasta cuatro, en el orden que más va con su carácter. Solo datos y reglas: lo usan
// el círculo de la app (categorias.ts) y el de los minijuegos (rueda-mj.js).
import { claveClip } from "../content/claveClip";
import { PERFIL_PERSONAJE, type PerfilPersonaje } from "./caracter";
import { SETS_TODOS, setsDe } from "./sets";
import type { Id } from "./tipos";

export type Flecha = "arr" | "der" | "aba" | "izq";
/** El orden en que se llenan los lugares: el primero es el que más lo distingue. */
export const FLECHAS_ACCION: readonly Flecha[] = ["arr", "der", "izq", "aba"];
export const NOMBRE_FLECHA: Record<Flecha, string> = { arr: "Festejo", der: "Saludo", aba: "Derrota", izq: "Baile" };
export type GestoPropio = "festejo" | "saludo" | "derrota" | "especial";
/** `g`: gesto de su ficha; `id`: movimiento de sus sets («base-bailar»). */
export type AccionFlecha = { g: GestoPropio; id?: undefined; nombre: string } | { g?: undefined; id: string; nombre: string };
export type Acciones = Record<Flecha, AccionFlecha[]>;

/** El movimiento que presenta a cada set: el sable, el conjuro, el flechazo… */
const FIRMA: Readonly<Record<string, string>> = { espada: "espada-desenvainar", magia: "magia-conjuro", pistola: "pistola-sacar", dospistolas: "dospistolas-sacar", rifle: "rifle-combo",
  arco: "arco-disparar", garras: "garras-voltereta", vuelo: "vuelo-despegar", fuerza: "fuerza-levantar", mente: "mente-levitar", hechicero: "hechicero-meditar", pato: "pato-baile", coloso: "coloso-festejo", armadura: "armadura-aterrizar", chatarra: "chatarra-salida", blindaje: "blindaje-festejo", fiera: "fiera-festejo", tirano: "tirano-poder", trueno: "trueno-cargar", leyenda: "leyenda-alerta", engano: "engano-doble", iman: "iman-despegue", visor: "visor-barrido", aracnido: "aracnido-columpio", zarpa: "zarpa-sacar", mercenario: "mercenario-baile", viuda: "viuda-voltereta", titan: "titan-festejo", bosque: "bosque-festejo", galactico: "galactico-baile", flama: "flama-encender", roca: "roca-festejo", elastico: "elastico-tetera", tentaculos: "tentaculos-helicoptero", cadena: "cadena-cargar", telepata: "telepata-alegria", invierno: "invierno-sacar", baraja: "baraja-cartas", clima: "clima-cargar", simbionte: "simbionte-columpio", murcielago: "murcielago-batarang", jefe: "jefe-llegada", acrobacia: "acrobacia-barra", tecno: "tecno-gadget" };
type Gustos = Record<Flecha, string>;
/** Los de quien ya tiene su bio: van antes que los de su carácter. */
const PROPIAS: Readonly<Record<Id, Partial<Gustos>>> = {
  "doctor-strange-pelicula": { arr: "hechicero-meditar", der: "hechicero-levitar hechicero-latigo", aba: "hechicero-futuro" },
  daisy: { arr: "pato-baile", der: "pato-presumir pato-puntitas", aba: "pato-indignada" },
  hulk: { arr: "coloso-festejo coloso-furia", der: "coloso-embestida coloso-remate", aba: "coloso-triste coloso-mareado", izq: "coloso-baile coloso-lentes" },
  ...Object.fromEntries(["iron-man", "iron-man-mk6", "iron-man-mk7", "iron-man-mk42"].map(id => [id, { arr: "armadura-aterrizar armadura-descarga", der: "armadura-pose armadura-misil", aba: "armadura-falla" }])),
  "iron-man-mk1": { arr: "chatarra-salida armadura-descarga", der: "chatarra-revisar chatarra-rodar", aba: "armadura-falla" },
  hulkbuster: { arr: "blindaje-festejo blindaje-azote", der: "blindaje-presumir blindaje-embestida", aba: "blindaje-muro", izq: "blindaje-flotar blindaje-remate" },
  bestia: { arr: "fiera-festejo fiera-remate", der: "fiera-lentes fiera-lanzar", aba: "fiera-nervios fiera-pensar", izq: "fiera-barrida fiera-arrancar" },
  ...Object.fromEntries(["doctor-doom", "doctor-doom-doomsday", "doctor-doom-doomsday-blanco", "doctor-doom-doomsday-sin-capucha", "doctor-doom-doomsday-sin-mascara"].map(id => [id, { arr: "tirano-poder tirano-azote", der: "tirano-orden tirano-discurso", aba: "tirano-golpeado tirano-furia" }])),
  thor: { arr: "trueno-cargar trueno-muro", der: "trueno-pose trueno-lanzar", aba: "trueno-falla" },
  ...Object.fromEntries(["capitan-america", "steve-rogers"].map(id => [id, { arr: "leyenda-guardia leyenda-salto", der: "leyenda-alerta leyenda-golpes", aba: "leyenda-desviar" }])),
  loki: { arr: "engano-risa engano-doble", der: "engano-burla2 engano-hielo", aba: "engano-descubierto engano-amenaza" },
  magneto: { arr: "iman-despegue iman-armar", der: "iman-desafio2 iman-desafio", aba: "iman-alto" },
  ...Object.fromEntries(["ciclope", "ciclope-chamarra", "ciclope-ojos-rojos", "ciclope-doomsday", "ciclope-doomsday-chaqueta", "ciclope-doomsday-ojos"].map(id => [id, { arr: "visor-animo visor-arriba", der: "visor-pensar visor-golpes", aba: "visor-ajustar visor-abajo" }])),
  ...Object.fromEntries(["spider-man", "spider-man-maguire", "spider-man-maguire-rota", "spider-man-maguire-sin-mascara", "spider-man-holland", "spider-man-holland-rojo-azul-rostro", "spider-man-holland-clasico", "spider-man-holland-clasico-rostro", "spider-man-holland-golpeado-mascara", "spider-man-holland-golpeado-lentes", "spider-man-holland-arana", "spider-man-holland-arana-rostro", "spider-man-holland-rojo-negro", "spider-man-holland-rojo-negro-lentes", "spider-man-holland-golpeado", "spider-man-cientifico", "spider-man-cientifico-mascara", "spider-man-cientifico-traje"].map(id => [id, { arr: "aracnido-columpio aracnido-doble", der: "aracnido-sentido aracnido-colgado", aba: "aracnido-falla" }])),
  wolverine: { arr: "zarpa-sacar zarpa-piso", der: "zarpa-olfato zarpa-pose", aba: "zarpa-atorado", izq: "zarpa-muro" },
  "wolverine-pelicula": { arr: "zarpa-sacar zarpa-piso", der: "zarpa-olfato zarpa-pose", aba: "zarpa-atorado", izq: "zarpa-muro" },
  "wolverine-pelicula-sin-mascara": { arr: "zarpa-sacar zarpa-piso", der: "zarpa-olfato zarpa-pose", aba: "zarpa-atorado", izq: "zarpa-muro" },
  "wolverine-pelicula-limpio": { arr: "zarpa-sacar zarpa-piso", der: "zarpa-olfato zarpa-pose", aba: "zarpa-atorado", izq: "zarpa-muro" },
  "wolverine-pelicula-limpio-sin-mascara": { arr: "zarpa-sacar zarpa-piso", der: "zarpa-olfato zarpa-pose", aba: "zarpa-atorado", izq: "zarpa-muro" },
  deadpool: { arr: "mercenario-baile mercenario-doble", der: "mercenario-aplauso mercenario-espadas", aba: "mercenario-tropiezo mercenario-encoger", izq: "mercenario-pose" },
  "black-widow": { arr: "viuda-voltereta viuda-doble", der: "viuda-pose viuda-gadget", aba: "viuda-encoger", izq: "viuda-invisible" },
  thanos: { arr: "titan-festejo titan-aplauso", der: "titan-reto titan-embestida", aba: "titan-derrota titan-cansado", izq: "titan-arrancar" },
  groot: { arr: "bosque-festejo bosque-azote", der: "bosque-levantar bosque-aplauso", aba: "bosque-cansado bosque-pararse", izq: "bosque-flotar" },
  "groot-adolescente": { arr: "bosque-festejo bosque-azote", der: "bosque-levantar bosque-aplauso", aba: "bosque-cansado bosque-pararse", izq: "bosque-flotar" },
  "groot-adolescente-sonriente": { arr: "bosque-festejo bosque-azote", der: "bosque-levantar bosque-aplauso", aba: "bosque-cansado bosque-pararse", izq: "bosque-flotar" },
  "groot-adolescente-seis-brazos": { arr: "bosque-festejo bosque-azote", der: "bosque-levantar bosque-aplauso", aba: "bosque-cansado bosque-pararse", izq: "bosque-flotar" },
  "groot-adolescente-gancho": { arr: "bosque-festejo bosque-azote", der: "bosque-levantar bosque-aplauso", aba: "bosque-cansado bosque-pararse", izq: "bosque-flotar" },
  ...Object.fromEntries(["star-lord-pelicula", "star-lord-pelicula-abierto", "star-lord-pelicula-casco"].map(id => [id, { arr: "galactico-baile galactico-despegar", der: "galactico-duelo galactico-doble galactico-aire", aba: "galactico-encoger", izq: "galactico-planear galactico-sacar" }])),
  "antorcha-humana": { arr: "flama-encender flama-picada", der: "flama-bola flama-lluvia", aba: "flama-encoger", izq: "flama-flotar" },
  "la-mole": { arr: "roca-festejo roca-embestida", der: "roca-zafarse", aba: "roca-derrota roca-mareado roca-triste", izq: "roca-baile" },
  "mr-fantastico": { arr: "elastico-tetera elastico-puno", der: "elastico-pose elastico-gadget", aba: "elastico-encoger", izq: "elastico-estirar" },
  "doctor-octopus": { arr: "tentaculos-jalar tentaculos-giro", der: "tentaculos-burla tentaculos-golpes", aba: "tentaculos-atorado", izq: "noticiero-reportero" },
  "ghost-rider": { arr: "cadena-cargar cadena-mirada", der: "cadena-pose cadena-reto", aba: "cadena-jalon" },
  "profesor-x": { arr: "telepata-alegria telepata-entrar", der: "telepata-charla telepata-control", aba: "telepata-preocupado", izq: "telepata-cerebro" },
  "soldado-del-invierno": { arr: "invierno-sacar invierno-rodar", der: "invierno-guardia invierno-revisar", aba: "invierno-encoger", izq: "invierno-culatazo" },
  gambito: { arr: "baraja-cartas baraja-rodar", der: "baraja-baston baraja-aplauso", aba: "baraja-encoger", izq: "baraja-estocada" },
  "gambito-pelicula": { arr: "baraja-cartas baraja-rodar", der: "baraja-baston baraja-aplauso", aba: "baraja-encoger", izq: "baraja-estocada" },
  "gambito-pelicula-cargado": { arr: "baraja-cartas baraja-rodar", der: "baraja-baston baraja-aplauso", aba: "baraja-encoger", izq: "baraja-estocada" },
  tormenta: { arr: "clima-cargar clima-despegar", der: "clima-flotar clima-golpes", aba: "clima-falla", izq: "clima-volar" },
  venom: { arr: "simbionte-columpio simbionte-telarana", der: "simbionte-jalon simbionte-doble", aba: "simbionte-aturdido simbionte-huir", izq: "simbionte-colgado" },
  batman: { arr: "murcielago-batarang murcielago-cargar", der: "murcielago-vigilar murcielago-pose", aba: "murcielago-encoger", izq: "murcielago-sigilo" },
  ...Object.fromEntries(["batman-pattinson", "bruce-pattinson"].map(id => [id, { arr: "venganza-golpiza venganza-llegada", der: "venganza-pista venganza-vigilar", aba: "venganza-caida venganza-balazo", izq: "venganza-acechar venganza-rodar" }])),
  superman: { arr: "kriptoniano-despegar kriptoniano-calor", der: "kriptoniano-saludo kriptoniano-oido", aba: "kriptoniano-kriptonita", izq: "kriptoniano-volar kriptoniano-flotar" },
  flash: { arr: "velocista-descarga velocista-sitio", der: "velocista-cargar velocista-barrida", aba: "velocista-sinpila velocista-tarde", izq: "velocista-golpes" },
  joker: { arr: "bromista-anuncio bromista-destrozar", der: "bromista-reto bromista-romper", aba: "bromista-huir bromista-susto", izq: "carcajada-risa carcajada-truco" },
  "harley-quinn": { arr: "arlequin-brinco arlequin-pirueta", der: "arlequin-puntitas mazo-lanzar", aba: "arlequin-palanca mazo-falla", izq: "mazo-mazazo mazo-descanso" },
  "mujer-maravilla": { arr: "amazona-espada amazona-arco", der: "amazona-lazo amazona-guardia", aba: "amazona-zafado amazona-cielo", izq: "amazona-brazaletes amazona-jalar" },
  centinela: { arr: "jefe-llegada jefe-pisoton", der: "jefe-lanzar jefe-manotazo", aba: "jefe-apagado jefe-recarga" },
};
/** «firma» es la de su primer set. Lo que su figura no tenga se salta y se completa con lo de los demás. */
const GUSTOS: Record<PerfilPersonaje, Gustos> = {
  heroico: { arr: "gestos-festejo firma gestos-festejo2", der: "especial base-burla2 gestos-sigilo", aba: "reacciones-aturdido reacciones-golpeado2 reacciones-al-suelo", izq: "base-bailar2 base-bailar3 base-voltereta base-bailar" },
  alegre: { arr: "gestos-festejo2 gestos-festejo firma", der: "especial base-burla base-burla2", aba: "reacciones-al-suelo base-nervios reacciones-aturdido", izq: "base-bailar base-bailar2 base-bailar3 base-voltereta" },
  comico: { arr: "gestos-festejo2 gestos-deslizarse firma", der: "base-burla especial gestos-sigilo", aba: "reacciones-aplastado reacciones-aturdido reacciones-al-suelo", izq: "base-bailar2 base-bailar base-bailar3 base-voltereta" },
  agresivo: { arr: "firma gestos-festejo gestos-festejo2", der: "base-burla3 especial base-burla", aba: "reacciones-golpeado2 reacciones-golpeado reacciones-al-suelo", izq: "base-bailar base-voltereta base-bailar2 base-bailar3" },
  elegante: { arr: "firma gestos-festejo gestos-festejo2", der: "base-burla2 especial base-burla3", aba: "reacciones-aturdido base-nervios reacciones-golpeado2", izq: "base-bailar3 base-bailar2 base-bailar base-voltereta" },
  timido: { arr: "gestos-festejo firma gestos-festejo2", der: "gestos-sigilo especial base-burla2", aba: "base-nervios reacciones-al-suelo reacciones-aturdido", izq: "base-bailar2 base-bailar3 base-bailar base-voltereta" },
};
/** Los arácnidos bailan primero el de Peter Parker. */
const ARACNIDO = /^(spider-|iron-spider|superior-spider|peter-parker|miles-|gwen-)/;
const PRIMERO: Record<Flecha, GestoPropio | null> = { arr: "festejo", der: "saludo", aba: "derrota", izq: null };
const NOMBRE_GESTO: Record<GestoPropio, string> = { festejo: "Festejo", saludo: "Saludo", derrota: "Derrota", especial: "Especial" };

/**
 * Lo que hace cada flecha. `movs`: los movimientos que su figura sí tiene. `clips`: de qué archivo sale cada gesto, para no
 * repetir el mismo movimiento con dos nombres (null: su figura no lo tiene). Sin bailes, la izquierda hace su especial.
 */
export function accionesDe(personaje: Id, movs: readonly { id: string; nombre: string; recurso?: string }[], clips?: Partial<Record<GestoPropio, string | null>>): Acciones {
  const tiene = new Map(movs.map(m => [m.id, m])), perfil = PERFIL_PERSONAJE[personaje] ?? "alegre", vistos = new Set<string>();
  const propio = setsDe(personaje).find(s => !(SETS_TODOS as readonly string[]).includes(s) && tiene.has(FIRMA[s] ?? "")), firma = propio ? FIRMA[propio]! : "";
  const sale: Acciones = { arr: [], der: [], aba: [], izq: [] };
  const poner = (f: Flecha, que: string) => {
    const id = que === "firma" ? firma : que, g = Object.hasOwn(NOMBRE_GESTO, id) ? id as GestoPropio : null, m = g ? null : tiene.get(id);
    if (sale[f].length > 3 || !g && !m || g && clips?.[g] === null) return;
    const recurso = g ? clips?.[g] : m!.recurso, clave = recurso ? claveClip(recurso) : id;
    if (vistos.has(clave)) return;
    vistos.add(clave); sale[f].push(g ? { g, nombre: NOMBRE_GESTO[g] } : { id, nombre: m!.nombre });
  };
  const flechas = Object.keys(sale) as Flecha[], bailes = `${GUSTOS[perfil].izq} ${PROPIAS[personaje]?.izq ?? ""}`.trim().split(" ");
  for (const f of flechas) for (const que of PROPIAS[personaje]?.[f]?.split(" ") ?? []) poner(f, que);
  for (const f of flechas) if (PRIMERO[f]) poner(f, PRIMERO[f]!);
  if (!bailes.some(b => tiene.has(b))) poner("izq", "especial");
  if (ARACNIDO.test(personaje)) poner("izq", "base-bailar3");
  for (const de of [perfil, ...Object.keys(GUSTOS) as PerfilPersonaje[]]) for (const f of flechas) for (const que of GUSTOS[de][f].split(" ")) if (que !== "firma" || de === perfil) poner(f, que);
  return sale;
}
/** Lo que llega por la red: solo lo que tiene la forma correcta. */
export function leerAcciones(x: unknown): Acciones {
  const de = (f: Flecha): AccionFlecha[] => {
    const l = x && typeof x === "object" ? (x as Record<string, unknown>)[f] : null;
    return (Array.isArray(l) ? l : []).slice(0, 4).flatMap((a): AccionFlecha[] => {
      if (!a || typeof a.nombre !== "string") return [];
      const nombre = a.nombre.slice(0, 24);
      if (typeof a.g === "string" && Object.hasOwn(NOMBRE_GESTO, a.g)) return [{ g: a.g, nombre }];
      return typeof a.id === "string" && /^[a-z0-9]+-[a-z0-9-]{1,30}$/.test(a.id) ? [{ id: a.id, nombre }] : [];
    });
  };
  return { arr: de("arr"), der: de("der"), aba: de("aba"), izq: de("izq") };
}
