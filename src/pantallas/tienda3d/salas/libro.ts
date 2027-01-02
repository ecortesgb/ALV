// Las dos páginas del libro abierto que se ven en el rincón de lectura.
import { LETRA } from "../local";
import type { CartaAlbum } from "../../coleccionDatos";
export function paginas(T: any, t: any, L: any, cara: (c: CartaAlbum) => Promise<HTMLCanvasElement>, personas: CartaAlbum[], artes: CartaAlbum[]) {
  { const hoja = async (l: number, cs: CartaAlbum[]) => { const [c, x] = t.lienzo(900, 1180); x.fillStyle = "#f3ead6"; x.fillRect(0, 0, 900, 1180); x.fillStyle = "#7a2b1d"; x.font = LETRA(64); x.fillText(l < 0 ? "Marvel" : "Artes", 50, 84); await Promise.all(cs.map(async (a, i) => { const X = 46 + (i % 3) * 276, Y = 120 + Math.floor(i / 3) * 350; x.fillStyle = "#ded2b6"; x.fillRect(X, Y, 256, 336); if (i % 4 === 2) { x.fillStyle = "#a8997a"; x.font = LETRA(44); x.textAlign = "center"; x.fillText("Falta", X + 128, Y + 180); x.textAlign = "left"; } else x.drawImage(await cara(a), X + 12, Y + 6, 232, 324); }));
      const g = new T.PlaneGeometry(1.24, 1.62, 18, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) * l + .62) / 1.24; p.setZ(i, Math.sin(Math.min(1, u * 1.35) * Math.PI) * .09 + .02); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t.deLienzo(c), roughness: .7, envMapIntensity: .4 })); m.position.set(l * .625, 0, 0); m.receiveShadow = true; L.tapa.add(m); };
    void hoja(-1, personas.filter(c => c.saga === "marvel").concat(personas).slice(0, 9)); void hoja(1, artes.slice(3, 12)); }
}
