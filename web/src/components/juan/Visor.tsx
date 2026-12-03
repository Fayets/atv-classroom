"use client";
import { useEffect, useRef, useState } from "react";
import { ENTREGABLES, ROADMAP } from "@/contenido/muestras";
import { medir } from "./medir";
import { Cerrar, Cta, Flecha, MarcaJ } from "./piezas";

export function Visor({
  inicial,
  alCerrar,
}: {
  inicial: string;
  alCerrar: () => void;
}) {
  const [indice, setIndice] = useState(
    Math.max(
      0,
      ENTREGABLES.findIndex((e) => e.id === inicial),
    ),
  );
  const contenido = useRef<HTMLDivElement>(null);
  const doc = ENTREGABLES[indice];
  const ir = (n: number) =>
    setIndice((n + ENTREGABLES.length) % ENTREGABLES.length);
  useEffect(() => {
    contenido.current?.scrollTo({ top: 0 });
    medir("entregable_ver", { categoria: doc.id });
  }, [doc.id]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.target as Element).closest("input,textarea")) return;
      if (e.key === "ArrowRight")
        setIndice((i) => (i + 1) % ENTREGABLES.length);
      if (e.key === "ArrowLeft")
        setIndice((i) => (i + ENTREGABLES.length - 1) % ENTREGABLES.length);
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, []);
  return (
    <div className="visor">
      <header className="capa-cab visor-cab">
        <span>
          <MarcaJ />
          <b id="capa-titulo">Roadmap y entregables</b>
        </span>
        <div className="visor-controles">
          <span className="rotulo">
            {String(indice + 1).padStart(2, "0")} /{" "}
            {String(ENTREGABLES.length).padStart(2, "0")}
          </span>
          <button
            type="button"
            className="visor-prev"
            onClick={() => ir(indice - 1)}
            aria-label="Ejemplo anterior"
          >
            <Flecha />
          </button>
          <button
            type="button"
            onClick={() => ir(indice + 1)}
            aria-label="Ejemplo siguiente"
          >
            <Flecha />
          </button>
          <button
            type="button"
            className="capa-cerrar"
            onClick={alCerrar}
            aria-label="Cerrar"
          >
            <Cerrar />
          </button>
        </div>
      </header>
      <div className="visor-cuerpo">
        <nav className="visor-indice" aria-label="Categorías de entregables">
          {ENTREGABLES.map((e, i) => (
            <button
              type="button"
              key={e.id}
              onClick={() => setIndice(i)}
              aria-current={indice === i ? "page" : undefined}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              {e.nombre}
              <span aria-hidden="true">↗</span>
            </button>
          ))}
        </nav>
        <div
          className="visor-papelera"
          ref={contenido}
          tabIndex={0}
          aria-label={`Ejemplo de ${doc.nombre}`}
        >
          <article className="documento">
            <header className="documento-cab">
              <span>Juan IA · Para tu negocio</span>
              <span className="ejemplo">Ejemplo ilustrativo</span>
            </header>
            <h2>{doc.doc.titulo}</h2>
            <p className="documento-para">{doc.doc.para}</p>
            {doc.id === "roadmap" ? (
              <>
                <div className="doc-etiquetas">
                  <span>{ROADMAP.horizonte}</span>
                  <span>{ROADMAP.palancas}</span>
                </div>
                <section className="doc-seccion">
                  <h3>Tu embudo hoy</h3>
                  <div className="doc-embudo">
                    {ROADMAP.embudo.map((e) => (
                      <div key={e.paso}>
                        <b>{e.n}</b>
                        <span>{e.paso}</span>
                        {"fuga" in e && <small>−{e.fuga}</small>}
                      </div>
                    ))}
                  </div>
                </section>
                <section className="doc-seccion">
                  <h3>Diagnóstico</h3>
                  <p>{ROADMAP.diagnostico}</p>
                </section>
                {ROADMAP.semanas.map((s) => (
                  <section key={s.n} className="doc-seccion doc-semana">
                    <span className="doc-semana-n">0{s.n}</span>
                    <div>
                      <h3>
                        Semana {s.n} · {s.foco}
                      </h3>
                      <ul>
                        {s.tareas.map((t) => (
                          <li key={t.dia}>
                            <span
                              aria-hidden="true"
                              className={t.hecho ? "hecho" : ""}
                            >
                              {t.hecho ? "✓" : "□"}
                            </span>
                            <span>
                              <b>{t.dia}</b> · {t.texto}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>
                ))}
                <section className="doc-seccion">
                  <h3>Tus entregables personalizados</h3>
                  <div className="doc-libros">
                    {ROADMAP.libros.map((l, i) => (
                      <span key={l}>
                        <small>0{i + 1}</small>
                        <b>{l}</b>
                        <span>Juan IA</span>
                      </span>
                    ))}
                  </div>
                </section>
              </>
            ) : (
              doc.doc.secciones.map((s) => (
                <section className="doc-seccion" key={s.rotulo}>
                  <h3>{s.rotulo}</h3>
                  {s.lineas.map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                </section>
              ))
            )}
            {doc.doc.historias && (
              <div className="doc-historias">
                {doc.doc.historias.map((h) => (
                  <section key={h.tipo}>
                    <h3>{h.tipo}</h3>
                    <p>{h.texto}</p>
                  </section>
                ))}
              </div>
            )}
            <footer className="documento-pie">
              <span>Ejemplo ilustrativo · Juan IA</span>
              <span>{String(indice + 1).padStart(2, "0")}</span>
            </footer>
          </article>
        </div>
      </div>
      <footer className="visor-pie">
        <p>
          Ejemplos ilustrativos.
          <br />
          <span>Los tuyos se arman con tu negocio.</span>
        </p>
        <Cta ubicacion="visor-entregables" corto />
      </footer>
    </div>
  );
}
