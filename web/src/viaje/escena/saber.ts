import { ENTREGABLES } from "@/contenido/muestras";

/* "Lo que sabe": el atlas de lo que se ve adentro del cerebro (escenas 03, 04 y 10).
   Una sola textura (1920×768) con dos formatos de celda, para que sea un solo dibujo:
   - 12 celdas apaisadas (320×180): las 6 capturas REALES de llamadas (public/captura-llamadas → variantes livianas
     img/v/llamada-N-480.webp), cada una entera y en un recorte más cerca de quien habla.
   - 16 celdas verticales (160×200): 6 íconos dibujados (días buenos, días malos, errores, aprendizajes, experiencia,
     decisiones), 6 capturas reales que ya se usaban (Juan, Leverage, reportes, piezas) y 4 hojas de entregables
     dibujadas con las muestras (marcadas "Muestra").
   Mezcla de los planos dentro del cerebro: 60 % llamadas · 15 % íconos · 15 % capturas · 10 % hojas (ver MEZCLA).
   Se arma cuando el navegador está libre, después de que la escena ya se ve. */

export const ATLAS = { w: 1920, h: 768 };
type Tipo = "llamada" | "icono" | "captura" | "hoja";
export type Celda = { u0: number; u1: number; v0: number; v1: number; aspecto: number; tipo: Tipo };
// cuántos planos de cada tipo (sobre 40): 60 / 15 / 15 / 10 %
export const MEZCLA: Record<Tipo, number> = { llamada: 24, icono: 6, captura: 6, hoja: 4 };

const LLAMADAS = [1, 2, 3, 4, 5, 6].map((n) => `/img/v/llamada-${n}-480.webp`);
const CAPTURAS = ["juan-trabajando", "leverage-ventas-reporte", "dms-reporte-full", "leverage-movil-tablero", "estatico-2-historia", "landing-diagnostico"].map((n) => `/img/v/${n}-320.webp`);
const ICONOS = ["Días buenos", "Días malos", "Errores", "Aprendizajes", "Experiencia", "Decisiones"] as const;

const cargar = (src: string) => new Promise<HTMLImageElement | null>((ok) => {
  const img = new Image();
  img.decoding = "async";
  img.onload = () => ok(img);
  img.onerror = () => ok(null);
  img.src = src;
});

// partir un texto en renglones que entren en un ancho
const renglones = (ctx: CanvasRenderingContext2D, texto: string, ancho: number, max: number) => {
  const palabras = texto.split(" "), out: string[] = [];
  let linea = "";
  for (const p of palabras) {
    const prueba = linea ? `${linea} ${p}` : p;
    if (ctx.measureText(prueba).width > ancho && linea) { out.push(linea); linea = p; if (out.length >= max) break; }
    else linea = prueba;
  }
  if (out.length < max && linea) out.push(linea);
  return out;
};

