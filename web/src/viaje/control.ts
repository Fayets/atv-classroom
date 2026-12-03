/* Controlador del viaje (scroll virtual). La página no se mueve: la rueda, el trackpad, el dedo y el teclado mueven
   un progreso p (0..n-1, una unidad por estación) y de ese número sale TODO (cámara, partículas, textos).

   Reglas para que sea controlado y no una trampa:
   - Un gesto (eventos seguidos sin pausa de más de PAUSA_GESTO ms, incluida la inercia del trackpad) avanza como máximo UNA
     estación: una rueda rápida no saltea capítulos.
   - Al soltar, el viaje siempre termina en una estación (nunca a mitad de una transición): si el gesto pasó el
     umbral en una dirección, va a la siguiente/anterior; si no, vuelve. Gestos chicos de trackpad son precisos.
   - El movimiento se suaviza (amortiguado exponencial, RITMO): ir de una estación a otra tarda ~1,8 s; ir directo a un
     capítulo lejano pasa por los estados intermedios más rápido.
   - Dentro de un formulario, un panel o cualquier elemento con [data-libre] que tenga scroll propio, la rueda y el
     dedo hacen scroll normal. Ctrl+rueda (zoom) no se toca. El teclado solo actúa si el foco no está en un campo.
   - bloquear(true) congela el viaje (formulario o panel abierto) sin perder la posición. */

export type Viaje = {
  readonly n: number;
  p: number; // progreso actual (suavizado)
  objetivo: number; // adónde va
  velocidad: number; // unidades por segundo (para efectos)
  estacion: () => number; // estación actual (redondeo de p)
  ir: (i: number, instantaneo?: boolean) => void;
  siguiente: () => void;
  anterior: () => void;
  bloquear: (si: boolean) => void;
  paso: (dt: number) => void;
  alCambiar: (fn: (estacion: number) => void) => () => void;
  destruir: () => void;
};

const lim = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
// Ritmo del viaje (pedido del usuario: más lento). Más bajo = más lento. 3,4 ≈ 1 s por estación · 1,9 ≈ 1,8 s.
const RITMO = 1.9;
// Cuántos píxeles de rueda equivalen a una estación mientras se está girando (más alto = el arrastre se siente más lento)
const PX_POR_ESTACION = 900;
// Cuánto hay que girar o arrastrar para cambiar de escena (pedido del dueño, 03/12: que no salte apenas se toca la rueda).
// Rueda/trackpad: fracción de una estación (0,3 × 900 px ≈ 3 muescas de rueda; antes 0,1 = una sola muesca).
const UMBRAL_RUEDA = 0.3;
// Pausa que separa un gesto de otro y espera antes de decidir: muescas sueltas de la rueda se suman (antes 200/170 ms).
const PAUSA_GESTO = 380, ESPERA_ASENTAR = 340;
// Dedo: fracción de la pantalla arrastrada, o un tirón rápido de al menos una parte mínima (antes 12 % o 0,35 px/ms).
const UMBRAL_DEDO = 0.2, TIRON_VEL = 0.6, TIRON_MIN = 0.07;

