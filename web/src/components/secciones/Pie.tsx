"use client";

import { useEffect, useRef, useState } from "react";

export function Pie() {
  return (
    <footer className="pie">
      <div className="env">
        <a className="pie-logo" href="#inicio" aria-label="Aumenta tu valor, volver al inicio"><img src="/logo/aumenta-tu-valor-negro.svg" alt="Aumenta tu valor" width="132" height="44" /></a>
        <div className="pie-medio"><b>Leverage</b> · Hecho por el equipo de ATV · 2026</div>
        <nav aria-label="Pie"><a href="#final">Contacto</a><a href="/terminos/">Términos y condiciones</a></nav>
      </div>
    </footer>
  );
}

/* Contador de funciones vistas (el de la landing anterior), con la forma de Leverage: un botón redondo con el ícono de
   la app, un anillo rojo que se llena con las funciones que ya pasaste y el globito con el número, como el de la
   Bandeja. Al tocarlo (o al pasar el mouse) se abre la tarjeta con el detalle y el botón para reservar. Aparece al
   llegar a la primera función y se esconde en el formulario final. */
export function Visto() {
  const [vistas, setVistas] = useState<string[]>([]);
  const total = 24; // las funciones con data-fx (01 a 24)
  const [enFinal, setEnFinal] = useState(false);
  const [salto, setSalto] = useState(0);
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fx = [...document.querySelectorAll<HTMLElement>("[data-fx]")];
    const o = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const id = (e.target as HTMLElement).dataset.fx!;
      o.unobserve(e.target);
      setVistas((v) => (v.includes(id) ? v : [...v, id]));
      setSalto((s) => s + 1);
    }), { threshold: 0.12 });
    fx.forEach((el) => o.observe(el));
    const fin = document.getElementById("final");
    const of = new IntersectionObserver(([e]) => { setEnFinal(e.isIntersecting); if (e.isIntersecting) setAbierto(false); });
    if (fin) of.observe(fin);
    const afuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("pointerdown", afuera);
    document.addEventListener("keydown", esc);
    return () => { o.disconnect(); of.disconnect(); document.removeEventListener("pointerdown", afuera); document.removeEventListener("keydown", esc); };
  }, []);
  const k = vistas.length, L = 2 * Math.PI * 25;
  const visible = k > 0 && !enFinal;
  const sub = k >= total ? "Y abajo hay +40 más" : k > total * 0.5 ? "Hay +60 adentro. Todavía falta" : "Hay +60 adentro. Seguí bajando";
  const nombre = k === 1 ? "función vista" : "funciones vistas";
  return (
    <div ref={caja} className={`visto ${visible ? "on" : ""} ${abierto ? "abierto" : ""}`} inert={!visible || undefined} onMouseLeave={() => setAbierto(false)}>
      <div className="visto-tarjeta" id="visto-tarjeta" role="dialog" aria-label="Funciones vistas">
        <div className="visto-cab"><b>{k}<span> / {total}</span></b><span>{nombre}</span></div>
        <div className="visto-barra" aria-hidden="true"><i style={{ transform: `scaleX(${k / total})` }} /></div>
        <p>{sub}</p>
        <a className="visto-cta" href="#final" onClick={() => setAbierto(false)}>Reservar mi lugar <span aria-hidden="true">→</span></a>
      </div>
      <button
        type="button"
        className="visto-boton"
        aria-expanded={abierto}
        aria-controls="visto-tarjeta"
        aria-label={`${k} ${nombre} de ${total}. ${sub}`}
        onClick={() => setAbierto((v) => (matchMedia("(hover: hover)").matches ? true : !v))}
        onMouseEnter={() => { if (matchMedia("(hover: hover)").matches) setAbierto(true); }}
      >
        <svg className="visto-anillo" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25" /><circle cx="28" cy="28" r="25" className="arco" style={{ strokeDasharray: L, strokeDashoffset: L * (1 - k / total) }} /></svg>
        <img src="/icono.svg" alt="" width="20" height="20" />
        <span className="visto-globo" key={salto} aria-hidden="true">{k}</span>
      </button>
    </div>
  );
}
