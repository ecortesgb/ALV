// Jugar solo (Elías, 24 dic 2026): #/solo. Sin lobby ni administrador: se elige minijuego, qué tan buenos son los rivales
// y el escenario, y se abre el juego en este aparato contra rivales del juego (tv-comun.js con ?solo=).
import { useState } from "react";
import { atras } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { figuraActiva, useCapsulas } from "../../app/figura3d";
import { miniDe, urlSolo, type ConfigSolo } from "../../content/party";
import { FondoPartida } from "../../foro/FondoPartida";
import { PantallaCarga } from "../../juegos/general/ComoJugar";
import { personajeDeFigura } from "../../personajes/integracion";
import { nivelValido, type NivelRival } from "../../content/rivales";
import { Marco } from "../comun";
import { BotonMando } from "../azotea/Mando";
import { ConfigurarParty } from "./ConfigurarParty";
import { tarjetasParty } from "./CargaParty";

const CLAVE = "alv-solo-nivel";
const nivelGuardado = (): NivelRival => { try { const n = localStorage.getItem(CLAVE); return nivelValido(n) ? n : "normal"; } catch { return "normal"; } };

export function PaginaSolo() {
  const ses = useSesion();
  const caps = useCapsulas(ses.uid);
  const [nivel, setNivel] = useState(nivelGuardado);
  const [listo, setListo] = useState<ConfigSolo | null>(null);
  const cambiar = (n: NivelRival) => { setNivel(n); try { localStorage.setItem(CLAVE, n); } catch { /* sin almacenamiento */ } };
  const m = listo && miniDe(listo.juego)!;
  const abrir = () => { if (listo) location.assign(urlSolo(listo, new URL(import.meta.env.BASE_URL, location.href).href, ses.nombre, personajeDeFigura(figuraActiva(caps)))); };
  return (
    <Marco clase="az cfg-pagina" fondo={<FondoPartida escena="accion" />}>
      <ConfigurarParty solo={{ nivel, alNivel: cambiar }} alCancelar={atras} aviso="Los rivales los pone el juego."
        alComenzar={c => { sonar("exito"); setListo({ juego: c.juego, ambiente: c.ambiente, nivel, ...(c.modalidad ? { modalidad: c.modalidad } : {}), ...(c.lugar ? { lugar: c.lugar } : {}), ...(c.copa ? { copa: c.copa } : {}) }); }} />
      {m && listo && (
        <div className="D pt-carga">
          <PantallaCarga nombre={listo.copa ? "Copa ALV" : m.nombre} color={m.color} tarjetas={tarjetasParty(listo)} arte={m.portada} modo="celular" alCerrar={abrir}
            menu={<BotonMando b="t" className="cg-omitir" onClick={() => setListo(null)}>Cambiar</BotonMando>} />
        </div>
      )}
    </Marco>
  );
}
