// Piezas del sistema de diseño (ver ui/ds.css). Por ahora, el menú que aparece al pedirlo: acciones secundarias y
// filtros viven ahí en lugar de estar todos desplegados. Las opciones usan los mismos data-* de siempre, así que
// los clics los siguen atendiendo los manejadores de cada pantalla.
// La app repinta la pantalla seguido: qué menú está abierto se guarda acá y se vuelve a pintar abierto.
let dsAbierto = "";
/** Cuánto está agrandada la letra (Configuración): lo que se mide en pantalla se divide por esto. */
const dsZoom = () => Number(document.documentElement.style.getPropertyValue("--zoom")) || 1;
/** Un solo scroll: las pantallas de contenido se desplazan enteras. Las de conversación (el campo tiene que quedar
 * abajo) y Configuración mantienen su caja con scroll. */
function dsModo() {
	const app = document.querySelector(".app");
	if (!app) return;
	// La mensajería del Classroom (Consultas y Responder) también es fija en pantallas grandes: se deslizan la lista y la charla.
	// El Tablero también (01/12): es el buscador y la máquina, que llena lo que queda; la página no se desplaza.
	const fija = ["bandeja", "agent", "ceo", "ajustes", "carpeta", "onboarding", "tablero"].includes(view.type) || (view.type === "juan" && Boolean(juanAbierto || juanEnviando)) || (clsMensajeria() && !matchMedia("(max-width:760px)").matches);
	app.classList.toggle("pagina", !fija);
	// Qué clase de pantalla es, en el mismo momento en que se pinta. Antes esto lo hacía solo renderSide, que en la
	// Bandeja corre recién con la próxima actualización de datos: la pantalla cambiaba sola 1 o 2 s después de abrir
	// una charla (y en el celular la barra de arriba desaparecía).
	app.classList.toggle("chat", esVistaDeChat());
	app.classList.toggle("conversando", esVistaDeChat() || (view.type === "bandeja" && Boolean(bwAbierto && bandejaChat)));
}
/** Secciones plegables (<details data-ds-plegado="id">) que quedaron abiertas: se vuelven a pintar abiertas. */
const dsPlegados = new Set();
document.addEventListener("toggle", e => {
	const id = e.target.dataset?.dsPlegado;
	if (id) e.target.open ? dsPlegados.add(id) : dsPlegados.delete(id);
}, true);

/** menuDs("id", { icono | texto, nombre, n, cuerpo, izq, borde }) → el botón y su caja. */
function menuDs(id, { icono = "ellipsis", texto = "", nombre = "", n = 0, cuerpo = "", izq = false, borde = false, seguir = false } = {}) {
	const abierto = dsAbierto === id;
	const dibujo = icono === "ellipsis" ? '<svg class="i" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>' : icono === "filtro" ? '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>' : icono ? ic(icono) : "";
	return `<div class="ds-menu${abierto ? " is-open" : ""}${izq ? " izq" : ""}" data-ds="${id}"${seguir ? " data-ds-seguir" : ""}><button type="button" class="ds-menu__btn${borde ? " con-borde" : ""}" data-ds-btn="${id}" aria-haspopup="true" aria-expanded="${abierto}"${nombre ? ` aria-label="${nombre}" title="${nombre}"` : ""}>${dibujo}${texto ? `<span>${texto}</span>` : ""}${n ? `<span class="ds-menu__n">${n}</span>` : ""}</button><div class="ds-menu__caja">${cuerpo}</div></div>`;
}

// En el celular las tablas se leen como fichas (ds.css): cada celda lleva el nombre de su columna.
let dsTablasPendiente = false;
new MutationObserver(() => {
	if (dsTablasPendiente) return;
	dsTablasPendiente = true;
	queueMicrotask(() => {
		dsTablasPendiente = false;
		for (const tabla of document.querySelectorAll(".app table:not([data-ds-tabla])")) {
			const titulos = [...tabla.querySelectorAll("thead th")].map(th => th.textContent.trim());
			if (!titulos.length) continue;
			tabla.dataset.dsTabla = "";
			for (const fila of tabla.querySelectorAll("tbody tr")) [...fila.children].forEach((celda, i) => (celda.dataset.th = titulos[i] ?? ""));
		}
	});
}).observe(document.documentElement, { childList: true, subtree: true });

function cerrarMenusDs(menos = "") {
	for (const m of document.querySelectorAll(".ds-menu.is-open")) {
		if (m.dataset.ds === menos) continue;
		m.classList.remove("is-open");
		m.querySelector("[data-ds-btn]")?.setAttribute("aria-expanded", "false");
	}
	if (dsAbierto !== menos) dsAbierto = "";
}

// En captura: corre antes que los manejadores de pantalla (que pueden repintar y sacar el nodo).
document.addEventListener(
	"click",
	e => {
		const boton = e.target.closest("[data-ds-btn]");
		if (boton) {
			const menu = boton.closest(".ds-menu");
			const abrir = !menu.classList.contains("is-open");
			cerrarMenusDs(menu.dataset.ds);
			menu.classList.toggle("is-open", abrir);
			boton.setAttribute("aria-expanded", String(abrir));
			dsAbierto = abrir ? menu.dataset.ds : "";
			if (abrir) menu.querySelector(".ds-menu__caja :is(button, a, input, select)")?.focus({ preventScroll: true });
			return;
		}
		const menu = e.target.closest(".ds-menu");
		if (!menu) return cerrarMenusDs();
		// Elegir una opción cierra el menú, salvo en los de filtros (se tocan varios seguidos).
		if (e.target.closest(".ds-menu__caja :is(button, a)") && !menu.hasAttribute("data-ds-seguir")) {
			dsAbierto = "";
			setTimeout(() => menu.classList.remove("is-open"), 0);
		}
	},
	true,
);

// Una opción de menú que abre algo "en el lugar" (un campo para escribir) toca el elemento que está a la vista.
document.addEventListener("click", e => {
	const ir = e.target.closest("[data-ds-ir]");
	if (ir) setTimeout(() => document.querySelector(ir.dataset.dsIr)?.click(), 20);
});

document.addEventListener("keydown", e => {
	const menu = document.querySelector(".ds-menu.is-open");
	if (!menu) return;
	if (e.key === "Escape") {
		e.stopPropagation();
		const boton = menu.querySelector("[data-ds-btn]");
		cerrarMenusDs();
		boton?.focus();
	}
	if (e.key === "ArrowDown" || e.key === "ArrowUp") {
		const items = [...menu.querySelectorAll(".ds-menu__caja :is(button, a, input, select)")];
		if (!items.length) return;
		e.preventDefault();
		const i = items.indexOf(document.activeElement);
		items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
	}
}, true);