// una imagen recortada tipo "cover" en un rectángulo; zoom > 1 acerca (centrado en fx, fy)
function cubrir(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, zoom = 1, fx = 0.5, fy = 0.5) {
  const esc = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const sw = w / esc, sh = h / esc;
  const sx = Math.max(0, Math.min(img.naturalWidth - sw, img.naturalWidth * fx - sw / 2));
  const sy = img.naturalHeight > img.naturalWidth * 1.6 ? 0 : Math.max(0, Math.min(img.naturalHeight - sh, img.naturalHeight * fy - sh / 2));
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

// una hoja de entregable (se dibuja en 200×250 y se escala a la celda)
function documento(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, titulo: string, secciones: { rotulo: string; lineas: string[] }[]) {
  const W = 200, H = 250;
  ctx.save();
  ctx.translate(x, y); ctx.scale(w / W, h / H);
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.fillStyle = "#fbf8f2"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(36,35,33,0.07)"; ctx.lineWidth = 1;
  for (let yy = 30; yy < H; yy += 13) { ctx.beginPath(); ctx.moveTo(0, yy + 0.5); ctx.lineTo(W, yy + 0.5); ctx.stroke(); }
  ctx.strokeStyle = "rgba(192,57,43,0.45)"; ctx.beginPath(); ctx.moveTo(18.5, 0); ctx.lineTo(18.5, H); ctx.stroke();
  ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.roundRect?.(26, 9, 30, 11, 6); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "700 7px ui-monospace, Menlo, monospace"; ctx.fillText("JUAN", 31, 17.5);
  ctx.fillStyle = "#8d877e"; ctx.fillText("MUESTRA", W - 46, 17.5);
  ctx.fillStyle = "#242321"; ctx.font = '500 12.5px "Helvetica Now Display", Helvetica, Arial, sans-serif';
  let yy = 38;
  for (const l of renglones(ctx, titulo, W - 36, 2)) { ctx.fillText(l, 26, yy); yy += 14; }
  yy += 4;
  for (const sec of secciones) {
    if (yy > H - 18) break;
    ctx.fillStyle = "#c0392b"; ctx.font = "600 6.5px ui-monospace, Menlo, monospace";
    ctx.fillText(sec.rotulo.toUpperCase(), 26, yy); yy += 11;
    ctx.fillStyle = "#3a3733"; ctx.font = '400 8.5px "Helvetica Now Display", Helvetica, Arial, sans-serif';
    for (const t of sec.lineas) {
      for (const l of renglones(ctx, t, W - 36, 3)) { if (yy > H - 8) break; ctx.fillText(l, 26, yy); yy += 11; }
      if (yy > H - 8) break;
    }
    yy += 5;
  }
  ctx.restore();
}

// un ícono de lo que deja la experiencia (días buenos y malos, errores…): trazo fino sobre una tarjeta oscura cálida
function icono(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, nombre: (typeof ICONOS)[number]) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const fondo = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  fondo.addColorStop(0, "#2b241f"); fondo.addColorStop(1, "#16120f");
  ctx.fillStyle = fondo; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(242,236,226,0.14)"; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  const malo = nombre === "Días malos" || nombre === "Errores";
  const cx = x + w / 2, cy = y + h * 0.42, r = w * 0.26;
  ctx.strokeStyle = malo ? "#e2553f" : "#f2ece2"; ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const P = new Path2D();
  if (nombre === "Días buenos") {
    P.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; P.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); P.lineTo(cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05); }
  } else if (nombre === "Días malos") {
    // nube con lluvia
    P.moveTo(cx - r * 0.95, cy + r * 0.15);
    P.arc(cx - r * 0.55, cy - r * 0.05, r * 0.42, Math.PI * 0.75, Math.PI * 1.55);
    P.arc(cx + r * 0.05, cy - r * 0.32, r * 0.55, Math.PI * 1.1, Math.PI * 1.95);
    P.arc(cx + r * 0.62, cy + r * 0.02, r * 0.36, Math.PI * 1.45, Math.PI * 0.4);
    P.lineTo(cx - r * 0.95, cy + r * 0.15);
    for (let k = -1; k <= 1; k++) { P.moveTo(cx + k * r * 0.45, cy + r * 0.55); P.lineTo(cx + k * r * 0.45 - r * 0.15, cy + r * 0.95); }
  } else if (nombre === "Errores") {
    P.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
    P.moveTo(cx - r * 0.38, cy - r * 0.38); P.lineTo(cx + r * 0.38, cy + r * 0.38);
    P.moveTo(cx + r * 0.38, cy - r * 0.38); P.lineTo(cx - r * 0.38, cy + r * 0.38);
  } else if (nombre === "Aprendizajes") {
    // lamparita
    P.arc(cx, cy - r * 0.2, r * 0.6, Math.PI * 0.8, Math.PI * 2.2);
    P.lineTo(cx + r * 0.3, cy + r * 0.62); P.lineTo(cx - r * 0.3, cy + r * 0.62); P.closePath();
    P.moveTo(cx - r * 0.26, cy + r * 0.85); P.lineTo(cx + r * 0.26, cy + r * 0.85);
  } else if (nombre === "Experiencia") {
    // escalones que suben con una bandera arriba
    P.moveTo(cx - r, cy + r * 0.8); P.lineTo(cx - r * 0.45, cy + r * 0.8); P.lineTo(cx - r * 0.45, cy + r * 0.25);
    P.lineTo(cx + r * 0.1, cy + r * 0.25); P.lineTo(cx + r * 0.1, cy - r * 0.3); P.lineTo(cx + r * 0.65, cy - r * 0.3);
    P.moveTo(cx + r * 0.65, cy - r * 0.3); P.lineTo(cx + r * 0.65, cy - r * 1.05); P.lineTo(cx + r * 1.05, cy - r * 0.85); P.lineTo(cx + r * 0.65, cy - r * 0.65);
  } else {
    // decisiones: un camino que se abre en dos
    P.moveTo(cx, cy + r); P.lineTo(cx, cy + r * 0.1);
    P.moveTo(cx, cy + r * 0.1); P.quadraticCurveTo(cx, cy - r * 0.3, cx - r * 0.7, cy - r * 0.8);
    P.moveTo(cx, cy + r * 0.1); P.quadraticCurveTo(cx, cy - r * 0.3, cx + r * 0.7, cy - r * 0.8);
    P.moveTo(cx - r * 0.7, cy - r * 0.8); P.lineTo(cx - r * 0.35, cy - r * 0.8); P.moveTo(cx - r * 0.7, cy - r * 0.8); P.lineTo(cx - r * 0.7, cy - r * 0.45);
    P.moveTo(cx + r * 0.7, cy - r * 0.8); P.lineTo(cx + r * 0.35, cy - r * 0.8); P.moveTo(cx + r * 0.7, cy - r * 0.8); P.lineTo(cx + r * 0.7, cy - r * 0.45);
  }
  ctx.stroke(P);
  ctx.fillStyle = "#f2ece2"; ctx.font = '500 17px "Helvetica Now Display", Helvetica, Arial, sans-serif'; ctx.textAlign = "center";
  ctx.fillText(nombre, cx, y + h * 0.84);
  ctx.restore();
}

