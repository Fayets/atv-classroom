/* Control único del ciclo y del dibujo del cerebro. Conserva el mapeo original de las fuentes:
   marca propia → región 0, formación → región 2, clientes → región 1.
   - La misma actualización cambia la fuente activa (lista y líneas) y la región que se enciende en el dibujo.
   - Cada fuente dura 3.600 ms. Al activarse, la señal recorre su línea hasta el tronco (CSS, ~550 ms) y recién ahí entra
     al cerebro: la onda avanza desde el tronco y tiñe la región a medida que la alcanza.
   - Elegir una fuente (teclado o toque) la deja 8.000 ms de tiempo visible y después sigue el ciclo.
   - Dibujo: WebGL si se puede; si no, Canvas 2D; si tampoco, queda la lámina SVG (data-animacion="respaldo").
   - Se adapta al dispositivo (cantidad de puntos y cuadros por segundo), se pausa fuera de pantalla y con la pestaña
     oculta, y con movimiento reducido o ahorro de datos queda quieto (pero se puede elegir cada fuente). */
import { CAMARA, TRONCO, proyectar } from "./geometria/camara";
import { cargarCerebro } from "./geometria/datosCerebro";
import { crearDibujoGL, type Dibujo } from "./cerebroGL";
import { crearDibujo2D } from "./cerebro2D";

const REGIONES = [0, 2, 1] as const;
const DURACION = 3600;
const PAUSA_MANUAL = 8000;
const TRANSICION = 450;
const DEMORA_ONDA = 550; // lo que tarda la señal en recorrer la línea hasta el tronco
const VELOCIDAD_ONDA = 0.0034; // unidades del cerebro por ms

export function crearCicloCerebro(
  canvas: HTMLCanvasElement,
  figura: HTMLElement,
  publicar: (indice: number) => void,
  alTronco: (x: number, y: number) => void = () => {},
) {
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  const fino = matchMedia("(hover: hover) and (pointer: fine)");
  const conexion = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  const quieto = () => mq.matches || !!conexion?.saveData;
  const movil = innerWidth < 700;
  const memoria =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const modesto = memoria <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  const puntos = movil ? (modesto ? 3000 : 4200) : modesto ? 6000 : 9000;
  const intervalo = movil || modesto ? 33 : 16;

  let destruido = false,
    visible = false;
  let dibujo: Dibujo | null = null;
  let frame = 0,
    idle = 0,
    ultimoPintado = 0,
    cuadros = 0;
  let indice = 0,
    transcurrido = 0,
    manual = false,
    tiempo = 0,
    transicion = TRANSICION,
    ondaT = 0;
  let pesos = [1, 0, 0],
    desde = [...pesos];
  let ancho = 0,
    alto = 0;
  let yawExtra = 0,
    pitchExtra = 0,
    yawObjetivo = 0,
    pitchObjetivo = 0;

  const activar = (siguiente: number, porPersona = false) => {
    if (siguiente !== indice) {
      desde = [...pesos];
      transicion = 0;
      ondaT = 0;
    }
    indice = siguiente;
    transcurrido = 0;
    manual = porPersona;
    if (dibujo) publicar(indice);
  };
  const pintar = (dt: number) => {
    if (!dibujo) return;
    const region = REGIONES[indice];
    transicion = Math.min(TRANSICION, transicion + dt);
    ondaT += dt;
    const t = transicion / TRANSICION;
    const suave = t * t * (3 - 2 * t);
    pesos = pesos.map((_, i) =>
      quieto()
        ? Number(i === region)
        : desde[i] + (Number(i === region) - desde[i]) * suave,
    );
    // movimiento de cámara: una respiración lenta y, con mouse, un leve paralaje
    yawExtra += (yawObjetivo - yawExtra) * Math.min(1, dt / 400);
    pitchExtra += (pitchObjetivo - pitchExtra) * Math.min(1, dt / 400);
    const yaw =
      CAMARA.yaw + (quieto() ? 0 : Math.sin(tiempo / 12000) * 0.12 + yawExtra);
    const pitch = CAMARA.pitch + (quieto() ? 0 : pitchExtra);
    dibujo.pintar({
      pesos,
      activa: region,
      onda: quieto() ? 9 : Math.max(-1, (ondaT - DEMORA_ONDA) * VELOCIDAD_ONDA),
      tiempo: tiempo / 1000,
      yaw,
      pitch,
    });
    const tr = proyectar(...TRONCO, ancho, alto, yaw, pitch);
    alTronco(tr.x, tr.y);
    canvas.classList.add("cerebro-listo");
    canvas.dataset.region = String(region);
    canvas.dataset.cuadros = String(++cuadros);
  };
  const puedePintar = () =>
    !destruido && !!dibujo && visible && !document.hidden;
  const cuadro = (ahora: number) => {
    frame = 0;
    if (!puedePintar()) {
      ultimoPintado = 0;
      return;
    }
    if (!ultimoPintado || ahora - ultimoPintado >= intervalo - 2 || quieto()) {
      const dt = ultimoPintado ? Math.min(100, ahora - ultimoPintado) : 0;
      ultimoPintado = ahora;
      if (!quieto()) {
        tiempo += dt;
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
    if (figura.dataset.animacion !== "respaldo")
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
    if (!dibujo || !ancho || !alto) return;
    dibujo.medir(
      ancho,
      alto,
      Math.min(devicePixelRatio || 1, movil ? 1.75 : 2),
    );
    reanudar();
  };
  const mover = (e: PointerEvent) => {
    yawObjetivo = (e.clientX / innerWidth - 0.5) * 0.16;
    pitchObjetivo = (e.clientY / innerHeight - 0.5) * 0.06;
  };
  const io = new IntersectionObserver(
    ([entrada]) => {
      visible = entrada.isIntersecting;
      reanudar();
    },
    { threshold: 0.05 },
  );
  io.observe(canvas.parentElement ?? figura);
  const ro = new ResizeObserver(medir);
  ro.observe(canvas);
  mq.addEventListener("change", reanudar);
  document.addEventListener("visibilitychange", reanudar);
  if (fino.matches) addEventListener("pointermove", mover, { passive: true });

  const respaldo = () => {
    dibujo = null;
    figura.dataset.animacion = "respaldo";
    canvas.classList.remove("cerebro-listo");
  };
  const cargar = async () => {
    try {
      const datos = await cargarCerebro(puntos);
      if (destruido) return;
      dibujo =
        crearDibujoGL(
          canvas,
          datos,
          { sinapsis: movil ? 420 : 800, tractos: movil ? 7 : 13 },
          respaldo,
        ) ?? crearDibujo2D(canvas, datos);
      if (!dibujo) return respaldo();
      figura.dataset.dibujo = dibujo.tipo;
      pesos = [0, 0, 0];
      pesos[REGIONES[indice]] = 1;
      desde = [...pesos];
      ondaT = 0;
      publicar(indice);
      medir();
    } catch {
      respaldo();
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
  if (programar) idle = programar(() => void cargar(), { timeout: 1500 });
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
      removeEventListener("pointermove", mover);
      dibujo?.destruir();
    },
  };
}
