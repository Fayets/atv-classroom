/* Mapa en vivo del equipo (Tablero), estilo pizarra (tipo Miro). Pedido del dueño, 2026-11-30/12-01:
   "un mini panel donde se vea de forma animada en qué parte está cada agente" y después "que sea interactivo, estilo Miro".
   - La Mano derecha (Asistente) está en el centro y reparte; cada área es una isla con su gente.
   - Cuando alguien de un área trabaja, su vía se enciende y viajan chispas del centro a la isla.
   - Pizarra: arrastrar el fondo mueve la vista; Ctrl + rueda (o pellizcar) hace zoom; las islas se arrastran de su
     título y quedan donde las dejás (se guardan en este navegador); barra de zoom, encuadrar, ordenar y pantalla completa.
   - En el celular el mapa se ve quieto (no roba el scroll de la página); con pantalla completa se puede explorar.
   El estado de la vista vive en `mv`, no en el DOM: el Tablero se repinta cada 2,5 s si algo cambió y el HTML sale
   de este estado, así que un repintado no pierde nada. Estilos: ui/ds-vivo.css → "mapa en vivo". */

const MV_PASO_IC = { buscar: "search", herramienta: "wrench", comando: "terminal", editar: "pencil", leer: "file-text" };
const MV_ESTADO = {
	trabaja: ["zap", "Trabajando"],
	pide: ["hand", "Te necesita"],
	fila: ["hourglass", "En fila"],
	libre: ["moon", "Disponible"],
};
// Dos dibujos: compu (las islas a los costados del centro) y celular (arriba y abajo). Medidas en unidades del SVG.
const MV_DIBUJO = {
	pc: { w: 1000, h: 430, centro: [500, 215], isla: [318, 186], lugares: [[176, 108], [824, 108], [176, 322], [824, 322]] },
	cel: { w: 1000, h: 1520, centro: [500, 740], isla: [480, 470], lugares: [[252, 245], [748, 245], [252, 1275], [748, 1275]] },
};
// La vista: zoom (z) y corrimiento (x, y, en fracciones del tamaño del mapa). pos: dónde dejaste cada isla, por dibujo.
// La vista de siempre (pedido del dueño, 01/12): al 80 % y centrada, al cargar la app y cada vez que volvés al Tablero.
const MV_ZOOM_INICIAL = 0.8;
const mv = { z: MV_ZOOM_INICIAL, x: (1 - MV_ZOOM_INICIAL) / 2, y: (1 - MV_ZOOM_INICIAL) / 2, full: false, pos: stored("mv-pos", {}), tomada: "", centrar: true };
let mvGesto = null;
let mvTragarClick = false;
const mvPunteros = new Map();

const mvDibujo = () => (sbCelular.matches ? ["cel", MV_DIBUJO.cel] : ["pc", MV_DIBUJO.pc]);
const mvInteractivo = () => mv.full || !sbCelular.matches;
const mvLugar = (clave, D, d, k) => mv.pos[clave]?.[d] ?? D.lugares[k];
const mvTransform = () => `translate(${(mv.x * 100).toFixed(3)}%, ${(mv.y * 100).toFixed(3)}%) scale(${mv.z.toFixed(4)})`;

/** La vía del centro a la isla: entra por el borde que mira al centro (de costado o por arriba/abajo). */
function mvCamino(D, cx, cy) {
	const [hx, hy] = D.centro;
	const [iw, ih] = D.isla;
	const deCostado = Math.abs(hx - cx) > iw / 2;
	const ex = deCostado ? cx + Math.sign(hx - cx) * (iw / 2) : cx;
	const ey = deCostado ? cy : cy + Math.sign(hy - cy || 1) * (ih / 2);
	const c1 = deCostado ? [hx + (ex - hx) * 0.45, hy] : [hx, hy + (ey - hy) * 0.45];
	const c2 = deCostado ? [ex + Math.sign(hx - cx) * 90, ey] : [ex, ey + Math.sign(hy - cy || 1) * 90];
	return { d: `M${hx} ${hy} C${c1[0].toFixed(0)} ${c1[1].toFixed(0)} ${c2[0].toFixed(0)} ${c2[1].toFixed(0)} ${ex.toFixed(0)} ${ey.toFixed(0)}`, ex, ey };
}

