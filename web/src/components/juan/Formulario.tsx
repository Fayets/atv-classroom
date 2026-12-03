"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { EMBUDO, segmentoDe, type CampoPrueba } from "@/contenido/embudo";
import { leerUtm, medir } from "./medir";
import { Flecha, MarcaJ } from "./piezas";
import {
  TOTAL,
  actualizar,
  leer,
  liberarEnvio,
  marcarInicio,
  olvidarSesion,
  restaurar,
  tomarEnvio,
  useFormulario,
  type Campo,
  type Errores,
  type Respuestas,
} from "./formularioEstado";

/* El formulario: el comienzo de una conversación con Juan IA. Una pregunta por vez, con progreso, "Atrás" sin perder
   nada y validación en español. Funciona sin la escena 3D (es HTML puro).
   - Hay UNA sola implementación con dos lugares: "pagina" (dentro de "Tu Roadmap", ya visible y usable) y "capa" (un
     modal). Los dos leen y escriben el mismo estado (formularioEstado.ts) y el envío queda bloqueado para toda la página
     mientras hay uno en curso. Desde el 03/12 esta landing usa solo "pagina": las CTA llevan a la sección y no se abre
     ningún modal (pedido del dueño); el modo "capa" queda en el código, sin uso.
   - Al costado, la hoja del cuaderno de Juan IA se va escribiendo con cada respuesta (es el plan que se está armando);
     tocar una respuesta ya dada vuelve a esa pregunta. En el celular no se muestra (pedido del dueño, 03/12).
   - Guarda en la sesión del navegador solo las respuestas del negocio (no nombre, email ni WhatsApp), para no perder
     lo escrito si se recarga la página.
   - Sin servicio configurado (NEXT_PUBLIC_PLAN_ENDPOINT vacío) se recorre igual que el real ("como lista", regla del
     dueño: nada de carteles de prueba en pantalla), pero NO se envía nada: el aviso va a la consola y la medición
     registra form_envio_prueba, nunca form_envio_ok. No publicar sin conectar el servicio.
   - Rediseño 03/12/2026: la hoja es el Roadmap que se arma con cada respuesta, unido por el hilo rojo; el hilo y los
     puntos avanzan solo con respuestas válidas (estado real, sin progreso simulado).
   - Un solo envío a la vez; si falla, avisa y conserva todo para reintentar.
   - WhatsApp: obligatorio para el segmento B (el equipo sigue por ahí); opcional para el A.
   - 10 pasos desde el 03/12 (pedido del dueño): las 4 preguntas del negocio, las 5 de prueba de EMBUDO.pruebas y el
     contacto. Arriba se avisa que TODAS las preguntas son de prueba y que las definitivas las escribe el equipo de ATV
     (pedido expreso del dueño; es la única marca de prueba visible). */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// los renglones de la hoja: uno por pregunta, en el mismo orden
const RENGLONES = [
  "Lo que vendés",
  "Lo que facturás hoy",
  "A dónde querés llegar",
  "Lo que te frena",
  ...EMBUDO.pruebas.map((p) => p.renglon),
  "Te lo enviamos a",
];
// la hoja muestra de a 5 renglones (pedido del dueño, 03/12): con más preguntas hay más hojas (6 → 5 + 1, 10 → 5 + 5…)
const POR_HOJA = 5;
const HOJAS = Math.ceil(RENGLONES.length / POR_HOJA);
// las preguntas de prueba van después de las 4 del negocio; el contacto, al final
const PRIMERA_PRUEBA = 4;
const CONTACTO = TOTAL - 1;
const preguntaDePrueba = (paso: number) =>
  paso >= PRIMERA_PRUEBA && paso < CONTACTO
    ? EMBUDO.pruebas[paso - PRIMERA_PRUEBA]
    : undefined;
type Opcion = "rango" | "freno" | CampoPrueba;

