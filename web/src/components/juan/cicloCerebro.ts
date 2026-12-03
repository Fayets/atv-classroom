/* Control único del ciclo y del dibujo. Conserva el mapeo y los efectos del hover original:
   marca propia → región 0, formación → región 2, clientes → región 1.
   La misma actualización cambia la fuente activa y el objetivo de las partículas. */
const REGIONES = [0, 2, 1] as const;
const DURACION = 3600;
const PAUSA_MANUAL = 8000;
const TRANSICION = 450;

export function crearCicloCerebro(
  canvas: HTMLCanvasElement,
  figura: HTMLElement,
  publicar: (indice: number) => void,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { elegir: () => {}, destruir: () => {} };
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  const conexion = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  const quieto = () => mq.matches || !!conexion?.saveData;
  let destruido = false,
    listo = false,
    visible = false;
  let frame = 0,
    idle = 0,
    ultimoPintado = 0,
    cuadros = 0;
  let indice = 0,
    transcurrido = 0,
    manual = false,
    fase = 0,
    transicion = TRANSICION;
  let pesos = [1, 0, 0],
    desde = [...pesos];
  let forma: Float32Array, regiones: Float32Array, capas: Float32Array;
  let n = 0,
    ancho = 0,
    alto = 0;

  const activar = (siguiente: number, porPersona = false) => {
    if (siguiente !== indice) {
      desde = [...pesos];
      transicion = 0;
    }
    indice = siguiente;
    transcurrido = 0;
    manual = porPersona;
    if (listo) publicar(indice);
  };
  const pintar = (dt: number) => {
    const region = REGIONES[indice];
    transicion = Math.min(TRANSICION, transicion + dt);
    const t = transicion / TRANSICION;
    const suave = t * t * (3 - 2 * t);
    pesos = pesos.map((_, i) =>
      quieto()
        ? Number(i === region)
        : desde[i] + (Number(i === region) - desde[i]) * suave,
    );
    const yaw = 0.94 + (quieto() ? 0 : Math.sin(fase / 12000) * 0.12);
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(0.12),
      sp = Math.sin(0.12);
    const escala = Math.min(ancho / 2.9, alto / 2.35);
    const caminos = Array.from({ length: 9 }, () => new Path2D());
    ctx.clearRect(0, 0, ancho, alto);
    // Un solo recorrido de las partículas. El color y tamaño final son los del efecto anterior.
    for (let i = 0; i < n; i++) {
      const reg = regiones[i];
      const z = -forma[i * 3] * sy + forma[i * 3 + 2] * cy;
      const nivel = capas[i] ? 0 : z < -0.25 ? 1 : 2;
      const x =
        ancho * 0.5 + (forma[i * 3] * cy + forma[i * 3 + 2] * sy) * escala;
      const y = alto * 0.47 - (forma[i * 3 + 1] * cp - z * sp) * escala;
      const base = 0.55 + (z + 1.4) * 0.16;
      const radio = base + (0.95 - base) * pesos[reg];
      const camino = caminos[reg * 3 + nivel];
      camino.moveTo(x + radio, y);
      camino.arc(x, y, radio, 0, Math.PI * 2);
    }
    const alfas = [0.23, 0.43, 0.66];
    for (let reg = 0; reg < 3; reg++)
      for (let nivel = 0; nivel < 3; nivel++) {
        const peso = pesos[reg];
        ctx.fillStyle = `rgba(${36 + 156 * peso},${35 + 22 * peso},${33 + 10 * peso},${alfas[nivel] + (0.8 - alfas[nivel]) * peso})`;
        ctx.fill(caminos[reg * 3 + nivel]);
      }
    canvas.classList.add("cerebro-listo");
    canvas.dataset.region = String(region);
    canvas.dataset.cuadros = String(++cuadros);
  };
  const puedePintar = () => !destruido && listo && visible && !document.hidden;
  const cuadro = (ahora: number) => {
    frame = 0;
    if (!puedePintar()) {
      ultimoPintado = 0;
      return;
    }
    if (!ultimoPintado || ahora - ultimoPintado >= 50 || quieto()) {
      const dt = ultimoPintado ? Math.min(100, ahora - ultimoPintado) : 0;
      ultimoPintado = ahora;
      if (!quieto()) {
        fase += dt;
        transcurrido += dt;
        if (transcurrido >= (manual ? PAUSA_MANUAL : DURACION))
          activar((indice + 1) % 3);
      }
      pintar(dt);
    }
    if (!quieto()) frame = requestAnimationFrame(cuadro);
  };
  const reanudar = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    ultimoPintado = 0;
    figura.dataset.animacion = puedePintar()
      ? quieto()
        ? "estatica"
        : "activa"
      : "pausada";
    if (puedePintar()) frame = requestAnimationFrame(cuadro);
  };
  const medir = () => {
    const rect = canvas.getBoundingClientRect();
    ancho = rect.width;
    alto = rect.height;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    reanudar();
  };
  const io = new IntersectionObserver(
    ([entrada]) => {
      visible = entrada.isIntersecting;
      reanudar();
    },
    { threshold: 0.08 },
  );
  io.observe(canvas.parentElement ?? figura);
  const ro = new ResizeObserver(medir);
  ro.observe(canvas);
  mq.addEventListener("change", reanudar);
  document.addEventListener("visibilitychange", reanudar);

  const cargar = async () => {
    try {
      const { generarCerebro } = await import("./geometria/cerebro");
      if (destruido) return;
      const datos = generarCerebro(innerWidth < 700 ? 3300 : 6500, 0);
      ({ forma, region: regiones, capa: capas, n } = datos);
      listo = true;
      pesos = [0, 0, 0];
      pesos[REGIONES[indice]] = 1;
      desde = [...pesos];
      publicar(indice);
      medir();
    } catch {
      figura.dataset.animacion = "respaldo";
    }
  };
  const programar = (
    window as Window & {
      requestIdleCallback?: (
        cb: IdleRequestCallback,
        opciones?: IdleRequestOptions,
      ) => number;
    }
  ).requestIdleCallback;
  if (programar) idle = programar(() => void cargar(), { timeout: 1800 });
  else idle = window.setTimeout(() => void cargar(), 180);

  return {
    elegir(siguiente: number) {
      if (siguiente >= 0 && siguiente < 3) {
        activar(siguiente, true);
        reanudar();
      }
    },
    destruir() {
      destruido = true;
      cancelAnimationFrame(frame);
      if ("cancelIdleCallback" in window) cancelIdleCallback(idle);
      clearTimeout(idle);
      io.disconnect();
      ro.disconnect();
      mq.removeEventListener("change", reanudar);
      document.removeEventListener("visibilitychange", reanudar);
    },
  };
}