export function crearViaje(n: number, opciones: { inicio?: number; quieto?: boolean } = {}): Viaje {
  const ultimo = n - 1;
  let bloqueado = false;
  let base = opciones.inicio ?? 0; // estación desde la que arrancó el gesto actual
  let ultimoEvento = 0;
  let temporizador = 0;
  const oyentes = new Set<(e: number) => void>();
  let estacionActual = Math.round(base);

  const v: Viaje = {
    n,
    p: base,
    objetivo: base,
    velocidad: 0,
    estacion: () => estacionActual,
    ir: (i, instantaneo = false) => {
      const d = lim(Math.round(i), 0, ultimo);
      v.objetivo = d; base = d;
      if (instantaneo || opciones.quieto) v.p = d;
    },
    siguiente: () => v.ir(Math.round(v.objetivo) + 1),
    anterior: () => v.ir(Math.round(v.objetivo) - 1),
    bloquear: (si) => { bloqueado = si; },
    paso: (dt) => {
      const antes = v.p;
      if (opciones.quieto) v.p = v.objetivo;
      else {
        const k = 1 - Math.exp(-dt * RITMO);
        v.p += (v.objetivo - v.p) * k;
        if (Math.abs(v.objetivo - v.p) < 0.0004) v.p = v.objetivo;
      }
      v.velocidad = dt > 0 ? (v.p - antes) / dt : 0;
      const e = lim(Math.round(v.p), 0, ultimo);
      if (e !== estacionActual) { estacionActual = e; oyentes.forEach((f) => f(e)); }
    },
    alCambiar: (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); },
    destruir: () => {
      removeEventListener("wheel", rueda);
      removeEventListener("touchstart", tocaInicio);
      removeEventListener("touchmove", tocaMueve);
      removeEventListener("touchend", tocaFin);
      removeEventListener("touchcancel", tocaFin);
      removeEventListener("keydown", tecla);
      clearTimeout(temporizador);
    },
  };

  // Al terminar un gesto: decidir a qué estación ir
  const asentar = () => {
    const d = v.objetivo - base;
    const destino = d > UMBRAL_RUEDA ? base + 1 : d < -UMBRAL_RUEDA ? base - 1 : base;
    v.objetivo = lim(destino, 0, ultimo);
    base = v.objetivo;
  };

  // ¿El evento ocurre dentro de algo que tiene que scrollear normal en esa dirección?
  const scrollPropio = (objetivo: EventTarget | null, dy: number) => {
    let el = objetivo instanceof Element ? objetivo : null;
    while (el && el !== document.body) {
      if (el instanceof HTMLElement && el.hasAttribute("data-libre")) {
        const puede = dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 1;
        if (puede) return true;
        if (el.hasAttribute("data-libre-total")) return true; // los diálogos nunca mueven el viaje
      }
      el = el.parentElement;
    }
    return false;
  };

  // ---- rueda y trackpad ----
  const rueda = (e: WheelEvent) => {
    if (e.ctrlKey) return; // zoom del navegador
    if (scrollPropio(e.target, e.deltaY)) return;
    e.preventDefault();
    if (bloqueado) return;
    let dy = e.deltaY;
    // sobre el carrusel de entregables, el gesto horizontal del trackpad también recorre (es el mismo viaje)
    const enCarrusel = e.target instanceof Element && !!e.target.closest("[data-carrusel]");
    if (enCarrusel && Math.abs(e.deltaX) > Math.abs(dy)) dy = e.deltaX;
    if (e.deltaMode === 1) dy *= 16; else if (e.deltaMode === 2) dy *= innerHeight;
    if (!enCarrusel && Math.abs(e.deltaX) > Math.abs(dy)) return; // gestos horizontales: nada
    const ahora = performance.now();
    if (ahora - ultimoEvento > PAUSA_GESTO) base = Math.round(v.objetivo);
    ultimoEvento = ahora;
    dy = lim(dy, -140, 140);
    v.objetivo = lim(v.objetivo + dy / PX_POR_ESTACION, Math.max(0, base - 1), Math.min(ultimo, base + 1));
    clearTimeout(temporizador);
    temporizador = window.setTimeout(asentar, ESPERA_ASENTAR);
  };

  // ---- dedo ----
  let y0 = 0, t0 = 0, yUlt = 0, x0 = 0, xUlt = 0, arrastrando = false, enCarrusel = false, horizontal: boolean | null = null, tomado = false;
  const tocaInicio = (e: TouchEvent) => {
    // adentro de una lista con scroll propio (la escena 02, las preguntas) todavía no se sabe: decide la dirección del dedo
    // en el primer movimiento. Los diálogos nunca mueven el viaje.
    if (bloqueado || e.touches.length !== 1 || (e.target instanceof Element && e.target.closest("[data-libre-total]"))) { arrastrando = false; return; }
    arrastrando = true;
    y0 = yUlt = e.touches[0].clientY; x0 = xUlt = e.touches[0].clientX; t0 = performance.now();
    enCarrusel = e.target instanceof Element && !!e.target.closest("[data-carrusel]");
    horizontal = null; tomado = false;
    base = Math.round(v.objetivo);
    clearTimeout(temporizador);
  };
  const tocaMueve = (e: TouchEvent) => {
    if (!arrastrando) return;
    const y = e.touches[0].clientY, x = e.touches[0].clientX;
    // en el carrusel, el dedo puede ir de costado (deslizar a la izquierda = siguiente entregable)
    if (horizontal === null && Math.hypot(x - x0, y - y0) > 6) horizontal = enCarrusel && Math.abs(x - x0) > Math.abs(y - y0);
    if (horizontal === null) return; // todavía no se movió lo suficiente para saber la dirección
    // si la lista puede seguir en esa dirección, scrollea ella; si ya llegó al final (o al principio), el gesto mueve el viaje
    if (!horizontal && !tomado) { if (scrollPropio(e.target, y0 - y)) { arrastrando = false; return; } tomado = true; }
    if (e.cancelable) e.preventDefault();
    yUlt = y; xUlt = x;
    const avance = horizontal ? (x0 - x) / (innerWidth * 0.7) : (y0 - y) / (innerHeight * 0.8);
    v.objetivo = lim(base + avance, Math.max(0, base - 1), Math.min(ultimo, base + 1));
  };
  const tocaFin = () => {
    if (!arrastrando) return;
    arrastrando = false;
    const dy = horizontal ? x0 - xUlt : y0 - yUlt, largo = horizontal ? innerWidth : innerHeight;
    const dt = Math.max(1, performance.now() - t0), vel = dy / dt; // px por ms
    if (Math.abs(dy) < 8) { v.objetivo = base; return; } // fue un toque, no un gesto
    if ((vel > TIRON_VEL && dy > largo * TIRON_MIN) || dy > largo * UMBRAL_DEDO) v.objetivo = Math.min(ultimo, base + 1);
    else if ((vel < -TIRON_VEL && dy < -largo * TIRON_MIN) || dy < -largo * UMBRAL_DEDO) v.objetivo = Math.max(0, base - 1);
    else v.objetivo = base;
    base = v.objetivo;
  };

  // ---- teclado ----
  const tecla = (e: KeyboardEvent) => {
    if (bloqueado || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.closest("input, textarea, select, [contenteditable], [role=dialog], [data-libre]") )) return;
    const avanzar = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey && !(t instanceof HTMLButtonElement) && !(t instanceof HTMLAnchorElement));
    const volver = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
    if (avanzar) { e.preventDefault(); v.siguiente(); }
    else if (volver) { e.preventDefault(); v.anterior(); }
    else if (e.key === "Home") { e.preventDefault(); v.ir(0); }
    else if (e.key === "End") { e.preventDefault(); v.ir(ultimo); }
  };

  addEventListener("wheel", rueda, { passive: false });
  addEventListener("touchstart", tocaInicio, { passive: true });
  addEventListener("touchmove", tocaMueve, { passive: false });
  addEventListener("touchend", tocaFin);
  addEventListener("touchcancel", tocaFin);
  addEventListener("keydown", tecla);
  return v;
}
