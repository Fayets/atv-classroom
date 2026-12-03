/* Medición del embudo. No hay todavía píxeles ni Analytics instalados en el proyecto: esto deja los eventos listos
   con nombres consistentes, sin datos personales, para que el día que se conecte Google Tag Manager (o lo que se elija)
   ya lleguen solos.
   - Empuja a window.dataLayer (si existe GTM, lo toma) y emite el evento del navegador "atv:medicion".
   - NUNCA manda nombre, email, WhatsApp ni lo que la persona escribió sobre su negocio: solo pasos, opciones y segmento.
   - Los eventos de una sola vez (inicio y envío del formulario) no se repiten.
   Eventos: cta_clic {ubicacion} · capitulo_ver {capitulo} · entregable_ver {categoria} · demo_problema {problema} ·
   demo_entregable {entregable} · form_inicio {ubicacion: "pagina" | "capa"} · form_paso {paso} · form_envio_ok {segmento, prueba} ·
   form_envio_error {tipo} · form_abandono {paso} */

type Datos = Record<string, string | number | boolean | undefined>;
const unaVez = new Set<string>();

export function medir(
  evento: string,
  datos: Datos = {},
  opciones: { unaVez?: boolean } = {},
) {
  if (typeof window === "undefined") return;
  if (opciones.unaVez) {
    if (unaVez.has(evento)) return;
    unaVez.add(evento);
  }
  const w = window as Window & { dataLayer?: unknown[] };
  const carga = { event: `atv_${evento}`, ...datos, alternativa: "b" };
  w.dataLayer?.push(carga);
  window.dispatchEvent(new CustomEvent("atv:medicion", { detail: carga }));
  if (process.env.NODE_ENV !== "production") console.debug("[medición]", carga);
}

/* Atribución: los UTM de la visita (Instagram, anuncios, YouTube…) se guardan en la sesión para mandarlos con el
   formulario. Si la persona navega dentro de la página, no se pierden. */
const CLAVES = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;
export function guardarUtm() {
  try {
    const q = new URLSearchParams(location.search);
    if (CLAVES.some((k) => q.get(k)))
      sessionStorage.setItem(
        "atv-utm",
        JSON.stringify(
          Object.fromEntries(
            CLAVES.map((k) => [k.replace("utm_", ""), q.get(k) ?? ""]),
          ),
        ),
      );
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
}
export function leerUtm(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem("atv-utm") || "{}");
  } catch {
    return {};
  }
}
