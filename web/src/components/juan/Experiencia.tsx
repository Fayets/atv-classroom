"use client";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { guardarUtm, medir } from "./medir";

const Conocimiento = dynamic(
  () => import("./Conocimiento").then((m) => m.Conocimiento),
  {
    loading: () => (
      <p className="capa-cargando" role="status">
        Cargando el conocimiento…
      </p>
    ),
  },
);
const Visor = dynamic(() => import("./Visor").then((m) => m.Visor), {
  loading: () => (
    <p className="capa-cargando" role="status">
      Cargando el ejemplo…
    </p>
  ),
});
// Los paneles que se abren encima de la página: el conocimiento y el visor de entregables. El formulario ya no se abre
// en un modal (pedido del dueño, 03/12): todas las CTA llevan a la sección "Tu Roadmap", donde está el formulario.
type Capa = { tipo: "conocimiento" } | { tipo: "entregable"; id: string };

// baja a "Tu Roadmap" como lo haría el enlace (con el scroll suave de la página, o sin movimiento si se pidió menos
// movimiento) y deja el foco en su título, para que el teclado y el lector de pantalla sigan desde ahí
function bajarAlRoadmap() {
  const destino = document.getElementById("tu-roadmap");
  if (!destino) return;
  if (location.hash !== "#tu-roadmap")
    history.pushState(null, "", "#tu-roadmap");
  destino.scrollIntoView({ block: "start" });
  document.getElementById("final-titulo")?.focus({ preventScroll: true });
}

export function Experiencia({ children }: { children: ReactNode }) {
  const [capa, setCapa] = useState<Capa | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const abridor = useRef<HTMLElement | null>(null);
  const irAlRoadmap = useRef(false); // una CTA dentro de un panel: al cerrarlo, bajar a "Tu Roadmap"
  const cerrar = useCallback(() => setCapa(null), []);
  useEffect(() => {
    document.documentElement.classList.add("js");
    guardarUtm();
    const clic = (e: MouseEvent) => {
      const el = (e.target as Element)?.closest<HTMLElement>(
        "[data-accion], [data-cta]",
      );
      if (!el) return;
      if (el.dataset.cta) medir("cta_clic", { ubicacion: el.dataset.cta });
      const a = el.dataset.accion;
      if (!a) return;
      // fuera de un panel, la CTA es un enlace común a #tu-roadmap y el navegador hace el resto
      if (a === "roadmap") {
        if (dialogo.current?.open) {
          e.preventDefault();
          irAlRoadmap.current = true;
          setCapa(null);
        }
        return;
      }
      if (!dialogo.current?.open) abridor.current = el;
      if (a === "conocimiento") {
        e.preventDefault();
        medir("panel_abrir", { panel: "conocimiento" });
        setCapa({ tipo: "conocimiento" });
      } else if (a.startsWith("entregable:")) {
        e.preventDefault();
        setCapa({ tipo: "entregable", id: a.slice(11) });
      }
    };
    document.addEventListener("click", clic);
    const observador = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting)
            medir("capitulo_ver", { capitulo: e.target.id });
      },
      { threshold: 0.2 },
    );
    document
      .querySelectorAll("main>section")
      .forEach((e) => observador.observe(e));
    // Mismas curvas y encadenado de la referencia; el contenido inicial nunca se oculta.
    const revelar = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) {
            e.target.classList.add("revelado");
            revelar.unobserve(e.target);
          }
      },
      { threshold: 0.08 },
    );
    document
      .querySelectorAll("[data-revelar]")
      .forEach((e) => revelar.observe(e));
    return () => {
      document.removeEventListener("click", clic);
      observador.disconnect();
      revelar.disconnect();
    };
  }, []);
  useEffect(() => {
    const el = dialogo.current;
    if (!capa || !el) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!el.open) el.showModal();
    const confinar = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const focos = [
        ...el.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input,textarea,select,[tabindex="0"]',
        ),
      ].filter((n) => n.offsetParent !== null);
      // mientras el panel carga todavía no hay nada para enfocar: el foco se queda en el panel
      if (!focos.length) {
        e.preventDefault();
        return;
      }
      const primero = focos[0],
        ultimo = focos[focos.length - 1],
        activo = document.activeElement;
      if (e.shiftKey && (activo === primero || !el.contains(activo))) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (activo === ultimo || !el.contains(activo))) {
        e.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener("keydown", confinar);
    const recuperar = abridor.current;
    return () => {
      document.removeEventListener("keydown", confinar);
      el.close();
      document.body.style.overflow = previo;
      requestAnimationFrame(() => {
        if (document.querySelector("dialog[open]")) return;
        if (irAlRoadmap.current) {
          irAlRoadmap.current = false;
          bajarAlRoadmap();
        } else recuperar?.focus({ preventScroll: true });
      });
    };
  }, [capa]);
  return (
    <>
      {children}
      {capa && (
        <dialog
          ref={dialogo}
          className={`capa capa--${capa.tipo}`}
          aria-labelledby="capa-titulo"
          onCancel={(e) => {
            e.preventDefault();
            cerrar();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              const r = e.currentTarget.getBoundingClientRect();
              if (
                e.clientX < r.left ||
                e.clientX > r.right ||
                e.clientY < r.top ||
                e.clientY > r.bottom
              )
                cerrar();
            }
          }}
        >
          {capa.tipo === "conocimiento" && <Conocimiento alCerrar={cerrar} />}
          {capa.tipo === "entregable" && (
            <Visor inicial={capa.id} alCerrar={cerrar} />
          )}
        </dialog>
      )}
    </>
  );
}