function mapaVivo(okReq) {
	const [clave, D] = mvDibujo();
	const areas = [...new Set(state.agents.filter(a => a.role !== "asistente" && a.department).map(a => a.department))].slice(0, D.lugares.length);
	if (!areas.length) return "";
	const asistente = state.agents.find(a => a.role === "asistente");
	const pide = id => okReq.some(r => r.agentId === id);
	const estadoDe = a => (a.busy ? "trabaja" : pide(a.id) ? "pide" : a.queued ? "fila" : "libre");
	const pct = (x, y) => `left:${((x / D.w) * 100).toFixed(2)}%;top:${((y / D.h) * 100).toFixed(2)}%`;
	const [hx, hy] = D.centro;
	const [iw, ih] = D.isla;
	const trabajanTodos = state.agents.filter(a => a.busy && a.role !== "asistente").length;
	const chispaR = clave === "cel" ? 9 : 4.5;

	const nodo = a => {
		const e = estadoDe(a);
		const [icono, txt] = MV_ESTADO[e];
		const herramienta = e === "trabaja" ? `<span class="mv-herr vv-anim" aria-hidden="true">${icv(MV_PASO_IC[a.ahora?.kind] ?? "sparkles")}</span>` : "";
		return `<button class="mv-nodo" data-estado="${e}" data-agent="${a.id}" data-tip="${esc(a.name)} · ${txt}" aria-label="${esc(a.name)}: ${txt}"><span class="mv-cara">${avatar(a, "md")}${herramienta}<span class="mv-insignia${e === "pide" ? " vv-anim" : ""}" data-estado="${e}">${icv(icono)}</span></span><span class="mv-nombre">${esc(a.name)}</span></button>`;
	};

	let lineas = "";
	let islas = "";
	areas.forEach((d, k) => {
		const [cx, cy] = mvLugar(clave, D, d, k);
		const gente = state.agents.filter(a => a.department === d && a.role !== "asistente");
		const activos = gente.filter(a => a.busy);
		const esperan = gente.filter(a => !a.busy && pide(a.id)).length;
		const { d: camino, ex, ey } = mvCamino(D, cx, cy);
		lineas += `<g class="mv-via${activos.length ? " is-activa" : ""}" data-dep="${d}"><path class="mv-via__base" d="${camino}"/>${
			activos.length
				? `<path class="mv-via__flujo vv-anim" d="${camino}" pathLength="100"/>${[0, 1, 2].map(j => `<circle class="mv-chispa vv-anim" r="${chispaR}" style="offset-path:path('${camino}');animation-delay:${(-j * 0.62).toFixed(2)}s"/>`).join("")}`
				: ""
		}<circle class="mv-via__punta" cx="${ex.toFixed(0)}" cy="${ey.toFixed(0)}" r="${chispaR - 0.5}"/></g>`;
		const primero = activos[0];
		const ticker = primero
			? `<span class="mv-ticker__que"><b>${esc(primero.name)}</b> ${esc(primero.ahora ? pasoLegible(primero.ahora) : "Trabajando")}</span><span class="vv-puntos vv-anim" aria-hidden="true"><i></i><i></i><i></i></span>${activos.length > 1 ? `<small>+${activos.length - 1}</small>` : ""}`
			: esperan
				? `<span class="mv-ticker__que is-pide">${esperan === 1 ? "1 espera tu OK" : `${esperan} esperan tu OK`}</span>`
				: `<span class="mv-ticker__que is-calma">Todo tranquilo por acá</span>`;
		islas += `<section class="mv-isla${activos.length ? " is-activa" : ""}${mv.tomada === d ? " is-tomada" : ""}" data-dep="${d}" style="${pct(cx - iw / 2, cy - ih / 2)};width:${((iw / D.w) * 100).toFixed(2)}%;height:${((ih / D.h) * 100).toFixed(2)}%">
			<header class="mv-isla__cab" data-mv-asa="${d}"><span class="vv-emo">${icv(VV_IC[d] ?? "users")}</span><b>${esc(nombre(d))}</b>${activos.length ? `<span class="mv-isla__vivo"><i class="vv-anim"></i>${activos.length}</span>` : ""}<span class="mv-isla__asa" aria-hidden="true">${icv("move")}</span></header>
			<div class="mv-isla__gente">${gente.map(nodo).join("")}</div>
			<p class="mv-ticker">${ticker}</p>
		</section>`;
	});

	const centroTxt = asistente?.busy ? "Trabajando" : trabajanTodos ? `Repartió a ${trabajanTodos} ${trabajanTodos === 1 ? "agente" : "agentes"}` : "Lista para repartir";
	const centro = asistente
		? `<button class="mv-centro${trabajanTodos || asistente.busy ? " is-activo" : ""}" data-agent="${asistente.id}" style="${pct(hx, hy)}" data-tip="Tu mano derecha: reparte lo que pedís" aria-label="Asistente, tu mano derecha: ${centroTxt}">
			<span class="mv-centro__ondas" aria-hidden="true"><i class="vv-anim"></i><i class="vv-anim"></i></span>
			<span class="mv-centro__orbita vv-anim" aria-hidden="true"><i></i></span>
			${avatar(asistente, "hd")}
			<span class="mv-centro__txt"><b>Mano derecha</b><small>${centroTxt}</small></span>
		</button>`
		: "";

	const boton = (attr, icono, tip, extra = "") => `<button class="mv-bot" ${attr} data-tip="${tip}" aria-label="${tip}"${extra}>${icv(icono)}</button>`;
	const leyenda = `<div class="mv-leyenda" aria-hidden="true">${Object.entries(MV_ESTADO).map(([e, [icono, txt]]) => `<span data-estado="${e}">${icv(icono)}${txt}</span>`).join("")}</div>`;
	// La pizarra, en el Tablero o en pantalla completa (esa va en una capa propia sobre todo: ver mvCapa).
	const armar = full => {
		const interactiva = full || !sbCelular.matches;
		const herramientas = `<div class="mv-herramientas" role="toolbar" aria-label="Vista del mapa">
			${interactiva ? `${boton('data-mv-zoom="-1"', "minus", "Alejar")}<span class="mv-zoom" aria-live="polite">${Math.round(mv.z * 100)}%</span>${boton('data-mv-zoom="1"', "plus", "Acercar")}<i class="mv-sep" aria-hidden="true"></i>${boton("data-mv-encuadrar", "scan", "Encuadrar")}${boton("data-mv-ordenar", "rotate-ccw", "Ordenar las islas")}<i class="mv-sep" aria-hidden="true"></i>` : ""}
			${boton("data-mv-full", full ? "minimize-2" : "maximize-2", full ? "Salir de pantalla completa" : "Pantalla completa", ` aria-pressed="${full}"`)}
		</div>`;
		const pista = interactiva
			? `<p class="mv-pista">${icv("mouse-pointer-2")}<span>${sbCelular.matches ? "Arrastrá para moverte · pellizcá para el zoom" : "Arrastrá el fondo para moverte · las islas desde su título · Ctrl + rueda para el zoom"}</span></p>`
			: `<p class="mv-pista">${icv("maximize-2")}<span>Tocá pantalla completa para explorar el mapa</span></p>`;
		const cab = full
			? `<header class="mv-full-cab"><span class="vv-envivo"><i class="vv-anim" aria-hidden="true"></i>En vivo</span><b>Tu equipo ahora</b><small>${trabajanTodos ? `${trabajanTodos} ${trabajanTodos === 1 ? "agente trabajando" : "agentes trabajando"}` : "Todos disponibles"}</small>${boton("data-mv-full", "x", "Cerrar")}</header>`
			: "";
		return `<div class="mv-pizarra${full ? " is-full" : ""}">
			${cab}
			<div class="mv-mapa${interactiva ? " is-pizarra" : ""}${mvGesto?.movio ? " is-moviendo" : ""}" style="--mv-asp:${D.w}/${D.h}" role="group" aria-label="Mapa del equipo en vivo">
				<div class="mv-mundo" style="aspect-ratio:${D.w}/${D.h};transform:${mvTransform()}">
					<svg class="mv-lineas" viewBox="0 0 ${D.w} ${D.h}" aria-hidden="true">${lineas}</svg>
					${islas}${centro}
				</div>
			</div>
			<div class="mv-pie">${leyenda}${pista}${herramientas}</div>
		</div>`;
	};
	if (!mv.full) {
		mvCapa("");
		return armar(false);
	}
	mvCapa(`<div class="mv-velo" data-mv-full aria-hidden="true"></div>${armar(true)}`);
	// En el Tablero queda un aviso del tamaño del mapa, para que la página no salte.
	return `<div class="mv-pizarra mv-abierto" style="--mv-asp:${D.w}/${D.h}"><div class="mv-mapa mv-mapa--vacio"><p>${icv("maximize-2")}<span>El mapa está abierto en pantalla completa</span></p></div><div class="mv-pie">${leyenda}<div class="mv-herramientas">${boton("data-mv-full", "minimize-2", "Salir de pantalla completa", ' aria-pressed="true"')}</div></div></div>`;
}

