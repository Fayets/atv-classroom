"use client";

import { useEffect, useState } from "react";

/* Una cara grande que va cambiando (pedido del dueño, 08/12: "un avatar que vaya cambiando, para mostrar varios") y,
   debajo, la fila con todas, con la que se ve marcada. Se usa en "Conocimiento adquirido" con los referentes y queda
   lista para los casos de éxito. Cambia cada `cada` ms, solo con la pestaña visible; con movimiento reducido queda
   quieta en la primera. Es decorativo: el texto de la tarjeta dice lo mismo. */
type Cara = { nombre: string; foto: string };

export function CarasQueRotan({ caras, cada = 2200 }: { caras: readonly Cara[]; cada?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (caras.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => { if (!document.hidden) setI((x) => (x + 1) % caras.length); }, cada);
    return () => clearInterval(t);
  }, [caras.length, cada]);

  return (
    <span className="cqr" aria-hidden="true">
      <span className="cqr-grande">
        {caras.map((c, k) => <img key={c.foto} className={k === i ? "on" : undefined} src={c.foto} alt="" width="96" height="96" loading="lazy" decoding="async" />)}
      </span>
      <span className="cqr-fila">
        {caras.map((c, k) => <img key={c.foto} className={k === i ? "on" : undefined} src={c.foto} alt="" title={c.nombre || undefined} width="28" height="28" loading="lazy" decoding="async" />)}
      </span>
    </span>
  );
}
