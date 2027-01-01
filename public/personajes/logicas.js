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
    if (cambio != null && modo === "gesto") return { alto: b, ancho: 1, giro: 0, brillo: 0, tiembla: 0, fin: true }; // la propia figura hace el cambio con la mano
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
  // le ponen a Tony («quitar-armadura»: salen volando). «casco» y «quitar-casco»: lo mismo, solo con la cabeza (Star-Lord). «capullo»: a Peter lo envuelve la telaraña y sale Spider-Man
  // («simbionte»: lo mismo, en negro). Todo se arma con las piezas de los dos modelos; no usa clips nuevos.
  const SALE = { "quitar-armadura": 0.8, "quitar-casco": 0.6, capullo: 0.5, simbionte: 0.5 };
  const PZ = {
    partes: { prologo: 0.4, paso: 0.28, dura: 0.24, turno: { brazoD: 0, brazoI: 1, piernas: 2, cuerpo: 2, cabeza: 2.5 } },
    armadura: { prologo: 0.1, paso: 0.17, dura: 0.42, turno: { piernas: 0, cuerpo: 1, brazoI: 2, brazoD: 3, cabeza: 4 } },
    casco: { prologo: 0.1, paso: 0, dura: 0.55, turno: { cabeza: 0 } },
  };
  const CAPULLO = { teje: 0.7, abre: 0.95 };
  /** Grupo del cuerpo al que pertenece una malla, por su nombre y los de sus padres (malla primero). */
  function grupoDePieza(nombres) {
    for (const n of nombres) {
      if (/^(Left(Hand|Arm|ForeArm|Weapon|Sleeve|Shoulder)|(Arm|Hand)Left)/i.test(n)) return "brazoI";
      if (/^(Right(Hand|Arm|ForeArm|Weapon|Sleeve|Shoulder)|(Arm|Hand)Right)/i.test(n)) return "brazoD";
      if (/^(Hips|(Left|Right)(Leg|UpLeg|Foot))[ _]\d|^(Left|Right)(Leg|UpLeg|Foot)/i.test(n)) return "piernas";
      if (/^(Head|Hat|Hair|Glasses|Neck)|^ldraw[ _]casco/i.test(n)) return "cabeza";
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
  /**
   * Brazos que no atraviesan el cuerpo (Elías, 24 dic). Las animaciones del juego meten la mano en el torso o en la cabeza al
   * aplaudir, asustarse, dar espadazos… Aquí se busca el punto del antebrazo o la mano que más entró y se gira el brazo entero
   * desde el hombro, lo justo para sacarlo (hacia el frente, su lado o la espalda, lo que quede más cerca). Medidas de la
   * minifigura en metros: `s` las pasa a la escala de los puntos. Es continuo: un roce menor que ROCE no mueve nada.
   * `puntos`: [[x,y,z]…]; `hombro`: [x,y,z]; `torso`: 8 esquinas (arriba: frente izq., frente der., atrás izq., atrás der.; abajo
   * igual); `memoria`: objeto del brazo, se queda entre cuadros; `cabeza`: { base, eje (unitario) } o null; `lado`: 1 izquierdo, -1 derecho. Devuelve un giro [x,y,z,w] o null.
   */
  const ROCE = 0.004, CABEZA_R = 0.053, CABEZA_ALTO = 0.085, GIRO_MAX = 0.9;
  const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unitario = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const porQ = (q, r) => [q[3] * r[0] + q[0] * r[3] + q[1] * r[2] - q[2] * r[1], q[3] * r[1] - q[0] * r[2] + q[1] * r[3] + q[2] * r[0],
    q[3] * r[2] + q[0] * r[1] - q[1] * r[0] + q[2] * r[3], q[3] * r[3] - q[0] * r[0] - q[1] * r[1] - q[2] * r[2]];
  const girar = (q, v) => { const t = cruz(q, v).map(x => 2 * x), u = cruz(q, t); return [v[0] + q[3] * t[0] + u[0], v[1] + q[3] * t[1] + u[1], v[2] + q[3] * t[2] + u[2]]; };
  function apartarBrazo(puntos, hombro, torso, cabeza, lado, s, memoria) {
    const centro = [0, 1, 2].map(k => torso.reduce((x, c) => x + c[k], 0) / 8);
    const cara = (a, b, c) => { let n = unitario(cruz(resta(torso[b], torso[a]), resta(torso[c], torso[a]))); if (punto(n, resta(torso[a], centro)) < 0) n = n.map(x => -x); return { n, d: punto(n, torso[a]) }; };
    const suyo = lado > 0 ? cara(0, 2, 4) : cara(1, 3, 5), otro = lado > 0 ? cara(1, 3, 5) : cara(0, 2, 4);
    const salidas = [cara(0, 1, 4), suyo, cara(2, 3, 6)], tapas = [otro, cara(0, 1, 2), cara(4, 5, 6)];
    // Por dónde sale el brazo entero: por donde el punto que más entró tenga que moverse menos. Una sola elección para la mano y
    // el antebrazo (si cada uno tira por su lado no sale ninguno), con pesos para que no brinque de una salida a otra. Cuenta
    // menos la que va a lo largo del brazo: girándolo desde el hombro no se llega.
    const cuesta = [1e-6, 1e-6, 1e-6];
    for (const p of puntos) {
      const a = salidas.map(c => c.d - punto(c.n, p));
      if (Math.min(...a, ...tapas.map(c => c.d - punto(c.n, p))) <= 0) continue;
      const u = unitario(resta(p, hombro));
      a.forEach((x, i) => { cuesta[i] = Math.max(cuesta[i], x / Math.max(0.2, 1 - punto(salidas[i].n, u) ** 2)); });
    }
    // `memoria.salida`: por dónde venía saliendo este brazo (partes que suman 1); esa salida se siente más barata y no se cambia por poco.
    const antes = memoria && memoria.salida, peso = cuesta.map((x, i) => 1 / (x * (antes ? 1.5 - antes[i] : 1)) ** 4);
    if (memoria) { const suma = peso[0] + peso[1] + peso[2]; memoria.salida = cuesta[0] > 1e-6 ? peso.map(x => x / suma) : null; }
    let q = [0, 0, 0, 1], movio = false;
    for (let vuelta = 0; vuelta < 10; vuelta++) {
      let hondo = ROCE * s, hacia = null, brazo = null;
      for (const p0 of puntos) {
        const r = girar(q, resta(p0, hombro)), p = [r[0] + hombro[0], r[1] + hombro[1], r[2] + hombro[2]];
        const a = salidas.map(c => c.d - punto(c.n, p));
        let m = Math.min(a[0], a[1], a[2]);
        for (const c of tapas) if (m > hondo) m = Math.min(m, c.d - punto(c.n, p));
        if (m > hondo) {
          hondo = m; brazo = r; hacia = unitario([0, 1, 2].map(k => salidas.reduce((x, c, i) => x + c.n[k] * peso[i], 0)));
        }
        if (cabeza) {
          const v = resta(p, cabeza.base), y = punto(v, cabeza.eje), radial = [0, 1, 2].map(k => v[k] - y * cabeza.eje[k]);
          const h = Math.min(CABEZA_R * s - Math.hypot(radial[0], radial[1], radial[2]), y + 0.01 * s, CABEZA_ALTO * s - y);
          if (h > hondo) { hondo = h; brazo = r; hacia = unitario([0, 1, 2].map(k => radial[k] + suyo.n[k] * 0.02 * s)); }
        }
      }
      if (!hacia) break;
      const o = unitario(brazo), largo = punto(o, brazo), sesgo = punto(hacia, o), lateral = [0, 1, 2].map(k => hacia[k] - sesgo * o[k]);
      const f2 = Math.max(0.3, punto(lateral, lateral)), falta = (hondo - ROCE * s * 0.9) / f2, d = unitario([0, 1, 2].map(k => o[k] * largo + lateral[k] * falta)), e = cruz(o, d);
      const g = [e[0], e[1], e[2], 1 + punto(o, d)], l = Math.hypot(g[0], g[1], g[2], g[3]) || 1;
      q = porQ(g.map(x => x / l), q); movio = true;
    }
    if (!movio) return null;
    if (q[3] < 0) q = q.map(x => -x);
    const ang = 2 * Math.acos(Math.min(1, q[3]));
    if (ang > GIRO_MAX) { const f = Math.sin(GIRO_MAX / 2) / Math.sin(ang / 2); q = [q[0] * f, q[1] * f, q[2] * f, Math.cos(GIRO_MAX / 2)]; }
    return q;
  }
  /** Avanza el giro `de` hacia `a` ([x,y,z,w]) sin pasar de `tope` radianes. */
  function giroHacia(de, a, tope) {
    let c = de[0] * a[0] + de[1] * a[1] + de[2] * a[2] + de[3] * a[3];
    const b = c < 0 ? a.map(x => -x) : a; c = Math.min(1, Math.abs(c));
    const ang = 2 * Math.acos(c);
    if (ang <= tope || ang < 1e-5) return b.slice();
    const t = tope / ang, h = ang / 2, k = Math.sin(h), p = Math.sin((1 - t) * h) / k, r = Math.sin(t * h) / k;
    return de.map((x, i) => x * p + b[i] * r);
  }
  /** El siguiente gesto de vida cambia de clip, incluidos los alias de una misma logica. */
  function elegirVida(opciones, ultimo, azar) {
    const distintos = opciones.filter(o => o.clip && o.clip !== ultimo);
    return distintos.length ? distintos[Math.min(distintos.length - 1, Math.floor(Math.max(0, azar) * distintos.length))].cual : null;
  }
  const api = { elegirVida, giroHacia, apartarBrazo, clipLimpio, PZ, grupoDePieza, pasoPiezas, pasoCapullo, pasoSalida, pausaInicial, transformacion, cargaTransformacion, LOGICAS, logicaDe, EN_BUCLE, velocidadClip, pasoCruce, pasoCompensacion, debeReiniciar };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.LogicasALV = api;
})(typeof self !== "undefined" ? self : this);
