import { PILARES, REFERENTES } from "@/contenido/copy";
import { RESUMEN_PREGUNTAS, TOTAL_PREGUNTAS } from "@/contenido/formulario";
import { Conexiones } from "./Conexiones";

/* 05 · De dónde sale lo que sabe Juan IA (lenguaje de la referencia 2: fuentes que entran a una app central).
   Las tres fuentes aprobadas + tu negocio → Juan IA → tu Roadmap y entregables. Con caras, no solo nombres.
   "Tu negocio" cuenta las respuestas del formulario y las nombra con lo que dice formulario.ts: si cambian las
   preguntas, cambia solo. En el celular las cuatro fuentes van en una grilla de 2 × 2 (con rótulos cortos). */

/* Tu negocio: una hojita de respuestas con tildes, otra detrás, y el número de preguntas en rojo */
function IconoRespuestas() {
  return (
    <span className="fu-fotos fu-fotos--hoja" aria-hidden="true">
      <svg viewBox="7 5 50 54">
        <rect className="fu-hoja-atras" x="12" y="10" width="34" height="44" rx="6" transform="rotate(-10 29 32)" />
        <rect className="fu-hoja" x="17" y="12" width="34" height="44" rx="6" />
        {[23, 32, 41].map((y, i) => (
          <g key={y}>
            {i < 2 ? <><circle className="fu-hoja-ok" cx="24.5" cy={y} r="3.6" /><path className="fu-hoja-tilde" d={`M22.9 ${y}l1.2 1.2 2.3-2.4`} /></>
              : <circle className="fu-hoja-vacio" cx="24.5" cy={y} r="3.2" />}
            <path className="fu-hoja-linea" d={`M31 ${y}h${i === 1 ? 10 : 14}`} />
          </g>
        ))}
      </svg>
      <b className="fu-hoja-n num">{TOTAL_PREGUNTAS}</b>
    </span>
  );
}

function Fotos({ id }: { id: string }) {
  if (id === "experiencia") return <span className="fu-fotos"><img src="/img/juan-avatar-176.webp" alt="Juan" width="56" height="56" loading="lazy" /></span>;
  if (id === "conocimiento") return (
    <span className="fu-fotos fu-fotos--grupo">
      {REFERENTES.map((r) => <img key={r.nombre} src={r.foto} alt={r.nombre} title={r.nombre} width="40" height="40" loading="lazy" />)}
    </span>
  );
  return <span className="fu-fotos"><img src="/img/equipo-atv-480.webp" alt="El equipo de ATV" width="56" height="56" loading="lazy" /></span>;
}

export function Fuentes() {
  return (
    <section className="seccion seccion--clara seccion--pegada fuentes" aria-labelledby="fuentes-titulo">
      <div className="env">
        <h2 className="titulo revelar" id="fuentes-titulo">Todo ese conocimiento,<span className="tenue"> aplicado a tu negocio.</span></h2>

        <div className="fu-tarjeta revelar" data-conexiones>
          <Conexiones />
          <ul className="fu-fuentes" aria-label="De dónde sale lo que sabe Juan IA">
            {PILARES.map((p) => (
              <li key={p.id} className="fu-nodo" data-nodo="fuente">
                <Fotos id={p.id} />
                <span className="fu-nodo-tx">
                  <span className="fu-rotulo"><span className="fu-largo">{p.rotulo}</span><span className="fu-corto">{p.corto}</span></span>
                  <span className="fu-cifra num">{p.cifra}<span className="mon">{p.moneda}</span></span>
                  <span className="fu-frase">{p.frase}</span>
                </span>
              </li>
            ))}
            <li className="fu-nodo fu-nodo--tuyo" data-nodo="fuente">
              <IconoRespuestas />
              <span className="fu-nodo-tx">
                <span className="fu-rotulo">Tu negocio</span>
                <span className="fu-cifra fu-cifra--tx num">{TOTAL_PREGUNTAS}<span className="fu-cifra-u"> respuestas</span></span>
                <span className="fu-frase">{RESUMEN_PREGUNTAS}</span>
              </span>
            </li>
          </ul>

          <div className="fu-centro" data-nodo="centro">
            <span className="fu-app"><img src="/logo/juan-ia.svg" alt="" width="88" height="88" /></span>
            <span className="fu-app-nombre">Juan IA</span>
          </div>

          <div className="fu-salida" data-nodo="salida">
            <span className="fu-rotulo">Recibís</span>
            <p className="fu-salida-t">Tu Roadmap</p>
            <ul>
              <li>Script de setting</li>
              <li>Oferta</li>
              <li>Perfil optimizado</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
