// La pantalla de todos: recibe los botones de los celulares y los aprieta aquí, en cualquier parte de la app.
import { useEffect, useRef } from "react";
import { dialogo, marcarInicial, pulsar } from "../../app/mando";
import { activarPantalla, alcanceDe, leerBoton, leerPantallaMando, leerPestana, ponerCelulares, prestarMando, soltarPantalla, usePantallaMando, type Respuesta } from "../../app/pantallaMando";
import { destinoPedido, leerPedido, pedirJuego } from "../../app/pedidoJuego";
import { alCambiarMando, ajustesMando, recibirMando } from "../../app/mandoAjustes";
import { pedirGiro } from "../../app/giro";
import { rellenarHasta } from "../../app/relleno";
import { enlace } from "../../servicios/enlace";
import { armarSerie } from "../catalogo/serieAbrir";
import { ir, leerRuta, useRuta } from "../../app/rutas";
import { abrirPantallaDeMandos } from "../../servicios/mandoSala";
import { aviso } from "../comun";
import { leerForma, ponerForma } from "../../app/forma";
import { irPestana, PESTANAS } from "../azotea/Mando";
import { quitarPase } from "../../app/puerta";
import { asomada, useAsomada } from "../../foro/asomada";

const campo = () => { const e = document.activeElement; return e instanceof HTMLTextAreaElement || e instanceof HTMLInputElement && /^(text|search|)$/.test(e.type) ? e : null; };
/** Lo que se está viendo, para que el celular lo diga arriba. */
const titulo = () => {
  const d = [...document.querySelectorAll("[role=dialog][aria-label]")].pop()?.getAttribute("aria-label");
  if (!d && leerRuta(location.hash).ruta === "sala" && leerPantallaMando().ve === "menu") return "Lobby";
  const t = d ?? document.querySelector(".lb-banner-t, h1, .cz-tit")?.textContent ?? "";
  return t.trim().replace(/^\d\/\d\s*/, "").slice(0, 60);
};
/** Cuenta y administración se manejan con el teclado de la pantalla, nunca a distancia (desde el celular solo se puede regresar). */
const cerrado = () => { const d = leerRuta(location.hash); return d.ruta === "admin" || d.ruta === "ajustes" && (d.arg !== "experiencia" && d.arg !== "mando" && d.arg !== "acerca"); };

/** La pestaña del menú que se ve, para la tira del celular; "" en perfil y ajustes, undefined fuera del menú. En el inicio, solo si ya pasó la entrada.
 *  El lobby es «Jugar»: con celular siempre se llega primero ahí, y su ○ cierra la sala en vez de ir al menú. */
const pestana = () => {
  const { ruta } = leerRuta(location.hash);
  if (leerPantallaMando().ve !== "menu" || cerrado() || ruta === "inicio" && !document.querySelector(".mn-menu")) return undefined;
  if (ruta === "sala") return "jugar";
  if (ruta === "inicio") return asomada(); // en el inicio, la que se ve asomada
  return ruta === "perfil" || ruta === "ajustes" ? "" : PESTANAS.find(p => p.ruta === ruta)?.id;
};

/** Abre el juego que pidió un celular. Devuelve por qué no se pudo, o null. */
function abrirPedido(x: unknown): string | null {
  const e = leerPantallaMando(), p = leerPedido(x);
  if (!p || !e.sala) return "Ese juego no se encontró.";
  if (e.ve !== "menu") return "Hay una partida en curso. Termínenla para abrir otro juego.";
  if (cerrado()) return "La pantalla está en los ajustes de la cuenta.";
  if (document.querySelector("[data-en-juego]")) return "Hay un juego en marcha en la pantalla. Termínenlo primero.";
  // El marcador (torneo o mejor de 3) se arma aquí, con la gente que ya está en la sala.
  const abre = () => { armarSerie(e.sala!, p); pedirJuego(e.sala!.codigo, p, !!p.gente && !p.gente.ajustar); ir(destinoPedido(p), e.sala!.codigo); };
  // «Juego rápido» trae con cuántos se juega: primero entran al lobby y luego se abre. En los minijuegos los pone el juego.
  if (p.gente && (p.tipo !== "mini" || p.modo === "torneo")) { const sala = { id: e.sala.id, codigo: e.sala.codigo, modo: "mesa" as const, anfitrionId: e.sala.anfitrion };
    void enlace.miembros(sala).then(m => rellenarHasta(sala, p.gente!, (m ?? []).map(x => x.nombre))).finally(abre); }
  else abre();
  return null;
}

