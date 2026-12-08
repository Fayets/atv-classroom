"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { RENGLONES, TOTAL_PREGUNTAS } from "@/contenido/formulario";

/* La balanza de la sección 07 (lenguaje de la referencia 4). En un platillo, lo que das: tus respuestas (una ficha con
   ícono por pregunta del formulario). En el otro, lo que recibís: al entrar en pantalla los entregables caen de a uno
   y con cada peso la balanza se mueve hacia ese lado (con un pequeño rebote, como un peso de verdad). Arranca
   inclinada hacia tus respuestas, que son lo único que hay. Al salir de la pantalla se vacía para repetirse.
   Sin JS o con movimiento reducido se ve ya cargada e inclinada hacia lo que recibís. */

const RECIBIS = [
  { id: "roadmap", largo: "Roadmap", corto: "Roadmap" },
  { id: "setting", largo: "Script de setting", corto: "Script" },
  { id: "oferta", largo: "Oferta", corto: "Oferta" },
  { id: "perfil", largo: "Perfil optimizado", corto: "Perfil" },
];
const GIRO_VACIA = -4; // grados: sin entregables pesan más tus respuestas
const PASO = 2.75; // cuánto se inclina con cada entregable (con los 4: 7°)
const CADA = 850; // ms entre un entregable y el siguiente

/* Un ícono por pregunta del formulario (por su renglón en formulario.ts). Si se agrega una pregunta que no está acá,
   su ficha lleva un tilde. */
const ICONO_PREGUNTA: Record<string, React.ReactNode> = {
  "Tu negocio": <><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
  "Tus datos": <><rect x="6.5" y="3" width="11" height="18" rx="2.5" /><path d="M10.5 18h3" /></>,
  "Tus números": <><path d="M4 20h16" /><path d="M7 16v-4M12 16V8M17 16v-6" /></>,
  "Tu equipo y tu tiempo": <><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9.5" r="2.4" /><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5" /></>,
  "A dónde vas": <><path d="M6 21V4" /><path d="M6 4.5h11l-2.2 3.6L17 11.7H6" /></>,
  "Lo que probaste": <><circle cx="12" cy="12" r="8" /><path d="M6.4 6.4l11.2 11.2" /></>,
};
const TILDE = <path d="M5 12.5l4.2 4.2L19 7" />;

function Icono({ id }: { id: string }) {
  const d: Record<string, React.ReactNode> = {
    roadmap: <><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="6" r="2.2" /><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" /></>,
    setting: <><path d="M4 5h16v11H10l-6 4z" /><path d="M8 9.5h8M8 12.5h5" /></>,
    oferta: <><path d="M3.5 12.2V4h8.2l8.8 8.8-8.2 8.2z" /><circle cx="8" cy="8.5" r="1.6" /></>,
    perfil: <><circle cx="12" cy="9" r="3.6" /><path d="M5 20c1.4-3.4 4-5 7-5s5.6 1.6 7 5" /></>,
  };
  return <svg className="bz-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{d[id]}</svg>;
}

export function Balanza() {
  const ref = useRef<HTMLDivElement>(null);
  const [cargados, setCargados] = useState(RECIBIS.length);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = 0;
    let andando = false;
    const vaciar = () => { window.clearTimeout(t); andando = false; setCargados(0); };
    vaciar();
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.45 && !andando) {
        andando = true;
        let n = 0;
        const sumar = () => { n += 1; setCargados(n); if (n < RECIBIS.length) t = window.setTimeout(sumar, CADA); };
        t = window.setTimeout(sumar, 450);
      } else if (!e.isIntersecting && andando) vaciar();
    }, { threshold: [0, 0.45] });
    io.observe(el);
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, []);

  const giro = GIRO_VACIA + cargados * PASO;
  return (
    <div
      ref={ref}
      className="balanza revelar"
      style={{ ["--giro" as string]: `${giro}deg` } as CSSProperties}
      role="img"
      aria-label={`Una balanza. De un lado, lo que das: tu negocio en ${TOTAL_PREGUNTAS} respuestas. Del otro, lo que recibís: ${RECIBIS.map((r) => r.largo).join(", ")}. Juan IA es el punto de apoyo y la balanza se inclina hacia lo que recibís.`}
    >
      <div className="bz-brazo"><span className="bz-barra" /></div>
      <div className="bz-plato bz-plato--izq">
        <div className="bz-carga bz-carga--das">
          {RENGLONES.map((r, i) => (
            <span key={r} className="bz-ficha" style={{ ["--i" as string]: i } as CSSProperties}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={ICONO_PREGUNTA[r] ? 2.1 : 3} strokeLinecap="round" strokeLinejoin="round">{ICONO_PREGUNTA[r] ?? TILDE}</svg>
              <i /><i />
            </span>
          ))}
        </div>
        <span className="bz-disco" />
        <p className="bz-nombre"><span className="rotulo">Lo que das</span>Tu negocio</p>
      </div>
      <div className="bz-plato bz-plato--der">
        <div className="bz-carga bz-carga--recibis">
          {RECIBIS.map((r, i) => (
            <span key={r.id} className={`bz-bloque bz-bloque--${r.id}${i < cargados ? " puesto" : ""}`}>
              <Icono id={r.id} /><span className="bz-largo">{r.largo}</span><span className="bz-corto">{r.corto}</span>
            </span>
          ))}
        </div>
        <span className="bz-disco" />
        <p className="bz-nombre"><span className="rotulo">Lo que recibís</span>Roadmap y entregables</p>
      </div>
      <div className="bz-apoyo">
        <span className="bz-eje"><img src="/logo/juan-ia.svg" alt="" width="64" height="64" /></span>
        <span className="bz-pie" />
        <span className="bz-base">Juan IA</span>
      </div>
    </div>
  );
}
