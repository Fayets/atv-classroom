"use client";

import { useEffect, useRef, useState } from "react";
import { Flecha } from "@/components/ui/piezas";

const LINKS = [
  ["#equipo", "Equipo"],
  ["#contenido", "Contenido"],
  ["#produccion", "Producción"],
  ["#anuncios", "Anuncios"],
  ["#ventas", "Ventas"],
  ["#todo", "Todo lo que incluye"],
];
// En el menú del celular también van las secciones del cierre
const MENU = [...LINKS, ["#comparar", "Comparar"], ["#instalacion", "Cómo se instala"], ["#preguntas", "Preguntas"]];

/* Barra de navegación. En PC: los capítulos en el medio y "Reservar mi lugar"; se compacta al bajar y marca en qué
   capítulo estás. En tablet y celular (donde no entran los capítulos) lleva un menú hamburguesa que despliega la lista
   de secciones con el botón para reservar; en el celular el botón de la barra queda solo como ícono. */
export function Cabecera() {
  const [bajo, setBajo] = useState(false);
  const [actual, setActual] = useState("");
  const [abierto, setAbierto] = useState(false);
  const barra = useRef<HTMLElement>(null);
  useEffect(() => {
    const scroll = () => setBajo(scrollY > 40);
    scroll();
    addEventListener("scroll", scroll, { passive: true });
    const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActual("#" + e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    MENU.forEach(([h]) => { const el = document.querySelector(h); if (el) o.observe(el); });
    return () => { removeEventListener("scroll", scroll); o.disconnect(); };
  }, []);
  // Menú abierto: se cierra con Escape, tocando afuera o al agrandar la pantalla; la página de atrás no se mueve.
  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    const afuera = (e: PointerEvent) => { if (!barra.current?.contains(e.target as Node)) setAbierto(false); };
    const ancho = matchMedia("(min-width: 1101px)");
    const cambia = () => { if (ancho.matches) setAbierto(false); };
    document.addEventListener("keydown", esc);
    document.addEventListener("pointerdown", afuera);
    ancho.addEventListener("change", cambia);
    document.documentElement.classList.add("menu-abierto");
    return () => {
      document.removeEventListener("keydown", esc);
      document.removeEventListener("pointerdown", afuera);
      ancho.removeEventListener("change", cambia);
      document.documentElement.classList.remove("menu-abierto");
    };
  }, [abierto]);
  const cerrar = () => setAbierto(false);
  return (
    <header ref={barra} className={`nav ${bajo ? "bajo" : ""} ${abierto ? "abierto" : ""}`}>
      <div className="env">
        <a className="marca" href="#inicio" aria-label="ATV Leverage, volver al inicio" onClick={cerrar}>
          <img src="/logo/aumenta-tu-valor-negro.svg" alt="Aumenta tu valor" width="108" height="36" />
          <span className="sep" aria-hidden="true" />
          <span>Leverage</span>
        </a>
        <nav className="nav-links" aria-label="Secciones">
          {LINKS.map(([h, t]) => (
            <a key={h} href={h} aria-current={actual === h ? "true" : undefined}>{t}</a>
          ))}
        </nav>
        <div className="nav-acciones">
          <a className="boton chico nav-cta" href="#final" aria-label="Reservar mi lugar" onClick={cerrar}>
            <span className="nav-cta-tx">Reservar mi lugar</span>
            <span className="flecha"><Flecha /></span>
          </a>
          <button type="button" className="nav-hamburguesa" aria-expanded={abierto} aria-controls="nav-menu" aria-label={abierto ? "Cerrar el menú" : "Abrir el menú"} onClick={() => setAbierto((v) => !v)}>
            <i /><i /><i />
          </button>
        </div>
      </div>
      <div className="nav-menu" id="nav-menu" inert={!abierto || undefined}>
        <nav className="env" aria-label="Secciones de la página">
          <ol>
            {MENU.map(([h, t], i) => (
              <li key={h}>
                <a href={h} aria-current={actual === h ? "true" : undefined} onClick={cerrar}>
                  <span className="nav-menu-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{t}
                </a>
              </li>
            ))}
          </ol>
          <a className="boton rojo nav-menu-cta" href="#final" onClick={cerrar}>
            <span>Reservar mi lugar</span>
            <span className="flecha"><Flecha /></span>
          </a>
        </nav>
      </div>
    </header>
  );
}
