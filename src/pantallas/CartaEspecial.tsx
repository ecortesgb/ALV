// Carta especial del álbum: la portada ya hecha (nada de 3D) y su vitrina.
import { useEffect, useRef } from "react";
import { fotoEspecial, type CartaEspecial } from "../content/cartasEspeciales";
import { nombreSaga } from "../personajes/integracion";
import { BotonMando } from "./azotea/Mando";
import { LogoSeccion } from "./Sagas";

const AUTORES = { "Cómic": "Autores", "Película": "Dirección", "Serie": "Creada por" } as const;

export function FotoEspecial({ carta }: { carta: CartaEspecial }) {
  return <span className="ce"><img src={fotoEspecial(carta.id) ?? undefined} alt="" width={600} height={840} decoding="async" draggable={false} /></span>;
}

export function DetalleEspecial({ carta, alCerrar }: { carta: CartaEspecial; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialogo.current?.showModal(); }, []);
  return <dialog ref={dialogo} className="t-album-detalle ap-vitrina ce-vitrina" role="dialog" aria-modal="true" aria-label={carta.titulo}
    onClose={alCerrar} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
    <div className="ap-vitrina-arte"><div className="t-album-carta"><FotoEspecial carta={carta} /></div></div>
    <div className="ap-vitrina-info">
      <div className="ap-vitrina-saga"><LogoSeccion id={carta.saga} nombre={nombreSaga(carta.saga)} /></div>
      <h2>{carta.titulo}</h2>
      <dl className="ce-ficha">
        <div><dt>{carta.tipo}</dt><dd>{carta.numero ?? carta.titulo}</dd></div>
        <div><dt>{carta.tipo === "Cómic" ? "Publicado" : "Estreno"}</dt><dd>{carta.fecha}</dd></div>
        <div><dt>{AUTORES[carta.tipo]}</dt><dd>{carta.autores}</dd></div>
        <div><dt>Salen</dt><dd>{carta.personajes}</dd></div>
        {carta.primera && <div><dt>Primera aparición</dt><dd>{carta.primera}</dd></div>}
        <div className="ce-dato"><dt>Dato curioso</dt><dd>{carta.dato}</dd></div>
      </dl>
      <BotonMando b="o" onClick={() => dialogo.current?.close()}>Cerrar</BotonMando>
    </div>
  </dialog>;
}
