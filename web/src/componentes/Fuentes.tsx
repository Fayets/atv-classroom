import type { CSSProperties } from "react";
import { CASOS, ENTREGABLES, PILARES, REFERENTES } from "@/contenido/copy";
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
   "Recibís" (pedido del dueño, 08/12: "lo veo vago, pueden ser mil cosas"): ya no es una lista con puntos sino la
   carpeta que te llega, con cada entregable como archivo de la app donde lo recibís (Miro, Google Docs, Google
   Sheets). Al verla, la carpeta se abre, los archivos caen uno por uno y cada uno se tilda. */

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

const NOMBRE_APP = { miro: "Tablero de Miro", docs: "Google Docs", sheets: "Google Sheets" } as const;

/* Marcas dibujadas simples (no el archivo oficial de cada logo): la hoja azul con renglones de Docs, la hoja verde con
   grilla de Sheets y el cuadrado amarillo con las rayas de Miro */
function LogoApp({ app }: { app: keyof typeof NOMBRE_APP }) {
  if (app === "miro") return (
    <svg className="fs-logo" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#FFD02F" />
      <path d="M8.6 6.5L11 6.5L9.2 17.5L6.8 17.5zM12.4 6.5L14.8 6.5L13 17.5L10.6 17.5zM16.2 6.5L18.6 6.5L16.8 17.5L14.4 17.5z" fill="#050038" transform="skewX(-8) translate(1.6 0)" />
    </svg>
  );
  const docs = app === "docs";
  return (
    <svg className="fs-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 1.5h8.5l5.5 5.5v13.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2z" fill={docs ? "#4285F4" : "#0F9D58"} />
      <path d="M14.5 1.5V7H20z" fill={docs ? "#A1C2FA" : "#87CEAC"} />
      {docs
        ? <g fill="#fff"><rect x="7.5" y="11" width="9" height="1.6" rx=".5" /><rect x="7.5" y="14" width="9" height="1.6" rx=".5" /><rect x="7.5" y="17" width="6" height="1.6" rx=".5" /></g>
        : <g><rect x="7.3" y="10.5" width="9.4" height="8" rx=".6" fill="#fff" /><path d="M7.3 13.2h9.4M7.3 15.8h9.4M11 10.5v8" stroke="#0F9D58" strokeWidth="1.1" /></g>}
    </svg>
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
              {ENTREGABLES.map((e, i) => (
                <li key={e.id} style={{ "--i": i } as CSSProperties}>
                  <LogoApp app={e.app} />
                  <span className="fs-nombre">{e.nombre}<span className="fs-app">{NOMBRE_APP[e.app]}</span></span>
                  <span className="fs-ok" aria-label="listo"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 8.4l2.4 2.4 5.2-5.4" /></svg></span>
                </li>
              ))}
            </ul>
            <p className="fs-pie"><span className="fs-barra" aria-hidden="true"><i /></span>{ENTREGABLES.length} archivos listos</p>
          </div>
        </div>
      </div>
    </section>
  );
}
