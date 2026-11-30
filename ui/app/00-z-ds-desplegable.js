// Desplegables propios. Los <select> de la app siguen siendo los mismos (su valor, su "change" y lo que cada pantalla
// hace con eso), pero la lista que se abre ya no es la de Windows o la del teléfono: es una caja con el diseño de la app
// (ds.css, "Desplegables"). En el celular sale como hoja desde abajo. Un <select data-nativo> conserva la lista del
// sistema. Como la app repinta seguido, al elegir se busca el selector que está a la vista (por id, name o data-*).
let dsl = null; // { sel, clave, caja, fondo, ops, activo }

const dslSirve = s => s instanceof HTMLSelectElement && !s.multiple && !(s.size > 1) && !s.disabled && !s.hasAttribute("data-nativo");
const dslEnCelular = () => matchMedia("(max-width:760px)").matches;

function dslClave(sel) {
	if (sel.id) return `#${CSS.escape(sel.id)}`;
	if (sel.name) return `select[name="${CSS.escape(sel.name)}"]`;
	const datos = [...sel.attributes].filter(a => a.name.startsWith("data-")).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join("");
	return datos ? `select${datos}` : "";
}
/** El selector que está a la vista: el mismo, o el que lo reemplazó en el último repintado. */
function dslVivo() {
	if (!dsl) return null;
	if (dsl.sel.isConnected) return dsl.sel;
	const otro = dsl.clave ? document.querySelector(dsl.clave) : null;
	return otro && dslSirve(otro) ? otro : null;
}

/** Qué se está eligiendo, para el título de la hoja del celular y el lector de pantalla. */
function dslTitulo(sel) {
	const propio = sel.getAttribute("aria-label") || sel.title;
	if (propio) return propio;
	const etiqueta = sel.labels?.[0];
	if (etiqueta) {
		const copia = etiqueta.cloneNode(true);
		copia.querySelectorAll("select, small, .i, svg").forEach(n => n.remove());
		const texto = copia.textContent.replace(/\s+/g, " ").trim();
		if (texto) return texto.length > 60 ? `${texto.slice(0, 57)}…` : texto;
	}
	return "Elegí una opción";
}

function dslOpcionHtml(op, i, elegida) {
	// "Píxel X · Cuenta · disparó hoy": lo primero es el nombre; el resto, el detalle en gris.
	const [nombre, ...resto] = op.text.split(" · ");
	const vacia = op.value === "" && i === 0;
	const clases = ["dsl-op", elegida ? "on" : "", op.disabled ? "off" : "", vacia ? "vacia" : ""].filter(Boolean).join(" ");
	return `<div class="${clases}" role="option" id="dsl-op-${i}" data-dsl-i="${i}" aria-selected="${elegida}"${op.disabled ? ' aria-disabled="true"' : ""}><span class="dsl-op__txt"><span>${esc(nombre)}</span>${resto.length ? `<small>${esc(resto.join(" · "))}</small>` : ""}</span><svg class="dsl-op__ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>`;
}

function dslAbrir(sel) {
	dslCerrar(false);
	const hoja = dslEnCelular();
	const ops = [...sel.options];
	let html = "";
	let grupo = null;
	ops.forEach((op, i) => {
		if (op.hidden) return;
		const g = op.parentElement.tagName === "OPTGROUP" ? op.parentElement : null;
		if (g && g !== grupo) html += `<div class="dsl-grupo" role="presentation">${esc(g.label)}</div>`;
		grupo = g;
		html += dslOpcionHtml(op, i, i === sel.selectedIndex);
	});
	const titulo = dslTitulo(sel);
	const caja = document.createElement("div");
	caja.className = `dsl${hoja ? " dsl--hoja" : ""}`;
	caja.innerHTML = `${hoja ? `<div class="dsl-cab"><b>${esc(titulo)}</b><button type="button" class="dsl-cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>` : ""}<div class="dsl-lista" role="listbox" tabindex="-1" aria-label="${esc(titulo)}">${html}</div>`;
	let fondo = null;
	if (hoja) {
		fondo = document.createElement("div");
		fondo.className = "dsl-fondo";
		document.body.append(fondo);
	}
	document.body.append(caja);
	sel.setAttribute("data-dsl-abierto", "");
	dsl = { sel, clave: dslClave(sel), caja, fondo, activo: sel.selectedIndex };
	if (!hoja) dslUbicar();
	dslMarcar(dsl.activo, true);
	requestAnimationFrame(() => caja.classList.add("is-on"));
	caja.querySelector(".dsl-lista").focus({ preventScroll: true });
}