/** La capa de pantalla completa vive en <body>: el panel principal es un contenedor (container-type) y atraparía un
 *  position: fixed adentro. Se pinta solo si cambió, igual que el resto de la app. */
let mvCapaHtml = "";
function mvCapa(html) {
	if (html === mvCapaHtml) return;
	mvCapaHtml = html;
	queueMicrotask(() => {
		let capa = document.getElementById("mv-capa");
		if (!capa && !html) return;
		if (!capa) {
			capa = document.createElement("div");
			capa.id = "mv-capa";
			capa.className = "app";
			document.body.append(capa);
		}
		capa.innerHTML = mvCapaHtml;
		for (const el of capa.querySelectorAll(".vv-anim, .vv-anim i, .av.vivo, .mv-centro__orbita i")) for (const a of el.getAnimations()) a.startTime = 0;
	});
}

/* ---------- la pizarra: mover, zoom, arrastrar islas ---------- */

// Dónde está la pizarra activa: en pantalla completa, en su capa (en el Tablero queda solo un aviso).
const mvRaiz = () => (mv.full && document.getElementById("mv-capa")) || document;

/** Aplica la vista al mapa que está en pantalla, sin repintar todo (el próximo repintado sale igual del estado). */
function mvAplicar() {
	const mundo = mvRaiz().querySelector(".mv-mapa .mv-mundo");
	if (mundo) mundo.style.transform = mvTransform();
	const z = mvRaiz().querySelector(".mv-zoom");
	if (z) z.textContent = `${Math.round(mv.z * 100)}%`;
}

