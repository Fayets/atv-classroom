"use client";

import { useEffect, useRef, useState } from "react";
import { Telefono } from "@/components/ui/piezas";
import { useReducido } from "@/components/movimiento/useCliente";
import { Foto } from "@/components/ui/Foto";

const ADS = [
  { img: "/img/estatico-1-notas.jpg", t: "Qué hace cada pieza", s: "Estático · US$ 40 por día", ctr: "2,8 %", cpl: "US$ 3,10", f: "1,6", fp: 0.32, linea: "0,20 14,18 28,19 42,14 56,11 70,8 84,4", col: "#242321", tag: "Ganador", tx: "+20 % de presupuesto, aplicado", rojo: false },
  { img: "/img/estatico-2-historia.jpg", t: "Tu closer no es el problema", s: "Estático · US$ 30 por día", ctr: "1,9 %", cpl: "US$ 4,85", f: "2,1", fp: 0.42, linea: "0,12 14,13 28,11 42,13 56,12 70,13 84,12", col: "#8E8880", tag: "", tx: "Sano · sigue activo", rojo: false },
  { img: "/img/estatico-3-pregunta.jpg", t: "¿Mandás el link apenas te escriben?", s: "Estático · US$ 30 por día", ctr: "0,6 %", cpl: "US$ 11,60", f: "4,3", fp: 0.86, linea: "0,4 14,6 28,9 42,12 56,16 70,19 84,22", col: "#FF2518", tag: "Quemado", tx: "Pausado. Reemplazo nuevo listo, en pausa hasta tu OK.", rojo: true },
];
const LOG = [
  ["A", "Analista", "Leyó las últimas 72 horas de las 2 campañas.", "09:00", false],
  ["T", "Trafficker", "El estático 3 llegó a frecuencia 4,3 y el CTR bajó a 0,6 %. Lo pausó.", "09:01", false],
  ["T", "Trafficker", "El estático 1 es el ganador. Propone subirle 20 % el presupuesto.", "Espera tu OK", true],
  ["G", "Guionista", "Renovó el creativo cansado: un reel con otro gancho, armado con tus números.", "09:14", false],
  ["T", "Trafficker", "La campaña Clase gratis está a US$ 11,60 por lead. Propone frenarla.", "Espera tu OK", true],
  ["V", "Vos", "Aprobaste los 3 cambios desde la Bandeja.", "09:32", false],
] as const;
const FEED = [
  { img: "/img/estatico-1-notas.jpg", met: [["g", "Ganador"], ["", "CTR 2,8 %"], ["", "US$ 3,10 por lead"]] },
  { img: "/img/estatico-2-historia.jpg", met: [["", "Sano · sigue activo"], ["", "CTR 1,9 %"], ["", "US$ 4,85 por lead"]] },
  { img: "/img/estatico-3-pregunta.jpg", met: [["r", "Pausado"], ["", "Frecuencia 4,3"], ["", "US$ 11,60 por lead"]] },
];

