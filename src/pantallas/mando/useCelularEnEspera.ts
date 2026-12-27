// Se cerró o se volvió a abrir la pantalla y el celular sigue de mando: antes la computadora preguntaba «¿Cómo quieren
// jugar?» y el celular no podía contestar (Elías, 26 dic 2026). Si es la misma cuenta y su sala, se conecta sola.
import { useEffect } from "react";
import { ponerForma } from "../../app/forma";
import { activarPantalla, anotarSala, seSolto } from "../../app/pantallaMando";
import { darPase } from "../../app/puerta";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { serTele } from "../../app/tele";
import { enlace } from "../../servicios/enlace";
import { oirMandoEnEspera } from "../../servicios/mandoSala";

export function useCelularEnEspera(escucha: boolean) {
  const { uid, fase } = useSesion(), yo = fase === "dentro" ? uid : "";
  useEffect(() => {
    if (!escucha || !yo || seSolto()) return;
    let vivo = true, callar: (() => void) | undefined, reloj: ReturnType<typeof setTimeout> | undefined;
    const buscar = async () => {
      const s = await enlace.miSala("mando");
      if (!vivo) return;
      if (!s || s.anfitrionId !== yo) { reloj = setTimeout(() => void buscar(), 4000); return; }
      callar = oirMandoEnEspera(s.id, yo, () => {
        if (!vivo || seSolto()) return;
        serTele(); ponerForma("mando"); anotarSala({ id: s.id, codigo: s.codigo, anfitrion: yo }); activarPantalla(true); darPase(); ir("sala", s.codigo);
      });
    };
    void buscar();
    return () => { vivo = false; clearTimeout(reloj); callar?.(); };
  }, [escucha, yo]);
}