export function ReceptorMando({ uid }: { uid: string }) {
  const p = usePantallaMando(), { ruta } = useRuta(), sec = useAsomada(), id = p.sala?.id, mia = p.sala?.anfitrion === uid;
  const respuesta = useRef<Respuesta | null>(null);
  const canal = useRef<ReturnType<typeof abrirPantallaDeMandos> | null>(null);
  useEffect(() => {
    if (!id || !mia) return;
    const c = abrirPantallaDeMandos(id, {
      celulares: ids => {
        ponerCelulares(ids);
        // El anfitrión conectó su propio celular: esta pantalla pasa a ser la de todos.
        // Si aquí se eligió «En esta computadora» o «Juego rápido», se respeta: solo se vuelve pantalla con «Proyectar».
        const e = leerPantallaMando(), aqui = leerForma() === "solo" || leerForma() === "rapido";
        if (!aqui && !e.activa && !e.quieta && e.sala && ids.includes(e.sala.anfitrion)) { activarPantalla(true); aviso("Tu celular es el control. Todo se ve aquí."); c.avisar(); }
      },
      boton: (de, b) => {
        const e = leerPantallaMando(), boton = leerBoton(b), que = alcanceDe(de, e), seccion = leerPestana(b);
        if (seccion) {
          const en = pestana(); if (!e.activa || que !== "todo" || en === undefined || dialogo()) return;
          if (seccion === "jugar" && e.sala) ir("sala", e.sala.codigo); else if (en !== seccion) irPestana(PESTANAS.find(p => p.id === seccion)!.ruta, en || undefined);
          return;
        }
        if (!e.activa || !boton || cerrado() && boton !== "o") return;
        // Girar a su propio personaje lo puede hacer cualquiera, aunque no mande.
        if (que !== "todo" && (boton === "vizq" || boton === "vder")) { pedirGiro(de, boton === "vder" ? .5 : -.5, false); return; }
        if (que === "nada") return;
        const suyo = que === "turno" ? document.querySelector("[data-equipo]") : undefined;
        if (suyo !== null) pulsar(boton, suyo, de);
        if (boton === "sigue") return;
        setTimeout(() => c.avisar(), 120);
      },
      abrir: (de, g, n) => {
        const e = leerPantallaMando(), r = respuesta.current;
        if (!e.activa || alcanceDe(de, e) !== "todo") return;
        // El celular repite el pedido hasta oír la respuesta: se abre una sola vez.
        if (r?.id !== de || r.n !== n) respuesta.current = { id: de, n, motivo: abrirPedido(g) };
        c.avisar();
      },
      prestar: (de, a) => {
        const e = leerPantallaMando();
        if (!e.activa || de !== e.sala?.anfitrion) return; // al cambiar de perfil se presta antes de que el otro perfil se oiga
        prestarMando(a); c.avisar();
      },
      // «Que cambien todos» desde el celular del anfitrión: aquí se vuelve al código y cada quien sigue en su celular.
      soltar: de => {
        const e = leerPantallaMando();
        if (!e.activa || de !== e.sala?.anfitrion) return;
        activarPantalla(false); c.avisar(); soltarPantalla(); ponerForma("mando"); quitarPase(); ir("inicio");
      },
      mando: (de, a) => { if (de === leerPantallaMando().sala?.anfitrion) recibirMando(a); },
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
      return e.activa && e.sala ? { ve: e.ve, titulo: titulo(), texto: campo()?.value ?? null, alcance: { anfitrion: e.sala.anfitrion, conAnfitrion: e.celulares.includes(e.sala.anfitrion), equipo: e.equipo, manda: e.manda }, celulares: e.celulares, respuesta: respuesta.current, caja: !!dialogo(), pestana: pestana(), mando: ajustesMando() } : null;
    });
    canal.current = c;
    const fuera = alCambiarMando(() => c.avisar());
    return () => { fuera(); canal.current = null; c.cerrar(); };
  }, [id, mia]);
  // Al cambiar de pantalla se avisa enseguida, sin esperar el latido.
  useEffect(() => { const t = setTimeout(() => canal.current?.avisar(), 150); return () => clearTimeout(t); }, [p.activa, p.ve, p.equipo.join(), p.manda, ruta, sec]); // eslint-disable-line react-hooks/exhaustive-deps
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
