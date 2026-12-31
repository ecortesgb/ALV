/* ============ Personajes nuevos: cargador de GLB y controlador de animación (esqueleto) ============ */
// Recibe un PLANO ya resuelto por ALV (src/personajes/plano.ts) y nunca lee la figura ni el catálogo.
// Necesita THREE r128 con GLTFLoader y SkeletonUtils, y logicas.js (LogicasALV).
//   const p = await MotorPersonajes.crear(plano)   → { obj, tocar(cual, {mezcla, vel}), update(dt), quitar(), estado() }
// Un GLB se baja y se lee una sola vez por URL; cada figura es un clon con su propio mezclador.
(function (raiz) {
  "use strict";
  const T = raiz.THREE, L = raiz.LogicasALV;
  // `fijo`: la pista position de «Character» no avanza ni se va de lado. Quitarla dejaba al hueso en su
  // pose de reposo del GLB (0.15 más arriba que en los clips) y la figura flotaba sobre el pedestal (pistola, 27 nov).
  // Fijarla en su primer cuadro tampoco servía: los golpes (FIGHT…_RETURN) empiezan lejos y regresan, y la figura se salía
  // de la pantalla (24 dic). Queda en el centro y conserva su altura, así los saltos se ven.
  const quieto = t => { const pt = T.PropertyBinding.parseTrackName(t.name);
    return pt.nodeName === "Character" && pt.propertyName === "position" ? new T.VectorKeyframeTrack(t.name, Array.from(t.times), Array.from(t.values, (v, i) => (i % 3 === 1 ? v : 0))) : t; };
  if (!T || !T.GLTFLoader || !T.SkeletonUtils || !L) { raiz.MotorPersonajes = null; return; }
  const MEZCLA = 0.35;
  const PUNO = 0.2; // s que se ve el golpe conectado antes de regresar a la guardia
  const cache = new Map(); // url → Promise<gltf>

  const lineal = v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  /* ---- Plástico de Forge (30 dic 2026): solo las figuras cuya ficha dice carga.acabado = "plastico"; las demás no cambian.
     El ABS refleja poco (4 %) pero nítido. Con el brillo suelto, una pierna plana frente a la luz se veía blanca: por eso el
     reflejo de las luces lleva tope (nunca pasa de `tope`, por más fuerte que sea la lámpara). */
  const PLASTICO = { duro: { rugosidad: 0.25, tope: 0.42, entorno: 1.15, estudio: 0.4 }, satinado: { rugosidad: 0.42, tope: 0.17, entorno: 0.8, estudio: 0.28 } };
  function sombreaPlastico(s) {
    s.uniforms.alvTope = { value: this.userData.alvPlastico.tope };
    s.fragmentShader = "uniform float alvTope;\n" + s.fragmentShader
      // Con el estudio propio (escenas sin reflejos) solo se toma el reflejo: su luz pareja aclararía la figura.
      .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\n#if defined( ALV_ESTUDIO ) && defined( RE_IndirectDiffuse )\n iblIrradiance = vec3( 0.0 );\n#endif")
      .replace("#include <aomap_fragment>", "{ vec3 d = reflectedLight.directSpecular, a = reflectedLight.indirectSpecular; float t = alvTope * 0.5;\n reflectedLight.directSpecular *= alvTope / ( alvTope + max( d.r, max( d.g, d.b ) ) ); reflectedLight.indirectSpecular *= t / ( t + max( a.r, max( a.g, a.b ) ) ); }\n#include <aomap_fragment>");
  }
  function hazPlastico(m, tipo) {
    m.userData.alvPlastico = tipo; m.onBeforeCompile = sombreaPlastico; m.customProgramCacheKey = () => "alv-plastico";
    m.clone = function () { return hazPlastico(new this.constructor().copy(this), tipo); }; // en r128 copy() no se lleva el sombreado
    return m;
  }
  function plastificar(m, carga) {
    if (!m.isMeshStandardMaterial || m.metalness > 0.5) return;
    const t = (carga.satinado || []).includes(m.name) ? PLASTICO.satinado : PLASTICO.duro;
    m.roughness = t.rugosidad; m.envMapIntensity = t.entorno;
    if (m.map) { m.map.anisotropy = 8; m.map.needsUpdate = true; } // estampados nítidos de lado
    hazPlastico(m, t); m.needsUpdate = true;
  }
  /* ---- Grano metálico (Forge, 31 dic 2026; COPIA de trabajo, sin publicar): solo los metales que la ficha nombra en
     carga.grano = {material: fuerza}. Hojuelas de un quinto de LDU pegadas a la pieza (se calculan antes de que el hueso la mueva);
     a lo lejos, cuando una hojuela mide menos que un punto de la pantalla, se apagan para que no parpadee. */
  function sombreaGrano(s) {
    s.uniforms.alvGrano = { value: this.userData.alvGrano };
    s.vertexShader = "varying vec3 vGrano;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vGrano = position * 1000.0;");
    s.fragmentShader = "varying vec3 vGrano;\nuniform float alvGrano;\nfloat alvH( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }\n"
      + "float alvR( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( alvH( i ), alvH( i + vec3( 1, 0, 0 ) ), f.x ), mix( alvH( i + vec3( 0, 1, 0 ) ), alvH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( alvH( i + vec3( 0, 0, 1 ) ), alvH( i + vec3( 1, 0, 1 ) ), f.x ), mix( alvH( i + vec3( 0, 1, 1 ) ), alvH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }\n"
      + s.fragmentShader
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n vec3 gP = vGrano + 40.0; float gK = alvGrano * ( 1.0 - smoothstep( 0.7, 2.6, length( fwidth( vGrano ) ) ) ); vec3 gN = vec3( alvR( gP ), alvR( gP.zxy * 1.31 ), alvR( gP.yzx * 2.1 ) ) - 0.5; float gG = gN.x * 0.6 + gN.z * 0.7;\n roughnessFactor = clamp( roughnessFactor + gK * 0.16 * gG, 0.12, 1.0 ); diffuseColor.rgb *= 1.0 + gK * 0.26 * gG;")
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize( normal + gK * 0.17 * gN );");
  }
  function hazGrano(m, fuerza) {
    m.userData.alvGrano = fuerza; m.onBeforeCompile = sombreaGrano; m.customProgramCacheKey = () => "alv-grano";
    m.clone = function () { return hazGrano(new this.constructor().copy(this), fuerza); };
    m.needsUpdate = true; return m;
  }
  /** Antes de dibujar: si la escena no trae reflejos, el plástico usa el estudio del motor (cromar). */
  function reflejoPropio(renderer, scene, camera, geometry, m) {
    if (!m || !m.userData.alvPlastico) return;
    const quiere = scene && scene.environment ? null : estudio;
    if (m.envMap === quiere) return;
    m.envMap = quiere; m.envMapIntensity = m.userData.alvPlastico[quiere ? "estudio" : "entorno"]; m.defines = Object.assign({}, m.defines); if (quiere) m.defines.ALV_ESTUDIO = ""; else delete m.defines.ALV_ESTUDIO;
    m.needsUpdate = true;
  }

  /** Ajustes de un GLB del juego que no pasó por Blender (CONTRATO-ENTREGA.md §4). Una vez por GLB, no por clon. */
  function acabado(scene, carga) {
    const hechos = new Set(), metal = new Set((carga && carga.metal) || []);
    // Máscara de la boca (extras.alvOclusor de producción): solo escribe profundidad, un poco hacia la cámara, y se
    // dibuja antes que las piezas de su misma cara; sin ella se ven todas las bocas encimadas. Igual que el visor de
    // Figure Forge (laboratorio-iron-man/fotos-personaje.html).
    const caras = new Set();
    scene.traverse(o => {
      if (!o.isMesh || !o.userData.alvOclusor) return;
      o.material = o.material.clone();
      // -2/-8 (lo del visor) deja rayas de las bocas a la escala de ALV (×6.75, cámara a ~2 m); -8/-40 queda limpio (visto el 2026-11-25).
      Object.assign(o.material, { colorWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -40 });
      o.renderOrder = 1; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
      hechos.add(o.material); caras.add(o.userData.part);
    });
    scene.traverse(o => { if (o.isMesh && !o.userData.alvOclusor && caras.has(o.userData.part)) o.renderOrder = 2; });
    scene.traverse(o => {
      if (!o.isMesh || o.userData.alvOclusor) return;
      // Dientes: en las caras del juego solo se ven con la boca abierta, y aquí nunca la abren. Encimados a los labios
      // parecían colmillos (26 figuras, 24 dic). alvFuera: ni el estudio ni las piezas los vuelven a mostrar.
      if (o.userData.alvDientes) { o.visible = false; o.userData.alvFuera = true; return; }
      o.castShadow = true; o.receiveShadow = true;
      o.frustumCulled = false; // con huesos la caja de la malla no sigue a la animación
      const c = o.geometry.attributes.color;
      if (carga && carga.colores_srgb && c && !hechos.has(c)) {
        hechos.add(c);
        for (let i = 0; i < c.count; i++) c.setXYZ(i, lineal(c.getX(i)), lineal(c.getY(i)), lineal(c.getZ(i)));
        c.needsUpdate = true;
      }
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        if (!m || hechos.has(m)) return;
        hechos.add(m);
        if (carga && typeof carga.rugosidad === "number" && "roughness" in m) m.roughness = carga.rugosidad;
        if (metal.has(m.name) && "metalness" in m) { m.metalness = 0.75; m.roughness = Math.min(m.roughness, 0.35); }
        if (carga && carga.acabado === "plastico") plastificar(m, carga);
        if (carga && carga.grano && carga.grano[m.name] && m.isMeshStandardMaterial && m.metalness > 0.5) hazGrano(m, carga.grano[m.name]);
      });
    });
  }

  // Modelos comprimidos con meshopt (EXT_meshopt_compression): el decodificador viene de three r128 (libs/meshopt_decoder.js).
  // Si no está cargado, los GLB sin comprimir se leen igual.
  function cargador() {
    const l = new T.GLTFLoader(), d = raiz.MeshoptDecoder;
    if (d && l.setMeshoptDecoder) l.setMeshoptDecoder(d);
    return l;
  }

  function bajar(url, carga) {
    if (!cache.has(url)) {
      const p = new Promise((ok, mal) => cargador().load(url, g => { acabado(g.scene, carga); ok(g); }, undefined, mal));
      p.catch(() => cache.delete(url));
      cache.set(url, p);
    }
    return cache.get(url);
  }

  /** Tiñe una malla con su propio material (no toca el compartido). Reemplaza el color: para piezas lisas (piel, pelo).
   *  Devuelve los materiales nuevos para liberarlos al quitar la figura (Codex O7). */
  function teñir(malla, tintes) {
    const nuevos = [];
    if (!tintes || !tintes.length) return nuevos;
    const uno = m => {
      const t = tintes.find(x => x.material === "*" || x.material === m.name);
      if (!t) return m;
      const c = m.clone();
      // r128: los colores del material son lineales; el hex de la paleta es sRGB (sin convertir sale deslavado).
      c.color.set(t.hex).convertSRGBToLinear(); c.map = null; c.vertexColors = false; c.needsUpdate = true;
      nuevos.push(c);
      return c;
    };
    malla.material = Array.isArray(malla.material) ? malla.material.map(uno) : uno(malla.material);
    return nuevos;
  }

  const TOLERANCIA_ENLACE = 1e-3;
  const iguales = (a, b) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) <= TOLERANCIA_ENLACE);
  /** Inversa de la pose del hueso `nombre` respecto a la raíz de su archivo (sin la escala de la escena). null si no está. */
  function poseRelativa(raiz, nombre) {
    const n = raiz.getObjectByName(nombre);
    if (!n) return null;
    raiz.updateMatrixWorld(true);
    return new T.Matrix4().copy(raiz.matrixWorld).invert().multiply(n.matrixWorld).invert();
  }

  /** Una pieza con varias mallas (varios materiales) trae la ranura en su grupo, no en cada malla: el casco de Jango no se quitaba. */
  const ranuraDe = m => m.userData.slot || (m.parent && !m.parent.isBone && m.parent.userData.slot) || "";

  /**
   * Piezas del constructor (CONTRATO-ENTREGA.md §6): por cada pieza se esconden las mallas del cuerpo base de esas
   * ranuras (extras.slot) y se pegan las del GLB de la pieza, unidas a los huesos del base por nombre.
   * Primero se valida TODO (Codex O2/O3): que la pieza traiga mallas en sus ranuras, que tenga todos los huesos y que su
   * enlace (inversa de cada hueso) sea igual al del base. Si algo falla, se lanza un error y no se toca nada: la escena
   * conserva la figura anterior. Cada pieza usa el acabado de su donante (Codex O7).
   */
  async function ponerPiezas(obj, plano) {
    const piezas = plano.piezas || [];
    if (!piezas.length) return [];
    const huesos = new Map(), inversaBase = new Map(), mallasBase = [];
    obj.traverse(o => {
      if (o.isBone) huesos.set(o.name, o);
      if (o.isMesh) mallasBase.push(o);
      if (o.isSkinnedMesh) o.skeleton.bones.forEach((h, i) => { if (!inversaBase.has(h.name)) inversaBase.set(h.name, o.skeleton.boneInverses[i]); });
    });
    // 1) Preparar y validar.
    const listas = [];
    for (const pz of piezas) {
      const ran = new Set(pz.ranuras || []);
      if (!pz.glb) { listas.push({ ran, mallas: [], tintes: [] }); continue; } // «Sin pelo», «Sin casco»: solo se esconde
      const g = await bajar(pz.glb, pz.carga || plano.carga);
      const donantes = [], inversaPieza = new Map();
      g.scene.traverse(o => {
        if (o.isMesh && ran.has(o.userData.slot)) donantes.push(o);
        if (o.isSkinnedMesh) o.skeleton.bones.forEach((h, i) => { if (!inversaPieza.has(h.name)) inversaPieza.set(h.name, o.skeleton.boneInverses[i]); });
      });
      if (!donantes.length) throw new Error("la pieza no trae mallas en " + [...ran].join(", ") + " (" + pz.glb + ")");
      const mallas = donantes.map(m => {
        const c = m.clone();
        if (m.isSkinnedMesh) {
          const propios = m.skeleton.bones.map(h => huesos.get(h.name));
          const falta = m.skeleton.bones.find((h, i) => !propios[i]);
          if (falta) throw new Error("la pieza usa el hueso «" + falta.name + "», que este cuerpo no tiene (" + pz.glb + ")");
          // Sin la inversa del base no se puede comprobar el enlace: se rechaza (Codex O9).
          const sinInversa = m.skeleton.bones.find(h => !inversaBase.has(h.name));
          if (sinInversa) throw new Error("no se puede comprobar el enlace del hueso «" + sinInversa.name + "» (" + pz.glb + ")");
          const distinto = m.skeleton.bones.find((h, i) => !iguales(m.skeleton.boneInverses[i], inversaBase.get(h.name)));
          if (distinto) throw new Error("la pieza está enlazada a un esqueleto distinto (hueso «" + distinto.name + "», " + pz.glb + ")");
          c.bind(new T.Skeleton(propios, m.skeleton.boneInverses.map(x => x.clone())), m.bindMatrix.clone());
        }
        // Malla rígida pegada a un hueso (las caras del juego): ese hueso tiene que existir y estar en la misma pose de
        // unión que en el base, comparando con el enlace que trae el GLB de la pieza (Codex O3: la cara de Hulk no entra).
        // Una malla rígida bajo un grupo u otra malla no se sabe dónde quedaría: se rechaza (Codex O9).
        if (!m.isSkinnedMesh && !(m.parent && m.parent.isBone)) throw new Error("la pieza trae una malla fija que no va pegada a un hueso (" + (m.name || "sin nombre") + ", " + pz.glb + ")");
        let padre = obj;
        if (!m.isSkinnedMesh) {
          padre = huesos.get(m.parent.name);
          if (!padre) throw new Error("la pieza va pegada al hueso «" + m.parent.name + "», que este cuerpo no tiene (" + pz.glb + ")");
          let inv = inversaPieza.get(m.parent.name), invBase = inversaBase.get(m.parent.name);
          // Las piezas genéricas de producción (cara, pelo, gorras) traen la malla fija sin piel: no hay enlace que leer.
          // Entonces se compara la pose de unión del hueso tal como viene en los dos archivos (la misma regla, Codex O3).
          if (!inv || !invBase) { inv = poseRelativa(g.scene, m.parent.name); invBase = poseRelativa(obj, m.parent.name); }
          if (!inv || !invBase) throw new Error("no se puede comprobar el enlace del hueso «" + m.parent.name + "» (" + pz.glb + ")");
          if (!iguales(inv, invBase)) throw new Error("la pieza está enlazada a un esqueleto distinto (hueso «" + m.parent.name + "», " + pz.glb + ")");
        } else if (m.parent && m.parent.name) padre = obj.getObjectByName(m.parent.name) || obj;
        return { c, padre };
      });
      listas.push({ ran, mallas, tintes: pz.tintes, glb: pz.glb });
    }
    // 2) Todo es válido: esconder las del base y pegar las nuevas.
    const propios = [];
    for (const { ran, mallas, tintes, glb } of listas) {
      mallasBase.forEach(m => { if (ran.has(ranuraDe(m))) { m.visible = false; m.userData.alvFuera = true; } }); // alvFuera: el estudio no la vuelve a mostrar
      for (const { c, padre } of mallas) { padre.add(c); c.visible = !c.userData.alvFuera; c.userData.pieza = true; c.userData.alvDonante = glb; propios.push(...teñir(c, tintes)); }
    }
    propios.push(...alisarCabezas(obj, plano.glb));
    return propios;
  }

  /** Altura más baja (mundo) de los vértices que dependen sobre todo de un hueso de pie; null si no hay. */
  const PIE = /(foot|toebase|toe)$/i, vp = new T.Vector3();
  function pisoDePies(obj) {
    let min = Infinity;
    obj.traverse(o => {
      if (!o.isSkinnedMesh || !o.visible || o.userData.alvOclusor) return;
      const pies = new Set(o.skeleton.bones.map((h, i) => (PIE.test(h.name) ? i : -1)).filter(i => i >= 0));
      if (!pies.size) return;
      const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      if (!pos || !si || !sw) return;
      for (let i = 0; i < pos.count; i++) {
        let k = 0, w = sw.getX(i);
        if (sw.getY(i) > w) { k = 1; w = sw.getY(i); } if (sw.getZ(i) > w) { k = 2; w = sw.getZ(i); } if (sw.getW(i) > w) k = 3;
        const hueso = k === 0 ? si.getX(i) : k === 1 ? si.getY(i) : k === 2 ? si.getZ(i) : si.getW(i);
        if (!pies.has(hueso)) continue;
        vp.fromBufferAttribute(pos, i); o.boneTransform(i, vp); vp.applyMatrix4(o.matrixWorld);
        if (vp.y < min) min = vp.y;
      }
    });
    return isFinite(min) ? min : null;
  }

  // Vértices que mueven los huesos de los pies (el hueso de más peso), por malla con piel: [[malla, índices], …].
  /** Vértices de cada malla con piel, separados en pies (Foot/ToeBase…) y resto. `paso` salta vértices del resto en mallas
   *  muy grandes (solo para medidas). */
  function verticesPorParte(obj, paso = 1) {
    const fuera = [];
    obj.traverse(o => {
      if (!o.isSkinnedMesh || !o.visible || o.userData.alvOclusor) return;
      const pies = new Set(o.skeleton.bones.map((h, i) => (PIE.test(h.name) ? i : -1)).filter(i => i >= 0));
      const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      if (!si || !sw) return;
      const p = [], r = [], salto = si.count > 20000 ? paso : 1;
      for (let i = 0; i < si.count; i++) {
        let k = 0, w = sw.getX(i);
        if (sw.getY(i) > w) { k = 1; w = sw.getY(i); } if (sw.getZ(i) > w) { k = 2; w = sw.getZ(i); } if (sw.getW(i) > w) k = 3;
        if (pies.has(k === 0 ? si.getX(i) : k === 1 ? si.getY(i) : k === 2 ? si.getZ(i) : si.getW(i))) p.push(i);
        else if (i % salto === 0) r.push(i);
      }
      fuera.push([o, p, r]);
    });
    return fuera;
  }
  function verticesDePies(obj) {
    return verticesPorParte(obj).filter(([, p]) => p.length).map(([o, p]) => [o, p]);
  }

  /**
   * Cabezas con la cara impresa (Cíclope, Capitán América, Doctor Doom, Loki, Spider-Man…): si la cara que se ve es de
   * otro personaje, las dos se enciman (Elías, 2026-11-27). Entonces la cabeza pierde su impresión y queda lisa, del
   * color que más tiene su textura. Las texturas de un solo color miden 8×8; las impresas, más.
   */
  function alisarCabezas(obj, glbBase) {
    const donante = o => o.userData.alvDonante || glbBase;
    const vivas = [];
    obj.traverse(o => { if (o.isMesh && o.visible && !o.userData.alvFuera && !o.userData.alvOclusor) vivas.push(o); });
    const caras = new Set(vivas.filter(o => o.userData.slot === "face").map(donante));
    if (!caras.size) return [];
    const nuevos = [];
    for (const o of vivas) {
      if (o.userData.slot !== "head" || caras.has(donante(o))) continue;
      const lista = Array.isArray(o.material) ? o.material : [o.material];
      const cambiados = lista.map(m => {
        const img = m && m.map && m.map.image;
        if (!img || !(img.width > 8)) return m;
        const color = colorQueMas(img);
        if (!color) return m;
        const lienzo = document.createElement("canvas"); lienzo.width = lienzo.height = 1;
        const cx = lienzo.getContext("2d"); cx.fillStyle = color; cx.fillRect(0, 0, 1, 1);
        const tex = new T.CanvasTexture(lienzo);
        tex.encoding = m.map.encoding; tex.flipY = m.map.flipY;
        const n = m.clone(); n.map = tex; n.needsUpdate = true; // el material del GLB es compartido: se clona
        nuevos.push(n, tex);
        return n;
      });
      o.material = Array.isArray(o.material) ? cambiados : cambiados[0];
    }
    return nuevos;
  }
  /** Color más repetido de una imagen (en 24×24, agrupado de 16 en 16 por canal). */
  function colorQueMas(img) {
    try {
      const c = document.createElement("canvas"); c.width = c.height = 24;
      const cx = c.getContext("2d"); cx.drawImage(img, 0, 0, 24, 24);
      const d = cx.getImageData(0, 0, 24, 24).data, cuenta = new Map();
      let mejor = null, max = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        const k = (d[i] >> 4) + "," + (d[i + 1] >> 4) + "," + (d[i + 2] >> 4);
        const e = cuenta.get(k) || { n: 0, r: 0, g: 0, b: 0 };
        e.n++; e.r += d[i]; e.g += d[i + 1]; e.b += d[i + 2]; cuenta.set(k, e);
        if (e.n > max) { max = e.n; mejor = e; }
      }
      return mejor ? "rgb(" + Math.round(mejor.r / mejor.n) + "," + Math.round(mejor.g / mejor.n) + "," + Math.round(mejor.b / mejor.n) + ")" : null;
    } catch (_) { return null; }
  }

  // Medidas de la minifigura sobre sus huesos (metros, lado izquierdo; el derecho es el mismo punto con el signo contrario).
  const MANO = [["Hand", -0.0071, 0.0491, -0.0287], ["Hand", -0.0295, 0.005, 0.0035], ["Hand", -0.0319, 0.0145, -0.0387], ["Hand", -0.0002, 0.0325, 0.0102],
    ["Hand", -0.0371, 0.0399, -0.0076], ["Hand", 0.0036, 0.0153, -0.0325], ["Hand", -0.0006, -0.0065, -0.0088], ["Hand", -0.0333, 0.0414, -0.0337],
    ["Hand", -0.0119, 0.0479, -0.0051], ["ForeArm", -0.0138, 0.0018, -0.0136], ["ForeArm", 0.0148, -0.0083, 0.0129], ["ForeArm", 0.0202, 0.0097, -0.0056],
    ["ForeArm", 0.0032, 0.0157, -0.0213], ["ForeArm", -0.0061, 0.0015, 0.0187], ["ForeArm", -0.0048, -0.0144, 0.0168], ["ForeArm", -0.0064, 0.0205, -0.0196], ["ForeArm", -0.0159, 0.0129, -0.0103]];
  const APARTA = 5, QUIETO = [0, 0, 0, 1];
  /** Aparta los brazos que se meten en el torso o la cabeza (L.apartarBrazo). null en los gigantes y en esqueletos distintos. */
  function brazosFuera(obj, familia) {
    if (familia === "bigfig") return null;
    const h = {};
    for (const n of ["SpineBase", "Head", "LeftShoulder", "RightShoulder", "LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftHand", "RightHand"]) if (!(h[n] = obj.getObjectByName(n))) return null;
    const v = new T.Vector3(), en = (b, x, y, z) => v.set(x, y, z).applyMatrix4(b.matrixWorld).toArray();
    const g = new T.Quaternion(), pq = new T.Quaternion(), pi = new T.Quaternion();
    const lados = [["Left", 1], ["Right", -1]].map(([n, k]) => ({ n, k, hueso: h[n + "Arm"], libre: new T.Quaternion(), puesto: null, giro: null, memoria: {} }));
    return {
      /** Antes de que el mezclador escriba: él no vuelve a poner un giro que no cambió, y la corrección se sumaría cada cuadro. */
      soltar() { for (const l of lados) { if (l.puesto && l.hueso.quaternion.equals(l.puesto)) l.hueso.quaternion.copy(l.libre); l.puesto = null; } },
      /** `dt` 0: de golpe (primera pose, fotos). Si no, el brazo se aparta a lo más a APARTA rad/s, más lo que él mismo se movió:
       *  sin tics en un reposo y a tiempo en un golpe. */
      apartar(dt) {
        obj.updateMatrixWorld(true);
        const I = h.LeftShoulder, D = h.RightShoulder, B = h.SpineBase, x = 0.0387, y = 0.0186, z = 0.0377;
        const torso = [en(I, x, -y, -z), en(D, -x, y, z), en(I, x, -y, z), en(D, -x, y, -z), en(B, 0.0719, 0, 0.0378), en(B, -0.0719, 0, 0.0378), en(B, 0.0719, 0, -0.0378), en(B, -0.0719, 0, -0.0378)];
        const s = Math.hypot(torso[4][0] - torso[5][0], torso[4][1] - torso[5][1], torso[4][2] - torso[5][2]) / 0.1438;
        if (!(s > 1e-6)) return;
        const base = en(h.Head, 0, 0, 0), alto = en(h.Head, 0, 1, 0), l = Math.hypot(alto[0] - base[0], alto[1] - base[1], alto[2] - base[2]) || 1;
        const cabeza = { base, eje: [0, 1, 2].map(k => (alto[k] - base[k]) / l) };
        for (const b of lados) {
          const q = L.apartarBrazo(MANO.map(m => en(h[b.n + m[0]], m[1] * b.k, m[2] * b.k, m[3] * b.k)), en(b.hueso, 0, 0, 0), torso, cabeza, b.k, s, b.memoria);
          b.hueso.parent.getWorldQuaternion(pq); pi.copy(pq).invert();
          const meta = pi.multiply(g.fromArray(q || QUIETO)).multiply(pq).toArray(); // el giro, visto desde el hombro
          b.giro = b.giro && dt > 0 ? L.giroHacia(b.giro, meta, APARTA * dt + 0.6 * b.libre.angleTo(b.hueso.quaternion)) : meta;
          b.libre.copy(b.hueso.quaternion);
          if (Math.abs(b.giro[3]) > 0.999999) continue;
          b.hueso.quaternion.premultiply(g.fromArray(b.giro));
          b.puesto = b.hueso.quaternion.clone(); b.hueso.updateMatrixWorld(true);
        }
      },
    };
  }

  /**
   * Acompañante (Grogu con Mandalorian; Elías, 28 dic): viene en el GLB de la figura, en el nodo «companero». Se saca antes de
   * medirla y solo aparece, brincando a su lado, cuando alguien lo pide con companero(segundos): al festejar, al empezar y al
   * terminar la partida y al llegar a la sala. Nunca a media batalla. companero(0) lo despide.
   */
  /** El cromo (casco de Mandalorian) refleja su propio estudio de luz: hay escenas sin reflejos y ahí salía negro. Lo pide una vez
   *  quien tiene el renderer: cromar(renderer). */
  let estudio = null, conMetal = true;
  /** soloPlastico: la página que nunca reflejó cromo sigue igual; solo toma el reflejo el plástico de Forge. */
  function cromar(renderer, soloPlastico) {
    conMetal = !soloPlastico;
    const pm = new T.PMREMGenerator(renderer), s = new T.Scene(), caja = new T.BoxGeometry(1, 1, 1);
    const p = (c, k, pos, esc, lado) => { const m = new T.Mesh(caja, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: lado || T.FrontSide })); m.position.set(...pos); m.scale.set(...esc); s.add(m); };
    p(0x6d7684, 1, [0, 0, 0], [20, 12, 20], T.BackSide); p(0x15171c, 1, [0, -5.6, 0], [20, 0.4, 20]); p(0xffffff, 4, [0, 5.6, 1], [9, 0.2, 4]);
    p(0xffffff, 3, [-9.6, 1.5, 3], [0.2, 6, 3]); p(0xcfe0ff, 2.4, [9.6, 1.5, -1], [0.2, 6, 4]); p(0xffffff, 2, [2.5, 1.5, 9.6], [3, 4, 0.2]); p(0x20242c, 1, [-3, 0, 9.6], [3, 8, 0.2]);
    estudio = pm.fromScene(s, 0.02).texture; pm.dispose(); caja.dispose();
  }
  const conCromo = obj => { if (estudio && conMetal) obj.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && m.metalness > 0.98 && m.envMap !== estudio) { m.envMap = estudio; m.envMapIntensity = 1.15; m.needsUpdate = true; } }); }); };
  /** Groot de Star-Lord (Elías, 30 dic 2026): va sentado en el hombro, sigue a ese hueso y saluda o baila con sus propios brazos y
   *  cabeza. Solo sale al empezar y al ganar. `fijo`: se queda saludando, para las cartas. */
  function enHombro(obj, c, fijo) {
    let sk = null; obj.traverse(o => { if (!sk && o.isSkinnedMesh) sk = o; });
    const i = sk ? sk.skeleton.bones.findIndex(b => b.name === c.userData.hueso) : -1; if (i < 0) return null;
    const hueso = sk.skeleton.bones[i], base = new T.Group(), g = new T.Group(), asiento = new T.Vector3().fromArray(c.userData.asiento), nada = new T.Object3D(), p = {};
    base.matrixAutoUpdate = false; base.matrix.copy(sk.skeleton.boneInverses[i]); base.add(g); g.position.copy(asiento);
    for (const n of [...c.children]) {
      const eje = new T.Vector3().fromArray(n.userData.pivote), q = new T.Group();
      q.position.copy(eje).sub(asiento); n.position.sub(eje); q.add(n); g.add(q); p[n.userData.parte] = q;
    }
    const cabeza = p.cabeza || nada, D = p.brazoD || nada, I = p.brazoI || nada, alto = cabeza.position.y || 0.05;
    let hasta = 0, t = 0, k = 0, baila = false;
    const posa = () => {
      const s = Math.sin(t * 7), b = baila ? 1 : 0;
      g.rotation.z = b * 0.2 * s; g.position.y = asiento.y + b * Math.abs(s) * alto * 0.22;
      D.rotation.set(baila ? -1.3 - 0.9 * s : -1.9, 0, baila ? 0 : 0.4 * Math.sin(t * 10)); I.rotation.set(baila ? -1.3 + 0.9 * s : 0, 0, 0);
      cabeza.rotation.set(0, baila ? 0.3 * Math.sin(t * 3.5) : 0.2 * Math.sin(t * 2), baila ? -0.28 * s : 0.14 * Math.sin(t * 5));
    };
    if (fijo) { t = 0.05; posa(); hueso.add(base); return null; }
    const paso = dt => {
      k = Math.max(0, Math.min(1, k + (performance.now() < hasta ? dt : -dt) * 4));
      if (!k) { if (base.parent) hueso.remove(base); t = 0; return; }
      if (!base.parent) hueso.add(base);
      t += dt; posa(); g.scale.setScalar(k * (1 + 0.25 * Math.sin(k * Math.PI)));
    };
    return { paso, hombro: true, pedir: (s, ganando) => { hasta = performance.now() + s * 1000; if (s > 0) baila = !!ganando; } };
  }
  function acompanante(obj, fijo) {
    const c = obj.getObjectByName("companero");
    if (!c || (fijo && !c.userData.hueso)) return null; // el que va parado al lado, en las cartas se queda como viene
    c.parent.remove(c);
    if (c.userData.hueso) { c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); return enHombro(obj, c, fijo); }
    c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    const caja = new T.Box3().setFromObject(c), g = new T.Group(), x = (caja.min.x + caja.max.x) / 2, z = (caja.min.z + caja.max.z) / 2, y = caja.min.y;
    c.position.set(-x, -y, -z); g.add(c);
    let hasta = 0, t = 0, k = 0, y0 = null;
    const paso = dt => {
      if (y0 === null) y0 = obj.children[0] ? obj.children[0].position.y : 0;
      k = Math.max(0, Math.min(1, k + (performance.now() < hasta ? dt : -dt) * 4));
      if (!k) { if (g.parent) obj.remove(g); t = 0; return; }
      if (!g.parent) obj.add(g);
      t += dt;
      const s = 0.8 * k * (1 + 0.25 * Math.sin(k * Math.PI));
      g.scale.setScalar(s); g.rotation.y = 0.25 * Math.sin(t * 4);
      g.position.set(x, y + ((obj.children[0].position.y - y0) || 0) + Math.abs(Math.sin(t * 6)) * (caja.max.y - y) * 0.25, z);
    };
    return { paso, pedir: s => { hasta = performance.now() + s * 1000; } };
  }

  async function crear(plano) {
    const g = await bajar(plano.glb, plano.carga);
    const obj = T.SkeletonUtils.clone(g.scene);
    obj.name = "personaje:" + plano.id;
    obj.scale.setScalar(plano.escala || 1);
    obj.userData.plano = plano;
    const materialesPropios = await ponerPiezas(obj, plano);
    const mixer = new T.AnimationMixer(obj);
    // Todos los que mueven a la figura (este motor, los minijuegos, la escena) pasan por mixer.update.
    const brazos = brazosFuera(obj, plano.familia), avanzar = mixer.update.bind(mixer);
    conCromo(obj);
    obj.traverse(o => { if (o.isMesh && [].concat(o.material).some(m => m && m.userData.alvPlastico)) o.onBeforeRender = reflejoPropio; });
    const compa = acompanante(obj, !!plano.conCompanero); // conCompanero: en las cartas se queda parado a su lado
    if (brazos) mixer.update = dt => { brazos.soltar(); const r = avanzar(dt); brazos.apartar(dt); return r; };
    if (compa) { const antes = mixer.update; mixer.update = dt => { const r = antes.call(mixer, dt); compa.paso(dt); return r; }; }
    const porNombre = new Map(g.animations.map(c => [c.name, c]));
    const acciones = new Map();
    const accion = nombre => {
      if (!nombre || !porNombre.has(nombre)) return null;
      if (!acciones.has(nombre)) acciones.set(nombre, mixer.clipAction(porNombre.get(nombre)));
      return acciones.get(nombre);
    };
    const clips = { ...(plano.clips || {}) };
    for (const l of Object.keys(clips)) clips[l] = L.clipLimpio(clips[l], plano.familia, n => porNombre.has(n));
    // Movimientos de otro GLB (personalizador: el gesto de otro personaje o uno genérico de la base). Mismo esqueleto, mismos
    // nombres de hueso: el clip se agrega con otro nombre y la lógica apunta a él. Si no baja o no está, se queda el propio.
    for (const [l, e] of Object.entries(plano.clipsExt || {})) {
      try {
        const g2 = await bajar(e.glb, e.carga || plano.carga);
        const c0 = g2.animations.find(a => a.name === e.clip);
        // Solo las pistas de huesos o mallas que esta figura tiene (las caras de otro personaje traen las suyas).
        const c = c0 && new T.AnimationClip(c0.name, c0.duration, c0.tracks.filter(t => { const pt = T.PropertyBinding.parseTrackName(t.name);
              return obj.getObjectByName(pt.nodeName); }).map(quieto));
        if (c && c.tracks.length) { porNombre.set("ext:" + l, c); clips[l] = "ext:" + l; }
      } catch (_) { /* se queda el clip propio */ }
    }
    const vida = new Set(plano.vida || []);
    let actual = null, logica = null, clipActual = null;
    let pedidoN = 0, vivo = true;
    let pesos = new Map(), cruce = null, mezclaCruce = MEZCLA;
    // Clip de reposo: el de la ficha, o el que pida la escena con reposoEn() (la nave: «sentado», si el personaje lo trae).
    let reposoClip = clips.reposo;
    let corte = null, salto = null;

    function iniciar(a, bucle, mezcla, vel) {
      const inicial = pesos.get(a) || 0;
      const terminada = !bucle && a.time >= a.getClip().duration - 1e-4;
      if (L.debeReiniciar(a === actual, inicial, terminada)) a.reset();
      a.enabled = true; a.paused = false;
      a.setEffectiveTimeScale(vel || 1);
      a.setLoop(bucle ? T.LoopRepeat : T.LoopOnce, Infinity);
      a.clampWhenFinished = !bucle;
      a.play();
      const salientes = new Map([...pesos].filter(([otra]) => otra !== a));
      cruce = { entrante: a, pesoEntranteInicial: salientes.size ? inicial : 1, pesosSalientesIniciales: salientes, t: 0 };
      mezclaCruce = mezcla;
      actual = a;
      aplicarCruce(0);
    }
    function aplicarCruce(dt) {
      if (!cruce) return;
      cruce = L.pasoCruce(cruce, dt, mezclaCruce);
      pesos = new Map();
      for (const [a, peso] of cruce.pesos) {
        a.setEffectiveWeight(peso);
        if (peso > 0 || a === actual) pesos.set(a, peso);
        else a.stop();
      }
      if (pesos.get(actual) === 1) cruce = null;
    }
    function medirClip(nombre, marco, op) {
      const clip = porNombre.get(nombre);
      if (!clip || !marco) return null;
      const muestras = op.muestras || 16, yMin = op.yMinPies == null ? -Infinity : op.yMinPies, h = op.huella;
      const partes = verticesPorParte(obj, 2), v = new T.Vector3();
      const m2 = new T.AnimationMixer(obj), a = m2.clipAction(clip);
      a.play();
      let pies = -Infinity, apoyo = Infinity, techo = -Infinity;
      for (let k = 0; k < muestras; k++) {
        m2.setTime((clip.duration * k) / muestras);
        obj.updateMatrixWorld(true); marco.updateMatrixWorld(true);
        for (const [m, lp, lr] of partes) {
          const pos = m.geometry.attributes.position;
          for (const i of lp) {
            v.fromBufferAttribute(pos, i); m.boneTransform(i, v); v.applyMatrix4(m.matrixWorld); marco.worldToLocal(v);
            if (v.y >= yMin && v.z > pies) pies = v.z;
            if (v.y > techo) techo = v.y;
          }
          if (op.soloPies) continue;
          for (const i of lr) {
            v.fromBufferAttribute(pos, i); m.boneTransform(i, v); v.applyMatrix4(m.matrixWorld); marco.worldToLocal(v);
            if (v.y > techo) techo = v.y;
            if (h && Math.abs(v.x) <= h.x && v.z >= h.z0 && v.z <= h.z1 && v.y < apoyo) apoyo = v.y;
          }
        }
      }
      a.stop(); m2.uncacheRoot(obj);
      return { pies: isFinite(pies) ? pies : null, apoyo: isFinite(apoyo) ? apoyo : null, techo: isFinite(techo) ? techo : null };
    }
    /** Toca una lógica, un momento o gesto de siempre (se traduce) o un clip de «vida» por su nombre. */
    function tocar(cual, op) {
      const o = op || {}, mezcla = o.mezcla == null ? MEZCLA : o.mezcla;
      if (!o.interno) pedidoN++;
      let nombre, l;
      if (typeof cual === "string" && vida.has(cual)) { nombre = cual; l = "vida"; }
      else { l = L.logicaDe(cual); nombre = (l === "reposo" ? reposoClip : clips[l]) || reposoClip; }
      const a = accion(nombre);
      if (!a) return false;
      if (a === actual && l === logica && L.EN_BUCLE[l]) return true; // ya está en ese reposo
      if (a === actual && l === logica && !L.EN_BUCLE[l] && a.isRunning() && !o.otra) return true; // `otra`: el jugador lo volvió a pedir, empieza de nuevo
      iniciar(a, !!L.EN_BUCLE[l], mezcla, o.vel);
      logica = l; clipActual = nombre;
      if (compa && l === "victoria") compa.pedir(a.getClip().duration + (compa.hombro ? 0.4 : 1.5), true);
      return true;
    }
    // Al terminar algo que no es bucle, vuelve solo a reposo.
    mixer.addEventListener("finished", e => { if (e.action === actual && !L.EN_BUCLE[logica]) tocar("reposo", { interno: true }); });
    tocar("reposo", { mezcla: 0 });
    mixer.update(0);
    // Pies en el piso aunque el GLB no lo cumpla del todo. Se mide con los vértices que mueven los huesos de los pies
    // (Foot / ToeBase) ya posados: la caja de todo el modelo fallaba con Carnage y Venom, cuyos zarcillos bajan 27 % de
    // su altura bajo los pies (aviso de producción, 2026-11-26). Sin huesos de pies, la caja de todo.
    obj.updateMatrixWorld(true);
    const caja = new T.Box3().setFromObject(obj);
    const piso = pisoDePies(obj);
    const bajo = piso !== null ? piso : caja.min.y;
    if (isFinite(bajo) && Math.abs(bajo) > 1e-3) obj.position.y -= bajo;
    const ancho0 = isFinite(caja.max.x) ? caja.max.x - caja.min.x : 1;

    return {
      obj, mixer, tocar, companero: (s, ganando) => { if (compa) compa.pedir(s, ganando); }, enHombro: !!(compa && compa.hombro),
      /** Cambia el clip de reposo (al que se vuelve tras cada gesto) por otro del GLB, p. ej. «sentado» en la nave. false si
       *  el GLB no lo trae (se queda el de siempre). Si estaba en reposo, cambia ya. */
      reposoEn: nombre => {
        if (!nombre || !accion(nombre)) return false;
        reposoClip = nombre;
        if (logica === "reposo" || logica === null) { const a = accion(nombre); if (a !== actual) { iniciar(a, true, MEZCLA, 1); logica = "reposo"; clipActual = nombre; } }
        return true;
      },
      /** Toca una vez un clip de otro GLB del mismo personaje (poderes: <id>-poderes.glb, mismo esqueleto) y vuelve a reposo
       *  al terminar. Promesa con la duración en segundos (0 si no bajó o no está: no cambia lo que se toca). */
      tocarExt: async (glb, nombre, op) => {
        const turno = ++pedidoN;
        // `fijo`: sin el avance del cuerpo entero (pista position de «Character»): el movimiento se hace en su lugar.
        const fijo = !!(op && op.fijo), k = "poder:" + String(glb).split("/").pop() + "#" + nombre + (fijo ? "#fijo" : "");
        if (!porNombre.has(k)) {
          try {
            const g2 = await bajar(glb, (op && op.carga) || plano.carga);
            const c0 = g2.animations.find(a => a.name === nombre);
            const c = c0 && new T.AnimationClip(k, c0.duration, c0.tracks.filter(t => { const pt = T.PropertyBinding.parseTrackName(t.name);
              return obj.getObjectByName(pt.nodeName); }).map(t => (fijo ? quieto(t) : t)));
            if (!c || !c.tracks.length) return 0;
            // Golpes: se ve el puño un instante y de ahí directo al regreso, sin la pose congelada (Elías, 24 dic: «más rápido»).
            const pausa = /_RETURN$/i.test(nombre) ? L.pausaInicial(c.tracks.filter(t => /\.quaternion$/.test(t.name))) : 0;
            if (pausa > PUNO + 0.1) c.salto = { de: PUNO, a: pausa };
            porNombre.set(k, c);
          } catch (_) { return 0; }
        }
        if (!vivo || turno !== pedidoN) return 0;
        const a = accion(k), brinca = porNombre.get(k).salto || null;
        if (!a) return 0;
        // `bucle` (s): el clip se repite ese tiempo (volar: flotar parado); `hasta` (s): se corta antes de su final.
        const d = porNombre.get(k).duration, bucle = op && Number(op.bucle) > 0 ? Math.min(20, Number(op.bucle)) : 0;
        const hasta = !bucle && op && Number(op.hasta) > 0 && Number(op.hasta) < d ? Number(op.hasta) : 0;
        iniciar(a, !!bucle, brinca ? 0.08 : (op && op.mezcla) == null ? MEZCLA : op.mezcla, 1);
        logica = "poder"; clipActual = k; salto = brinca && !bucle ? { a, de: brinca.de, a1: brinca.a } : null;
        corte = bucle || hasta ? { a, resta: bucle || hasta } : null;
        return bucle || hasta || (salto ? d - (salto.a1 - salto.de) : d);
      },
      update: dt => {
        aplicarCruce(dt);
        const r = mixer.update(dt);
        if (salto && (salto.a !== actual || actual.time >= salto.de)) { if (salto.a === actual && actual.time < salto.a1) actual.time = salto.a1; salto = null; }
        // Poder con corte (el final del clip del juego se ve mal): al llegar, de vuelta a reposo.
        if (corte && ((corte.resta -= dt) <= 0 || corte.a !== actual)) { const c = corte; corte = null; if (c.a === actual) tocar("reposo", { interno: true }); }
        return r;
      },
      estado: () => ({ logica, clip: clipActual, tiempo: actual ? actual.time : 0, clips: [...porNombre.keys()].length }),
      /** Nombres de todos los clips del GLB (para verificar fichas). */
      nombresClips: () => [...porNombre.keys()],
      duracion: nombre => (porNombre.has(nombre) ? porNombre.get(nombre).duration : 0),
      alto: () => { obj.updateMatrixWorld(true); const b = new T.Box3().setFromObject(obj); return b.max.y - b.min.y; },
      /** Hasta dónde llegan los pies hacia el frente (+Z de `marco`, p. ej. el grupo de la escena) a lo largo de TODO el clip
       *  `nombre` (`muestras` poses repartidas en su duración). Solo cuentan los vértices con y ≥ `yMin` en `marco` (los que
       *  quedan a la altura de algo que puedan atravesar). Usa un mezclador aparte: no cambia lo que se está tocando (el
       *  siguiente update vuelve a poner la pose). null si el clip no está o no hay pies. La nave lo usa para alejar la silla. */
      alcancePies: (nombre, marco, yMin = -Infinity, muestras = 16) => {
        const m = medirClip(nombre, marco, { yMinPies: yMin, muestras, soloPies: true });
        return m && m.pies != null ? m.pies : null;
      },
      /** Medidas de la pose sentada a lo largo de TODO el clip `nombre`, en coordenadas de `marco`: `pies` = hasta dónde llegan
       *  los pies hacia el frente (+Z) con y ≥ `yMinPies`; `apoyo` = el punto más bajo del cuerpo (sin pies) sobre la huella del
       *  asiento (|x| ≤ huella.x, huella.z0 ≤ z ≤ huella.z1); `techo` = el punto más alto. Mezclador aparte (no cambia lo que se
       *  toca). null si el clip no está. La nave lo usa para la silla de Big Fig. */
      medirSentado: (nombre, marco, op = {}) => medirClip(nombre, marco, op),
      /** Ancho en reposo (para acomodar varias figuras sin que se encimen). */
      ancho: () => ancho0,
      hueso: logico => { const n = plano.huesos && plano.huesos[logico]; return n ? obj.getObjectByName(n) : null; },
      quitar: () => { vivo = false; pedidoN++; mixer.stopAllAction(); mixer.uncacheRoot(obj); if (obj.parent) obj.parent.remove(obj); materialesPropios.forEach(m => m.dispose()); },
    };
  }

  raiz.MotorPersonajes = { crear, bajar, cache, cromar, MEZCLA };
})(typeof self !== "undefined" ? self : this);
