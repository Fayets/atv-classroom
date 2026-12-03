"use client";

import { useState, type FormEvent } from "react";
import { useLanzamiento } from "@/components/movimiento/Lanzamiento";
import { Titular, Flecha, Sello, Mano } from "@/components/ui/piezas";
import { LANZ } from "@/contenido/lanzamiento";

/* FINAL. El cierre del relato: la frase grande y el pase de entrada. El formulario manda lo mismo que en la landing
   anterior ({nombre, instagram, whatsapp, tanda, etapa}) a LANZ.enviarA; si no se pudo guardar, avisa y no muestra
   la confirmación (nadie se va creyendo que está anotado sin estarlo). */
export function Final() {
  const { etapa, tx } = useLanzamiento();
  const [errores, setErrores] = useState<Record<string, boolean>>({});
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    const datos = Object.fromEntries(new FormData(f)) as Record<string, string>;
    const mal: Record<string, boolean> = {};
    for (const k of ["nombre", "instagram", "whatsapp"]) if ((datos[k] ?? "").trim().length <= 1) mal[k] = true;
    setErrores(mal);
    if (Object.keys(mal).length) { (f.querySelector(`[name="${Object.keys(mal)[0]}"]`) as HTMLInputElement)?.focus(); return; }
    const cuerpo = { ...datos, etapa, tanda: tx.tanda };
    if (LANZ.enviarA) {
      setEnviando(true); setAviso("");
      let r: Response | null = null;
      try { r = await fetch(LANZ.enviarA, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) }); } catch { r = null; }
      setEnviando(false);
      if (!r || !r.ok) {
        setAviso(r && r.status === 400 ? "Revisá los datos: nombre, Instagram y WhatsApp." : "No se pudo enviar. Revisá tu conexión y probá de nuevo.");
        return;
      }
    }
    setListo(true);
  };

  return (
    <section className="final oscura" id="final" aria-labelledby="final-titulo">
      <div className="env">
        <div className="final-arriba rotulo"><span>Primera tanda · ATV Leverage</span><span>{tx.finTanda}</span></div>
        <Titular id="final-titulo" className="d1 final-titulo" lineas={["Tu negocio no necesita", "más horas tuyas.", <em key="e">Necesita un equipo.</em>]} />
        <div className="final-grilla">
          <div className="final-texto">
            <p className="lead" data-r="sube">{tx.finLead}</p>
            <ul className="fin-lista" data-r="sube">
              <li>17 agentes en 4 áreas</li><li>+60 funciones</li><li>+100 herramientas</li><li>El método de ATV adentro</li><li>Instalación con el equipo de ATV</li>
            </ul>
            <Mano trazo="nada" className="final-mano">entran pocos por vez. por eso conviene reservar hoy.</Mano>
          </div>

          <div className={`pase ${listo ? "listo" : ""}`} data-r="sube">
            <div className="pase-cuerpo">
              {!listo ? (
                <form className="espera" onSubmit={enviar} noValidate>
                  <span className="rotulo">{etapa === "espera" ? "Tanda de enero" : "Primera tanda"} · tus datos</span>
                  {[
                    ["nombre", "Nombre", "Tu nombre", "name", "text"],
                    ["instagram", "Instagram", "@tucuenta", "off", "text"],
                    ["whatsapp", "WhatsApp", "+54 9 …", "tel", "tel"],
                  ].map(([n, l, ph, ac, t]) => (
                    <label key={n} className={errores[n] ? "err" : ""}>
                      <span>{l}</span>
                      <input name={n} type={t} required placeholder={ph} autoComplete={ac} autoCapitalize={n === "instagram" ? "off" : undefined} aria-invalid={errores[n] || undefined} />
                    </label>
                  ))}
                  <button className="boton rojo" type="submit" disabled={enviando}>
                    <span>{enviando ? "Enviando…" : tx.finBtn}</span>
                    <span className="flecha"><Flecha /></span>
                  </button>
                  {aviso && <p className="espera-error" role="alert">{aviso}</p>}
                </form>
              ) : (
                <div className="espera-ok" role="status">
                  <Sello uid="sello-final" className="ok-sello" />
                  <span className="rotulo">{tx.okLabel}</span>
                  <b>{tx.okTanda}</b>
                  <p>{tx.okTx}</p>
                </div>
              )}
            </div>
            <div className="pase-talon" aria-hidden="true">
              <span className="rotulo">Tanda</span>
              <b>{etapa === "espera" ? "2" : "1"}</b>
              <span className="rotulo">{etapa === "espera" ? "Enero" : "Diciembre"}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
