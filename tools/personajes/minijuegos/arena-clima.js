// Los cinco climas de la Arena (`reglas.clima`). Solo cambia lo que se ve; «dia» es la luz de siempre.
// cielo: cH horizonte, cM medio, cA alto, cS resplandor del sol, cB y cD sombra y luz de las nubes, cN disco del sol o la luna.
const T = window.THREE;
export const CLIMAS = {
  dia: { sol: [0.62, 0.62, 0.4], luz: [0xffdcae, 3.1], hemi: [0xc4d8f2, 0xb09a80, 0.62], exposicion: 0.94, bruma: [0.63, 0.64, 0.64], cubre: 0.85, faroles: 0,
    cielo: { cH: [0.86, 0.71, 0.55], cM: [0.33, 0.55, 0.8], cA: [0.075, 0.22, 0.52], cS: [1, 0.62, 0.28], cB: [0.58, 0.6, 0.68], cD: [1.25, 1.08, 0.92], cN: [14, 10, 6] } },
  tarde: { sol: [0.74, 0.36, 0.46], luz: [0xffa848, 3], hemi: [0xb9a8e0, 0x6e4c28, 0.52], exposicion: 0.88, bruma: [0.7, 0.47, 0.36], cubre: 0.8, faroles: 0.55,
    cielo: { cH: [1.05, 0.56, 0.24], cM: [0.62, 0.46, 0.6], cA: [0.12, 0.2, 0.46], cS: [1.5, 0.66, 0.2], cB: [0.55, 0.34, 0.5], cD: [1.5, 0.82, 0.48], cN: [18, 9, 3] } },
  noche: { sol: [-0.45, 0.62, 0.42], luz: [0x9db6ff, 1.25], hemi: [0x6c86cc, 0x33384e, 0.62], exposicion: 1.12, bruma: [0.035, 0.055, 0.11], cubre: 0.55, faroles: 1, estrellas: 1,
    cielo: { cH: [0.055, 0.09, 0.19], cM: [0.02, 0.038, 0.11], cA: [0.004, 0.008, 0.035], cS: [0.16, 0.22, 0.4], cB: [0.03, 0.04, 0.08], cD: [0.14, 0.17, 0.27], cN: [3.2, 3.5, 4] } },
  lluvia: { sol: [0.5, 0.75, 0.3], luz: [0xb9c6da, 1.15], hemi: [0xb4c2da, 0x6a655c, 0.82], exposicion: 0.9, bruma: [0.34, 0.39, 0.46], cubre: 1, faroles: 0.5, niebla: [30, 300],
    cielo: { cH: [0.42, 0.47, 0.55], cM: [0.27, 0.32, 0.41], cA: [0.13, 0.17, 0.25], cS: [0, 0, 0], cB: [0.2, 0.23, 0.3], cD: [0.5, 0.54, 0.62], cN: [0, 0, 0] } },
  niebla: { sol: [0.45, 0.7, 0.35], luz: [0xece6d8, 1.25], hemi: [0xdbe1ea, 0x99948a, 0.82], exposicion: 0.9, bruma: [0.6, 0.64, 0.68], cubre: 0, faroles: 0.4, niebla: [16, 160],
    cielo: { cH: [0.6, 0.64, 0.68], cM: [0.6, 0.64, 0.68], cA: [0.5, 0.56, 0.65], cS: [0.25, 0.2, 0.12], cB: [0.6, 0.64, 0.68], cD: [0.7, 0.72, 0.74], cN: [1.5, 1.4, 1.2] } },
};

/** Luz de los faroles sin lámparas de verdad (saldrían carísimas): un charco de luz en el piso y un halo en el foco. */
export function crearFocos(scene, focos) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, "rgba(255,255,255,1)"); d.addColorStop(0.35, "rgba(255,255,255,.45)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  const t = new T.CanvasTexture(c), suma = { map: t, color: 0xffb257, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false };
  const charcos = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ ...suma, polygonOffset: true, polygonOffsetFactor: -3 }), Math.max(1, focos.length)), m4 = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), e = new T.Vector3();
  focos.forEach(([x, , z, r], i) => charcos.setMatrixAt(i, m4.compose(p.set(x, 0.09, z), q, e.set(r, 1, r)))); charcos.count = focos.length; charcos.frustumCulled = false;
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(focos.flatMap(f => f.slice(0, 3)), 3));
  const halos = new T.Points(geo, new T.PointsMaterial({ ...suma, size: 2.8 })); halos.frustumCulled = false; charcos.renderOrder = halos.renderOrder = 22; scene.add(charcos, halos);
  return { /** Apaga los faroles que caen en esa caja. Regresa cómo volver a prenderlos. */ apaga(b) {
    const vuelve = []; focos.forEach(([x, , z], i) => {
      if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return; const y = geo.attributes.position.getY(i), antes = new T.Matrix4(); if (y < -100) return; charcos.getMatrixAt(i, antes);
      const pon = (m, alto) => { charcos.setMatrixAt(i, m); charcos.instanceMatrix.needsUpdate = true; geo.attributes.position.setY(i, alto); geo.attributes.position.needsUpdate = true; };
      pon(m4.makeScale(0, 0, 0), -999); vuelve.push(() => pon(antes, y));
    }); return vuelve;
  }, pon(f) { charcos.visible = halos.visible = f > 0; charcos.material.opacity = 0.55 * f; halos.material.opacity = 0.9 * f; } };
}
