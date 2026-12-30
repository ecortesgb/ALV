// Las zonas nuevas de El valle (la franja que ganó al pasar de 400 a 700). Se arman con las piezas de arena-mapa-valle.ts.
import type { Lugar } from "./arena-mapa";
import type { piezasValle } from "./arena-mapa-valle";

export const LUGARES_NUEVOS_VALLE: readonly Lugar[] = [{ n: "Pueblo Minero", x: 220, z: 218 }, { n: "El Lago", x: -220, z: -215 }, { n: "La Aldea", x: 218, z: -215 }, { n: "Las Ruinas", x: -218, z: 220 }, { n: "Los Molinos", x: -90, z: 222 }, { n: "El Campamento", x: 130, z: -225 }, { n: "El Rancho", x: 222, z: 80 }, { n: "La Cantera", x: -225, z: -80 }];
/** El agua del lago: se pinta en el piso y se camina. */
export const LAGO = { x: -220, z: -215, r: 38 };

export function zonasValle({ sitio, cofres, C, torre, casa, loma, roca, barda, paca, carreta, farol, banca, caja, pon }: ReturnType<typeof piezasValle>) {
  // Pueblo minero: casas de tablón, la torre del tiro, vagonetas y la boca de la mina en la loma.
  torre(220, 218, 3, { muro: C.troncoOscuro, piso: C.tablon, baranda: true, techo: C.gris, escalera: true });
  for (const [x, z, g] of [[196, 200, 0], [244, 200, 0], [194, 238, 2], [222, 250, 2]] as const) casa(x, z, g, C.tronco, C.gris);
  loma(252, 242, 18, 6); for (const [x, z] of [[238, 224], [204, 224], [252, 214]] as const) roca(x, z, 4, 2.4);
  for (const x of [206, 212, 228]) { sitio(x, 204).b("bloque", -1.2, 1.2, -0.8, 0.8, 0, 1.3, C.gris); } farol(210, 232); farol(232, 232); caja(236, 208); cofres.push([252, 242, 3], [208, 206, 0]);
  // El lago: tres islas unidas por muelles y una cabaña en la de en medio.
  { const { x, z } = LAGO; loma(x, z, 13, 3); loma(x - 22, z + 16, 8, 2); loma(x + 22, z - 14, 8, 2);
    { const { b, cofre } = sitio(x, z); for (const a of [-3.5, 3]) for (const c of [-3.5, 3]) b("muro", a, a + 0.5, c, c + 0.5, 1.5, 3, C.troncoOscuro); b("bloque", -4.5, 4.5, -4.5, 4.5, 4.5, 0.4, C.turquesa); cofre(0, 0, 1.5); }
    for (const [x0, x1, z0, z1] of [[-20, -10, 8, 10], [10, 20, -10, -8], [-1.2, 1.2, 11, 42]] as const) sitio(x, z).b("bloque", x0, x1, z0, z1, 0, 0.4, C.tablon);
    cofres.push([x - 22, z + 16, 1], [x + 22, z - 14, 1], [x, z + 40, 0.4]); farol(x + 3, z + 42); }
  // La aldea: casas en rueda alrededor del pozo.
  for (const [x, z, g, c, t] of [[218, -190, 2, C.amarillo, C.turquesa], [244, -202, 3, C.celeste, C.azul], [246, -230, 3, C.rojo, C.turquesa], [218, -242, 0, C.menta, C.azul], [190, -230, 1, C.crema, C.turquesa], [190, -202, 1, C.celeste, C.azul]] as const) casa(x, z, g, c, t);
  sitio(218, -216).b("oculta", -1.3, 1.3, -1.3, 1.3, 0, 1.1, C.piedra); pon("pozo", 218, -216); banca(212, -216, 1); banca(224, -216, 1); paca(204, -208); carreta(232, -218, 1); farol(206, -228); farol(230, -204); cofres.push([218, -208, 0], [230, -226, 0]);
  // Las ruinas: plaza de columnas rotas y dos torres caídas.
  { const { b, esc, cofre } = sitio(-218, 220);
    for (let i = 0; i < 6; i++) for (const z of [-18, 18]) b("muro", -20 + i * 8, -18.4 + i * 8, z, z + 1.6, 0, 2 + ((i * 7 + z + 21) % 5), C.ruina);
    b("muro", -12, 12, -8, -7, 0, 3, C.ruina); b("muro", -12, -11, -7, 7, 0, 4.4, C.ruina); b("muro", 11, 12, -7, 2, 0, 2.2, C.ruina);
    for (const x of [-28, 24]) { b("muro", x, x + 5, -3, 3, 0, 7, C.ruina); esc(x + (x < 0 ? 5 : 0), 0, x < 0 ? 1 : -1, 0, 7); cofre(x + 2.5, 0, 7); }
    cofre(0, 0); cofre(8, 10); }
  // Los molinos: tres torres de piedra con aspas de tablón.
  for (const [x, z] of [[-112, 214], [-90, 236], [-68, 210]] as const) { const { b, cofre } = sitio(x, z); b("muro", -2.5, 2.5, -2.5, 2.5, 0, 9, C.crema); b("bloque", -3, 3, -3, 3, 9, 1, C.teja); b("bloque", -7, 7, 2.6, 3, 7.4, 0.8, C.tablon); b("bloque", -0.4, 0.4, 2.6, 3, 3, 9.6, C.tablon); cofre(0, -4.5); paca(x + 7, z - 3); }
  // El campamento: tiendas de lona alrededor de la fogata y una torre de vigía.
  for (const [x, z, c] of [[114, -218, C.rojo], [130, -208, C.azul], [146, -218, C.amarillo], [118, -238, C.menta], [142, -240, C.celeste]] as const) { const { b, cofre } = sitio(x, z); for (let i = 0; i < 4; i++) b("bloque", -3 + i * 0.7, 3 - i * 0.7, -2.5, 2.5, i * 0.6, 0.6, c); cofre(0, 4); }
  sitio(130, -225).b("oculta", -1, 1, -1, 1, 0, 0.45, C.piedra); pon("fogata", 130, -225); torre(166, -240, 2, { muro: C.tronco, piso: C.tablon, baranda: true, techo: C.turquesa, escalera: true });
  // El rancho: granero, corral y pacas.
  casa(206, 62, 0, C.rojo, C.teja); casa(240, 62, 0, C.tronco, C.azul);
  for (const [x0, x1, z0, z1] of [[196, 215, 96, 96.6], [225, 250, 96, 96.6], [196, 196.6, 78, 96], [249.4, 250, 78, 96]] as const) barda(x0, x1, z0, z1, 1.2, C.tronco);
  for (const [x, z] of [[206, 84], [214, 88], [236, 86], [228, 74]] as const) paca(x, z); carreta(250, 72, 0); cofres.push([222, 88, 0], [240, 82, 0]);
  // La cantera: terrazas de piedra que se suben a pie.
  { const { b, cofre } = sitio(-225, -80); for (let i = 0; i < 8; i++) b("piedra", -22 + i * 2.6, 22 - i * 2.6, -18 + i * 2.1, 18 - i * 2.1, i * 0.5, 0.5, C.piedra); cofre(0, 0, 4); }
  roca(-252, -62, 5, 3); roca(-198, -100, 4, 2); roca(-250, -100, 4, 2.6); cofres.push([-200, -70, 0]);
}
