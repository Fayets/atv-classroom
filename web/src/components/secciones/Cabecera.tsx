"use client";

import { useEffect, useState } from "react";
import { Flecha } from "@/components/ui/piezas";

const LINKS = [
  ["#equipo", "Equipo"],
  ["#contenido", "Contenido"],
  ["#produccion", "Producción"],
  ["#anuncios", "Anuncios"],
  ["#ventas", "Ventas"],
  ["#todo", "Todo lo que incluye"],
];

/* Barra de navegación. La barra se compacta al bajar y marca en qué capítulo estás. */
export function Cabecera() {
  const [bajo, setBajo] = useState(false);
  const [actual, setActual] = useState("");
  useEffect(() => {
    const scroll = () => setBajo(scrollY > 40);
    scroll();
    addEventListener("scroll", scroll, { passive: true });
    const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActual("#" + e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    LINKS.forEach(([h]) => { const el = document.querySelector(h); if (el) o.observe(el); });
    return () => { removeEventListener("scroll", scroll); o.disconnect(); };
  }, []);
  return (
    <>

      <header className={`nav ${bajo ? "bajo" : ""}`}>
        <div className="env">
          <a className="marca" href="#inicio" aria-label="ATV Leverage, volver al inicio">
            <img src="/logo/aumenta-tu-valor-negro.svg" alt="Aumenta tu valor" width="108" height="36" />
            <span className="sep" aria-hidden="true" />
            <span>Leverage</span>
          </a>
          <nav className="nav-links" aria-label="Secciones">
            {LINKS.map(([h, t]) => (
              <a key={h} href={h} aria-current={actual === h ? "true" : undefined}>{t}</a>
            ))}
          </nav>
          <a className="boton chico" href="#final">
            <span>Reservar mi lugar</span>
            <span className="flecha"><Flecha /></span>
          </a>
        </div>
      </header>
    </>
  );
}