function reloj() {
  let s = 72 * 3600 - 1 - (Math.floor(Date.now() / 1000) % 3600);
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s - m * 60).padStart(2, "0")}`;
}

/* La lectura de 72 horas: al entrar, el Trafficker marca el ganador y el quemado (sellos), el registro se llena
   renglón por renglón y el feed del teléfono pasa los tres anuncios con sus números. */
export function Fatiga() {
  const reducido = useReducido();
  const [pasoAnim, setPaso] = useState(0);
  const paso = reducido ? 9 : pasoAnim;
  const [hora, setHora] = useState("71:59:59");
  const [post, setPost] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const registro = useRef<HTMLUListElement>(null);
  const [vistos, setVistos] = useState<number[]>([]);
  useEffect(() => {
    // El reloj y el feed solo corren mientras la sección está a la vista (antes re-dibujaban cada segundo aunque
    // estuvieran lejos de la pantalla).
    let t1: ReturnType<typeof setInterval> | null = null, t2: ReturnType<typeof setInterval> | null = null;
    const parar = () => { if (t1) clearInterval(t1); if (t2) clearInterval(t2); t1 = t2 = null; };
    const vista = new IntersectionObserver(([e]) => {
      parar();
      if (!e.isIntersecting) return;
      setHora(reloj());
      t1 = setInterval(() => setHora(reloj()), 1000);
      if (!reducido) t2 = setInterval(() => setPost((p) => (p + 1) % 3), 3200);
    });
    if (caja.current) vista.observe(caja.current);
    if (reducido) return () => { parar(); vista.disconnect(); };
    let timers: ReturnType<typeof setTimeout>[] = [];
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      timers = Array.from({ length: 3 }, (_, i) => setTimeout(() => setPaso(i + 1), 500 + i * 650));
    }, { threshold: 0.3 });
    if (caja.current) o.observe(caja.current);
    // El registro se lee de a un renglón: cada uno entra cuando llega a la pantalla.
    const or = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const n = Number((e.target as HTMLElement).dataset.n); or.unobserve(e.target); setVistos((v) => [...v, n]); } }), { rootMargin: "0px 0px -12% 0px" });
    registro.current?.querySelectorAll("li").forEach((li) => or.observe(li));
    return () => { parar(); vista.disconnect(); timers.forEach(clearTimeout); o.disconnect(); or.disconnect(); };
  }, [reducido]);
  return (
    <div className="fatiga" ref={caja}>
      <div className="ads-arriba">
        <span className="rotulo"><b>Lectura de la campaña</b> · 3 creativos activos</span>
        <span className="ads-reloj"><span className="vivo" />Próxima lectura del Trafficker en <b>{hora}</b></span>
      </div>
      <div className="ads" role="table" aria-label="Creativos activos con sus números">
        <div className="ads-fila cab rotulo" role="row"><span /><span role="columnheader">Creativo</span><span role="columnheader">CTR</span><span role="columnheader">Costo por lead</span><span role="columnheader">Frecuencia</span><span role="columnheader">Qué hizo</span></div>
        {ADS.map((a) => (
          <div className={`ads-fila ${a.rojo && paso >= 2 ? "quemado" : ""}`} role="row" key={a.t}>
            <Foto src={a.img} alt="" sizes="64px" />
            <div className="ti" role="cell"><b>{a.t}</b><span>{a.s}</span></div>
            <div className="num" role="cell"><span>{a.ctr}</span><svg viewBox="0 0 84 24" preserveAspectRatio="none" aria-hidden="true"><polyline points={a.linea} fill="none" stroke={a.col} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg></div>
            <div className="num cpl" role="cell">{a.cpl}</div>
            <div className="num" role="cell"><span>{a.f}</span><span className={`fbarra ${a.rojo ? "r" : ""}`}><i style={{ transform: `scaleX(${paso >= 1 ? a.fp : 0.05})` }} /></span></div>
            <div className="hizo" role="cell">
              {a.tag && <span className={`estampa ${a.rojo ? "rojo" : ""} ${paso >= (a.rojo ? 2 : 3) ? "cae" : ""}`}>{a.tag}</span>}
              <span>{a.tx}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="dos fatiga-abajo">
        <div>
          <p className="rotulo">Lo que hicieron los agentes en esas 72 horas</p>
          <ul className="registro" ref={registro}>
            {LOG.map(([ini, quien, que, tm, ok], i) => (
              <li key={i} data-n={i} className={reducido || vistos.includes(i) ? "ve" : ""}>
                <span className={`ini ${quien === "Vos" ? "r" : ""}`} aria-hidden="true">{ini}</span>
                <span className="quien">{quien}</span>
                <span className="que">{que}</span>
                <span className={ok ? "pide-ok" : "tm"}>{tm}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="feed-col">
          <Telefono ancho={290} inclinar="der" etiqueta="Los tres anuncios de la campaña en el feed de Instagram con sus números">
            <div className="feed">
              <div className="ig">Instagram<span>♡ ✈︎</span></div>
              <div className="posts" style={{ transform: `translateX(${-post * 100}%)` }}>
                {FEED.map((p) => (
                  <div className="post" key={p.img}>
                    <div className="post-cab"><span className="a" /><div><b>juanxcarrizo</b><small>Publicidad</small></div></div>
                    <Foto src={p.img} alt="" sizes="(max-width: 760px) 70vw, 290px" />
                    <div className="post-cta"><span>Reservar mi lugar</span><span>›</span></div>
                    <div className="post-acc" aria-hidden="true">
                      <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
                      <svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-3.2-6.4A8 8 0 0 1 20 12zM20 20l-2.6-2.6" /></svg>
                      <svg viewBox="0 0 24 24"><path d="M21 4L3 11l7 2.5L12.5 21z" /></svg>
                      <svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
                    </div>
                    <div className="post-met">{p.met.map(([c, t]) => <span key={t} className={c}>{t}</span>)}</div>
                  </div>
                ))}
              </div>
              <div className="puntos-feed" aria-hidden="true">{FEED.map((_, i) => <i key={i} className={i === post ? "on" : ""} />)}</div>
            </div>
          </Telefono>
          <p className="mano feed-mano">nada que mueva plata se prende solo. <span className="rojo">siempre pasa por tu OK.</span></p>
        </div>
      </div>
    </div>
  );
}