/** En la PC la caja sale pegada al selector: abajo si entra, si no arriba; nunca fuera de la pantalla. */
function dslUbicar() {
	if (!dsl || dsl.caja.classList.contains("dsl--hoja")) return;
	const z = dsZoom();
	// Si el selector va dentro de una pastilla, la caja se alinea con la pastilla entera.
	const r = (dsl.sel.closest(".jx-pastilla, .jsel") ?? dsl.sel).getBoundingClientRect();
	const alto = innerHeight / z, ancho = innerWidth / z;
	const t = { top: r.top / z, bottom: r.bottom / z, left: r.left / z, right: r.right / z, width: r.width / z };
	const caja = dsl.caja;
	// Ancho: el del selector, o el de la opción más larga si es mayor (sin pasar de 520 ni de la pantalla).
	if (!caja.dataset.medida) {
		caja.style.width = "max-content";
		caja.dataset.medida = String(Math.ceil(caja.getBoundingClientRect().width / z) + 8);
	}
	const w = Math.min(Math.max(t.width, Number(caja.dataset.medida), 140), 520, ancho - 32);
	caja.style.width = `${w}px`;
	// Alineada por la izquierda con el selector; si no entra, por la derecha. Siempre a 16 px del borde.
	const izq = t.left + w <= ancho - 16 ? t.left : t.right - w;
	caja.style.left = `${Math.max(16, Math.min(izq, ancho - w - 16))}px`;
	const abajo = alto - t.bottom - 12, arriba = t.top - 12;
	const necesita = Math.min(caja.querySelector(".dsl-lista").scrollHeight + 12, 340);
	const haciaAbajo = abajo >= necesita || abajo >= arriba;
	const max = Math.max(120, Math.min(340, haciaAbajo ? abajo : arriba));
	caja.style.maxHeight = `${max}px`;
	caja.classList.toggle("arriba", !haciaAbajo);
	if (haciaAbajo) {
		caja.style.top = `${t.bottom + 6}px`;
		caja.style.bottom = "";
	} else {
		caja.style.top = "";
		caja.style.bottom = `${alto - t.top + 6}px`;
	}
}

function dslMarcar(i, centrar = false) {
	if (!dsl) return;
	const lista = dsl.caja.querySelector(".dsl-lista");
	lista.querySelector(".dsl-op.activa")?.classList.remove("activa");
	const op = lista.querySelector(`[data-dsl-i="${i}"]`);
	if (!op) return lista.removeAttribute("aria-activedescendant");
	dsl.activo = i;
	op.classList.add("activa");
	lista.setAttribute("aria-activedescendant", op.id);
	const a = op.offsetTop, b = a + op.offsetHeight;
	if (centrar) lista.scrollTop = a - lista.clientHeight / 2 + op.offsetHeight / 2;
	else if (a < lista.scrollTop) lista.scrollTop = a - 4;
	else if (b > lista.scrollTop + lista.clientHeight) lista.scrollTop = b - lista.clientHeight + 4;
}

function dslMover(paso) {
	if (!dsl) return;
	const validas = [...dsl.caja.querySelectorAll(".dsl-op:not(.off)")].map(o => Number(o.dataset.dslI));
	if (!validas.length) return;
	let pos = validas.indexOf(dsl.activo);
	if (paso === "inicio") pos = 0;
	else if (paso === "fin") pos = validas.length - 1;
	else pos = pos < 0 ? 0 : Math.max(0, Math.min(validas.length - 1, pos + paso));
	dslMarcar(validas[pos]);
}

function dslCerrar(devolverFoco = true) {
	if (!dsl) return;
	const { caja, fondo, sel } = dsl;
	dsl = null;
	sel.removeAttribute("data-dsl-abierto");
	caja.remove();
	fondo?.remove();
	const vivo = sel.isConnected ? sel : null;
	if (devolverFoco) vivo?.focus({ preventScroll: true });
}

function dslElegir(i) {
	if (!dsl) return;
	const original = dsl.sel.options[i];
	const sel = dslVivo();
	if (!original || original.disabled || !sel) return dslCerrar(false);
	dslCerrar(false);
	sel.focus({ preventScroll: true });
	// Por valor: si la pantalla se repintó, el índice puede no ser el mismo.
	const nueva = [...sel.options].findIndex(o => o.value === original.value && o.text === original.text);
	const destino = nueva >= 0 ? nueva : [...sel.options].findIndex(o => o.value === original.value);
	if (destino < 0 || destino === sel.selectedIndex) return;
	sel.selectedIndex = destino;
	sel.dispatchEvent(new Event("input", { bubbles: true }));
	sel.dispatchEvent(new Event("change", { bubbles: true }));
}

