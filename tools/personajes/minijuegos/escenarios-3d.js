// Los escenarios de ALVacío dibujados con piezas: ring, rascacielos y avión. Qué losas tiene cada uno, cuándo se caen y qué
// viento hace lo dice src/personajes/minijuegos/escenarios.ts; aquí solo se pinta. La azotea redonda es EscenaMJ.azotea.
import { avisa, losasDe, MEDIO_RING, puesta, VIAS } from "/src/personajes/minijuegos/escenarios.ts";

const T = window.THREE;
const col = c => new T.Color(c).convertSRGBToLinear();
const mat = (c, mas) => EscenaMJ.conRelieve(new T.MeshStandardMaterial({ color: col(c).multiplyScalar(EscenaMJ.conLuz()), roughness: 0.62, ...mas }), mas?.metalness ? "metal" : "concreto", 0.6);
const caja = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const tubo = (r, r2, l, m, lados = 20) => { const o = new T.Mesh(new T.CylinderGeometry(r, r2, l, lados), m); o.castShadow = o.receiveShadow = true; return o; };
const cara = (texto, fondo, tinta) => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = fondo; g.fillRect(0, 0, 256, 256); g.strokeStyle = tinta; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
  g.fillStyle = tinta; g.font = `italic 900 ${texto.length > 1 ? 104 : 170}px "Barlow Condensed",Impact,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texto, 122, 138);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
};

/** @returns {{ avance(k: number, dt: number): void, viento(v: {x:number,z:number}, dt: number): void, quitar(): void }} */
export function armarEscenario(scene, id, talla = 1) {
  const g = new T.Group(), giran = [], nubes = [], sueltas = [], cuerdas = [], losas = losasDe(id); let tren = null;
  const fondo = scene.children.filter(o => o.userData.ciudad); // en el avión no hay edificios: se va volando
  if (id === "avion") fondo.forEach(o => { o.visible = false; });
  // ---------- Losas ----------
  const colores = { lona: [0xf1f4fb, 0xdfe6f5], techo: [0x5c6272, 0x4d5363], tubo: [0xf4f6fb, 0xe6eaf4], ala: [0xd3dae8, 0xc3ccdd], balsa: [0x30c9ce, 0x49d9d1], gajo: [0xe83e55, 0xffc43d], roca: [0x5b5260, 0x8b5141], cubierta: [0x825238, 0x9a6746], anden: [0xb4bac8, 0xa4abbb] }[losas[0].parte];
  const piezas = losas.map((l, i) => {
    const p = new T.Group(); p.position.set(l.x, 0, l.z);
    const par = Math.round(l.x / l.w) + Math.round(l.z / l.d) & 1, m = mat(l.parte === "ala" ? [0xd3dae8, 0xc3ccdd][par] : colores[par]);
    const alto = l.parte === "ala" ? 0.42 : l.parte === "tubo" ? 0.16 : l.parte === "balsa" ? 0.48 : l.parte === "gajo" ? 0.56 : l.parte === "roca" ? 0.8 : l.parte === "cubierta" ? 0.45 : 0.7;
    p.add(caja(l.w - 0.05, alto, l.d - 0.05, m, 0, -alto / 2, 0));
    if (l.parte === "tubo") {
      const c = tubo(2.35, 2.35, l.w - 0.02, mat(0xf4f6fb), 28); c.rotation.z = Math.PI / 2; c.position.y = -2.35; p.add(c);
      p.add(caja(l.w - 0.02, 0.34, 4.74, mat(0xe8242f), 0, -2.1, 0));
      for (const s of [-1, 1]) p.add(caja(0.62, 0.5, 0.1, mat(0x16305c, { roughness: 0.2 }), 0, -1.4, s * 2.13));
    }
    g.add(p);
    return { l, p, m, base: m.color.clone(), i, vy: 0 };
  });
  const de = (x, z) => piezas.reduce((a, b) => (Math.hypot(b.l.x - x, b.l.z - z) < Math.hypot(a.l.x - x, a.l.z - z) ? b : a));
  const letrero = (p, texto, fondo2, tinta, w) => { const o = new T.Mesh(new T.PlaneGeometry(w, w), new T.MeshStandardMaterial({ map: cara(texto, fondo2, tinta), roughness: 0.7 })); o.rotation.x = -Math.PI / 2; o.position.y = 0.012; o.receiveShadow = true; g.add(o); return { o, p }; };

  // ---------- Lo de cada uno ----------
  if (id === "ring") {
    const R = MEDIO_RING + 0.3, colorEsquina = [0xe8242f, 0xf4f6fb, 0x1f63f2, 0xf4f6fb];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z], i) => {
      const po = tubo(0.17, 0.2, 2, mat(0x2a2f42)); po.position.set(x * R, 1, z * R); g.add(po); sueltas.push(po);
      const c = caja(0.42, 1.15, 0.42, mat(colorEsquina[i]), x * (R - 0.16), 1.1, z * (R - 0.16)); g.add(c); sueltas.push(c);
    });
    [0.62, 1.12, 1.62].forEach((y, k) => [[0, -R, 0], [0, R, 0], [-R, 0, 1], [R, 0, 1]].forEach(([x, z, gira]) => {
      const c = tubo(0.055, 0.055, R * 2, mat([0xe8242f, 0xffffff, 0x1f63f2][k], { emissive: col([0x5a0a10, 0x333333, 0x0c2560][k]) }), 8);
      if (gira) c.rotation.x = Math.PI / 2; else c.rotation.z = Math.PI / 2; c.position.set(x, y, z); g.add(c); cuerdas.push(c); sueltas.push(c);
    }));
    // Faldón y la torre que lo sostiene.
    const torre = EscenaMJ.edificio(8, 60, 8, 1); torre.position.y = -0.75; g.add(torre);
    [[-1, 0xffe9a8], [1, 0xa8d4ff]].forEach(([s, c]) => { const f = new T.SpotLight(col(c), 1.1, 40, 0.5, 0.6); f.position.set(s * 9, 15, 4); f.target.position.set(0, 0, 0); g.add(f, f.target); });
  } else if (id === "rascacielos") {
    const torre = EscenaMJ.edificio(9, 70, 9, 2); torre.position.y = -0.75; g.add(torre);
    piezas.forEach(k => { if (Math.abs(k.l.x) > 4 && Math.abs(k.l.z) > 4) { const f = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), new T.MeshBasicMaterial({ color: 0xff3b30 })); f.position.set(Math.sign(k.l.x) * 0.9, 0.14, Math.sign(k.l.z) * 0.9); k.p.add(f); } });
  } else if (id === "avion") {
    const nariz = new T.Mesh(new T.SphereGeometry(2.35, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe8242f)); nariz.scale.set(1, 1.5, 1); nariz.rotation.z = Math.PI / 2; nariz.position.set(-1, -2.35, 0); de(-9, 0).p.add(nariz);
    const vidrio = caja(0.1, 0.7, 2, mat(0x16305c, { roughness: 0.15 }), -1.5, -0.95, 0); vidrio.rotation.z = -0.5; de(-9, 0).p.add(vidrio);
    const cola = de(9, 0).p, cono = tubo(2.35, 0.8, 3.4, mat(0xf4f6fb), 28); cono.rotation.z = Math.PI / 2; cono.position.set(2.7, -2.35, 0); cola.add(cono);
    const aleta = caja(2, 3.2, 0.3, mat(0xe8242f), 2.9, 0.4, 0); aleta.rotation.z = -0.35; cola.add(aleta, caja(1.5, 0.22, 6.4, mat(0xe8242f), 3.3, -1.1, 0));
    for (const s of [-1, 1]) {
      const p = de(0, s * 5.2).p, motor = tubo(0.62, 0.5, 2, mat(0xffd21a)); motor.rotation.z = Math.PI / 2; motor.position.set(-1.3, -0.95, 0);
      const heli = new T.Group(); for (let i = 0; i < 3; i++) { const a = caja(0.08, 2.1, 0.2, mat(0x2a2f42)); a.rotation.x = (i / 3) * Math.PI; heli.add(a); } heli.position.set(-2.4, -0.95, 0); p.add(motor, heli); giran.push(heli);
    }
    // Nubes que pasan hacia la cola: se siente que va volando.
    const hoja = document.createElement("canvas"); hoja.width = hoja.height = 128; const h = hoja.getContext("2d");
    [[42, 74, 34], [70, 58, 38], [92, 76, 28]].forEach(([x, y, r]) => { const d = h.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, "rgba(255,255,255,.8)"); d.addColorStop(1, "rgba(255,255,255,0)"); h.fillStyle = d; h.fillRect(0, 0, 128, 128); });
    const tx = new T.CanvasTexture(hoja);
    for (let i = 0; i < 30; i++) {
      const n = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, opacity: 0.35 + Math.random() * 0.4, depthWrite: false, fog: false })), t = 8 + Math.random() * 16;
      n.scale.set(t * 1.7, t, 1); n.position.set((Math.random() - 0.5) * 130, -9 - Math.random() * 16, (Math.random() - 0.6) * 70); n.userData.v = 16 + Math.random() * 12; g.add(n); nubes.push(n);
    }
  } else if (id === "alberca") {
    const agua = mat(0x168eb0, { transparent: true, opacity: 0.8, metalness: 0.15 });
    const poza = new T.Mesh(new T.CylinderGeometry(7.1, 7.1, 0.14, 48), agua); poza.position.y = -0.62; g.add(poza);
    piezas.forEach((q, i) => { q.m.color.set(col(i % 2 ? 0x30c9ce : 0x49d9d1)); const flotador = tubo(0.28, 0.28, 0.12, mat(0xffcf2e), 12); flotador.rotation.x = Math.PI / 2; flotador.position.set(0, 0.27, 0); q.p.add(flotador); });
  } else if (id === "feria") {
    piezas.forEach((q, i) => { q.m.color.set(col([0xe83e55, 0xffc43d, 0x39b9a0, 0x5a74d6][i % 4])); });
    const eje = tubo(0.48, 0.48, 3.8, mat(0xffd441), 16); eje.position.y = 1.8; g.add(eje);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, poste = tubo(0.09, 0.09, 2.6, mat(0xffcf2e), 8); poste.position.set(Math.cos(a) * 4, 1.3, Math.sin(a) * 4); g.add(poste); }
  } else if (id === "volcan") {
    piezas.forEach((q, i) => { q.m.color.set(col(i % 3 ? 0x5b5260 : 0x8b5141)); const lava = new T.Mesh(new T.BoxGeometry(q.l.w * 0.62, 0.06, q.l.d * 0.62), mat(0xff5729, { emissive: col(0xc52b0b) })); lava.position.y = 0.02; q.p.add(lava); });
    const brillo = new T.Mesh(new T.ConeGeometry(4.2, 4.8, 8), mat(0x783c37)); brillo.position.set(0, -2.7, 0); g.add(brillo);
  } else if (id === "barco") {
    piezas.forEach(q => { q.m.color.set(col(0x825238)); const raya = caja(q.l.w * 0.7, 0.07, 0.12, mat(0xffcf75), 0, 0.03, 0); q.p.add(raya); });
    const proa = new T.Mesh(new T.ConeGeometry(2.2, 5, 4), mat(0x6d3f2a)); proa.rotation.z = Math.PI / 2; proa.position.x = 4.2; g.add(proa);
    [-1, 1].forEach(z => { const baranda = caja(7.2, 0.18, 0.2, mat(0xffd29b), 0, 1, z * 3.2); g.add(baranda); });
  } else if (id === "tren") {
    tren = estacion(g);
  }
  const centro = id === "ring" ? letrero(null, "ALV", "#f1f4fb", "#e8242f", 3.4) : id === "rascacielos" ? letrero(null, "H", "#4d5363", "#ffd21a", 2.1) : null;
  if (centro && id === "ring") centro.o.material.transparent = true;

  // ---------- Rayas de viento ----------
  const rayas = [], mr = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 22; i++) { const r = new T.Mesh(new T.BoxGeometry(2.2, 0.03, 0.03), mr); r.position.set((Math.random() - 0.5) * 16, 0.4 + Math.random() * 3, (Math.random() - 0.5) * 14); g.add(r); rayas.push(r); }

  g.scale.set(talla, 1, talla); scene.add(g);
  let rotas = false, reloj = 0;
  const rojo = col(0xff2a1a);
  return {
    avance(k, dt) {
      reloj += dt;
      for (const q of piezas) {
        const esta = puesta(q.l, k), va = avisa(q.l, k);
        q.m.color.copy(q.base); if (va) q.m.color.lerp(rojo, 0.55 + 0.45 * Math.sin(reloj * 22));
        q.p.position.y = esta ? (va ? Math.sin(reloj * 40) * 0.03 : 0) : q.p.position.y;
        if (!esta && q.p.visible) { q.vy -= 20 * dt; q.p.position.y += q.vy * dt; q.p.rotation.x += dt * (q.i % 2 ? 1.1 : -0.9); q.p.rotation.z += dt * 0.7; if (q.p.position.y < -45) q.p.visible = false; }
        if (esta) { q.vy = 0; q.p.visible = true; q.p.rotation.set(0, 0, 0); }
      }
      // Las cuerdas y los postes se van en cuanto empieza a encogerse.
      const fuera = k >= 0;
      if (fuera !== rotas) { rotas = fuera; sueltas.forEach(s => { s.userData.y ??= s.position.y; s.userData.vy = 2 + Math.random() * 3; s.visible = true; if (!fuera) { s.position.y = s.userData.y; } }); }
      if (fuera) sueltas.forEach(s => { if (!s.visible) return; s.userData.vy -= 20 * dt; s.position.y += s.userData.vy * dt; s.position.x *= 1 + dt * 0.5; s.position.z *= 1 + dt * 0.5; if (s.position.y < -30) s.visible = false; });
      giran.forEach(h => { h.rotation.x += dt * 26; });
      nubes.forEach(n => { n.position.x += n.userData.v * dt; if (n.position.x > 68) n.position.x = -68; });
    },
    viento(v, dt) {
      const f = Math.hypot(v.x, v.z); mr.opacity += (Math.min(0.5, f * 0.22) - mr.opacity) * Math.min(1, dt * 6);
      if (mr.opacity < 0.02) return;
      const a = Math.atan2(v.x, v.z) - Math.PI / 2;
      rayas.forEach(r => { r.rotation.y = a; r.position.x += (v.x / (f || 1)) * 22 * dt; r.position.z += (v.z / (f || 1)) * 22 * dt; if (Math.abs(r.position.x) > 9) r.position.x = -Math.sign(r.position.x) * 9; if (Math.abs(r.position.z) > 8) r.position.z = -Math.sign(r.position.z) * 8; });
    },
    /** Estación: mueve el tren a donde diga trenEn(). */
    tren(t, dt) { tren?.(t, dt); },
    quitar() { scene.remove(g); fondo.forEach(o => { o.visible = true; }); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); },
  };
}

/**
 * La estación (Elías, 26 dic 2026): el andén al frente, las vías al fondo y más abajo, un túnel a cada lado y el tren que cruza.
 * Las medidas son las de VIAS, para que el dibujo y el golpe coincidan. Devuelve la función que mueve el tren.
 */
function estacion(g) {
  const V = VIAS, S = -V.hondo, muro = V.fondo - 0.25, concreto = mat(0x8b93a6), oscuro = mat(0x2a2f42), rojo = mat(0xe8242f), blanco = mat(0xf4f6fb), amarillo = mat(0xffcf2e), acero = mat(0xc9d2e2, { metalness: 0.6, roughness: 0.3 });
  const medio = (V.borde + V.fondo) / 2, hondoVia = V.borde - V.fondo;
  // Andén: cuerpo de concreto y su orilla amarilla de advertencia.
  g.add(caja(V.lado * 2, 7, V.frente - V.borde - 0.06, concreto, 0, -4.2, (V.frente + V.borde) / 2));
  g.add(caja(V.lado * 2, 0.03, 0.34, amarillo, 0, 0.012, V.borde + 0.42), caja(V.lado * 2, 0.16, 0.12, blanco, 0, -0.08, V.borde + 0.05));
  // Vías: balasto, durmientes y rieles sobre un viaducto.
  g.add(caja(84, 0.9, hondoVia + 0.5, mat(0x4a4038), 0, S - 0.45, medio), caja(84, 1.6, hondoVia + 0.9, oscuro, 0, S - 1.7, medio));
  for (let x = -33; x <= 33; x += 11) g.add(caja(2.4, 40, 2.6, concreto, x, S - 22, medio));
  const n = 76, dur = new T.InstancedMesh(new T.BoxGeometry(0.42, 0.1, V.ancho), mat(0x7a4f33), n), m4 = new T.Matrix4(); for (let i = 0; i < n; i++) dur.setMatrixAt(i, m4.setPosition((i - n / 2) * 1.05, S + 0.04, V.eje)); dur.receiveShadow = true; g.add(dur);
  for (const s of [-1, 1]) g.add(caja(84, 0.14, 0.12, acero, 0, S + 0.15, V.eje + s * 0.95));
  // Muro del fondo con su franja, sus carteles y sus lámparas.
  g.add(caja(V.lado * 2 + 5, 2.9, 0.4, mat(0x2f6fb5), 0, S + 1.45, muro), caja(V.lado * 2 + 5, 0.34, 0.46, blanco, 0, S + 2.95, muro));
  const cartel = (texto, x, w, fondo, tinta) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 160; const k = c.getContext("2d"); k.fillStyle = fondo; k.fillRect(0, 0, 512, 160); k.strokeStyle = tinta; k.lineWidth = 10; k.strokeRect(9, 9, 494, 142);
    k.fillStyle = tinta; k.font = 'italic 900 104px "Barlow Condensed",Impact,sans-serif'; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText(texto, 256, 86, 460);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const o = new T.Mesh(new T.PlaneGeometry(w, w * 0.31), new T.MeshBasicMaterial({ map: t })); o.position.set(x, S + 1.95, muro + 0.22); g.add(o);
  };
  cartel("ESTACIÓN ALV", 0, 5.4, "#f4f6fb", "#c4141f"); cartel("SALIDA", -6.4, 2.7, "#12305c", "#ffd21a"); cartel("SALIDA", 6.4, 2.7, "#12305c", "#ffd21a");
  // Túneles: el tren sale de uno y se mete en el otro.
  for (const s of [-1, 1]) {
    const x = s * (V.lado + 2.6 + 15), z = V.eje;
    g.add(caja(30, 0.7, V.ancho + 2, oscuro, x, S + 4.35, z), caja(30, 4.2, 0.5, oscuro, x, S + 2, z - V.ancho / 2 - 0.75), caja(30, 4.2, 0.5, oscuro, x, S + 2, z + V.ancho / 2 + 0.75));
    g.add(caja(0.5, 0.9, V.ancho + 2.4, amarillo, s * (V.lado + 2.7), S + 4.5, z));
    const fondo = new T.Mesh(new T.PlaneGeometry(V.ancho + 1, 4.2), new T.MeshBasicMaterial({ color: 0x05060d, side: T.DoubleSide })); fondo.rotation.y = Math.PI / 2; fondo.position.set(s * (V.lado + 9), S + 2, z); fondo.userData.telon = true; g.add(fondo);
  }
  // Semáforos: parpadean cuando ya viene.
  const luces = [-1, 1].map(s => { const p = tubo(0.09, 0.11, 3.4, oscuro, 8); p.position.set(s * (V.lado - 0.35), 1.7, V.borde + 0.28); const f = new T.Mesh(new T.SphereGeometry(0.27, 14, 10), new T.MeshBasicMaterial({ color: 0x38101a })); f.position.set(s * (V.lado - 0.35), 3.35, V.borde + 0.46); g.add(p, caja(0.72, 0.8, 0.3, oscuro, s * (V.lado - 0.35), 3.35, V.borde + 0.28), f); return f.material; });
  // El tren: el frente en x = 0 y los vagones hacia atrás.
  const tr = new T.Group(), vidrio = mat(0x9fe3ff, { emissive: col(0x3a7fa0), roughness: 0.2 }), w = V.ancho - 0.5, piso = S + 0.45, largoV = V.largo / 3;
  for (let i = 0; i < 3; i++) {
    const cx = -largoV * (i + 0.5), l = largoV - 0.35;
    tr.add(caja(l, 1.15, w, rojo, cx, piso + 0.6, 0), caja(l, 1.25, w - 0.04, blanco, cx, piso + 1.8, 0), caja(l, 0.32, w + 0.04, amarillo, cx, piso + 1.12, 0), caja(l - 0.3, 0.3, w - 0.5, oscuro, cx, piso + 2.55, 0));
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) tr.add(caja(1.15, 0.75, 0.06, vidrio, cx + (k - 1.5) * 1.65, piso + 1.85, s * (w / 2)));
    for (const a of [-1, 1]) for (const s of [-1, 1]) { const r = tubo(0.36, 0.36, 0.18, oscuro, 14); r.rotation.x = Math.PI / 2; r.position.set(cx + a * 2.4, S + 0.5, s * 0.95); tr.add(r); }
  }
  tr.add(caja(0.08, 0.95, w - 0.7, vidrio, -0.16, piso + 1.9, 0), caja(0.5, 0.45, w + 0.1, amarillo, 0.02, piso + 0.18, 0));
  const faro = new T.MeshBasicMaterial({ color: 0xfff6cf }); for (const s of [-1, 1]) { const f = new T.Mesh(new T.SphereGeometry(0.22, 12, 8), faro); f.position.set(-0.12, piso + 0.85, s * 0.8); tr.add(f); }
  tr.position.set(0, 0, V.eje); tr.visible = false; g.add(tr);
  let reloj = 0; const on = new T.Color(0xff2a1a), off = new T.Color(0x38101a);
  return (t, dt) => {
    reloj += dt; tr.visible = t.fase === "pasa";
    if (tr.visible) { tr.position.x = t.x; tr.position.y = Math.sin(reloj * 60) * 0.02; tr.rotation.y = t.va === 1 ? 0 : Math.PI; }
    luces.forEach((l, i) => l.color.copy(t.fase !== "nada" && Math.floor(reloj * 5 + i) % 2 ? on : off));
  };
}

/** Aro que se abre en el piso: la onda de un poder o la caída de un supersalto. */
export function anilloDeOnda(scene, x, y, z, r, color) {
  const m = new T.MeshBasicMaterial({ color: col(color), transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide });
  const o = new T.Mesh(new T.RingGeometry(0.78, 1, 48), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y + 0.08, z); scene.add(o);
  let t = 0;
  return dt => { t += dt / 0.38; const k = 1 - (1 - Math.min(1, t)) ** 2; o.scale.setScalar(0.4 + r * k); m.opacity = 0.85 * (1 - Math.min(1, t)); if (t < 1) return true; scene.remove(o); o.geometry.dispose(); m.dispose(); return false; };
}
