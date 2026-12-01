import { CASOS, ENTREGABLES } from "@/contenido/muestras";

/* "Lo que sabe": el atlas de lo que se ve adentro del cerebro (escenas 03, 04 y 10).
   Una sola textura (1000×1000, 5×4 celdas de 200×250) para que sea un solo dibujo:
   - 13 imágenes REALES del proyecto (variantes livianas de 320 px): fotos de Juan y del equipo, pantallas reales de
     Leverage, el reporte real de mensajes, piezas de contenido y landings de ATV.
   - 7 documentos dibujados con el contenido de las muestras de entregables (las mismas que se ven en los paneles,
     marcadas como "Muestra"): no se inventa ningún resultado ni captura.
   Se arma cuando el navegador está libre, después de que la escena ya se ve. */

export const CELDAS = { cols: 5, filas: 4, n: 20, w: 200, h: 250 };

const IMAGENES = [
  "juan-trabajando", "leverage-ventas-reporte", "estatico-1-notas", "juan-edicion-poster", "leverage-movil-tablero",
  "dms-reporte-full", "estatico-2-historia", "equipo-atv", "landing-diagnostico", "leverage-movil-reporte",
  "estatico-3-pregunta", "edicion-comparacion", "landing-celular",
];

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

function documento(ctx: CanvasRenderingContext2D, x: number, y: number, titulo: string, secciones: { rotulo: string; lineas: string[] }[]) {
  const { w, h } = CELDAS;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = "#fbf8f2"; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(36,35,33,0.07)"; ctx.lineWidth = 1;
  for (let yy = y + 30; yy < y + h; yy += 13) { ctx.beginPath(); ctx.moveTo(x, yy + 0.5); ctx.lineTo(x + w, yy + 0.5); ctx.stroke(); }
  ctx.strokeStyle = "rgba(192,57,43,0.45)"; ctx.beginPath(); ctx.moveTo(x + 18.5, y); ctx.lineTo(x + 18.5, y + h); ctx.stroke();
  ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.roundRect?.(x + 26, y + 9, 30, 11, 6); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "700 7px ui-monospace, Menlo, monospace"; ctx.fillText("JUAN", x + 31, y + 17.5);
  ctx.fillStyle = "#8d877e"; ctx.fillText("MUESTRA", x + w - 46, y + 17.5);
  ctx.fillStyle = "#242321"; ctx.font = '500 12.5px "Helvetica Now Display", Helvetica, Arial, sans-serif';
  let yy = y + 38;
  for (const l of renglones(ctx, titulo, w - 36, 2)) { ctx.fillText(l, x + 26, yy); yy += 14; }
  yy += 4;
  for (const sec of secciones) {
    if (yy > y + h - 18) break;
    ctx.fillStyle = "#c0392b"; ctx.font = "600 6.5px ui-monospace, Menlo, monospace";
    ctx.fillText(sec.rotulo.toUpperCase(), x + 26, yy); yy += 11;
    ctx.fillStyle = "#3a3733"; ctx.font = '400 8.5px "Helvetica Now Display", Helvetica, Arial, sans-serif';
    for (const t of sec.lineas) {
      for (const l of renglones(ctx, t, w - 36, 3)) { if (yy > y + h - 8) break; ctx.fillText(l, x + 26, yy); yy += 11; }
      if (yy > y + h - 8) break;
    }
    yy += 5;
  }
  ctx.restore();
}

export async function armarAtlas(): Promise<HTMLCanvasElement | null> {
  try {
    await document.fonts?.ready;
    const { cols, filas, w, h } = CELDAS;
    const lienzo = document.createElement("canvas");
    lienzo.width = cols * w; lienzo.height = filas * h;
    const ctx = lienzo.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#1a1714"; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    const imgs = await Promise.all(IMAGENES.map((n) => cargar(`/img/v/${n}-320.webp`)));
    // documentos: las 5 hojas de entregables y 2 casos de la demo
    const docs = [
      ...ENTREGABLES.map((e) => ({ titulo: e.doc.titulo, secciones: e.doc.secciones })),
      ...CASOS.slice(0, 2).map((c) => ({ titulo: c.entregables[0].nombre, secciones: [{ rotulo: "Estrategia", lineas: c.estrategia }, { rotulo: "Muestra", lineas: c.entregables[0].muestra }] })),
    ];
    // intercalar imágenes y documentos
    const orden: ({ tipo: "img"; img: HTMLImageElement } | { tipo: "doc"; d: (typeof docs)[number] })[] = [];
    let ii = 0, di = 0;
    while (orden.length < CELDAS.n && (ii < imgs.length || di < docs.length)) {
      for (let k = 0; k < 2 && ii < imgs.length; k++, ii++) { const im = imgs[ii]; if (im) orden.push({ tipo: "img", img: im }); }
      if (di < docs.length) orden.push({ tipo: "doc", d: docs[di++] });
    }
    orden.slice(0, CELDAS.n).forEach((c, i) => {
      const x = (i % cols) * w, y = Math.floor(i / cols) * h;
      if (c.tipo === "doc") { documento(ctx, x, y, c.d.titulo, c.d.secciones); return; }
      // recorte tipo "cover" desde arriba (las capturas de pantalla se leen mejor por su parte superior)
      const img = c.img, esc = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = w / esc, sh = h / esc, sx = (img.naturalWidth - sw) / 2, sy = img.naturalHeight > img.naturalWidth * 1.6 ? 0 : (img.naturalHeight - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    });
    return lienzo;
  } catch {
    return null;
  }
}
