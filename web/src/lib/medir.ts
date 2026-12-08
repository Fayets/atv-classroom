/* Medición del embudo. No hay todavía píxeles ni Analytics instalados en el proyecto: esto deja los eventos listos
   con nombres consistentes, sin datos personales, para que el día que se conecte Google Tag Manager (o lo que se elija)
   ya lleguen solos.
   - Empuja a window.dataLayer (si existe GTM, lo toma) y emite el evento del navegador "atv:medicion".
   - NUNCA manda nombre, email, WhatsApp ni lo que la persona escribió sobre su negocio: solo pasos, opciones y segmento.
   - Los eventos de una sola vez (inicio y envío del formulario) no se repiten.
   Eventos (LANDING 03): cta_clic {ubicacion} · form_inicio · form_paso {paso} · form_envio_ok {segmento, prueba} ·
   form_envio_error {tipo} · form_abandono {paso} · iceberg_capa {capa} (solo cuando la persona la elige). */

import { rastro } from "@/lib/rastro";

type Datos = Record<string, string | number | boolean | undefined>;

/* Los mismos eventos van también a la base de Juan IA (panel → Landing), con nombres cortos y solo lo que se cuenta. */
const A_LA_BASE: Record<string, (d: Datos) => [string, Record<string, unknown>][]> = {
  cta_clic: (d) => [["cta", { ubicacion: d.ubicacion }]],
  form_inicio: () => [["form_inicio", {}], ["form_paso", { paso: 1 }]],
  form_paso: (d) => [["form_paso", { paso: d.paso }]],
  form_envio_ok: (d) => [["form_fin", { seg: d.segundos ?? 0 }]],
  form_envio_error: (d) => [["form_error", { tipo: d.tipo }]],
  iceberg_capa: (d) => [["iceberg", { capa: d.capa }]],
};
const unaVez = new Set<string>();

export function medir(evento: string, datos: Datos = {}, opciones: { unaVez?: boolean } = {}) {
  if (typeof window === "undefined") return;
  if (opciones.unaVez) { if (unaVez.has(evento)) return; unaVez.add(evento); }
  const w = window as Window & { dataLayer?: unknown[] };
  const carga = { event: `atv_${evento}`, ...datos };
  w.dataLayer?.push(carga);
  window.dispatchEvent(new CustomEvent("atv:medicion", { detail: carga }));
  for (const [e, d] of A_LA_BASE[evento]?.(datos) ?? []) rastro(e, d);
  if (process.env.NODE_ENV !== "production") console.debug("[medición]", carga);
}

/* Atribución: los UTM de la visita (Instagram, anuncios, YouTube…) se guardan en la sesión para mandarlos con el
   formulario. Si la persona navega dentro de la página, no se pierden. */
const CLAVES = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export function guardarUtm() {
  try {
    const q = new URLSearchParams(location.search);
    if (CLAVES.some((k) => q.get(k))) sessionStorage.setItem("atv-utm", JSON.stringify(Object.fromEntries(CLAVES.map((k) => [k.replace("utm_", ""), q.get(k) ?? ""]))));
  } catch { /* sin almacenamiento: no pasa nada */ }
}
export function leerUtm(): Record<string, string> {
  try { return JSON.parse(sessionStorage.getItem("atv-utm") || "{}"); } catch { return {}; }
}
