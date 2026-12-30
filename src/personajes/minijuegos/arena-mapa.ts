// Mapa de la Arena (28 dic 2026): el puerto de siempre al centro y ocho lugares alrededor, 200 × 200. Puro, sin DOM ni 3D.
// Se arma con piezas repetidas (edificio, casa, obra, loma…) que se pueden girar. Lo dibuja tools/personajes/minijuegos/arena-mundo.js.
import { mapaValido, type MapaId } from "../../content/arenaMapas";
import { LUGARES_MEXICO, mapaMexico, type Adorno as AdornoMexico } from "./arena-mapa-mexico";
import { LUGARES_VALLE, mapaValle, MEDIO_VALLE, SALIDAS_VALLE, type AdornoValle } from "./arena-mapa-valle";
import { LUGARES_BARRIOS, LUGARES_NUEVOS_PUERTO, SALIDAS_GRANDES, zonasMexico, zonasPuerto } from "./arena-zonas";
import { LUGARES_NUEVOS_VALLE } from "./arena-zonas-valle";
import { callesDe, masCercana, sobreCalle, type Calle } from "./arena-calles";
export { sobreCalle, type Calle, type EnCalle } from "./arena-calles";
type Adorno = AdornoMexico | AdornoValle;
/** Medio lado del mapa elegido: cada uno trae el suyo (lo pone `elegirMapa`). */
export let MEDIO = 100;
/** Medio lado de El puerto y México. */
export const MEDIO_GRANDE = 200;
/** El puerto: su piso tiene dibujo propio. */
export const MEDIO_PUERTO = 45;
/** Escalera de mano pegada a una pared: su pie, hacia dónde ve quien baja de espaldas (nx, nz) y su alto. */
export interface Escalera { x: number; z: number; nx: number; nz: number; h: number }
/** Caja del mapa: centro en el piso (x, z), medidas y altura de su base. */
export interface Caja { x: number; z: number; w: number; d: number; h: number; y: number; tipo: "muro" | "contenedor" | "caja" | "bloque" | "loma" | "roca" | "arbol" | "auto" | /** Cantera de los monumentos. */ "piedra" | /** Estorba, pero la dibuja su adorno. */ "oculta"; color: number }
export interface Lugar { n: string; x: number; z: number }
const LUGARES_PUERTO: readonly Lugar[] = [{ n: "El puerto", x: 0, z: 0 }, { n: "Centro", x: 0, z: 74 }, { n: "La obra", x: 73, z: 73 }, { n: "El bosque", x: 74, z: 0 }, { n: "El barrio", x: 74, z: -72 }, { n: "La estación", x: 0, z: -74 }, { n: "Aeródromo", x: -73, z: -73 }, { n: "El parque", x: -74, z: 0 }, { n: "Patio de carga", x: -73, z: 73 }];
export const lugarDe = (p: { x: number; z: number }) => LUGARES.reduce((m, l) => (Math.hypot(l.x - p.x, l.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? l : m));

let cajas: Caja[] = [], escaleras: Escalera[] = [], cofres: [number, number, number][] = [];
/** Edificios de dos pisos: dónde y cuántos cuartos de vuelta. El dibujo les pone marcos y cornisas. */
export let EDIFICIOS: { x: number; z: number; g: number }[] = [], TECHOS: { x: number; z: number; g: number; w: number; d: number; y: number }[] = [];
export const girar = (g: number, x: number, z: number): [number, number] => (g === 1 ? [z, -x] : g === 2 ? [-x, -z] : g === 3 ? [-z, x] : [x, z]);
/** Pone piezas en un sitio, giradas `g` cuartos de vuelta. */
function sitio(X: number, Z: number, g = 0) {
  return {
    /** Caja por sus orillas, medidas desde el centro del sitio. */
    b(tipo: Caja["tipo"], x0: number, x1: number, z0: number, z1: number, y: number, h: number, color = 0) { const [cx, cz] = girar(g, (x0 + x1) / 2, (z0 + z1) / 2), w = x1 - x0, d = z1 - z0; cajas.push({ tipo, x: X + cx, z: Z + cz, w: g % 2 ? d : w, d: g % 2 ? w : d, h, y, color }); },
    esc(x: number, z: number, nx: number, nz: number, h: number) { const p = girar(g, x, z), n = girar(g, nx, nz); escaleras.push({ x: X + p[0], z: Z + p[1], nx: n[0], nz: n[1], h }); },
    cofre(x: number, z: number, y = 0) { const p = girar(g, x, z); cofres.push([X + p[0], Z + p[1], y]); },
  };
}
type Sitio = ReturnType<typeof sitio>;
/** Ocho escalones de 0.5 pegados a un lado; suben 4 hacia -z. `s`: de qué lado. */
const escalones = (b: Sitio["b"], x0: number, x1: number, z: number, y: number) => { for (let i = 0; i < 8; i++) b("muro", x0, x1, z - i * 0.9, z + 0.9 - i * 0.9, y, 0.5 * (i + 1), 7); };

/** Dos pisos y azotea: escalera por dentro al segundo piso; a la azotea se sube por la de mano, afuera. */
function edificio(X: number, Z: number, g: number, c = 3) {
  const { b, esc } = sitio(X, Z, g); EDIFICIOS.push({ x: X, z: Z, g });
  b("muro", -4, -3.5, -5, 5, 0, 3.6, c); // atrás
  b("muro", -3.5, 0, -5, -4.5, 0, 3.6, c); b("muro", 2, 4, -5, -4.5, 0, 3.6, c); b("muro", 0, 2, -5, -4.5, 3, 0.6, c); // puerta
  b("muro", -3.5, -1, 4.5, 5, 0, 3.6, c); b("muro", 2, 4, 4.5, 5, 0, 3.6, c); b("muro", -1, 2, 4.5, 5, 0, 1.3, c); b("muro", -1, 2, 4.5, 5, 3, 0.6, c); // ventana
  b("muro", 3.5, 4, -4.5, 0, 0, 3.6, c); b("muro", 3.5, 4, 2, 4.5, 0, 3.6, c); b("muro", 3.5, 4, 0, 2, 3, 0.6, c); // puerta
  b("muro", -1.9, 4, -5, 5, 3.6, 0.4, 7); b("muro", -4, -1.9, -5, -3.55, 3.6, 0.4, 7); // segundo piso, con el hueco de la escalera
  escalones(b, -3.5, -1.9, 2.75, 0);
  b("muro", -4, -3.5, -5, 5, 4, 1.3, c); b("muro", -4, -3.5, -5, -2, 5.3, 2.3, c); b("muro", -4, -3.5, 2, 5, 5.3, 2.3, c);
  for (const z of [-5, 4.5]) { b("muro", -3.5, 3.5, z, z + 0.5, 4, 1.3, c); b("muro", -3.5, -1.5, z, z + 0.5, 5.3, 2.3, c); b("muro", 1.5, 3.5, z, z + 0.5, 5.3, 2.3, c); }
  b("muro", 3.5, 4, -5, 5, 4, 1.3, c); b("muro", 3.5, 4, -5, -1, 5.3, 2.3, c); b("muro", 3.5, 4, 3, 5, 5.3, 2.3, c);
  b("muro", -4, 4, -5, 5, 7.6, 0.4, 7);
  b("muro", -4, -3.5, -5, 5, 8, 0.9, c); b("muro", -3.5, 4, -5, -4.5, 8, 0.9, c); b("muro", -3.5, 4, 4.5, 5, 8, 0.9, c); b("muro", 3.5, 4, -1.8, 4.5, 8, 0.9, c); // barandal, abierto donde llega la escalera
  esc(4, -3.2, 1, 0, 8);
}
/** Una planta con puerta, tres ventanas y azotea a la que se sube por atrás. */
function casa(X: number, Z: number, g: number, c = 0) {
  const { b, esc, cofre } = sitio(X, Z, g); TECHOS.push({ x: X, z: Z, g, w: 10, d: 8, y: 4 });
  b("muro", -5, -1, -4, -3.5, 0, 3.6, c); b("muro", 1, 5, -4, -3.5, 0, 3.6, c); b("muro", -1, 1, -4, -3.5, 3, 0.6, c); // puerta
  b("muro", -5, -1.5, 3.5, 4, 0, 3.6, c); b("muro", 1.5, 5, 3.5, 4, 0, 3.6, c); b("muro", -1.5, 1.5, 3.5, 4, 0, 1.3, c); b("muro", -1.5, 1.5, 3.5, 4, 3, 0.6, c);
  for (const x of [-5, 4.5]) { b("muro", x, x + 0.5, -3.5, -1.2, 0, 3.6, c); b("muro", x, x + 0.5, 1.2, 3.5, 0, 3.6, c); b("muro", x, x + 0.5, -1.2, 1.2, 0, 1.3, c); b("muro", x, x + 0.5, -1.2, 1.2, 3, 0.6, c); }
  b("muro", -5, 5, -4, 4, 3.6, 0.4, 7); b("muro", -5, 5, -4, -3.6, 4, 0.6, c); b("muro", -5, -4.6, -3.6, 4, 4, 0.6, c); b("muro", 4.6, 5, -3.6, 4, 4, 0.6, c); b("muro", -4.6, 1.6, 3.6, 4, 4, 0.6, c); b("muro", 3.4, 4.6, 3.6, 4, 4, 0.6, c);
  esc(2.5, 4, 0, 1, 4); b("caja", -4.2, -2.4, 0.6, 2.4, 0, 1.2, 1); cofre(2.8, 1.8);
}
/** Torre sin terminar: cuatro pisos abiertos, escalones por dentro y una escalera de mano hasta arriba. */
function obra(X: number, Z: number) {
  const { b, esc, cofre } = sitio(X, Z);
  for (let n = 0; n < 4; n++) {
    const y = n * 4, s = n % 2 ? 1 : -1, x = (a: number, c: number): [number, number] => (s < 0 ? [a, c] : [-c, -a]);
    for (const px of [-6, 5.2]) for (const pz of [-6, 5.2]) b("muro", px, px + 0.8, pz, pz + 0.8, y, 3.6, 0);
    escalones(b, ...x(-5.1, -3.3), 2.75, y); b("muro", ...x(-3.3, 6), -6, 6, y + 3.6, 0.4, 7); b("muro", ...x(-6, -3.3), -6, -3.55, y + 3.6, 0.4, 7); b("muro", ...x(-6, -3.3), 3.65, 6, y + 3.6, 0.4, 7);
    if (n) { b("bloque", -2, 2, 5.4, 5.8, y, 1.1, 6); b("bloque", -2, 2, -5.8, -5.4, y, 1.1, 6); }
  }
  esc(-6, 2, -1, 0, 16); b("muro", -2, 0.4, -1.2, 1.2, 16, 2.2, 5); cofre(2.8, -3, 4); cofre(-2, 0, 8); cofre(-3, 4.4, 16);
}
/** Terrazas de placa verde: cada una sube 0.5 y se camina. */
function loma(X: number, Z: number, r: number, n: number, color = 8) { const { b } = sitio(X, Z); for (let i = 0; i < n; i++) { const k = r - i * 2.4; b("loma", -k, k, -k * 0.85, k * 0.85, 0, 0.5 * (i + 1), color); } }
const arbol = (x: number, z: number, y = 0, color = 8) => cajas.push({ tipo: "arbol", x, z, w: 1, d: 1, h: 3.4, y, color });
const roca = (x: number, z: number, w: number, h: number, d = w) => { cajas.push({ tipo: "roca", x, z, w, d, h, y: 0, color: 9 }); cajas.push({ tipo: "roca", x: x + w * 0.15, z: z - d * 0.1, w: w * 0.6, d: d * 0.6, h: h * 0.5, y: h, color: 9 }); };
const auto = (x: number, z: number, g: number, color: number) => { cajas.push({ tipo: "auto", x, z, w: g ? 4.6 : 2.2, d: g ? 2.2 : 4.6, h: 1.1, y: 0, color }); cajas.push({ tipo: "auto", x, z, w: g ? 2.4 : 1.9, d: g ? 1.9 : 2.4, h: 0.8, y: 1.1, color: 7 }); };
const cont = (x: number, z: number, g: number, color: number, y = 0) => cajas.push({ tipo: "contenedor", x, z, w: g ? 10 : 4, d: g ? 4 : 10, h: 4, y, color });
const caja = (x: number, z: number, h = 1.5, w = 2.4) => cajas.push({ tipo: "caja", x, z, w, d: w, h, y: 0, color: h > 2 ? 2 : 1 });
const barrera = (x: number, z: number, g: number) => cajas.push({ tipo: "bloque", x, z, w: g ? 1.2 : 5, d: g ? 5 : 1.2, h: 1.7, y: 0, color: 6 });

/** El puerto: igual visto desde los dos lados. Va primero: sus cajas y escaleras son las de antes. */
function puerto() {
  const mitad: Caja[] = [];
  const pon = (tipo: Caja["tipo"], x: number, z: number, w: number, d: number, h: number, color: number, y = 0) => mitad.push({ tipo, x, z, w, d, h, y, color });
  // Bodega sin techo con dos puertas y una ventana baja.
  pon("muro", -28, 34, 18, 1, 5, 0); pon("muro", -37, 25, 1, 19, 5, 0); pon("muro", -19, 30.5, 1, 6, 5, 0); pon("muro", -19, 18.5, 1, 6, 5, 0);
  pon("muro", -34, 16, 5, 1, 5, 0); pon("muro", -29, 16, 5, 1, 1.5, 0); pon("muro", -22, 16, 5, 1, 5, 0);
  pon("caja", -33, 29, 2.4, 2.4, 1.5, 1); pon("caja", -25, 24, 2.4, 2.4, 1.5, 2);
  // Contenedores: a algunos se sube con una caja al lado.
  pon("contenedor", 14, 30, 10, 4, 4, 3); pon("contenedor", 14, 25.8, 10, 4, 4, 4); pon("caja", 20.6, 28, 2.4, 2.4, 1.5, 1); pon("caja", 20.4, 30.6, 2, 2, 2.9, 2);
  pon("contenedor", 33, 20, 4, 10, 4, 5); pon("contenedor", 33, 8, 4, 10, 4, 3); pon("contenedor", -6, 38, 10, 4, 4, 5);
  pon("caja", 29.4, 13.8, 2.4, 2.4, 1.5, 2); pon("contenedor", -36, 6, 4, 10, 4, 4);
  // Coberturas sueltas.
  pon("bloque", 2, 24, 5, 1.2, 1.7, 6); pon("bloque", 22, 13, 1.2, 5, 1.7, 6); pon("bloque", -14, 9, 5, 1.2, 1.7, 6); pon("bloque", -8, 20, 1.2, 5, 1.7, 6);
  pon("caja", 9, 14, 2.4, 2.4, 1.5, 1); pon("caja", 11.4, 14, 2.4, 2.4, 3, 2); pon("bloque", 25, 38, 5, 1.2, 1.7, 6); pon("bloque", -24, 5, 1.2, 5, 1.7, 6);
  for (const c of mitad) cajas.push(c, { ...c, x: -c.x, z: -c.z });
  for (const s of [1, -1]) { edificio(-16 * s, -3 * s, s > 0 ? 0 : 2); escaleras.push({ x: 9 * s, z: 30 * s, nx: -s, nz: 0, h: 4 }, { x: 33 * s, z: 25 * s, nx: 0, nz: s, h: 4 }); }
  // Centro: plataforma con escalones por dos lados.
  cajas.push({ tipo: "bloque", x: 0, z: 0, w: 9, d: 9, h: 2.5, y: 0, color: 7 });
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) cajas.push({ tipo: "bloque", x: 0, z: s * (8 - i), w: 4, d: 1.02, h: 0.5 * (i + 1), y: 0, color: 7 });
  cofres.push([-28, 27, 0], [28, -27, 0], [0, 0, 2.5], [14, 28, 4], [-14, -28, 4], [38, 14, 0], [-38, -14, 0], [4, 38, 0], [-4, -38, 0], [-29, 9, 0], [29, -9, 0], [-14, -3, 4], [14, 3, 4], [-16, 0, 8], [16, 0, 8]);
}
function mapaPuerto() {
puerto();
// Centro: cuatro edificios alrededor de una plaza con fuente.
edificio(-27, 65, 0, 5); edificio(-12, 88, 1, 0); edificio(12, 60, 2, 4); edificio(27, 83, 2, 3); casa(-32, 88, 3, 3);
{ const { b, cofre } = sitio(0, 74); b("bloque", -4, 4, -4, -3.2, 0, 0.9, 9); b("bloque", -4, 4, 3.2, 4, 0, 0.9, 9); b("bloque", -4, -3.2, -3.2, 3.2, 0, 0.9, 9); b("bloque", 3.2, 4, -3.2, 3.2, 0, 0.9, 9); b("bloque", -3.2, 3.2, -3.2, 3.2, 0, 0.35, 4); b("bloque", -1, 1, -1, 1, 0.35, 2.2, 9); cofre(0, -7); }
auto(-12, 73, 1, 3); auto(20, 71, 1, 4); auto(38, 66, 0, 5); auto(-38, 74, 0, 4); barrera(8, 82, 0); barrera(-20, 76, 1); for (const x of [-7, 7]) for (const z of [68, 80]) arbol(x, z);
cofres.push([-25, 65, 4], [-12, 88, 0], [12, 60, 8], [27, 81, 4]);
// La obra.
obra(74, 76); cont(61, 62, 1, 4); cont(58, 88, 0, 5); caja(63, 88); caja(67, 61); caja(88, 66); caja(90.4, 66, 3); barrera(70, 62, 0); barrera(86, 82, 1); barrera(62, 74, 1); roca(90, 91, 4, 1.8); escaleras.push({ x: 60, z: 88, nx: 1, nz: 0, h: 4 }); cofres.push([58, 86, 4], [88, 74, 0]);
// El bosque: dos lomas, árboles, rocas y una cabaña.
loma(76, 14, 13, 5); loma(66, -18, 9, 3); casa(88, -22, 1, 2); cofres.push([76, 14, 2.5], [66, -18, 1.5], [92, 32, 0], [58, 2, 0]);
for (const [x, z] of [[58, 30], [66, 34], [78, 36], [88, 30], [95, 22], [94, 6], [92, -6], [80, -8], [74, -6], [58, -6], [54, 12], [56, -30], [66, -34], [78, -34], [94, -34], [52, 22], [84, 42], [70, 44], [54, 40], [96, 44]] as const) arbol(x, z);
arbol(70, 18, 2); arbol(82, 9, 2); arbol(66, -21, 1.5);
roca(62, 24, 4, 2); roca(86, 0, 5, 2.4, 3.6); roca(72, -28, 3, 1.6); roca(96, 14, 3.4, 2.8); roca(56, -14, 3, 1.4);
// El barrio: cinco casas y una calle con autos.
casa(60, -58, 0, 3); casa(78, -58, 0, 4); casa(60, -86, 2, 5); casa(78, -86, 2, 0); casa(93, -72, 1, 3);
auto(66, -70, 1, 5); auto(82, -75, 1, 3); auto(52, -72, 0, 4); barrera(72, -72, 1); caja(69, -58); caja(69, -88); for (const [x, z] of [[69, -50], [88, -52], [52, -94], [69, -95], [88, -92], [95, -86]] as const) arbol(x, z);
cofres.push([60, -56, 4], [78, -88, 4], [73, -75, 0]);
// La estación: andén, dos trenes y su caseta.
{ const { b, cofre } = sitio(0, -62); b("bloque", -20, 20, -2.5, 2.5, 0, 1, 7); for (const s of [1, -1]) b("bloque", s > 0 ? 20 : -21, s > 0 ? 21 : -20, -2.5, 2.5, 0, 0.5, 7); b("bloque", -4, 4, 2.5, 3.5, 0, 0.5, 7); for (const x of [-14, 0, 14]) b("muro", x - 0.4, x + 0.4, 0.8, 1.6, 1, 3.6, 3); b("muro", -17, 17, -1.6, 2.4, 4.6, 0.4, 7); b("caja", 5, 7, 0.4, 2.4, 1, 1.5, 1); cofre(-8, 0, 1); cofre(6, 0, 5); }
for (const [i, x] of [-26, -14.5, -3, 8.5, 20].entries()) { cont(x, -70, 1, 3 + (i % 3)); if (i !== 2) cont(x + 3, -79, 1, 3 + ((i + 1) % 3)); } caja(27, -70); caja(-33.2, -70); escaleras.push({ x: -22.5, z: -81, nx: 0, nz: -1, h: 4 }); casa(-22, -92, 2, 0); edificio(24, -90, 1, 5); auto(4, -92, 1, 4); barrera(0, -86, 0); for (const x of [-36, -6, 10, 38]) arbol(x, -95); cofres.push([-14.5, -70, 4], [3, -79, 0], [24, -90, 4]);
// Aeródromo: hangar, avión parado, torre de control y pista.
{ const { b, esc, cofre } = sitio(-84, -86); b("muro", -11, 11, -8, -7.5, 0, 6, 0); b("muro", -11, -10.5, -7.5, 8, 0, 6, 0); b("muro", 10.5, 11, -7.5, 2, 0, 6, 0); b("muro", 10.5, 11, 4, 8, 0, 6, 0); b("muro", 10.5, 11, 2, 4, 3, 3, 0); b("muro", -10.5, -6, 7.5, 8, 0, 6, 0); b("muro", 6, 10.5, 7.5, 8, 0, 6, 0); b("muro", -6, 6, 7.5, 8, 5, 1, 0); b("muro", -11, 11, -8, 8, 6, 0.4, 7); esc(11, -4, 1, 0, 6.4); b("caja", -9.5, -7, -6.5, -4, 0, 1.5, 1); b("caja", -7, -4.6, -6.5, -4, 0, 3, 2); b("caja", 6, 8.4, -5, -2.6, 0, 1.5, 1); cofre(-2, -5); cofre(0, 0, 6.4); }
{ const { b, cofre } = sitio(-62, -72); b("bloque", -1.5, 1.5, -9, 8, 0.8, 2.6, 0); b("bloque", -1.1, 1.1, 8, 9.6, 1, 1.8, 3); b("bloque", -8, -1.5, -1.6, 1.8, 1.4, 0.5, 4); b("bloque", 1.5, 8, -1.6, 1.8, 1.4, 0.5, 4); b("bloque", -3.6, 3.6, -9.4, -7.6, 3.4, 0.4, 4); b("bloque", -0.3, 0.3, -9.4, -7, 3.8, 2, 3); for (const x of [-4.5, 4.5]) b("bloque", x - 0.6, x + 0.6, -0.8, 2.6, 0, 1.4, 7); cofre(0, 0, 3.4); }
{ const { b, esc, cofre } = sitio(-94, -56); b("muro", -1.6, 1.6, -1.6, 1.6, 0, 9.6, 3); b("muro", -3.5, 3.5, -3.5, 3.5, 9.6, 0.4, 7); for (const x of [-3.5, 3.1]) b("muro", x, x + 0.4, -3.5, 3.5, 10, 0.9, 3); b("muro", -3.1, 3.1, -3.5, -3.1, 10, 0.9, 3); b("muro", -3.1, -1, 3.1, 3.5, 10, 0.9, 3); b("muro", 1, 3.1, 3.1, 3.5, 10, 0.9, 3); esc(0, 3.5, 0, 1, 10); cofre(0, -1, 10); }
barrera(-74, -58, 0); barrera(-52, -88, 1); caja(-70, -90); caja(-52, -56); auto(-72, -80, 0, 5); cofres.push([-52, -94, 0]);
// El parque: lago con isla, quiosco, loma y árboles.
{ const { b, cofre } = sitio(-74, 6); b("bloque", -13, 13, -9, 9, 0, 0.3, 4); b("loma", -3.5, 3.5, -3, 3, 0, 0.8, 8); cofre(0, 1.4, 0.8); } arbol(-75, 4.4, 0.8);
{ const { b, cofre } = sitio(-74, -20); b("bloque", -4, 4, -4, 4, 0, 0.5, 9); for (const x of [-3.6, 3]) for (const z of [-3.6, 3]) b("muro", x, x + 0.6, z, z + 0.6, 0.5, 3.2, 0); b("muro", -4.4, 4.4, -4.4, 4.4, 3.7, 0.4, 3); cofre(0, 0, 0.5); }
loma(-86, 32, 9, 4); cofres.push([-86, 32, 2], [-56, 24, 0]); roca(-58, -8, 3.4, 1.8); roca(-92, -8, 4, 2.2); roca(-66, 28, 3, 1.5); barrera(-60, 16, 1);
for (const [x, z] of [[-56, 34], [-66, 38], [-74, 42], [-94, 20], [-96, 4], [-95, -22], [-86, -30], [-62, -32], [-54, -22], [-52, 4], [-58, 0], [-84, 20], [-52, 46], [-94, 44]] as const) arbol(x, z);
// Patio de carga: contenedores de dos y tres pisos.
cont(-60, 60, 1, 3); cont(-60, 64.2, 1, 4); cont(-60, 62, 1, 5, 4); cont(-78, 60, 0, 5); cont(-73.8, 60, 0, 3); cont(-92, 62, 0, 4); cont(-62, 78, 0, 5); cont(-62, 88.2, 0, 3); cont(-62, 83, 0, 4, 4); cont(-76, 78, 1, 4); cont(-76, 82.2, 1, 3); cont(-90, 80, 0, 5); cont(-85.8, 80, 0, 4); cont(-88, 80, 0, 3, 4); cont(-78, 94, 1, 3);
caja(-67.6, 61, 2); caja(-70, 78); caja(-69, 82, 2.4); caja(-83, 60); caja(-70, 70); barrera(-84, 70, 0); barrera(-54, 74, 1); escaleras.push({ x: -60, z: 78, nx: 1, nz: 0, h: 4 }, { x: -92, z: 78, nx: -1, nz: 0, h: 4 }); cofres.push([-60, 62, 8], [-76, 80, 4], [-62, 76, 4], [-88, 80, 8], [-68, 90, 0], [-86, 90, 0]);
}

