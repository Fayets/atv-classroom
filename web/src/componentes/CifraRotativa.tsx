"use client";

import { useEffect, useState } from "react";

/* La cifra del hero (US$10K → 50K → 100K → 250K) gira como un dado: cada cifra es una cara de un prisma que rota
   sobre su eje horizontal y muestra la cara siguiente (no aparece y desaparece). Todas las caras ocupan la misma celda
   (la más ancha define el ancho): el giro no mueve nada alrededor.
   - Para lectores de pantalla se lee la frase completa una sola vez.
   - Se detiene con la pestaña oculta. Con movimiento reducido cambia sin girar.
   - Arranca por la cifra más larga (US$100K): si arrancara por la más corta, cada cifra más ancha que aparece cuenta
     como un "contenido más grande" nuevo y el LCP se corre a los 7-8 segundos. El orden del ciclo es el mismo. */
export function CifraRotativa({ cifras, cada = 2600 }: { cifras: string[]; cada?: number }) {
  const n = cifras.length;
  // cuántos cuartos de vuelta lleva (crece siempre: el dado gira siempre para el mismo lado)
  const [giro, setGiro] = useState(() => cifras.reduce((m, c, k) => (c.length > cifras[m].length ? k : m), 0));
  useEffect(() => {
    const t = window.setInterval(() => { if (!document.hidden) setGiro((g) => g + 1); }, cada);
    return () => clearInterval(t);
  }, [cada]);
  const activa = giro % n;
  const paso = 360 / n;
  // distancia de cada cara al eje: con 4 caras, media altura (un cubo)
  const radio = 0.56 / Math.tan(Math.PI / n);
  return (
    <span className="cifra-rot">
      <span className="oculto">{cifras.join(", ")}</span>
      <span className="dado" aria-hidden="true" style={{ ["--paso" as string]: `${paso}deg`, ["--radio" as string]: `${radio}em` }}>
        <span className="dado-cubo" style={{ ["--giro" as string]: giro }}>
          {cifras.map((c, k) => (
            <span key={c} className={`dado-cara${k === activa ? " activa" : ""}`} style={{ ["--k" as string]: k }}>{c}</span>
          ))}
        </span>
      </span>
    </span>
  );
}
