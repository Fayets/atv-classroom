import { ANALISIS, CALENDARIO, ENTREGABLES, OFERTA, PERFIL, REELS, ROADMAP, SCRIPT } from "@/contenido/copy";
import { BotonCta, Tilde } from "./piezas";
import { PilaModulos } from "./PilaModulos";

/* 04 · "No solo es un plan. Son entregables." Módulos grandes numerados, tarjeta blanca con la maqueta de cada pieza
   (lenguaje de la referencia 1). Sin carteles de "ejemplo" (pedido del dueño, 07/12). En el celular se apilan al bajar
   (PilaModulos, como en LANDING-02).
   Micro animaciones (pedido 07/12), una sola vez cuando la maqueta entra en pantalla (data-anima → clase "anima", la
   pone Comportamiento): en el Roadmap las tareas hechas se tildan y se tachan de a una; en el Script los mensajes
   llegan como en un chat, con "escribiendo…" antes de cada uno; en la Oferta se tacha el "Hoy" y la propuesta se
   tilda punto por punto. Los de contenido (08/12): en el Calendario cada día recibe su pieza; en el Script de reels
   una línea de tiempo corre y enciende gancho, desarrollo y cierre; en el Análisis se llenan las barras de vistas y
   aparece el veredicto de cada pieza y la mejora. Sin JS o con movimiento reducido se ven quietas, en el estado final.
   Sin bajada debajo del nombre (pedido del dueño, 08/12: "hay muchos rellenos"). */

