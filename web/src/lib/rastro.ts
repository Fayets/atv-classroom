/* Lo que la página le cuenta a la base de Juan IA para su panel (sección Landing): de dónde vino la persona, qué
   partes de la página vio, qué botones tocó y hasta qué pregunta del formulario llegó.
   - Anónimo: un número al azar por navegador (visitante) y otro por pestaña (sesión). NUNCA manda el nombre, el
     WhatsApp ni lo que la persona escribió: eso viaja solo con el formulario.
   - Va a `EMBUDO.evento` (la misma base que recibe el formulario), en texto plano para que el navegador no pregunte
     antes con OPTIONS, y con keepalive para que llegue aunque la persona cierre la pestaña.
   - Si falla, no pasa nada: la página sigue igual. */
import { EMBUDO } from "@/contenido/embudo";

const VISITANTE = "visitante";
const SESION = "atv-sesion";
const nuevoId = () => Math.random().toString(36).slice(2, 14).padEnd(10, "0");

let ids: { v: string; s: string } | null = null;
function identidad() {
  if (ids) return ids;
  try {
    let v = localStorage.getItem(VISITANTE);
    if (!v || !/^[a-z0-9]{8,24}$/.test(v)) {
      v = nuevoId();
      localStorage.setItem(VISITANTE, v);
      // El tablero de Planes cuenta una visita por navegador (lo de antes de este panel): se sigue mandando igual.
      void fetch(EMBUDO.visita, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ visitante: v }), keepalive: true, credentials: "omit" }).catch(() => {});
    }
    let s = sessionStorage.getItem(SESION);
    if (!s) { s = nuevoId(); sessionStorage.setItem(SESION, s); }
    ids = { v, s };
  } catch { ids = null; }
  return ids;
}

export function rastro(e: string, d: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const id = identidad();
  if (!id) return;
  void fetch(EMBUDO.evento, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ ...id, e, d }), keepalive: true, credentials: "omit" }).catch(() => {});
}

/** Al entrar: los UTM del link, la web de donde vino (solo el dominio) y si es celular, tablet o compu. Una vez por pestaña. */
export function rastrearVisita() {
  try {
    if (sessionStorage.getItem("atv-visita")) return;
    sessionStorage.setItem("atv-visita", "1");
  } catch { return; }
  const q = new URLSearchParams(location.search);
  const utm: Record<string, string | boolean> = {};
  for (const k of ["source", "medium", "campaign", "content", "term"]) { const x = q.get(`utm_${k}`); if (x) utm[k] = x.slice(0, 80); }
  if (q.get("temp")) utm.temp = (q.get("temp") ?? "").slice(0, 20);
  if (q.has("gclid")) utm.gclid = true;
  let ref = "";
  try { const r = new URL(document.referrer); if (r.host !== location.host) ref = r.host; } catch { /* sin referencia */ }
  const ancho = Math.min(screen.width, innerWidth);
  const tactil = matchMedia("(pointer: coarse)").matches;
  rastro("visita", { utm, ref, disp: ancho < 768 ? "movil" : tactil && ancho < 1200 ? "tablet" : "escritorio" });
}

/** Las partes de la página: cuándo llega a cada una y cuántos segundos la tuvo en pantalla. */
export function rastrearSecciones(): () => void {
  const partes = new Map<Element, { id: string; desde: number | null; total: number; avisado: boolean }>();
  document.querySelectorAll('section[aria-labelledby$="-titulo"]').forEach((el) => {
    const id = (el.getAttribute("aria-labelledby") ?? "").replace(/-titulo$/, "");
    partes.set(el, { id, desde: null, total: 0, avisado: false });
  });
  // El cierre queda fijo detrás de la página (siempre "en pantalla" para el navegador): cuenta solo al llegar al final.
  const cierre = { id: "cierre", desde: null as number | null, total: 0, avisado: false };
  const alFinal = () => {
    const abajo = scrollY + innerHeight >= document.documentElement.scrollHeight - 80;
    const t = performance.now();
    if (abajo && cierre.desde === null) {
      cierre.desde = t;
      if (!cierre.avisado) { cierre.avisado = true; rastro("seccion", { id: "cierre", seg: 0 }); }
    } else if (!abajo && cierre.desde !== null) {
      cierre.total += t - cierre.desde;
      cierre.desde = null;
    }
  };
  addEventListener("scroll", alFinal, { passive: true });
  const obs = new IntersectionObserver((es) => {
    const t = performance.now();
    for (const e of es) {
      const p = partes.get(e.target);
      if (!p) continue;
      if (e.isIntersecting && p.desde === null) {
        p.desde = t;
        if (!p.avisado) { p.avisado = true; rastro("seccion", { id: p.id, seg: 0 }); }
      } else if (!e.isIntersecting && p.desde !== null) {
        p.total += t - p.desde;
        p.desde = null;
      }
    }
  }, { threshold: 0.3 });
  partes.forEach((_, el) => obs.observe(el));
  // Al esconder la pestaña (o cerrarla) se mandan los segundos acumulados; la base se queda con el mayor.
  const mandar = () => {
    if (document.visibilityState !== "hidden") return;
    const t = performance.now();
    [...partes.values(), cierre].forEach((p) => {
      const seg = Math.round((p.total + (p.desde !== null ? t - p.desde : 0)) / 1000);
      if (p.avisado && seg > 0) rastro("seccion", { id: p.id, seg });
    });
  };
  document.addEventListener("visibilitychange", mandar);
  return () => { obs.disconnect(); removeEventListener("scroll", alFinal); document.removeEventListener("visibilitychange", mandar); };
}
