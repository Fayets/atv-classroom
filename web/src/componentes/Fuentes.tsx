import type { CSSProperties } from "react";
import { CASOS, PILARES, REFERENTES } from "@/contenido/copy";
import { RECIBIS, type Recibis } from "@/contenido/entregables";
import { RESUMEN_PREGUNTAS, TOTAL_PREGUNTAS } from "@/contenido/formulario";
import { CarasQueRotan } from "./CarasQueRotan";
import { Conexiones } from "./Conexiones";

/* 05 · De dónde sale lo que sabe Juan IA (lenguaje de la referencia 2: fuentes que entran a una app central).
   Las tres fuentes aprobadas + tu negocio → Juan IA → tu Roadmap y entregables. Con caras, no solo nombres.
   "Tu negocio" cuenta las respuestas del formulario y las nombra con lo que dice formulario.ts: si cambian las
   preguntas, cambia solo. En el celular las cuatro fuentes van en una grilla de 2 × 2 (con rótulos cortos).
   Prioridad (pedido del dueño, 08/12): "Conocimiento adquirido" va primero, oscuro y más grande, con la cara de cada
   referente que va cambiando (CarasQueRotan, solo los 4 referentes) y la fila con todos; en el celular ocupa el ancho
   entero. "Resultados con clientes" ya no lleva la foto del equipo: la cara de cada caso de éxito (CASOS) va
   cambiando; sin casos, un ícono de crecimiento.
   "Recibís" (pedido del dueño, 08/12: "lo veo vago, pueden ser mil cosas"): la carpeta que te llega, con los tres
   entregables de la sección 04 (alineado el 09/12; antes eran 7 archivos de Miro, Docs y Sheets): diagnóstico, Roadmap
   y cuadernos, cada uno con un dibujito que repite el de su sección (embudo, calendario, cuaderno de cartón). Al verla,
   la carpeta se abre, los entregables caen uno por uno y cada uno se tilda. */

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

/* Resultados: un ícono de crecimiento mientras no haya fotos de casos */
function IconoResultados() {
  return (
    <span className="fu-fotos fu-fotos--icono" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M4 17l5-5 3.5 3.5L20 8" /><path d="M14.5 8H20v5.5" /></svg>
    </span>
  );
}

function Fotos({ id }: { id: string }) {
  if (id === "experiencia") return <span className="fu-fotos"><img src="/img/juan-avatar-176.webp" alt="Juan" width="56" height="56" loading="lazy" /></span>;
  if (id === "conocimiento") return <CarasQueRotan caras={REFERENTES} />;
  return CASOS.length ? <CarasQueRotan caras={CASOS} /> : <IconoResultados />;
}

/* La carpeta de "Recibís": fondo, dos hojas que asoman y la tapa, que se abre al animar */
function IconoCarpeta() {
  return (
    <span className="fs-carpeta" aria-hidden="true">
      <svg viewBox="0 0 48 40">
        <path className="fs-c-fondo" d="M4 8a4 4 0 0 1 4-4h10l4 4h18a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
        <rect className="fs-c-hoja fs-c-hoja--1" x="10" y="9" width="24" height="22" rx="2" />
        <rect className="fs-c-hoja fs-c-hoja--2" x="15" y="11" width="24" height="22" rx="2" />
        <path className="fs-c-tapa" d="M4 17a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v17a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
      </svg>
    </span>
  );
}

/* Un dibujito por entregable, con los colores de su sección: el embudo en crema con la etapa rota en rojo, el calendario con el
   bloque rojo arriba y los días en crema, y el cuaderno de cartón con su goma */
function IconoEntregable({ id }: { id: Recibis }) {
  return (
    <span className="fs-ic" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        {id === "diagnostico" ? (
          <>
            <path d="M3 4.5h18l-2 4.6H5z" fill="#ece6dc" />
            <path d="M5.6 10.4h12.8l-2 4.6H7.6z" fill="#e0533f" />
            <path d="M8.4 16.3h7.2v4.4H8.4z" fill="#ece6dc" opacity=".45" />
          </>
        ) : id === "roadmap" ? (
          <>
            <rect x="3" y="3.5" width="18" height="5" rx="1.5" fill="#c93b2d" />
            <rect x="3" y="10" width="18" height="4.6" rx="1.4" fill="#f7f2e8" />
            <rect x="3" y="16.2" width="18" height="4.6" rx="1.4" fill="#f7f2e8" />
            <rect x="4.6" y="11.4" width="1.9" height="1.9" rx=".5" fill="#2c2a27" />
            <rect x="4.6" y="17.6" width="1.9" height="1.9" rx=".5" fill="#2c2a27" />
            <path d="M8.2 12.3h7M8.2 18.5h9.5" stroke="#b5ada1" strokeWidth="1.1" strokeLinecap="round" />
          </>
        ) : (
          <>
            <rect x="6.2" y="3.6" width="13.4" height="17.6" rx="1.8" fill="#efe4cf" />
            <rect x="4.6" y="2.6" width="13.4" height="17.6" rx="1.8" fill="#c4965f" />
            <path d="M4.6 4.4a1.8 1.8 0 0 1 1.8-1.8h.6v17.6h-.6a1.8 1.8 0 0 1-1.8-1.8z" fill="#a87c4a" />
            <rect x="14.3" y="1.9" width="1.7" height="19" rx=".85" fill="#cf3a2b" />
            <path d="M8.6 15.6h3.8" stroke="#5a3a17" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
          </>
        )}
      </svg>
    </span>
  );
}

/* el orden en pantalla: primero lo que se compró (la prioridad), después lo que se hizo y lo que se dio */
const ORDEN = ["conocimiento", "experiencia", "clientes"];

export function Fuentes() {
  return (
    <section className="seccion seccion--clara seccion--pegada fuentes" aria-labelledby="fuentes-titulo">
      <div className="env">
        <h2 className="titulo revelar" id="fuentes-titulo">Todo ese conocimiento,<span className="tenue"> aplicado a tu negocio.</span></h2>

        <div className="fu-tarjeta revelar" data-conexiones>
          <Conexiones />
          <ul className="fu-fuentes" aria-label="De dónde sale lo que sabe Juan IA">
            {ORDEN.map((id) => PILARES.find((p) => p.id === id)!).map((p) => (
              <li key={p.id} className={`fu-nodo${p.id === "conocimiento" ? " fu-nodo--destacado" : ""}`} data-nodo="fuente">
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

          <div className="fu-salida" data-nodo="salida" data-anima>
            <div className="fs-cab">
              <IconoCarpeta />
              <span className="fs-cab-tx">
                <span className="fu-rotulo">Recibís</span>
                <span className="fu-salida-t">Tu carpeta</span>
              </span>
            </div>
            <ul className="fs-archivos">
              {RECIBIS.map((e, i) => (
                <li key={e.id} style={{ "--i": i } as CSSProperties}>
                  <IconoEntregable id={e.id} />
                  <span className="fs-nombre">{e.nombre}<span className="fs-app">{e.detalle}</span></span>
                  <span className="fs-ok" aria-label="listo"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 8.4l2.4 2.4 5.2-5.4" /></svg></span>
                </li>
              ))}
            </ul>
            <p className="fs-pie"><span className="fs-barra" aria-hidden="true"><i /></span>Todo listo para usar</p>
          </div>
        </div>
      </div>
    </section>
  );
}
