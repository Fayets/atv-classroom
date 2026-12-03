"use client";
import { useEffect, useRef, useState } from "react";
import { REFERENTES } from "@/contenido/juan";
import { Flecha } from "./piezas";
import { crearCicloCerebro } from "./cicloCerebro";
import { TRONCO, proyectar } from "./geometria/camara";

/* La lámina: el cerebro de Juan IA y las tres fuentes que lo alimentan.
   Cada fuente está unida al pie del tronco cerebral por una línea (como las referencias de una lámina anatómica). Las
   tres líneas convergen en el mismo punto: por ahí entra la información. Cuando una fuente se activa, su línea se
   vuelve roja, la señal la recorre hasta el tronco y el dibujo enciende la región que le corresponde.
   Las líneas se trazan con la posición real de cada fuente y del tronco proyectado, así acompañan cualquier tamaño:
   - "fila" (PC y tablet): las fuentes en una fila debajo del cerebro; cada línea sube en curva hasta el tronco.
   - "riel" (celular): las fuentes una debajo de otra; las líneas suben por el margen izquierdo y doblan hacia el tronco.
   El modo lo decide el CSS (--hilos). */
type Punto = { x: number; y: number };

export function Cerebro() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const figura = useRef<HTMLDivElement>(null);
  const hilos = useRef<SVGSVGElement>(null);
  const [indiceActivo, setIndiceActivo] = useState<number | null>(null);
  const elegir = useRef<(indice: number) => void>(() => {});

  useEffect(() => {
    const el = canvas.current,
      caja = figura.current,
      svg = hilos.current;
    if (!el || !caja || !svg) return;
    let nodos: Punto[] = [];
    let origen: Punto = { x: 0, y: 0 }; // esquina del canvas dentro de la figura
    let canvasTam = { ancho: 0, alto: 0 };
    let tronco: Punto | null = null;
    let modo = "fila";
    const caminos = [...svg.querySelectorAll<SVGPathElement>("path")];
    const marca = svg.querySelector<SVGCircleElement>("circle");

    const trazar = () => {
      // antes de que cargue el dibujo: el tronco de la lámina quieta (misma cámara)
      const t = tronco ?? proyectar(...TRONCO, canvasTam.ancho, canvasTam.alto);
      const s = { x: origen.x + t.x, y: origen.y + t.y };
      nodos.forEach((n, i) => {
        let d: string;
        if (modo === "riel") {
          const r = 16,
            giro = Math.min(r, Math.abs(s.x - n.x) / 2);
          const yb = Math.max(s.y + 2 * r, Math.min(n.y, s.y + 2 * r));
          d = `M${n.x} ${n.y}V${yb}Q${n.x} ${s.y + r} ${n.x + giro} ${s.y + r}H${s.x - giro}Q${s.x} ${s.y + r} ${s.x} ${s.y}`;
        } else {
          const k = Math.max(24, (n.y - s.y) * 0.6);
          d = `M${n.x} ${n.y}C${n.x} ${n.y - k} ${s.x} ${s.y + k} ${s.x} ${s.y}`;
        }
        caminos[i * 2]?.setAttribute("d", d);
        caminos[i * 2 + 1]?.setAttribute("d", d);
      });
      marca?.setAttribute("cx", String(s.x));
      marca?.setAttribute("cy", String(s.y));
    };
    const medir = () => {
      const r = caja.getBoundingClientRect();
      const c = el.getBoundingClientRect();
      origen = { x: c.left - r.left, y: c.top - r.top };
      canvasTam = { ancho: c.width, alto: c.height };
      modo =
        getComputedStyle(caja).getPropertyValue("--hilos").trim() || "fila";
      svg.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
      svg.setAttribute("width", String(r.width));
      svg.setAttribute("height", String(r.height));
      nodos = [...caja.querySelectorAll<HTMLElement>(".fuente-nodo")].map(
        (n) => {
          const b = n.getBoundingClientRect();
          return {
            x: Math.round(b.left + b.width / 2 - r.left) + 0.5,
            y: Math.round(b.top + b.height / 2 - r.top),
          };
        },
      );
      trazar();
    };
    const ro = new ResizeObserver(medir);
    ro.observe(caja);
    void document.fonts?.ready.then(medir);
    let ultimo = { x: -1, y: -1 };
    const ciclo = crearCicloCerebro(el, caja, setIndiceActivo, (x, y) => {
      if (Math.abs(x - ultimo.x) < 0.25 && Math.abs(y - ultimo.y) < 0.25)
        return;
      ultimo = { x, y };
      tronco = { x, y };
      trazar();
    });
    elegir.current = ciclo.elegir;
    return () => {
      elegir.current = () => {};
      ciclo.destruir();
      ro.disconnect();
    };
  }, []);

  const fuente = (i: number) => ({
    type: "button" as const,
    "data-accion": "conocimiento",
    "aria-haspopup": "dialog" as const,
    "data-activa": indiceActivo === i || undefined,
    "aria-current": indiceActivo === i ? ("true" as const) : undefined,
  });

  return (
    <div
      className="conocimiento-visual"
      ref={figura}
      data-fuente-activa={indiceActivo ?? undefined}
    >
      <p className="rotulo conocimiento-rotulo">
        El conocimiento detrás de Juan IA
      </p>
      <div className="cerebro-ilustracion" aria-hidden="true">
        <span className="cerebro-luz" />
        <span className="cerebro-sombra" />
        <img
          className="cerebro-estatico"
          src="/img/cerebro-papel.svg"
          alt=""
          width={600}
          height={420}
          fetchPriority="high"
        />
        <canvas ref={canvas} />
        <span className="lamina-marca lamina-marca--1" />
        <span className="lamina-marca lamina-marca--2" />
        <span className="lamina-marca lamina-marca--3" />
        <span className="lamina-marca lamina-marca--4" />
      </div>
      <svg
        ref={hilos}
        className="cerebro-hilos"
        aria-hidden="true"
        focusable="false"
      >
        {[0, 1, 2].map((i) => (
          <g key={i} className={`hilo hilo--${i}`}>
            <path className="hilo-linea" pathLength={100} />
            <path className="hilo-senal" pathLength={100} />
          </g>
        ))}
        <circle className="hilo-tronco" r="3.5" cx="0" cy="0" />
      </svg>
      <div className="fuentes-indice">
        <button
          {...fuente(0)}
          onPointerDown={() => elegir.current(0)}
          onFocus={() => elegir.current(0)}
          data-cta="nodo-propia"
          className="fuente"
        >
          <span className="fuente-nodo" aria-hidden="true" />
          <span className="fuente-num">01</span>
          <span className="fuente-avatar">
            <img src="/img/juan-avatar.webp" alt="" width={48} height={48} />
          </span>
          <span className="fuente-dato">
            <b>
              +3M<small>USD</small>
            </b>
            <span>Generados con mi marca personal</span>
          </span>
          <Flecha />
        </button>
        <button
          {...fuente(1)}
          onPointerDown={() => elegir.current(1)}
          onFocus={() => elegir.current(1)}
          data-cta="nodo-referentes"
          className="fuente"
        >
          <span className="fuente-nodo" aria-hidden="true" />
          <span className="fuente-num">02</span>
          <span className="fuente-avatar fuente-caras">
            {REFERENTES.map((r) => (
              <img
                key={r.foto}
                src={`/img/referentes/${r.foto}.webp`}
                alt=""
                width={28}
                height={28}
                loading="lazy"
              />
            ))}
          </span>
          <span className="fuente-dato">
            <b>
              +285k<small>USD</small>
            </b>
            <span>Invertidos en conocimiento</span>
          </span>
          <Flecha />
        </button>
        <button
          {...fuente(2)}
          onPointerDown={() => elegir.current(2)}
          onFocus={() => elegir.current(2)}
          data-cta="nodo-clientes"
          className="fuente fuente-clientes"
        >
          <span className="fuente-nodo" aria-hidden="true" />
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
              +20M<small>USD</small>
            </b>
            <span>Generados para clientes · +225 negocios</span>
          </span>
          <Flecha />
        </button>
      </div>
    </div>
  );
}
