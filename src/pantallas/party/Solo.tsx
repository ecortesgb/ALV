// Jugar solo (Elías, 24 dic 2026): #/solo. Sin lobby ni administrador: se elige minijuego, qué tan buenos son los rivales
// y el escenario, y se abre el juego en este aparato contra rivales del juego (tv-comun.js con ?solo=).
import { useEffect, useState } from "react";
import { modoPedido, olvidarPedido, pedidoDe, pedidoYa } from "../../app/pedidoJuego";
import { atras } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { figuraActiva, useCapsulas } from "../../app/figura3d";
import { miniDe, PORTADA_COPA, urlSolo, type ConfigSolo } from "../../content/party";
import { FondoPartida } from "../../foro/FondoPartida";
import { PantallaCarga } from "../../juegos/general/ComoJugar";
import { explicaTexto } from "../../content/narradorVoz";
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
  const [pedido] = useState(() => pedidoDe("solo", "mini")); // «Juego rápido» ya lo escogió
  const [solaCon] = useState(() => pedidoYa("solo", "mini")), [modo] = useState(() => modoPedido("solo", "mini"));
  useEffect(() => olvidarPedido("mini"), []);
  const m = listo && miniDe(listo.juego)!;
  const abrir = () => { if (listo) location.assign(urlSolo(listo, new URL(import.meta.env.BASE_URL, location.href).href, ses.nombre, personajeDeFigura(figuraActiva(caps)))); };
  return (
    <Marco clase="az cfg-pagina" fondo={<FondoPartida escena="accion" />}>
      <ConfigurarParty pedido={pedido} modo={modo} solaCon={solaCon} solo={{ nivel, alNivel: cambiar }} alCancelar={atras} aviso="Los rivales los pone el juego."
        alComenzar={c => { sonar("exito"); setListo({ ...c, nivel }); }} />
      {m && listo && (
        <div className="D pt-carga">
          <PantallaCarga nombre={listo.copa ? "Copa ALV" : m.nombre} color={m.color} tarjetas={tarjetasParty(listo)} don={explicaTexto(listo.copa ? "copa" : m.id)} arte={listo.copa ? PORTADA_COPA : m.portada} modo="celular" alCerrar={abrir}
            menu={<BotonMando b="t" className="cg-omitir" onClick={() => setListo(null)}>Cambiar</BotonMando>} />
        </div>
      )}
    </Marco>
  );
}
