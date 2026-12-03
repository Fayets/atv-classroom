"use client";

import { useEffect, useRef } from "react";
import { MarcaJ } from "./piezas";

/* La cinta del proceso: "Tu negocio → Juan IA → Roadmap", en una banda recta de carbón que corre a velocidad constante.
   - Dos pistas idénticas una al lado de la otra; cada una avanza exactamente su propio ancho y vuelve a empezar, así
     el bucle no tiene saltos ni huecos. Cada pista mide por lo menos el ancho de la cinta (cuatro secuencias de al menos
     un cuarto del ancho cada una), en cualquier pantalla.
   - La duración sale del ancho real de la pista: la velocidad es la misma en el celular y en un monitor ancho.
   - Se pausa fuera de pantalla y con la pestaña oculta. Con movimiento reducido queda una sola secuencia quieta.
   - El efecto de la landing A (pedido del dueño, 03/12): "Tu negocio" se enciende, una luz recorre la flecha, se enciende
     "Juan IA", otra luz, y "Roadmap" brilla en rojo. Acá no va por tiempo: su avance sale de la POSICIÓN de cada
     secuencia en pantalla, así queda sincronizado con el movimiento. Lo hace solo la secuencia que cruza el medio: su
     centro recorre una ventana de un ancho de secuencia, centrada en la cinta. En la PC es la del medio; en el celular,
     donde una secuencia ocupa casi toda la pantalla, el efecto se da mientras la cruza. */
const VELOCIDAD = 36; // px por segundo
const SECUENCIAS = 4;

const suave = (x: number) => x * x * (3 - 2 * x);
// sube de a hasta b y baja hasta c (0 fuera de [a, c])
const pulso = (p: number, a: number, b: number, c: number) =>
  p <= a || p >= c
    ? 0
    : p < b
      ? suave((p - a) / (b - a))
      : suave((c - p) / (c - b));
// la luz que recorre una flecha: dónde va (0 a 1) y cuánto se ve
const luz = (p: number, a: number, b: number): [number, number] => {
  const x = Math.min(1, Math.max(0, (p - a) / (b - a)));
  return [x, x <= 0 || x >= 1 ? 0 : Math.min(1, x / 0.15, (1 - x) / 0.15)];
};
// los cinco tiempos del efecto, según el avance p (0 = entra a la ventana, 1 = sale): todo vuelve a 0 en los bordes
const efecto = (p: number) => {
  const [f1, f1o] = luz(p, 0.2, 0.38);
  const [f2, f2o] = luz(p, 0.5, 0.68);
  return {
    "--tn": pulso(p, 0.04, 0.16, 0.34),
    "--f1": f1,
    "--f1o": f1o,
    "--jia": pulso(p, 0.32, 0.44, 0.58),
    "--f2": f2,
    "--f2o": f2o,
    "--rm": pulso(p, 0.62, 0.76, 0.97),
  };
};

/* Las flechas cuentan la transformación: lo que entra (tu negocio) llega suelto, por una línea punteada que arranca en
   un punto abierto; lo que sale de Juan IA (el Roadmap) sale por una línea llena que arranca en un punto lleno. */
const FlechaLarga = ({ llena = false }: { llena?: boolean }) => (
  <svg
    className={`cinta-flecha cinta-flecha--${llena ? "sale" : "entra"}`}
    viewBox="0 0 56 12"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="3.5" cy="6" r="2.4" fill={llena ? "currentColor" : "none"} />
    <path d="M9 6h42" strokeDasharray={llena ? undefined : "2 4"} />
    <path d="M46.5 1.5 51 6l-4.5 4.5" />
    {/* la luz que la recorre (el halo y el centro); la mueve el efecto */}
    <g className="cinta-luz">
      <path d="M8 6h9" strokeWidth="7" opacity="0.16" />
      <path d="M9 6h7" strokeWidth="3.6" opacity="0.45" />
      <path d="M9.5 6h6" strokeWidth="1.8" />
    </g>
  </svg>
);

export function CintaProceso() {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = raiz.current;
    const pista = el?.querySelector<HTMLElement>(".cinta-pista");
    if (!el || !pista) return;
    let visible = false;
    const pausar = () => {
      el.dataset.pausada = String(!visible || document.hidden);
    };
    const medir = () =>
      el.style.setProperty("--dur", `${pista.offsetWidth / VELOCIDAD}s`);

    // el efecto: cada cuadro lee dónde está cada secuencia y escribe sus variables (solo si cambiaron)
    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    const secuencias = [
      ...el.querySelectorAll<HTMLElement>(".cinta-secuencia"),
    ];
    const escrito = new Map<HTMLElement, string>();
    const reposo = efecto(-1);
    let cuadro = 0;
    const pintar = () => {
      cuadro = 0;
      if (quieto.matches || !visible || document.hidden) return;
      const banda = el.getBoundingClientRect();
      const lecturas = secuencias.map((s) => s.getBoundingClientRect());
      lecturas.forEach((r, i) => {
        const k = Math.min(0.5, Math.max(0.08, r.width / banda.width / 2));
        const u = (r.left + r.width / 2 - banda.left) / banda.width;
        const p = (0.5 + k - u) / (2 * k);
        const vars = p > 0 && p < 1 ? efecto(p) : reposo;
        const clave = Object.values(vars)
          .map((v) => v.toFixed(3))
          .join();
        if (escrito.get(secuencias[i]) === clave) return;
        escrito.set(secuencias[i], clave);
        for (const [nombre, v] of Object.entries(vars))
          secuencias[i].style.setProperty(nombre, v.toFixed(3));
      });
      cuadro = requestAnimationFrame(pintar);
    };
    // pausa o retoma la cinta y su efecto (fuera de pantalla, pestaña oculta, cambio de movimiento reducido)
    const actualizar = () => {
      pausar();
      if (!cuadro && visible && !document.hidden && !quieto.matches)
        cuadro = requestAnimationFrame(pintar);
    };

    const ro = new ResizeObserver(medir);
    ro.observe(pista);
    const io = new IntersectionObserver(([entrada]) => {
      visible = entrada.isIntersecting;
      actualizar();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", actualizar);
    quieto.addEventListener("change", actualizar);
    medir();
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(cuadro);
      document.removeEventListener("visibilitychange", actualizar);
      quieto.removeEventListener("change", actualizar);
    };
  }, []);
  return (
    <div className="cinta-contenedor" ref={raiz}>
      <div
        className="cinta"
        role="img"
        aria-label="Tu negocio → Juan IA → Roadmap"
      >
        <div className="marquesina" aria-hidden="true">
          {[0, 1].map((pista) => (
            <div className="cinta-pista" key={pista}>
              {Array.from({ length: SECUENCIAS }, (_, n) => (
                <div className="cinta-secuencia" key={n}>
                  <span className="cinta-paso cinta-paso--negocio">
                    Tu negocio
                  </span>
                  <FlechaLarga />
                  <span className="cinta-paso cinta-paso--juan">
                    <MarcaJ />
                    Juan IA
                  </span>
                  <FlechaLarga llena />
                  <span className="cinta-paso cinta-paso--roadmap">
                    Roadmap
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
