"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Foto } from "@/components/ui/Foto";
import { cuandoSeAcerque } from "@/components/movimiento/cerca";

gsap.registerPlugin(ScrollTrigger);

const EDITA = [
  ["Transcribe", "El texto con el tiempo de cada palabra."],
  ["Corta", "Silencios, muletillas y tomas repetidas."],
  ["Corrige el color", "Más contraste y la piel natural."],
  ["Subtitula y viste", "Subtítulos, gráficos dibujados y placas."],
  ["Entrega", "El 9:16 listo en la bandeja, esperando tu OK."],
];
const TOMAS = ["En bruto", "Nuestra edición", "Publicada"];

/* "Cómo lo edita" como una mesa de edición: arriba la tira real (en bruto, con el color corregido y la publicada) y
   abajo la pista con los cinco pasos como clips. Un cabezal rojo recorre la pista con el scroll y enciende el paso por
   el que pasa. Sin movimiento (o sin JS) se ve todo quieto, con los cinco pasos encendidos. */
export function MesaEdicion() {
  const ref = useRef<HTMLDivElement>(null);
  const [paso, setPaso] = useState(-1);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Se arma recién cuando la sección está por llegar a la pantalla (ver movimiento/cerca.ts)
    return cuandoSeAcerque(el, () => {
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top 75%",
        end: "bottom 45%",
        onUpdate: (s) => {
          el.style.setProperty("--p", s.progress.toFixed(4));
          setPaso(s.progress <= 0 ? -1 : Math.min(EDITA.length - 1, Math.floor(s.progress * EDITA.length)));
        },
      });
      el.classList.add("viva");
      return () => { st.kill(); el.classList.remove("viva"); };
    });
  }, []);
  return (
    <div className="mesa" ref={ref} data-r="sube">
      <div className="mesa-cab">
        <p className="rotulo">Cómo lo edita</p>
        <p className="rotulo">Antes y después del color</p>
      </div>
      <figure className="mesa-tira">
        <div className="mesa-tira-in">
          <Foto sizes="(max-width: 600px) 290vw, (max-width: 1000px) 150vw, 1100px" src="/img/edicion-comparacion.jpg" alt="Tres fotogramas del mismo plano: en bruto, con nuestra edición de color y la versión publicada" width={1600} height={989} />
          {TOMAS.map((t, i) => <span key={t} className="mesa-toma" style={{ left: `calc(${(i * 100) / 3}% + 10px)` }}>{t}</span>)}
        </div>
      </figure>
      <div className="mesa-pista-env">
        <ol className="mesa-pista">
          {EDITA.map(([b, s], i) => (
            <li key={b} className={paso >= i ? "pasado" : ""} aria-current={paso === i ? "step" : undefined}>
              <span className="mesa-clip"><i>0{i + 1}</i><b>{b}</b></span>
              <span className="mesa-tx">{s}</span>
            </li>
          ))}
        </ol>
        <span className="mesa-cabezal" aria-hidden="true" />
      </div>
    </div>
  );
}
