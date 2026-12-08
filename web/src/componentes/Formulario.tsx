"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { EMBUDO } from "@/contenido/embudo";
import { AVANCE, FACTURACION_B, PREGUNTAS, RENGLONES, TOTAL_PREGUNTAS, type Pregunta } from "@/contenido/formulario";
import { leerUtm, medir } from "@/lib/medir";
import { Flecha, Tilde } from "./piezas";

/* El formulario REAL de los Roadmaps (las 20 preguntas de la landing de prueba, v3 de Jeremy) con la cara de la
   LANDING 03: tarjeta embebida, una pregunta por vez, y a la derecha la hoja del Roadmap que se va completando
   (un renglón por bloque de preguntas).
   - Manda a la base de Juan AI (tablero "Planes"): ver contenido/embudo.ts y docs/planes-landing.md de atv-factory.
   - Se completa UNA vez por navegador: después de enviar queda la marca y se muestra "Ya tenemos tu formulario".
   - Lo escrito sobre el negocio se guarda en este navegador mientras se completa (podés seguir después). El nombre y
     el WhatsApp no se guardan ahí.
   - Las mismas claves de almacenamiento que la landing de prueba: quien ya lo mandó allá no lo repite acá. */

type Valor = string | string[];
type Respuestas = Record<string, Valor>;
type Contacto = { nombre: string; whatsapp: string };
type Fin = { b: boolean; fecha: string; nombre: string; whatsapp?: string; antes?: boolean };

const TOTAL = TOTAL_PREGUNTAS;
const BORRADOR = "atv-plan-prueba-v3";
const ENVIADO = "atv-plan-prueba-enviado";
const LETRAS = "ABCDEFGHIJ";

const texto = (v: Valor | undefined) => (Array.isArray(v) ? v.join(", ") : (v ?? "")).trim();
const primerNombre = (n: string) => n.trim().split(/\s+/)[0] ?? "";
const leer = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || "null") as T; } catch { return null; } };
const guardar = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const dolares = (v: string) => `US$ ${Number(v.replace(/\./g, "").replace(",", ".")).toLocaleString("es-AR")}`;

// cómo se lee cada número en la hoja
const EN_HOJA: Record<string, (v: string) => string> = {
  clientes: (v) => `${v} ${v === "1" ? "cliente" : "clientes"} este mes`,
  ventas: (v) => `${v} ${v === "1" ? "venta nueva" : "ventas nuevas"}`,
  ticket: (v) => `${dolares(v)} por venta`,
  horas: (v) => `${v} h por semana`,
  meta: (v) => `meta de ${dolares(v)} por mes`,
};

function validar(p: Pregunta, r: Respuestas, c: Contacto, acepto: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  const v = r[p.k];
  if (p.tipo === "contacto") {
    if (c.nombre.trim().length < 2) e.nombre = "Escribí tu nombre.";
    const digitos = c.whatsapp.replace(/\D/g, "").length;
    if (digitos < 8 || digitos > 15) e.whatsapp = "Escribí tu WhatsApp con el código de país, por ejemplo +54 9 11 2345 6789.";
    if (!acepto) e.acepto = "Para enviarte tu Roadmap necesitamos tu autorización.";
  } else if (p.tipo === "numero") {
    if (!/^\d+([.,]\d+)?$/.test(texto(v).replace(/\./g, ""))) e[p.k] = "Escribí un número (puede ser 0).";
  } else if (p.tipo === "varias") {
    if (!Array.isArray(v) || !v.length) e[p.k] = "Elegí al menos una opción.";
  } else if (p.tipo === "opcion") {
    if (!texto(v)) e[p.k] = "Elegí la opción más cercana.";
  } else if (texto(v).length < (p.minimo ?? 3)) {
    e[p.k] = (p.minimo ?? 0) > 60 ? "Contanos un poco más, al menos cuatro líneas: es lo que más usa Juan IA para tu Roadmap."
      : (p.minimo ?? 0) > 10 ? "Contanos un poco más: es lo que más usa Juan IA para tu Roadmap." : "Completá esta respuesta.";
  }
  return e;
}

