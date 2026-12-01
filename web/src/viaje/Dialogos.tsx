"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CASOS, ENTREGABLES } from "@/contenido/muestras";
import { TESTIMONIOS } from "@/contenido/testimonios";
import { Foto } from "./Foto";
import { Hoja } from "./Hoja";
import { medir } from "./medir";
import { Flecha, MarcaJ } from "./piezas";

/* Lo que abren los controles contextuales. Se muestran en una capa enfocada (Experiencia → Capa) que no mueve el
   viaje: al cerrar, seguís exactamente donde estabas. Todo el contenido esencial también está en las estaciones;
   esto es para inspeccionar en detalle. Las muestras están marcadas como "Muestra" / "Ejemplo". */

export type IdPanel = "entregable-hecho" | "conocimiento" | "entregables" | "demo" | "equipo" | "testimonios";
export const TITULOS: Record<IdPanel, string> = {
  "entregable-hecho": "Un entregable hecho",
  conocimiento: "De dónde sale lo que sabe",
  entregables: "Tus entregables",
  demo: "Juan IA en acción",
  equipo: "El equipo que ejecuta",
  testimonios: "Quienes ya usan el método",
};

export function ContenidoPanel({ id, detalle }: { id: IdPanel; detalle?: string }) {
  if (id === "entregable-hecho") return <EntregableHecho />;
  if (id === "conocimiento") return <Conocimiento />;
  if (id === "entregables") return <Entregables inicial={detalle} />;
  if (id === "demo") return <Demo />;
  if (id === "equipo") return <Equipo />;
  return <Testimonios />;
}

function EntregableHecho() {
  const ventas = ENTREGABLES.find((e) => e.id === "ventas")!;
  return (
    <div className="pn-cuerpo">
      <p className="pn-intro">Un consejo dice <i>«mejorá tu seguimiento»</i>. Juan IA te devuelve el script, listo para usar:</p>
      <Hoja doc={ventas.doc} id="pn-hecho" />
    </div>
  );
}

function Conocimiento() {
  return (
    <div className="pn-cuerpo pn-fuentes">
      <figure className="pn-foto">
        <Foto src="/img/juan-trabajando.jpg" alt="Juan trabajando de noche frente a sus pantallas" sizes="(max-width: 700px) 80vw, 220px" width={940} height={1253} />
      </figure>
      <div className="pn-fuente">
        <p className="rotulo"><b>01</b> Experiencia propia</p>
        <p className="cifra">+<span className="mon">US$</span>3.000.000</p>
        <p>Generados con mi marca personal, que hoy factura más de US$220.000 al mes.</p>
      </div>
      <div className="pn-fuente">
        <p className="rotulo"><b>02</b> Experiencia con clientes</p>
        <p className="cifra">+<span className="mon">US$</span>20.000.000</p>
        <p>Generados para clientes. Años de estrategias, resultados, errores y aprendizajes aplicados a negocios reales.</p>
      </div>
      <div className="pn-fuente">
        <p className="rotulo"><b>03</b> Conocimiento de los mejores</p>
        <p className="cifra">+<span className="mon">US$</span>285.000</p>
        <p>Invertidos en aprender de referentes internacionales como So Wei Goh, Jeremy Haynes, Nik Setting y Jeremy Miner.</p>
        <p className="pn-aclara">Programas y formaciones de terceros que compró ATV. Nombrarlos no implica que participen en Juan IA ni que lo respalden.</p>
      </div>
      <p className="pn-cierre">Todo ese conocimiento, sistematizado en una inteligencia diseñada para entender, administrar y hacer crecer tu negocio.</p>
    </div>
  );
}

/* El visor de entregables: a la izquierda el índice (los 5, con su descripción) y a la derecha la hoja grande sobre la
   mesa, con "anterior / siguiente". Al cambiar, la hoja entra desde el lado hacia el que vas. En el celular, el índice
   queda como pestañas arriba y la invitación al plan al final. */
