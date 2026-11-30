"use client";

import { useEffect, useRef, useState } from "react";
import { Telefono } from "@/components/ui/piezas";
import { Foto } from "@/components/ui/Foto";

/* Réplica de Ventas · Oportunidades de Leverage (ui/app/08-y-oportunidades.js) en el teléfono: cada chat de
   Instagram es una oportunidad, ordenada por etapa del embudo, con su próxima acción. Datos de ejemplo, nombres
   tapados. La pantalla baja y sube sola (CSS) para mostrar todas las etapas. Las pestañas "Oportunidades" y "Reporte"
   funcionan como en la app: tocando una cambia la vista; el Reporte es la captura real de Leverage en el celular. En el
   celular (donde no está la ventana del reporte al lado) va y viene solo entre las dos mientras está a la vista, hasta
   que la persona toca una pestaña. */
type Ficha = { ini: string; w: number; canal: string; dato?: string; accion: string; llamada?: [string, string]; cuando: string; punto?: boolean };
const ETAPAS: [string, Ficha[], boolean?][] = [
  ["Nuevos", [
    { ini: "C", w: 62, canal: "Reel", dato: "No califica", accion: "Responder y llevarlo a la charla", cuando: "Escribió 45 min", punto: true },
    { ini: "D", w: 70, canal: "Historia", accion: "Responder y calificar", cuando: "Le escribiste 5 h" },
  ]],
  ["Conversando", [{ ini: "M", w: 66, canal: "Directo", accion: "Calificar antes de ofrecer", cuando: "Escribió 1 h", punto: true }]],
  ["Propuesta", [{ ini: "N", w: 74, canal: "Historia", dato: "8,2", accion: "Mandar el link para agendar", cuando: "Escribió 8 min", punto: true }]],
  ["Llamada", [
    { ini: "L", w: 64, canal: "Anuncio", dato: "7,4", accion: "Cerrar la venta o hacer seguimiento", llamada: ["ok", "Asistió"], cuando: "Le escribiste 22 min", punto: true },
    { ini: "V", w: 52, canal: "Reel", dato: "No califica", accion: "Reagendar la llamada", llamada: ["", "No asistió"], cuando: "Escribió 10 h", punto: true },
    { ini: "J", w: 58, canal: "Historia", dato: "7,9", accion: "Confirmar el día y la hora", llamada: ["r", "Agendó"], cuando: "Le escribiste 23 h", punto: true },
  ]],
  ["Clientes", [{ ini: "S", w: 68, canal: "Anuncio", dato: "6,8", accion: "Darle la bienvenida al programa", llamada: ["ok", "Cerró"], cuando: "Escribió 3 h", punto: true }], true],
];
const Reloj = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;

export function Bandeja() {
  const [vista, setVista] = useState<"op" | "rep">("op");
  const caja = useRef<HTMLDivElement>(null);
  const tocado = useRef(false);
  useEffect(() => {
    const movil = matchMedia("(max-width: 700px)"), quieto = matchMedia("(prefers-reduced-motion: reduce)");
    let t: ReturnType<typeof setInterval> | null = null, aVista = false;
    const ciclo = () => {
      if (t) clearInterval(t);
      t = null;
      if (movil.matches && !quieto.matches && aVista && !tocado.current) t = setInterval(() => setVista((v) => (v === "op" ? "rep" : "op")), 7000);
    };
    const o = new IntersectionObserver(([e]) => { aVista = e.isIntersecting; ciclo(); }, { threshold: 0.35 });
    if (caja.current) o.observe(caja.current);
    movil.addEventListener("change", ciclo);
    return () => { o.disconnect(); movil.removeEventListener("change", ciclo); if (t) clearInterval(t); };
  }, []);
  const elegir = (v: "op" | "rep") => { tocado.current = true; setVista(v); };
  const lista = () => (
    <div className="op-lista">
      {ETAPAS.map(([etapa, fichas, verde]) => (
        <div className="op-etapa" key={etapa}>
          <div className="op-etapa-cab"><b>{etapa}</b><i className={verde ? "v" : ""}>{fichas.length}</i></div>
          {fichas.map((f, k) => (
            <div className="op-ficha" key={k}>
              <div className="op-ficha-arriba">
                <span className="op-av">{f.ini}</span>
                <div><span className="op-nombre" style={{ width: `${f.w}%` }} /><small>{f.canal}{f.dato ? <> · {f.dato}</> : null}</small></div>
                {f.punto && <span className="op-punto" />}
              </div>
              <p className="op-accion"><span>→</span>{f.accion}</p>
              <div className="op-pie">{f.llamada && <span className={`op-llamada ${f.llamada[0]}`}><Reloj />{f.llamada[1]}</span>}<span>{f.cuando}</span></div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
  return (
    <Telefono ancho={330} inclinar="izq" etiqueta="Ventas en Leverage: las conversaciones de Instagram ordenadas por etapa del embudo, cada una con su próxima acción">
      <div className={`op ${vista === "rep" ? "en-reporte" : ""}`} ref={caja}>
        <div className="op-barra"><span className="op-menu"><i /><i /><i /></span><span className="op-logo"><img src="/icono.svg" alt="" width="14" height="14" />Leverage</span><span className="op-bandeja">11</span></div>
        <div className="op-scroll">
          <div className="op-desliza">
            <div className="op-cab"><b>Ventas</b><small>@juanxcarrizo · Instagram</small></div>
            <div className="op-tabs"><button type="button" className={vista === "op" ? "on" : ""} onClick={() => elegir("op")}>Oportunidades</button><button type="button" className={vista === "rep" ? "on" : ""} onClick={() => elegir("rep")}>Reporte</button><span>Contactos</span><span>Automatizaciones</span></div>
            <div className="op-kpis">
              <span><b>7</b>Oportunidades activas</span><span><b className="r">6</b>Para seguir hoy</span>
              <span><b>1</b>Llamadas agendadas</span><span><b>2</b>Asistieron</span>
              <span><b>1</b>Ventas</span><span><b>13%</b>Conversión</span>
            </div>
            <div className="op-buscar"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="7" cy="7" r="5.5" /><path d="M11 11l3.5 3.5" strokeLinecap="round" /></svg>Buscar por nombre o @</div>
            <div className="op-vista"><span className="op-filtros">Filtros</span><small>8 de 8</small><span className="op-seg"><span className="on">Pipeline</span><span>Lista</span></span></div>
            {lista()}
          </div>
        </div>
        <button type="button" className="op-reporte" onClick={() => elegir("op")} tabIndex={vista === "rep" ? 0 : -1} aria-label="Volver a Oportunidades">
          <span className="desliza largo"><Foto src="/img/leverage-movil-reporte.jpg" alt="" width={560} height={2071} sizes="(max-width: 700px) 86vw, 330px" /></span>
        </button>
      </div>
    </Telefono>
  );
}
