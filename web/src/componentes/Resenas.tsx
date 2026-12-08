"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { RESENAS, VIDEOS, type Resena, type Video } from "@/contenido/resenas";

/* 08 · Reseñas: primero 4 testimonios en video (08/12), después el muro de capturas reales de WhatsApp de usuarios
   de la beta, sin editar el texto (teléfonos tapados; las fotos de perfil se ven). Sin nombres ni textos de aclaración (pedido del dueño, 07/12). Tres columnas fijas (como la marca del
   dueño), repartidas solas por altura (ver COLUMNAS). Tocar una captura la abre grande en un <dialog>
   nativo (Escape o tocar afuera cierra).
   "Más reseñas": una tarjeta borrosa con capturas que suben solas, como un chat que se mueve. Da la idea de que hay
   más (las hay, pero no nos las pasaron). No se puede abrir ni leer: es decorado (aria-hidden, sin botón).
   Celular y tablet (≤ 899 px): en vez de una columna larga, una fila que se desliza de costado (con imán en cada
   captura y puntitos abajo que dicen en cuál vas; tocar un puntito lleva a esa). Todas las capturas en marcos iguales.
   Ahí las capturas NO se abren al tocarlas (pedido del dueño, 07/12): ya se leen en la fila, y así tocar para deslizar
   no abre una por error. No son botones (ni con el teclado) y, por las dudas, el CSS les saca el toque. */

/* Columnas de la PC armadas solas (08/12, al pasar de 5 a 13 capturas): cada captura, en el orden de RESENAS, va a
   la columna más corta; "más reseñas" cierra la más corta del final (es la que sigue de largo bajo el borde). */
const COLUMNAS: (string | "mas")[][] = (() => {
  const cols: string[][] = [[], [], []];
  const alto = [0, 0, 0];
  for (const r of RESENAS) {
    const c = alto.indexOf(Math.min(...alto));
    cols[c].push(r.id);
    alto[c] += r.alto / r.ancho + 0.06; // alto relativo al ancho de la columna, más el espacio entre capturas
  }
  cols[alto.indexOf(Math.min(...alto))].push("mas");
  return cols;
})();
/* orden en el celular (la fila que se desliza): el de RESENAS, pero las capturas anchas de mucho texto (se leen
   chiquitas en el celular) no van primeras: cada una entra después de dos que se leen bien. "Más reseñas" al final. */
const LETRA_CHICA = ["carlos-semana", "evergreen"];
const ORDEN_MOVIL = (() => {
  const legibles = RESENAS.map((r) => r.id).filter((id) => !LETRA_CHICA.includes(id));
  const chicas = RESENAS.map((r) => r.id).filter((id) => LETRA_CHICA.includes(id));
  const orden: string[] = [];
  legibles.forEach((id, k) => { orden.push(id); if (k % 2 === 1 && chicas.length) orden.push(chicas.shift()!); });
  return [...orden, ...chicas, "mas"];
})();
const MOVIL = "(max-width: 899px)"; // el mismo corte que la fila deslizable del CSS
const MAS = ["ana", "laura", "criterio"]; // capturas que pasan borrosas (la tira se repite para que el giro no se corte)

/* Un testimonio en video: la portada con el botón de play. Al tocarlo, el video se abre en un pop-up (el <dialog> de
   abajo) y arranca con sonido (pedido del dueño, 08/12). La tarjeta no cambia de clase: si cambiara, React le borraría
   la clase "visto" que pone Comportamiento y la tarjeta desaparecería (pasó el 08/12). */
function VideoTestimonio({ v, n, abrir }: { v: Video; n: number; abrir: (v: Video) => void }) {
  return (
    <li className="video revelar" style={{ ["--d" as string]: `${n * 0.06}s` } as CSSProperties}>
      <button type="button" className="video-play" onClick={() => abrir(v)} aria-label={`Ver el testimonio en video ${n + 1} (${v.duracion})`}>
        <img src={`/videos/${v.id}.webp`} width={480} height={400} alt="" loading="lazy" decoding="async" />
        <span className="video-boton" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg></span>
        <span className="video-dura num">{v.duracion}</span>
      </button>
    </li>
  );
}