function Entregables({ inicial }: { inicial?: string }) {
  const n = ENTREGABLES.length;
  const [activo, setActivo] = useState(() => Math.max(0, ENTREGABLES.findIndex((e) => e.id === inicial)));
  const [dir, setDir] = useState(0);
  const [filtro, setFiltro] = useState(false); // en una columna, los tipos viven en un desplegable "Filtros"
  const pestanas = useRef<(HTMLButtonElement | null)[]>([]);
  const raiz = useRef<HTMLDivElement>(null);
  const elegir = (i: number, foco = false) => {
    const j = (i + n) % n;
    if (j === activo) return;
    setDir(i > activo ? 1 : -1);
    setActivo(j);
    if (foco) pestanas.current[j]?.focus();
    // la hoja nueva se lee desde arriba
    const caja = raiz.current?.closest<HTMLElement>("[data-libre]");
    if (caja && caja.scrollTop > 0) caja.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    medir("entregable_ver", { categoria: ENTREGABLES[j].id });
  };
  const teclas = (e: KeyboardEvent) => {
    const mapa: Record<string, number> = { ArrowRight: activo + 1, ArrowDown: activo + 1, ArrowLeft: activo - 1, ArrowUp: activo - 1, Home: 0, End: n - 1 };
    if (!(e.key in mapa)) return;
    e.preventDefault(); elegir(mapa[e.key], true);
  };
  const e = ENTREGABLES[activo], ant = ENTREGABLES[(activo - 1 + n) % n], sig = ENTREGABLES[(activo + 1) % n];
  return (
    <div className="ev" ref={raiz}>
      <div className="ev-filtrar">
        <p className="ev-actual"><span className="ev-n">{String(activo + 1).padStart(2, "0")}</span>{e.nombre}</p>
        <button type="button" className={`ev-filtros${filtro ? " is-on" : ""}`} onClick={() => setFiltro((f) => !f)} aria-expanded={filtro} aria-controls="ev-filtro" aria-label="Elegir el tipo de entregable" title="Elegir el tipo de entregable">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
        </button>
        <div id="ev-filtro" className={`ev-filtro${filtro ? " is-abierto" : ""}`} role="group" aria-label="Tipos de entregable">
          <p className="ev-filtro-titulo">Ver entregable</p>
          {ENTREGABLES.map((x, i) => (
            <button key={x.id} id={`pf-${x.id}`} type="button" className={i === activo ? "is-on" : undefined} aria-pressed={i === activo} onClick={() => { elegir(i); setFiltro(false); }}>
              {x.nombre}
            </button>
          ))}
        </div>
      </div>
      <div className="ev-col">
        <div className="ev-indice" role="tablist" aria-label="Tipos de entregable" aria-orientation="vertical" onKeyDown={teclas}>
          {ENTREGABLES.map((x, i) => (
            <button key={x.id} ref={(b) => { pestanas.current[i] = b; }} type="button" role="tab" id={`pt-${x.id}`} className="ev-pestana" aria-selected={i === activo} aria-controls={i === activo ? `pp-${x.id}` : undefined} tabIndex={i === activo ? 0 : -1} onClick={() => elegir(i)}>
              <span className="ev-n">{String(i + 1).padStart(2, "0")}</span>
              <span className="ev-nombre">{x.nombre}</span>
              <span className="ev-desc">{x.descripcion}</span>
            </button>
          ))}
        </div>
        <div className="ev-pie">
          <p>Son muestras escritas para esta página. Tu plan se arma con lo que le contás a Juan IA sobre tu negocio.</p>
          <button type="button" className="boton" data-accion="formulario" data-cta="entregables">
            <span className="boton-tx">Quiero mi plan</span><span className="boton-flecha"><Flecha /></span>
          </button>
        </div>
      </div>
      <div className="ev-mesa">
        <div key={e.id} role="tabpanel" id={`pp-${e.id}`} aria-labelledby={`pt-${e.id}`} className="ev-hoja" style={{ ["--dir" as string]: dir }}>
          <p className="ev-intro">{e.descripcion}</p>
          <Hoja doc={e.doc} id={`ph-${e.id}`} />
        </div>
        <nav className="ev-pasar" aria-label="Pasar de entregable">
          <button type="button" className="ev-ir" onClick={() => elegir(activo - 1)} aria-label={`Anterior: ${ant.nombre}`}>
            <Flecha /><span>{ant.nombre}</span>
          </button>
          <p className="ev-cuenta" aria-hidden="true"><b>{String(activo + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}</p>
          <button type="button" className="ev-ir ev-ir--sig" onClick={() => elegir(activo + 1)} aria-label={`Siguiente: ${sig.nombre}`}>
            <span>{sig.nombre}</span><Flecha />
          </button>
        </nav>
      </div>
    </div>
  );
}

const ESTADOS = ["Diagnóstico realizado.", "Estrategia desarrollada.", "Entregables listos."];
function Demo() {
  const [caso, setCaso] = useState(0);
  const [paso, setPaso] = useState(0);
  const [abierto, setAbierto] = useState<number | null>(0);
  const timers = useRef<number[]>([]);
  const correr = () => {
    timers.current.forEach(clearTimeout);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setPaso(3); return; }
    setPaso(0);
    timers.current = [1, 2, 3].map((n) => window.setTimeout(() => setPaso(n), 220 + n * 280));
  };
  useEffect(() => {
    const t = window.setTimeout(correr, 50);
    const lista = timers.current;
    return () => { clearTimeout(t); lista.forEach(clearTimeout); };
  }, []);
  const elegir = (i: number) => { if (i === caso) return; setCaso(i); setAbierto(0); correr(); medir("demo_problema", { problema: CASOS[i].id }); };
  const c = CASOS[caso];
  return (
    <div className="pn-cuerpo">
      <p className="pn-aviso">Demostración con ejemplos escritos de antemano: no es una respuesta en vivo. Tu plan se arma con lo que vos le contás.</p>
      <p className="rotulo" id="demo-elegi">Elegí un problema</p>
      <div className="demo-problemas" role="radiogroup" aria-labelledby="demo-elegi">
        {CASOS.map((k, i) => (
          <button key={k.id} type="button" role="radio" aria-checked={i === caso} onClick={() => elegir(i)}><span className="radio" aria-hidden="true" />{k.problema}</button>
        ))}
      </div>
      <div className="app app--demo">
        <div className="app-barra" aria-hidden="true"><span className="app-nombre"><MarcaJ /> Juan IA</span><span className="app-ej">Ejemplo</span></div>
        <div className="app-charla" aria-live="polite">
          <p className="jyo" key={`y${c.id}`}><span className="vh">Vos: </span>«{c.vos}»</p>
          <div className="jel" key={`e${c.id}`}>
            <p><span className="vh">Juan IA: </span>«{c.juan}»</p>
            <ul className="estados estados--vivos">{ESTADOS.map((e, i) => <li key={e} className={i < paso ? "hecho" : undefined}>{e}</li>)}</ul>
            <div className={`jel-mas ${paso >= 2 ? "si" : ""}`}>
              <p className="jel-rot">Estrategia</p>
              <ol>{c.estrategia.map((s) => <li key={s}>{s}</li>)}</ol>
            </div>
            <div className={`jel-mas ${paso >= 3 ? "si" : ""}`}>
              <p className="jel-rot">Entregables</p>
              <ul className="archivos">
                {c.entregables.map((d, i) => (
                  <li key={d.nombre} className={abierto === i ? "abierto" : undefined}>
                    <button type="button" aria-expanded={abierto === i} aria-controls={`ar-${c.id}-${i}`} onClick={() => { setAbierto(abierto === i ? null : i); medir("demo_entregable", { entregable: `${c.id}-${i}` }); }}>
                      <span className="archivo-ico" aria-hidden="true" />
                      <span className="archivo-nombre">{d.nombre}</span>
                      <span className="archivo-ver" aria-hidden="true">{abierto === i ? "Cerrar" : "Ver"}</span>
                    </button>
                    <div id={`ar-${c.id}-${i}`} className="archivo-muestra" hidden={abierto !== i}>
                      <span className="archivo-etq">Muestra</span>
                      {d.muestra.map((m) => <p key={m}>{m}</p>)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const PUESTOS = [
  { area: "Marketing", n: 10, desc: "Investiga, planifica, crea contenido y desarrolla campañas.", puestos: "Director de Marketing · Director Creativo · Head of Content · Editor ×3 · Trafficker · Analista · Estratega · Guionista" },
  { area: "Ventas", n: 3, desc: "Califica leads, analiza conversaciones y mejora tus procesos comerciales.", puestos: "Director de Ventas · Closer · Setter" },
  { area: "Clientes", n: 1, desc: "Organiza el seguimiento y la experiencia de tus clientes.", puestos: "CSM" },
  { area: "Sistemas", n: 3, desc: "Desarrolla herramientas, automatizaciones y procesos.", puestos: "Director de Sistemas · Q/A Tester · Programador" },
];
function Equipo() {
  return (
    <div className="pn-cuerpo">
      <p className="pn-intro">Los puestos con los que arranca tu equipo en Leverage. Juan IA define la estrategia; cada agente ejecuta su parte.</p>
      <ul className="pn-areas">
        {PUESTOS.map((a) => (
          <li key={a.area}>
            <p className="pn-area-cab"><b>{a.area}</b><span>{a.n} {a.n === 1 ? "agente" : "agentes"}</span></p>
            <p>{a.desc}</p>
            <p className="pn-puestos">{a.puestos}</p>
          </li>
        ))}
      </ul>
      <div className="pn-pantallas">
        <figure className="pn-pc"><Foto src="/img/leverage-ventas-reporte.jpg" alt="Leverage en la computadora: el reporte de ventas con el embudo de conversaciones, llamadas y cierres" sizes="(max-width: 700px) 86vw, 420px" width={1800} height={1125} /></figure>
        <figure className="pn-tel"><Foto src="/img/leverage-movil-tablero.jpg" alt="Leverage en el celular: el tablero del día con lo que espera tu aprobación" sizes="140px" width={560} height={1867} /></figure>
      </div>
      <p className="pn-cierre">Vos marcás la dirección. Tu equipo avanza. Vos mantenés el control.</p>
    </div>
  );
}

const ORIGEN = { "consultoria-atv": "Cliente de la consultoría de ATV", "juan-ia": "Usa Juan IA" } as const;
function Testimonios() {
  return (
    <div className="pn-cuerpo">
      <ul className="pn-testimonios">
        {TESTIMONIOS.map((t) => (
          <li key={t.nombre}>
            <p className="rotulo">{ORIGEN[t.origen]}</p>
            <blockquote><p>«{t.cita}»</p></blockquote>
            <dl><div><dt>Llegó con</dt><dd>{t.problema}</dd></div><div><dt>Qué se hizo</dt><dd>{t.trabajo}</dd></div><div><dt>Resultado</dt><dd>{t.resultado}</dd></div></dl>
            <p className="pn-quien"><b>{t.nombre}</b> · {t.negocio}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