/** Con qué arma piezas otro mapa. */
export type Kit = { sitio: typeof sitio; casa: typeof casa; edificio: typeof edificio; obra: typeof obra; arbol: typeof arbol; auto: typeof auto; caja: typeof caja; barrera: typeof barrera; roca: typeof roca; cont: typeof cont; loma: typeof loma; cofres: [number, number, number][] };
// Se juega en un mapa a la vez: quien importa estos nombres ve siempre el elegido.
export let MAPA: MapaId = "puerto", CAJAS: readonly Caja[] = [], ESCALERAS: readonly Escalera[] = [], LUGARES_COFRE: readonly (readonly [number, number, number])[] = [], LUGARES = LUGARES_PUERTO, ADORNOS: readonly Adorno[] = [];
export let SALIDAS: readonly [number, number][] = [];
/** Por aquí circulan los autos. */
export let CALLES: readonly Calle[] = [];
export const calleCerca = (x: number, z: number) => masCercana(CALLES, x, z);
/** Pasto alto, arbustos, trigo y copas: dónde está cada uno, su radio y hasta qué altura tapa. */
export interface Escondite { x: number; z: number; radio: number; alto: number; que: "pasto" | "arbusto" | "trigo" | "copa" }
export let ESCONDITES: readonly Escondite[] = [];
let tapados = ESCONDITES;
/** Un arbusto roto ya no esconde: `ya(x, z)` dice cuáles. */
export function sinEsconder(ya: (x: number, z: number) => boolean) { ESCONDITES = tapados.filter(s => s.que !== "arbusto" || !ya(s.x, s.z)); }
export const escondido = (p: { x: number; z: number; y: number }) => ESCONDITES.some(s => p.y < s.alto - 1 && Math.hypot(p.x - s.x, p.z - s.z) < s.radio);

