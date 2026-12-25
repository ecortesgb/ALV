// La pantalla de todos: recibe los botones de los celulares y los aprieta aquí, en cualquier parte de la app.
import { useEffect, useRef } from "react";
import { marcarInicial, pulsar } from "../../app/mando";
import { activarPantalla, alcanceDe, leerBoton, leerPantallaMando, ponerCelulares, usePantallaMando } from "../../app/pantallaMando";
import { leerRuta, useRuta } from "../../app/rutas";
import { abrirPantallaDeMandos } from "../../servicios/mandoSala";
import { aviso } from "../comun";

const campo = () => { const e = document.activeElement; return e instanceof HTMLTextAreaElement || e instanceof HTMLInputElement && /^(text|search|)$/.test(e.type) ? e : null; };
/** Lo que se está viendo, para que el celular lo diga arriba. */
const titulo = () => {
  const d = [...document.querySelectorAll("[role=dialog][aria-label]")].pop()?.getAttribute("aria-label");
  if (!d && leerRuta(location.hash).ruta === "sala" && leerPantallaMando().ve === "menu") return "Lobby";
  const t = d ?? document.querySelector(".lb-banner-t, h1, .cz-tit")?.textContent ?? "";
  return t.trim().replace(/^\d\/\d\s*/, "").slice(0, 60);
};
/** Cuenta y administración se manejan con el teclado de la pantalla, nunca a distancia. */
const cerrado = () => { const d = leerRuta(location.hash); return d.ruta === "admin" || d.ruta === "ajustes" && (d.arg === "cuenta" || d.arg === "admin"); };

export function ReceptorMando({ uid }: { uid: string }) {
  const p = usePantallaMando(), { ruta } = useRuta(), id = p.sala?.id, mia = p.sala?.anfitrion === uid;
  const canal = useRef<ReturnType<typeof abrirPantallaDeMandos> | null>(null);
  useEffect(() => {
    if (!id || !mia) return;
    const c = abrirPantallaDeMandos(id, {
      celulares: ids => {
        ponerCelulares(ids);
        // El anfitrión conectó su propio celular: esta pantalla pasa a ser la de todos.
        const e = leerPantallaMando();
        if (!e.activa && e.sala && ids.includes(e.sala.anfitrion)) { activarPantalla(true); aviso("Tu celular es el control. Todo se ve aquí."); c.avisar(); }
      },
      boton: (de, b) => {
        const e = leerPantallaMando(), boton = leerBoton(b), que = alcanceDe(de, e);
        if (!e.activa || !boton || que === "nada" || cerrado()) return;
        const suyo = que === "turno" ? document.querySelector("[data-equipo]") : undefined;
        if (suyo !== null) pulsar(boton, suyo);
        setTimeout(() => c.avisar(), 120);
      },
      texto: (de, t) => {
        const e = leerPantallaMando(), i = campo();
        if (!i || !e.activa || cerrado()) return;
        const que = alcanceDe(de, e); if (que === "nada" || que === "turno" && !i.closest("[data-equipo]")) return;
        const dueno = i instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
        Object.getOwnPropertyDescriptor(dueno.prototype, "value")!.set!.call(i, i.maxLength > 0 ? t.slice(0, i.maxLength) : t);
        i.dispatchEvent(new Event("input", { bubbles: true }));
      },
    }, () => {
      const e = leerPantallaMando();
      return e.activa && e.sala ? { ve: e.ve, titulo: titulo(), texto: campo()?.value ?? null, alcance: { anfitrion: e.sala.anfitrion, conAnfitrion: e.celulares.includes(e.sala.anfitrion), equipo: e.equipo } } : null;
    });
    canal.current = c;
    return () => { canal.current = null; c.cerrar(); };
  }, [id, mia]);
  // Al cambiar de pantalla se avisa enseguida, sin esperar el latido.
  useEffect(() => { const t = setTimeout(() => canal.current?.avisar(), 150); return () => clearTimeout(t); }, [p.activa, p.ve, p.equipo.join(), ruta]); // eslint-disable-line react-hooks/exhaustive-deps
  // Con celulares el elegido se marca siempre (el navegador solo lo hace con el teclado).
  // Va con un atributo propio porque :focus no se pinta si la ventana de la pantalla no está al frente.
  useEffect(() => {
    if (!p.activa) return;
    const quita = () => document.querySelectorAll("[data-elegido]").forEach(e => e.removeAttribute("data-elegido"));
    const marca = () => { quita(); const e = document.activeElement; if (e && e !== document.body) e.setAttribute("data-elegido", ""); };
    marca(); document.addEventListener("focusin", marca); const r = setInterval(() => { const e = leerPantallaMando(); if (e.ve === "menu" && e.sala && e.celulares.includes(e.sala.anfitrion)) marcarInicial(); if (!document.activeElement?.hasAttribute("data-elegido")) marca(); }, 300);
    return () => { clearInterval(r); document.removeEventListener("focusin", marca); quita(); };
  }, [p.activa]);
  return null;
}
