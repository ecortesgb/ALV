// Aros de saga (diseño «Círculos de los personajes», Elías 22 dic 2026): pestaña «Aros» de la tienda y «Tu aro» del Perfil.
// Sin la 072 aplicada no hay estado: la tienda lo dice y el Perfil no enseña nada.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { figuraActiva, useCapsulas } from "../../app/figura3d";
import { NOMBRE_SAGA, SAGAS, type Saga } from "../../app/medallon";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { comprarAro, elegirAro, estadoAros, fijarMiAro, useMiAro, type EstadoAros } from "../../servicios/aros";
import { cargarTienda } from "../../servicios/tienda";
import { aviso, confirmar } from "../comun";
import { useRecursos } from "../Recursos";
import { arteHub } from "../azotea/Cabecera";
import { useSostener } from "../azotea/sostener";
import { MedallonNivel } from "./MedallonNivel";
import "./aros.css";

/** Estado de mis aros; null = sin la 072 o sin conexión; undefined = cargando. */
function useEstadoAros(): [EstadoAros | null | undefined, (e: EstadoAros) => void] {
  const uid = useSesion().uid;
  const [e, setE] = useState<EstadoAros | null | undefined>(undefined);
  useEffect(() => { let vivo = true; setE(undefined); void estadoAros().then(x => { if (vivo) setE(x); }); return () => { vivo = false; }; }, [uid]);
  return [e, setE];
}

/** Pestaña «Aros» de la tienda: las 6 sagas sobre mi figura y mi nivel, con su precio. */
export function ArosTienda() {
  const s = useSesion();
  const r = useRecursos();
  const f = figuraActiva(useCapsulas(s.uid));
  const [e, setE] = useEstadoAros();
  const comprando = useRef(false);
  if (e === undefined) return <p className="t-frase">Cargando aros…</p>;
  if (e === null) return <p className="t-frase">Los aros de saga llegan pronto.</p>;
  const comprar = async (a: Saga, pregunta: boolean) => {
    if (comprando.current) return;
    comprando.current = true;
    try {
      if (pregunta && !await confirmar({ titulo: `¿Comprar el aro ${NOMBRE_SAGA[a]}?`, texto: `Cuesta ${e.precio} monedas. Lo eliges en tu perfil.`, si: "Comprar", no: "Ahora no" })) return;
      const res = await comprarAro(a, e.precio);
      if (!res.ok) { aviso(res.motivo === "saldo" ? "No te alcanzan las monedas." : res.motivo === "precio" ? "El precio cambió. Vuelve a abrir la tienda." : "No se pudo completar la compra. Intenta otra vez."); return; }
      sonar("exito");
      setE({ ...e, mios: [...e.mios.filter(x => x !== a), a] });
      void cargarTienda();
      aviso(`¡Listo! Elige el aro ${NOMBRE_SAGA[a]} en tu perfil.`);
    } finally { comprando.current = false; }
  };
  return (
    <section className="ar-tienda" aria-label="Aros de saga">
      <p className="t-frase">Un aro para tu medallón. Se ve en tu perfil, en el HUB y en las partidas. Deja presionado su precio para comprarlo.</p>
      <ul className="ar-rejilla">
        {(e.sagas.length ? e.sagas : SAGAS).map(a => {
          const mio = e.mios.includes(a);
          return (
            <li key={a} className={"ar-carta" + (mio ? " mio" : "")}>
              <MedallonNivel id={s.uid} figura={f} nivel={r.nivel} aro={a} tamano="var(--ar-m)" />
              <b className="ar-nombre">{NOMBRE_SAGA[a]}</b>
              {mio
                ? <span className="ar-tuyo">Tuyo</span>
                : <ComprarAro nombre={NOMBRE_SAGA[a]} precio={e.precio} alComprar={p => void comprar(a, p)} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ComprarAro({ nombre, precio, alComprar }: { nombre: string; precio: number; alComprar: (pregunta: boolean) => void }) {
  return <button type="button" data-primero="" className="sm-b si ar-comprar" {...useSostener(() => alComprar(false), () => alComprar(true))} aria-label={`Comprar el aro ${nombre} por ${precio} monedas. Déjalo presionado`}>
    <img decoding="async" src={arteHub("moneda")} alt="" draggable={false} />{precio}
  </button>;
}

/** «Tu aro» del Perfil (grupo completo con su título): el de tu rango o una saga tuya. Sin la 072 o mientras carga, nada. */
export function ElegirAro({ alTienda }: { alTienda: () => void }) {
  const s = useSesion();
  const r = useRecursos();
  const f = figuraActiva(useCapsulas(s.uid));
  const [e, setE] = useEstadoAros();
  const elegido = useMiAro();
  const [ocupado, setOcupado] = useState(false);
  if (!e) return null;
  const opciones: (Saga | null)[] = [null, ...e.mios];
  const elegir = async (a: Saga | null) => {
    if (ocupado || a === elegido) return;
    setOcupado(true);
    const ok = await elegirAro(a);
    setOcupado(false);
    if (!ok) { aviso("No se pudo cambiar el aro. Intenta otra vez."); return; }
    sonar("clic");
    fijarMiAro(a);
    setE({ ...e, elegido: a });
  };
  return (
    <div className="pf-col-grupo ar-elegir" style={{ "--ea-n": opciones.length } as CSSProperties}>
      <h3>Tu aro <small>El marco de tu medallón</small></h3>
      <div className="ar-opciones" role="radiogroup" aria-label="Tu aro">
        {opciones.map(a => (
          <button key={a ?? "rango"} type="button" role="radio" aria-checked={a === elegido} disabled={ocupado} aria-label={a ? `Aro ${NOMBRE_SAGA[a]}` : "Aro según tu nivel"}
            className={"ar-op" + (a === elegido ? " on" : "")} onClick={() => void elegir(a)}>
            <MedallonNivel id={s.uid} figura={f} nivel={r.nivel} aro={a} tamano="var(--ea-m)" />
            <small>{a ? NOMBRE_SAGA[a] : "Según tu nivel"}</small>
          </button>
        ))}
      </div>
      {e.mios.length < SAGAS.length && <button type="button" className="pf-enlace" onClick={alTienda}>Ver aros de saga ›</button>}
    </div>
  );
}