export function Formulario() {
  const [r, setR] = useState<Respuestas>({});
  const [c, setC] = useState<Contacto>({ nombre: "", whatsapp: "" });
  const [acepto, setAcepto] = useState(false);
  const [paso, setPaso] = useState(0);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [estado, setEstado] = useState<"editando" | "enviando" | "error">("editando");
  const [fin, setFin] = useState<Fin | null>(null);
  const enviando = useRef(false);
  const empezado = useRef(false);
  const inicio = useRef(0);
  const navego = useRef(false);
  const restaurado = useRef(false);
  const pasoActual = useRef(0);
  const porPuntero = useRef(false);
  const raiz = useRef<HTMLFormElement>(null);
  const finRef = useRef<HTMLDivElement>(null);
  useEffect(() => { pasoActual.current = paso; }, [paso]);

  // al cargar: ¿ya lo mandó? si no, recuperar lo que venía escribiendo. Y contar la visita (una vez por navegador).
  useEffect(() => {
    const enviado = leer<Fin>(ENVIADO);
    const g = leer<{ r?: Respuestas; paso?: number }>(BORRADOR);
    restaurado.current = true;
    queueMicrotask(() => {
      if (enviado?.fecha) { setFin({ ...enviado, antes: true }); return; }
      if (g?.r) {
        // la landing de prueba guardaba también nombre y WhatsApp en el borrador: acá no se recuperan
        const negocio = Object.fromEntries(Object.entries(g.r).filter(([k]) => k !== "nombre" && k !== "whatsapp"));
        setR(negocio);
        setPaso(Math.max(0, Math.min(Number(g.paso) || 0, TOTAL - 1)));
      }
    });
    // la visita la cuenta lib/rastro.ts (al entrar a la página), junto con el resto de lo que mide el panel
  }, []);
  useEffect(() => {
    if (!restaurado.current || fin) return;
    guardar(BORRADOR, { r, paso });
  }, [r, paso, fin]);

  // el foco acompaña a la pregunta nueva solo después de que la persona cambia de paso (nunca al cargar)
  useEffect(() => {
    if (!navego.current) return;
    raiz.current?.querySelector<HTMLElement>(".form-preg")?.focus({ preventScroll: true });
    const caja = raiz.current?.closest(".fp")?.getBoundingClientRect();
    if (caja && caja.top < 0) raiz.current?.closest(".fp")?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [paso]);
  useEffect(() => { if (fin && !fin.antes) finRef.current?.focus({ preventScroll: true }); }, [fin]);

  // abandono: se fue con el formulario empezado y sin enviar
  useEffect(() => {
    const salir = () => { if (empezado.current && !enviando.current) medir("form_abandono", { paso: pasoActual.current + 1 }, { unaVez: true }); };
    addEventListener("pagehide", salir);
    return () => removeEventListener("pagehide", salir);
  }, []);

  const limpiarError = (k: string) => {
    if (errores[k]) setErrores((x) => ({ ...x, [k]: "" }));
    if (estado === "error") setEstado("editando");
  };
  const cambiar = (k: string, v: Valor) => { setR((x) => ({ ...x, [k]: v })); limpiarError(k); };
  const cambiarContacto = (k: keyof Contacto, v: string) => { setC((x) => ({ ...x, [k]: v })); limpiarError(k); };
  const empezar = () => { if (!empezado.current) { empezado.current = true; inicio.current = Date.now(); medir("form_inicio", {}, { unaVez: true }); } };

  const marcarErrores = (e: Record<string, string>) => {
    setErrores(e);
    window.setTimeout(() => raiz.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(), 0);
  };
  const ir = (n: number) => { navego.current = true; setErrores({}); setPaso(n); };
  const siguiente = (desde = paso, datos = r) => {
    const e = validar(PREGUNTAS[desde], datos, c, acepto);
    if (Object.keys(e).length) { marcarErrores(e); return; }
    ir(desde + 1);
    medir("form_paso", { paso: desde + 2 });
  };
  const elegir = (p: Pregunta, valor: string) => {
    empezar();
    if (p.tipo === "varias") {
      const antes = Array.isArray(r[p.k]) ? (r[p.k] as string[]) : [];
      const nuevo = antes.includes(valor) ? antes.filter((x) => x !== valor) : valor === "nada" ? ["nada"] : [...antes.filter((x) => x !== "nada"), valor];
      cambiar(p.k, nuevo);
      return;
    }
    cambiar(p.k, valor);
    // con mouse o dedo, elegir ya es responder: pasa sola (con teclado no: las flechas eligen)
    if (porPuntero.current) {
      porPuntero.current = false;
      const desde = paso;
      window.setTimeout(() => { if (pasoActual.current === desde) siguiente(desde, { ...r, [p.k]: valor }); }, 280);
    }
  };

  const enviar = async () => {
    if (enviando.current) return;
    const e = validar(PREGUNTAS[TOTAL - 1], r, c, acepto);
    if (Object.keys(e).length) { marcarErrores(e); return; }
    // por las dudas: que no falte ninguna respuesta (si falta, vuelve a esa pregunta)
    const falta = PREGUNTAS.findIndex((p) => Object.keys(validar(p, r, c, acepto)).length);
    if (falta >= 0) { ir(falta); window.setTimeout(() => marcarErrores(validar(PREGUNTAS[falta], r, c, acepto)), 0); return; }
    enviando.current = true;
    setEstado("enviando");
    const utm = leerUtm();
    const carga: Record<string, Valor> = { nombre: c.nombre.trim(), whatsapp: c.whatsapp.trim(), fuente: utm.source || EMBUDO.fuentePorDefecto };
    for (const p of PREGUNTAS) {
      if (p.tipo === "contacto") continue;
      const v = r[p.k] ?? "";
      carga[p.k] = p.k === "ticket" || p.k === "meta" ? `US$ ${texto(v)}` : Array.isArray(v) ? v : v.trim();
    }
    try {
      const corte = new AbortController();
      const t = window.setTimeout(() => corte.abort(), 15000);
      const res = await fetch(EMBUDO.endpoint, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(carga), signal: corte.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error(`http-${res.status}`);
      const listo: Fin = {
        b: FACTURACION_B.includes(texto(r.facturacion)),
        fecha: new Date().toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" }),
        nombre: primerNombre(c.nombre),
        whatsapp: c.whatsapp.trim(),
      };
      guardar(ENVIADO, { b: listo.b, fecha: listo.fecha, nombre: listo.nombre });
      try { localStorage.removeItem(BORRADOR); } catch { /* nada */ }
      setFin(listo);
      medir("form_envio_ok", { segmento: listo.b ? "B" : "A", prueba: false, segundos: inicio.current ? Math.round((Date.now() - inicio.current) / 1000) : 0 }, { unaVez: true });
    } catch (err) {
      enviando.current = false;
      setEstado("error");
      const m = err instanceof Error ? err : null;
      medir("form_envio_error", { tipo: m?.name === "AbortError" ? "tiempo" : m?.message.startsWith("http-") ? m.message : "red" });
    }
  };

  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    if (paso < TOTAL - 1) siguiente();
    else void enviar();
  };

  const campo = (k: string) => ({ "aria-invalid": errores[k] ? true : undefined, "aria-describedby": errores[k] ? `err-${k}` : undefined });
  const error = (k: string) => errores[k] ? <p className="form-error" id={`err-${k}`}>{errores[k]}</p> : null;
  const nombre = primerNombre(c.nombre);
  const enunciado = (p: Pregunta) => (p.saludo && nombre ? `Hola ${nombre}, ${p.texto}` : p.saludo ? p.texto[0].toUpperCase() + p.texto.slice(1) : p.texto);
  const pregunta = (p: Pregunta, como: { para?: string; grupo?: string; leyenda?: boolean }): ReactNode => {
    const n = <span className="form-n" aria-hidden="true">{paso + 1}<Flecha /></span>;
    return (
      <>
        {como.para ? <label className="form-preg" htmlFor={como.para} tabIndex={-1}>{n}{enunciado(p)}</label>
          : como.leyenda ? <legend className="form-preg" tabIndex={-1}>{n}{enunciado(p)}</legend>
          : <p className="form-preg" id={como.grupo} tabIndex={-1}>{n}{enunciado(p)}</p>}
        {p.ayuda && <p className="form-ayuda">{p.ayuda}</p>}
      </>
    );
  };
  // las letras (A, B, C…) también eligen cuando el foco está en las opciones
  const porLetra = (p: Pregunta) => (ev: KeyboardEvent) => {
    porPuntero.current = false;
    const lista = p.opciones ?? [];
    const i = LETRAS.indexOf(ev.key.toUpperCase());
    if (ev.key.length === 1 && i >= 0 && i < lista.length && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); elegir(p, lista[i].valor); }
  };
  const opciones = (p: Pregunta) => {
    const varias = p.tipo === "varias";
    const v = r[p.k];
    return (
      <div className={`opciones${(p.opciones?.length ?? 0) > 6 ? " opciones--muchas" : ""}`} role={varias ? "group" : "radiogroup"} aria-labelledby={`preg-${p.k}`} tabIndex={-1} {...campo(p.k)}
        onPointerDown={() => { porPuntero.current = true; }} onKeyDown={porLetra(p)}>
        {(p.opciones ?? []).map((o, i) => (
          <label key={o.valor} className="opcion">
            <input type={varias ? "checkbox" : "radio"} name={p.k} value={o.valor} checked={varias ? Array.isArray(v) && v.includes(o.valor) : v === o.valor} onChange={() => elegir(p, o.valor)} />
            <span className="opcion-letra" aria-hidden="true">{LETRAS[i]}</span>
            <span className="opcion-tx">{o.texto}</span>
            <span className="opcion-tilde" aria-hidden="true"><Tilde /></span>
          </label>
        ))}
      </div>
    );
  };
  const entrada = (p: Pregunta) => {
    const v = texto(r[p.k]);
    if (p.tipo === "largo") return <textarea id={`f-${p.k}`} name={p.k} rows={(p.minimo ?? 0) > 60 ? 5 : 3} maxLength={2000} value={(r[p.k] as string) ?? ""} onChange={(e) => cambiar(p.k, e.target.value)} placeholder={p.ejemplo} {...campo(p.k)} />;
    if (p.tipo === "texto") return <div className="dato dato--suelto"><input id={`f-${p.k}`} name={p.k} type="text" maxLength={300} value={(r[p.k] as string) ?? ""} onChange={(e) => cambiar(p.k, e.target.value)} placeholder={p.ejemplo} enterKeyHint="next" {...campo(p.k)} /></div>;
    if (p.tipo === "numero") return <div className="dato dato--suelto dato--numero"><input id={`f-${p.k}`} name={p.k} type="text" inputMode="decimal" maxLength={12} value={v} onChange={(e) => cambiar(p.k, e.target.value.replace(/[^\d.,]/g, ""))} placeholder="0" enterKeyHint="next" {...campo(p.k)} /></div>;
    return opciones(p);
  };

  // ---- la hoja: el Roadmap que se va escribiendo, un renglón por bloque ----
  const valorDe = (p: Pregunta) => {
    const v = texto(r[p.k]);
    if (!v) return "";
    if (p.tipo === "opcion") return p.opciones?.find((o) => o.valor === v)?.texto ?? v;
    if (p.tipo === "varias") return (r[p.k] as string[]).map((x) => p.opciones?.find((o) => o.valor === x)?.texto ?? x).join(", ");
    return EN_HOJA[p.k]?.(v) ?? v;
  };
  const nom = c.nombre.trim(), wa = c.whatsapp.trim();
  const listas = RENGLONES.map((_, g) => PREGUNTAS.filter((p) => p.grupo === g).every((p) => !Object.keys(validar(p, r, c, true)).length));
  const valores: ReactNode[] = RENGLONES.map((_, g) =>
    g === 1 ? (nom || wa ? <>{nom}{nom && wa ? <br /> : null}{wa && <i>{wa}</i>}</> : "")
      : PREGUNTAS.filter((p) => p.grupo === g).map(valorDe).filter(Boolean).slice(0, 3).join(" · "));
  const hechas = PREGUNTAS.filter((p) => !Object.keys(validar(p, r, c, true)).length).length;
  const grupoActual = PREGUNTAS[paso].grupo;
  const primeraDe = (g: number) => PREGUNTAS.findIndex((p) => p.grupo === g);

  const hoja = (
    <aside className="fp-hoja" aria-label="Tu Roadmap, con lo que vas respondiendo">
      <div className="fp-hoja-cab">
        <span className="fp-hoja-marca"><img src="/logo/juan-ia.svg" alt="" width="20" height="20" />Juan IA</span>
        <span className="fp-hoja-estado" aria-live="polite">{fin ? "Recibido" : estado === "enviando" ? "Enviando…" : `${AVANCE[hechas]}% listo`}</span>
      </div>
      <p className="fp-hoja-titulo">{(fin?.nombre || nombre) ? `El Roadmap de ${fin?.nombre || nombre}` : "El Roadmap de tu negocio"}</p>
      <ol className="fp-renglones">
        {RENGLONES.map((rotulo, g) => {
          const v = fin?.antes ? "" : valores[g];
          const lleno = !!fin || (!!v && listas[g]);
          const clase = `fp-renglon${v || fin ? " lleno" : ""}${!fin && g === grupoActual ? " actual" : ""}`;
          const contenido = (
            <>
              <span className="fp-renglon-n" aria-hidden="true">{lleno ? <Tilde /> : String(g + 1).padStart(2, "0")}</span>
              <span className="fp-renglon-tx"><span className="fp-renglon-r">{rotulo}</span><span className="fp-renglon-v">{v}</span></span>
            </>
          );
          return (
            <li key={rotulo} className={clase}>
              {!fin && primeraDe(g) < paso && g !== grupoActual ? (
                <button type="button" onClick={() => ir(primeraDe(g))} aria-label={`Cambiar: ${rotulo.toLowerCase()}`}>
                  {contenido}<span className="fp-cambiar" aria-hidden="true">Cambiar</span>
                </button>
              ) : <div>{contenido}</div>}
            </li>
          );
        })}
      </ol>
      <p className="fp-hoja-pie">{fin ? <>Recibido el {fin.fecha}</> : "Con esto, Juan IA analiza tu situación y arma tu Roadmap y tus entregables."}</p>
    </aside>
  );

  if (fin) {
    const m = fin.antes ? EMBUDO.mensajes.antes : fin.b ? EMBUDO.mensajes.B : EMBUDO.mensajes.A;
    const poner = (t: string) => t
      .replace("{nombre}", fin.antes ? (fin.nombre ? `, ${fin.nombre}` : "") : fin.nombre)
      .replace("{whatsapp}", fin.whatsapp ?? "tu número")
      .replace("{fecha}", fin.fecha);
    return (
      <div className="fp fp--fin">
        <div className="fp-charla">
          <div className="form-fin" ref={finRef} tabIndex={-1} role="status">
            <span className="form-fin-sello" aria-hidden="true"><Tilde /></span>
            <p className="form-fin-titulo">{poner(m.titulo)}</p>
            <p className="form-fin-texto">{poner(m.texto)}</p>
            <p className="form-fin-texto tenue">{EMBUDO.mensajes.mientras}</p>
          </div>
        </div>
        {hoja}
      </div>
    );
  }

  const p = PREGUNTAS[paso];
  return (
    <div className="fp">
      <div className="fp-charla">
        <form ref={raiz} className="form" noValidate onSubmit={alEnviar} onFocusCapture={empezar} aria-label="Armemos tu Roadmap">
          <div className="form-progreso">
            {/* porcentaje en vez de "Paso 1 de N": sube rápido al principio (ver AVANCE en formulario.ts) */}
            <p><b>{AVANCE[paso]}%</b> completado</p>
            <span className="form-linea" aria-hidden="true"><i style={{ transform: `scaleX(${AVANCE[paso] / 100})` }} /></span>
          </div>

          {paso === 0 && (
            <div className="form-intro">
              <p><b>Antes de empezar.</b> Este Roadmap lo arma una IA con TUS números. Si inflás un número, el Roadmap te va a decir qué hacer para un negocio que no es el tuyo, y te va a quedar inútil. Contestá con la verdad aunque duela: nadie de mi equipo te va a juzgar, pero si nos mentís, el Roadmap no sirve y te lo vamos a hacer de nuevo.</p>
              <p className="tenue">La calidad de tus respuestas define la calidad de tu Roadmap, y el formulario se completa una sola vez.</p>
            </div>
          )}

          <div className="form-cuerpo" key={paso}>
            {p.tipo === "contacto" ? (
              <fieldset className="form-paso">
                {pregunta(p, { leyenda: true })}
                <div className="form-datos">
                  <div className="dato">
                    <label htmlFor="f-nombre">Nombre</label>
                    <input id="f-nombre" name="nombre" type="text" autoComplete="given-name" enterKeyHint="next" value={c.nombre} onChange={(e) => cambiarContacto("nombre", e.target.value)} {...campo("nombre")} />
                    {error("nombre")}
                  </div>
                  <div className="dato">
                    <label htmlFor="f-whatsapp">WhatsApp con código de país</label>
                    <input id="f-whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" placeholder="+54 9 11 2345 6789" value={c.whatsapp} onChange={(e) => cambiarContacto("whatsapp", e.target.value)} {...campo("whatsapp")} />
                    {error("whatsapp")}
                  </div>
                  <div className="dato dato--ancho">
                    <label className="acepto">
                      <input type="checkbox" name="acepto" checked={acepto} onChange={(e) => { setAcepto(e.target.checked); limpiarError("acepto"); }} {...campo("acepto")} />
                      <span>Acepto que ATV use estos datos para preparar mi Roadmap y contactarme sobre él. <a className="enlace" href="/terminos/#privacidad" target="_blank" rel="noopener">Privacidad</a></span>
                    </label>
                    {error("acepto")}
                  </div>
                </div>
              </fieldset>
            ) : (
              <div className="form-paso">
                {pregunta(p, p.tipo === "opcion" || p.tipo === "varias" ? { grupo: `preg-${p.k}` } : { para: `f-${p.k}` })}
                {entrada(p)}
                {error(p.k)}
              </div>
            )}
          </div>

          <noscript><p className="form-error">Para completar el formulario necesitás tener JavaScript activado en tu navegador.</p></noscript>

          {estado === "error" && (
            <p className="form-aviso" role="alert">No pudimos enviar tus respuestas. Revisá tu conexión y probá de nuevo: no se perdió nada de lo que escribiste.</p>
          )}

          <div className="form-acciones">
            {paso > 0 ? (
              <button type="button" className="form-atras" onClick={() => ir(paso - 1)}>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Atrás
              </button>
            ) : <span />}
            {paso < TOTAL - 1 ? (
              <button type="submit" className="boton boton--form">
                <span className="boton-tx">Siguiente</span><span className="boton-flecha"><Flecha /></span>
              </button>
            ) : (
              <button type="submit" className="boton boton--form" disabled={estado === "enviando"} aria-busy={estado === "enviando"}>
                <span className="boton-tx">
                  {estado === "enviando" ? "Enviando…" : <><span className="tx-largo">Generar mi Roadmap y entregables</span><span className="tx-corto">Generar mi Roadmap</span></>}
                </span>
                <span className="boton-flecha"><Flecha /></span>
              </button>
            )}
          </div>
          {paso === TOTAL - 1 && <p className="form-nota">Juan IA analiza tu situación y desarrolla los próximos pasos para tu negocio.</p>}
        </form>
      </div>
      {hoja}
    </div>
  );
}
