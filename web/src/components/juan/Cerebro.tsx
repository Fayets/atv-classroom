"use client";
import { useEffect, useRef, useState } from "react";
import { REFERENTES } from "@/contenido/juan";
import { Flecha } from "./piezas";
import { crearCicloCerebro } from "./cicloCerebro";

// La geometría es la vigente de A. Se proyecta en Canvas 2D sobre papel; sin motor Three.js ni WebGL.
export function Cerebro() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const figura = useRef<HTMLDivElement>(null);
  const [indiceActivo, setIndiceActivo] = useState<number | null>(null);
  const elegir = useRef<(indice: number) => void>(() => {});
  useEffect(() => {
    const el = canvas.current,
      caja = figura.current;
    if (!el || !caja) return;
    const ciclo = crearCicloCerebro(el, caja, setIndiceActivo);
    elegir.current = ciclo.elegir;
    return () => {
      elegir.current = () => {};
      ciclo.destruir();
    };
  }, []);
  return (
    <div
      className="conocimiento-visual"
      ref={figura}
      data-fuente-activa={indiceActivo ?? undefined}
    >
      <p className="rotulo conocimiento-rotulo">
        <span>El conocimiento detrás de Juan IA</span>
        <span aria-hidden="true">↙</span>
      </p>
      <div className="cerebro-ilustracion" aria-hidden="true">
        <span className="orbita orbita--1" />
        <span className="orbita orbita--2" />
        <img
          className="cerebro-estatico"
          src="/img/cerebro-papel.svg"
          alt=""
          width={600}
          height={420}
          fetchPriority="high"
        />
        <canvas ref={canvas} />
        <span className="cerebro-cruz cruz--1">+</span>
        <span className="cerebro-cruz cruz--2">+</span>
      </div>
      <div className="fuentes-indice">
        <button
          type="button"
          data-accion="conocimiento"
          data-cta="nodo-propia"
          aria-haspopup="dialog"
          data-activa={indiceActivo === 0 || undefined}
          aria-current={indiceActivo === 0 ? "true" : undefined}
          onPointerDown={() => elegir.current(0)}
          onFocus={() => elegir.current(0)}
        >
          <span className="fuente-num">01</span>
          <span className="fuente-avatar">
            <img src="/img/juan-avatar.webp" alt="" width={40} height={40} />
          </span>
          <span className="fuente-dato">
            <b>
              <small>+US$</small>3M
            </b>
            <span>Generados con mi marca personal</span>
          </span>
          <Flecha />
        </button>
        <button
          type="button"
          data-accion="conocimiento"
          data-cta="nodo-referentes"
          aria-haspopup="dialog"
          data-activa={indiceActivo === 1 || undefined}
          aria-current={indiceActivo === 1 ? "true" : undefined}
          onPointerDown={() => elegir.current(1)}
          onFocus={() => elegir.current(1)}
        >
          <span className="fuente-num">02</span>
          <span className="fuente-avatar fuente-caras">
            {REFERENTES.map((r) => (
              <img
                key={r.foto}
                src={`/img/referentes/${r.foto}.webp`}
                alt=""
                width={24}
                height={24}
                loading="lazy"
              />
            ))}
          </span>
          <span className="fuente-dato">
            <b>
              <small>+US$</small>285K
            </b>
            <span>Invertidos en conocimiento</span>
          </span>
          <Flecha />
        </button>
        <button
          type="button"
          data-accion="conocimiento"
          data-cta="nodo-clientes"
          className="fuente-clientes"
          aria-haspopup="dialog"
          data-activa={indiceActivo === 2 || undefined}
          aria-current={indiceActivo === 2 ? "true" : undefined}
          onPointerDown={() => elegir.current(2)}
          onFocus={() => elegir.current(2)}
        >
          <span className="fuente-num">03</span>
          <span className="fuente-avatar fuente-avatar--clientes">
            <img
              src="/img/clientes-llamada.webp"
              alt="Captura de una reunión virtual"
              width={240}
              height={135}
              loading="lazy"
              decoding="async"
            />
          </span>
          <span className="fuente-dato">
            <b>
              <small>+US$</small>20M
            </b>
            <span>Generados para clientes · +225 negocios</span>
          </span>
          <Flecha />
        </button>
      </div>
    </div>
  );
}