/** Zoom alrededor de un punto del mapa (en px desde su esquina); sin punto, alrededor del centro. */
function mvZoom(factor, px, py) {
	const mapa = mvRaiz().querySelector(".mv-mapa");
	const mundo = mapa?.querySelector(".mv-mundo");
	if (!mundo) return;
	const w = mundo.offsetWidth || 1;
	const h = mundo.offsetHeight || 1;
	const fx = (px ?? mapa.clientWidth / 2) / w;
	const fy = (py ?? mapa.clientHeight / 2) / h;
	const nz = Math.min(2.5, Math.max(0.35, mv.z * factor));
	mv.x = fx - (fx - mv.x) * (nz / mv.z);
	mv.y = fy - (fy - mv.y) * (nz / mv.z);
	mv.z = nz;
	mvAplicar();
}

/** Que entre todo, centrado, con aire. En el Tablero es la vista de siempre: al 80 % (MV_ZOOM_INICIAL). */
function mvEncuadrar() {
	const mapa = mvRaiz().querySelector(".mv-mapa");
	const mundo = mapa?.querySelector(".mv-mundo");
	if (!mundo) return;
	const cw = mapa.clientWidth;
	const ch = mapa.clientHeight;
	const mw = mundo.offsetWidth || 1;
	const mh = mundo.offsetHeight || 1;
	// en el celular el mapa no se explora (se ve quieto): ahí sigue ocupando casi todo el ancho
	mv.z = Math.min(cw / mw, ch / mh) * (mv.full ? 0.9 : mvInteractivo() ? MV_ZOOM_INICIAL : 0.96);
	mv.x = (cw - mw * mv.z) / 2 / mw;
	mv.y = (ch - mh * mv.z) / 2 / mh;
	mvAplicar();
}

