import type { CSSProperties, ReactNode } from "react";
import { PANTALLA_ROADMAP as R } from "@/contenido/copy";
import { Flujo } from "./Flujo";

/* 02 · El producto: la pantalla del Roadmap como se ve en Leverage, reducida a lo que vende (pedido del dueño, 07/12:
   justo debajo del hero tenía demasiada información). Queda: el proyecto con su meta y avance, los hitos en fila (el
   que está en curso al centro), y el hito en curso con tres tareas y el punto de encuentro. En el celular, todavía más
   corta: sin la meta ni el punto de encuentro, sin repetir el nombre del hito (ya está en su tarjeta) y las tareas sin
   quién las hizo.
   Contenido de relleno, sin cartel de "ejemplo" (07/12). Es HTML: se lee aunque no haya animación. Nada de la pantalla
   es un botón de verdad (son dibujos de botones), para que no se pueda tocar algo que no hace nada.
   Arriba, "Tu negocio → Juan IA → Roadmap + entregables" con una sola luz que lo recorre (Flujo.tsx). */

const v = (o: Record<string, string | number>) => o as CSSProperties;
const ESTADO = { ok: "Aprobado", ahora: "En curso", luego: "Más adelante" } as const;

const Ic = ({ children, className }: { children: ReactNode; className?: string }) => (
  <svg className={className ?? "rx-ic"} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const Check = () => <Ic className="rx-ic rx-ic--check"><path d="M5 12.5l4.2 4.2L19 7" /></Ic>;

export function Demo() {
  const hechas = R.hitos.reduce((n, h) => n + h.hechas, 0);
  const total = R.hitos.reduce((n, h) => n + h.total, 0);
  const iActual = R.hitos.findIndex((h) => h.estado === "ahora");
  const actual = R.hitos[iActual];
  const pct = Math.round((hechas / total) * 100);
  const esperan = R.actual.tareas.filter((t) => t.estado === "espera").length;

  return (
    <section className="demo" aria-labelledby="demo-titulo">
      <div className="env">
        <h2 id="demo-titulo" className="oculto">Así se ve tu Roadmap en Juan IA</h2>
        <Flujo />

        <figure className="ventana revelar" style={v({ "--d": "0.1s" })}>
          <div className="ventana-barra">
            <span className="ventana-puntos" aria-hidden="true"><i /><i /><i /></span>
            <span className="ventana-titulo"><img src="/logo/juan-ia.svg" alt="" width="18" height="18" />Juan IA · Tu Roadmap</span>
            <span className="ventana-puntos ventana-puntos--fantasma" aria-hidden="true"><i /><i /><i /></span>
          </div>

          <div className="rx">
            <header className="rx-cab">
              <div className="rx-cab-tx">
                <h3 className="rx-titulo">{R.titulo}</h3>
                <p className="rx-meta"><Ic><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="6" r="2.2" /><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" /></Ic><span>Meta: <b>{R.meta}</b></span></p>
              </div>
              <div className="rx-avance">
                <b className="num">{pct}<small>%</small></b>
                <span className="rx-tira" aria-hidden="true">
                  {R.hitos.map((h) => <i key={h.titulo} className={h.estado} style={v({ "--lleno": h.hechas / h.total })} />)}
                </span>
              </div>
            </header>

            <div className="rx-riel" aria-label="Hitos del plan">
              <ol style={v({ "--activo": iActual })}>
                {R.hitos.map((h, i) => (
                  <li key={h.titulo} className={`rx-hito ${h.estado}`} aria-current={i === iActual ? "step" : undefined}>
                    <span className="rx-punto">{h.estado === "ok" ? <Check /> : i + 1}</span>
                    <span className="rx-hito-tx"><small>{ESTADO[h.estado]}</small><b>{h.titulo}</b></span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rx-paso">
              <div className="rx-principal">
                <p className="rx-ojo"><span>Hito {iActual + 1} de {R.hitos.length}</span><span className="rx-chip">En curso</span></p>
                <h4 className="rx-paso-t">{actual.titulo}</h4>
                <p className="rx-progreso"><span className="rx-barrita rx-barrita--rojo"><i style={v({ "--lleno": actual.hechas / actual.total })} /></span><small>{actual.hechas} de {actual.total} tareas listas</small></p>
                <ul className="rx-tareas">
                  {R.actual.tareas.map((t, i) => (
                    <li key={t.texto} className={`rx-tarea ${t.estado}`} style={v({ "--i": i })}>
                      <span className="rx-check">{t.estado === "hecha" ? <Check /> : null}</span>
                      <span className="rx-tarea-tx">
                        <span className="rx-t">{t.texto}</span>
                        <small>{t.quien}{t.archivo ? <span className="rx-adjunto"><Ic><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /></Ic>{t.archivo}</span> : null}</small>
                      </span>
                      {t.estado === "espera" ? <span className="rx-ok">Tu OK</span> : null}
                    </li>
                  ))}
                </ul>
              </div>

              <aside className="rx-puerta">
                <span className="rx-rombo" aria-hidden="true" />
                <small>Punto de encuentro</small>
                <p>{R.actual.puerta}</p>
                <small className="rx-faltan">Falta tu OK en {esperan} {esperan === 1 ? "tarea" : "tareas"}</small>
                <span className="rx-aprobar">Aprobar y abrir el hito {iActual + 2}</span>
              </aside>
            </div>
          </div>
        </figure>
      </div>
    </section>
  );
}
