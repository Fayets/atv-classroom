/* Arma algo (típicamente los ScrollTrigger de una sección) recién cuando el elemento está por llegar a la pantalla,
   a una pantalla y media de distancia. Motivo: crear un ScrollTrigger mide la página (getBoundingClientRect) y eso
   obliga al navegador a armar en el momento las secciones que tenía diferidas (content-visibility), todas juntas,
   justo cuando la página está cargando. Así cada sección se mide cuando hace falta, de a una.
   Devuelve la función de limpieza (deja de esperar y deshace lo armado). */
type Limpiar = (() => void) | void;

const pendientes = new Map<Element, () => void>();
let io: IntersectionObserver | null = null;

function observador() {
  if (!io) {
    io = new IntersectionObserver((es) => es.forEach((e) => {
      // Se arma si está cerca, o si ya quedó arriba (se llegó con un salto). Un elemento sin tamaño todavía (diferido u
      // oculto en esta pantalla) NO cuenta como "ya pasado": se espera a que tenga tamaño y se acerque.
      const r = e.boundingClientRect;
      if (!e.isIntersecting && !(r.height > 0 && r.bottom < 0)) return;
      const fn = pendientes.get(e.target);
      pendientes.delete(e.target);
      io!.unobserve(e.target);
      fn?.();
    }), { rootMargin: "150% 0px 150% 0px" });
  }
  return io;
}

export function cuandoSeAcerque(el: Element | null | undefined, armar: () => Limpiar): () => void {
  if (!el) return () => {};
  let limpiar: Limpiar;
  let hecho = false;
  pendientes.set(el, () => { hecho = true; limpiar = armar(); });
  observador().observe(el);
  return () => {
    if (!hecho) { pendientes.delete(el); io?.unobserve(el); }
    if (typeof limpiar === "function") limpiar();
  };
}
