"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Ventana, Telefono } from "@/components/ui/piezas";
import { Foto } from "@/components/ui/Foto";
import { cuandoSeAcerque } from "@/components/movimiento/cerca";

gsap.registerPlugin(ScrollTrigger);

const PROMPT = "Cuando alguien responda mi historia con MARKETING, pasale la clase y preguntale a qué se dedica y cuánto factura. Si tiene oferta y factura más de 2k, mandale mi link de agenda. Si no, la clase gratis. A los 3 días, seguimiento con un caso real.";
const REPLY = "Listo. La armé en 4 pasos. Revisala y activala:";

/* Automatización en una frase: a medida que bajás, el pedido se escribe, el agente responde, aparecen los 4 pasos y se activa.
   Al lado, la conversación de ejemplo pasa paso a paso, sincronizada con el nodo que se está usando. */
export function Automatizacion() {
  // Arranca completa (así se ve sin JS); con JS, lo que se ve lo decide el scroll.
  const [pr, setPr] = useState(PROMPT);
  const [resp, setResp] = useState(2); // 0 nada · 1 escribiendo · 2 respondió
  const [nodos, setNodos] = useState(4);
  const [activa, setActiva] = useState(true);
  const [dm, setDm] = useState(99); // cuántos mensajes de la charla se ven
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !caja.current) return;
    // Atada al scroll: lo que se ve depende de cuánto bajaste (si bajás rápido, se arma rápido; si subís, se desarma).
    const lim = (x: number) => Math.max(0, Math.min(1, x));
    // Cada parte con su propio tramo de scroll: en el celular la ventana y el teléfono van uno debajo del otro.
    const armar = (p: number) => {
      setPr(PROMPT.slice(0, Math.round(lim(p / 0.4) * PROMPT.length)));
      setResp(p > 0.5 ? 2 : p > 0.4 ? 1 : 0);
      setNodos(Math.floor(lim((p - 0.5) / 0.3) * 4.99));
      setActiva(p > 0.85);
    };
    const charla = (p: number) => setDm(Math.floor(lim(p / 0.9) * 13.99));
    // Se arma recién cuando la sección está por llegar a la pantalla (ver movimiento/cerca.ts)
    return cuandoSeAcerque(caja.current, () => {
      const c = caja.current!, ventana = c.querySelector(".ventana"), tel = c.querySelector(".auto-tel");
      const st = ScrollTrigger.create({ trigger: ventana, start: "top 85%", end: "bottom 75%", onUpdate: (self) => armar(self.progress), onRefresh: (self) => armar(self.progress) });
      const st2 = ScrollTrigger.create({ trigger: tel, start: "top 85%", end: "bottom 80%", onUpdate: (self) => charla(self.progress), onRefresh: (self) => charla(self.progress) });
      return () => { st.kill(); st2.kill(); };
    });
  }, []);
  const paso = dm >= 9 ? 4 : dm >= 7 ? 3 : dm >= 4 ? 2 : dm >= 1 ? 1 : 0;
  const v = (n: number) => (dm >= n ? "ve" : "");
  return (
    <div className="auto dos" ref={caja}>
      <Ventana url={<><b>Leverage</b> · Automatizaciones · Nueva</>}>
        <div className="auto-cuerpo">
          <div className="auto-pedido">{pr}<i className="cursor" /></div>
          <div className={`auto-agente ${resp ? "ve" : ""}`}><span className="ini">A</span><div><small>Agente de automatizaciones</small><p>{resp === 2 ? REPLY : <span className="tres"><i /><i /><i /></span>}</p></div></div>
          <ol className="flujo">
            {[
              ["↩", "Disparador", <>Responde tu historia con <b>&quot;MARKETING&quot;</b></>],
              ["☰", "Mensaje con botones", <>&quot;¡Hola! Te paso la clase. Antes, ¿a qué te dedicás?&quot;<span className="chipz"><span>Tengo un programa</span><span>Estoy arrancando</span></span></>],
              ["?", "Pregunta", <>&quot;¿Más o menos cuánto facturás por mes hoy?&quot;</>],
              ["IA", "Calificación con IA", <>¿Tiene oferta y factura más de 2k por mes?<span className="ramas"><span className={paso === 4 ? "pega" : ""}><b>Califica</b>Link de agenda, recordatorio 24 h antes y aviso al setter</span><span><b>No califica</b>Le llega la clase gratis</span><span><b>A los 3 días</b>Seguimiento con un caso real</span></span></>],
            ].map(([ic, k, t], i) => (
              <li key={i} className={`${nodos > i ? "ve" : ""} ${paso === i + 1 ? "usa" : ""}`}><span className={`ic ${i === 3 ? "r" : ""}`}>{ic}</span><div><small>{k}</small><p>{t}</p></div></li>
            ))}
          </ol>
          <button type="button" className={`auto-activar ${nodos >= 4 ? "ve" : ""} ${activa ? "on" : ""}`} onClick={() => setActiva(true)}><span className="vivo" />{activa ? "Activa · escuchando tu historia" : "Activar automatización"}</button>
        </div>
      </Ventana>
      <div className="auto-tel">
        <Telefono ancho={320} inclinar="der" etiqueta="Conversación de ejemplo en Instagram: responde a la historia con MARKETING, contesta dos preguntas, la IA califica y agenda">
          <div className="dm">
            <div className="dm-cab"><span className="bk">‹</span><span className="av" /><div><b>juanxcarrizo</b><small>Activo ahora</small></div></div>
            <div className="dm-hilo">
              <div className={`m sys ${v(1)}`}>Hoy 19:02</div>
              <div className={`m historia yo ${v(1)}`}><small>Respondiste a su historia</small><Foto src="/img/estatico-2-historia.jpg" alt="" sizes="72px" /></div>
              <div className={`m yo ${v(2)}`}><div className="b">MARKETING</div></div>
              <div className={`m ${v(4)}`}><div className="b">¡Hola! Te paso la clase. Antes, ¿a qué te dedicás?</div></div>
              <div className={`opciones ${v(5)}`}><span className={dm >= 6 ? "elegida" : ""}>Tengo un programa</span><span>Estoy arrancando</span></div>
              <div className={`m ${v(7)}`}><div className="b">¿Y más o menos cuánto facturás por mes hoy?</div></div>
              <div className={`m yo ${v(8)}`}><div className="b">Unos 4k, quiero llegar a 10k</div></div>
              <div className={`m ia ${v(9)}`}><span><i className="vivo" />IA · califica ✓</span></div>
              <div className={`m cta ${v(10)}`}><div className="b">Con eso conviene verlo en una llamada de 20 min con el equipo.<b>Elegir horario →</b></div></div>
              <div className={`m yo ${v(11)}`}><div className="b">Listo, agendé el jueves 19 h</div></div>
              <div className={`m ${v(12)}`}><div className="b">Genial, te espero. Mañana te llega el recordatorio.</div></div>
              <div className={`m sys ${v(13)}`}>Agenda confirmada · el setter ya tiene el resumen</div>
            </div>
            <div className="dm-pie"><span>Mensaje…</span><span>🎙</span></div>
          </div>
        </Telefono>
        <p className="mano auto-mano">la IA califica. el link solo va al que corresponde.</p>
      </div>
    </div>
  );
}