export async function armarAtlas(): Promise<{ lienzo: HTMLCanvasElement; celdas: Celda[] } | null> {
  try {
    await document.fonts?.ready;
    const lienzo = document.createElement("canvas");
    lienzo.width = ATLAS.w; lienzo.height = ATLAS.h;
    const ctx = lienzo.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#1a1714"; ctx.fillRect(0, 0, ATLAS.w, ATLAS.h);
    const [llamadas, capturas] = await Promise.all([Promise.all(LLAMADAS.map(cargar)), Promise.all(CAPTURAS.map(cargar))]);
    const celdas: Celda[] = [];
    const celda = (x: number, y: number, w: number, h: number, tipo: Tipo) =>
      celdas.push({ u0: x / ATLAS.w, u1: (x + w) / ATLAS.w, v1: 1 - y / ATLAS.h, v0: 1 - (y + h) / ATLAS.h, aspecto: w / h, tipo });

    // 12 apaisadas: cada llamada entera y un recorte más cerca (la grilla de la reunión, del lado de quien habla)
    const LW = 320, LH = 180;
    llamadas.forEach((img, i) => {
      if (!img) return;
      for (let k = 0; k < 2; k++) {
        const n = i * 2 + k, x = (n % 6) * LW, y = Math.floor(n / 6) * LH;
        if (k === 0) cubrir(ctx, img, x, y, LW, LH);
        else cubrir(ctx, img, x, y, LW, LH, 1.7, i % 2 ? 0.62 : 0.36, 0.42);
        celda(x, y, LW, LH, "llamada");
      }
    });
    // 16 verticales: 6 íconos, 6 capturas, 4 hojas
    const PW = 160, PH = 200, y0 = 2 * LH;
    let m = 0;
    const siguiente = () => { const x = (m % 12) * PW, y = y0 + Math.floor(m / 12) * PH; m++; return [x, y] as const; };
    for (const nombre of ICONOS) { const [x, y] = siguiente(); icono(ctx, x, y, PW, PH, nombre); celda(x, y, PW, PH, "icono"); }
    capturas.forEach((img) => { if (!img) return; const [x, y] = siguiente(); cubrir(ctx, img, x, y, PW, PH); celda(x, y, PW, PH, "captura"); });
    for (const e of ENTREGABLES.slice(0, 4)) { const [x, y] = siguiente(); documento(ctx, x, y, PW, PH, e.doc.titulo, e.doc.secciones); celda(x, y, PW, PH, "hoja"); }
    return { lienzo, celdas };
  } catch {
    return null;
  }
}