function validar(paso: number, r: Respuestas): Errores {
  const e: Errores = {};
  if (paso === 0 && r.negocio.trim().length < 3)
    e.negocio = "Contame en pocas palabras qué vendés.";
  if (paso === 1 && !r.rango)
    e.rango = "Elegí el rango más cercano a tu facturación de un mes normal.";
  if (paso === 2 && r.objetivo.trim().length < 3)
    e.objetivo =
      "Contame cuál es tu próximo objetivo, aunque sea en una frase.";
  if (paso === 3 && !r.freno)
    e.freno = "Elegí la opción que más se parezca a lo que te pasa.";
  const prueba = preguntaDePrueba(paso);
  if (prueba && prueba.opciones && !r[prueba.campo])
    e[prueba.campo] = "Elegí la opción que más se acerque.";
  if (prueba && !prueba.opciones && r[prueba.campo].trim().length < 3)
    e[prueba.campo] = "Contalo en pocas palabras, aunque sea en una frase.";
  if (paso === CONTACTO) {
    if (r.nombre.trim().length < 2) e.nombre = "Escribí tu nombre.";
    if (!EMAIL.test(r.email.trim()))
      e.email = "Revisá el email: tiene que tener la forma nombre@dominio.com.";
    const digitos = r.whatsapp.replace(/\D/g, "").length;
    const obligatorio = segmentoDe(r.rango) === "B";
    if ((obligatorio || r.whatsapp.trim()) && (digitos < 8 || digitos > 15))
      e.whatsapp =
        "Escribí tu WhatsApp con el código de país, por ejemplo +54 9 11 2345 6789.";
    if (!r.acepto)
      e.acepto = "Para enviarte tu Roadmap necesitamos tu autorización.";
  }
  return e;
}

