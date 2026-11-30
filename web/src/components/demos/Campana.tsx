"use client";

import { useEffect, useRef, useState } from "react";
import { Ventana, Sello } from "@/components/ui/piezas";

/* La campaña nace apagada; la prendés vos (como en la landing anterior). Al prenderla cae el sello de tu OK. */
export function Campana() {
  const [on, setOn] = useState(false);
  const [gasto, setGasto] = useState(0);
  const t = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (t.current) clearInterval(t.current); }, []);
  const cambiar = () => {
    const nuevo = !on;
    setOn(nuevo);
    if (t.current) clearInterval(t.current);
    if (nuevo) t.current = setInterval(() => setGasto((g) => g + 0.37), 900);
  };
  return (
    <div className={`campana-escena ${on ? "on" : ""}`}>
      <Ventana url={<><b>Leverage</b> · Anuncios · Campaña nueva</>}>
        <div className="camp">
          <div className="camp-arriba">
            <div><span className="rotulo">Campaña</span><b>Clase del jueves · Leads</b></div>
            <button type="button" className="interruptor" aria-pressed={on} onClick={cambiar}><i aria-hidden="true" /><span>{on ? "Prendida por vos" : "Apagada"}</span></button>
          </div>
          <ul className="camp-arbol">
            <li><span className="k">Conjunto 1</span><b>Público frío · intereses</b>
              <ul><li><span className="k">Anuncio</span>Estático · Qué hace cada pieza</li><li><span className="k">Anuncio</span>Video · El error al lanzar</li></ul></li>
            <li><span className="k">Conjunto 2</span><b>Interactuaron en 30 días</b>
              <ul><li><span className="k">Anuncio</span>Estático · Tu closer no es el problema</li><li><span className="k">Anuncio</span>UGC · Caso real con números</li></ul></li>
          </ul>
          <div className="camp-pie" aria-live="polite">
            <span>Gasto hasta ahora: <b>US$ {gasto ? gasto.toFixed(2).replace(".", ",") : "0"}</b></span>
            <span className="rotulo">{on ? "Prendida · el trafficker la mira cada día" : gasto ? "En pausa · dejó de gastar al instante" : "Armada y en pausa · esperando que la prendas"}</span>
          </div>
        </div>
      </Ventana>
      <Sello uid="sello-camp" className="camp-sello" />
    </div>
  );
}
