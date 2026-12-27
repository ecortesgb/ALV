// Sagas con su logo: la entrada para elegir personaje (Elías, 27 dic 2026: «al elegir los personajes debe salir los logos de
// sus sagas») y los logos del álbum. Las fotos son las ya hechas de cada personaje: aquí no se dibuja nada en 3D.
import type { CSSProperties } from "react";
import { ASPECTO_SAGA as SAGA, nombreSaga, type PersonajeConTrajes } from "../personajes/integracion";
import { portadaSaga, reintentarFoto } from "../app/portadas";
import { LOGOS, logo } from "./CartaPersonaje";
import "./sagas.css";

// Tamaños de los logos públicos; el marco los reduce sin estirarlos.
const TAMANOS_LOGO: Record<string, { width: number; height: number }> = {
  avengers: { width: 435, height: 195 }, batman: { width: 440, height: 127 },
  "chicas-superpoderosas": { width: 575, height: 160 }, "cuatro-fantasticos": { width: 430, height: 149 },
  daredevil: { width: 419, height: 190 }, dc: { width: 190, height: 190 }, disney: { width: 393, height: 160 },
  futbol: { width: 440, height: 222 }, "guardianes-plata": { width: 375, height: 130 },
  "harry-potter": { width: 440, height: 124 }, "hora-de-aventura": { width: 589, height: 172 },
  increibles: { width: 236, height: 172 }, "liga-justicia": { width: 400, height: 190 },
  "looney-tunes": { width: 333, height: 160 }, marvel: { width: 440, height: 179 },
  muppets: { width: 321, height: 160 }, "plaza-sesamo": { width: 442, height: 160 }, simpsons: { width: 367, height: 160 },
  "star-wars": { width: 440, height: 128 }, venom: { width: 334, height: 190 },
  villanos: { width: 430, height: 157 }, wolverine: { width: 407, height: 190 }, "x-men": { width: 373, height: 195 },
};
export function LogoSeccion({ id, nombre }: { id: string; nombre: string }) {
  const archivo = id === "guardianes" ? "guardianes-plata" : id === "villanos-marvel" ? "villanos" : id;
  return LOGOS[id] ? <img decoding="async" src={logo(archivo)} {...TAMANOS_LOGO[archivo]} alt={nombre} draggable={false} /> : <>{nombre}</>;
}


export function RejillaSagas({ personajes, alElegir }: { personajes: readonly PersonajeConTrajes[]; alElegir: (saga: string) => void }) {
  const por = new Map<string, PersonajeConTrajes[]>();
  for (const p of personajes) por.set(p.cara.saga, [...(por.get(p.cara.saga) ?? []), p]);
  return <div className="sg-rejilla" role="group" aria-label="Sagas" data-mando>
    {[...por].map(([id, suyos], i) => {
      const foto = (suyos.find(p => p.id === SAGA[id]?.cara) ?? suyos[0]!).cara.foto, portada = portadaSaga(id);
      return <button key={id} type="button" className={"sg-losa" + (portada ? " con-portada" : "")} style={{ "--sg": SAGA[id]?.color ?? "#6a49b8", "--k": i } as CSSProperties} onClick={() => alElegir(id)}
        aria-label={`${nombreSaga(id)}, ${suyos.length} ${suyos.length === 1 ? "personaje" : "personajes"}`}>
        {portada ? <img className="sg-portada" src={portada} alt="" decoding="async" draggable={false} onError={reintentarFoto} />
          : foto && <img className="sg-cara" src={foto} alt="" decoding="async" draggable={false} />}
        <span className="sg-logo"><LogoSeccion id={id} nombre={nombreSaga(id)} /></span>
        <span className="sg-cuantos" aria-hidden="true">{suyos.length}</span>
      </button>;
    })}
  </div>;
}