// ---------- Cuadrícula: cada quien revisa solo las cajas que tiene cerca ----------
const CELDA = 10, MARGEN = 2; let N = 20; const fila = (v: number) => Math.max(0, Math.min(N - 1, Math.floor((v + MEDIO) / CELDA)));
let celdas: Caja[][] = [], todas: Caja[][] = [], /** Las que ya rompieron. */ rotas: readonly number[] = [];
/** Cambia de mapa. Se llama antes de armar la partida y el dibujo. Lo que no se conoce es el puerto. */
export function elegirMapa(id: unknown) {
  MAPA = mapaValido(id) ? id : "puerto"; MEDIO = MAPA === "valle" ? MEDIO_VALLE : MEDIO_GRANDE; CALLES = callesDe(MAPA); N = Math.ceil((2 * MEDIO) / CELDA); ESCONDITES = []; cajas = []; escaleras = []; cofres = []; EDIFICIOS = []; TECHOS = []; ADORNOS = [];
  if (MAPA === "valle") { const v = mapaValle({ sitio, arbol, caja, cofres, cajas }); ADORNOS = v.adornos; ESCONDITES = v.escondites; LUGARES = [...LUGARES_VALLE, ...LUGARES_NUEVOS_VALLE]; SALIDAS = SALIDAS_VALLE; } else { const kit: Kit = { sitio, casa, edificio, obra, arbol, auto, caja, barrera, roca, cont, loma, cofres }; if (MAPA === "mexico") { const a = mapaMexico(kit); zonasMexico(kit, x => a.push(x)); ADORNOS = a; LUGARES = [...LUGARES_MEXICO, ...LUGARES_BARRIOS]; } else { mapaPuerto(); zonasPuerto(kit); LUGARES = [...LUGARES_PUERTO, ...LUGARES_NUEVOS_PUERTO]; } SALIDAS = [...(MAPA === "mexico" ? [[14, 40], [-14, -40], [40, -8], [-40, 8]] as const : [[40, 40], [-40, -40], [40, -38], [-40, 39]] as const), ...SALIDAS_GRANDES] as [number, number][]; }
  // Lo suelto que caiga en una calle se quita: por ahí pasan los autos.
  cajas = cajas.filter(c => !((c.tipo === "auto" || c.tipo === "caja" || c.tipo === "arbol" || c.tipo === "roca" || (c.tipo === "bloque" && c.h === 1.7 && c.color === 6)) && sobreCalle(CALLES, c)));
  CAJAS = cajas; ESCALERAS = escaleras; LUGARES_COFRE = cofres; celdas = Array.from({ length: N * N }, () => []);
  for (const c of CAJAS) for (let i = fila(c.x - c.w / 2 - MARGEN); i <= fila(c.x + c.w / 2 + MARGEN); i++) for (let k = fila(c.z - c.d / 2 - MARGEN); k <= fila(c.z + c.d / 2 + MARGEN); k++) celdas[i * N + k]!.push(c);
  todas = celdas; rotas = []; tapados = ESCONDITES;
}
elegirMapa("puerto");
/** Autos y cajas de madera se rompen. Un auto son varias piezas en el mismo punto: se van juntas. */
export const seRompe = (c: Caja) => c.tipo === "auto" || c.tipo === "caja";
/** Deja el mapa sin esas cajas (por su lugar en CAJAS). Es del módulo, como el mapa: se juega una partida a la vez. */
export function romper(l: readonly number[]) {
  if (l === rotas || (l.length === rotas.length && l.every((n, i) => n === rotas[i]))) return;
  rotas = l; const fuera = new Set(l.map(i => CAJAS[i])); celdas = todas.map(c => (c.some(x => fuera.has(x)) ? c.filter(x => !fuera.has(x)) : c));
}
/** Las cajas a menos de 2 de ese punto (y algunas más). */
export const cajasEn = (x: number, z: number): readonly Caja[] => celdas[fila(x) * N + fila(z)]!;
/** Recorre las celdas por las que pasa un rayo. `f` regresa hasta dónde sigue valiendo la pena buscar. */
export function porRayo(ox: number, oz: number, dx: number, dz: number, max: number, f: (l: readonly Caja[], tope: number) => number): number {
  let tope = max, t = 0; const paso = (o: number, d: number) => (d > 1e-9 ? ((Math.floor((o + MEDIO) / CELDA) + 1) * CELDA - MEDIO - o) / d : d < -1e-9 ? (Math.floor((o + MEDIO) / CELDA) * CELDA - MEDIO - o) / d : Infinity);
  let i = Math.floor((ox + MEDIO) / CELDA), k = Math.floor((oz + MEDIO) / CELDA), tx = paso(ox, dx), tz = paso(oz, dz); const ax = Math.abs(CELDA / (dx || 1e-12)), az = Math.abs(CELDA / (dz || 1e-12)), si = Math.sign(dx), sk = Math.sign(dz);
  for (let n = 0; n < 4 * N && t <= tope; n++) { if (i >= 0 && k >= 0 && i < N && k < N) tope = f(celdas[i * N + k]!, tope); if (tx < tz) { t = tx; tx += ax; i += si; } else { t = tz; tz += az; k += sk; } if (t === Infinity) break; }
  return tope;
}