// Abrir: con el mouse al apretar (así no llega a salir la lista del sistema)…
document.addEventListener("mousedown", e => {
	if (dsl && !dsl.caja.contains(e.target) && e.target !== dsl.sel) dslCerrar(false);
	const sel = e.target.closest?.("select");
	if (e.button !== 0 || !dslSirve(sel)) return;
	e.preventDefault();
	if (dsl?.sel === sel) return dslCerrar();
	sel.focus({ preventScroll: true });
	dslAbrir(sel);
}, true);
// …y con el dedo al soltar, si no fue para desplazar la pantalla.
let dslToque = null;
document.addEventListener("touchstart", e => {
	const sel = e.target.closest?.("select");
	dslToque = dslSirve(sel) ? { sel, x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
	if (dsl && !dsl.caja.contains(e.target) && !dsl.fondo?.contains(e.target) && e.target !== dsl.sel) dslCerrar(false);
}, { capture: true, passive: true });
document.addEventListener("touchend", e => {
	const t = dslToque;
	dslToque = null;
	if (!t || e.target.closest?.("select") !== t.sel) return;
	const p = e.changedTouches[0];
	if (Math.hypot(p.clientX - t.x, p.clientY - t.y) > 10) return;
	e.preventDefault();
	if (dsl?.sel === t.sel) return dslCerrar();
	dslAbrir(t.sel);
}, { capture: true, passive: false });

document.addEventListener("click", e => {
	if (!dsl || !(dsl.caja.contains(e.target) || e.target === dsl.fondo)) return;
	// Lo de la caja es nuestro: que no lo tome el menú (ds-menu) donde puede estar el selector, que se cerraría.
	e.stopImmediatePropagation();
	if (e.target.closest(".dsl-cerrar") || e.target === dsl.fondo) return dslCerrar();
	const op = e.target.closest(".dsl-op");
	if (op) dslElegir(Number(op.dataset.dslI));
}, true);

document.addEventListener("keydown", e => {
	if (!dsl) {
		// Con el teclado, el selector se abre como siempre: Enter, espacio, F4 o Alt + flecha.
		const sel = e.target;
		if (!dslSirve(sel)) return;
		if (e.key === "Enter" || e.key === " " || e.key === "F4" || (e.altKey && (e.key === "ArrowDown" || e.key === "ArrowUp"))) {
			e.preventDefault();
			dslAbrir(sel);
		}
		return;
	}
	const teclas = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8, Home: "inicio", End: "fin" };
	if (e.key in teclas || e.key === "Enter" || e.key === " " || e.key === "Escape") e.stopImmediatePropagation();
	if (e.key in teclas) {
		e.preventDefault();
		return dslMover(teclas[e.key]);
	}
	if (e.key === "Enter" || e.key === " ") {
		e.preventDefault();
		return dslElegir(dsl.activo);
	}
	if (e.key === "Escape") {
		e.preventDefault();
		return dslCerrar();
	}
	if (e.key === "Tab") return dslCerrar();
	// Escribir la primera letra salta a la opción que empieza así.
	if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
		const ops = [...dsl.caja.querySelectorAll(".dsl-op:not(.off)")];
		const desde = ops.findIndex(o => Number(o.dataset.dslI) === dsl.activo);
		const letra = e.key.toLocaleLowerCase("es");
		const orden = [...ops.slice(desde + 1), ...ops.slice(0, desde + 1)];
		const hay = orden.find(o => o.textContent.trim().toLocaleLowerCase("es").startsWith(letra));
		if (hay) dslMarcar(Number(hay.dataset.dslI));
	}
}, true);

document.addEventListener("mousemove", e => {
	const op = dsl && e.target.closest?.(".dsl-op:not(.off)");
	if (op && Number(op.dataset.dslI) !== dsl.activo) dslMarcar(Number(op.dataset.dslI));
}, true);

// Si se desplaza la pantalla, la caja de la PC acompaña al selector; si el selector sale de la vista, se cierra.
let dslAcomodo = 0;
document.addEventListener("scroll", e => {
	if (!dsl || dsl.caja.classList.contains("dsl--hoja") || dsl.caja.contains(e.target) || dslAcomodo) return;
	dslAcomodo = requestAnimationFrame(() => {
		dslAcomodo = 0;
		if (!dsl) return;
		const r = dsl.sel.getBoundingClientRect();
		if (!dsl.sel.isConnected || r.bottom < 0 || r.top > innerHeight) return dslCerrar(false);
		dslUbicar();
	});
}, true);
addEventListener("resize", () => {
	if (dsl && !dsl.caja.classList.contains("dsl--hoja")) dslCerrar(false);
});