/** Mueve una isla en pantalla y su vía, sin repintar. */
function mvMoverIsla(dep, cx, cy) {
	const [clave, D] = mvDibujo();
	mv.pos[clave] = { ...(mv.pos[clave] ?? {}), [dep]: [cx, cy] };
	const isla = mvRaiz().querySelector(`.mv-isla[data-dep="${dep}"]`);
	if (isla) {
		isla.style.left = `${(((cx - D.isla[0] / 2) / D.w) * 100).toFixed(2)}%`;
		isla.style.top = `${(((cy - D.isla[1] / 2) / D.h) * 100).toFixed(2)}%`;
	}
	const via = mvRaiz().querySelector(`.mv-via[data-dep="${dep}"]`);
	if (!via) return;
	const { d, ex, ey } = mvCamino(D, cx, cy);
	for (const p of via.querySelectorAll("path")) p.setAttribute("d", d);
	for (const c of via.querySelectorAll(".mv-chispa")) c.style.offsetPath = `path('${d}')`;
	const punta = via.querySelector(".mv-via__punta");
	punta?.setAttribute("cx", ex.toFixed(0));
	punta?.setAttribute("cy", ey.toFixed(0));
}

/** Después de pintar el Tablero: si hay que volver a la vista de siempre (recién cargada la app, recién vuelto al
 * Tablero), se centra al 80 % con las medidas reales del mapa. Lo llama renderBody (11-pintar). */
function mvTrasPintar() {
	if (!mv.centrar || mv.full || view.type !== "tablero" || !document.querySelector(".mv-mapa .mv-mundo")) return;
	mv.centrar = false;
	mvEncuadrar();
}

function mvPantallaCompleta(si) {
	mv.full = si;
	mvGesto = null;
	mvPunteros.clear();
	renderBody();
	requestAnimationFrame(mvEncuadrar);
}

document.addEventListener("pointerdown", e => {
	const mapa = e.target.closest(".mv-mapa");
	if (!mapa || !mvInteractivo() || e.button > 0) return;
	if (e.target.closest(".mv-herramientas, .mv-nodo, .mv-centro")) return;
	mvPunteros.set(e.pointerId, [e.clientX, e.clientY]);
	const asa = e.target.closest("[data-mv-asa]")?.dataset.mvAsa;
	if (mvPunteros.size === 2) {
		// Dos dedos: pellizco para el zoom.
		const [a, b] = [...mvPunteros.values()];
		mvGesto = { tipo: "pellizco", dist: Math.hypot(a[0] - b[0], a[1] - b[1]), z0: mv.z, movio: true };
		return;
	}
	const [clave, D] = mvDibujo();
	const k = asa ? [...new Set(state.agents.filter(a => a.role !== "asistente" && a.department).map(a => a.department))].indexOf(asa) : -1;
	mvGesto = asa
		? { tipo: "isla", dep: asa, x0: e.clientX, y0: e.clientY, desde: mvLugar(clave, D, asa, k), movio: false }
		: { tipo: "vista", x0: e.clientX, y0: e.clientY, desde: [mv.x, mv.y], movio: false };
	if (asa) mv.tomada = asa;
});

