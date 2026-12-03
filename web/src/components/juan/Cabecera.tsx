"use client";
import { useEffect, useRef, useState } from "react";
import { Cta } from "./piezas";

// "Inicio" en lugar de "Juan IA" y "Roadmap" al final (pedido del dueño, 03/12)
const LINKS = [
  ["#inicio", "Inicio"],
  ["#entregables", "Entregables"],
  ["#preguntas", "Preguntas frecuentes"],
  ["#tu-roadmap", "Roadmap"],
];
export function Cabecera() {
  const [abierto, setAbierto] = useState(false);
  const [actual, setActual] = useState("#inicio");
  const barra = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const o = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setActual("#" + e.target.id);
      },
      { rootMargin: "-15% 0px -45% 0px" },
    );
    for (const [h] of LINKS) {
      const el = document.querySelector(h);
      if (el) o.observe(el);
    }
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    const fuera = (e: PointerEvent) => {
      if (!barra.current?.contains(e.target as Node)) setAbierto(false);
    };
    const mq = matchMedia("(min-width: 961px)");
    const adaptar = () => {
      if (mq.matches) setAbierto(false);
    };
    document.addEventListener("keydown", cerrar);
    document.addEventListener("pointerdown", fuera);
    mq.addEventListener("change", adaptar);
    return () => {
      document.removeEventListener("keydown", cerrar);
      document.removeEventListener("pointerdown", fuera);
      mq.removeEventListener("change", adaptar);
    };
  }, [abierto]);
  return (
    <header ref={barra} className={`nav juan-nav ${abierto ? "abierto" : ""}`}>
      <div className="env">
        <a
          className="marca"
          href="#inicio"
          aria-label="Juan IA, volver al inicio"
          onClick={() => setAbierto(false)}
        >
          <img
            src="/logo/aumenta-tu-valor-negro.svg"
            alt="Aumenta tu valor"
            width={86}
            height={30}
          />
          <span className="sep" aria-hidden="true" />
          <img
            className="marca-producto"
            src="/logo/juan-ia.svg"
            alt="Juan IA"
            width={30}
            height={30}
          />
        </a>
        <nav className="nav-links" aria-label="Secciones">
          {LINKS.map(([h, t]) => (
            <a
              key={h}
              href={h}
              aria-current={actual === h ? "location" : undefined}
            >
              {t}
            </a>
          ))}
        </nav>
        <div
          className="nav-acciones"
          onClick={(e) => {
            if ((e.target as Element).closest("[data-accion]"))
              setAbierto(false);
          }}
        >
          <Cta ubicacion="barra" corto />
          <button
            ref={boton}
            className="nav-hamburguesa"
            type="button"
            aria-label={abierto ? "Cerrar el menú" : "Abrir el menú"}
            aria-expanded={abierto}
            aria-controls="nav-menu"
            onClick={() => setAbierto((v) => !v)}
          >
            <i />
            <i />
          </button>
        </div>
      </div>
      <nav
        id="nav-menu"
        className="nav-menu"
        aria-label="Secciones de la página"
        hidden={!abierto}
      >
        {LINKS.map(([h, t], i) => (
          <a key={h} href={h} onClick={() => setAbierto(false)}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            {t}
            <span aria-hidden="true">↗</span>
          </a>
        ))}
      </nav>
    </header>
  );
}