const primerNombre = (n: string) => n.trim().split(/\s+/)[0] ?? "";
const sinMovimiento = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Formulario({
  alCerrar,
  lugar = "capa",
}: {
  alCerrar?: () => void;
  lugar?: "capa" | "pagina";
}) {
  const { r, paso, errores, estado, resultado } = useFormulario();
  const enPagina = lugar === "pagina";
  // los dos formularios pueden estar en el DOM a la vez (la página debajo del modal): cada uno con sus ids
  const id = (s: string) => (enPagina ? `pg-${s}` : s);
  const navego = useRef(false); // el foco se mueve solo después de que la persona cambia de paso acá (nunca al cargar)
  const pidioEnvio = useRef(false);
  const porPuntero = useRef(false);
  const raiz = useRef<HTMLFormElement>(null);
  const finRef = useRef<HTMLDivElement>(null);
  // la hoja que la persona eligió mirar con ‹ ›; vale solo mientras no cambie de paso (después vuelve la del paso)
  const [vista, setVista] = useState<{
    hoja: number;
    paso: number;
    fin: boolean;
  } | null>(null);

  // recuperar lo que se escribió en esta sesión (una sola vez por página, lo hace el formulario que se monte primero)
  useEffect(() => {
    restaurar();
  }, []);

  // el foco acompaña a la pregunta nueva (para teclado y lectores de pantalla), solo en el formulario que se usó
  useEffect(() => {
    if (!navego.current) return;
    navego.current = false;
    raiz.current
      ?.querySelector<HTMLElement>(".form-preg")
      ?.focus({ preventScroll: true });
    if (!enPagina) {
      raiz.current?.closest<HTMLElement>("[data-libre]")?.scrollTo({ top: 0 });
      return;
    }
    // en la página: si la pregunta nueva quedó fuera de la vista (pasa en el celular), se acerca sola
    const caja = raiz.current?.closest<HTMLElement>(".fp");
    const arriba = caja?.getBoundingClientRect().top ?? 0;
    if (caja && (arriba < 0 || arriba > innerHeight * 0.6))
      caja.scrollIntoView({
        block: "start",
        behavior: sinMovimiento() ? "auto" : "smooth",
      });
  }, [paso, enPagina]);
  useEffect(() => {
    if (estado === "ok" && pidioEnvio.current) {
      pidioEnvio.current = false;
      finRef.current?.focus({ preventScroll: true });
    }
  }, [estado]);

  // al abrirse el modal (se monta al abrir), el foco va a la pregunta actual. En la página no se toca el foco.
  useEffect(() => {
    if (enPagina) return;
    const t = window.setTimeout(
      () =>
        raiz.current
          ?.querySelector<HTMLElement>(".form-preg")
          ?.focus({ preventScroll: true }),
      60,
    );
    return () => clearTimeout(t);
  }, [enPagina]);

  const cambiar = <K extends Campo>(k: K, v: Respuestas[K]) => {
    setVista(null); // al responder, al frente la hoja de la pregunta: así se ve cómo se anota
    actualizar((e) => ({
      r: { ...e.r, [k]: v },
      errores: e.errores[k] ? { ...e.errores, [k]: undefined } : e.errores,
      estado: e.estado === "error" ? "editando" : e.estado,
    }));
  };
  const empezar = () => marcarInicio(lugar);

  const marcarError = (e: Errores) => {
    actualizar({ errores: e });
    // después de pintar el error, el foco va al primer campo con problema
    requestAnimationFrame(() =>
      raiz.current
        ?.querySelector<HTMLElement>("[aria-invalid='true']")
        ?.focus(),
    );
  };
  const ir = (n: number) => {
    navego.current = true;
    setVista(null); // al cambiar de pregunta, vuelve al frente la hoja de esa pregunta
    actualizar({ errores: {}, paso: n });
  };
  const siguiente = (desde = leer().paso) => {
    const e = validar(desde, leer().r);
    if (Object.keys(e).length) {
      marcarError(e);
      return;
    }
    ir(desde + 1);
    medir("form_paso", { paso: desde + 2 });
  };
  const elegirOpcion = (k: Opcion, v: string) => {
    cambiar(k, v);
    empezar();
    // con el mouse o el dedo, elegir ya es responder: pasa sola a la siguiente (con teclado, no: las flechas eligen)
    if (porPuntero.current) {
      porPuntero.current = false;
      const desde = leer().paso;
      window.setTimeout(() => {
        if (leer().paso === desde) siguiente(desde);
      }, 260);
    }
  };

  const enviar = async () => {
    const datos = leer().r;
    const e = validar(CONTACTO, datos);
    if (Object.keys(e).length) {
      marcarError(e);
      return;
    }
    const segmento = segmentoDe(datos.rango);
    if (!segmento) {
      ir(1);
      return;
    }
    if (!tomarEnvio()) return; // ya hay un envío en curso (desde este formulario o desde el otro)
    pidioEnvio.current = true;
    actualizar({ estado: "enviando" });
    const carga = {
      origen: "landing-juan-ia",
      version: 1,
      negocio: datos.negocio.trim(),
      facturacion: { rango: datos.rango, segmento },
      objetivo: datos.objetivo.trim(),
      freno: datos.freno,
      preguntasPrueba: Object.fromEntries(
        EMBUDO.pruebas.map((p) => [p.campo, datos[p.campo].trim()]),
      ),
      nombre: datos.nombre.trim(),
      email: datos.email.trim(),
      whatsapp: datos.whatsapp.trim(),
      consentimiento: true,
      utm: leerUtm(),
      pagina: location.origin + location.pathname,
      enviadoEn: new Date().toISOString(),
    };
    const fecha = new Date().toLocaleDateString("es-AR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    try {
      let planUrl: string | undefined;
      if (!EMBUDO.endpoint) {
        // sin servicio conectado: se ve igual que un envío real, pero no sale nada del navegador
        await new Promise((ok) => setTimeout(ok, 900));
        console.warn(
          "[ATV] Formulario sin servicio conectado (NEXT_PUBLIC_PLAN_ENDPOINT vacío): las respuestas NO se enviaron. Conectar el servicio antes de publicar.",
        );
      } else {
        const corte = new AbortController();
        const t = window.setTimeout(() => corte.abort(), 15000);
        const res = await fetch(EMBUDO.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(carga),
          signal: corte.signal,
        });
        clearTimeout(t);
        if (!res.ok) throw new Error(`http-${res.status}`);
        let respuesta: { planUrl?: unknown } = {};
        try {
          respuesta = await res.json();
        } catch {
          /* respuesta sin cuerpo: alcanza con el 2xx */
        }
        if (
          typeof respuesta.planUrl === "string" &&
          /^https:\/\//.test(respuesta.planUrl)
        )
          planUrl = respuesta.planUrl;
      }
      olvidarSesion();
      actualizar({
        estado: "ok",
        resultado: { segmento, prueba: !EMBUDO.endpoint, planUrl, fecha },
      });
      medir(
        EMBUDO.endpoint ? "form_envio_ok" : "form_envio_prueba",
        { segmento, prueba: !EMBUDO.endpoint },
        { unaVez: true },
      );
    } catch (err) {
      liberarEnvio();
      pidioEnvio.current = false;
      actualizar({ estado: "error" });
      const m = err instanceof Error ? err : null;
      medir("form_envio_error", {
        tipo:
          m?.name === "AbortError"
            ? "tiempo"
            : m?.message.startsWith("http-")
              ? m.message
              : "red",
      });
    }
  };

  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    if (leer().paso < TOTAL - 1)
      siguiente(); // Enter en un campo de una línea = "Siguiente"
    else void enviar();
  };

  const campo = (k: Campo) => ({
    "aria-invalid": errores[k] ? true : undefined,
    "aria-describedby": errores[k] ? id(`err-${k}`) : undefined,
  });
  const error = (k: Campo) =>
    errores[k] ? (
      <p className="form-error" id={id(`err-${k}`)}>
        {errores[k]}
      </p>
    ) : null;
  // la pregunta: <label> si es un campo de texto, <legend> en el paso de contacto, o el rótulo del grupo de opciones
  const pregunta = (
    texto: string,
    como: { para?: string; grupo?: string; leyenda?: boolean },
    ayuda?: string,
  ): ReactNode => (
    <>
      {como.para ? (
        <label className="form-preg" htmlFor={id(como.para)} tabIndex={-1}>
          {texto}
        </label>
      ) : como.leyenda ? (
        <legend className="form-preg" tabIndex={-1}>
          {texto}
        </legend>
      ) : (
        <p
          className="form-preg"
          id={como.grupo ? id(como.grupo) : undefined}
          tabIndex={-1}
        >
          {texto}
        </p>
      )}
      {ayuda && <p className="form-ayuda">{ayuda}</p>}
    </>
  );
  const opciones = (k: Opcion, lista: { valor: string; texto: string }[]) => (
    <div
      className={`opciones opciones--${k}`}
      role="radiogroup"
      aria-labelledby={id(`preg-${k}`)}
      tabIndex={-1}
      {...campo(k)}
      onPointerDown={() => {
        porPuntero.current = true;
      }}
      onKeyDown={() => {
        porPuntero.current = false;
      }}
    >
      {lista.map((o) => (
        <label key={o.valor} className="opcion">
          <input
            type="radio"
            name={k}
            value={o.valor}
            checked={r[k] === o.valor}
            onChange={() => elegirOpcion(k, o.valor)}
          />
          <span>{o.texto}</span>
        </label>
      ))}
    </div>
  );

  const fin = estado === "ok" && resultado ? resultado : null;
  const segmentoB = segmentoDe(r.rango) === "B";
  const nombre = primerNombre(r.nombre);
  const claseRaiz = `fp fp--${lugar}${fin ? " fp--fin" : ""}`;
  const prueba = preguntaDePrueba(paso);

  // ---- la hoja: el plan que se va escribiendo ----
  const nom = r.nombre.trim(),
    mail = r.email.trim();
  const valores: ReactNode[] = [
    r.negocio.trim(),
    EMBUDO.rangos.find((x) => x.id === r.rango)?.texto ?? "",
    r.objetivo.trim(),
    r.freno,
    ...EMBUDO.pruebas.map((p) => r[p.campo].trim()),
    nom || mail ? (
      <>
        {nom}
        {nom && mail ? <br /> : null}
        {mail && <i>{mail}</i>}
      </>
    ) : (
      ""
    ),
  ];
  const listas = [
    r.negocio.trim().length >= 3,
    !!r.rango,
    r.objetivo.trim().length >= 3,
    !!r.freno,
    ...EMBUDO.pruebas.map((p) =>
      p.opciones ? !!r[p.campo] : r[p.campo].trim().length >= 3,
    ),
    nom.length >= 2 && EMAIL.test(mail),
  ];
  const hechas = listas.filter(Boolean).length;
  // el hilo rojo de la hoja llega hasta la última respuesta válida consecutiva (estado real del formulario)
  const tramo = listas.findIndex((l) => !l);
  const hasta = fin
    ? TOTAL - 1
    : tramo < 0
      ? TOTAL - 1
      : Math.max(0, tramo - 1);
  const hiloVisible = fin || listas[0];
  // de a 5 renglones por hoja: al frente va la del paso actual (al terminar, la última); las otras se miran con ‹ ›
  const hojaDelPaso = Math.floor(
    (fin ? RENGLONES.length - 1 : paso) / POR_HOJA,
  );
  const verHoja =
    vista && vista.paso === paso && vista.fin === !!fin
      ? vista.hoja
      : hojaDelPaso;
  const primero = verHoja * POR_HOJA;
  const mirar = (h: number) => setVista({ hoja: h, paso, fin: !!fin });
  const hoja = (
    <aside
      className="fp-mesa"
      aria-label="Tu Roadmap, con lo que vas respondiendo"
    >
      <div className={`fp-pila${HOJAS > 1 ? " fp-pila--varias" : ""}`}>
        <div className={`fp-hoja${fin ? " fp-hoja--fin" : ""}`}>
          <div className="fp-hoja-cab">
            <span className="fp-hoja-marca">
              <MarcaJ />
              Juan IA
            </span>
            <span className="fp-hoja-estado">
              {fin
                ? "Recibido"
                : estado === "enviando"
                  ? "Enviando…"
                  : `${hechas} de ${TOTAL} respuestas`}
            </span>
          </div>
          <p className="fp-hoja-titulo">
            {nombre ? `El Roadmap de ${nombre}` : "El Roadmap de tu negocio"}
          </p>
          <ol className="fp-renglones" key={verHoja} start={primero + 1}>
            {RENGLONES.slice(primero, primero + POR_HOJA).map((rotulo, j) => {
              const i = primero + j;
              const v = valores[i];
              const clase = `fp-renglon${v ? " lleno" : ""}${!fin && i === paso ? " actual" : ""}${hiloVisible && i < hasta ? " tramo" : ""}`;
              const contenido = (
                <>
                  <span className="fp-nodo" aria-hidden="true" />
                  <span className="fp-renglon-r">{rotulo}</span>
                  <span className="fp-renglon-v">{v}</span>
                </>
              );
              return (
                <li key={rotulo} className={clase}>
                  {!fin && i < paso ? (
                    <button
                      type="button"
                      onClick={() => ir(i)}
                      aria-label={`Cambiar: ${rotulo.toLowerCase()}`}
                    >
                      {contenido}
                      <span className="fp-cambiar" aria-hidden="true">
                        Cambiar
                      </span>
                    </button>
                  ) : (
                    contenido
                  )}
                </li>
              );
            })}
          </ol>
          {HOJAS > 1 && (
            <div className="fp-hojas">
              <button
                type="button"
                onClick={() => mirar(verHoja - 1)}
                disabled={verHoja === 0}
                aria-label="Hoja anterior"
              >
                <Flecha />
              </button>
              <span className="fp-hojas-num" aria-live="polite">
                Hoja {verHoja + 1} de {HOJAS}
              </span>
              <button
                type="button"
                onClick={() => mirar(verHoja + 1)}
                disabled={verHoja === HOJAS - 1}
                aria-label="Hoja siguiente"
              >
                <Flecha />
              </button>
            </div>
          )}
          {fin ? (
            <div className="fp-sello" aria-hidden="true">
              <b>Recibido</b>
              <span>{fin.fecha}</span>
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );

  const cerrar = alCerrar && (
    <button
      type="button"
      className="capa-cerrar fp-cerrar"
      onClick={alCerrar}
      aria-label="Cerrar"
    >
      <i />
      <i />
    </button>
  );

  if (fin) {
    const m = EMBUDO.mensajes[fin.segmento];
    const poner = (t: string) =>
      t.replace("{nombre}", nombre).replace("{email}", mail);
    return (
      <div className={claseRaiz}>
        <div className="fp-charla">
          <header className="fp-cab">
            <MarcaJ />
            <span className="fp-cab-tx" />
            {cerrar}
          </header>
          <div className="form form--fin" id={id("formulario")}>
            <div className="form-fin" ref={finRef} tabIndex={-1} role="status">
              <p id={id("form-titulo")} className="form-fin-titulo">
                {poner(m.titulo)}
              </p>
              <p className="form-fin-texto">{poner(m.texto)}</p>
              <p className="form-fin-texto tenue">{m.mientras}</p>
              <div className="form-fin-acciones">
                {fin.planUrl && (
                  <a
                    className="boton"
                    href={fin.planUrl}
                    data-cta="ver-plan"
                    rel="noopener"
                  >
                    <span className="boton-tx">Ver mi Roadmap</span>
                    <span className="boton-flecha">
                      <Flecha />
                    </span>
                  </a>
                )}
                {alCerrar &&
                  (fin.planUrl ? (
                    <button
                      type="button"
                      className="form-volver"
                      onClick={alCerrar}
                    >
                      Seguir recorriendo
                    </button>
                  ) : (
                    <button type="button" className="boton" onClick={alCerrar}>
                      <span className="boton-tx">Seguir recorriendo</span>
                      <span className="boton-flecha">
                        <Flecha />
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
        {hoja}
      </div>
    );
  }

  return (
    <div className={claseRaiz}>
      <div className="fp-charla">
        <header className="fp-cab">
          <MarcaJ />
          <div className="fp-cab-tx">
            <p id={id("form-titulo")} className="form-titulo">
              Armemos tu Roadmap
            </p>
          </div>
          {cerrar}
          <p className="form-prueba">
            <b>Preguntas de prueba.</b> Las definitivas las escribe el equipo de
            ATV.
          </p>
        </header>

        <form
          ref={raiz}
          className="form"
          id={id("formulario")}
          noValidate
          onSubmit={alEnviar}
          onFocusCapture={empezar}
          aria-labelledby={id("form-titulo")}
        >
          <div className="form-progreso">
            <p>
              Paso <b>{paso + 1}</b> de {TOTAL}
            </p>
            <ol className="form-marcas" aria-hidden="true">
              {RENGLONES.map((_, i) => (
                <li
                  key={i}
                  className={
                    i < paso ? "hecha" : i === paso ? "actual" : undefined
                  }
                />
              ))}
            </ol>
          </div>

          <div className="form-cuerpo" key={paso}>
            {paso === 0 && (
              <div className="form-paso">
                {pregunta("¿Qué vendés?", { para: "f-negocio" })}
                <textarea
                  id={id("f-negocio")}
                  name="negocio"
                  rows={3}
                  maxLength={600}
                  value={r.negocio}
                  onChange={(e) => cambiar("negocio", e.target.value)}
                  placeholder="Por ejemplo: un programa de coaching para nutricionistas que vendo por llamada."
                  {...campo("negocio")}
                />
                {error("negocio")}
              </div>
            )}
            {paso === 1 && (
              <div className="form-paso">
                {pregunta(
                  "¿Cuánto facturás por mes?",
                  { grupo: "preg-rango" },
                  "Pensá en un mes normal.",
                )}
                {opciones(
                  "rango",
                  EMBUDO.rangos.map((o) => ({ valor: o.id, texto: o.texto })),
                )}
                {error("rango")}
              </div>
            )}
            {paso === 2 && (
              <div className="form-paso">
                {pregunta("¿A dónde querés llegar?", { para: "f-objetivo" })}
                <textarea
                  id={id("f-objetivo")}
                  name="objetivo"
                  rows={3}
                  maxLength={600}
                  value={r.objetivo}
                  onChange={(e) => cambiar("objetivo", e.target.value)}
                  placeholder="Por ejemplo: llegar a 10 clientes nuevos por mes sin depender de los anuncios."
                  {...campo("objetivo")}
                />
                {error("objetivo")}
              </div>
            )}
            {paso === 3 && (
              <div className="form-paso">
                {pregunta(
                  "¿Qué sentís que te está frenando?",
                  { grupo: "preg-freno" },
                  "Elegí la que más se parezca.",
                )}
                {opciones(
                  "freno",
                  EMBUDO.frenos.map((o) => ({ valor: o, texto: o })),
                )}
                {error("freno")}
              </div>
            )}
            {prueba && (
              <div className="form-paso">
                {prueba.opciones ? (
                  <>
                    {pregunta(
                      prueba.pregunta,
                      { grupo: `preg-${prueba.campo}` },
                      prueba.ayuda,
                    )}
                    {opciones(
                      prueba.campo,
                      prueba.opciones.map((o) => ({ valor: o, texto: o })),
                    )}
                  </>
                ) : (
                  <>
                    {pregunta(
                      prueba.pregunta,
                      { para: `f-${prueba.campo}` },
                      prueba.ayuda,
                    )}
                    <textarea
                      id={id(`f-${prueba.campo}`)}
                      name={prueba.campo}
                      rows={3}
                      maxLength={600}
                      value={r[prueba.campo]}
                      onChange={(e) => cambiar(prueba.campo, e.target.value)}
                      placeholder={prueba.ejemplo}
                      {...campo(prueba.campo)}
                    />
                  </>
                )}
                {error(prueba.campo)}
              </div>
            )}
            {paso === CONTACTO && (
              <fieldset className="form-paso">
                {pregunta("¿Dónde te enviamos tu Roadmap?", { leyenda: true })}
                <div className="form-datos">
                  <div className="dato">
                    <label htmlFor={id("f-nombre")}>Nombre</label>
                    <input
                      id={id("f-nombre")}
                      name="nombre"
                      type="text"
                      autoComplete="given-name"
                      enterKeyHint="next"
                      value={r.nombre}
                      onChange={(e) => cambiar("nombre", e.target.value)}
                      {...campo("nombre")}
                    />
                    {error("nombre")}
                  </div>
                  <div className="dato">
                    <label htmlFor={id("f-email")}>Email</label>
                    <input
                      id={id("f-email")}
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="off"
                      spellCheck={false}
                      enterKeyHint="next"
                      value={r.email}
                      onChange={(e) => cambiar("email", e.target.value)}
                      {...campo("email")}
                    />
                    {error("email")}
                  </div>
                  <div className="dato dato--ancho">
                    <label htmlFor={id("f-whatsapp")}>
                      WhatsApp{" "}
                      {!segmentoB && (
                        <span className="opcional">(opcional)</span>
                      )}
                    </label>
                    <input
                      id={id("f-whatsapp")}
                      name="whatsapp"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="send"
                      placeholder="+54 9 11 2345 6789"
                      value={r.whatsapp}
                      onChange={(e) => cambiar("whatsapp", e.target.value)}
                      {...campo("whatsapp")}
                    />
                    {error("whatsapp")}
                  </div>
                  <div className="dato dato--acepto dato--ancho">
                    <label className="acepto">
                      <input
                        type="checkbox"
                        name="acepto"
                        checked={r.acepto}
                        onChange={(e) => cambiar("acepto", e.target.checked)}
                        {...campo("acepto")}
                      />
                      <span>
                        Acepto que ATV use estos datos para preparar mi Roadmap
                        y contactarme sobre él.{" "}
                        <a
                          className="enlace"
                          href="/terminos/#privacidad"
                          target="_blank"
                          rel="noopener"
                        >
                          Privacidad
                        </a>
                      </span>
                    </label>
                    {error("acepto")}
                  </div>
                </div>
              </fieldset>
            )}
          </div>

          <noscript>
            <p className="form-sinjs">
              Para completar el formulario necesitás tener JavaScript activado
              en tu navegador.
            </p>
          </noscript>

          {estado === "error" && (
            <p className="form-aviso" role="alert">
              No pudimos enviar tus respuestas. Revisá tu conexión y probá de
              nuevo: no se perdió nada de lo que escribiste.
            </p>
          )}

          <div className="form-acciones">
            {paso > 0 ? (
              <button
                type="button"
                className="form-atras"
                onClick={() => ir(paso - 1)}
                aria-label="Atrás"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d="M13 8H3M7 4 3 8l4 4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="form-atras-tx">Atrás</span>
              </button>
            ) : (
              <span />
            )}
            {paso < TOTAL - 1 ? (
              <button type="submit" className="boton boton--form">
                <span className="boton-tx">Siguiente</span>
                <span className="boton-flecha">
                  <Flecha />
                </span>
              </button>
            ) : (
              <button
                type="submit"
                className="boton boton--form"
                disabled={estado === "enviando"}
                aria-busy={estado === "enviando"}
              >
                <span className="boton-tx">
                  {estado === "enviando" ? (
                    "Enviando…"
                  ) : (
                    <>
                      <span className="tx-largo">
                        Generar mi Roadmap y entregables
                      </span>
                      <span className="tx-corto">Generar mi Roadmap</span>
                    </>
                  )}
                </span>
                <span className="boton-flecha">
                  <Flecha />
                </span>
              </button>
            )}
          </div>
        </form>
      </div>
      {hoja}
    </div>
  );
}
