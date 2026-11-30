"use client";

import { useEffect, useRef, useState } from "react";

/* El video real de Juan con el botón grande encima. Se carga recién al tocar play (preload="none"): son 15 MB que no
   tienen por qué bajar si nadie lo mira. La imagen de portada tampoco baja con la página: se pide cuando el video se
   está por ver (en WebP y del ancho que corresponde a la pantalla). Si se está reproduciendo y sale de la pantalla,
   se pausa. */
export function Video() {
  const v = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [portada, setPortada] = useState<string | undefined>(undefined);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setPortada((p) => p ?? `/img/v/juan-edicion-poster-${innerWidth * devicePixelRatio > 900 ? 1280 : 720}.webp`);
      else if (!el.paused) el.pause();
    }, { rootMargin: "800px 0px" });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const play = () => { setOn(true); v.current?.play(); };
  return (
    <div className={`video ${on ? "on" : ""}`}>
      <video ref={v} playsInline preload="none" poster={portada} controls={on} width="1920" height="1080" onPlay={() => setOn(true)}>
        <source src="/video/juan-edicion.mp4" type="video/mp4" />
      </video>
      {!on && (
        <button type="button" className="video-play" onClick={play} aria-label="Reproducir el video: a la izquierda la edición de Leverage, a la derecha la que Juan publicó con su editor">
          <span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>
        </button>
      )}
    </div>
  );
}