document.addEventListener("pointermove", e => {
	if (!mvGesto) return;
	if (mvPunteros.has(e.pointerId)) mvPunteros.set(e.pointerId, [e.clientX, e.clientY]);
	const mapa = mvRaiz().querySelector(".mv-mapa");
	const mundo = mapa?.querySelector(".mv-mundo");
	if (!mundo) return;
	if (mvGesto.tipo === "pellizco") {
		if (mvPunteros.size < 2) return;
		const [a, b] = [...mvPunteros.values()];
		const r = mapa.getBoundingClientRect();
		const factor = (mvGesto.z0 * Math.hypot(a[0] - b[0], a[1] - b[1])) / (mvGesto.dist || 1) / mv.z;
		mvZoom(factor, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
		return;
	}
	const dx = e.clientX - mvGesto.x0;
	const dy = e.clientY - mvGesto.y0;
	if (!mvGesto.movio && Math.hypot(dx, dy) < 4) return;
	if (!mvGesto.movio) {
		mvGesto.movio = true;
		mapa.classList.add("is-moviendo");
		if (mvGesto.tipo === "isla") mvRaiz().querySelector(`.mv-isla[data-dep="${mvGesto.dep}"]`)?.classList.add("is-tomada");
	}
	if (mvGesto.tipo === "vista") {
		mv.x = mvGesto.desde[0] + dx / mundo.offsetWidth;
		mv.y = mvGesto.desde[1] + dy / mundo.offsetHeight;
		mvAplicar();
	} else {
		const [, D] = mvDibujo();
		const k = D.w / (mundo.offsetWidth * mv.z);
		const [iw, ih] = D.isla;
		const cx = Math.min(D.w - iw / 2, Math.max(iw / 2, mvGesto.desde[0] + dx * k));
		const cy = Math.min(D.h - ih / 2, Math.max(ih / 2, mvGesto.desde[1] + dy * k));
		mvMoverIsla(mvGesto.dep, cx, cy);
	}
});

const mvSoltar = e => {
	mvPunteros.delete(e.pointerId);
	if (!mvGesto) return;
	if (mvGesto.tipo === "pellizco" && mvPunteros.size) return;
	if (mvGesto.movio) {
		mvTragarClick = true;
		setTimeout(() => (mvTragarClick = false), 0);
		if (mvGesto.tipo === "isla") store("mv-pos", mv.pos);
	}
	mvGesto = null;
	mv.tomada = "";
	mvRaiz().querySelector(".mv-mapa")?.classList.remove("is-moviendo");
	mvRaiz().querySelector(".mv-isla.is-tomada")?.classList.remove("is-tomada");
};
document.addEventListener("pointerup", mvSoltar);
document.addEventListener("pointercancel", mvSoltar);

// Ctrl + rueda (o el pellizco del trackpad) hace zoom; en pantalla completa, la rueda sola también.
document.addEventListener(
	"wheel",
	e => {
		const mapa = e.target.closest?.(".mv-mapa");
		if (!mapa || !mvInteractivo() || !(mv.full || e.ctrlKey || e.metaKey)) return;
		e.preventDefault();
		const r = mapa.getBoundingClientRect();
		mvZoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
	},
	{ passive: false },
);

// Los botones de la barra, y que soltar un arrastre no cuente como tocar a un agente.
document.addEventListener(
	"click",
	e => {
		if (mvTragarClick && e.target.closest(".mv-mapa")) {
			e.stopPropagation();
			e.preventDefault();
			mvTragarClick = false;
			return;
		}
		const t = e.target.closest("[data-mv-zoom],[data-mv-encuadrar],[data-mv-ordenar],[data-mv-full]");
		if (t) {
			e.stopPropagation();
			if (t.dataset.mvZoom) mvZoom(t.dataset.mvZoom === "1" ? 1.2 : 1 / 1.2);
			else if ("mvEncuadrar" in t.dataset) mvEncuadrar();
			else if ("mvOrdenar" in t.dataset) {
				const [clave] = mvDibujo();
				delete mv.pos[clave];
				store("mv-pos", mv.pos);
				renderBody();
				requestAnimationFrame(mvEncuadrar);
			} else mvPantallaCompleta(!mv.full);
			return;
		}
		// Abrir un agente desde la pantalla completa: se cierra la pizarra.
		if (mv.full && e.target.closest("#mv-capa [data-agent], [data-view]")) {
			mv.full = false;
			mvCapa("");
		}
	},
	true,
);

document.addEventListener("keydown", e => {
	if (e.key === "Escape" && mv.full) mvPantallaCompleta(false);
});