export function Resenas() {
  const dlg = useRef<HTMLDialogElement>(null);
  const [abierta, setAbierta] = useState<Resena | null>(null);
  const abrir = (r: Resena) => { if (matchMedia(MOVIL).matches) return; setAbierta(r); dlg.current?.showModal(); };
  const [movil, setMovil] = useState(false);
  useEffect(() => {
    const mq = matchMedia(MOVIL);
    const ver = () => { setMovil(mq.matches); if (mq.matches) dlg.current?.close(); };
    ver();
    mq.addEventListener("change", ver);
    return () => mq.removeEventListener("change", ver);
  }, []);
  const cerrar = () => dlg.current?.close();

  // el pop-up de los videos (también en el celular). Al cerrarlo se desmonta el video, así deja de sonar.
  const dlgVideo = useRef<HTMLDialogElement>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const abrirVideo = (v: Video) => { setVideo(v); dlgVideo.current?.showModal(); };
  const cerrarVideo = () => dlgVideo.current?.close();
  const elVideo = useRef<HTMLVideoElement>(null);
  // arranca solo al abrirse (el toque en la portada cuenta como permiso para sonar); si el navegador no deja, quedan los controles
  useEffect(() => { if (video) elVideo.current?.play().catch(() => {}); }, [video]);
  const porId = Object.fromEntries(RESENAS.map((r) => [r.id, r]));

  // celular: qué captura se está viendo en la fila (para los puntitos)
  const muro = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState(0);
  const paso = () => {
    const el = muro.current;
    const uno = el?.querySelector<HTMLElement>(".muro-item");
    return el && uno ? uno.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0") : 0;
  };
  useEffect(() => {
    const el = muro.current;
    if (!el) return;
    let cuadro = 0;
    const leer = () => { cuadro = 0; const p = paso(); if (p) setVista(Math.min(ORDEN_MOVIL.length - 1, Math.round(el.scrollLeft / p))); };
    const alMover = () => { if (!cuadro) cuadro = requestAnimationFrame(leer); };
    el.addEventListener("scroll", alMover, { passive: true });
    return () => { el.removeEventListener("scroll", alMover); cancelAnimationFrame(cuadro); };
  }, []);
  const irA = (k: number) => {
    const el = muro.current;
    if (!el) return;
    el.scrollTo({ left: k * paso(), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section className="seccion seccion--noche resenas" aria-labelledby="resenas-titulo">
      <div className="env">
        <h2 className="titulo revelar" id="resenas-titulo">Lo que dicen quienes<span className="tenue"> ya usan Juan IA.</span></h2>

        <ul className="videos" aria-label="Testimonios en video">
          {VIDEOS.map((v, n) => <VideoTestimonio key={v.id} v={v} n={n} abrir={abrirVideo} />)}
        </ul>

        <div className="muro" ref={muro}>
          {COLUMNAS.map((col, c) => (
            <ul key={c} className="muro-col">
              {col.map((id, i) => {
                const estilo = { ["--o" as string]: ORDEN_MOVIL.indexOf(id), ["--d" as string]: `${Math.min(c + i * 3, 8) * 0.06}s` } as CSSProperties;
                if (id === "mas") return (
                  <li key="mas" className="muro-item muro-item--mas revelar" style={estilo} aria-hidden="true">
                    <div className="muro-borroso">
                      <div className="muro-tira">
                        {[...MAS, ...MAS].map((m, k) => <img key={k} src={`/resenas/${m}-480.webp`} width={porId[m].ancho} height={porId[m].alto} alt="" loading="lazy" decoding="async" />)}
                      </div>
                    </div>
                  </li>
                );
                const r = porId[id];
                const img = (
                  <img
                    src={`/resenas/${r.id}-480.webp`}
                    srcSet={`/resenas/${r.id}-480.webp 480w, /resenas/${r.id}-900.webp 900w`}
                    sizes="(max-width: 899px) 84vw, 380px"
                    width={r.ancho} height={r.alto} alt={r.alt} loading="lazy" decoding="async"
                  />
                );
                return (
                  <li key={r.id} className="muro-item revelar" style={estilo}>
                    {movil ? <div className="muro-boton">{img}</div> : <button type="button" className="muro-boton" onClick={() => abrir(r)} aria-label="Ver grande esta reseña">{img}</button>}
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
        <div className="muro-puntos">
          {ORDEN_MOVIL.map((id, k) => (
            <button key={id} type="button" className={k === vista ? "activo" : undefined} onClick={() => irA(k)} aria-label={id === "mas" ? "Ir al final" : `Ver la reseña ${k + 1}`} aria-current={k === vista ? "true" : undefined} />
          ))}
        </div>
      </div>

      <dialog ref={dlg} className="visor" aria-label="Reseña" onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }} onClose={() => setAbierta(null)}>
        {abierta ? <img src={`/resenas/${abierta.id}-900.webp`} width={abierta.ancho} height={abierta.alto} alt={abierta.alt} /> : null}
        <button type="button" className="visor-cerrar" onClick={cerrar} aria-label="Cerrar"><i /><i /></button>
      </dialog>

      <dialog ref={dlgVideo} className="visor visor--video" aria-label="Testimonio en video" onClick={(e) => { if (e.target === e.currentTarget) cerrarVideo(); }} onClose={() => setVideo(null)}>
        {video ? <video ref={elVideo} key={video.id} src={`/videos/${video.id}.mp4`} poster={`/videos/${video.id}.webp`} width={480} height={400} controls playsInline /> : null}
        <button type="button" className="visor-cerrar" onClick={cerrarVideo} aria-label="Cerrar"><i /><i /></button>
      </dialog>
    </section>
  );
}
