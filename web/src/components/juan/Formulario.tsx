"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { EMBUDO, segmentoDe, type Segmento } from "@/contenido/embudo";
import { leerUtm, medir } from "./medir";
import { Flecha, MarcaJ } from "./piezas";

/* El formulario: el comienzo de una conversación con Juan IA. Una pregunta por vez, con progreso, "Atrás" sin perder
   nada y validación en español. Funciona sin la escena 3D (es HTML puro).
   - Al costado, la hoja del cuaderno de Juan IA se va escribiendo con cada respuesta (es el plan que se está armando);
     tocar una respuesta ya dada vuelve a esa pregunta. En el celular, la hoja queda como una franja arriba.
   - Guarda en la sesión del navegador solo las respuestas del negocio (no nombre, email ni WhatsApp), para no perder
     lo escrito si se recarga la página.
   - Sin servicio configurado (NEXT_PUBLIC_PLAN_ENDPOINT vacío) se puede recorrer la presentación, pero NO se envía:
     hay aviso visible antes del envío y resultado de prueba explícito. No se registra una conversión de backend.
   - Un solo envío a la vez; si falla, avisa y conserva todo para reintentar.
   - WhatsApp: obligatorio para el segmento B (el equipo sigue por ahí); opcional para el A. */

type Respuestas = {
  negocio: string;
  rango: string;
  objetivo: string;
  freno: string;
  nombre: string;
  email: string;
  whatsapp: string;
  acepto: boolean;
};
type Campo = keyof Respuestas;
const VACIO: Respuestas = {
  negocio: "",
  rango: "",
  objetivo: "",
  freno: "",
  nombre: "",
  email: "",
  whatsapp: "",
  acepto: false,
};
const TOTAL = 5;
const CLAVE = "atv-plan-v1";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// los renglones de la hoja: uno por pregunta, en el mismo orden
const RENGLONES = [
  "Lo que vendés",
  "Lo que facturás hoy",
  "A dónde querés llegar",
  "Lo que te frena",
  "Te lo enviamos a",
];

