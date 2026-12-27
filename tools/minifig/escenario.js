/* ============ Escenarios 3D de ALV (Elías, 27 dic 2026): el lugar donde están los personajes, con cámara de varios ángulos ============ */
// Sustituye la foto de fondo dentro de la misma escena de los personajes: comparten cámara, luz, sombras y reflejos.
// Todo se arma con código (sin descargas). Los doce efectos y dónde viven:
//   ruido procedural, mapas de relieve y de aspereza → texturas()      oclusión en el piso → PISO (uOc) y contacto()
//   sombra direccional suave → la luz de escena.js                      luz que atraviesa (lonas, hojas, faroles) → parche() «pasa»
//   reflejo plano en el piso mojado → espejo()                          cáusticas (alberca, charcos) → CAUSTICA
//   borde fresnel → parche() «borde»                                    niebla con volumen → NIEBLA y haz()
//   brillo de focos y neones, y tono de cine ACES → dibujar()
// Calidad: alta → media → baja (sola, según los cuadros por segundo). En baja se quita y queda la foto de siempre.
// La lista de lugares es la misma para todos los juegos (src/content/lugares.ts). `marco` dice dónde y de qué tamaño se arma:
//   { esc, x, y, z, giro, abierto } (los minijuegos y el tablero; `abierto` quita los muros que quedarían frente a la cámara).
// Uso: const E = EscenarioALV.crear({ scene, renderer, camera, luces, tactil, quieto }); E.poner({ lugar, hora, clima });
//      cada cuadro E.cuadro(t, dt, estado) y, en vez de renderer.render, E.dibujar().
(function (raiz) {
  "use strict";
  const T = raiz.THREE;
  if (!T) return;
  const lin = c => (c && c.isColor ? c.clone() : new T.Color(c).convertSRGBToLinear());
  const azarDe = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const V3 = (x, y, z) => new T.Vector3(x, y, z);

  // ---------- Ruido procedural y texturas (color, relieve y aspereza salen de la misma altura) ----------
  const N = 256;
  /** Ruido de valor que se repite sin costura: `c` celdas por lado, `o` octavas. */
  function ruido(cx, cy, o, semilla) {
    const r = new Float32Array(N * N); let amp = 1, suma = 0;
    for (let k = 0; k < o; k++, cx *= 2, cy *= 2, amp *= 0.5) {
      const az = azarDe(semilla + k * 77), g = new Float32Array(cx * cy).map(az); suma += amp;
      for (let y = 0; y < N; y++) {
        const fy = y / N * cy, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = y0 % cy * cx, b = (y0 + 1) % cy * cx;
        for (let x = 0; x < N; x++) { const fx = x / N * cx, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), p = x0 % cx, q = (x0 + 1) % cx;
          r[y * N + x] += amp * ((g[a + p] * (1 - sx) + g[a + q] * sx) * (1 - sy) + (g[b + p] * (1 - sx) + g[b + q] * sx) * sy); }
      }
    }
    for (let i = 0; i < r.length; i++) r[i] /= suma;
    return r;
  }
  const paso = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /** Cada acabado: metros que mide el cuadro, fuerza del relieve y, por punto, [altura, luz del color, aspereza]. */
  const ACABADOS = {
    pintura: { mide: 2, relieve: 0.14, f: (x, y, a, b) => [a * 0.5 + b * 0.5, 0.94 + b * 0.1, 0.5 + a * 0.4] },
    asfalto: { mide: 5, relieve: 0.16, f: (x, y, a, b) => [a * 0.5 + b * 0.5, 0.8 + a * 0.2, 0.75 + b * 0.25] },
    concreto: { mide: 4, relieve: 0.8, f: (x, y, a, b) => [a * 0.6 + b * 0.4, 0.72 + a * 0.4, 0.7 + b * 0.3] },
    // Losas grandes con su junta; cada una con su tono.
    losa: { mide: 4, relieve: 1.1, f: (x, y, a, b, az) => { const i = x * 4 | 0, j = y * 4 | 0, u = x * 4 % 1, v = y * 4 % 1, d = Math.min(u, v, 1 - u, 1 - v), h = paso(0.012, 0.045, d); return [h * 0.8 + a * 0.2, (0.42 + 0.58 * h) * (0.78 + az(i * 7 + j * 13) * 0.26 + a * 0.18), 0.62 + b * 0.38]; } },
    // Tablones a lo largo de y: veta estirada, junta y cabezas desfasadas.
    tablas: { mide: 3.2, relieve: 1.2, veta: true, f: (x, y, a, b, az) => { const i = x * 8 | 0, u = x * 8 % 1, v = (y * 2 + az(i) * 1.7) % 1, j = (y * 2 + az(i) * 1.7) | 0, d = Math.min(u, 1 - u, Math.min(v, 1 - v) * 4), h = paso(0.02, 0.08, d); return [h * 0.8 + b * 0.2, (0.3 + 0.7 * h) * (0.66 + az(i * 5 + j * 11 + 3) * 0.4 + b * 0.3), 0.45 + b * 0.4]; } },
    ladrillo: { mide: 2.4, relieve: 1.3, f: (x, y, a, b, az) => { const j = y * 8 | 0, X = x * 4 + (j % 2) * 0.5, i = X % 4 | 0, u = X % 1, v = y * 8 % 1, h = paso(0.03, 0.1, Math.min(Math.min(u, 1 - u) * 2, v, 1 - v)); return [h * 0.75 + b * 0.25, (0.5 + 0.5 * h) * (0.7 + az(i * 3 + j * 17) * 0.4 + b * 0.15), 0.75 + b * 0.25]; } },
    tronco: { mide: 2.4, relieve: 2.4, vetaH: true, f: (x, y, a, b) => { const v = y * 4 % 1, h = Math.sqrt(Math.max(0, 1 - Math.pow(v * 2 - 1, 2))); return [h * 0.85 + b * 0.15, (0.35 + 0.65 * h) * (0.75 + b * 0.4), 0.5 + b * 0.35]; } },
    tierra: { mide: 5, relieve: 1.6, f: (x, y, a, b) => [a * 0.55 + b * 0.45, 0.5 + a * 0.5 + b * 0.3, 0.8 + b * 0.2] },
    nieve: { mide: 6, relieve: 0.8, f: (x, y, a, b) => [a * 0.8 + b * 0.2, 0.9 + a * 0.14, 0.6 + b * 0.3] },
    tela: { mide: 1.2, relieve: 0.7, f: (x, y, a, b) => { const h = 0.5 + 0.25 * Math.sin(x * N * 0.8) * Math.sin(y * N * 0.8); return [h * 0.6 + a * 0.4, 0.86 + a * 0.18, 0.85 + b * 0.15]; } },
    metal: { mide: 2, relieve: 0.45, vetaH: true, f: (x, y, a, b) => [b, 0.86 + b * 0.18, 0.35 + b * 0.5] },
    // Placas atornilladas (nave).
    placa: { mide: 3, relieve: 1.2, f: (x, y, a, b, az) => { const i = x * 3 | 0, j = y * 3 | 0, u = x * 3 % 1, v = y * 3 % 1, d = Math.min(u, v, 1 - u, 1 - v), h = paso(0.012, 0.035, d), t = Math.hypot(Math.min(u, 1 - u) - 0.08, Math.min(v, 1 - v) - 0.08) < 0.022 ? 0.35 : 0; return [h * 0.7 + t, (0.4 + 0.6 * h) * (0.8 + az(i + j * 5) * 0.22 + b * 0.08), 0.35 + a * 0.45]; } },
    azulejo: { mide: 1.6, relieve: 0.7, f: (x, y, a, b, az) => { const u = x * 6 % 1, v = y * 6 % 1, h = paso(0.02, 0.09, Math.min(u, v, 1 - u, 1 - v)); return [h, (0.75 + 0.25 * h) * (0.86 + az((x * 6 | 0) * 3 + (y * 6 | 0) * 7) * 0.2), 0.2 + (1 - h) * 0.6]; } },
    // Fachada: 8 × 8 ventanas hundidas, con cristal liso; `prende` dice cuáles tienen luz.
    fachada: { mide: 9, relieve: 1.6, ventanas: 8, f: (x, y, a, b, az, V) => { const u = Math.abs(x * 8 % 1 - 0.5), v = Math.abs(y * 8 % 1 - 0.5), cristal = u < 0.3 && v < 0.33, marco = u < 0.35 && v < 0.38; return [cristal ? 0.25 : marco ? 1 : 0.62 + b * 0.2, cristal ? 0.22 : marco ? 1.05 : 0.7 + a * 0.3, cristal ? 0.12 : 0.85]; } },
  };
  ACABADOS.torre = { ...ACABADOS.fachada, mide: 3.4 }; // los edificios de maqueta del tablero
  const hechas = {};
  function textura(datos, srgb) {
    const t = new T.DataTexture(datos, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; t.needsUpdate = true; return t;
  }
  let suave = null, grano = null, veta = null, vetaH = null;
  function texturas(id) {
    if (hechas[id]) return hechas[id];
    suave = suave || ruido(4, 4, 5, 11); grano = grano || ruido(32, 32, 3, 29);
    const d = ACABADOS[id], alto = new Float32Array(N * N), color = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), asp = new Uint8Array(N * N * 4);
    const b = d.veta ? (veta = veta || ruido(48, 4, 3, 41)) : d.vetaH ? (vetaH = vetaH || ruido(4, 48, 3, 43)) : grano, az = n => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, [h, c, r] = d.f(x / N, y / N, suave[i], b[i], az), k = i * 4, L = Math.max(0, Math.min(255, c * 214)), R = Math.max(8, Math.min(255, r * 255));
      alto[i] = h; color[k] = color[k + 1] = color[k + 2] = L; asp[k] = asp[k + 1] = asp[k + 2] = R; color[k + 3] = asp[k + 3] = 255;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { // relieve: la pendiente de la altura
      const i = y * N + x, dx = (alto[y * N + (x + N - 1) % N] - alto[y * N + (x + 1) % N]) * 3, dy = (alto[(y + N - 1) % N * N + x] - alto[(y + 1) % N * N + x]) * 3, l = Math.hypot(dx, dy, 1), k = i * 4;
      nor[k] = (dx / l * 0.5 + 0.5) * 255; nor[k + 1] = (dy / l * 0.5 + 0.5) * 255; nor[k + 2] = (1 / l * 0.5 + 0.5) * 255; nor[k + 3] = 255;
    }
    const r = hechas[id] = { map: textura(color, true), normalMap: textura(nor), roughnessMap: textura(asp), d };
    if (d.ventanas) {
      const e = new Uint8Array(N * N * 4), az2 = azarDe(97), q = []; for (let i = 0; i < 64; i++) { const c = az2(); const k = az2() < 0.42 ? 0.4 + az2() * 0.6 : 0; q.push((c < 0.7 ? [255, 190, 105] : c < 0.86 ? [205, 225, 255] : [255, 226, 180]).map(v => v * k)); }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = Math.abs(x / N * 8 % 1 - 0.5), v = Math.abs(y / N * 8 % 1 - 0.5), k = (y * N + x) * 4, c = q[(y / N * 8 | 0) * 8 + (x / N * 8 | 0)], s = u < 0.3 && v < 0.33 && u > 0.02 ? 0.75 + 0.25 * suave[y * N + x] : 0; e[k] = c[0] * s; e[k + 1] = c[1] * s; e[k + 2] = c[2] * s; e[k + 3] = 255; }
      r.emissiveMap = textura(e, true);
    }
    return r;
  }

  // ---------- Pedazos de sombreado ----------
  const CAUSTICA = `float caustica(vec2 p,float t){float s=0.;for(int i=0;i<3;i++){float a=float(i)*2.1+.3;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p*(1.+.23*float(i))+vec2(t*.35,-t*.27);
    q+=.6*vec2(sin(q.y*1.7+t),cos(q.x*1.5-t*.8));s+=1.-abs(sin(q.x)*cos(q.y*.9+.4));}return pow(s/3.,9.);}`;
  // Niebla con volumen: se recorre el rayo en cuatro pasos; es más densa abajo y se mueve. Va en lugar de la niebla de three
  // para que la tengan también los personajes: fogNear lleva la densidad y fogFar el reloj (los uniformes que three ya manda).
  let deFabrica = null;
  /** Los minijuegos vuelven a la niebla de three si la calidad baja: se le regresan sus pedazos. */
  function quitarNiebla() { if (deFabrica) Object.assign(T.ShaderChunk, deFabrica); }
  // three no les manda `viewMatrix` a los sprites: ahí nL sale en 0 y dividir entre él llenaba de infinitos el reflejo; van sin niebla.
  function ponerNiebla() {
    const C = T.ShaderChunk; deFabrica = deFabrica || Object.fromEntries(["fog_pars_vertex", "fog_vertex", "fog_pars_fragment", "fog_fragment"].map(k => [k, C[k]]));
    C.fog_pars_vertex = "#ifdef USE_FOG\n varying vec3 vNie;\n#endif"; C.fog_vertex = "#ifdef USE_FOG\n vNie=mvPosition.xyz;\n#endif";
    C.fog_pars_fragment = "#ifdef USE_FOG\n uniform vec3 fogColor;uniform float fogNear;uniform float fogFar;varying vec3 vNie;\n#endif";
    C.fog_fragment = `#ifdef USE_FOG
      { vec3 nW=(vec4(vNie,0.)*viewMatrix).xyz;float nL=length(nW);if(nL>.001){nW/=nL;float nP=min(nL,54.)/4.,nO=0.;
        for(int i=0;i<4;i++){vec3 p=cameraPosition+nW*nP*(float(i)+.5);nO+=exp(-max(p.y,0.)*.42)*(.6+.4*sin(p.x*.42+fogFar*.32+sin(p.z*.31))*sin(p.z*.5-fogFar*.21+cos(p.x*.23)*1.7));}
        nO=nO*nP*fogNear+nL*fogNear*.16;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-nO));} }
    #endif`;
  }
  const MAX_OC = 24;
  const cambia = (s, a, b) => { if (!s.includes(a)) throw new Error("escenario: sombreado sin «" + a + "»"); return s.replace(a, b); };

  function crear(op) {
    const { scene, renderer, camera, luces, tactil, quieto } = op;
    if (!renderer.capabilities.isWebGL2 || !renderer.extensions.get("EXT_color_buffer_float") && !renderer.extensions.get("EXT_color_buffer_half_float")) return null;
    const U = { uT: { value: 0 }, uMojado: { value: 0 }, uLluvia: { value: 0 }, uPulido: { value: 0.1 }, uEspejo: { value: null }, uEspejoM: { value: new T.Matrix4() }, uHayEspejo: { value: 0 }, uPista: { value: 0 }, uRuido: { value: null },
      uOc: { value: Array.from({ length: MAX_OC }, () => new T.Vector4(0, 0, 1, 0)) }, uCaus: { value: new T.Vector4(0, 0, 0, 0) }, uCausC: { value: new T.Color(0x9ff5ff) } };
    const base = { env: scene.environment, luz: [luces.luz.color.clone(), luces.luz.intensity], contra: [luces.contra.color.clone(), luces.contra.intensity], relleno: [luces.relleno.color.clone(), luces.relleno.intensity], hemi: [luces.hemi.color.clone(), luces.hemi.groundColor.clone(), luces.hemi.intensity], tono: renderer.toneMapping, far: camera.far, near: camera.near };
    const CLAVE = "alv-escenario-nivel";
    const FIJO = { esc: 1, x: 0, y: 0, z: 0, giro: 0, abierto: false };
    let M = FIJO, nivel = tactil ? "media" : "alta", grupo = null, actual = "", animan = [], piso = null, listoPara = null, mide = { desde: 0, n: 0, s: 0 }, papeles = null, fallo = false;
    const pide = new URLSearchParams(raiz.location.search).get("escenario");
    if (/^(alta|media|baja)$/.test(pide || "")) nivel = pide; else try { const g = raiz.sessionStorage.getItem(CLAVE); if (/^(media|baja)$/.test(g || "")) nivel = g; } catch (e) { /* sin almacenamiento */ }

    // ---------- Materiales ----------
    let mats = {};
    /** borde: luz fresnel en la orilla · pasa: cuánta luz atraviesa · luce: brilla solo (>1 hace resplandor). */
    function parche(m, clave, { borde = 0.12, pasa = 0, suelo = false } = {}) {
      m.onBeforeCompile = s => {
        s.fragmentShader = cambia(s.fragmentShader, "#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          { vec3 vE=normalize(vViewPosition); totalEmissiveRadiance+=mix(diffuseColor.rgb,vec3(.55,.7,1.),.5)*pow(1.-saturate(dot(vE,normal)),4.)*${borde.toFixed(3)};
          #if NUM_DIR_LIGHTS > 0
            ${pasa ? `vec3 lE=directionalLights[0].direction;totalEmissiveRadiance+=diffuseColor.rgb*directionalLights[0].color*(pow(saturate(dot(vE,-normalize(lE+normal*.4))),3.)*1.4+.3*saturate(-dot(normal,lE))+.08)*${pasa.toFixed(3)};` : ""}
          #endif
          }`);
        if (suelo) sombreaPiso(s);
      };
      m.customProgramCacheKey = () => "alvEsc-" + clave; return m;
    }
    function mat(id) {
      if (mats[id]) return mats[id];
      const [acabado, tipo = ""] = id.split(":"), x = texturas(acabado), m = new T.MeshStandardMaterial({ vertexColors: true, map: x.map, normalMap: x.normalMap, roughnessMap: x.roughnessMap, roughness: 1, metalness: acabado === "metal" ? 0.65 : acabado === "placa" ? 0.45 : 0, envMapIntensity: 0.45 });
      m.normalScale.set(x.d.relieve, x.d.relieve);
      if (tipo.includes("brilla")) m.roughness = 0.55;               // pintura de auto, madera barnizada
      if (tipo.includes("doble")) m.side = T.DoubleSide;
      if (x.emissiveMap) { m.emissiveMap = x.emissiveMap; m.emissive.set(0xffffff); m.emissiveIntensity = papeles.ventanas; }
      const o = { borde: tipo.includes("brilla") ? 0.3 : 0.1, pasa: tipo.includes("pasa") ? 0.9 : 0, suelo: tipo.includes("suelo") };
      return (mats[id] = parche(m, JSON.stringify(o), o));
    }
    const foco = (c, k = 3) => { const id = "luz" + c + "/" + k; return mats[id] || (mats[id] = new T.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), fog: false })); };

    // Piso: charcos con ruido, gotas que hacen anillos, reflejo del mundo volteado, oclusión bajo muebles y personajes,
    // cáusticas cerca del agua y, en la azotea, la pista de luces.
    function sombreaPiso(s) {
      Object.assign(s.uniforms, U);
      s.vertexShader = cambia(cambia(s.vertexShader, "#include <common>", "#include <common>\nvarying vec3 vMundo;"), "#include <begin_vertex>", "#include <begin_vertex>\nvMundo=(modelMatrix*vec4(position,1.)).xyz;");
      let f = cambia(s.fragmentShader, "#include <common>", `#include <common>
        varying vec3 vMundo;uniform float uT,uMojado,uLluvia,uPulido,uHayEspejo,uPista;uniform sampler2D uEspejo,uRuido;uniform mat4 uEspejoM;uniform vec4 uOc[${MAX_OC}],uCaus;uniform vec3 uCausC;float charco=0.;vec3 pista=vec3(0.);
        ${CAUSTICA}
        vec2 gota(vec2 p,float t){vec2 c=floor(p),o=vec2(0.);for(int k=0;k<2;k++){vec2 q=p+float(k)*vec2(.47,.31);c=floor(q);vec2 h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)))+float(k)*3.1)*43758.5);
          float e=fract(t*.9+h.x*7.);vec2 d=fract(q)-.3-h*.4;float r=length(d),w=sin((r-e*.34)*70.)*smoothstep(.07,0.,abs(r-e*.34))*(1.-e);o+=d/max(r,.001)*w;}return o;}`);
      f = cambia(f, "#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        float rE=texture2D(uRuido,vMundo.xz*.047).r*.65+texture2D(uRuido,vMundo.zx*.13+.37).r*.35;
        charco=smoothstep(.6-uMojado*.13,.66-uMojado*.1,rE)*step(.01,uMojado);
        diffuseColor.rgb*=mix(1.,.5,max(charco,uMojado*.55)); roughnessFactor=mix(roughnessFactor*(1.-uMojado*.5),.05,charco);
        if(uPista>0.){ vec2 g=vMundo.xz/1.25,c=floor(g),u=abs(fract(g)-.5); float d=step(max(abs(c.x+.5),abs(c.y+.5)),4.);
          float h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5+floor(uT*.7+fract(sin(dot(c,vec2(3.1,9.7)))*91.)) *.37);
          vec3 k=h<.36?vec3(1.,.08,.55):h<.7?vec3(.04,.75,.85):vec3(1.,.62,.28); float b=smoothstep(.5,.44,max(u.x,u.y));
          pista=k*b*d*uPista*(.55+.45*sin(uT*1.6+h*40.)); diffuseColor.rgb*=1.-d*.75; roughnessFactor=mix(roughnessFactor,.12,d*b); }`);
      f = cambia(f, "#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal=normalize(mix(normal,normalize(vNormal),charco*.95));
        vec2 onda=vec2(0.); if(uLluvia>0.)onda=gota(vMundo.xz*1.5,uT)*uLluvia*(.25+charco); else onda=vec2(sin(vMundo.x*3.+uT*.9),cos(vMundo.z*3.4-uT*.8))*.012*charco;
        normal=normalize(normal+(viewMatrix*vec4(onda.x,0.,onda.y,0.)).xyz);`);
      f = cambia(f, "gl_FragColor = vec4( outgoingLight, diffuseColor.a );", `
        float oc=1.; for(int i=0;i<${MAX_OC};i++){vec4 k=uOc[i];float d=length(vMundo.xz-k.xy)/k.z;oc*=1.-k.w*pow(saturate(1.-d),1.5);}
        outgoingLight*=oc;
        if(uCaus.w>0.){float l=saturate(1.-length(max(abs(vMundo.xz-uCaus.xy)-vec2(uCaus.z,uCaus.z*.55),0.))/3.4);outgoingLight+=uCausC*caustica(vMundo.xz*1.5,uT)*l*l*uCaus.w;}
        outgoingLight+=charco*uCausC*caustica(vMundo.xz*2.6+3.,uT*.7)*.05*directionalLights[0].color;
        if(uHayEspejo>0.){ vec3 nM=(vec4(normal,0.)*viewMatrix).xyz;vec4 q=uEspejoM*vec4(vMundo,1.);vec2 uvE=q.xy/q.w+nM.xz*vec2(.07,.05);
          float ro=roughnessFactor*.02*(1.-charco*.9); vec3 rf=texture2D(uEspejo,uvE).rgb*.28;
          rf+=(texture2D(uEspejo,uvE+vec2(ro,ro*.6)).rgb+texture2D(uEspejo,uvE+vec2(-ro,ro*1.4)).rgb+texture2D(uEspejo,uvE+vec2(ro*.7,-ro*1.7)).rgb+texture2D(uEspejo,uvE+vec2(-ro*.8,-ro*.7)).rgb)*.18;
          float F=.04+.96*pow(1.-saturate(dot(normalize(vViewPosition),normal)),5.);
          outgoingLight=mix(outgoingLight,rf,saturate((F*1.4+.42)*max(charco,max(uPulido,uMojado*.45)*(1.35-roughnessFactor)))*(.45+.55*oc)); }
        gl_FragColor = vec4( outgoingLight+pista*oc, diffuseColor.a );`);
      s.fragmentShader = f;
    }

    // ---------- Obrero: junta miles de piezas en una malla por material ----------
    const G = {}, plantilla = (k, f) => G[k] || (G[k] = (g => (g.index ? g.toNonIndexed() : g))(f()));
    function obrero() {
      const B = new Map(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), nm = new T.Matrix3(), p = V3(), n = V3(), raizM = new T.Matrix4();
      const o = {
        g: new T.Group(), origen: raizM,
        geo(id, geo, x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) {
          let b = B.get(id); if (!b) B.set(id, (b = { P: [], N: [], U: [], C: [], mide: ACABADOS[id.split(":")[0]].mide }));
          m.compose(V3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, "YXZ")), V3(sx, sy, sz)).premultiply(raizM); nm.getNormalMatrix(m);
          const c = lin(color), GP = geo.attributes.position, GN = geo.attributes.normal, corre = (x * 0.37 + z * 0.61) % 1;
          for (let i = 0; i < GP.count; i++) {
            p.fromBufferAttribute(GP, i).applyMatrix4(m); n.fromBufferAttribute(GN, i).applyMatrix3(nm).normalize(); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
            const [u, v] = ay > ax && ay > az ? [p.x, p.z] : ax > az ? [p.z, p.y] : [p.x, p.y]; // cada cara se textura por su lado más plano: el tamaño del grano es igual en todo
            b.P.push(p.x, p.y, p.z); b.N.push(n.x, n.y, n.z); b.U.push(u * M.esc / b.mide + corre, v * M.esc / b.mide + (/^fachada|torre/.test(id) ? Math.floor(corre * 8) / 8 : 0)); b.C.push(c.r, c.g, c.b);
          }
        },
        caja: (id, x, y, z, w, h, d, c, ry, rx, rz) => o.geo(id, plantilla("caja", () => new T.BoxGeometry(1, 1, 1)), x, y, z, w, h, d, c, ry, rx, rz),
        cil: (id, x, y, z, r, h, c, ry, rx, rz, punta = 1) => o.geo(id, plantilla("cil" + punta, () => new T.CylinderGeometry(punta, 1, 1, 20)), x, y, z, r, h, r, c, ry, rx, rz),
        cono: (id, x, y, z, r, h, c, lados = 12, ry, rx, rz) => o.geo(id, plantilla("cono" + lados, () => new T.ConeGeometry(1, 1, lados)), x, y, z, r, h, r, c, ry, rx, rz),
        bola: (id, x, y, z, rx, ry, rz, c, giro) => o.geo(id, plantilla("bola", () => new T.SphereGeometry(1, 18, 12)), x, y, z, rx, ry, rz, c, giro),
        roca: (id, x, y, z, s, c, giro) => o.geo(id, plantilla("roca", () => { const g = new T.IcosahedronGeometry(1, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 0.84 + 0.3 * Math.abs(Math.sin(a.getX(i) * 5.1 + a.getY(i) * 7.3 + a.getZ(i) * 3.7)); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } g.computeVertexNormals(); return g; }), x, y, z, s, s * 0.7, s * 0.9, c, giro),
        /** De un punto a otro (cables, mástiles inclinados, barandales). */
        barra(id, a, b, r, c, r2) { const d = b.clone().sub(a), l = d.length(), Q = new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), E = new T.Euler().setFromQuaternion(Q, "YXZ"); o.cil(id, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, r, l, c, E.y, E.x, E.z, r2 == null ? 1 : r2); },
        /** Lo que se pone dentro de `f` va corrido y girado. */
        en(x, y, z, ry, f, esc = 1) { const antes = raizM.clone(); raizM.multiply(new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(esc, esc, esc))); f(); raizM.copy(antes); },
        cerrar(sombra = true) { // «hilo»: un cable delgado deja una sombra punteada, mejor sin ella
          const g = new T.Group();
          B.forEach((b, id) => { const x = new T.BufferGeometry(); x.setAttribute("position", new T.Float32BufferAttribute(b.P, 3)); x.setAttribute("normal", new T.Float32BufferAttribute(b.N, 3)); x.setAttribute("uv", new T.Float32BufferAttribute(b.U, 2)); x.setAttribute("color", new T.Float32BufferAttribute(b.C, 3)); const w = new T.Mesh(x, mat(id)); w.castShadow = sombra && !/^fachada|hilo/.test(id); w.receiveShadow = true; g.add(w); });
          B.clear(); return g;
        },
      };
      return o;
    }
    const degr = (() => { let t; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "#fff"); d.addColorStop(0.3, "rgba(255,255,255,.4)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return (t = new T.CanvasTexture(c)); }; })();
    /** Focos: una sola malla; `turno` los prende por partes. */
    function focos(l, r = 0.09, fuerza = 4, turno = 0) {
      const w = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), l.length), m = new T.Matrix4(), c = new T.Color(); w.frustumCulled = false;
      l.forEach(([x, y, z, col], i) => { w.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x, y, z)); w.setColorAt(i, c.copy(lin(col)).multiplyScalar(fuerza)); }); grupo.add(w);
      if (turno && !quieto) { let v = -1; animan.push(t => { const k = Math.floor(t * 2.2); if (k === v) return; v = k; l.forEach(([, , , col], i) => w.setColorAt(i, c.copy(lin(col)).multiplyScalar((i + k) % turno ? fuerza : fuerza * 0.12))); w.instanceColor.needsUpdate = true; }); }
      return w;
    }
    const CALIDOS = [0xffc46b], FIESTA = [0xff4a3a, 0xffc22e, 0x36d06a, 0x3f8cff, 0xff62c0];
    /** Serie de focos colgada entre dos puntos, con su cable. */
    function serie(o, a, b, n, cae, colores, l) {
      let ant = null; for (let i = 0; i <= n; i++) { const k = i / n, p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * cae; if (ant) o.barra("pintura:hilo", ant, p, 0.02, 0x16161c); if (i && i < n) l.push([p.x, p.y - 0.13, p.z, colores[i % colores.length]]); ant = p; }
    }
    /** Haz de luz con polvo: cono que se desvanece en las orillas y hacia abajo. */
    const matHaz = {};
    function haz(x, y, z, hx, hy, hz, r, c, k = 0.5, mece = 0) {
      const de = V3(x, y, z), a = V3(hx, hy, hz), l = de.distanceTo(a), g = new T.CylinderGeometry(0.12, r, l, 28, 1, true); g.translate(0, -l / 2, 0);
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: U.uT, c: { value: lin(c).multiplyScalar(k) }, l: { value: l } },
        vertexShader: "varying vec3 n,v,p;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-normalize(q.xyz);gl_Position=projectionMatrix*q;}",
        fragmentShader: "uniform vec3 c;uniform float uT,l;varying vec3 n,v,p;void main(){float a=pow(min(abs(dot(normalize(n),normalize(v))),1.)+1e-4,2.2)*pow(max(1.+p.y/l,0.),1.3);a*=.75+.25*sin(p.y*1.7+uT*.6+p.x*2.)*sin(p.x*3.-uT*.4+p.z*2.);gl_FragColor=vec4(c*a,a);}" });
      const w = new T.Mesh(g, m), eje = new T.Group(); eje.position.copy(de); eje.quaternion.setFromUnitVectors(V3(0, -1, 0), a.sub(de).normalize()); w.renderOrder = 4; w.userData.sinEspejo = true; eje.add(w); grupo.add(eje);
      if (mece && !quieto) { const f = x * 1.3 + z; animan.push(t => { w.rotation.z = Math.sin(t * 0.5 + f) * mece; w.rotation.x = Math.cos(t * 0.37 + f) * mece * 0.6; }); }
    }
    const punto = (x, y, z, c, k, d) => { const p = new T.PointLight(lin(c), k, d * M.esc, 1.6); p.position.set(x, y, z); grupo.add(p); return p; };
    function resplandor(x, y, z, tam, c, k) { const s = new T.Sprite(new T.SpriteMaterial({ map: degr(), color: lin(c).multiplyScalar(k), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.scale.setScalar(tam); s.position.set(x, y, z); grupo.add(s); return s; }
    function fuego(x, y, z, s) {
      // Llama de cartel que siempre mira a la cámara: ruido que sube, con el centro casi blanco.
      const g = new T.PlaneGeometry(1.7 * s, 2.3 * s); g.translate(0, 1.05 * s, 0);
      const l = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: U.uT, ruido: U.uRuido }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "varying vec2 u;uniform float uT;uniform sampler2D ruido;void main(){float n=texture2D(ruido,vec2(u.x*.55,u.y*.4-uT*.55)).r*.6+texture2D(ruido,vec2(u.x*1.1+.3,u.y*.8-uT*.95)).r*.4;vec2 p=vec2((u.x-.5)*2.+(n-.5)*1.3*u.y,u.y);float f=1.-abs(p.x)/max(.02,.62*pow(1.-p.y,.75)*(.55+p.y*1.4));f=clamp(f,0.,1.)*smoothstep(0.,.07,p.y);f*=smoothstep(.2,.55,n+.55*(1.-p.y));vec3 c=mix(vec3(1.6,.16,.01),vec3(3.2,1.1,.12),smoothstep(.1,.45,f));c=mix(c,vec3(4.5,3.1,1.3),smoothstep(.45,.95,f*(1.2-p.y)));gl_FragColor=vec4(c*.62*smoothstep(0.,.25,f),1.);}" })); l.position.set(x, y, z); l.renderOrder = 3; grupo.add(l);
      const p = punto(x, y + 0.9 * s, z + 0.3, 0xff8a34, 2.6 * s, 13 * s), h = resplandor(x, y + 0.6 * s, z, 5 * s, 0xff7a28, 0.5), chispas = [];
      for (let i = 0; i < 14; i++) chispas.push([x, y, z, 0xffb050]); const ch = focos(chispas, 0.025, 5), m = new T.Matrix4();
      const aqui = V3(0, 0, 0);
      animan.push(t => { l.getWorldPosition(aqui); l.rotation.y = Math.atan2(camera.position.x - aqui.x, camera.position.z - aqui.z) - grupo.rotation.y; if (quieto) return; const k = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.7); p.intensity = 2.6 * s * k; h.material.opacity = k;
        chispas.forEach((_, i) => { const u = (t * 0.45 + i * 0.371) % 1; ch.setMatrixAt(i, m.makeScale(0.03 * (1 - u), 0.03 * (1 - u), 0.03 * (1 - u)).setPosition(x + Math.sin(i * 9 + t) * 0.5 * u * s, y + u * 3.4 * s, z + Math.cos(i * 5 + t) * 0.4 * u * s)); }); ch.instanceMatrix.needsUpdate = true; });
    }
    /** Mancha de contacto bajo lo que se apoya en el piso (la oclusión fija; la de los personajes va en uOc). */
    function contacto(l) {
      const m = new T.Matrix4(), w = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: degr(), color: 0x000000, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), l.length); w.frustumCulled = false; w.renderOrder = -2; w.userData.sinEspejo = true;
      l.forEach(([x, z, a, b, ry = 0], i) => w.setMatrixAt(i, m.compose(V3(x, 0.012, z), new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, ry)), V3(a, b, 1)))); grupo.add(w);
    }
    /** Tela o vela: `f(u, v)` da el punto; se ve por los dos lados. */
    function manto(id, nu, nv, f, color, sombra = true) {
      const g = new T.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, uv = g.attributes.uv, c = [], k = lin(color), mide = ACABADOS[id.split(":")[0]].mide; let ancho = 0, alto = 0;
      for (let i = 0; i < P.count; i++) { const p = f(uv.getX(i), uv.getY(i)); P.setXYZ(i, p.x, p.y, p.z); c.push(k.r, k.g, k.b); }
      g.computeBoundingBox(); const b = g.boundingBox; ancho = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); alto = b.max.y - b.min.y;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ancho * M.esc / mide, uv.getY(i) * alto * M.esc / mide);
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const w = new T.Mesh(g, mat(id)); w.castShadow = sombra; w.receiveShadow = true; grupo.add(w); return w;
    }

    // ---------- Cielo y agua ----------
    const HORAS = {
      amanecer: { cielo: [0x31456f, 0xc9808a, 0xffcf9a], sol: [-14, 9, -40], disco: 0xffd9a0, luz: 0xffc79a, fuerza: 1.5, hemi: 0.5, bruma: 0xd9a08c, densa: 0.010, ventanas: 0.6, focos: 1, estrellas: 0.1, suelo: 0x5a4650 },
      dia: { cielo: [0x1f62b0, 0x6aaede, 0xb9dcee], sol: [18, 34, -34], disco: 0xfff6dc, luz: 0xfff3dc, fuerza: 1.5, hemi: 0.42, bruma: 0x8fb4cc, densa: 0.0045, ventanas: 0, focos: 0.7, estrellas: 0, suelo: 0x7a7468 },
      atardecer: { cielo: [0x27305e, 0xb8566a, 0xffa35c], sol: [16, 7, -42], disco: 0xffb060, luz: 0xffa870, fuerza: 1.5, hemi: 0.45, bruma: 0xb06a62, densa: 0.011, ventanas: 1, focos: 1.1, estrellas: 0.2, suelo: 0x4a343e },
      noche: { cielo: [0x040716, 0x0e1a3c, 0x33406e], sol: [-15, 26, -40], disco: 0xe6ecff, luz: 0xa9bdf0, fuerza: 0.95, hemi: 0.36, bruma: 0x1c2747, densa: 0.013, ventanas: 1.7, focos: 1.25, estrellas: 1, suelo: 0x1c1a2c },
    };
    const CLIMAS = { nubes: { gris: 0.55, tono: 0x8c97a6, sol: 0.55, densa: 1.3, nubes: 0.9 }, lluvia: { gris: 0.72, tono: 0x5c6a7c, sol: 0.4, densa: 1.9, nubes: 1, mojado: 1, lluvia: 1 }, tormenta: { gris: 0.82, tono: 0x333c50, sol: 0.28, densa: 2.3, nubes: 1, mojado: 1, lluvia: 1.4 }, nieve: { gris: 0.5, tono: 0xa9b6c8, sol: 0.65, densa: 1.7, nubes: 0.8, mojado: 0.25 }, niebla: { gris: 0.6, tono: 0xb9c3cc, sol: 0.55, densa: 4.6, nubes: 0.8, mojado: 0.45 } };
    function cielo(h, k) {
      const oscuro = h.estrellas > 0.5 ? 0.3 : h.densa > 0.009 ? 0.75 : 1, tono = lin((k && k.tono) || 0).multiplyScalar(oscuro), c = h.cielo.map(x => lin(x).lerp(tono, k ? k.gris : 0));
      const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uT: U.uT, a: { value: c[0] }, b: { value: c[1] }, d: { value: c[2] }, s: { value: V3(...h.sol).normalize() }, disco: { value: lin(h.disco).multiplyScalar(k ? 0.6 * (1 - k.gris) : h.estrellas > 0.5 ? 1.6 : 3) }, est: { value: k ? 0 : h.estrellas }, nub: { value: k ? k.nubes : 0.45 }, luna: { value: h.estrellas > 0.5 ? 1 : 0 }, ruido: U.uRuido },
        vertexShader: "varying vec3 v;void main(){v=normalize(mat3(modelMatrix)*position);vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*v,1.);gl_Position=q.xyww;}", // siempre al fondo, esté donde esté la cámara
        fragmentShader: `uniform vec3 a,b,d,s,disco;uniform float uT,est,nub,luna;uniform sampler2D ruido;varying vec3 v;void main(){vec3 n=normalize(v);float y=max(n.y,0.);vec3 c=mix(d,b,smoothstep(0.,.22,y));c=mix(c,a,smoothstep(.12,.75,y));
          vec2 q=n.xz/(y+.18);float w=texture2D(ruido,q*.05+uT*.0012).r*.6+texture2D(ruido,q*.13-uT*.002).r*.4;w=smoothstep(.62-nub*.28,.86-nub*.16,w)*smoothstep(.0,.2,y);
          vec2 g=vec2(atan(n.x,n.z)*46.,n.y*52.),i=floor(g);float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5);vec2 o=fract(vec2(h*17.,h*31.))-.5;float e=smoothstep(.09,0.,length(fract(g)-.5-o*.7))*step(.86,h)*(.6+.4*sin(uT*2.+h*90.));c+=e*est*smoothstep(.04,.3,y)*1.4;
          float k=dot(n,s);float D=smoothstep(.9972,.9977,k);vec3 L=disco*D*(1.-luna*.45*smoothstep(.4,.7,texture2D(ruido,n.xy*3.).r));c+=L*(1.-w*.8)+disco*(pow(max(k,0.),420.)*.3+pow(max(k,0.),26.)*.05);
          c=mix(c,mix(d,b,.35)*(1.15+.8*pow(max(k,0.),8.)),w*.72);gl_FragColor=vec4(c,1.);}` });
      const w = new T.Mesh(new T.SphereGeometry(120, 40, 24), m); w.renderOrder = 2; w.frustumCulled = false; // al final: solo se pinta donde no hay nada enfrente
      grupo.add(w); return c;
    }
    /** Agua: olas, borde fresnel, brillo del sol y cáusticas. `prof`: alberca con luz por dentro (color claro). */
    function agua(geo, y, hondo, claro, alto, dentro, cie, h) {
      const m = new T.ShaderMaterial({ transparent: !!dentro, fog: true, uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), { uT: U.uT, A: { value: lin(hondo) }, B: { value: lin(claro) }, ci: { value: cie[1].clone() }, cd: { value: cie[2].clone() }, so: { value: V3(...h.sol).normalize() }, sc: { value: lin(h.disco).multiplyScalar(h.fuerza) }, al: { value: alto }, de: { value: dentro || 0 }, ruido: U.uRuido }),
        vertexShader: `uniform float uT,al;varying vec3 w;varying float cr;
          #include <fog_pars_vertex>
          float ola(vec2 p){return sin(p.x*.32+uT*.9)*.5+sin(p.y*.41-uT*1.1+p.x*.13)*.35+sin((p.x+p.y)*.83+uT*1.7)*.15;}
          void main(){vec4 q=modelMatrix*vec4(position,1.);cr=ola(q.xz);q.y+=cr*al;w=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
          }`,
        fragmentShader: `uniform vec3 A,B,ci,cd,so,sc;uniform float uT,al,de;uniform sampler2D ruido;varying vec3 w;varying float cr;
          #include <common>
          #include <fog_pars_fragment>
          ${CAUSTICA}
          float al2(vec2 p){return texture2D(ruido,p*.11+uT*vec2(.012,.009)).r+texture2D(ruido,p.yx*.23-uT*vec2(.017,.011)).r*.6;}
          void main(){vec2 e=vec2(.09,0.);float h0=al2(w.xz);vec3 n=normalize(vec3((h0-al2(w.xz+e.xy))*${dentro ? "1.6" : "3.4"},1.,(h0-al2(w.xz+e.yx))*${dentro ? "1.6" : "3.4"}));vec3 v=normalize(cameraPosition-w);float F=.03+.97*pow(1.-max(dot(n,v),0.),5.);
            vec3 r=reflect(-v,n),c=mix(A,B,saturate(.35+cr*.35*step(.01,al)+h0*.25));c+=B*caustica(w.xz*1.25,uT)*(.25+de*1.3)*(de>0.?1.:.25);
            c=mix(c,mix(cd,ci,saturate(r.y*2.2)),saturate(F));c+=sc*pow(max(dot(r,so),0.),240.)*1.6;
            float es=smoothstep(.62,.95,cr)*smoothstep(.75,1.05,h0)*step(.01,al);c=mix(c,vec3(.85,.93,1.)*max(ci.g*1.6,.12),es*.7);
            gl_FragColor=vec4(c,de>0.?mix(.72,1.,F):1.);
            #include <fog_fragment>
          }` });
      const w = new T.Mesh(geo, m); w.position.y = y; w.userData.sinEspejo = true; grupo.add(w); return w;
    }
    /** Lava: costra oscura que se abre y deja ver lo que arde (pasa de 1: hace resplandor). */
    let mLava = null;
    function lava(geo, x, y, z) {
      const m = (mLava = mLava && mLava.vivo === grupo ? mLava : Object.assign(new T.ShaderMaterial({ fog: true, uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), { uT: U.uT, ruido: U.uRuido }), vertexShader: `varying vec3 w;
          #include <fog_pars_vertex>
          void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
          }`, fragmentShader: `uniform float uT;uniform sampler2D ruido;varying vec3 w;
          #include <common>
          #include <fog_pars_fragment>
          void main(){vec2 p=vec2(w.x,w.z-w.y)*.09;float a=texture2D(ruido,p+vec2(uT*.006,-uT*.004)).r,b=texture2D(ruido,p*2.3+a*.35-uT*.009).r;float k=abs(a*.6+b*.4-.5)*2.;
            float g=smoothstep(.26,.0,k);vec3 c=mix(vec3(.035,.014,.012),vec3(1.5,.16,.01),smoothstep(.0,.5,g));c=mix(c,vec3(4.2,1.5,.2),smoothstep(.45,1.,g));gl_FragColor=vec4(c,1.);
            #include <fog_fragment>
          }` }), { vivo: grupo }));
      const l = new T.Mesh(geo, m); l.position.set(x, y, z); l.userData.sinEspejo = false; grupo.add(l); return l;
    }
    /** Lluvia o nieve: la mueve la tarjeta de video. */
    function cae(tipo) {
      const agua = tipo !== "nieve", n = nivel === "alta" ? (agua ? 1700 : 1100) : 700, P = [], F = [];
      for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 46, y = Math.random() * 22, z = (Math.random() - 0.62) * 44, f = Math.random(); P.push(x, y, z); F.push(f, 0); if (agua) { P.push(x, y, z); F.push(f, 1); } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("f", new T.Float32BufferAttribute(F, 2));
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT }, vertexShader: `attribute vec2 f;uniform float uT;varying float a;void main(){vec3 p=position;${agua ? `p.y=mod(p.y-uT*(17.+f.x*6.),22.)+f.y*.8;p.x+=f.y*${tipo === "tormenta" ? ".3" : ".07"};` : "p.y=mod(p.y-uT*(1.+f.x*1.2),22.);p.x+=sin(uT*(.4+f.x)+f.x*40.)*.7;p.z+=cos(uT*.5+f.x*60.)*.4;"}
        vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;a=smoothstep(3.,8.,-q.z)*${agua ? ".34" : "(.4+f.x*.5)"};gl_PointSize=clamp((40.+f.x*60.)*${M.esc.toFixed(2)}/-q.z,1.5,9.);}`,
        fragmentShader: agua ? "varying float a;void main(){gl_FragColor=vec4(.62,.74,.95,a);}" : "varying float a;void main(){gl_FragColor=vec4(1.,1.,1.,a*smoothstep(.5,.15,length(gl_PointCoord-.5)));}" });
      const w = agua ? new T.LineSegments(g, m) : new T.Points(g, m); w.frustumCulled = false; w.renderOrder = 6; w.userData.sinEspejo = true; grupo.add(w);
    }

    // ---------- Piezas que se repiten entre lugares ----------
    const palma = (o, x, z, h, giro) => { let p = V3(x, 0, z); for (let i = 0; i < 6; i++) { const k = (i + 1) / 6, q = V3(x + Math.cos(giro) * k * k * 1.3, h * k, z + Math.sin(giro) * k * k * 1.3); o.barra("tronco", p, q, 0.24 - i * 0.018, 0x8a5a34); p = q; }
      for (let i = 0; i < 9; i++) { const a = giro + i * 0.7, L = 2.3 + (i % 3) * 0.35; for (let j = 0; j < 4; j++) { const r = (j + 0.5) / 4 * L, y = p.y + 0.35 + Math.sin((j + 0.7) / 4 * 2.6) * 0.5 - (j / 4) ** 2 * 1.7; o.caja("tela:pasa", p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r, L / 3.4, 0.05, 0.62 - j * 0.1, i % 2 ? 0x2f8a3c : 0x47a84a, -a, 0, 0.42 - j * 0.42); } } o.bola("pintura", p.x, p.y, p.z, 0.3, 0.26, 0.3, 0x6b4524); };
    const pino = (o, x, z, h, nieve) => { o.cil("tronco", x, h * 0.14, z, h * 0.035, h * 0.28, 0x5a3a24); for (let i = 0; i < 5; i++) { const r = h * (0.25 - i * 0.043), y = h * (0.26 + i * 0.16); o.cono("tierra:pasa", x, y, z, r, h * 0.25, i % 2 ? 0x1f4d2e : 0x2a6038, 9, i + x, 0.03 * Math.sin(x + i), 0); if (nieve) o.cono("nieve", x, y + h * 0.055, z, r * 0.62, h * 0.15, 0xeef4ff, 9, i); } };
    const balaustre = (o, a, b, color, alto = 1.05) => { const n = Math.max(2, Math.round(a.distanceTo(b) / 0.55)), ry = Math.atan2(-(b.z - a.z), b.x - a.x), m = a.clone().lerp(b, 0.5), L = a.distanceTo(b); for (const [y, h] of [[0.1, 0.2], [alto, 0.16]]) o.caja("concreto", m.x, y, m.z, L, h, 0.36, color, ry); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); o.cil("concreto", p.x, alto / 2 + 0.05, p.z, 0.1, alto - 0.2, color, 0, 0, 0, 0.6); } };
    const armazon = (o, a, b, ancho = 0.5, color = 0x8b93a5) => { const n = Math.max(2, Math.round(a.distanceTo(b) / 0.9)), d = b.clone().sub(a).normalize(), s = Math.abs(d.y) > 0.8 ? V3(1, 0, 0) : V3(0, 1, 0), l = d.clone().cross(s).normalize().multiplyScalar(ancho / 2), u = s.multiplyScalar(ancho / 2), esq = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => l.clone().multiplyScalar(i).add(u.clone().multiplyScalar(j)));
      esq.forEach((e, k) => { o.barra("metal:hilo", a.clone().add(e), b.clone().add(e), 0.045, color); const f = esq[(k + 1) % 4]; for (let i = 0; i < n; i++) o.barra("metal:hilo", a.clone().lerp(b, i / n).add(e), a.clone().lerp(b, (i + 1) / n).add(f), 0.025, color); }); };
    const edificios = (o, r0, r1, n, alto, desde = -44, cx = 0) => { const az = azarDe(17); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i + az() * 0.6 - n / 2) / n * 5.4, r = r0 + az() * (r1 - r0), w = 5 + az() * 5, h = alto * (0.35 + az() * az() * 1.5), x = cx + Math.cos(a) * r, z = Math.sin(a) * r, ry = Math.atan2(-x, -z), c = [0x59627c, 0x7a5f58, 0x4d5f70, 0x81786a, 0x5d5674][i % 5]; o.caja("fachada", x, (desde + h) / 2, z, w, h - desde, w * 0.8, c, ry); if (az() < 0.5) o.caja("fachada", x, h + 1.2, z, w * 0.6, 2.4 + az() * 4, w * 0.5, c, ry); o.caja("concreto", x, h + 0.1, z, w + 0.3, 0.3, w * 0.8 + 0.3, 0x4a4d58, ry); } };
    const bocina = (o, x, z, ry, n) => o.en(x, 0, z, ry, () => { for (let i = 0; i < n; i++) { const y = 0.9 + i * 1.75; o.caja("pintura", 0, y, 0, 1.6, 1.68, 1.3, 0x191a22); for (const [dy, r] of [[-0.32, 0.5], [0.48, 0.26]]) { o.cil("metal", 0, y + dy, 0.66, r, 0.08, 0x3b3f4e, 0, Math.PI / 2); o.cono("pintura:brilla", 0, y + dy, 0.66, r * 0.75, 0.16, 0x0c0d12, 20, 0, -Math.PI / 2); } } });
    const planta = (o, x, z, s, c = 0x2f8a46) => { o.cil("concreto", x, 0.35 * s, z, 0.42 * s, 0.7 * s, 0x8d8a92, 0, 0, 0, 1.25); for (let i = 0; i < 12; i++) { const a = i * 2.4, i2 = 0.5 + (i % 4) * 0.22; o.cono("tela:pasa", x + Math.cos(a) * 0.35 * s, (0.95 + i2 * 0.4) * s, z + Math.sin(a) * 0.35 * s, 0.13 * s, 1.3 * s, i % 2 ? c : 0x3fa058, 5, -a, 0, -i2); } };

    // ---------- Los lugares ----------
    // Todo va al fondo y a los lados: el frente (z > 4) queda libre para la cámara. `suelo`: acabado del piso y su color.
    const LUGARES = {
      azotea: { suelo: ["losa", 0x6d6f7c], pulido: 0.5, mojado: 0.6, pista: 0.7, sinPiso: true, arma({ o, contactos, cal }) {
        const s = new T.Shape(); s.moveTo(-13.4, -30); s.lineTo(13.4, -30); s.lineTo(13.4, 11.4); s.lineTo(3.8, 11.4); s.lineTo(3.8, 12.8); s.lineTo(-3.8, 12.8); s.lineTo(-3.8, 11.4); s.lineTo(-13.4, 11.4); s.lineTo(-13.4, -30); pisar(new T.ShapeGeometry(s));
        edificios(o, 44, 96, 60, 17); o.caja("concreto", 0, -3.2, -11.6, 27, 6, 0.4, 0x6a6876);
        balaustre(o, V3(-13, 0, -11), V3(-3.4, 0, -11), 0x8f8c9c); balaustre(o, V3(3.4, 0, -11), V3(13, 0, -11), 0x8f8c9c); for (const s of [-1, 1]) balaustre(o, V3(s * 13, 0, -11), V3(s * 13, 0, 5), 0x8f8c9c);
        balaustre(o, V3(-3.4, 0, -12.4), V3(3.4, 0, -12.4), 0x8f8c9c);
        for (const s of [-1, 1]) { bocina(o, s * 10.6, -8.8, -s * 0.55, 3); bocina(o, s * 8.5, -9.7, -s * 0.3, 2); contactos.push([s * 10.6, -8.8, 3.4, 3], [s * 8.5, -9.7, 3.2, 2.8]); planta(o, s * 5.4, -10, 1.2); planta(o, s * 11.8, -3, 1.3); contactos.push([s * 5.4, -10, 2, 2], [s * 11.8, -3, 2.2, 2.2]);
          armazon(o, V3(s * 11.6, 0, -6.2), V3(s * 11.6, 8.4, -6.2)); armazon(o, V3(s * 11.6, 0, 3), V3(s * 11.6, 8.4, 3)); armazon(o, V3(s * 11.6, 8.4, -6.2), V3(s * 11.6, 8.4, 3)); armazon(o, V3(0, 8.4, -6.2), V3(s * 11.6, 8.4, -6.2));
          // Neones sobre el muro bajo y el sillón.
          o.caja("ladrillo", s * 12.6, 1.4, -8.2, 0.4, 2.8, 5, 0x5a5568); [[2.1, 0xff3fae], [2.5, 0x37e6ff]].forEach(([y, c]) => { const w = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 5, 8), foco(c, 5)); w.rotation.x = Math.PI / 2; w.position.set(s * 12.36, y, -8.2); grupo.add(w); });
          o.caja("tela", s * 2.2, 0.4, -11.4, 2.9, 0.8, 1, 0x6b2f5c); o.caja("tela", s * 2.2, 1, -11.85, 2.9, 0.9, 0.3, 0x7c386b); contactos.push([s * 2.2, -11.2, 4, 2]);
          haz(s * 10, 8.1, -6, s * 3, 0, -1, 1.9, s > 0 ? 0x4fe3ff : 0xff5ac0, 0.34 * cal, 0.16); punto(s * 11, 3, -8, s > 0 ? 0x35d8ff : 0xff3fae, 1.5, 14); }
        const neon = new T.Mesh(new T.BoxGeometry(6.8, 0.09, 0.09), foco(0x37e6ff, 4)); neon.position.set(0, 1.32, -12.2); grupo.add(neon);
        // Bola de espejos y sus destellos.
        const bola = new T.Mesh(new T.IcosahedronGeometry(0.72, 4), new T.MeshStandardMaterial({ color: lin(0xdfe6f2), roughness: 0.12, metalness: 1, flatShading: true, envMapIntensity: 2.2 })); bola.position.set(0, 7.3, -6.2); grupo.add(bola); o.barra("metal", V3(0, 7.9, -6.2), V3(0, 8.4, -6.2), 0.04, 0x9aa0b0); if (!quieto) animan.push(t => { bola.rotation.y = t * 0.5; });
        const l = []; serie(o, V3(-11.6, 8.2, 3), V3(0, 8.1, -6.2), 16, 1.2, FIESTA, l); serie(o, V3(11.6, 8.2, 3), V3(0, 8.1, -6.2), 16, 1.2, FIESTA, l); serie(o, V3(-11.6, 8, -6.2), V3(11.6, 8, -6.2), 22, 1.5, CALIDOS, l); focos(l, 0.1, 4 * cal, 4);
      } },
      barco: { suelo: ["tablas:brilla", 0x9a5b32], pulido: 0.3, mojado: 0.45, sinPiso: true, arma({ o, contactos, cal, cie, h }) {
        // Cubierta con forma de barco, borda y mar.
        const s = new T.Shape(); s.moveTo(-8.6, -24); s.lineTo(8.6, -24); s.lineTo(8.6, 6); s.quadraticCurveTo(7.5, 15.5, 0, 21); s.quadraticCurveTo(-7.5, 15.5, -8.6, 6); s.lineTo(-8.6, -24); pisar(new T.ShapeGeometry(s, 16));
        const mar = agua(new T.PlaneGeometry(230, 230, 90, 90).rotateX(-Math.PI / 2), -4.2, 0x04364f, 0x1b7f96, 0.55, 0, cie, h);
        if (!quieto) animan.push(t => { const a = Math.sin(t * 0.6) * 0.016; mar.rotation.z = a; mar.position.y = -4.2 + Math.sin(t * 0.8) * 0.18; });
        for (const k of [-1, 1]) { o.caja("tablas:brilla", k * 8.7, 0.45, -9, 0.35, 1.1, 30, 0x6b3a1f); o.caja("pintura:brilla", k * 8.7, 1.62, -9, 0.5, 0.16, 30, 0x7d4524); for (let z = -23; z < 6; z += 1.1) o.cil("pintura:brilla", k * 8.7, 1.25, z, 0.09, 0.7, 0x8a4e2a, 0, 0, 0, 0.7);
          o.caja("tablas", k * 8.9, -2.4, -9, 0.5, 4.8, 30, 0x4a2816); o.caja("pintura", k * 9, -0.6, -9, 0.42, 0.35, 30, 0xc79a3a);
          // Cañones, barriles y cuerdas enrolladas.
          for (const z of [-5.5, -10, -14.5]) { o.en(k * 7.2, 0, z, k * Math.PI / 2, () => { o.caja("tablas", 0, 0.35, 0, 0.9, 0.35, 1.2, 0x5a3018); o.cil("metal", 0, 0.75, 0.35, 0.26, 1.9, 0x2b2d35, 0, Math.PI / 2, 0, 0.72); for (const x of [-0.45, 0.45]) o.cil("tablas", x, 0.22, 0.3, 0.24, 0.14, 0x3a2012, 0, 0, Math.PI / 2); }); contactos.push([k * 7.2, z, 3, 2.4]); }
          for (const [x, z] of [[6.9, -7.7], [7.5, -8.2], [7, -12.2]]) { o.cil("tablas", k * x, 0.6, z, 0.46, 1.2, 0x7a4726, 0, 0, 0, 0.92); for (const y of [0.25, 0.95]) o.cil("metal", k * x, y, z, 0.475, 0.09, 0x3a3d46); contactos.push([k * x, z, 1.8, 1.8]); }
          for (let i = 0; i < 4; i++) o.geo("tela", plantilla("aro", () => new T.TorusGeometry(1, 0.16, 8, 26)), k * 6.6, 0.08 + i * 0.12, -3.4, 0.5 - i * 0.03, 0.5 - i * 0.03, 0.5, 0xcbb083, 0, Math.PI / 2);
          // Escalas de cuerda.
          for (const z of [-7, -16]) for (let i = 0; i < 4; i++) { const a = V3(k * 8.7, 1.6, z - 1.2 + i * 0.8), b = V3(k * 0.7, 13.6, z + 0.1 * i); o.barra("tela", a, b, 0.045, 0x5c4227); if (i) for (let j = 1; j < 12; j++) { const w = j / 13, p = V3(k * 8.7, 1.6, z - 2 + i * 0.8).lerp(V3(k * 0.7, 13.6, z + 0.1 * i - 0.1), w), q = a.clone().lerp(b, w); o.barra("tela", p, q, 0.03, 0x5c4227); } } }
        for (const [z, H] of [[-7, 19], [-16, 22]]) { o.cil("tablas:brilla", 0, H / 2, z, 0.42, H, 0x7a4524, 0, 0, 0, 0.6); o.cil("pintura:brilla", 0, 0.3, z, 0.75, 0.6, 0x5a3018); contactos.push([0, z, 3.4, 3.4]);
          for (const [y, w, al] of [[6.4, 8.4, 0], [11.6, 7, 4.6], [16, 5.4, 3.8]]) { o.cil("tronco:brilla", 0, y, z + 0.55, 0.17, w * 2, 0x6b3b1e, 0, 0, Math.PI / 2); if (al) { const v = manto("concreto:pasa doble", 26, 14, (u, q) => V3((u - 0.5) * 2 * (w + (1 - q) * 1.1), y - al * (1 - q) - 0.15 + Math.sin(u * Math.PI) * (1 - q) * 0.5, z + 0.7 + Math.sin(u * Math.PI) * Math.sin(q * Math.PI * 0.9 + 0.2) * 1.9), 0xe0d2b4); if (!quieto) animan.push(t => { v.scale.z = 1; v.position.z = Math.sin(t * 1.1 + z) * 0.12; }); } } }
        // Castillo de popa con su timón y sus faroles.
        o.caja("tablas:brilla", 0, 1.3, -22, 17, 2.6, 5, 0x7a4524); for (const k of [-1, 1]) { o.caja("tablas:brilla", k * 5.6, 0.9, -19, 2.6, 0.3, 2.2, 0x8a5230, 0, 0.62); } balaustre(o, V3(-8.4, 2.6, -19.6), V3(-4.2, 2.6, -19.6), 0x7d4524);
        for (let i = 0; i < 9; i++) { const x = -8 + i * 2; if (Math.abs(x) > 3.9) o.cil("pintura:brilla", x, 3.2, -19.6, 0.1, 1.1, 0x8a4e2a); } o.caja("pintura:brilla", 0, 3.75, -19.6, 17, 0.16, 0.4, 0x7d4524);
        const l = []; for (const x of [-8.2, 8.2, -3.2, 3.2]) { o.caja("metal", x, 4.7, -19.6, 0.5, 0.08, 0.5, 0x3a3020); o.cil("metal", x, 4.1, -19.6, 0.05, 0.7, 0x3a3020); l.push([x, 4.45, -19.6, 0xffb765]); } focos(l, 0.2, 3.6 * cal); punto(0, 4.6, -17, 0xffa850, 1.4 * cal, 16);
        // Islas.
        for (const [x, z, r] of [[-46, -52, 12], [52, -44, 9], [30, -78, 15]]) { o.bola("tierra", x, -4.8, z, r, 2.4, r * 0.6, 0xd8c08a); for (let i = 0; i < 7; i++) o.en(x + (i - 3) * r * 0.2, -2.8, z + Math.sin(i * 3) * 2, i, () => palma(o, 0, 0, 5 + (i % 3), i)); }
      } },
      alberca: { suelo: ["losa", 0x8a8784], pulido: 0.3, mojado: 0.7, sinPiso: true, arma({ o, contactos, cal, cie, h }) {
        const X = 7.6, z0 = -17, z1 = -7.4, zc = (z0 + z1) / 2, an = z1 - z0;
        const s = new T.Shape(); s.moveTo(-60, -60); s.lineTo(60, -60); s.lineTo(60, 60); s.lineTo(-60, 60); s.lineTo(-60, -60); const p = new T.Path(); p.moveTo(-X, -z0); p.lineTo(-X, -z1); p.lineTo(X, -z1); p.lineTo(X, -z0); p.lineTo(-X, -z0); s.holes.push(p); pisar(new T.ShapeGeometry(s));
        // Vaso de azulejo, orilla blanca, agua con luz por dentro y cáusticas alrededor.
        o.caja("azulejo", 0, -1.7, zc, X * 2, 0.1, an, 0x43c3d6); for (const k of [-1, 1]) { o.caja("azulejo", k * X, -0.85, zc, 0.1, 1.7, an, 0x37b2cc); o.caja("azulejo", 0, -0.85, k > 0 ? z1 : z0, X * 2, 1.7, 0.1, 0x37b2cc); o.caja("pintura:brilla", k * (X + 0.22), 0.07, zc, 0.5, 0.18, an + 0.9, 0xeef2f4); o.caja("pintura:brilla", 0, 0.07, k > 0 ? z1 + 0.22 : z0 - 0.22, X * 2 + 0.9, 0.18, 0.5, 0xeef2f4); }
        agua(new T.PlaneGeometry(X * 2, an, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, zc), -0.16, 0x0b7f9c, 0x3fe0ee, 0, 0.45 * cal, cie, h); U.uCaus.value.set(0, zc, X, 0.5 * cal); punto(0, 0.8, zc, 0x49e6f5, 1.6 * cal, 15);
        for (const k of [-1, 1]) for (const d of [0, 0.75]) { o.geo("metal", plantilla("arco", () => new T.TorusGeometry(1, 0.075, 8, 20, Math.PI)), k * (X + 0.1), 0.1, z1 - 2 - d, 0.72, 1, 0.72, 0xdfe6ee, 0); }
        // Camastros con sombrilla, palmeras, muro con enredadera y faroles.
        for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -15.4 + i * 4.3, x = k * (10.9 + i * 0.35); o.en(x, 0, z, -k * 1.2, () => { o.caja("tablas", 0, 0.32, 0.2, 1.1, 0.12, 2.5, 0x7a4a2a); o.caja("tela", 0, 0.47, 0.2, 1, 0.18, 2.4, i % 2 ? 0xe8a63a : 0xf0ece2); o.caja("tela", 0, 0.88, -1.2, 1, 0.16, 1.1, i % 2 ? 0xe8a63a : 0xf0ece2, 0, 0.9); for (const [a, b] of [[-0.45, -0.8], [0.45, -0.8], [-0.45, 1.2], [0.45, 1.2]]) o.cil("tablas", a, 0.15, b, 0.05, 0.3, 0x5a3520); }); contactos.push([x, z, 2.8, 3.6]);
          const c = [0xe23b36, 0xf4c02c, 0x2f9ed8][i], xs = x + k * 0.2, zs = z - 1.9; o.cil("metal", xs, 1.5, zs, 0.06, 3, 0xe8ecf2); for (let j = 0; j < 8; j++) o.geo("tela:pasa doble", plantilla("gajo", () => new T.ConeGeometry(1, 1, 3, 1, true, 0, Math.PI / 4)), xs, 3.1, zs, 1.9, 0.75, 1.9, j % 2 ? 0xfaf4e6 : c, j * Math.PI / 4); contactos.push([xs, zs, 1.4, 1.4]); }
        for (const k of [-1, 1]) for (const [x, z, a] of [[9.4, -18.6, 6.4], [14, -13, 7], [14.6, -5, 6.2], [15.5, 1.5, 7]]) { palma(o, k * x, z, a, k > 0 ? 2.6 : 0.5); contactos.push([k * x, z, 2.4, 2.4]); }
        o.caja("ladrillo", 0, 1.2, -20.4, 38, 2.4, 0.5, 0x8c5a42); o.caja("concreto", 0, 2.45, -20.4, 38.3, 0.16, 0.7, 0xb0a698); for (const k of [-1, 1]) o.caja("ladrillo", k * 18.6, 1.2, -8, 0.5, 2.4, 25, 0x8c5a42);
        const az = azarDe(5); for (let i = 0; i < 90; i++) { const x = (az() - 0.5) * 36, y = 0.5 + az() * 2.1; o.bola("tierra:pasa", x, y, -19.9 + az() * 0.3, 0.5 + az() * 0.3, 0.42, 0.4, az() < 0.5 ? 0x2c6e36 : 0x3b8644); if (az() < 0.35) o.bola("pintura", x + 0.2, y + 0.3, -19.5, 0.1, 0.1, 0.1, [0xff6fa8, 0xffd23f, 0xff7a3d][i % 3]); }
        // Flotadores.
        [[-3.4, -11, 0xff5fa2], [2.8, -13.6, 0xffd23f]].forEach(([x, z, c], i) => { const w = new T.Mesh(new T.TorusGeometry(0.75, 0.28, 14, 30), mat("pintura:brilla pasa blanco" + i)); w.material.color.copy(lin(c)); w.material.vertexColors = false; w.rotation.x = Math.PI / 2; w.position.set(x, -0.02, z); grupo.add(w); if (!quieto) animan.push(t => { w.position.x = x + Math.sin(t * 0.3 + i * 2) * 0.9; w.position.y = Math.sin(t * 1.3 + i) * 0.05 - 0.02; w.rotation.y = Math.sin(t * 0.9 + i) * 0.06; }); });
        edificios(o, 60, 90, 26, 8, -6);
        const l = []; for (const k of [-1, 1]) { serie(o, V3(k * 14, 6, -13), V3(0, 6.4, -18.6), 14, 1.5, CALIDOS, l); serie(o, V3(k * 14, 6, -13), V3(k * 15.5, 6, 1.5), 13, 1.4, CALIDOS, l); } focos(l, 0.12, 4.5 * cal); punto(-12, 4, -9, 0xffb45e, 1.2 * cal, 16); punto(12, 4, -9, 0xffb45e, 1.2 * cal, 16);
      } },
      campamento: { suelo: ["tierra", 0x6d5138], pulido: 0.04, mojado: 0.12, densa: 1.7, arma({ o, contactos, cal, nieva }) {
        const az = azarDe(31); for (let i = 0; i < 74; i++) { const a = -Math.PI / 2 + (az() - 0.5) * 4.6, r = 13 + Math.pow(az(), 0.8) * 30, x = Math.cos(a) * r, z = Math.sin(a) * r; pino(o, x, z, 8 + az() * 7, nieva); if (r < 24) contactos.push([x, z, 5, 5]); }
        o.caja("tierra", 0, 0.012, -14, 3.4, 0.02, 18, 0x8a6a48, 0.1);
        for (const k of [-1, 1]) o.en(k * 9.4, 0, -7.6, -k * 0.6, () => { // tiendas con luz por dentro
          for (const s of [-1, 1]) o.caja("tela:pasa doble", s * 0.98, 1.24, 0, 0.09, 3.2, 3.8, nieva ? 0xf1dfae : 0xf0c665, 0, 0, s * 0.66); o.barra("tronco", V3(0, 2.52, -2.1), V3(0, 2.52, 2.1), 0.07, 0x5a3a22); o.caja("tablas", 0, 0.05, 0, 4, 0.1, 3.9, 0x5c3a22); for (const s of [-1, 1]) o.barra("tronco", V3(s * 2, 0, 1.95), V3(0, 2.7, 1.95), 0.07, 0x5a3a22); o.caja("tela", 0, 0.25, -0.4, 1.3, 0.3, 2.4, 0xb8433a); });
        for (const k of [-1, 1]) { const p = punto(k * 9.4, 1.1, -7.6, 0xffa845, 2 * cal, 7); p.position.z += 0.4; resplandor(k * 9.2, 1.1, -6.8, 3.6, 0xffa040, 0.28 * cal); contactos.push([k * 9.4, -7.6, 6.4, 6]); }
        // Fogata grande al fondo con troncos.
        for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; o.roca("concreto", Math.cos(a) * 1, 0.15, -10 + Math.sin(a) * 1, 0.3, 0x77747a, i); } for (let i = 0; i < 4; i++) o.cil("tronco", 0, 0.3, -10, 0.11, 1.7, 0x4a2f1c, i * 0.8, 0, 1.35); fuego(0, 0.25, -10, 1.15);
        for (const [x, z, r] of [[-3, -10.6, 0.3], [3, -10.4, -0.3], [0, -12.6, 1.57]]) { o.cil("tronco", x, 0.36, z, 0.36, 2.6, 0x6b4528, r, Math.PI / 2); contactos.push([x, z, 2.6, 3]); }
        for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (az() - 0.5) * 4.8, r = 8.6 + az() * 12, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 2.4) continue; if (i % 3) { for (let j = 0; j < 6; j++) o.cono("tela:pasa", x + Math.cos(j) * 0.15, 0.35, z + Math.sin(j) * 0.15, 0.1, 0.95, nieva ? 0x9fb6a4 : 0x3f8040, 4, j, 0, 0.5 + 0.1 * j); } else o.roca("concreto", x, 0.1, z, 0.3 + az() * 0.6, nieva ? 0xc9d2de : 0x6f6d72, i); }
        const l = [], P = [[-13, -4], [-7, -12.6], [7, -12.6], [13, -4]].map(([x, z]) => V3(x, 5, z)); for (let i = 0; i < 3; i++) serie(o, P[i], P[i + 1], 9, 0.9, CALIDOS, l); P.forEach(p => o.cil("tronco", p.x, 2.5, p.z, 0.12, 5, 0x5a3a24)); focos(l, 0.16, 3.4 * cal);
        if (!nieva) { const lu = Array.from({ length: 26 }, () => [0, 0, 0, 0xd8ff7a]), w = focos(lu, 0.03, 6), m = new T.Matrix4(); animan.push(t => { if (quieto) t = 1; lu.forEach((_, i) => { const s = 0.035 * Math.max(0.05, Math.sin(t * 1.4 + i * 2.1)); w.setMatrixAt(i, m.makeScale(s, s, s).setPosition(Math.sin(i * 5.3 + t * 0.13) * 12, 0.8 + Math.sin(t * 0.4 + i) * 0.6 + (i % 4) * 0.6, -5 - (i * 1.7) % 9 + Math.cos(t * 0.2 + i))); }); w.instanceMatrix.needsUpdate = true; }); }
      } },
      feria: { suelo: ["ladrillo:brilla", 0x9a6844], pulido: 0.34, mojado: 0.75, arma({ o, contactos, cal }) {
        const l = [], C = [[0xd8322c, 0xffffff], [0x1c8f8a, 0xffe9c0], [0xf0a91f, 0xffffff], [0x3563c8, 0xffffff], [0x9b3fb5, 0xffe9c0]];
        for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const x = k * (11.6 - i * 0.7), z = 0.6 - i * 5.1, [c, c2] = C[(i + (k > 0 ? 2 : 0)) % 5]; contactos.push([x, z, 6, 6.4]);
          o.en(x, 0, z, -k * (Math.PI / 2 - 0.12), () => {
            for (let j = 0; j < 9; j++) o.caja("pintura:brilla", -2 + j * 0.5, 0.62, 1.2, 0.5, 1.24, 0.14, j % 2 ? c2 : c); o.caja("tablas:brilla", 0, 1.28, 1.15, 4.7, 0.13, 0.7, 0x8a5230);
            for (const s of [-1, 1]) { o.caja("pintura:brilla", s * 2.25, 1.8, 0, 0.16, 3.6, 2.6, c); o.cil("pintura:brilla", s * 2.25, 1.8, 1.3, 0.1, 3.6, c2); } o.caja("tablas", 0, 1.8, -1.25, 4.5, 3.6, 0.14, 0xb98a55); o.caja("tablas", 0, 3.6, 0, 4.7, 0.14, 2.8, 0x6b4528);
            for (const y of [1.8, 2.6]) { o.caja("tablas", 0, y - 0.24, -0.95, 4.2, 0.08, 0.5, 0x8a5a34); for (let j = 0; j < 8; j++) { const q = [0xff6fa8, 0xffd23f, 0x4fc3ff, 0x7be07b, 0xff8a3d][(j + i + (y > 2 ? 2 : 0)) % 5], xx = -1.8 + j * 0.51; o.bola("tela", xx, y, -0.9, 0.19, 0.21, 0.17, q); o.bola("tela", xx, y + 0.27, -0.88, 0.14, 0.13, 0.13, q); for (const s of [-1, 1]) o.bola("tela", xx + s * 0.1, y + 0.39, -0.9, 0.05, 0.06, 0.04, q); } }
            for (let j = 0; j < 9; j++) o.caja("tela:pasa doble", -2.1 + j * 0.525, 3.35, 1.95, 0.525, 0.05, 1.5, j % 2 ? c2 : c, 0, 0.42); // toldo
            o.caja("pintura:brilla", 0, 4.35, 1.25, 4.3, 1.1, 0.2, c); o.caja("pintura", 0, 4.35, 1.37, 3.8, 0.72, 0.06, 0xfff0cc); const pone = (px, py) => { const v = V3(px, py, 1.42).applyMatrix4(o.origen); l.push([v.x, v.y, v.z, 0xffc668]); }; for (let j = 0; j < 9; j++) { pone(-2 + j * 0.5, 4.82); pone(-2 + j * 0.5, 3.88); }
          });
          resplandor(x - k * 0.6, 2.4, z, 5, 0xffb060, 0.13 * cal); }
        focos(l, 0.085, 5 * cal, 3); for (const k of [-1, 1]) { punto(k * 9.4, 3, -2, 0xffb060, 1.7 * cal, 13); punto(k * 8, 3, -13, 0xffa850, 1.6 * cal, 14); }
        // Rueda de la fortuna.
        const R = 8.6, rueda = obrero(), fl = []; for (const z of [-0.6, 0.6]) { rueda.geo("metal", plantilla("rin", () => new T.TorusGeometry(1, 0.016, 8, 60)), 0, 0, z, R, R, 8, 0xd9dfe8); rueda.geo("metal", plantilla("rin", 0), 0, 0, z, R * 0.55, R * 0.55, 8, 0xd9dfe8); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; rueda.barra("metal", V3(0, 0, z), V3(Math.cos(a) * R, Math.sin(a) * R, z), 0.06, 0xc4322c); for (let j = 2; j < 9; j++) fl.push([Math.cos(a) * R * j / 9, Math.sin(a) * R * j / 9, z * 1.25, [0xffb74a, 0xff5a9a, 0x57d0ff][i % 3]]); } for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; fl.push([Math.cos(a) * (R + 0.15), Math.sin(a) * (R + 0.15), z * 1.2, i % 2 ? 0xffe0a0 : 0xff4a5a]); } }
        const gr = rueda.cerrar(), eje = new T.Group(); eje.position.set(0, R + 1.7, -27); eje.add(gr); const antes = grupo; antes.add(eje); grupo = eje; focos(fl, 0.13, 4 * cal, 4); grupo = antes;
        const cab = obrero(); cab.bola("pintura:brilla", 0, -0.9, 0, 0.75, 0.62, 0.7, 0xffffff); cab.cono("pintura:brilla", 0, -0.02, 0, 0.95, 0.5, 0xffffff, 14); const cg = cab.cerrar(), cabs = []; for (let i = 0; i < 12; i++) { const c = cg.clone(); c.children.forEach(w => { w.material = parche(w.material.clone(), "cab", { borde: 0.3 }); w.material.color.copy(lin([0xe23b36, 0xf4c02c, 0x2f9ed8, 0x3fb562][i % 4])); }); antes.add(c); cabs.push(c); }
        const gira = t => { const a0 = quieto ? 0 : t * 0.12; eje.rotation.z = a0; cabs.forEach((c, i) => { const a = i / 12 * 6.283 + a0; c.position.set(Math.cos(a) * R, R + 1.7 + Math.sin(a) * R, -27); }); }; gira(0); animan.push(gira);
        for (const k of [-1, 1]) for (const z of [-26, -28]) o.barra("metal", V3(k * 5, 0, z), V3(0, R + 1.7, z), 0.2, 0xd9dfe8);
        for (const [x, z, c] of [[-8.6, -23, 0xd8322c], [8.6, -23, 0x2f6fd0], [-17, -20, 0xf0a91f], [17, -20, 0x1c8f8a]]) { for (let j = 0; j < 12; j++) { o.geo("tela:pasa doble", plantilla("gajo2", () => new T.ConeGeometry(1, 1, 2, 1, true, 0, Math.PI / 6)), x, 4.6, z, 3.4, 2.6, 3.4, j % 2 ? 0xfff2dc : c, j * Math.PI / 6); o.geo("tela:pasa doble", plantilla("pared2", () => new T.CylinderGeometry(1, 1, 1, 2, 1, true, 0, Math.PI / 6)), x, 1.65, z, 3.1, 3.3, 3.1, j % 2 ? 0xfff2dc : c, j * Math.PI / 6); } o.cil("metal", x, 6.4, z, 0.05, 1.2, 0xffd23f); contactos.push([x, z, 9, 9]); }
        edificios(o, 70, 100, 24, 6, -4);
        const s = []; for (let i = 0; i < 4; i++) { const z = 2 - i * 5.6; for (const k of [-1, 1]) { o.cil("metal", k * 8.6, 3.4, z, 0.08, 6.8, 0x2b2d38); serie(o, V3(k * 8.6, 6.7, z), V3(0, 6.9, z - 2.8), 9, 0.9, FIESTA, s); serie(o, V3(0, 6.9, z - 2.8), V3(k * 8.6, 6.7, z - 5.6), 9, 0.9, CALIDOS, s); } } focos(s, 0.13, 4.2 * cal, 5);
      } },
      ring: { suelo: ["tela", 0xc9c0ae], pulido: 0.1, mojado: 0, techo: true, arma({ o, contactos }) {
        const L = 9.2; // lona, postes y cuerdas (sin las del frente: ahí va la cámara)
        o.caja("tela", 0, -0.75, -1, L * 2 + 1.4, 1.5, L * 2 + 1.4 + 22, 0x16233f);
        for (const [x, z, c] of [[-L, -L, 0xd8242c], [L, -L, 0x1f5fd8]]) { o.cil("metal", x, 1.5, z, 0.2, 3, 0x2b2f3c); o.caja("tela", x * 0.975, 1.55, z * 0.975, 0.66, 2.3, 0.66, c, Math.PI / 4); contactos.push([x, z, 2.2, 2.2]); }
        for (const y of [0.85, 1.6, 2.35]) { for (const k of [-1, 1]) { const c = k < 0 ? 0xe02a30 : 0x2668e8; o.barra("pintura:brilla", V3(k * L, y, -L), V3(0, y - 0.04, -L), 0.085, c); o.barra("pintura:brilla", V3(k * L, y, -L), V3(k * L, y, 4.5), 0.085, c); } }
        for (const k of [-1, 1]) { o.cil("metal", k * L, 1.5, 4.5, 0.2, 3, 0x2b2f3c); o.caja("tela", k * L * 0.98, 1.55, 4.4, 0.6, 2.3, 0.6, 0xf1efe8, Math.PI / 4); }
        // Gradería con público: cuerpos y cabezas que brincan.
        const pub = [], col = [0xe0483e, 0x3d78d8, 0xf0b52e, 0x46b06a, 0xe8e4da, 0x8a4fc0], az = azarDe(8); for (let f = 0; f < 9; f++) { const r = 15 + f * 1.55, y = -1.5 + f * 1.02, n = Math.round(r * 2.5); for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + (i - 9.5) / 20 * 4.5; o.caja("concreto", Math.cos(a) * r, y - 0.55, Math.sin(a) * r, r * 0.232, 1.1, 1.6, 0x353a48, -a - Math.PI / 2); } for (let i = 0; i < n; i++) { if (az() < 0.18) continue; const a = -Math.PI / 2 + (i - (n - 1) / 2) / n * 4.4; pub.push([Math.cos(a) * r, y, Math.sin(a) * r, -a - Math.PI / 2, col[az() * 6 | 0], az() * 6.28]); } }
        const cu = new T.InstancedMesh(new T.BoxGeometry(0.62, 0.9, 0.42), new T.MeshStandardMaterial({ roughness: 0.7 }), pub.length), ca = new T.InstancedMesh(new T.CylinderGeometry(0.23, 0.23, 0.42, 12), new T.MeshStandardMaterial({ roughness: 0.5 }), pub.length), m = new T.Matrix4(), q = new T.Quaternion(), uno = V3(1, 1, 1), eje = V3(0, 1, 0), tono = [0xf2c230, 0xe0b088, 0xa8704a, 0x6d4530];
        const mueve = t => { pub.forEach((p, i) => { const b = Math.max(0, Math.sin(t * 5 + p[5])) * 0.16 * (i % 3 ? 0.4 : 1); q.setFromAxisAngle(eje, p[3]); cu.setMatrixAt(i, m.compose(V3(p[0], p[1] + 0.45 + b, p[2]), q, uno)); ca.setMatrixAt(i, m.compose(V3(p[0], p[1] + 1.14 + b, p[2]), q, uno)); }); cu.instanceMatrix.needsUpdate = ca.instanceMatrix.needsUpdate = true; }; pub.forEach((p, i) => { cu.setColorAt(i, lin(p[4])); ca.setColorAt(i, lin(tono[i % 4])); }); cu.frustumCulled = ca.frustumCulled = false; grupo.add(cu, ca); mueve(0); let par = 0; if (!quieto) animan.push(t => { if (par++ % 2) mueve(t); });
        cuarto(o, 34, 17, 0x11141f);
        for (const z of [-7, 1]) armazon(o, V3(-12, 11, z), V3(12, 11, z), 0.7, 0x6d7486); for (const x of [-9, 9]) armazon(o, V3(x, 11, -7), V3(x, 11, 1), 0.7, 0x6d7486);
        const f = []; for (const [x, z] of [[-9, -7], [-3, -7], [3, -7], [9, -7], [-9, 1], [9, 1]]) { o.cil("metal", x, 10.4, z, 0.34, 0.7, 0x24262f); f.push([x, 10.02, z, 0xfff2d8]); haz(x, 10, z, x * 0.35, 0, z * 0.3 - 1, 2.6, 0xfff0d2, 0.22, 0.03); } focos(f, 0.28, 7);
        for (const k of [-1, 0, 1]) { const p = new T.Mesh(new T.PlaneGeometry(6, 2.5), foco(k ? (k < 0 ? 0xe0303a : 0x2f6cf0) : 0xffc62e, 1.5)); p.position.set(k * 14, 11, -24 + Math.abs(k) * 4); p.rotation.y = -k * 0.6; grupo.add(p); } punto(0, 8.5, 0, 0xfff0d8, 1.5, 26); punto(-9, 3, -9, 0xff3038, 1.2, 12); punto(9, 3, -9, 0x2f6cff, 1.4, 12);
      } },
      teatro: { suelo: ["tablas:brilla", 0x8f5530], pulido: 0.3, mojado: 0, techo: true, arma({ o }) {
        const pliegue = (x0, x1, y0, y1, z, n, hondo, c, ry = 0, ata = 0) => { const w = manto("tela:pasa doble", n * 8, 12, (u, v) => { const k = ata ? 1 - ata * Math.exp(-Math.pow((v - 0.32) * 4.2, 2)) : 1, x = x0 + (x1 - x0) * u * k; return V3(x, y0 + (y1 - y0) * v, z + Math.sin(u * n * 6.283) * hondo * (0.7 + 0.3 * (1 - v)) + Math.sin(u * n * 2.1) * hondo * 0.5); }, c); w.rotation.y = ry; return w; };
        // Telón de estrellas, piernas de terciopelo, caídas y arco dorado.
        const st = []; o.caja("ladrillo", 0, 6, -11.4, 34, 13, 0.3, 0x18254f); const az = azarDe(3); for (let i = 0; i < 80; i++) st.push([(az() - 0.5) * 26, 1.5 + az() * 9.5, -11.15, i % 5 ? 0xfff0c0 : 0x9fc6ff]); focos(st, 0.05, 4, 5);
        for (const k of [-1, 1]) { pliegue(k * 13.6, k * 6.6, 0, 11.4, -9.4, 7, 0.3, 0xa8121c, 0, 0.5); pliegue(k * 15, k * 9.8, 0, 11.4, -5.4, 6, 0.32, 0xc01722, 0, 0.45); pliegue(k * 17, k * 12, 0, 11.4, -0.5, 6, 0.3, 0xa8121c); }
        for (let i = 0; i < 5; i++) { const xc = -10.4 + i * 5.2; manto("tela:pasa doble", 26, 9, (u, v) => V3(xc + (u - 0.5) * 5.6, 11.2 - (1 - v) * (0.9 + 2 * Math.sin(u * Math.PI)), -5 + Math.sin(v * 14) * 0.18 + Math.sin(u * Math.PI) * 0.7), 0xc8182a); }
        for (const k of [-1, 1]) { for (let i = 0; i < 6; i++) o.caja("pintura:brilla", k * 15.2, 1 + i * 2, 2.4, 1.6, 1.8, 1.2, i % 2 ? 0xd9a53a : 0xc48f2c); o.cil("pintura:brilla", k * 14.2, 6, 2.6, 0.32, 12, 0xe8b748); }
        o.caja("pintura:brilla hilo", 0, 12.6, -4.6, 34, 1.7, 1.2, 0xcf9a34); o.caja("pintura:brilla hilo", 0, 11.7, -4.3, 34, 0.28, 1.4, 0xf0c25a); for (let i = 0; i < 15; i++) o.bola("pintura:brilla", -14 + i * 2, 12.6, -3.95, 0.5, 0.5, 0.28, i % 2 ? 0xf0c25a : 0xb9851f);
        // Candilejas al fondo y a los lados, reflectores y sus haces.
        const l = []; for (let i = 0; i < 15; i++) { const x = -8.4 + i * 1.2; l.push([x, 0.3, -8.4, 0xffc772]); o.caja("metal", x, 0.1, -8.4, 0.5, 0.2, 0.4, 0x6b5426); } focos(l, 0.14, 4.6);
        haz(-9, 12, 1, -2.4, 0, -1.5, 2.8, 0xffe2ae, 0.42, 0.05); haz(9, 12, 1, 2.4, 0, -1.5, 2.8, 0xffe2ae, 0.42, 0.05); haz(0, 12.5, -3, 0, 0, -2, 3.2, 0xfff0d8, 0.26);
        punto(0, 2, -7.5, 0xffb65a, 1.1, 14); punto(-10, 7, -2, 0xff9a6a, 1.2, 16); punto(10, 7, -2, 0xff9a6a, 1.2, 16); cuarto(o, 40, 16, 0x190c12);
      } },
      concurso: { suelo: ["placa:brilla", 0x2c3f8a], pulido: 0.55, mojado: 0, techo: true, arma({ o }) {
        const l = [], tiras = []; for (let i = 0; i < 17; i++) { // muro curvo de paneles con luces
          const a = -Math.PI / 2 + (i - 8) * 0.262, r = 13.2, x = Math.cos(a) * r, z = Math.sin(a) * r, ry = -a - Math.PI / 2; o.en(x, 0, z, ry, () => {
            o.caja("pintura:brilla", 0, 4.3, -0.3, 3.5, 8.6, 0.3, i % 2 ? 0x3a2788 : 0x2b2478); if (i % 2 === 0) { o.caja("pintura:brilla", 0, 4.3, 0.1, 0.7, 8.6, 0.6, 0x2f4fc4); o.caja("pintura:brilla", 0, 0.4, 0.3, 1.1, 0.8, 1, 0x26409f); }
            o.caja("pintura:brilla", 0, 9, 0, 3.7, 1.3, 0.7, 0x6b35b8); for (let j = 0; j < 4; j++) { const v = V3(-1.35 + j * 0.9, 9, 0.42).applyMatrix4(o.origen); l.push([v.x, v.y, v.z, 0xffd27a]); }
            if (i % 2) for (const [y, w, c, k] of [[1.6, 2.4, 0xb04dff, 2.2], [3, 1.6, 0xff4fc8, 1.8], [4.6, 2.5, 0x45d4ff, 3], [6.3, 2, 0xb04dff, 2.2], [7.4, 1.3, 0x45d4ff, 2]]) { const m = foco(c, k).clone(), p = new T.Mesh(new T.BoxGeometry(w, 0.42, 0.1), m), v = V3(((i * 7 + y * 3) % 3 - 1) * 0.3, y, 0).applyMatrix4(o.origen); p.position.copy(v); p.rotation.y = ry; grupo.add(p); tiras.push([m, m.color.clone(), i + y]); } else { const p = new T.Mesh(new T.BoxGeometry(0.22, 6.4, 0.08), foco(0x5fe0ff, 3.2)), v = V3(0, 4.4, 0.44).applyMatrix4(o.origen); p.position.copy(v); p.rotation.y = ry; grupo.add(p); }
          }); }
        focos(l, 0.17, 4.4, 4); if (!quieto) animan.push(t => tiras.forEach(([m, c, f]) => m.color.copy(c).multiplyScalar(0.55 + 0.45 * Math.sin(t * 2.4 - f * 0.9))));
        for (const r of [8.4, 9.1]) { const w = new T.Mesh(new T.TorusGeometry(r, 0.05, 8, 120), foco(r > 9 ? 0x45d4ff : 0xb04dff, 3)); w.rotation.x = Math.PI / 2; w.position.y = 0.05; grupo.add(w); }
        armazon(o, V3(-11, 10.8, -3), V3(11, 10.8, -3), 0.7); armazon(o, V3(-7, 10.8, -3), V3(-3, 10.8, -12), 0.6); armazon(o, V3(7, 10.8, -3), V3(3, 10.8, -12), 0.6);
        [-9, -5, 5, 9].forEach((x, i) => { o.cil("metal", x, 10.2, -3, 0.34, 0.7, 0x20222e); haz(x, 10, -3, x * 0.3, 0, -1, 2.2, i % 2 ? 0x8fd8ff : 0xd8a0ff, 0.42, 0.2); }); focos([-9, -5, 5, 9].map(x => [x, 9.8, -3, 0xe8f4ff]), 0.26, 7);
        punto(-9, 4, -8, 0x9a3dff, 2.2, 17); punto(9, 4, -8, 0x2fb8ff, 2.2, 17); punto(0, 8, 0, 0xdfe6ff, 0.9, 24); cuarto(o, 40, 16, 0x0b0d22);
      } },
      cabana: { suelo: ["tablas:brilla", 0x7c4524], pulido: 0.24, mojado: 0, techo: true, arma({ o, contactos }) {
        const W = 12.4, Z = -10; // paredes de tronco con ventana al bosque nevado
        for (const k of [-1, 1]) { o.caja("tronco:brilla", k * (W / 2 + 2.1), 3.8, Z, W - 4.2, 7.6, 0.5, 0x8a4e28); o.caja("tronco:brilla", k * (W + 0.1), 3.8, -2, 0.5, 7.6, 17, 0x7d4524); } o.caja("tronco:brilla", 0, 0.95, Z, 8.6, 1.9, 0.5, 0x8a4e28); o.caja("tronco:brilla", 0, 6.65, Z, 8.6, 1.9, 0.5, 0x8a4e28);
        for (const x of [-4.2, -1.4, 1.4, 4.2]) o.caja("tablas:brilla", x, 3.8, Z + 0.1, 0.26, 4, 0.5, 0x5c3018); for (const y of [1.9, 3.8, 5.7]) o.caja("tablas:brilla", 0, y, Z + 0.1, 8.6, 0.22, 0.5, 0x5c3018);
        const az = azarDe(21); o.caja("nieve", 0, -0.1, -24, 60, 0.2, 26, 0xdfe9fb); for (let i = 0; i < 20; i++) pino(o, (az() - 0.5) * 34, -14 - az() * 16, 6 + az() * 5, true);
        const nv = new T.Mesh(new T.PlaneGeometry(90, 40), new T.MeshBasicMaterial({ color: lin(0x32518c), fog: false })); nv.position.set(0, 12, -36); grupo.add(nv); const vi = new T.Mesh(new T.PlaneGeometry(8.6, 4), new T.MeshBasicMaterial({ color: lin(0x101f4a), transparent: true, opacity: 0.55, depthWrite: false })); vi.position.set(0, 3.8, Z - 0.1); grupo.add(vi); // vidrio de noche
        for (let i = 0; i < 6; i++) o.caja("tablas:hilo", 0, 7.6, -9 + i * 2.7, W * 2, 0.55, 0.42, 0x5c3018); o.caja("tablas:hilo", 0, 8.1, -2, W * 2, 0.2, 17, 0x4a2814);
        // Chimenea de piedra.
        o.en(-10.2, 0, -7.9, 0.72, () => { const pz = (x, y, w, h, d = 1.6) => { for (let i = 0; i < Math.ceil(w / 0.6); i++) for (let j = 0; j < Math.ceil(h / 0.42); j++) o.caja("concreto", x - w / 2 + 0.3 + i * 0.6 + (j % 2 ? 0.08 : -0.08), y + 0.21 + j * 0.42, 0, 0.57, 0.39, d + ((i * 7 + j * 3) % 4) * 0.05, [0x8a8580, 0x9c8f7e, 0x74716f, 0xa79a86][(i * 5 + j * 3) % 4]); }; pz(-1.5, 0, 0.9, 2.5); pz(1.5, 0, 0.9, 2.5); pz(0, 2.4, 3.9, 0.6); pz(0, 3.3, 2.7, 4.6, 1.1); o.caja("tablas:brilla", 0, 3.18, 0.2, 4.6, 0.26, 2.2, 0x6b3b1e); o.caja("ladrillo", 0, 1.2, -0.6, 2.4, 2.4, 0.2, 0x2a1512); o.caja("concreto", 0, 0.08, 0.9, 4.2, 0.18, 1.8, 0x77726d); for (let i = 0; i < 3; i++) o.cil("tronco", 0, 0.34 + (i === 2 ? 0.2 : 0), -0.05 + (i - 1) * 0.24, 0.13, 1.5, 0x4a2c18, 0, 0, Math.PI / 2);
          for (let i = 0; i < 4; i++) { const x = -1.6 + i * 1.07; o.caja("tela", x, 2.62, 1.36, 0.32, 0.7, 0.16, i % 2 ? 0x2c7a3f : 0xc4242c); o.caja("tela", x + 0.12, 2.24, 1.36, 0.5, 0.24, 0.16, i % 2 ? 0x2c7a3f : 0xc4242c); o.caja("tela", x, 2.98, 1.36, 0.38, 0.16, 0.2, 0xf7f2e8); } });
        fuego(-9.95, 0.4, -7.7, 0.95); contactos.push([-10.2, -7.9, 6.4, 5]);
        // Árbol, regalos, sillón y tapete.
        const ax = 9.2, azz = -7.2, l = []; o.cil("tronco", ax, 0.4, azz, 0.25, 0.8, 0x5a3820); for (let i = 0; i < 6; i++) { const r = 2.3 - i * 0.36, y = 1.4 + i * 0.86; for (let j = 0; j < 13; j++) { const a = j / 13 * 6.283 + i * 0.4; o.cono("tierra:pasa", ax + Math.cos(a) * r * 0.55, y, azz + Math.sin(a) * r * 0.55, 0.36, r * 0.95, j % 2 ? 0x1f5c30 : 0x2b7340, 6, -a, 0, -1.95); if (j % 2) l.push([ax + Math.cos(a) * r, y - 0.28, azz + Math.sin(a) * r, FIESTA[(i + j) % 5]]); else o.bola("pintura:brilla", ax + Math.cos(a) * r * 0.95, y - 0.4, azz + Math.sin(a) * r * 0.95, 0.15, 0.15, 0.15, [0xd8242c, 0xf0b52e, 0x2f6fe0][(i + j) % 3]); } }
        focos(l, 0.09, 4.4, 3); focos([[ax, 6.75, azz, 0xffe08a]], 0.26, 6); resplandor(ax, 6.75, azz, 3, 0xffd070, 0.5); contactos.push([ax, azz, 6, 6]);
        [[7.2, -5, 0xc4242c, 0xf4c84a], [8.4, -4.4, 0x2c7a3f, 0xf7f2e8], [10.6, -4.8, 0xf7f2e8, 0xc4242c], [6.6, -6.4, 0x2f6fe0, 0xf4c84a]].forEach(([x, z, c, d], i) => { const s = 0.8 + (i % 2) * 0.3; o.caja("pintura:brilla", x, s / 2, z, s, s, s, c, i * 0.5); o.caja("pintura:brilla", x, s / 2, z, s * 1.02, s * 1.02, s * 0.2, d, i * 0.5); o.caja("pintura:brilla", x, s / 2, z, s * 0.2, s * 1.02, s * 1.02, d, i * 0.5); contactos.push([x, z, s * 2, s * 2]); });
        o.cil("tela", 0, 0.012, -0.5, 6.6, 0.02, 0x8e1f28); o.cil("tela", 0, 0.018, -0.5, 6, 0.02, 0xd9c49a); o.cil("tela", 0, 0.024, -0.5, 5.6, 0.02, 0x7a1a24);
        const s = []; for (let i = 0; i < 4; i++) serie(o, V3(-12, 7.2, -9 + i * 2.7), V3(12, 7.2, -9 + i * 2.7), 26, 0.7, FIESTA, s); focos(s, 0.1, 4, 4); punto(8, 4, -4, 0xffc27a, 1.1, 14); punto(0, 6, 1, 0xffc890, 0.9, 20);
      } },
      playa: { suelo: ["nieve", 0xe6c88c], pulido: 0.03, mojado: 0.1, sinPiso: true, densa: 0.8, arma({ o, contactos, cal, cie, h }) {
        // Arena con orilla curva, rampa mojada y mar con espuma.
        const s = new T.Shape(), orilla = x => 9.6 + Math.sin(x * 0.13) * 1.6 + Math.sin(x * 0.31 + 1) * 0.5; s.moveTo(-70, -60); s.lineTo(70, -60); for (let x = 70; x >= -70; x -= 1.4) s.lineTo(x, orilla(x)); s.lineTo(-70, -60); pisar(new T.ShapeGeometry(s));
        manto("nieve", 100, 6, (u, v) => { const x = -70 + u * 140, k = 1 - v; return V3(x, -k * k * 1.6, -orilla(x) - k * 9); }, 0xc9a56c, false);
        const mar = agua(new T.PlaneGeometry(300, 170, 110, 70).rotateX(-Math.PI / 2).translate(0, 0, -92), -0.55, 0x07607e, 0x35c4c4, 0.3, 0, cie, h); if (!quieto) animan.push(t => { mar.position.y = -0.55 + Math.sin(t * 0.5) * 0.12; });
        for (const k of [-1, 1]) for (const [x, z, a, g] of [[11, -6.6, 7, 0.6], [13.6, -3.4, 6, 0.2], [15.6, -7.6, 8, 0.9], [17, 0.5, 6.6, 0], [22, -5, 7.6, 0.4]]) { palma(o, k * x, z, a, k > 0 ? 3.1 - g : g); contactos.push([k * x, z, 2.4, 2.4]); }
        // Sombrillas con toalla, tablas de surf, puesto de salvavidas y muelle con lancha.
        const C = [0xe23b36, 0xf4c02c, 0x2f9ed8, 0xf0689a];
        for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { const x = k * (8 + i * 4.4), z = -7.4 + i * 2.6; o.cil("pintura", x, 1.45, z, 0.06, 2.9, 0xf4f0e6, 0, 0.06 * k); for (let j = 0; j < 8; j++) o.geo("tela:pasa doble", plantilla("gajo", () => new T.ConeGeometry(1, 1, 3, 1, true, 0, Math.PI / 4)), x, 3, z, 1.9, 0.8, 1.9, j % 2 ? 0xfaf4e6 : C[(i + (k > 0 ? 2 : 0)) % 4], j * Math.PI / 4); o.caja("tela", x + 0.5, 0.05, z + 1.1, 1.1, 0.06, 2.3, C[(i + 1) % 4], 0.2 * k); contactos.push([x, z, 3.6, 3.6]); }
        for (let i = 0; i < 3; i++) o.geo("pintura:brilla", plantilla("tablon", () => new T.SphereGeometry(1, 20, 12)), 6.4 + i * 0.75, 1.15, -8.1 + i * 0.1, 0.32, 1.45, 0.07, C[(i + 1) % 4], 0.1, -0.2);
        o.en(-6.8, 0, -8.6, 0.25, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) o.barra("tablas", V3(a * 1.2, 0, b), V3(a * 0.9, 2.6, b * 0.8), 0.1, 0xe8ded0); o.caja("tablas", 0, 2.65, 0, 2.5, 0.14, 2.2, 0xe8ded0); o.caja("pintura", 0, 3.35, -0.95, 2.2, 1.3, 0.1, 0xd8322c); for (const a of [-1, 1]) o.caja("pintura", a * 1.1, 3.35, 0, 0.1, 1.3, 1.9, 0xf4f0e6); o.caja("pintura", 0, 4.5, 0, 2.8, 0.14, 2.5, 0xd8322c, 0, 0.1); for (const a of [-1, 1]) o.cil("pintura", a * 1.1, 3.9, 0.9, 0.06, 1.2, 0xf4f0e6); }); contactos.push([-6.8, -8.6, 4, 4]);
        for (let i = 0; i < 16; i++) { o.caja("tablas", 0, 0.12, -9 - i * 0.92, 2.2, 0.12, 0.84, i % 2 ? 0x9a6a3e : 0x8a5c34); if (i % 3 === 0) for (const a of [-1, 1]) o.cil("tronco", a * 1.05, -0.4, -9 - i * 0.92, 0.13, 2.4, 0x6b4528); }
        const bote = obrero(); bote.bola("pintura:brilla", 0, 0, 0, 1.1, 0.7, 2.6, 0xf4f0e6); bote.caja("tablas:brilla", 0, 0.42, 0.1, 1.5, 0.14, 3.2, 0x8a5230); bote.caja("pintura:brilla", 0, 0.75, -0.6, 1.2, 0.5, 0.1, 0x2f6fd0); const bo = bote.cerrar(); bo.position.set(3.4, -0.3, -18.5); grupo.add(bo); if (!quieto) animan.push(t => { bo.position.y = -0.3 + Math.sin(t * 0.9) * 0.12; bo.rotation.z = Math.sin(t * 0.7) * 0.06; });
        for (const [x, z, r] of [[-44, -66, 14], [36, -74, 11], [70, -58, 13]]) { o.bola("tierra", x, -1.6, z, r, r * 0.42, r * 0.6, 0x4c7f4a); o.bola("nieve", x, -1.4, z + 1, r * 1.15, 1.3, r * 0.7, 0xe0c488); }
        const az = azarDe(9); for (let i = 0; i < 24; i++) o.roca(i % 3 ? "nieve" : "concreto", (az() - 0.5) * 34, 0.02, -6 - az() * 3.4, 0.08 + az() * 0.16, i % 3 ? 0xf6ead2 : 0x8b8478, i);
        const l = []; for (const k of [-1, 1]) { for (const x of [5.4, 10.4]) o.cil("tronco", k * x, 2.4, -9, 0.1, 4.8, 0x8a5a34); serie(o, V3(k * 5.4, 4.7, -9), V3(k * 10.4, 4.7, -9), 9, 0.8, CALIDOS, l); } serie(o, V3(-5.4, 4.7, -9), V3(5.4, 4.7, -9), 16, 1, CALIDOS, l); focos(l, 0.13, 1 + 3.4 * cal); punto(-8, 3, -7, 0xffb45e, 1.1 * cal, 15); punto(8, 3, -7, 0xffb45e, 1.1 * cal, 15);
      } },
      desierto: { suelo: ["nieve", 0xd69a5c], pulido: 0.03, mojado: 0, densa: 0.8, arma({ o, contactos, cal }) {
        const az = azarDe(41); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i - 7.5) / 16 * 5, r = 28 + az() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r; o.bola("nieve", x, -0.6, z, 13 + az() * 7, 2.2 + az() * 2.4, 7 + az() * 4, i % 2 ? 0xd89c5e : 0xc98a50, a); }
        // Mesetas de roca en capas y un arco.
        [[-30, -46, 9], [-52, -30, 8], [26, -56, 11], [50, -36, 9], [2, -70, 10], [-16, -74, 6]].forEach(([x, z, r], i) => { let y = 0; for (let j = 0; j < 6; j++) { const h = r * (0.16 + 0.12 * ((i * 3 + j * 5) % 3)), w = r * (1.05 - j * 0.07 + 0.06 * (j % 2)); o.geo("tierra", plantilla("mesa", () => new T.CylinderGeometry(0.94, 1, 1, 11)), x, y + h / 2, z, w, h, w * 0.8, [0xb4532f, 0xc9683c, 0x9c4527, 0xd88552][j % 4], i + j * 0.3); y += h; } });
        for (let i = 0; i < 13; i++) { const a = i / 12 * Math.PI, w = 1 + 0.3 * Math.sin(i * 7); o.roca("tierra", 15.4 + Math.cos(a) * 4.4, Math.sin(a) * 6.4, -17, 1.6 * w, i % 2 ? 0xb85a34 : 0xa34c2b, i); }
        const saguaro = (x, z, s) => { const tubo = (a, b, r) => { o.barra("tela:brilla", a, b, r, 0x3d8449); o.bola("tela:brilla", b.x, b.y, b.z, r, r, r, 0x3d8449); }; tubo(V3(x, 0, z), V3(x, 3.4 * s, z), 0.4 * s); for (const k of [-1, 1]) { const h = (k > 0 ? 1.7 : 1.25) * s, q = V3(x + k * 1.05 * s, h, z); tubo(V3(x, h, z), q, 0.24 * s); tubo(q, V3(q.x, h + (k > 0 ? 1.3 : 1.05) * s, z), 0.24 * s); } o.bola("tela", x, 3.85 * s, z, 0.2 * s, 0.14 * s, 0.2 * s, 0xff6f9a); contactos.push([x, z, 2.6 * s, 2.6 * s]); };
        for (const [x, z, s] of [[-9.6, -7.4, 1.25], [-13.4, -2.4, 1], [9.4, -8.6, 1.1], [13.6, -3.6, 1.35], [-5.6, -13, 0.9], [18, -11, 1.2], [-19, -12, 1.4], [5.4, -19, 1]]) saguaro(x, z, s);
        for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (az() - 0.5) * 4.6, r = 9.4 + az() * 16, x = Math.cos(a) * r, z = Math.sin(a) * r; if (i % 3 === 0) { for (let j = 0; j < 7; j++) o.cono("tela:pasa", x + Math.cos(j) * 0.12, 0.3, z + Math.sin(j) * 0.12, 0.06, 0.8, i % 2 ? 0xb8a052 : 0x8f9448, 4, j, 0, 0.6 + 0.08 * j); } else o.roca("tierra", x, 0.08, z, 0.18 + az() * 0.5, i % 2 ? 0xa8573a : 0xc2794c, i); }
        // Carreta, cerca y torre de agua del viejo oeste.
        o.en(-7.6, 0, -10.8, 0.5, () => { o.caja("tablas", 0, 1.05, 0, 3.4, 0.2, 1.7, 0x8a5a34); for (const k of [-1, 1]) o.caja("tablas", 0, 1.45, k * 0.85, 3.4, 0.6, 0.12, 0x7a4c2a); for (const x of [-1.1, 1.1]) for (const k of [-1, 1]) { o.geo("tablas", plantilla("rueda", () => new T.TorusGeometry(1, 0.1, 8, 24)), x, 0.75, k * 1.02, 0.72, 0.72, 0.9, 0x5a3520); for (let j = 0; j < 4; j++) o.cil("tablas", x, 0.75, k * 1.02, 0.045, 1.4, 0x6b4025, 0, 0, j * Math.PI / 4); } for (let i = 0; i < 5; i++) { o.geo("tela", plantilla("aro2", () => new T.TorusGeometry(1, 0.03, 6, 20, Math.PI)), -1.5 + i * 0.75, 1.6, 0, 0.85, 1.5, 0.85, 0xefe3c8, Math.PI / 2); } }); { const w = manto("tela:pasa doble", 10, 14, (u, v) => { const a = v * Math.PI, p = V3(-1.65 + u * 3.3, 1.6 + Math.sin(a) * 1.55, Math.cos(a) * 0.9); return p.applyAxisAngle(V3(0, 1, 0), 0.5).add(V3(-7.6, 0, -10.8)); }, 0xf3e8cf); void w; } contactos.push([-7.6, -10.8, 6, 5]);
        o.en(8, 0, -13.4, 0, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) o.barra("tablas", V3(a * 1.6, 0, b * 1.6), V3(a * 1.1, 5.4, b * 1.1), 0.14, 0x7a4c2a); for (const y of [1.8, 3.6]) for (const k of [-1, 1]) { o.caja("tablas", 0, y, k * (1.6 - y * 0.09), 2.9, 0.12, 0.12, 0x7a4c2a); o.caja("tablas", k * (1.6 - y * 0.09), y, 0, 0.12, 0.12, 2.9, 0x7a4c2a); } o.cil("tablas", 0, 6.7, 0, 1.7, 2.6, 0x9a6238); for (const y of [5.8, 6.7, 7.6]) o.cil("metal", 0, y, 0, 1.73, 0.1, 0x3a3d46); o.cono("metal", 0, 8.5, 0, 1.95, 1.1, 0x6b6e78, 16); }); contactos.push([8, -13.4, 6, 6]);
        for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const x = k * (11 + i * 1.7), z = -0.6 - i * 0.3; o.cil("tronco", x, 0.7, z, 0.1, 1.4, 0x7a5230); if (i < 4) for (const y of [0.5, 1.05]) o.barra("tronco", V3(x, y, z), V3(k * (11 + (i + 1) * 1.7), y, z - 0.3), 0.06, 0x8a6038); }
        const l = [[-6.2, 1.9, -9.4, 0xffb050], [6.2, 2.9, -12, 0xffb050]]; o.cil("tronco", 6.2, 1.4, -12, 0.08, 2.8, 0x6b4528); focos(l, 0.2, 1 + 3 * cal); punto(-6, 2.2, -8.6, 0xffa850, 1.4 * cal, 13); punto(6.2, 3, -11, 0xffa850, 1.4 * cal, 13);
      } },
      "bosque-nevado": { suelo: ["nieve", 0xe4ecf8], pulido: 0.06, mojado: 0, densa: 1.2, arma({ o, contactos, cal }) {
        const az = azarDe(61); for (let i = 0; i < 84; i++) { const a = -Math.PI / 2 + (az() - 0.5) * 4.6, r = 13.5 + Math.pow(az(), 0.8) * 32, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x - 7.6) < 4.4 && z > -17) continue; pino(o, x, z, 7 + az() * 8, true); if (r < 24) contactos.push([x, z, 5, 5]); }
        [[-40, -70, 26], [-8, -86, 34], [34, -78, 30], [66, -58, 24], [-68, -50, 24]].forEach(([x, z, r], i) => { o.geo("tierra", plantilla("monte", () => { const g = new T.ConeGeometry(1, 1, 9, 5), a = g.attributes.position; for (let i2 = 0; i2 < a.count; i2++) { const k = 1 + 0.22 * Math.sin(a.getX(i2) * 9 + a.getY(i2) * 7) * Math.cos(a.getZ(i2) * 8); a.setXYZ(i2, a.getX(i2) * k, a.getY(i2), a.getZ(i2) * k); } g.computeVertexNormals(); return g; }), x, r * 0.5, z, r, r, r * 0.9, 0x6d7f9c, i); o.cono("nieve", x, r * 0.82, z, r * 0.42, r * 0.42, 0xf4f8ff, 9, i); });
        for (let i = 0; i < 22; i++) { const a = -Math.PI / 2 + (az() - 0.5) * 4.6, r = 10 + az() * 12; o.bola("nieve", Math.cos(a) * r, -0.1, Math.sin(a) * r, 1.4 + az() * 2, 0.4 + az() * 0.5, 1 + az(), 0xf2f6ff, a); }
        // Cabaña con luz en las ventanas, muñeco de nieve, leña y faroles.
        o.en(7.6, 0, -11.4, -0.42, () => { o.caja("tronco", 0, 1.6, 0, 5.4, 3.2, 4, 0x8a5230); o.geo("tablas", plantilla("frontis2", () => { const f = new T.Shape(); f.moveTo(-2, 0); f.lineTo(2, 0); f.lineTo(0, 1.9); f.lineTo(-2, 0); return new T.ExtrudeGeometry(f, { depth: 5.3, bevelEnabled: false }).translate(0, 3.2, -2.65); }), 0, 0, 0, 1, 1, 1, 0x7a4726, Math.PI / 2); for (const s of [-1, 1]) { o.caja("tablas", 0, 4.14, s * 1.24, 6.2, 0.18, 3.3, 0x5a3420, 0, s * 0.76); o.caja("nieve", 0, 4.36, s * 1.24, 6.3, 0.3, 3.3, 0xf2f6ff, 0, s * 0.76); } o.caja("tablas", 0, 1.1, 2.03, 1.1, 2.2, 0.12, 0x4a2c18); o.caja("concreto", 1.7, 5.4, -0.7, 0.8, 2, 0.8, 0x77726d); o.caja("nieve", 1.7, 6.45, -0.7, 0.95, 0.2, 0.95, 0xf2f6ff); for (const s of [-1, 1]) { const w = new T.Mesh(new T.PlaneGeometry(1, 1), foco(0xffb04a, 0.7 + 1.7 * cal)), v = V3(s * 1.75, 1.8, 2.05).applyMatrix4(o.origen); w.position.copy(v); w.rotation.y = -0.42; grupo.add(w); o.caja("tablas", s * 1.75, 1.8, 2.1, 0.08, 1.1, 0.08, 0x3c2413); o.caja("tablas", s * 1.75, 1.8, 2.1, 1.1, 0.08, 0.08, 0x3c2413); o.caja("nieve", s * 1.75, 1.24, 2.16, 1.2, 0.12, 0.24, 0xf2f6ff); } }); contactos.push([7.6, -11.4, 9, 8]); punto(6.6, 1.8, -7.8, 0xffa850, 1.8 * cal, 11);
        o.en(-7, 0, -8.6, 0.5, () => { o.bola("nieve", 0, 0.75, 0, 0.95, 0.85, 0.95, 0xf6f9ff); o.bola("nieve", 0, 1.95, 0, 0.68, 0.62, 0.68, 0xf6f9ff); o.bola("nieve", 0, 2.85, 0, 0.46, 0.44, 0.46, 0xf6f9ff); o.cono("pintura", 0, 2.85, 0.6, 0.09, 0.55, 0xff7a24, 8, 0, Math.PI / 2); for (const k of [-1, 1]) { o.bola("pintura:brilla", k * 0.17, 2.98, 0.41, 0.06, 0.06, 0.06, 0x14151a); o.barra("tronco", V3(k * 0.6, 2.05, 0), V3(k * 1.5, 2.6, 0.1), 0.045, 0x4a2f1c); } for (const y of [1.75, 2.1]) o.bola("pintura:brilla", 0, y, 0.66, 0.07, 0.07, 0.05, 0x14151a); o.cil("tela", 0, 3.22, 0, 0.62, 0.07, 0x1a1c24); o.cil("tela", 0, 3.5, 0, 0.4, 0.55, 0x1a1c24); o.cil("tela", 0, 2.45, 0, 0.5, 0.18, 0xd8242c); }); contactos.push([-7, -8.6, 3.6, 3.6]);
        for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) o.cil("tronco", -11.6 + i * 0.5 + j * 0.25, 0.26 + j * 0.44, -5.4, 0.25, 1.9, 0x7a4c2a, 0, Math.PI / 2); o.caja("nieve", -10.6, 1.52, -5.4, 1.8, 0.14, 1.9, 0xf2f6ff); contactos.push([-10.6, -5.4, 4, 3.4]);
        const l = [], P = [[-12.5, -3], [-8.6, -11.6], [0, -13], [3.4, -12.4]]; P.forEach(([x, z]) => { o.cil("metal", x, 1.7, z, 0.07, 3.4, 0x23252e); o.caja("metal", x, 3.9, z, 0.5, 0.08, 0.5, 0x23252e); o.caja("nieve", x, 3.98, z, 0.54, 0.12, 0.54, 0xf2f6ff); l.push([x, 3.62, z, 0xffb765]); }); focos(l, 0.2, 1 + 3 * cal); punto(-8.6, 3.4, -10.6, 0xffb060, 1.5 * cal, 13); punto(0, 3.4, -11.6, 0xffb060, 1.2 * cal, 12);
      } },
      volcan: { suelo: ["tierra", 0x4a3d3c], pulido: 0.08, mojado: 0, densa: 1.5, arma({ o, contactos }) {
        // Cono con cráter, ríos de lava, pozas y rocas negras.
        const az = azarDe(53), P = 26; o.geo("tierra", plantilla("cono volcan", () => { const g = new T.CylinderGeometry(0.2, 1, 1, 40, 14, true), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) + 0.5, an = Math.atan2(a.getZ(i), a.getX(i)), r = (0.2 + 0.8 * Math.pow(1 - y, 1.7)) * (1 + 0.09 * Math.sin(an * 9) * (1 - y) + 0.05 * Math.sin(an * 17 + y * 6)); a.setXYZ(i, Math.cos(an) * r, y - 0.5 + (y > 0.95 ? 0.03 * Math.sin(an * 5) : 0), Math.sin(an) * r); } g.computeVertexNormals(); return g; }), 0, 11, -46, P, 24, P, 0x3a2f30);
        for (const [a0, w] of [[1.57, 2.4], [1.05, 1.6], [2.15, 1.7]]) { const g = new T.PlaneGeometry(1, 1, 3, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, r = (0.2 + 0.8 * Math.pow(1 - y, 1.7)) * P * 1.012 + 0.12, an = a0 + Math.sin(y * 9 + a0) * 0.09 * (1 - y) - p.getX(i) * w / r; p.setXYZ(i, Math.cos(an) * r, y * 24 - 1, Math.sin(an) * r - 46); } g.computeVertexNormals(); const l = lava(g, 0, 0.02, 0); l.material.side = T.DoubleSide; }
        lava(new T.CircleGeometry(P * 0.2, 24).rotateX(-Math.PI / 2), 0, 22.4, -46); resplandor(0, 25, -45, 26, 0xff4a14, 0.8); resplandor(0, 24, -45, 11, 0xffa040, 0.9);
        const poza = (x, z, a, b, n) => { const s = new T.Shape(); for (let i = 0; i <= 40; i++) { const an = i / 40 * 6.283, r = 1 + 0.14 * Math.sin(an * 3 + n) + 0.08 * Math.sin(an * 7 + n * 2); s[i ? "lineTo" : "moveTo"](Math.cos(an) * r * a, Math.sin(an) * r * b); } lava(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), x, 0.05, z); for (let i = 0; i < 26; i++) { const an = i / 26 * 6.283, r = 1.12 + 0.14 * Math.sin(-an * 3 + n); o.roca("tierra", x + Math.cos(an) * r * a, 0.02, z + Math.sin(an) * r * b, 0.35 + az() * 0.35, 0x2c2526, i); } };
        poza(-11.4, -4.6, 2.8, 4.4, 1); poza(11.6, -5.4, 3, 4.6, 2); poza(0, -13.6, 7.4, 2.7, 3.4); poza(-19, -15, 5, 4, 0.4); poza(20, -14, 5, 4, 2.2);
        for (const [x, z, k] of [[-10.4, -4, 2.2], [10.6, -5, 2.2], [0, -12, 2.2]]) punto(x, 1.6, z, 0xff5a1c, k, 14);
        for (let i = 0; i < 44; i++) { const a = -Math.PI / 2 + (az() - 0.5) * 4.7, r = 14 + az() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1 + az() * 4.6; if (i % 2) { o.cono("tierra", x, h / 2 - 0.1, z, 0.5 + az() * 0.9, h, 0x352b2c, 6, i, 0.12 * Math.sin(i), 0.12 * Math.cos(i)); contactos.push([x, z, 3, 3]); } else o.roca("tierra", x, 0.15, z, 0.5 + az() * 1.4, 0x3e3233, i); }
        const br = Array.from({ length: 60 }, (_, i) => [0, 0, 0, i % 3 ? 0xff7a28 : 0xffc050]), w = focos(br, 0.05, 5), m = new T.Matrix4(); animan.push(t => { if (quieto) t = 4; br.forEach((_, i) => { const u = (t * (0.07 + (i % 5) * 0.012) + i * 0.137) % 1, s = 0.06 * (1 - u); w.setMatrixAt(i, m.makeScale(s, s, s).setPosition(Math.sin(i * 7.3) * 15 + Math.sin(t * 0.7 + i) * 0.8, u * 11, -4 - (i * 2.3) % 13 + Math.cos(t * 0.5 + i) * 0.6)); }); w.instanceMatrix.needsUpdate = true; });
        for (let i = 0; i < 9; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: degr(), color: lin(0x2b2224), transparent: true, opacity: 0.5, depthWrite: false })); grupo.add(s); const mueve = t => { const u = (t * 0.03 + i / 9) % 1; s.position.set(Math.sin(i * 3) * 2 + u * 13, 23 + u * 22, -47 - (i % 3)); s.scale.setScalar(9 + u * 20); s.material.opacity = 0.6 * Math.sin(u * Math.PI); }; mueve(quieto ? 9 : 0); if (!quieto) animan.push(mueve); }
      } },
      // Muy arriba, con la ciudad abajo (ALVacío: el techo del rascacielos, el avión y la estación del tren).
      alturas: { suelo: ["asfalto", 0x2a2f3c], pulido: 0, mojado: 0, sinPiso: true, densa: 0.7, arma({ o }) { o.caja("asfalto", 0, -44.2, -30, 300, 0.4, 260, 0x2b303d); edificios(o, 34, 96, 74, 6, -44); edificios(o, 26, 40, 18, -10, -44); } },
      nave: { suelo: ["placa:brilla", 0x5b6578], pulido: 0.45, mojado: 0, techo: true, vuelta: true, arma({ o }) {
        for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 - Math.PI / 2 + Math.PI / 14, r = 12.6, x = Math.cos(a) * r, z = Math.sin(a) * r; if (M.abierto && z > 3) continue; const ry = -a - Math.PI / 2, ven = i % 2 === 0; o.en(x, 0, z, ry, () => { // muro redondo: ventanal, consola, ventanal…
          o.caja("placa", 0, 0.7, 0, 5.8, 1.4, 0.5, 0x4a5468); o.caja("placa", 0, 7.2, 0, 5.8, 2.6, 0.5, 0x3f4759); for (const s of [-1, 1]) { o.caja("metal", s * 2.8, 4, 0.2, 0.5, 8, 0.8, 0x8b95aa); } const p = (w, h, y, c, k, zz = 0.3) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 0.06), foco(c, k)), v = V3(0, y, zz).applyMatrix4(o.origen); m.position.copy(v); m.rotation.y = ry; grupo.add(m); };
          p(5, 0.08, 1.5, 0x2ee6d6, 3); p(5, 0.08, 5.85, 0x2ee6d6, 3); if (!ven) { o.caja("placa", 0, 3.65, -0.1, 5.4, 4.4, 0.3, 0x55607a); p(1.8, 1.1, 3.9, i % 4 === 1 ? 0x2a8cff : 0xff9a2e, 1.4, 0.1); o.caja("placa", 0, 2.1, 0.7, 3.4, 0.2, 1.2, 0x2f3648, 0, 0.35); for (let j = 0; j < 4; j++) { const v = V3(-1.2 + j * 0.8, 2.35, 0.8).applyMatrix4(o.origen); focos([[v.x, v.y, v.z, [0xff4a3a, 0xffd23f, 0x36d06a, 0x45b8ff][j]]], 0.09, 4); } } }); }
        o.g.position.y = 0; const te = new T.Mesh(new T.SphereGeometry(16, 40, 24), parche(new T.MeshStandardMaterial({ color: lin(0x2f7fd0), map: texturas("tierra").map, roughness: 0.8, emissive: lin(0x0a2a55), emissiveIntensity: 0.6 }), "planeta", { borde: 1.6 })); te.material.map.repeat.set(1, 1); te.position.set(-24, 14, -52); grupo.add(te); if (!quieto) animan.push(t => { te.rotation.y = t * 0.02; });
        for (const s of [0, 1, 2]) punto(Math.cos(s * 2.1) * 8, 6, Math.sin(s * 2.1) * 8, s ? 0x7fd8ff : 0xffe2b8, 1.1, 20);
      } },
      aldea: { suelo: ["tierra", 0x7c6244], pulido: 0.04, mojado: 0.15, densa: 1.4, vuelta: true, arma({ o, contactos, cal }) {
        const az = azarDe(77); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 - Math.PI / 2 + 0.35, r = 14 + (i % 3) * 1.6, x = Math.cos(a) * r, z = Math.sin(a) * r, c = [0xe5d6b4, 0xd8bf94, 0xcdb79c][i % 3]; if (M.abierto && z > 5) continue; contactos.push([x, z, 9, 8, a]);
          o.en(x, 0, z, -a - Math.PI / 2, () => { o.caja("concreto", 0, 1.7, 0, 5, 3.4, 4, c); o.caja("concreto", 0, 0.25, 0, 5.3, 0.5, 4.3, 0x6d675f); for (const s of [-1, 1]) { for (const q of [-1, 1]) o.caja("tablas", s * 2.45, 1.7, q * 1.98, 0.26, 3.4, 0.2, 0x4a2e1a); o.caja("tablas", 0, 4.35, s * 1.35, 5.8, 0.24, 3.5, i % 2 ? 0x8a3f2a : 0x6b4a30, 0, s * 0.72); } o.caja("tablas", 0, 3.3, 2, 5, 0.24, 0.16, 0x4a2e1a); o.geo("concreto", plantilla("frontis", () => { const f = new T.Shape(); [[-2, 3.4], [2, 3.4], [2, 3.6], [0, 5.3], [-2, 3.6]].forEach(([a, b], n) => (n ? f.lineTo(a, b) : f.moveTo(a, b))); return new T.ExtrudeGeometry(f, { depth: 4.9, bevelEnabled: false }).translate(0, 0, -2.45); }), 0, 0, 0, 1, 1, 1, c, Math.PI / 2);
            o.caja("tablas", 0, 1.15, 2.03, 1.15, 2.3, 0.12, 0x5a351c); for (const s of [-1, 1]) { const w = new T.Mesh(new T.PlaneGeometry(0.85, 0.95), foco(0xffb04a, 0.3 + 1.9 * cal)), v = V3(s * 1.6, 2, 2.06).applyMatrix4(o.origen); w.position.copy(v); w.rotation.y = -a - Math.PI / 2; grupo.add(w); o.caja("tablas", s * 1.6, 2, 2.1, 0.07, 1, 0.06, 0x3c2413); o.caja("tablas", s * 1.6, 2, 2.1, 0.9, 0.07, 0.06, 0x3c2413); } o.caja("ladrillo", 1.5, 5.6, -0.8, 0.8, 1.9, 0.8, 0x7a4a3a); }); }
        for (let i = 0; i < 44; i++) { const a = az() * 6.283, r = 20 + az() * 24; if (M.abierto && Math.sin(a) > 0.1) continue; pino(o, Math.cos(a) * r, Math.sin(a) * r, 8 + az() * 6); }
        for (let i = 0; i < 40; i++) { const a = az() * 6.283, r = 8 + az() * 4; o.roca("concreto", Math.cos(a) * r, 0.04, Math.sin(a) * r, 0.12 + az() * 0.25, 0x7a756e, i); }
        const l = []; for (let i = 0; i < 5; i++) { const a = i * 1.257 - 0.9, x = Math.cos(a) * 9.4, z = Math.sin(a) * 9.4; if (M.abierto && z > -2) continue; o.cil("tronco", x, 1.5, z, 0.1, 3, 0x4a2e1a); o.caja("metal", x, 3.3, z, 0.42, 0.08, 0.42, 0x2b2622); l.push([x, 3.05, z, 0xffa840]); } focos(l, 0.17, 0.6 + 3.4 * cal); punto(0, 4, -11, 0xffa850, 1.3 * cal, 16);
      } },
    };
    // El tablero: la ciudad alrededor de sus calles, con piso mojado, faroles y ventanas prendidas.
    LUGARES.ciudad = { suelo: ["asfalto", 0x343a48], pulido: 0.42, mojado: 0.6, densa: 0.55, arma({ o, cal, datos, contactos }) {
      if (!datos) return calle(o, cal, contactos);
      const { lotes, tramos, caja, casillas } = datos, l = [], pozo = [], az = azarDe(12), cx = (caja.x0 + caja.x1) / 2, cz = (caja.z0 + caja.z1) / 2, P = [0x6f7aa8, 0x8a6a94, 0xa8705c, 0x5f8aa0, 0x9a8a6a, 0x7a6a9c];
      lotes.forEach(([x, z, w, h0], i) => {
        // Los que quedan entre la cámara y una casilla se vuelven parque: ahí taparían a los jugadores.
        const h = casillas.some(p => z > p.z && z - p.z < 1.6 + h0 * 1.5 && Math.abs(x - p.x) < 2.3) ? 0.5 : h0;
        o.caja("losa", x, 0.06, z, w + 0.6, 0.12, w + 0.6, 0x8f919c);
        if (h < 1.7 && i % 3 === 0) { pino(o, x - 0.4, z, 1.7 + az(), false); pino(o, x + 0.55, z + 0.4, 1.4 + az() * 0.6, false); o.caja("tierra", x, 0.13, z, w + 0.2, 0.04, w + 0.2, 0x3f7a40); return; }
        if (h < 1.7 && i % 3 === 1) { const r = i % 2 ? 0 : Math.PI / 2, c = [0xd8322c, 0xf0b52e, 0x2f6fd0, 0xe8e4da][i % 4]; o.en(x, 0.12, z, r, () => { o.caja("pintura:brilla", 0, 0.36, 0, 0.95, 0.34, 1.9, c); o.caja("pintura:brilla", 0, 0.66, -0.1, 0.82, 0.32, 0.95, 0x1c2230); o.caja("pintura:brilla", 0, 0.84, -0.1, 0.8, 0.06, 0.85, c); for (const a of [-1, 1]) for (const b of [-0.6, 0.6]) o.cil("concreto", a * 0.46, 0.2, b, 0.2, 0.14, 0x16171c, 0, 0, Math.PI / 2); for (const a of [-1, 1]) { const f = V3(a * 0.32, 0.4, 0.97).applyMatrix4(o.origen), g = V3(a * 0.32, 0.4, -0.97).applyMatrix4(o.origen); l.push([f.x, f.y, f.z, 0xfff0c8], [g.x, g.y, g.z, 0xff2a1c]); } const q = V3(0, 0, 1.9).applyMatrix4(o.origen); pozo.push([q.x, q.z, 2.2, 0xffe2a0]); }); return; }
        o.caja("torre", x, h / 2 + 0.12, z, w, h, w, P[i % 6]); o.caja("concreto", x, h + 0.16, z, w + 0.14, 0.12, w + 0.14, 0x5a5e6c); if (h > 3 && i % 2) o.caja("torre", x, h + 0.7, z, w * 0.55, 1.1, w * 0.55, P[(i + 2) % 6]);
        if (h > 4 && i % 5 === 0) { const c = [0xff3f8e, 0x37e6ff, 0xffc22e][i % 3], m = new T.Mesh(new T.BoxGeometry(w * 0.7, 0.5, 0.08), foco(c, 2.4)); m.position.set(x, h * 0.72, z + w / 2 + 0.06); grupo.add(m); pozo.push([x, z + w / 2 + 1, 2.6, c]); }
      });
      tramos.forEach(([a, b]) => { const n = Math.max(1, Math.round(a.distanceTo(b) / 0.7)), ry = Math.atan2(-(b.z - a.z), b.x - a.x); for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 0.5) / n); o.caja("pintura", p.x, 0.012, p.z, 0.34, 0.02, 0.09, 0xf2d98a, ry); } });
      casillas.forEach((p, i) => { if (i % 2) return; const dx = p.x - cx, dz = p.z - cz, k = Math.hypot(dx, dz) || 1, x = p.x + dx / k * 1.25, z = p.z + dz / k * 1.25; o.cil("metal", x, 0.95, z, 0.04, 1.9, 0x2a2d38); o.bola("metal", x, 0.06, z, 0.12, 0.1, 0.12, 0x2a2d38); l.push([x, 1.98, z, 0xffc070]); pozo.push([x, z, 3.4, 0xffb055]); });
      focos(l, 0.11, 1 + 3.4 * cal);
      const m = new T.Matrix4(), c = new T.Color(), w = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: degr(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), pozo.length); w.frustumCulled = false; w.renderOrder = -1; w.userData.sinEspejo = true;
      pozo.forEach(([x, z, r, k], i) => { w.setMatrixAt(i, m.makeScale(r, 1, r).setPosition(x, 0.135, z)); w.setColorAt(i, c.copy(lin(k)).multiplyScalar(0.55 * cal * papeles.ventanas)); }); grupo.add(w);
      for (const [x, z, k] of [[caja.x0, caja.z0, 0xffa860], [caja.x1, caja.z1, 0xffa860], [caja.x1, caja.z0, 0x6fb4ff], [caja.x0, caja.z1, 0xff7ac0]]) punto(x, 3.4, z, k, 1.1 * cal * papeles.ventanas, 14);
    } };
    /** La ciudad a pie de calle: banquetas, fachadas, faroles, coches y anuncios de neón. */
    function calle(o, cal, contactos) {
      const l = [], C = [0x8a5a48, 0x59627c, 0x9a8a6a, 0x4d5f70, 0x7a5f88, 0x6f6a62], az = azarDe(19), auto = (x, z, ry, c) => { o.en(x, 0, z, ry, () => { o.caja("pintura:brilla", 0, 0.62, 0, 1.9, 0.62, 4.1, c); o.caja("pintura:brilla", 0, 1.16, -0.2, 1.66, 0.6, 2.1, 0x141a28); o.caja("pintura:brilla", 0, 1.49, -0.2, 1.6, 0.1, 1.9, c); for (const a of [-1, 1]) { for (const b of [-1.3, 1.3]) { o.cil("concreto", a * 0.92, 0.38, b, 0.38, 0.26, 0x15161b, 0, 0, Math.PI / 2); o.cil("metal", a * 1.03, 0.38, b, 0.2, 0.08, 0xc8ced8, 0, 0, Math.PI / 2); } const f = V3(a * 0.66, 0.68, 2.06).applyMatrix4(o.origen), g = V3(a * 0.66, 0.72, -2.06).applyMatrix4(o.origen); l.push([f.x, f.y, f.z, 0xfff0c8], [g.x, g.y, g.z, 0xff2a1c]); } }); contactos.push([x, z, 4, 6]); };
      for (const k of [-1, 1]) { o.caja("losa", k * 12.2, 0.1, -14, 6, 0.22, 44, 0x8b8d98); for (let i = 0; i < 6; i++) { const z = 3 - i * 7.4, h = 9 + az() * 12, w = 7.2; o.caja("fachada", k * 18.6, h / 2, z, 7, h, w, C[(i + (k > 0 ? 3 : 0)) % 6]); o.caja("concreto", k * 18.6, h + 0.15, z, 7.3, 0.36, w + 0.2, 0x4a4d58); o.caja("tablas", k * 15.05, 1.5, z, 0.2, 2.9, w - 0.6, 0x2a2430); const v = new T.Mesh(new T.PlaneGeometry(w - 1.4, 1.8), foco([0xffc27a, 0x9fd8ff, 0xffa9c8][i % 3], 0.35 + 0.9 * cal)); v.position.set(k * 14.92, 1.6, z); v.rotation.y = -k * Math.PI / 2; grupo.add(v); for (let j = 0; j < 7; j++) o.caja("tela:pasa doble", k * 14.3, 3.1, z - 3 + j, 1.5, 0.06, 1, j % 2 ? 0xfaf4e6 : [0xd8322c, 0x1c8f8a, 0x3563c8][i % 3], 0, 0, k * 0.4);
        if (i % 2 === 0) { const c = [0xff3f8e, 0x37e6ff, 0xffc22e][(i / 2 + (k > 0 ? 1 : 0)) % 3], n = new T.Mesh(new T.BoxGeometry(0.12, 3.4, 0.9), foco(c, 2.6)); n.position.set(k * 14.5, 6, z + 2.4); grupo.add(n); o.caja("metal", k * 14.8, 6, z + 2.4, 0.4, 3.7, 1.1, 0x1c1e28); resplandor(k * 14.2, 6, z + 2.4, 6, c, 0.16 * cal); } }
        for (let i = 0; i < 5; i++) { const z = 1 - i * 6.6; o.cil("metal", k * 9.7, 2.7, z, 0.09, 5.4, 0x20232d); o.caja("metal", k * 9.1, 5.4, z, 1.5, 0.1, 0.16, 0x20232d); l.push([k * 8.5, 5.28, z, 0xffcf8a]); if (i < 3) haz(k * 8.5, 5.2, z, k * 8.5, 0, z, 1.9, 0xffc880, 0.16 * cal); planta(o, k * 11.4, z - 3.2, 0.9); }
        for (let i = 0; i < 3; i++) auto(k * 7.9, -5.4 - i * 7.2, k > 0 ? 0 : Math.PI, [0xd8322c, 0xf0b52e, 0x2f6fd0, 0xe8e4da, 0x1c8f8a, 0x30343f][i + (k > 0 ? 3 : 0)]); punto(k * 9, 4.6, -5.6, 0xffb868, 1.6 * cal, 14); punto(k * 13, 5, -14, k > 0 ? 0x37d8ff : 0xff3f8e, 1.4 * cal, 14); }
      for (let i = 0; i < 9; i++) o.caja("pintura", -5.2 + i * 1.3, 0.013, -7.4, 0.7, 0.02, 3, 0xe6e4dc); for (let i = 0; i < 9; i++) o.caja("pintura", 0, 0.012, -11 - i * 3.4, 0.24, 0.02, 1.8, 0xf2c94a);
      edificios(o, 46, 96, 54, 22, -2); focos(l, 0.15, 1.4 + 3 * cal);
    }
    /** El tablero en cualquier lugar: sus calles pintadas sobre ese piso, en las medidas del tablero (sin el tamaño del marco). */
    function camino(o, { tramos }) {
      const antes = o.origen.clone(); o.origen.copy(grupo.matrixWorld).invert();
      tramos.forEach(([a, b]) => { const n = Math.max(1, Math.round(a.distanceTo(b) / 0.7)), ry = Math.atan2(-(b.z - a.z), b.x - a.x), y = M.y; o.caja("losa:hilo", (a.x + b.x) / 2, y + 0.005, (a.z + b.z) / 2, a.distanceTo(b) + 1.5, 0.03, 1.5, 0x59607a, ry);
        for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 0.5) / n); o.caja("pintura:hilo", p.x, y + 0.024, p.z, 0.34, 0.02, 0.09, 0xf2d98a, ry); } });
      o.origen.copy(antes);
    }
    /** Reflejo de estudio para los metales, donde la escena no trae el suyo (los minijuegos). */
    let estudio = null;
    function entorno() {
      if (estudio) return estudio;
      const pm = new T.PMREMGenerator(renderer), env = new T.Scene(), panel = (w, h, x, y, z, ry, rx, k, c) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); env.add(p); };
      env.add(new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: 0x0a0d18, side: T.BackSide }))); panel(7, 1.4, 0, 5.9, 1, 0, Math.PI / 2, 4, 0xffffff); panel(1.2, 6, -9.9, 2.5, 3, Math.PI / 2, 0, 3.4, 0xffffff); panel(1, 6, 9.9, 2.5, -4, -Math.PI / 2, 0, 2.6, 0x9fc4ff);
      estudio = pm.fromScene(env, 0.02).texture; pm.dispose(); return estudio;
    }
    /** Bajo techo: muros lejanos para que no se vea el cielo. */
    function cuarto(o, r, alto, c) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; o.caja("concreto:hilo", Math.cos(a) * r, alto / 2, Math.sin(a) * r, r * 0.42, alto + 6, 0.5, c, -a - Math.PI / 2); } o.caja("concreto:hilo", 0, alto, 0, r * 2, 0.4, r * 2, c); }
    function pisar(geo) { // piso en el plano y = 0, con textura en metros
      const id = LUGARES[listoPara.lugar].suelo[0], x = ACABADOS[id.split(":")[0]]; geo.rotateX(-Math.PI / 2); const P = geo.attributes.position, u = [], c = [], k = lin(papeles.nieva && !LUGARES[listoPara.lugar].techo && !["barco", "volcan"].includes(listoPara.lugar) ? 0xe6edf8 : LUGARES[listoPara.lugar].suelo[1]); for (let i = 0; i < P.count; i++) { u.push(P.getX(i) * M.esc / x.mide, P.getZ(i) * M.esc / x.mide); c.push(k.r, k.g, k.b); }
      geo.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); geo.setAttribute("color", new T.Float32BufferAttribute(c, 3)); piso = new T.Mesh(geo, mat(id + " suelo".replace(" ", id.includes(":") ? " " : ":"))); piso.receiveShadow = true; piso.renderOrder = 1; piso.userData.sinEspejo = true; grupo.add(piso);
    }

    // ---------- Poner y quitar ----------
    function quitar() {
      if (!grupo) return;
      scene.remove(grupo); grupo.traverse(w => { if (w.geometry && !Object.values(G).includes(w.geometry)) w.geometry.dispose(); if (w.isInstancedMesh) w.dispose(); const m = w.material; if (m && !Object.values(mats).includes(m)) m.dispose(); });
      Object.values(mats).forEach(m => m.dispose()); mats = {}; grupo = null; piso = null; animan = []; U.uCaus.value.w = 0; confeti = null;
    }
    function apagar() {
      quitar(); scene.fog = null; const { luz, contra, relleno, hemi } = luces;
      luz.color.copy(base.luz[0]); luz.intensity = base.luz[1]; contra.color.copy(base.contra[0]); contra.intensity = base.contra[1]; relleno.color.copy(base.relleno[0]); relleno.intensity = base.relleno[1]; hemi.color.copy(base.hemi[0]); hemi.groundColor.copy(base.hemi[1]); hemi.intensity = base.hemi[2];
      M = FIJO; quitarNiebla(); scene.environment = base.env; renderer.toneMapping = base.tono; recompilar(); renderer.setRenderTarget(null); Object.values(RT).forEach(r => r && r.dispose && r.dispose()); RT = {};
    }
    /** El tono de cine y la niebla cambian el sombreado de lo que ya estaba en la escena. */
    const recompilar = () => scene.traverse(w => { if (w.material) (Array.isArray(w.material) ? w.material : [w.material]).forEach(m => { m.needsUpdate = true; }); });
    function poner(d) {
      const lugar = d && LUGARES[d.lugar] ? d.lugar : null;
      if (!lugar || nivel === "baja" || fallo) { if (grupo) apagar(); actual = ""; listoPara = lugar ? d : null; return !!lugar; }
      const L = LUGARES[lugar], hora = L.techo ? "noche" : HORAS[d.hora] ? d.hora : "noche", clima = L.techo ? "" : CLIMAS[d.clima] ? d.clima : "", marco = Object.assign({}, FIJO, d.marco), firma = lugar + hora + clima + nivel + (d.datos ? d.datos.casillas.length : "") + Object.values(marco);
      if (firma === actual) return true;
      const primera = !grupo; quitar(); actual = firma; M = marco; listoPara = { lugar, hora: d.hora, clima: d.clima, datos: d.datos, marco: d.marco };
      try {
        const h = HORAS[hora], k = CLIMAS[clima], o = obrero(), contactos = []; grupo = new T.Group(); grupo.scale.setScalar(M.esc); grupo.position.set(M.x, M.y, M.z); grupo.rotation.y = M.giro; grupo.updateMatrixWorld(true); papeles = { ventanas: Math.max(h.ventanas, k && k.gris > 0.6 ? 0.6 : 0), nieva: clima === "nieve" };
        if (!U.uRuido.value) { texturas("tierra"); const d8 = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { d8[i * 4] = d8[i * 4 + 1] = d8[i * 4 + 2] = suave[i] * 255; d8[i * 4 + 3] = 255; } U.uRuido.value = textura(d8); }
        if (primera) { ponerNiebla(); renderer.toneMapping = T.NoToneMapping; if (!base.env) scene.environment = entorno(); }
        const cie = L.techo && lugar !== "nave" ? h.cielo.map(lin) : cielo(lugar === "nave" ? { ...h, cielo: [0x02030a, 0x050818, 0x0a1230] } : h, k), tono = k ? lin(k.tono).multiplyScalar(h.estrellas > 0.5 ? 0.25 : 0.8) : null;
        const bruma = L.techo ? lin(lugar === "concurso" ? 0x1a1c4c : lugar === "nave" ? 0x101a2c : 0x241a20) : lin(h.bruma); if (tono) bruma.lerp(tono, k.gris);
        scene.fog = new T.Fog(bruma, (L.techo ? 0.006 : h.densa * (k ? k.densa : 1)) * (L.densa || 1) / M.esc, 0); scene.fog.color.copy(bruma);
        U.uMojado.value = L.techo ? 0 : Math.max(k ? k.mojado || 0 : 0, L.mojado || 0); U.uLluvia.value = k && !L.techo ? k.lluvia || 0 : 0; U.uPulido.value = L.pulido; U.uPista.value = d.marco ? 0 : (L.pista || 0) * h.focos; U.uCaus.value.w = 0;
        // Luz: la clave viene del sol o la luna; bajo techo, de los reflectores. Los personajes conservan contraluz para despegarse.
        const { luz, contra, relleno, hemi } = luces, sol = k ? k.sol : 1; luz.color.copy(lin(L.techo ? 0xfff0dc : h.luz)); luz.intensity = L.techo ? 1.45 : Math.max(0.75, h.fuerza * sol); contra.color.set(L.techo ? 0xbcd0ff : h.disco); contra.intensity = L.techo ? 1.1 : 0.9 + h.fuerza * 0.3 * sol; relleno.intensity = 0.42; hemi.color.copy(cie[1]).lerp(new T.Color(1, 1, 1), 0.45); hemi.groundColor.copy(lin(h.suelo)); hemi.intensity = L.techo ? 0.42 : h.hemi + 0.12;
        scene.add(grupo); if (!L.sinPiso) pisar(new T.CircleGeometry(lugar === "nave" && !M.abierto ? 12.8 : L.techo ? 34 : 60, 64));
        L.arma({ o, contactos, cal: h.focos, nieva: papeles.nieva, cie, datos: d.datos, h: { ...h, fuerza: h.fuerza * sol } });
        if (d.datos && lugar !== "ciudad") camino(o, d.datos);
        if (U.uCaus.value.w) { const c = U.uCaus.value, p = V3(c.x, 0, c.y).applyMatrix4(grupo.matrixWorld); c.set(p.x, p.z, c.z * M.esc, c.w); }
        grupo.add(o.cerrar()); if (contactos.length) contacto(contactos);
        if (["lluvia", "tormenta", "nieve"].includes(clima)) cae(clima);
        if (clima === "tormenta" && !quieto) { const p = punto(-14, 22, -26, 0xbcd2ff, 0, 90); animan.push(t => { p.intensity = Math.max(0, Math.sin(t * 0.9) - 0.96) * (Math.sin(t * 47) > -0.2 ? 130 : 12); }); }
        recompilar(); mide = { desde: 0, n: 0, s: 0 };
      } catch (e) { console.error("escenario: no se pudo armar", lugar, e); fallo = true; apagar(); actual = ""; return false; }
      return true;
    }

    // ---------- Reflejo plano, brillo y tono de cine ----------
    let RT = {}, confeti = null; const cuadroCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), lamina = new T.Mesh(new T.PlaneGeometry(2, 2)), escL = new T.Scene(), tam = new T.Vector2(); lamina.frustumCulled = false; escL.add(lamina);
    const pase = (frag, uniforms) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 u;" + frag });
    const pBrillo = pase("uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-.5:.5,i<2?-.5:.5);vec3 c=min(texture2D(a,u+o*d).rgb,vec3(12.));if(!(c.r+c.g+c.b>=0.))c=vec3(0.);float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(1.35,3.,l)/(1.+l*.12);}gl_FragColor=vec4(s*.25,1.);}", { a: { value: null }, d: { value: new T.Vector2() } });
    const pBorra = pase("uniform sampler2D a;uniform vec2 d;void main(){vec3 s=texture2D(a,u).rgb*.227;s+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316;s+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}", { a: { value: null }, d: { value: new T.Vector2() } });
    const pFinal = pase(`uniform sampler2D a,b1,b2,b3;uniform float ex,velo,uT;vec3 aces(vec3 c){c*=ex/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){vec3 c=texture2D(a,u).rgb+texture2D(b1,u).rgb*.42+texture2D(b2,u).rgb*.4+texture2D(b3,u).rgb*.36;vec2 q=u-.5;c*=1.-dot(q,q)*.62;c*=1.-velo*smoothstep(.66,1.,u.y);c=aces(c);c=mix(c*12.92,1.055*pow(c,vec3(.41667))-.055,step(.0031308,c));
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5)-.5)/200.;gl_FragColor=vec4(c,1.);}`, { a: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, ex: { value: 1.35 }, velo: { value: 0.34 }, uT: U.uT });
    const pasar = (m, a) => { lamina.material = m; renderer.setRenderTarget(a); renderer.render(escL, cuadroCam); };
    function destinos() {
      renderer.getDrawingBufferSize(tam); const w = tam.x, h = tam.y, f = w + "x" + h + nivel; if (RT.f === f) return;
      Object.values(RT).forEach(r => r && r.dispose && r.dispose()); const op2 = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, hace = (k, z) => new T.WebGLRenderTarget(Math.max(2, w >> k), Math.max(2, h >> k), Object.assign({}, op2, z || { depthBuffer: false }));
      // `stencilBuffer` pide 24 bits de profundidad: con 16 los discos pegados al piso parpadean.
      const todo = Object.assign({}, op2, { stencilBuffer: true }); RT = { f, a: nivel === "alta" ? new T.WebGLMultisampleRenderTarget(w, h, todo) : new T.WebGLRenderTarget(w, h, todo), e: hace(nivel === "alta" ? 1 : 2, { stencilBuffer: true }), b1: hace(2), c1: hace(2), b2: hace(3), c2: hace(3), b3: hace(5), c3: hace(5) }; if (nivel === "alta") RT.a.samples = 4;
    }
    const camE = new T.PerspectiveCamera(), plano = new T.Plane(), pc = new T.Vector4(), qc = new T.Vector4(), voltea = new T.Matrix4().makeScale(1, -1, 1), derecha = new T.Matrix4().makeScale(-1, 1, 1), sesgo = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    /** Dibuja el mundo volteado en y = 0. Nada por debajo del piso entra (plano de corte oblicuo). */
    function espejo() {
      camera.updateMatrixWorld(true); voltea.elements[13] = 2 * M.y; camE.matrixAutoUpdate = false; camE.matrix.copy(voltea).multiply(camera.matrixWorld).multiply(derecha); camE.matrixWorld.copy(camE.matrix); camE.matrixWorldInverse.copy(camE.matrixWorld).invert(); camE.projectionMatrix.copy(camera.projectionMatrix);
      U.uEspejoM.value.copy(sesgo).multiply(camera.projectionMatrix).multiply(camE.matrixWorldInverse);
      plano.setFromNormalAndCoplanarPoint(V3(0, 1, 0), V3(0, M.y + 0.03, 0)).applyMatrix4(camE.matrixWorldInverse); pc.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant); const p = camE.projectionMatrix.elements;
      qc.set((Math.sign(pc.x) + p[8]) / p[0], (Math.sign(pc.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); pc.multiplyScalar(2 / pc.dot(qc)); p[2] = pc.x; p[6] = pc.y; p[10] = pc.z + 1; p[14] = pc.w; camE.projectionMatrixInverse.copy(camE.projectionMatrix).invert();
      const fuera = []; scene.traverse(w => { if (w.visible && (w.userData.sinEspejo || w.isLineSegments)) { w.visible = false; fuera.push(w); } });
      const su = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; U.uHayEspejo.value = 0; const pp = camera.parent, wu = scene.autoUpdate; camE.updateMatrixWorld = () => {}; renderer.setRenderTarget(RT.e); renderer.clear(); renderer.render(scene, camE); renderer.shadowMap.autoUpdate = su; scene.autoUpdate = wu; void pp;
      fuera.forEach(w => { w.visible = true; }); U.uEspejo.value = RT.e.texture; U.uHayEspejo.value = 1;
    }
    let vez = 0;
    function dibujar() {
      if (!grupo) { renderer.render(scene, camera); return; }
      destinos(); if (vez++ % 2 === 0) espejo(); // el reflejo se refresca un cuadro sí y uno no
      renderer.setRenderTarget(RT.a); renderer.clear(); renderer.render(scene, camera);
      const bor = (x, y) => { for (let i = 0; i < 2; i++) { pBorra.uniforms.a.value = x.texture; pBorra.uniforms.d.value.set((1 + i) / x.width, 0); pasar(pBorra, y); pBorra.uniforms.a.value = y.texture; pBorra.uniforms.d.value.set(0, (1 + i) / x.height); pasar(pBorra, x); } }, baja = (a, b) => { pBorra.uniforms.a.value = a.texture; pBorra.uniforms.d.value.set(1 / a.width, 1 / a.height); pasar(pBorra, b); };
      pBrillo.uniforms.a.value = RT.a.texture; pBrillo.uniforms.d.value.set(2 / RT.a.width, 2 / RT.a.height); pasar(pBrillo, RT.b1); bor(RT.b1, RT.c1); baja(RT.b1, RT.b2); bor(RT.b2, RT.c2); baja(RT.b2, RT.b3); bor(RT.b3, RT.c3);
      const u = pFinal.uniforms; u.a.value = RT.a.texture; u.b1.value = RT.b1.texture; u.b2.value = RT.b2.texture; u.b3.value = RT.b3.texture; u.ex.value = renderer.toneMappingExposure; pasar(pFinal, null);
    }
    /** Cada cuadro. `oc`: [x, z, radio, fuerza] de lo que se apoya en el piso; `giro`: cuánto rodeó la cámara (modo mesa). */
    function cuadro(t, dt, e = {}) {
      if (!grupo) return; U.uT.value = quieto ? 3 : t % 3600; scene.fog.far = U.uT.value;
      animan.forEach(f => f(t)); (e.oc || []).slice(0, MAX_OC).forEach((x, i) => U.uOc.value[i].set(...x)); for (let i = Math.min(MAX_OC, (e.oc || []).length); i < MAX_OC; i++) U.uOc.value[i].w = 0;
      grupo.rotation.y = M.giro + (e.giro || 0); if (confeti) confeti(dt);
      medir(t, dt, e.bruto == null ? dt : e.bruto);
    }
    let malas = 0;
    function medir(t, dt, bruto) {
      if (pide || document.hidden) return; if (bruto > 0.25) { mide = { desde: t + 1.5, n: 0, s: 0 }; return; } if (!mide.desde) { mide.desde = t + 3; return; } if (t < mide.desde) return;
      mide.n++; mide.s += bruto; if (mide.s < 4) return; const fps = mide.n / mide.s; mide = { desde: t, n: 0, s: 0 };
      if (fps >= (nivel === "alta" ? op.minimo || 40 : op.minimo ? op.minimo * 0.75 : 20)) { malas = 0; return; }
      if (++malas < (nivel === "alta" ? 2 : 3)) return; malas = 0; // un tropiezo suelto no baja la calidad
      nivel = nivel === "alta" ? "media" : "baja"; console.info("escenario: calidad", nivel, Math.round(fps) + " cps"); try { raiz.sessionStorage.setItem(CLAVE, "media"); /* la foto no se recuerda: el siguiente juego lo vuelve a intentar */ } catch (x) { /* sin almacenamiento */ }
      const d = listoPara; if (nivel === "baja") poner(d); else actual = actual.replace("alta", "media"); if (op.alBajar) op.alBajar();
    }
    /** Confeti: el de la página queda detrás del escenario. */
    function fiesta() {
      if (!grupo || quieto || confeti) return; const n = 150, w = new T.InstancedMesh(new T.PlaneGeometry(0.17, 0.11), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.4 }), n), p = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), uno = V3(1, 1, 1); w.frustumCulled = false;
      for (let i = 0; i < n; i++) { p.push({ x: (Math.random() - 0.5) * 13, y: 6.5 + Math.random() * 5, z: -4 + Math.random() * 7, v: 1.6 + Math.random() * 1.4, g: Math.random() * 6 }); w.setColorAt(i, lin(FIESTA[i % 5])); } const g = grupo; g.add(w); let r = 0;
      confeti = dt => { r += dt; p.forEach((k, i) => { k.y -= k.v * dt; w.setMatrixAt(i, m.compose(V3(k.x + Math.sin(r * 2 + k.g) * 0.3, Math.max(0.03, k.y), k.z), q.setFromEuler(e.set(k.y > 0.03 ? r * 4 + k.g : Math.PI / 2, k.g + r, 0)), uno)); }); w.instanceMatrix.needsUpdate = true; if (r > 7) { g.remove(w); w.geometry.dispose(); w.material.dispose(); w.dispose(); confeti = null; } };
    }
    return { poner, cuadro, dibujar, fiesta, get activo() { return !!grupo; }, get nivel() { return nivel; }, get techo() { return !!(grupo && LUGARES[listoPara.lugar].techo); }, get vuelta() { return !!(grupo && LUGARES[listoPara.lugar].vuelta); }, lugares: Object.keys(LUGARES), mat, obrero, U };
  }
  raiz.EscenarioALV = { crear, texturas, ACABADOS };
})(window);
