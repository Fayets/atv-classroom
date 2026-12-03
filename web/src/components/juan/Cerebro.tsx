"use client";
import { useEffect, useRef } from "react";
import { REFERENTES } from "@/contenido/juan";
import { Flecha } from "./piezas";

// La geometría es la vigente de A. Se proyecta en Canvas 2D sobre papel; sin motor Three.js ni WebGL.
export function Cerebro() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const figura = useRef<HTMLDivElement>(null);
  const activa = useRef(-1);
  useEffect(() => {
    const el = canvas.current,
      caja = figura.current;
    if (!el || !caja) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let cancelado = false,
      frame = 0,
      idle = 0,
      visible = false,
      listo = false,
      anterior = 0,
      giro = 0;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    let forma: Float32Array,
      regiones: Float32Array,
      capas: Float32Array,
      semillas: Float32Array;
    let n = 0,
      w = 0,
      h = 0;
    const dibujar = (tiempo = 0) => {
      if (cancelado || !listo) return;
      if (
        !mq.matches &&
        !nav.connection?.saveData &&
        visible &&
        !document.hidden &&
        innerWidth >= 700
      )
        frame = requestAnimationFrame(dibujar);
      if (tiempo && tiempo - anterior < 50) return;
      anterior = tiempo;
      giro = mq.matches ? 0 : Math.sin(tiempo / 12000) * 0.12;
      const yaw = 0.94 + giro,
        cy = Math.cos(yaw),
        sy = Math.sin(yaw),
        cp = Math.cos(0.12),
        sp = Math.sin(0.12);
      const escala = Math.min(w / 2.9, h / 2.35);
      ctx.clearRect(0, 0, w, h);
      const colores = [
        "rgba(36,35,33,.23)",
        "rgba(36,35,33,.43)",
        "rgba(36,35,33,.66)",
        "rgba(192,57,43,.8)",
      ];
      for (let grupo = 0; grupo < 4; grupo++) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const red =
            activa.current >= 0
              ? regiones[i] === activa.current
              : semillas[i] > 0.92;
          const z = -forma[i * 3] * sy + forma[i * 3 + 2] * cy;
          const g = red ? 3 : capas[i] ? 0 : z < -0.25 ? 1 : 2;
          if (g !== grupo) continue;
          const x = forma[i * 3] * cy + forma[i * 3 + 2] * sy;
          const y = forma[i * 3 + 1] * cp - z * sp;
          const r = red ? 0.95 : 0.55 + (z + 1.4) * 0.16;
          ctx.moveTo(w * 0.5 + x * escala + r, h * 0.47 - y * escala);
          ctx.arc(
            w * 0.5 + x * escala,
            h * 0.47 - y * escala,
            r,
            0,
            Math.PI * 2,
          );
        }
        ctx.fillStyle = colores[grupo];
        ctx.fill();
      }
      el.classList.add("cerebro-listo");
    };
    const iniciar = () => {
      cancelAnimationFrame(frame);
      if (listo) dibujar();
    };
    const medir = () => {
      const rect = el.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      iniciar();
    };
    const observer = new IntersectionObserver(
      (es) => {
        visible = es[0].isIntersecting;
        if (visible) iniciar();
        else cancelAnimationFrame(frame);
      },
      { rootMargin: "100px" },
    );
    observer.observe(caja);
    const resize = new ResizeObserver(medir);
    resize.observe(el);
    mq.addEventListener("change", iniciar);
    document.addEventListener("visibilitychange", iniciar);
    const cargar = async () => {
      const { generarCerebro } = await import("./geometria/cerebro");
      if (cancelado) return;
      const datos = generarCerebro(innerWidth < 700 ? 3300 : 6500, 0);
      ({ forma, region: regiones, capa: capas, semilla: semillas, n } = datos);
      listo = true;
      medir();
    };
    const programar = (
      window as Window & {
        requestIdleCallback?: (
          callback: IdleRequestCallback,
          options?: IdleRequestOptions,
        ) => number;
      }
    ).requestIdleCallback;
    if (programar) idle = programar(() => void cargar(), { timeout: 1800 });
    else idle = window.setTimeout(() => void cargar(), 180);
    return () => {
      cancelado = true;
      cancelAnimationFrame(frame);
      if ("cancelIdleCallback" in window) cancelIdleCallback(idle);
      clearTimeout(idle);
      observer.disconnect();
      resize.disconnect();
      mq.removeEventListener("change", iniciar);
      document.removeEventListener("visibilitychange", iniciar);
    };
  }, []);
  return (
    <div className="conocimiento-visual" ref={figura}>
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
          onMouseEnter={() => {
            activa.current = 0;
          }}
          onFocus={() => {
            activa.current = 0;
          }}
          onMouseLeave={() => {
            activa.current = -1;
          }}
          onBlur={() => {
            activa.current = -1;
          }}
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
          onMouseEnter={() => {
            activa.current = 2;
          }}
          onFocus={() => {
            activa.current = 2;
          }}
          onMouseLeave={() => {
            activa.current = -1;
          }}
          onBlur={() => {
            activa.current = -1;
          }}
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
          aria-haspopup="dialog"
          onMouseEnter={() => {
            activa.current = 1;
          }}
          onFocus={() => {
            activa.current = 1;
          }}
          onMouseLeave={() => {
            activa.current = -1;
          }}
          onBlur={() => {
            activa.current = -1;
          }}
        >
          <span className="fuente-num">03</span>
          <span className="fuente-avatar fuente-personas" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            >
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20c0-8 12-8 12 0M17 5c5 0 5 7 0 7m1 3c3 0 4 3 4 5" />
            </svg>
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