function validar(paso: number, r: Respuestas): Partial<Record<Campo, string>> {
  const e: Partial<Record<Campo, string>> = {};
  if (paso === 0 && r.negocio.trim().length < 3)
    e.negocio = "Contame en pocas palabras qué vendés.";
  if (paso === 1 && !r.rango)
    e.rango = "Elegí el rango más cercano a tu facturación de un mes normal.";
  if (paso === 2 && r.objetivo.trim().length < 3)
    e.objetivo =
      "Contame cuál es tu próximo objetivo, aunque sea en una frase.";
  if (paso === 3 && !r.freno)
    e.freno = "Elegí la opción que más se parezca a lo que te pasa.";
  if (paso === 4) {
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

export function Formulario({ alCerrar }: { alCerrar?: () => void }) {
  const [r, setR] = useState<Respuestas>(VACIO);
  const [paso, setPaso] = useState(0);
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const [estado, setEstado] = useState<
    "editando" | "enviando" | "ok" | "error"
  >("editando");
  const [resultado, setResultado] = useState<{
    segmento: Segmento;
    prueba: boolean;
    planUrl?: string;
    fecha: string;
  } | null>(null);
  const enviando = useRef(false);
  const empezado = useRef(false);
  const navego = useRef(false); // el foco se mueve solo después de que la persona cambia de paso (nunca al cargar)
  const [restaurado, setRestaurado] = useState(false);
  const pasoActual = useRef(0);
  const porPuntero = useRef(false);
  const raiz = useRef<HTMLFormElement>(null);
  const finRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    pasoActual.current = paso;
  }, [paso]);

  // recuperar lo que se escribió en esta sesión (después de hidratar, para no romper el HTML del servidor)
  useEffect(() => {
    let g: { r?: Partial<Respuestas>; paso?: number } | null = null;
    try {
      g = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
    } catch {
      /* sin almacenamiento */
    }
    const guardado = g;
    queueMicrotask(() => {
      if (guardado?.r) {
        setR((v) => ({
          ...v,
          ...guardado.r,
          nombre: "",
          email: "",
          whatsapp: "",
          acepto: false,
        }));
        setPaso(Math.max(0, Math.min(Number(guardado.paso) || 0, TOTAL - 1)));
      }
      setRestaurado(true);
    });
  }, []);
  useEffect(() => {
    if (!restaurado || estado === "ok") return;
    try {
      sessionStorage.setItem(
        CLAVE,
        JSON.stringify({
          r: {
            negocio: r.negocio,
            rango: r.rango,
            objetivo: r.objetivo,
            freno: r.freno,
          },
          paso,
        }),
      );
    } catch {
      /* nada */
    }
  }, [r, paso, estado, restaurado]);

  // el foco acompaña a la pregunta nueva (para teclado y lectores de pantalla)
  useEffect(() => {
    if (!navego.current) return;
    raiz.current
      ?.querySelector<HTMLElement>(".form-preg")
      ?.focus({ preventScroll: true });
    raiz.current?.closest<HTMLElement>("[data-libre]")?.scrollTo({ top: 0 });
  }, [paso]);
  useEffect(() => {
    if (estado === "ok") finRef.current?.focus({ preventScroll: true });
  }, [estado]);

  // al abrirse (el formulario vive en una capa que se monta al abrir), el foco va a la pregunta actual
  useEffect(() => {
    const t = window.setTimeout(
      () =>
        raiz.current
          ?.querySelector<HTMLElement>(".form-preg")
          ?.focus({ preventScroll: true }),
      60,
    );
    // abandono: se fue con el formulario empezado y sin enviar
    const salir = () => {
      if (empezado.current && !enviando.current)
        medir(
          "form_abandono",
          { paso: pasoActual.current + 1 },
          { unaVez: true },
        );
    };
    addEventListener("pagehide", salir);
    return () => {
      clearTimeout(t);
      removeEventListener("pagehide", salir);
    };
  }, []);

  const cambiar = <K extends Campo>(k: K, v: Respuestas[K]) => {
    setR((x) => ({ ...x, [k]: v }));
    if (errores[k]) setErrores((x) => ({ ...x, [k]: undefined }));
    if (estado === "error") setEstado("editando");
  };
  const empezar = () => {
    if (!empezado.current) {
      empezado.current = true;
      medir("form_inicio", {}, { unaVez: true });
    }
  };

  const ir = (n: number) => {
    navego.current = true;
    setErrores({});
    setPaso(n);
  };
  const siguiente = (desde = paso, datos = r) => {
    const e = validar(desde, datos);
    if (Object.keys(e).length) {
      setErrores(e);
      raiz.current
        ?.querySelector<HTMLElement>("[aria-invalid='true']")
        ?.focus();
      return;
    }
    ir(desde + 1);
    medir("form_paso", { paso: desde + 2 });
  };
  const elegirOpcion = (k: "rango" | "freno", v: string) => {
    cambiar(k, v);
    empezar();
    // con el mouse o el dedo, elegir ya es responder: pasa sola a la siguiente (con teclado, no: las flechas eligen)
    if (porPuntero.current) {
      porPuntero.current = false;
      const desde = paso;
      window.setTimeout(() => {
        if (pasoActual.current === desde) siguiente(desde, { ...r, [k]: v });
      }, 260);
    }
  };

  const enviar = async () => {
    if (enviando.current) return;
    const e = validar(4, r);
    if (Object.keys(e).length) {
      setErrores(e);
      raiz.current
        ?.querySelector<HTMLElement>("[aria-invalid='true']")
        ?.focus();
      return;
    }
    const segmento = segmentoDe(r.rango);
    if (!segmento) {
      ir(1);
      return;
    }
    enviando.current = true;
    setEstado("enviando");
    const carga = {
      origen: "landing-juan-ia",
      version: 1,
      negocio: r.negocio.trim(),
      facturacion: { rango: r.rango, segmento },
      objetivo: r.objetivo.trim(),
      freno: r.freno,
      nombre: r.nombre.trim(),
      email: r.email.trim(),
      whatsapp: r.whatsapp.trim(),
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
      if (!EMBUDO.endpoint) {
        // sin servicio conectado: se ve igual que un envío real, pero no sale nada del navegador
        await new Promise((ok) => setTimeout(ok, 900));
        console.warn(
          "[ATV] Formulario sin servicio conectado (NEXT_PUBLIC_PLAN_ENDPOINT vacío): las respuestas NO se enviaron. Conectar el servicio antes de publicar.",
        );
        setResultado({ segmento, prueba: true, fecha });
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
        let datos: { planUrl?: unknown } = {};
        try {
          datos = await res.json();
        } catch {
          /* respuesta sin cuerpo: alcanza con el 2xx */
        }
        const planUrl =
          typeof datos.planUrl === "string" && /^https:\/\//.test(datos.planUrl)
            ? datos.planUrl
            : undefined;
        setResultado({ segmento, prueba: false, planUrl, fecha });
      }
      try {
        sessionStorage.removeItem(CLAVE);
      } catch {
        /* nada */
      }
      setEstado("ok");
      medir(
        EMBUDO.endpoint ? "form_envio_ok" : "form_envio_prueba",
        { segmento, prueba: !EMBUDO.endpoint },
        { unaVez: true },
      );
    } catch (err) {
      enviando.current = false;
      setEstado("error");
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
    if (paso < TOTAL - 1)
      siguiente(); // Enter en un campo de una línea = "Siguiente"
    else void enviar();
  };

  const campo = (k: Campo) => ({
    "aria-invalid": errores[k] ? true : undefined,
    "aria-describedby": errores[k] ? `err-${k}` : undefined,
  });
  const error = (k: Campo) =>
    errores[k] ? (
      <p className="form-error" id={`err-${k}`}>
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
        <label className="form-preg" htmlFor={como.para} tabIndex={-1}>
          {texto}
        </label>
      ) : como.leyenda ? (
        <legend className="form-preg" tabIndex={-1}>
          {texto}
        </legend>
      ) : (
        <p className="form-preg" id={como.grupo} tabIndex={-1}>
          {texto}
        </p>
      )}
      {ayuda && <p className="form-ayuda">{ayuda}</p>}
    </>
  );
  const opciones = (
    k: "rango" | "freno",
    lista: { valor: string; texto: string }[],
  ) => (
    <div
      className={`opciones opciones--${k}`}
      role="radiogroup"
      aria-labelledby={`preg-${k}`}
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

  // ---- la hoja: el plan que se va escribiendo ----
  const nom = r.nombre.trim(),
    mail = r.email.trim();
  const valores: ReactNode[] = [
    r.negocio.trim(),
    EMBUDO.rangos.find((x) => x.id === r.rango)?.texto ?? "",
    r.objetivo.trim(),
    r.freno,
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
    nom.length >= 2 && EMAIL.test(mail),
  ];
  const hechas = listas.filter(Boolean).length;
  const hoja = (
    <aside
      className="fp-mesa"
      aria-label="Tu Roadmap, con lo que vas respondiendo"
    >
      <div className={`fp-hoja${fin ? " fp-hoja--fin" : ""}`}>
        <div className="fp-hoja-cab">
          <span className="fp-hoja-marca">
            <MarcaJ />
            Juan IA
          </span>
          <span className="fp-hoja-estado">
            {fin
              ? fin.prueba
                ? "Vista de prueba"
                : "Recibido"
              : estado === "enviando"
                ? "Enviando…"
                : `${hechas} de ${TOTAL} respuestas`}
          </span>
        </div>
        <p className="fp-hoja-titulo">
          {nombre ? `El Roadmap de ${nombre}` : "El Roadmap de tu negocio"}
        </p>
        <ol className="fp-renglones">
          {RENGLONES.map((rotulo, i) => {
            const v = valores[i];
            const clase = `fp-renglon${v ? " lleno" : ""}${!fin && i === paso ? " actual" : ""}`;
            const contenido = (
              <>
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
        {fin ? (
          <div className="fp-sello" aria-hidden="true">
            <b>{fin.prueba ? "Prueba" : "Recibido"}</b>
            <span>{fin.fecha}</span>
          </div>
        ) : null}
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
      <div className="fp fp--fin">
        <div className="fp-charla">
          <header className="fp-cab">
            <MarcaJ />
            <span className="fp-cab-tx" />
            {cerrar}
          </header>
          <div className="form form--fin" id="formulario">
            <div className="form-fin" ref={finRef} tabIndex={-1} role="status">
              <p id="form-titulo" className="form-fin-titulo">
                {fin.prueba ? `Prueba completada, ${nombre}.` : poner(m.titulo)}
              </p>
              <p className="form-fin-texto">
                {fin.prueba
                  ? "Tus respuestas no se enviaron. El envío de esta vista de presentación todavía no está conectado."
                  : poner(m.texto)}
              </p>
              <p className="form-fin-texto tenue">
                {fin.prueba
                  ? "Podés seguir recorriendo cómo trabaja Juan IA."
                  : m.mientras}
              </p>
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
    <div className="fp">
      <div className="fp-charla">
        <header className="fp-cab">
          <MarcaJ />
          <div className="fp-cab-tx">
            <p id="form-titulo" className="form-titulo">
              Armemos tu Roadmap
            </p>
          </div>
          {cerrar}
        </header>

        <form
          ref={raiz}
          className="form"
          id="formulario"
          noValidate
          onSubmit={alEnviar}
          onFocusCapture={empezar}
          aria-labelledby="form-titulo"
        >
          <div className="form-progreso">
            <p>
              Paso <b>{paso + 1}</b> de {TOTAL}
            </p>
            <span className="form-linea" aria-hidden="true">
              <i style={{ transform: `scaleX(${(paso + 1) / TOTAL})` }} />
            </span>
          </div>

          <div className="form-cuerpo" key={paso}>
            {paso === 0 && (
              <div className="form-paso">
                {pregunta("¿Qué vendés?", { para: "f-negocio" })}
                <textarea
                  id="f-negocio"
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
                  id="f-objetivo"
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
            {paso === 4 && (
              <fieldset className="form-paso">
                {pregunta("¿Dónde te enviamos tu Roadmap?", { leyenda: true })}
                <div className="form-datos">
                  <div className="dato">
                    <label htmlFor="f-nombre">Nombre</label>
                    <input
                      id="f-nombre"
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
                    <label htmlFor="f-email">Email</label>
                    <input
                      id="f-email"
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
                    <label htmlFor="f-whatsapp">
                      WhatsApp{" "}
                      {!segmentoB && (
                        <span className="opcional">(opcional)</span>
                      )}
                    </label>
                    <input
                      id="f-whatsapp"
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

          {paso === 4 && !EMBUDO.endpoint && (
            <p className="form-modo-prueba" role="note">
              Vista de presentación: el envío todavía no está habilitado.
            </p>
          )}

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
