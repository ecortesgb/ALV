// Cubrirse (R1) y apuntar a un rival (L1), para ALVacío y Piso falso: lo que mandan los controles y cómo se ve en la TV.
// Las reglas están en src/personajes/minijuegos/cuarto.ts; aquí solo se dibuja el escudo y el aro bajo quien está en la mira.
import { dejarDeFijar, fijar } from "/src/personajes/minijuegos/cuarto.ts";

export function crearDefensa(escena, cuarto) {
  const T = THREE, dibujos = new Map(); // jugador → { escudo, mira }
  const casco = new T.CylinderGeometry(1, 1, 1, 6, 1, true, -Math.PI / 3, Math.PI * 2 / 3);
  function de(j) {
    let d = dibujos.get(j.id); if (d) return d;
    const escudo = new T.Mesh(casco, new T.MeshBasicMaterial({ color: new T.Color(j.color.claro).convertSRGBToLinear(), transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
    escudo.add(new T.LineSegments(new T.EdgesGeometry(casco), new T.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9 })));
    const mira = EscenaMJ.aro(j.color.base, 1); escena.scene.add(escudo, mira);
    dibujos.set(j.id, d = { escudo, mira, brillo: 0 }); return d;
  }
  return {
    /** ¿Era un botón de apuntar? Entonces ya quedó. */
    boton(id, d) {
      if (d.b === "fijar") fijar(cuarto, id, d.x, d.z); else if (d.b === "nofijar") dejarDeFijar(cuarto, id); else return false;
      return true;
    },
    /** Un golpe dio en el escudo: destella. */
    pega(id) { const d = dibujos.get(id); if (d) d.brillo = 1; },
    quitar(id) { const d = dibujos.get(id); if (!d) return; escena.scene.remove(d.escudo, d.mira); [d.escudo, d.escudo.children[0], d.mira].forEach(o => o.material.dispose()); d.escudo.children[0].geometry.dispose(); d.mira.geometry.dispose(); dibujos.delete(id); },
    extra: () => ({
      fijados: Object.fromEntries([...cuarto.cuerpos.values()].filter(c => c.fija).map(c => [c.id, c.fija])),
      cargan: [...cuarto.cuerpos.values()].filter(c => c.agarra).map(c => c.id),
    }),
    /** Cada cuadro; `ver`: si la partida sigue (en el podio no se dibuja nada). */
    cuadro(dt, jugadores, ver) {
      jugadores.forEach(j => {
        const c = cuarto.cuerpos.get(j.id); if (!j.figura || !c) return;
        const cubre = ver && c.anim === "cubre", o = ver && c.fija ? cuarto.cuerpos.get(c.fija) : null;
        if (!cubre && !o && !dibujos.has(j.id)) return;
        const d = de(j), alto = Math.min(j.figura.alto(), 6), r = c.radio + 0.45;
        d.escudo.visible = cubre; d.mira.visible = !!o && !o.cayendo;
        d.brillo = Math.max(0, d.brillo - dt * 3); d.escudo.material.opacity = 0.3 + d.brillo * 0.6;
        d.escudo.scale.set(r, alto * 0.85, r); d.escudo.position.set(c.x, c.y + alto * 0.48, c.z); d.escudo.rotation.y = c.rot;
        if (o) { const k = 1.35 + Math.sin(cuarto.t / 130) * 0.08; d.mira.scale.setScalar((o.radio + 0.35) * k); d.mira.position.set(o.x, o.y + 0.06, o.z); }
      });
    },
  };
}
