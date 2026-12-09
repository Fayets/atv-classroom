"use client";

import { useEffect, useRef, useState } from "react";
import { CUADERNOS, textoCuaderno, type Bloque, type Cuaderno } from "@/contenido/entregables";

/* 04 · 03 · Los cuadernos (Loom 09/12, 0:48–1:13): tapas de cartón kraft o negras, con goma, número y el nombre
   estampado en el cartón con un ícono (antes era una etiqueta blanca: pedido del dueño, 09/12, "dejarlo más bonito");
   al elegir uno se abre debajo en dos páginas (en el celular, una sola columna) con "Copiar el cuaderno".
   - Los que tienen páginas en el Loom (04, 05 y 06) van de frente y se abren; el 04 arranca abierto.
   - Los otros cuatro van acostados en una pila, con el nombre corto en el lomo: muestran que el caso trae más, sin inventar
     su contenido. Si un cuaderno recibe `paginas` en entregables.ts, pasa solo a la fila de los que se abren.
   - En el celular el cuaderno abierto se ve hasta cierta altura con un fundido y "Leer el cuaderno entero". */
const abribles = CUADERNOS.filter((c) => c.paginas);
const pila = CUADERNOS.filter((c) => !c.paginas);

// íconos de trazo, estampados en la tapa con la misma tinta que el nombre
const ICONOS: Record<NonNullable<Cuaderno["icono"]>, string> = {
  chat: "M5 5.5h14A1.5 1.5 0 0 1 20.5 7v8a1.5 1.5 0 0 1-1.5 1.5h-8L6.5 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z M8 10h8 M8 13h5",
  audio: "M4 10.5v3 M7.5 8v8 M11 4.5v15 M14.5 7.5v9 M18 9.5v5 M21 11v2",
  pasos: "M3.5 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M16.5 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M7.5 12H10 M14 12h2.5",
};

function Tapa({ c }: { c: Cuaderno }) {
  return (
    <span className="cd-tapa">
      <span className="cd-n num">N.º {c.n}</span>
      <span className="cd-etiqueta">
        {c.icono ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONOS[c.icono]} /></svg> : null}
        <b>{c.corto}</b>
      </span>
      <i className="cd-goma" aria-hidden="true" />
    </span>
  );
}

function Bloques({ bloques }: { bloques: Bloque[] }) {
  return bloques.map((b, i) => (
    <div key={i} className="cd-bloque">
      {b.rotulo ? <p className="cd-rotulo">{b.rotulo}</p> : null}
      {b.lineas.map((l) => <p key={l} className={l.startsWith("«") || l.endsWith("»") ? "cd-dicho" : undefined}>{l}</p>)}
    </div>
  ));
}

export function Cuadernos() {
  const [abierto, setAbierto] = useState(abribles.find((c) => c.n === "04")?.n ?? abribles[0]?.n);
  const [copiado, setCopiado] = useState(false);
  const [entero, setEntero] = useState(false);
  const [largo, setLargo] = useState(false);
  const hojas = useRef<HTMLDivElement>(null);
  const c = abribles.find((x) => x.n === abierto);

  // ¿el cuaderno abierto pasa el alto recortado del celular? (si no, no hace falta "Leer el cuaderno entero")
  useEffect(() => {
    const el = hojas.current;
    if (!el) return;
    // el alto de las hojas sin transformaciones (offsetTop + offsetHeight): con scrollHeight, si se medía mientras la hoja
    // giraba al cambiar de cuaderno, el giro lo agrandaba y un cuaderno corto quedaba "recortado" con el fundido encima
    const medir = () => {
      const alto = Math.max(0, ...Array.from(el.children, (h) => (h as HTMLElement).offsetTop + (h as HTMLElement).offsetHeight));
      setLargo(alto > el.clientHeight + 4);
    };
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    medir();
    return () => ro.disconnect();
  }, [abierto]);

  useEffect(() => {
    if (!copiado) return;
    const t = window.setTimeout(() => setCopiado(false), 2200);
    return () => window.clearTimeout(t);
  }, [copiado]);

  const abrir = (n: string) => {
    if (n === abierto) return;
    setAbierto(n);
    setEntero(false);
    setCopiado(false);
  };

  const copiar = async () => {
    if (!c) return;
    const texto = textoCuaderno(c);
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // respaldo para navegadores sin permiso de portapapeles
      const area = document.createElement("textarea");
      area.value = texto;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopiado(true);
  };

  return (
    <div className="cd">
      <div className="cd-estante" data-anima>
        <ul className="cd-frente" aria-label="Cuadernos que se pueden abrir">
          {abribles.map((x, i) => (
            <li key={x.n} style={{ ["--i" as string]: i }}>
              <button
                type="button"
                className={`cd-libro cd-libro--${x.tapa} cd-libro--goma-${x.goma}`}
                aria-pressed={abierto === x.n}
                aria-controls="cd-abierto"
                aria-label={`Abrir el cuaderno ${x.n}: ${x.titulo}`}
                onClick={() => abrir(x.n)}
              >
                <Tapa c={x} />
              </button>
            </li>
          ))}
        </ul>
        {pila.length ? (
          <div className="cd-pila">
            <ul aria-label="Los otros cuadernos del caso">
              {pila.map((x, i) => (
                <li key={x.n} className={`cd-lomo cd-libro--${x.tapa} cd-libro--goma-${x.goma}`} style={{ ["--i" as string]: i }}>
                  <span className="cd-lomo-n num">N.º {x.n}</span>
                  <span className="cd-lomo-t">{x.corto}</span>
                  <i className="cd-goma" aria-hidden="true" />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* la clase del cuaderno abierto queda fija: Comportamiento le suma "anima" al verlo y, si React la reescribiera al
          cambiar de cuaderno, se la borraría y quedaría invisible (el hueco en el celular, 09/12). Los estados van en data-. */}
      {c?.paginas ? (
        <article className="cd-abierto" data-recortado={largo && !entero ? "" : undefined} data-entero={entero ? "" : undefined} id="cd-abierto" aria-labelledby="cd-abierto-t" data-anima>
          <header className="cd-abierto-cab">
            <div>
              <p className="cd-abierto-n num">N.º {c.n} · Abierto</p>
              <h4 id="cd-abierto-t">{c.titulo}</h4>
            </div>
            <button type="button" className={`cd-copiar${copiado ? " cd-copiar--ok" : ""}`} onClick={copiar}>
              <span aria-hidden="true" className="cd-copiar-i">
                {copiado
                  ? <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                  : <svg viewBox="0 0 16 16"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6" /><path d="M10.5 3.5v-.4A1.6 1.6 0 0 0 8.9 1.5H4.1A1.6 1.6 0 0 0 2.5 3.1v4.8a1.6 1.6 0 0 0 1.6 1.6h.4" /></svg>}
              </span>
              <span>{copiado ? "Copiado" : "Copiar el cuaderno"}</span>
            </button>
            <span className="oculto" aria-live="polite">{copiado ? "Cuaderno copiado al portapapeles" : ""}</span>
          </header>
          <div ref={hojas} key={c.n} className="cd-hojas">
            <div className="cd-hoja cd-hoja--izq"><Bloques bloques={c.paginas.izquierda} /></div>
            <div className="cd-hoja cd-hoja--der"><Bloques bloques={c.paginas.derecha} /></div>
          </div>
          {largo && !entero ? (
            <button type="button" className="cd-mas" onClick={() => setEntero(true)}>Leer el cuaderno entero</button>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}
