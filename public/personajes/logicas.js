/* ============ Personajes nuevos: de los mensajes de siempre a las seis animaciones lógicas ============ */
// El motor de ALV manda momentos (espera, punto, victoria, derrota…), gestos (Saludar, Ganar, Perder, Especial) y vida
// automática (lib:<id> o animaciones de momentos.js). Los personajes con esqueleto solo conocen seis lógicas
// (ALV_FORMATO_PERSONAJES_V3.md §12.2). Esta tabla las traduce. Sin DOM ni 3D: la prueban en Node (logicas.test.ts).
(function (raiz) {
  "use strict";
  const LOGICAS = ["reposo", "entrada", "saludo", "victoria", "derrota", "especial"];
  const DIRECTO = {
    espera: "reposo", respirar: "reposo", quieto: "reposo",
    punto: "victoria", victoria: "victoria", ganar: "victoria", celebrar: "victoria",
    derrota: "derrota", perder: "derrota",
    saludar: "saludo", saludo: "saludo", hola: "saludo",
    especial: "especial", entrada: "entrada", llegada: "entrada", bailar: "victoria",
  };
  // Pistas por nombre para la vida automática y las animaciones de momentos.js / gestos.js.
  // Regla: un id de la biblioteca cae en la misma lógica que su respaldo de ALV (perfiles-animacion.json); lo revisa
  // nucleo.test.ts con todos los pares. Orden: lo más específico primero.
  const PISTAS = [
    [/personality_|idle|respir|look_around|restless|mirar/, "reposo"],
    [/wave|salud|hola|greet/, "saludo"],
    [/confus|confund|derrot|triste|sad|cabeza-baja|caer|knock|mareo|dizzy|shrug|pisot|brazos-caidos/, "derrota"],
    [/victor|cheer|celebr|joy|alegr|arms_up|brazos-arriba|puno|salto|baile|dance|clap|aplau|presum|flex/, "victoria"],
    [/especial|furia|visor|rayo|telara|poder/, "especial"],
  ];
  /** Lógica para un nombre de momento, gesto o vida. Siempre devuelve una: lo que no se reconoce es reposo. */
  function logicaDe(cual) {
    if (typeof cual !== "string") return "reposo";
    const n = cual.toLowerCase().replace(/^lib:/, "");
    if (LOGICAS.indexOf(n) >= 0) return n;
    if (Object.prototype.hasOwnProperty.call(DIRECTO, n)) return DIRECTO[n];
    for (const [re, l] of PISTAS) if (re.test(n)) return l;
    return "reposo";
  }
  /** Festejo: en CELEBRATION3 un brazo atraviesa la cabeza o el pelo (130 de 232 figuras, medido el 24 dic); con CHEER, ninguna
   *  de tamaño normal. Los gigantes se quedan con el suyo: a Lagarto le pasa al revés. `tiene(clip)`: si la figura lo trae. */
  const clipLimpio = (clip, familia, tiene) => (clip === "CELEBRATION3" && familia !== "bigfig" && tiene("CHEER") ? "CHEER" : clip);
  /** Las que se repiten solas (las demás se tocan una vez y vuelven a reposo). */
  const EN_BUCLE = { reposo: true };
  /** Velocidad de un clip del juego: siempre 1, como en el juego (coordinación, 2026-11-26: «lo hacen muy rápido»). La
   *  velocidad y la intensidad de los perfiles de vida y de los gestos eran para las tablas rígidas del motor viejo; en las
   *  figuras nuevas la personalidad se nota en qué clips elige y cada cuánto, no en acelerarlos. */
  const velocidadClip = () => 1;
  /** Cruce normalizado. Las claves del Map pueden ser las propias acciones; no las modifica. */
  function pasoCruce(estado, dt, mezcla) {
    const t = estado.t + Math.max(0, dt), inicial = estado.pesoEntranteInicial;
    const w = mezcla > 0 ? Math.min(1, inicial + t / mezcla) : 1;
    const pesos = new Map([[estado.entrante, w]]);
    const factor = inicial < 1 ? (1 - w) / (1 - inicial) : 0;
    for (const [a, peso] of estado.pesosSalientesIniciales) {
      pesos.set(a, peso * factor);
    }
    return { ...estado, t, pesos };
  }
  /** Al cambiar de lógica usa una rampa lineal; dentro de ella sigue la meta móvil sin superar esa velocidad. */
  function pasoCompensacion(estado, meta, logica, dt, mezcla) {
    const valor = estado ? estado.valor : 0;
    const cambio = !estado || estado.logica !== logica;
    const velocidad = cambio ? (mezcla > 0 ? Math.abs(meta - valor) / mezcla : 0) : estado.velocidad;
    const t = cambio ? 0 : estado.t;
    const delta = meta - valor, paso = Math.max(0, dt);
    if (mezcla <= 0) return { valor: meta, logica, velocidad, t: 0 };
    // Durante la rampa del cambio de lógica (MEZCLA s, igual que el cruce): lineal a la velocidad fijada al cambiar. Fuera de
    // ella, o si el cambio partió de la propia meta (velocidad 0), sigue la meta como siempre (dt·6): una cadera que gira
    // dentro del mismo reposo no se queda atrás (con el límite lineal llegaba a 9.5° de retraso; medido el 2026-11-26).
    const enRampa = t < mezcla && velocidad > 0;
    const mov = enRampa ? Math.sign(delta) * Math.min(Math.abs(delta), velocidad * paso) : delta * Math.min(1, paso * 6);
    return { valor: valor + mov, logica, velocidad, t: t + paso };
  }
  /** Si una acción que se vuelve a pedir arranca desde el principio. Sí: la que ya suena (repetir una lógica de bucle), la
   *  que no tiene peso y la que ya llegó a su final aunque todavía se esté apagando (si no, se queda en su último cuadro,
   *  termina al instante y el gesto pedido no se ve; medido el 2026-11-26 con WAVE pedido a 0.1 s de haber terminado).
   *  No: la que se está apagando a media animación, que sube desde su peso sin saltar (E3). */
  function debeReiniciar(esActual, pesoInicial, terminada) {
    return !!esActual || !(pesoInicial > 0) || !!terminada;
  }
  /**
   * Transformación (Elías, 24 dic: «corregir la transformación, como crecer Bruce Banner a Hulk»). Antes la figura se encogía a
   * nada y la otra salía de cero. Ahora, si cambia de tamaño, la vieja crece (o se achica) en tres pulsos hasta casi la altura
   * de la otra, se cambian a esa misma altura y la nueva termina el camino con rebote. Si miden lo mismo, giro con destello.
   * `a` y `b`: altura de la vieja y de la nueva; `t`: segundos desde que empezó; `cambio`: segundo en que se cambiaron (null =
   * todavía no; si la nueva tarda en bajar, la vieja espera temblando). Devuelve altura, ancho (×), giro (rad), brillo y temblor.
   */
  const TF = { pulsos: 3, carga: 0.9, cargaIgual: 0.32, sale: 0.45, casi: 0.78 };
  const mismaTalla = (a, b) => Math.abs(b / a - 1) < 0.12;
  const cargaTransformacion = (a, b) => (mismaTalla(a, b) ? TF.cargaIgual : TF.carga);
  const rebote = (x, k) => 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
  function transformacion(a, b, t, cambio, modo) {
    // Armadura y capullo: la nueva ya está en su lugar y a su tamaño; solo se asienta.
    if (cambio != null && modo && modo !== "partes") {
      const v = Math.min(1, Math.max(0, (t - cambio) / (SALE[modo] || TF.sale))), s = Math.sin(Math.min(1, v * 2) * Math.PI);
      return { alto: b * (1 + 0.05 * s), ancho: 1 - 0.03 * s, giro: 0, brillo: 0.3 * Math.pow(1 - v, 3), tiembla: 0, fin: v >= 1 };
    }
    const carga = cargaTransformacion(a, b), igual = mismaTalla(a, b);
    const giroAntes = x => (x < carga ? Math.PI * Math.pow(x / carga, 2) : Math.PI + (x - carga) * 9);
    if (cambio == null) {
      const u = Math.min(1, Math.max(0, t / carga));
      if (igual) return { alto: a * (1 - 0.13 * Math.sin(u * Math.PI)), ancho: 1 + 0.12 * Math.sin(u * Math.PI), giro: giroAntes(Math.max(0, t)), brillo: u * 0.9, tiembla: 0, fin: false };
      const s = u * TF.pulsos, i = Math.min(TF.pulsos, Math.floor(s + 1e-9)), f = i === TF.pulsos ? 0 : Math.min(1, (s - i) / 0.55);
      const k = (i + (f > 0 ? rebote(f, 1.7) : 0)) / TF.pulsos;
      return { alto: a + (b - a) * TF.casi * k, ancho: 1 + 0.14 * Math.sin(f * Math.PI), giro: 0, brillo: 0.25 + 0.6 * u, tiembla: 0.02 + 0.03 * u, fin: false };
    }
    const v = Math.min(1, Math.max(0, (t - cambio) / TF.sale));
    if (igual) {
      const g0 = giroAntes(cambio), vuelta = Math.ceil(g0 / (2 * Math.PI) + 1e-9) * 2 * Math.PI;
      return { alto: b * (1 + 0.1 * Math.sin(v * Math.PI)), ancho: 1 - 0.05 * Math.sin(v * Math.PI), giro: v >= 1 ? 0 : g0 + (vuelta - g0) * (1 - Math.pow(1 - v, 3)), brillo: 0.9 * Math.pow(1 - v, 2), tiembla: 0, fin: v >= 1 };
    }
    const m = a + (b - a) * TF.casi;
    return { alto: m + (b - m) * rebote(v, 2.6), ancho: 1 + 0.08 * Math.sin(v * Math.PI), giro: 0, brillo: 0.85 * Math.pow(1 - v, 2), tiembla: 0, fin: v >= 1 };
  }
  // ---------- Transformaciones propias, como en el videojuego (Elías, 24 dic 2026) ----------
  // «partes»: Banner tiembla y cada parte del cuerpo se vuelve la de Hulk. «armadura»: las piezas del traje llegan volando y se
  // le ponen a Tony («quitar-armadura»: salen volando). «capullo»: a Peter lo envuelve la telaraña y sale Spider-Man
  // («simbionte»: lo mismo, en negro). Todo se arma con las piezas de los dos modelos; no usa clips nuevos.
  const SALE = { "quitar-armadura": 0.8, capullo: 0.5, simbionte: 0.5 };
  const PZ = {
    partes: { prologo: 0.4, paso: 0.28, dura: 0.24, turno: { brazoD: 0, brazoI: 1, piernas: 2, cuerpo: 2, cabeza: 2.5 } },
    armadura: { prologo: 0.1, paso: 0.17, dura: 0.42, turno: { piernas: 0, cuerpo: 1, brazoI: 2, brazoD: 3, cabeza: 4 } },
  };
  const CAPULLO = { teje: 0.7, abre: 0.95 };
  /** Grupo del cuerpo al que pertenece una malla, por su nombre y los de sus padres (malla primero). */
  function grupoDePieza(nombres) {
    for (const n of nombres) {
      if (/^(Left(Hand|Arm|ForeArm|Weapon|Sleeve|Shoulder)|(Arm|Hand)Left)/i.test(n)) return "brazoI";
      if (/^(Right(Hand|Arm|ForeArm|Weapon|Sleeve|Shoulder)|(Arm|Hand)Right)/i.test(n)) return "brazoD";
      if (/^(Hips|(Left|Right)(Leg|UpLeg|Foot))[ _]\d|^(Left|Right)(Leg|UpLeg|Foot)/i.test(n)) return "piernas";
      if (/^(Head|Hat|Hair|Glasses|Neck)/i.test(n)) return "cabeza";
      if (/^(Body|Backplate|Spine|Hips|Pelvis|Attach)/i.test(n)) return "cuerpo";
    }
    return "cuerpo";
  }
  /**
   * Un cuadro del cambio por piezas. `grupos`: los que trae la nueva. `t`: segundos desde que empezó; `t0`: segundo en que
   * empieza a llegar la primera (null = la nueva no ha bajado: la vieja sigue temblando). Devuelve la altura del cuerpo, brillo,
   * temblor, `piezas[grupo]` = { u: avance 0…1, escala, lejos: 1 = en su punto de partida } y `listo`.
   */
  function pasoPiezas(modo, grupos, a, b, t, t0) {
    const P = PZ[modo], crece = modo === "partes", min = Math.min(...grupos.map(g => P.turno[g])), piezas = {};
    let suma = 0;
    for (const g of grupos) {
      const u = t0 == null ? 0 : Math.min(1, Math.max(0, (t - t0 - (P.turno[g] - min) * P.paso) / P.dura));
      piezas[g] = crece ? { u, escala: 0.5 + 0.5 * rebote(u, 3), lejos: 0 } : { u, escala: 0.75 + 0.25 * u, lejos: 1 - Math.pow(u, 1.6) };
      suma += crece && u > 0 ? rebote(u, 1.7) : u;
    }
    const k = suma / grupos.length, enoja = Math.min(1, t / P.prologo);
    return {
      alto: crece ? a * (1 - 0.06 * Math.sin(enoja * Math.PI)) + (b - a) * TF.casi * k : a,
      brillo: crece ? 0.45 * enoja + 0.25 * k : 0.15 * k, tiembla: crece ? 0.012 + 0.02 * enoja : 0.004 * k,
      piezas, listo: grupos.every(g => piezas[g].u >= 1),
    };
  }
  /** Capullo: `teje` 0…1 (sube de los pies a la cabeza), `giro` de la figura adentro, `listo` para cambiar de cuerpo. */
  function pasoCapullo(t) {
    const u = Math.min(1, Math.max(0, t / CAPULLO.teje));
    return { teje: 1 - Math.pow(1 - u, 1.5), giro: 4 * Math.PI * u * u * (3 - 2 * u), tiembla: t > CAPULLO.teje ? 0.03 : 0.006, listo: t >= CAPULLO.abre };
  }
  /** La pieza `i` de la armadura al salir volando: { lejos 0…1, escala }. */
  function pasoSalida(i, t) { const u = Math.min(1, Math.max(0, (t - i * 0.05) / 0.5)); return { lejos: u * u, escala: 1 - Math.pow(u, 3) }; }
  /**
   * Segundos que un clip se queda congelado en su primera pose. Los golpes del juego (FIGHT…_RETURN) traen solo el regreso a la
   * guardia: hasta 3 s con el puño estirado y luego vuelven. `pistas`: [{ times, values }] de los giros de los huesos.
   */
  function pausaInicial(pistas) {
    let fin = Infinity;
    for (const { times, values } of pistas) {
      const n = values.length / times.length;
      let i = 0;
      while (i + 1 < times.length && [...Array(n).keys()].every(k => Math.abs(values[(i + 1) * n + k] - values[k]) < 0.04)) i++;
      if (i + 1 < times.length) fin = Math.min(fin, times[i]);
    }
    return isFinite(fin) ? fin : 0;
  }
  const api = { clipLimpio, PZ, grupoDePieza, pasoPiezas, pasoCapullo, pasoSalida, pausaInicial, transformacion, cargaTransformacion, LOGICAS, logicaDe, EN_BUCLE, velocidadClip, pasoCruce, pasoCompensacion, debeReiniciar };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.LogicasALV = api;
})(typeof self !== "undefined" ? self : this);
