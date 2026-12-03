"use client";

import { useEffect, useRef, useState } from "react";
import { useReducido } from "@/components/movimiento/useCliente";
import { Foto } from "@/components/ui/Foto";

const THS = [
  { img: "/img/juan-trabajando.jpg", tx: ["3 REELS", "1 VIDEO"], c: "", pos: undefined },
  { img: "/img/equipo-atv.jpg", tx: ["PUBLICÁ", "MENOS"], c: "b", pos: "50% 60%" },
  { img: "/img/juan-edicion-poster.jpg", tx: ["NO ES LA", "FRECUENCIA"], c: "c", pos: undefined },
];
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* Prueba A/B/C: el foco pasa por las tres miniaturas y se queda la que gana (la B), como en la landing anterior. */
export function Packaging() {
  const [foco, setFoco] = useState(-1);
  const reducido = useReducido();
  const [ganaAnim, setGana] = useState(false);
  const gana = reducido || ganaAnim;
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reducido) return;
    let vivo = false, corriendo = false;
    const ciclo = async () => {
      if (corriendo) return;
      corriendo = true;
      while (vivo) {
        setGana(false);
        for (let r = 0; r < 2 && vivo; r++) for (let i = 0; i < 3 && vivo; i++) { setFoco(i); await espera(520); }
        setFoco(-1); setGana(true); await espera(5200);
      }
      corriendo = false;
    };
    const o = new IntersectionObserver(([e]) => { vivo = e.isIntersecting; if (vivo) ciclo(); }, { threshold: 0.3 });
    if (caja.current) o.observe(caja.current);
    return () => { vivo = false; o.disconnect(); };
  }, [reducido]);
  return (
    <div className="pack" ref={caja}>
      <div className="pack-ti"><span className="rotulo">Título</span><b>Cómo genero demanda con 3 reels y 1 video por mes</b></div>
      <div className="pack-ths">
        {THS.map((t, i) => (
          <div key={i} className={`th ${foco === i ? "on" : ""} ${gana && i === 1 ? "gana" : ""} ${gana && i !== 1 ? "pierde" : ""}`}>
            <div className="im">
              <Foto src={t.img} alt="" sizes="(max-width: 700px) 45vw, 280px" style={{ objectPosition: t.pos }} />
              <span className={`tx ${t.c}`}>{t.tx[0]}<br />{t.tx[1]}</span>
            </div>
            <span className="ab">{"ABC"[i]}</span>
          </div>
        ))}
      </div>
      <span className="rotulo">3 versiones para probar · se queda la que gana</span>
    </div>
  );
}
