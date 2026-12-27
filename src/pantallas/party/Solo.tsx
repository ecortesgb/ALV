// Jugar solo (Elías, 24 dic 2026): #/solo. Sin lobby ni administrador: se elige minijuego, qué tan buenos son los rivales
// y el escenario, y se abre el juego en este aparato contra rivales del juego (tv-comun.js con ?solo=).
import { useEffect, useState } from "react";
import { modoPedido, olvidarPedido, pedidoDe, pedidoYa } from "../../app/pedidoJuego";
import { abrirJuego } from "../../app/marco";
import { atras } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { figuraActiva, useCapsulas } from "../../app/figura3d";
import { urlSolo, type ConfigSolo } from "../../content/party";
import { FondoPartida } from "../../foro/FondoPartida";
import { personajeDeFigura } from "../../personajes/integracion";
import { nivelValido, type NivelRival } from "../../content/rivales";
import { Marco } from "../comun";
import { ConfigurarParty } from "./ConfigurarParty";

const CLAVE = "alv-solo-nivel";
const nivelGuardado = (): NivelRival => { try { const n = localStorage.getItem(CLAVE); return nivelValido(n) ? n : "normal"; } catch { return "normal"; } };

export function PaginaSolo() {
  const ses = useSesion();
  const caps = useCapsulas(ses.uid);
  const [nivel, setNivel] = useState(nivelGuardado);
  const cambiar = (n: NivelRival) => { setNivel(n); try { localStorage.setItem(CLAVE, n); } catch { /* sin almacenamiento */ } };
  const [pedido] = useState(() => pedidoDe("solo", "mini")); // «Juego rápido» ya lo escogió
  const [solaCon] = useState(() => pedidoYa("solo", "mini")), [modo] = useState(() => modoPedido("solo", "mini"));
  useEffect(() => olvidarPedido("mini"), []);
  const abrir = (c: ConfigSolo) => abrirJuego(urlSolo(c, new URL(import.meta.env.BASE_URL, location.href).href, ses.nombre, personajeDeFigura(figuraActiva(caps))));
  return (
    <Marco clase="az cfg-pagina" fondo={<FondoPartida escena="accion" />}>
      <ConfigurarParty pedido={pedido} modo={modo} solaCon={solaCon} solo={{ nivel, alNivel: cambiar }} alCancelar={atras} aviso="Los rivales los pone el juego."
        alComenzar={c => { sonar("exito"); abrir({ ...c, nivel }); }} />
    </Marco>
  );
}
