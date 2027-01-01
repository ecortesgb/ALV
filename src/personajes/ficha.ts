// Lee y valida la ficha de un personaje que entrega producción (CONTRATO-ENTREGA.md §3).
// Lo que llega de un servidor no es confiable: se revisa campo por campo y se rechaza lo que no cuadra.
import { familia } from "./familias";
import { ACCIONES_JUEGO, HUESOS_LOGICOS, LOGICAS, esId, esLogica, type AccionJuego, type Ficha, type HuesoLogico, type Logica } from "./tipos";

const texto = (x: unknown, max = 80): x is string => typeof x === "string" && x.length > 0 && x.length <= max;
/** Ruta relativa sin salir hacia arriba ni ser una dirección completa. */
const ruta = (x: unknown): x is string =>
  typeof x === "string" && x.length > 0 && x.length <= 200 && !/^[a-z]+:|^\/|\\|(^|\/)\.\.(\/|$)/i.test(x) && /^[\w./-]+$/.test(x);
const clip = (x: unknown): x is string => typeof x === "string" && /^[\w .:-]{1,80}$/.test(x);

export type Resultado = { ok: true; ficha: Ficha } | { ok: false; errores: string[] };

export function leerFicha(x: unknown, opciones: { rutasLibres?: boolean } = {}): Resultado {
  const e: string[] = [];
  const f = (x ?? {}) as Record<string, unknown>;
  const okRuta = (r: unknown) => ruta(r) || (opciones.rutasLibres === true && typeof r === "string" && /^(\.\.\/)*[\w./-]+$/.test(r));
  if (!esId(f.id)) e.push("id");
  if (!texto(f.nombre, 60)) e.push("nombre"); // «Spider-Man (Tom Holland) Far From Home sin máscara» pasa de 40
  if (!esId(f.saga)) e.push("saga");
  if (!esId(f.grupo)) e.push("grupo");
  if (!["heroe", "villano", "otro"].includes(f.bando as string)) e.push("bando");
  const fam = esId(f.familia) ? familia(f.familia) : null;
  if (!fam) e.push("familia");
  if (f.rig !== "esqueleto" && f.rig !== "rigido") e.push("rig");
  else if (fam && fam.rig !== f.rig) e.push("rig distinto al de su familia");
  if (!okRuta(f.glb) || !/\.glb$/i.test(String(f.glb))) e.push("glb");
  const fotos = (f.fotos ?? {}) as Record<string, unknown>;
  if (!okRuta(fotos.tarjeta) || !okRuta(fotos.busto)) e.push("fotos");

  const huesos: Partial<Record<HuesoLogico, string>> = {};
  for (const [k, v] of Object.entries((f.huesos ?? {}) as Record<string, unknown>)) {
    if (!(HUESOS_LOGICOS as readonly string[]).includes(k) || !clip(v)) { e.push("huesos." + k); continue; }
    huesos[k as HuesoLogico] = v;
  }
  if (!huesos.cabeza) e.push("huesos.cabeza");

  const an = (f.animaciones ?? {}) as Record<string, unknown>;
  const mapa: Partial<Record<Logica, string>> = {};
  for (const [k, v] of Object.entries((an.mapa ?? {}) as Record<string, unknown>)) {
    if (!esLogica(k) || !clip(v)) { e.push("animaciones.mapa." + k); continue; }
    mapa[k] = v;
  }
  if (!mapa.reposo) e.push("animaciones.mapa.reposo");
  const respaldo: Partial<Record<Logica, Logica>> = {};
  for (const [k, v] of Object.entries((an.respaldo ?? {}) as Record<string, unknown>)) {
    if (!esLogica(k) || !esLogica(v) || k === v) { e.push("animaciones.respaldo." + k); continue; }
    respaldo[k] = v;
  }
  const vida = Array.isArray(an.vida) ? an.vida : [];
  if (vida.length > 6 || !vida.every(clip)) e.push("animaciones.vida");
  const sentado = an.sentado == null ? null : an.sentado;
  if (sentado !== null && !clip(sentado)) e.push("animaciones.sentado");

  const med = (f.medidas ?? {}) as Record<string, unknown>;
  if (typeof med.altura !== "number" || !(med.altura > 0) || med.altura > 1000) e.push("medidas.altura");
  const carga = (f.carga ?? {}) as Record<string, unknown>;
  const rug = carga.rugosidad == null ? null : carga.rugosidad;
  if (typeof carga.colores_srgb !== "boolean") e.push("carga.colores_srgb");
  if (rug !== null && (typeof rug !== "number" || rug < 0 || rug > 1)) e.push("carga.rugosidad");
  const metal = Array.isArray(carga.metal) ? carga.metal : [];
  if (!metal.every(clip)) e.push("carga.metal");
  if (carga.acabado != null && carga.acabado !== "plastico") e.push("carga.acabado");
  const satinado = Array.isArray(carga.satinado) ? carga.satinado : [];
  if (satinado.length > 40 || !satinado.every(clip)) e.push("carga.satinado");
  const grano = carga.grano == null ? null : carga.grano as Record<string, unknown>;
  if (grano !== null && (typeof grano !== "object" || Array.isArray(grano) || Object.keys(grano).length > 40 || !Object.entries(grano).every(([m, x]) => clip(m) && typeof x === "number" && x > 0 && x <= 1))) e.push("carga.grano");

  const origen = (f.origen ?? {}) as Record<string, unknown>;
  if (!["juego", "ldraw", "propia"].includes(origen.fuente as string)) e.push("origen.fuente");
  if (typeof f.publica !== "boolean") e.push("publica");
  else if (f.publica && origen.fuente === "juego") e.push("publica: lo de un juego nunca es público");
  const cal = (f.calidad ?? {}) as Record<string, unknown>;
  if (!["borrador", "jugable", "revision", "aprobado"].includes(cal.estado as string)) e.push("calidad.estado");

  // Bloque opcional `juego` (§3): <id>-juego.glb junto a la ficha y acciones conocidas → nombre de clip.
  let juego: Ficha["juego"];
  if (f.juego != null) {
    const j = f.juego as Record<string, unknown>;
    const clips: Partial<Record<AccionJuego, string>> = {};
    if (!okRuta(j.glb) || String(j.glb) !== `${String(f.id)}-juego.glb`) e.push("juego.glb");
    for (const [k, v] of Object.entries((j.clips ?? {}) as Record<string, unknown>)) {
      if (!(ACCIONES_JUEGO as readonly string[]).includes(k) || !clip(v)) { e.push("juego.clips." + k); continue; }
      clips[k as AccionJuego] = v;
    }
    if (!Object.keys(clips).length) e.push("juego.clips");
    juego = { glb: j.glb as string, clips };
  }

  // Bloque opcional `poderes` (Elías, 27 nov 2026): <id>-poderes.glb junto a la ficha y poder → clip (a lo más 8).
  let poderes: Ficha["poderes"];
  if (f.poderes != null) {
    const p = f.poderes as Record<string, unknown>;
    const clips: Record<string, string> = {};
    if (!okRuta(p.glb) || String(p.glb) !== `${String(f.id)}-poderes.glb`) e.push("poderes.glb");
    const lista = Object.entries((p.clips ?? {}) as Record<string, unknown>);
    if (lista.length > 8) e.push("poderes.clips");
    for (const [k, v] of lista.slice(0, 8)) {
      if (!/^[a-z][a-z0-9-]{0,23}$/.test(k) || !clip(v)) { e.push("poderes.clips." + k.slice(0, 24)); continue; }
      clips[k] = v;
    }
    if (!Object.keys(clips).length) e.push("poderes.clips");
    poderes = { glb: p.glb as string, clips };
  }

  // Bloque opcional `sets` (Elías, 27 nov 2026): sets de movimientos que aloja este personaje (a lo más 12, de 16 clips).
  let sets: Ficha["sets"];
  if (f.sets != null) {
    sets = {};
    const lista = typeof f.sets === "object" ? Object.entries(f.sets as Record<string, unknown>) : [];
    if (!lista.length || lista.length > 12) e.push("sets");
    for (const [k, v] of lista.slice(0, 12)) {
      const s = (v ?? {}) as Record<string, unknown>, clips: Record<string, string> = {};
      if (!/^[a-z][a-z0-9]{0,15}$/.test(k) || !okRuta(s.glb) || String(s.glb) !== `${String(f.id)}-set-${k}.glb`) { e.push("sets." + k.slice(0, 16)); continue; }
      const movs = Object.entries((s.clips ?? {}) as Record<string, unknown>);
      if (!movs.length || movs.length > 16) e.push(`sets.${k}.clips`);
      for (const [m, c] of movs.slice(0, 16)) {
        if (!/^[a-z][a-z0-9-]{0,15}$/.test(m) || !clip(c)) { e.push(`sets.${k}.clips.${m.slice(0, 16)}`); continue; }
        clips[m] = c;
      }
      sets[k] = { glb: s.glb as string, clips };
    }
  }

  if (e.length) return { ok: false, errores: e };
  return {
    ok: true,
    ficha: {
      id: f.id as string, nombre: f.nombre as string, saga: f.saga as string, grupo: f.grupo as string, bando: f.bando as Ficha["bando"],
      familia: f.familia as string, rig: f.rig as Ficha["rig"], glb: f.glb as string,
      fotos: { tarjeta: fotos.tarjeta as string, busto: fotos.busto as string },
      huesos, animaciones: { mapa, respaldo, vida: vida as string[], sentado: sentado as string | null },
      medidas: { altura: med.altura as number, pies_en_cero: med.pies_en_cero !== false, frente: "+Z" },
      carga: { colores_srgb: carga.colores_srgb as boolean, rugosidad: rug as number | null, metal: metal as string[], ...(carga.acabado === "plastico" ? { acabado: "plastico" as const, satinado: satinado as string[] } : {}), ...(grano ? { grano: grano as Record<string, number> } : {}) },
      origen: { fuente: origen.fuente as Ficha["origen"]["fuente"], juego: origen.juego as string | undefined,
        personaje_juego: origen.personaje_juego as string | undefined, herramienta: origen.herramienta as string | undefined },
      publica: f.publica as boolean,
      calidad: { estado: cal.estado as Ficha["calidad"]["estado"], notas: typeof cal.notas === "string" ? cal.notas.slice(0, 300) : undefined },
      ...(juego ? { juego } : {}),
      ...(poderes ? { poderes } : {}),
      ...(sets ? { sets } : {}),
    },
  };
}

/** Las lógicas que faltan en el mapa (para avisar a producción, no es error). */
export const logicasQueFaltan = (f: Ficha): Logica[] => LOGICAS.filter(l => !f.animaciones.mapa[l]);
