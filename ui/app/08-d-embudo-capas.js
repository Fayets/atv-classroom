/* Embudo en capas (03/12: "piden más embudos de ventas"). Es el FunnelChart de referencia pasado a JS sin React:
   cada paso es un tramo horizontal con 3 capas (la de adentro con el degradé de la marca: grafito → borgoña → rojo),
   bordes curvos entre pasos, el número arriba, el % del primer paso en una píldora y el nombre abajo.
   Movimiento: los tramos crecen de izquierda a derecha uno detrás de otro (solo la primera vez que se ve ese embudo,
   para que repintar o elegir un paso no lo vuelva a animar); al pasar el mouse, las capas de adentro se inflan con
   un rebote y los otros pasos se apagan. Todo en CSS (ds-vivo.css → "embudo en capas").
   Se usa en Ventas (reporte), Contenido (resumen), Oportunidades y en cada automatización (Contactos). */

const FC_VISTOS = new Set();
// id estable para los degradés (si cambiara en cada pintada, el HTML nunca sería igual y se repintaría siempre)
const fcHash = s => [...s].reduce((h, c) => ((h * 33) ^ c.charCodeAt(0)) >>> 0, 5381).toString(36);

/** Mezcla de la marca para la posición t (0 → grafito, 0,5 → borgoña, 1 → rojo); sigue el tema por las variables. */
const fcColor = t => (t <= 0.5
	? `color-mix(in srgb, var(--fc-b) ${Math.round(t * 200)}%, var(--fc-a))`
	: `color-mix(in srgb, var(--fc-c) ${Math.round((t - 0.5) * 200)}%, var(--fc-b))`);

/** El porcentaje: entero, o con un decimal si es chico (0,3 % de las vistas que escriben). */
const fcPct = (v, base) => {
	if (!base) return "0";
	const p = (v / base) * 100;
	return p > 0 && p < 1 ? (p < 0.1 ? "<0,1" : p.toFixed(1).replace(".", ",")) : String(Math.round(p));
};

/** El contorno de un tramo: de la altura de su paso a la del siguiente, con curva (como el original, en 100 × 100). */
function fcTramo(n0, n1, escala) {
	const h0 = n0 * 44 * escala;
	const h1 = n1 * 44 * escala;
	const f = v => v.toFixed(2);
	return `M0 ${f(50 - h0)} C55 ${f(50 - h0)} 45 ${f(50 - h1)} 100 ${f(50 - h1)} L100 ${f(50 + h1)} C45 ${f(50 + h1)} 55 ${f(50 + h0)} 0 ${f(50 + h0)} Z`;
}

/**
 * pasos: [{ nombre, valor, sub?, attrs?, on? }]. attrs (string) vuelve al paso un botón (por ejemplo data-rep-paso).
 * op: { clase, escala: "raiz" | "log", pct: "total" | "previo" } — "previo": la píldora muestra cuánto pasó del paso anterior — la clave identifica al embudo para animarlo una sola vez.
 */
function embudoCapas(pasos, op = {}) {
	if (!pasos.length) return "";
	const valores = pasos.map(p => Math.max(0, p.valor ?? 0));
	const max = Math.max(1, valores[0]);
	// raíz o logaritmo: los pasos chicos (shows, cierres) siguen viéndose al lado del primero
	const norma = v => Math.max(0.1, op.escala === "log" ? Math.log10(v + 1) / Math.log10(max + 1) : Math.sqrt(v / max));
	const normas = valores.map(norma);
	const n = pasos.length;
	const clave = `${op.clase ?? ""}|${valores.join(",")}`;
	const ya = FC_VISTOS.has(clave);
	FC_VISTOS.add(clave);
	const serie = fcHash(clave);
	const tramos = pasos.map((p, i) => {
		const n0 = normas[i];
		const n1 = normas[Math.min(i + 1, n - 1)];
		const id = `fc-g${serie}-${i}`;
		const base = op.pct === "previo" ? valores[i - 1] : max;
		const pct = i === 0 ? "100" : fcPct(valores[i], base);
		const capas = [0, 1, 2].map(l => `<path class="fc-r fc-r${l}" d="${fcTramo(n0, n1, 1 - (l / 3) * 0.35)}" ${l === 2 ? `fill="url(#${id})"` : `style="fill:${fcColor(i / Math.max(1, n - 1))}"`}/>`).join("");
		const tag = p.attrs ? "button" : "div";
		return `<${tag} class="fc-seg ${p.on ? "on" : ""} ${valores[i] ? "" : "cero"}" style="--i:${i}" ${p.attrs ?? ""}${p.attrs ? ` aria-pressed="${Boolean(p.on)}"` : ""}>
			<b class="fc-v">${num(valores[i])}</b>
			<span class="fc-dib"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" style="stop-color:${fcColor(i / n)}"/><stop offset="1" style="stop-color:${fcColor((i + 1) / n)}"/></linearGradient></defs>${capas}</svg><em class="fc-pct">${pct} %</em></span>
			<small class="fc-n">${esc(p.nombre)}</small>${p.sub ? `<i class="fc-sub">${esc(p.sub)}</i>` : ""}
		</${tag}>`;
	}).join("");
	return `<div class="fc ${op.clase ?? ""} ${ya ? "ya" : ""}" style="--n:${n}" role="group" aria-label="${esc(op.nombre ?? "Embudo")}">${tramos}</div>`;
}
