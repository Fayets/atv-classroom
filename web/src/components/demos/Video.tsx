"use client";

import { useRef, useState } from "react";

/* El video real de Juan con el botón grande encima. Se carga recién al tocar play (preload="none" + poster):
   son 15 MB que no tienen por qué bajar si nadie lo mira. */
export function Video() {
  const v = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const play = () => { setOn(true); v.current?.play(); };
  return (
    <div className={`video ${on ? "on" : ""}`}>
      <video ref={v} playsInline preload="none" poster="/img/juan-edicion-poster.jpg" controls={on} width="1920" height="1080" onPlay={() => setOn(true)}>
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