function MaquetaRoadmap() {
  return (
    <div className="mq mq-roadmap" data-anima aria-hidden="true">
      <div className="mq-hoja mq-hoja--atras2" />
      <div className="mq-hoja mq-hoja--atras" />
      <div className="mq-hoja">
        <div className="mq-hoja-cab">
          <span className="mq-marca"><img src="/logo/juan-ia.svg" alt="" width="16" height="16" />Roadmap</span>
          <span>{ROADMAP.horizonte}<span className="mq-palancas"> · {ROADMAP.palancas}</span></span>
        </div>
        <div className="mq-dias">
          {Array.from({ length: 14 }, (_, d) => (
            <span key={d} className={d < 7 ? "s1" : "s2"}>{d + 1}</span>
          ))}
        </div>
        {ROADMAP.semanas.map((s, si) => (
          <div key={s.n} className="mq-semana">
            <p><b>Semana {s.n}</b> {s.foco}</p>
            <ul>
              {s.tareas.map((t, ti) => (
                <li key={t.texto} className={t.hecho ? "hecho" : undefined} style={{ ["--k" as string]: si * s.tareas.length + ti }}><span className="mq-check">{t.hecho ? <Tilde /> : null}</span><span className="mq-tx">{t.texto}</span></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function MaquetaScript() {
  return (
    <div className="mq mq-script" data-anima aria-hidden="true">
      {SCRIPT.map((s, i) => (
        <div key={s.r} className={`mq-msj${i === 1 ? " mq-msj--der" : ""}`} style={{ ["--k" as string]: i }}>
          <span className="mq-escribe"><i /><i /><i /></span>
          <div className="mq-burbuja">
            <span className="mq-burbuja-r">{s.r}</span>
            {s.t}
          </div>
        </div>
      ))}
    </div>
  );
}

function MaquetaOferta() {
  return (
    <div className="mq mq-oferta" data-anima aria-hidden="true">
      <div className="mq-antes">
        <span className="mq-r">Hoy</span>
        <p><span className="mq-tx">{OFERTA.hoy}</span></p>
      </div>
      <div className="mq-despues">
        <span className="mq-r mq-r--rojo">Propuesta</span>
        <ul>{OFERTA.propuesta.map((p, k) => <li key={p} style={{ ["--k" as string]: k }}><span className="mq-check mq-check--rojo"><Tilde /></span>{p}</li>)}</ul>
      </div>
    </div>
  );
}

/* 04 · El perfil real de Juan en Instagram (pedido del dueño, 07/12): su foto, sus números y su bio tal cual. Es un
   dibujo del perfil (nada se puede tocar), con el sello azul de cuenta verificada como lo muestra Instagram. */
const VERIFICADO = "M12 1L15.5 3.5L19.8 4.2L20.5 8.5L23 12L20.5 15.5L19.8 19.8L15.5 20.5L12 23L8.5 20.5L4.2 19.8L3.5 15.5L1 12L3.5 8.5L4.2 4.2L8.5 3.5Z";

function MaquetaPerfil() {
  return (
    <div className="mq mq-perfil" aria-hidden="true">
      <div className="mq-tel">
        <div className="mq-tel-cab">
          <span className="mq-avatar"><img src="/img/juan-avatar-176.webp" alt="" width="54" height="54" loading="lazy" decoding="async" /></span>
          <span className="mq-nombre">
            <b>{PERFIL.usuario}<svg className="mq-verif" viewBox="0 0 24 24"><path className="mq-verif-sello" d={VERIFICADO} /><path d="M8 12.3l2.7 2.7L16.2 9.4" /></svg></b>
            <i>{PERFIL.nombre}</i>
          </span>
        </div>
        <p className="mq-numeros">
          {PERFIL.numeros.map((x) => <span key={x.r}><b>{x.n}</b>{x.r}</span>)}
        </p>
        <p className="mq-bio">{PERFIL.bio.map((l) => <span key={l}>{l}</span>)}</p>
        <p className="mq-enlace">
          <svg viewBox="0 0 24 24"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" /></svg>
          <span>{PERFIL.enlace}</span>
        </p>
        <div className="mq-botones"><span>Seguir</span><span>Mensaje</span></div>
      </div>
    </div>
  );
}

function MaquetaCalendario() {
  return (
    <div className="mq mq-cal" data-anima aria-hidden="true">
      <div className="mq-cal-cab"><span className="mq-marca"><img src="/logo/juan-ia.svg" alt="" width="16" height="16" />Contenido</span><span>{CALENDARIO.semana}</span></div>
      <ul>
        {CALENDARIO.dias.map((d, k) => (
          <li key={d.d} style={{ ["--k" as string]: k }}>
            <span className="mq-cal-dia">{d.d}</span>
            <span className="mq-cal-pieza"><span className={`mq-tipo mq-tipo--${d.tipo.toLowerCase()}`}>{d.tipo}</span><span className="mq-cal-tema">{d.tema}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MaquetaReels() {
  return (
    <div className="mq mq-reel" data-anima aria-hidden="true">
      <div className="mq-reel-cab"><span className="mq-reel-play"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" /></svg></span>{REELS.titulo}</div>
      <div className="mq-reel-linea">
        {REELS.partes.map((p, k) => <span key={p.r} style={{ ["--ancho" as string]: p.ancho, ["--k" as string]: k }} />)}
        <i className="mq-reel-cabezal" />
      </div>
      <ol>
        {REELS.partes.map((p, k) => (
          <li key={p.r} style={{ ["--k" as string]: k }}>
            <span className="mq-r mq-r--rojo">{p.r}<span className="mq-reel-t">{p.t}</span></span>
            <p>{p.x}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function MaquetaAnalisis() {
  return (
    <div className="mq mq-ana" data-anima aria-hidden="true">
      <div className="mq-ana-tarjeta">
        <span className="mq-r">{ANALISIS.periodo}</span>
        <ul>
          {ANALISIS.piezas.map((p, k) => (
            <li key={p.tema} style={{ ["--k" as string]: k, ["--nivel" as string]: p.nivel }}>
              <span className="mq-ana-tx"><b>{p.tema}</b><small>{p.tipo} · {p.vistas} vistas</small><span className="mq-ana-barra"><i /></span></span>
              <span className={`mq-veredicto mq-veredicto--${p.veredicto.toLowerCase()}`}>{p.veredicto}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mq-ana-mejora"><span className="mq-r mq-r--rojo">Mejora</span>{ANALISIS.mejora}</p>
    </div>
  );
}

const MAQUETAS = { roadmap: MaquetaRoadmap, setting: MaquetaScript, oferta: MaquetaOferta, perfil: MaquetaPerfil, calendario: MaquetaCalendario, reels: MaquetaReels, analisis: MaquetaAnalisis };

export function Entregables() {
  return (
    <section className="seccion seccion--clara entregables" aria-labelledby="entregables-titulo">
      <div className="env">
        <h2 className="titulo titulo--dos revelar" id="entregables-titulo">
          <span className="titulo-chico">No solo es un plan.</span>
          <span className="rojo">Son entregables.</span>
        </h2>
        <p className="bajada revelar">Tu Roadmap y entregables se adaptan a tu negocio.</p>

        <PilaModulos total={ENTREGABLES.length}>
          {ENTREGABLES.map((e, i) => {
            const M = MAQUETAS[e.id];
            return (
              <li key={e.id} className={`modulo modulo--${e.id} revelar`} style={{ ["--d" as string]: `${(i % 3) * 0.06}s`, ["--i" as string]: i }}>
                <div className="modulo-tx">
                  <span className="modulo-n num">{e.n}</span>
                  <h3 className="modulo-nombre">{e.nombre}</h3>
                </div>
                <div className="modulo-vista">
                  <M />
                </div>
              </li>
            );
          })}
        </PilaModulos>

        <div className="cta-fila revelar"><BotonCta donde="entregables" variante="oscuro" /></div>
      </div>
    </section>
  );
}
