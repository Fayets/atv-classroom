// ---------- Tablero · Máquina de trabajo (estilos en ui/ds-maquina.css; escena 3D en ui/maquina/escena.js) ----------
// Desde el 01/12 la máquina ES el Tablero (antes era una vista del Roadmap): debajo de "¿Qué necesitás hoy?".
// Muestra cómo está trabajando todo Leverage en este momento: Juan IA analiza, el Asistente reparte, las áreas
// trabajan, lo que necesita tu OK se detiene en el control, lo aprobado sale a Entregas y el Roadmap avanza.
//
// La máquina NO es una fuente de datos: todo sale de `state` (lo mismo que ven la Bandeja y el Equipo).
// maquinaModelo() lo traduce a estaciones y paquetes; la escena solo lo dibuja. Un paquete es algo real (un agente
// trabajando, un pedido, una entrega, una consulta a Juan): si no hay trabajo, no hay paquetes y la máquina queda quieta.
// Al entrar se muestra el estado actual, sin repetir lo que ya pasó. Los movimientos salen de comparar un estado con el
// siguiente (un pedido que se aprueba pasa del control a Entregas). Three.js se carga recién al entrar al Tablero.
const maq = { escena: null, cargando: false, error: "", sel: null, siguiendo: "", modo: "general", camara: "lateral", pausa: false, lista: false, firma: "", tema: null, modelo: null, explorar: false };
const maqEnVista = () => view.type === "tablero";

const MAQ_ICONO = '<svg class="maq-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="maq-ico__a"><path d="M9.2 3.5h1.6l.4 1.7 1.3.5 1.5-.9 1.1 1.1-.9 1.5.5 1.3 1.7.4v1.6l-1.7.4-.5 1.3.9 1.5-1.1 1.1-1.5-.9-1.3.5-.4 1.7H9.2l-.4-1.7-1.3-.5-1.5.9-1.1-1.1.9-1.5-.5-1.3-1.7-.4V9.2l1.7-.4.5-1.3-.9-1.5 1.1-1.1 1.5.9 1.3-.5z"/><circle cx="10" cy="10" r="2.2"/></g><g class="maq-ico__b"><path d="M17.2 13.6h1.2l.3 1.1.8.4 1-.6.8.8-.6 1 .4.8 1.1.3v1.2l-1.1.3-.4.8.6 1-.8.8-1-.6-.8.4-.3 1.1h-1.2l-.3-1.1-.8-.4-1 .6-.8-.8.6-1-.4-.8-1.1-.3v-1.2l1.1-.3.4-.8-.6-1 .8-.8 1 .6.8-.4z"/><circle cx="17.8" cy="17.8" r="1.4"/></g></svg>';

const MAQ_ESTADO = { trabaja: "Trabajando", fila: "En fila", espera: "Espera tu OK", listo: "Listo", rechazado: "Rechazado", revision: "Con cambios" };
const maqCorto = (t, n = 90) => {
	const l = String(t ?? "").split("\n")[0].trim();
	return l.length > n ? `${l.slice(0, n - 1).trimEnd()}…` : l;
};

/** El estado de la app, traducido a estaciones y paquetes. */
function maquinaModelo() {
	const ag = state.agents ?? [];
	const asis = ag.find(a => a.role === "asistente");
	const areas = [...new Set(ag.filter(a => a.department && a.role !== "asistente").map(a => a.department))];
	const ahora = Date.now();
	const estacionDe = id => {
		const a = ag.find(x => x.id === id);
		return a?.department ? `area:${a.department}` : a?.role === "asistente" ? "asistente" : null;
	};
	const deHoy = r => (r.decididoAt ? ahora - Date.parse(r.decididoAt) < 86_400_000 : hoyEs(r.at));
	const titulo = r => maqCorto(actionOf(r)?.title ?? r.title, 80);
	const paquetes = [];
	const pensando = (state.juanChats ?? []).filter(c => c.esperando);
	for (const c of pensando) paquetes.push({ id: `juan:${c.id}`, estacion: "juan", estado: "trabaja", titulo: maqCorto(c.mensajes?.filter(m => m.rol === "yo").at(-1)?.texto ?? c.titulo, 80), ref: { tipo: "juan", id: c.id } });
	for (const a of ag.filter(x => x.busy || x.queued)) {
		const orden = ordenDe(a);
		const reciente = orden && orden.from === asis?.id && ahora - Date.parse(orden.at) < 5 * 60_000;
		paquetes.push({ id: `ag:${a.id}`, estacion: a.role === "asistente" ? "asistente" : `area:${a.department}`, estado: a.busy ? "trabaja" : "fila", titulo: maqCorto(orden?.text ?? (a.ahora ? pasoLegible(a.ahora) : "Trabajando"), 80), paso: a.busy && a.ahora ? pasoLegible(a.ahora) : "", quien: a.id, desde: reciente && a.role !== "asistente" ? "asistente" : undefined, ref: { tipo: "agente", id: a.id } });
	}
	for (const r of pending()) paquetes.push({ id: `req:${r.id}`, estacion: "control", estado: "espera", titulo: titulo(r), quien: r.agentId, desde: r.origen === "juan" ? "juan" : estacionDe(r.agentId), ref: { tipo: "pedido", id: r.id } });
	for (const k of proposed()) paquetes.push({ id: `kpi:${k.id}`, estacion: "control", estado: "espera", titulo: `Métrica: ${k.name}`, quien: k.agentId, desde: estacionDe(k.agentId), ref: { tipo: "pedido", id: k.id } });
	for (const r of (state.requests ?? []).filter(x => !["pendiente", "reemplazado"].includes(x.state) && deHoy(x))) {
		const base = { id: `req:${r.id}`, titulo: titulo(r), quien: r.agentId, ref: { tipo: r.file ? "archivo" : "pedido", id: r.id, file: r.file } };
		if (r.state === "aprobado" || r.state === "respondido") paquetes.push({ ...base, estacion: "entregas", estado: "listo", desde: "control", piloto: Boolean(r.porPiloto) });
		else if (r.state === "cambios") paquetes.push({ ...base, estacion: estacionDe(r.agentId) ?? "asistente", estado: "revision" });
		else paquetes.push({ ...base, estacion: "control", estado: "rechazado" });
	}
	// Cada estación muestra hasta 9 paquetes; el resto cuenta en su pantalla y en el detalle.
	const porEstacion = {};
	for (const p of paquetes) p.visible = (porEstacion[p.estacion] = (porEstacion[p.estacion] ?? 0) + 1) <= 9;

	const cuenta = (est, estado) => paquetes.filter(p => p.estacion === est && (!estado || p.estado === estado)).length;
	const asignaciones = (state.comms ?? []).filter(c => c.from === asis?.id && c.to !== "dueno" && hoyEs(c.at));
	const ultimaAsignacion = asignaciones.at(-1);
	const proyecto = rmProyectos().find(r => !rmTerminado(r)) ?? rmProyectos()[0];
	const total = proyecto ? proyecto.pasos.reduce((n, p) => n + p.tareas.length, 0) : 0;
	const hechas = proyecto ? proyecto.pasos.reduce((n, p) => n + p.tareas.filter(t => t.estado === "hecha").length, 0) : 0;
	const esperanOk = cuenta("control", "espera");
	const entregadas = cuenta("entregas");
	// Cada agente es una figura: su pose sale de su estado real.
	const piden = new Set([...pending().map(r => r.agentId), ...proposed().map(k => k.agentId)]);
	const figura = a => ({ id: a.id, nombre: maqCorto(a.name, 22), estado: maqEstadoAgente(a, piden.has(a.id)), pide: piden.has(a.id) });
	const apuntaA = ultimaAsignacion ? estacionDe(ultimaAsignacion.to) : null;
	// Por dónde pasa trabajo ahora (las cintas con pulsos de luz). Nada se mueve si no hay trabajo de verdad.
	const flujos = [];
	for (const d of areas) {
		const gente = ag.filter(a => a.department === d);
		const trabajan = gente.filter(a => a.busy).length;
		if (trabajan || (asis?.busy && apuntaA === `area:${d}`)) flujos.push({ de: "asistente", a: `area:${d}`, fuerza: Math.max(1, trabajan), color: maqColor(d) });
		const esperan = paquetes.filter(p => p.estacion === "control" && p.estado === "espera" && p.desde === `area:${d}`).length;
		if (esperan) flujos.push({ de: `area:${d}`, a: "control", fuerza: esperan, color: maqColor(d) });
	}
	const planes = paquetes.filter(p => p.estacion === "control" && p.estado === "espera" && p.desde === "juan").length;
	if (planes) flujos.push({ de: "juan", a: "control", fuerza: planes });
	const recien = (state.requests ?? []).filter(r => ["aprobado", "respondido"].includes(r.state) && r.decididoAt && ahora - Date.parse(r.decididoAt) < 2 * 60_000).length;
	if (recien) flujos.push({ de: "control", a: "entregas", fuerza: recien });
	const estaciones = [
		{ id: "juan", tipo: "juan", nombre: "Juan IA", sub: "Inteligencia: analiza y propone", activa: pensando.length > 0, pantalla: { titulo: "Juan IA", numero: pensando.length, linea: pensando.length ? "Analizando" : "En espera" } },
		{ id: "asistente", tipo: "coord", nombre: "Asistente", icono: maqIcono(VV_IC.asistente, maqColor("asistente")), sub: "Coordina: interpreta y reparte", activa: Boolean(asis?.busy), apuntaA, color: maqColor("asistente"), agente: asis ? figura(asis) : null, pantalla: { titulo: "Asistente", numero: asignaciones.length, linea: asis?.busy ? "Repartiendo" : "Repartió hoy" } },
		...areas.map(d => {
			const gente = ag.filter(a => a.department === d);
			const trabajan = gente.filter(a => a.busy).length;
			return { id: `area:${d}`, tipo: "area", nombre: nombre(d), icono: maqIcono(VV_IC[d] ?? "users", maqColor(d)), sub: `${gente.length} ${gente.length === 1 ? "agente" : "agentes"}`, activa: trabajan > 0, color: maqColor(d), agentes: gente.map(figura), pantalla: { titulo: nombre(d), numero: trabajan, linea: trabajan ? "trabajando" : "Sin trabajo ahora" } };
		}),
		{ id: "control", tipo: "control", nombre: "Tu OK", icono: maqIcono("hand"), sub: "Lo que no avanza sin vos", activa: esperanOk > 0, pantalla: { titulo: "Tu OK", numero: esperanOk, linea: esperanOk ? "Esperan tu decisión" : "Nada pendiente", alerta: esperanOk > 0 } },
		{ id: "entregas", tipo: "salida", nombre: "Entregas", icono: maqIcono("circle-check"), sub: "Lo terminado hoy", activa: false, pantalla: { titulo: "Entregado hoy", numero: entregadas, linea: entregadas ? "Listo para abrir" : "Todavía nada" } },
		{ id: "roadmap", tipo: "roadmap", nombre: "Roadmap", icono: maqIcono("route"), sub: proyecto ? proyecto.titulo.split(" · ")[0] : "Sin proyecto", activa: false, hitos: proyecto?.pasos.length ?? 0, hitosHechos: proyecto?.pasos.filter(p => p.estado === "aprobado").length ?? 0, enCurso: Boolean(proyecto?.pasos.some(p => p.estado === "en curso")), pct: total ? Math.round((hechas / total) * 100) : 0, proyecto: proyecto?.id, pantalla: { titulo: "Roadmap", numero: total ? `${Math.round((hechas / total) * 100)}%` : "—", linea: proyecto ? maqCorto(proyecto.titulo.split(" · ")[0], 26) : "Sin proyecto" } },
	];
	return { estaciones, paquetes, flujos, trabajando: ag.filter(a => a.busy).length, esperanOk, entregadas, pensando: pensando.length };
}

/** El color de un área en la máquina: el mismo token que usa el Tablero (--d-marketing violeta, --d-ventas verde…).
 * Un área nueva sin token toma uno fijo de respaldo según su nombre. */
const MAQ_RESPALDO = ["#0ea5a4", "#d97706", "#8b5cf6", "#0891b2", "#65a30d", "#db2777"];
function maqColor(clave) {
	const css = getComputedStyle(document.documentElement).getPropertyValue(`--d-${clave}`).trim();
	if (css) return css;
	const n = [...String(clave)].reduce((s, c) => s + c.charCodeAt(0), 0);
	return MAQ_RESPALDO[n % MAQ_RESPALDO.length];
}

/** El ícono que flota sobre cada estación (pedido del dueño, 01/12): el mismo trazo que usa la app (Lucide, en línea
 * o del sprite de index.html) y el color del azulejo: el del área (el mismo del Tablero) o el rojo de los íconos de la app. */
function maqIcono(nombreIcono, color = "") {
	const svg = IV_SVG[nombreIcono] ?? document.getElementById(`i-${nombreIcono}`)?.innerHTML ?? "";
	return svg ? { nombre: nombreIcono, svg, color: color || getComputedStyle(document.documentElement).getPropertyValue("--ic-rojo").trim() || "#e2412f" } : null;
}

/** La pose de la figura de un agente: trabajando, te necesita (tiene algo esperando tu OK), en fila, dormido o libre. */
function maqEstadoAgente(a, pide) {
	return a.busy ? "trabaja" : pide ? "pide" : a.queued ? "fila" : a.asleep ? "duerme" : "libre";
}
const MAQ_POSE = { trabaja: "Trabajando", pide: "Te necesita", fila: "En fila", duerme: "Dormido", libre: "Disponible" };

// ---------- la vista ----------
/** La cáscara es fija (no depende del estado): así repintar el Tablero no rompe el lienzo 3D. Lo que cambia se
 * escribe en sus partes (#maq-resumen, #maq-panel…) desde maquinaActualizar(). */
function maquinaHtml() {
	return `<section class="maq maq--tablero" id="maq" aria-labelledby="maq-t">
	<header class="maq-cab">
		<div class="maq-cab__t"><h2 id="maq-t"><span class="vv-envivo"><i aria-hidden="true"></i>En vivo</span>Tu equipo, trabajando</h2><p id="maq-linea"></p></div>
		<div class="maq-resumen" id="maq-resumen" aria-live="polite"></div>
		<button class="maq-full-salir" data-maq-full aria-label="Salir de pantalla completa">${MAQ_FULL_SALIR}<span>Salir</span></button>
	</header>
	<div class="maq-escena" id="maq-escena">
		<div class="maq-lienzo" id="maq-lienzo" role="img" aria-label="Máquina de trabajo en 3D. Usá «Ver como lista» para recorrerla con el teclado."></div>
		<div class="maq-estado" id="maq-estado"></div>
		<div class="maq-tip" id="maq-tip" hidden></div>
		<div class="maq-aviso-flot" id="maq-aviso" role="status" aria-live="polite"></div>
		<div class="maq-leyenda" id="maq-leyenda"></div>
		<div class="maq-ctrl" id="maq-ctrl"></div>
		<aside class="maq-panel" id="maq-panel" aria-label="Detalle"></aside>
		<div class="maq-lista" id="maq-lista"></div>
	</div>
</section>`;
}
// El Tablero no se desplaza (pantalla fija, 01/12): el dedo y la rueda mueven la cámara directo. Si algún día la máquina
// vuelve a estar en una página que se desplaza, crearMaquina acepta { conScroll, tactil } y el botón "Mover" (maq.explorar).
const maqTactil = () => false;
let maqAvisoTimer = 0;
// "Nombres": los carteles de las estaciones están plegados salvo que los pidas (se recuerda en este navegador). Pasar el
// mouse o tocar una estación muestra el suyo igual.
maq.nombres = (() => {
	try {
		return localStorage.getItem("maq-nombres") === "1";
	} catch {
		return false;
	}
})();
// "Cómo leerla": qué quiere decir cada cosa de la máquina. Se recuerda abierta o cerrada en este navegador.
let maqLeyenda = (() => {
	try {
		return localStorage.getItem("maq-leyenda") === "1";
	} catch {
		return false;
	}
})();
// v2 (01/12, "que explique mejor esa información"): una guía ordenada como el camino del trabajo. Las estaciones salen del
// modelo real (mismo ícono y color que en la máquina); pasar el mouse por una la marca en la máquina y tocarla lleva hasta
// ella. Después los agentes, lo que se mueve, los números de arriba y cómo usarla.
const MAQ_QUE_ES = {
	juan: "Analiza tu negocio y te propone planes. Cuando piensa, su núcleo gira y los datos le orbitan.",
	coord: "Recibe tus pedidos y los reparte: su plato gira hacia el área a la que le dio trabajo.",
	control: "Lo que necesita tu decisión se detiene en fila ante la barrera. La pantalla dice cuántos esperan.",
	salida: "Lo aprobado hoy, listo para abrir. El pizarrón cuenta las entregas del día.",
	roadmap: "Tu proyecto en marcha: cada anillo es un hito (claro = aprobado) y la columna, el % de tareas hechas.",
};
function maqLeyendaHtml() {
	if (maq.lista) return "";
	const boton = `<button class="maq-leyenda__b ${maqLeyenda ? "on" : ""}" data-maq-leyenda aria-expanded="${maqLeyenda}">${icv("eye")}<span>Cómo leerla</span></button>`;
	if (!maqLeyenda) return boton;
	const est = maq.modelo?.estaciones ?? [];
	const azulejo = e => (e.tipo === "juan" ? `<span class="maq-ley-ic is-juan">${juanLogo()}</span>` : e.icono ? `<span class="maq-ley-ic" style="--c:${esc(e.icono.color)}">${icv(e.icono.nombre)}</span>` : "");
	const estacion = e => `<li><button class="maq-ley-est" data-maq-elegir="estacion:${esc(e.id)}" data-maq-resaltar="${esc(e.id)}">${azulejo(e)}<span><b>${esc(e.nombre)}</b><small>${esc(MAQ_QUE_ES[e.tipo] ?? "")}</small></span></button></li>`;
	const areas = est.filter(e => e.tipo === "area");
	const filaAreas = areas.length ? `<li class="maq-ley-areas"><span class="maq-ley-areas__ic">${areas.slice(0, 4).map(azulejo).join("")}</span><span><b>Las áreas</b><small>Cada una con sus agentes en su puesto; su placa brilla cuando alguien trabaja.</small><span class="maq-ley-chips">${areas.map(e => `<button class="maq-ley-chip" data-maq-elegir="estacion:${esc(e.id)}" data-maq-resaltar="${esc(e.id)}"><i style="background:${esc(e.color ?? "")}"></i>${esc(e.nombre)}</button>`).join("")}</span></span></li>` : "";
	const orden = ["juan", "coord"].map(t => est.find(e => e.tipo === t)).filter(Boolean).map(estacion).join("") + filaAreas + ["control", "salida", "roadmap"].map(t => est.find(e => e.tipo === t)).filter(Boolean).map(estacion).join("");
	// los agentes, con una carita como la de sus figuras; lo que se mueve, con su forma
	const caras = new Set(["trabaja", "pide", "fila", "duerme"]);
	const item = (cls, titulo, texto) => `<li><i class="${caras.has(cls) ? `maq-cara maq-cara--${cls}` : `maq-ley maq-ley--${cls}`}" aria-hidden="true"></i><span><b>${titulo}</b> ${texto}</span></li>`;
	return `${boton}<div class="maq-leyenda__c" role="dialog" aria-label="Cómo leer la máquina">
		<header class="maq-ley-cab"><b>Cómo leer la máquina</b><span>El trabajo va de izquierda a derecha: Juan y el Asistente lo arman, las áreas lo hacen, vos lo aprobás y sale.</span><button class="maq-ley-x" data-maq-leyenda aria-label="Cerrar la guía">${ic("x")}</button></header>
		<div class="maq-ley-cols">
			<section><h3>Las estaciones</h3><ul class="maq-ley-ests">${orden}</ul></section>
			<section><h3>Los agentes</h3><ul>${item("trabaja", "Trabajando:", "teclea, sus ojos brillan y su pantalla se llena.")}${item("pide", "Te necesita:", "levanta la mano y se prende una luz roja arriba.")}${item("fila", "En fila:", "espera su turno, mirando alrededor.")}${item("duerme", "Dormido:", "cabeza baja y ojos apagados.")}</ul>
				<h3>Lo que se mueve</h3><ul>${item("pulso", "Luces en las cintas:", "trabajo en curso hacia esa área, de su color.")}${item("sobre", "Tarjeta roja:", "un pedido esperando tu OK.")}${item("hoja", "Hoja:", "algo entregado hoy.")}${item("orbe", "Esfera de luz:", "una consulta que Juan está pensando.")}</ul></section>
		</div>
		<footer class="maq-ley-pie"><span><b>Arriba</b>: cuántos trabajan, cuántas cosas esperan tu OK (te lleva a la Bandeja) y las entregas de hoy.</span><span><b>Usarla</b>: arrastrá para girar · rueda para acercar · «Nombres» muestra qué es cada estación · tocá una estación o un agente para ver el detalle y actuar · pantalla completa abajo a la derecha de la barra.</span></footer>
	</div>`;
}
// Pantalla completa: la máquina con su cabecera ocupa toda la pantalla (y el navegador pasa a pantalla completa si lo deja).
const MAQ_FULL_ENTRAR = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
const MAQ_FULL_SALIR = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';
maq.full = false;
function maqPantallaCompleta(si) {
	maq.full = si;
	try {
		if (si && !document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch?.(() => {});
		if (!si && document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => {});
	} catch {}
	maquinaActualizar();
}
document.addEventListener("fullscreenchange", () => {
	if (!document.fullscreenElement && maq.full) maqPantallaCompleta(false);
});
// pasar el mouse por una estación de la guía la marca en la máquina
document.addEventListener("mouseover", e => {
	const r = e.target.closest?.("[data-maq-resaltar]");
	if (r) maq.escena?.resaltar(r.dataset.maqResaltar);
});
document.addEventListener("mouseout", e => {
	if (e.target.closest?.("[data-maq-resaltar]") && !e.relatedTarget?.closest?.("[data-maq-resaltar]")) maq.escena?.resaltar(null);
});

function maqControlesHtml(m) {
	const seg = (attr, ops, actual) => ops.map(([v, t, i]) => `<button class="${v === actual ? "on" : ""}" aria-pressed="${v === actual}" ${attr}="${v}" ${i ? `aria-label="${t}" data-tip="${t}"` : ""}>${i ? ic(i) : t}</button>`).join("");
	const opciones = m.paquetes.filter(p => p.visible !== false).map(p => `<option value="${esc(p.id)}" ${maq.siguiendo === p.id ? "selected" : ""}>${esc(MAQ_ESTADO[p.estado] ?? "")} · ${esc(maqCorto(p.titulo, 48))}</option>`).join("");
	// "Nombres" va primero: en el celular la barra se desliza y así queda siempre a la vista
	return `${maq.lista ? "" : `<button class="maq-ctrl__b ${maq.nombres ? "on" : ""}" data-maq-nombres aria-pressed="${maq.nombres}" data-tip="${maq.nombres ? "Plegar los nombres de las estaciones" : "Ver qué es cada estación"}">Nombres</button>`}<div class="maq-ctrl__g" role="group" aria-label="Vista">${seg("data-maq-modo", [["general", "General"], ["interna", "Interna"], ["areas", "Por áreas"]], maq.modo)}</div>
		<div class="maq-ctrl__g is-ic" role="group" aria-label="Cámara">${seg("data-maq-cam", [["general", "Vista general", "maximize-2"], ["lateral", "De costado", "monitor"], ["arriba", "Desde arriba", "layout-grid"]], maq.camara)}</div>
		<label class="maq-seguir"><select id="maq-seguir" aria-label="Seguir una tarea" ${opciones ? "" : "disabled"}><option value="">${opciones ? "Seguir una tarea…" : "No hay tareas para seguir"}</option>${opciones}</select></label>
		<button class="maq-ctrl__b ${maq.pausa ? "on" : ""}" data-maq-pausa aria-pressed="${maq.pausa}" data-tip="${maq.pausa ? "Seguir el movimiento" : "Pausar el movimiento (no frena al equipo)"}" aria-label="${maq.pausa ? "Seguir el movimiento" : "Pausar el movimiento"}">${maq.pausa ? ic("chevron-right") : '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'}</button>
		${maqTactil() && !maq.lista ? `<button class="maq-ctrl__b ${maq.explorar ? "on" : ""}" data-maq-explorar aria-pressed="${maq.explorar}">${ic("move")}<span>${maq.explorar ? "Listo" : "Mover"}</span></button>` : ""}
		<button class="maq-ctrl__b ${maq.lista ? "on" : ""}" data-maq-lista aria-pressed="${maq.lista}">${maq.lista ? "Ver en 3D" : "Ver como lista"}</button>
		<button class="maq-ctrl__b ${maq.full ? "on" : ""}" data-maq-full aria-pressed="${maq.full}" aria-label="${maq.full ? "Salir de pantalla completa" : "Pantalla completa"}" data-tip="${maq.full ? "Salir de pantalla completa (Esc)" : "Pantalla completa"}">${maq.full ? MAQ_FULL_SALIR : MAQ_FULL_ENTRAR}</button>`;
}

/** Los contadores de la cabecera: lo que espera tu OK lleva a la Bandeja y las entregas, a "Info sobre entregas". */
function maqResumenHtml(m) {
	const chip = (n, t, cls = "", destino = "") => `<${destino ? "button" : "span"} class="maq-chip ${cls}" ${destino}><b>${n}</b>${t}</${destino ? "button" : "span"}>`;
	return chip(m.trabajando, m.trabajando === 1 ? "trabajando" : "trabajando", m.trabajando ? "vivo" : "") + chip(m.esperanOk, m.esperanOk === 1 ? "espera tu OK" : "esperan tu OK", m.esperanOk ? "rojo" : "", 'data-view="bandeja"') + chip(m.entregadas, m.entregadas === 1 ? "entrega hoy" : "entregas hoy", "", 'data-view="historial" data-hist-tab="info"');
}

/** El detalle de una estación o de un paquete, con las acciones de siempre de la app (aprobar, abrir el chat…). */
function maqPanelHtml(m, sel) {
	if (!sel) return "";
	const cerrar = `<button class="maq-panel__x" data-maq-panel-cerrar aria-label="Cerrar el detalle">${ic("x")}</button>`;
	const fila = p => `<li><button class="maq-fila" data-maq-elegir="paquete:${esc(p.id)}"><i class="maq-punto is-${p.estado}" aria-hidden="true"></i><span><b>${esc(p.titulo)}</b><small>${esc(MAQ_ESTADO[p.estado] ?? "")}${p.quien ? ` · ${esc(who(p.quien))}` : ""}${p.piloto ? " · lo aprobó el piloto" : ""}</small></span></button></li>`;
	if (sel.tipo === "paquete") {
		const p = m.paquetes.find(x => x.id === sel.id);
		if (!p) return `<div class="maq-panel__in">${cerrar}<p class="maq-vacio">Esa tarea ya no está en la máquina: terminó o se movió.</p></div>`;
		const est = m.estaciones.find(e => e.id === p.estacion);
		const acc = [];
		if (p.ref.tipo === "agente") acc.push(`<button class="b go" data-agent="${esc(p.ref.id)}">Abrir conversación</button>`);
		if (p.ref.tipo === "pedido" && p.estado === "espera") acc.push(`<button class="b go" data-ver-pedido="${esc(p.ref.id)}">Revisar y decidir</button>`);
		else if (p.ref.tipo === "pedido") acc.push(`<button class="b" data-ver-pedido="${esc(p.ref.id)}">Ver el pedido</button>`);
		if (p.ref.tipo === "archivo") acc.push(`<button class="b go" data-file="${esc(p.ref.file)}">Ver entregable</button>`);
		if (p.ref.tipo === "juan") acc.push(`<button class="b go" data-maq-juan="${esc(p.ref.id)}">Ver en Juan IA</button>`);
		if (p.quien && p.ref.tipo !== "agente") acc.push(`<button class="b" data-agent="${esc(p.quien)}">Abrir conversación</button>`);
		return `<div class="maq-panel__in">${cerrar}<p class="maq-panel__ojo">Tarea · ${esc(est?.nombre ?? "")}</p><h2>${esc(p.titulo)}</h2><p class="maq-estado-l"><i class="maq-punto is-${p.estado}" aria-hidden="true"></i>${esc(MAQ_ESTADO[p.estado] ?? "")}${p.paso ? ` · ${esc(p.paso)}` : ""}</p>${p.quien ? `<p class="maq-dato">Responsable: <b>${esc(who(p.quien))}</b></p>` : ""}${p.estado === "espera" ? `<p class="maq-dato">Está detenida en el control: no avanza hasta que la apruebes.</p>` : ""}<div class="maq-acc">${acc.join("")}<button class="b" data-maq-seguir-id="${esc(p.id)}">${maq.siguiendo === p.id ? "Dejar de seguir" : "Seguirla"}</button></div></div>`;
	}
	if (sel.tipo === "agente") {
		const a = (state.agents ?? []).find(x => x.id === sel.id);
		if (!a) return `<div class="maq-panel__in">${cerrar}<p class="maq-vacio">Ese agente ya no está en el equipo.</p></div>`;
		const pide = pending().some(r => r.agentId === a.id) || proposed().some(k => k.agentId === a.id);
		const pose = maqEstadoAgente(a, pide);
		const suyos = m.paquetes.filter(p => p.quien === a.id);
		const orden = a.busy ? ordenDe(a) : null;
		const punto = { trabaja: "trabaja", pide: "espera", fila: "fila" }[pose] ?? "";
		return `<div class="maq-panel__in">${cerrar}<p class="maq-panel__ojo">Agente · ${esc(a.department ? nombre(a.department) : "Coordinación")}</p><h2>${esc(a.name)}</h2><p class="maq-estado-l"><i class="maq-punto ${punto ? `is-${punto}` : ""}" aria-hidden="true"></i>${esc(MAQ_POSE[pose])}${a.busy && a.ahora ? ` · ${esc(pasoLegible(a.ahora))}` : ""}</p>${orden?.text ? `<p class="maq-dato">Está con: <b>${esc(maqCorto(orden.text, 140))}</b></p>` : ""}${suyos.length ? `<ul class="maq-tareas">${suyos.map(fila).join("")}</ul>` : ""}<div class="maq-acc"><button class="b go" data-agent="${esc(a.id)}">Abrir conversación</button></div></div>`;
	}
	const e = m.estaciones.find(x => x.id === sel.id);
	if (!e) return "";
	const suyos = m.paquetes.filter(p => p.estacion === e.id);
	let extra = "";
	if (e.tipo === "area") {
		const d = e.id.slice(5);
		const gente = (state.agents ?? []).filter(a => a.department === d);
		const piden = new Set([...pending().map(r => r.agentId), ...proposed().map(k => k.agentId)]);
		extra = `<h3>Agentes</h3><ul class="maq-gente">${gente.map(a => `<li><button class="maq-fila" data-maq-elegir="agente:${esc(a.id)}">${avatar(a, "xs")}<span><b>${esc(a.name)}</b><small>${esc(MAQ_POSE[maqEstadoAgente(a, piden.has(a.id))])}${a.busy && a.ahora ? ` · ${esc(pasoLegible(a.ahora))}` : ""}</small></span>${ic("chevron-right")}</button></li>`).join("")}</ul>`;
	}
	if (e.tipo === "coord") {
		const asis = (state.agents ?? []).find(a => a.role === "asistente");
		const reparto = (state.comms ?? []).filter(c => c.from === asis?.id && c.to !== "dueno").slice(-4).reverse();
		extra = `${reparto.length ? `<h3>Lo último que repartió</h3><ul class="maq-lineas">${reparto.map(c => `<li><b>${esc(who(c.to))}</b> · ${esc(maqCorto(c.text, 70))}<small>${ago(c.at)}</small></li>`).join("")}</ul>` : ""}${asis ? `<div class="maq-acc"><button class="b go" data-agent="${esc(asis.id)}">Abrir conversación</button></div>` : ""}`;
	}
	if (e.tipo === "juan") extra = `<div class="maq-acc"><button class="b go" data-maq-juan="">Ir a Juan IA</button></div>`;
	if (e.tipo === "control" && suyos.some(p => p.estado === "espera")) extra = `<div class="maq-acc"><button class="b" data-view="bandeja">Ir a la Bandeja</button></div>`;
	if (e.tipo === "roadmap") {
		const lista = rmProyectos().filter(r => !rmTerminado(r));
		extra = `<h3>Proyectos en marcha</h3><ul class="maq-lineas">${lista.map(r => {
			const t = r.pasos.reduce((n, p) => n + p.tareas.length, 0);
			const h = r.pasos.reduce((n, p) => n + p.tareas.filter(x => x.estado === "hecha").length, 0);
			const act = r.pasos.find(p => p.estado === "en curso");
			return `<li><button class="maq-fila" data-maq-proyecto="${esc(r.id)}"><span><b>${esc(r.titulo.split(" · ")[0])}</b><small>${t ? `${Math.round((h / t) * 100)} % de las tareas` : "Sin tareas"}${act ? ` · ahora: ${esc(act.titulo)}` : ""}</small></span>${ic("chevron-right")}</button></li>`;
		}).join("") || "<li>No hay proyectos en marcha.</li>"}</ul>`;
	}
	const vacio = { juan: "Juan no está analizando nada ahora.", coord: "El Asistente no está repartiendo nada ahora.", area: "Nadie de esta área está trabajando ahora.", control: "No hay nada esperando tu OK.", salida: "Todavía no se entregó nada hoy.", roadmap: "" }[e.tipo];
	return `<div class="maq-panel__in">${cerrar}<p class="maq-panel__ojo">${esc(e.sub ?? "")}</p><h2>${esc(e.nombre)}</h2>${suyos.length ? `<ul class="maq-tareas">${suyos.map(fila).join("")}</ul>` : vacio ? `<p class="maq-vacio">${vacio}</p>` : ""}${extra}</div>`;
}

/** La misma máquina, como lista: para el teclado, el lector de pantalla y si el navegador no tiene WebGL. */
function maqListaHtml(m) {
	if (!maq.lista) return "";
	const aviso = maq.error === "sin-webgl" ? `<p class="maq-aviso">Este navegador no puede mostrar la máquina en 3D: la ves como lista, con los mismos datos.</p>` : maq.error ? `<p class="maq-aviso">No se pudo armar la vista 3D. <button class="lnk" data-maq-reintentar>Reintentar</button></p>` : "";
	return `${aviso}<ol class="maq-l">${m.estaciones.map(e => {
		const suyos = m.paquetes.filter(p => p.estacion === e.id);
		return `<li class="maq-l__e ${e.activa ? "activa" : ""}"><button class="maq-l__cab" data-maq-elegir="estacion:${esc(e.id)}"><span class="maq-l__n">${esc(String(e.pantalla.numero))}</span><span><b>${esc(e.nombre)}</b><small>${esc(e.pantalla.linea)}</small></span></button>${suyos.length ? `<ul>${suyos.map(p => `<li><button class="maq-fila" data-maq-elegir="paquete:${esc(p.id)}"><i class="maq-punto is-${p.estado}" aria-hidden="true"></i><span><b>${esc(p.titulo)}</b><small>${esc(MAQ_ESTADO[p.estado] ?? "")}</small></span></button></li>`).join("")}</ul>` : ""}</li>`;
	}).join("")}</ol>`;
}

function maquinaActualizar() {
	const raiz = document.getElementById("maq");
	if (!raiz || !maqEnVista()) return;
	const m = maquinaModelo();
	maq.modelo = m;
	const firma = JSON.stringify(m);
	if (maq.escena) {
		if (firma !== maq.firma) maq.escena.actualizar(m);
		if (maq.tema !== temaOscuro()) maq.escena.tema((maq.tema = temaOscuro()));
	}
	maq.firma = firma;
	raiz.classList.toggle("con-panel", Boolean(maq.sel));
	raiz.classList.toggle("pantalla-completa", Boolean(maq.full));
	// .main arma su propia capa (isolation, ds-vivo.css): en pantalla completa tiene que quedar por encima de la barra
	document.documentElement.classList.toggle("maq-pantalla", Boolean(maq.full));
	raiz.classList.toggle("en-lista", maq.lista);
	raiz.classList.toggle("vacia", !m.paquetes.length);
	setHtml("maq-resumen", maqResumenHtml(m));
	setHtml("maq-linea", esc(maqLinea(m)));
	setHtml("maq-ctrl", maqControlesHtml(m));
	setHtml("maq-panel", maqPanelHtml(m, maq.sel));
	setHtml("maq-lista", maqListaHtml(m));
	setHtml("maq-estado", maq.cargando ? `<p>Armando la máquina…</p>` : "");
	setHtml("maq-leyenda", maqLeyendaHtml());
	maqCtrlBorde();
	if (maq.siguiendo && !m.paquetes.some(p => p.id === maq.siguiendo)) {
		maq.siguiendo = "";
		maq.escena?.seguir(null);
	}
}

/** Lo que pasa ahora, en una frase con nombres: "Valentina y Sofía están trabajando · Juan IA está analizando". */
function maqLinea(m) {
	const busy = (state.agents ?? []).filter(a => a.busy).map(a => a.name.split(/\s+/)[0]);
	const quienes = busy.length > 2 ? `${busy.slice(0, 2).join(", ")} y ${busy.length - 2} más` : busy.join(" y ");
	const partes = [];
	if (busy.length) partes.push(`${quienes} ${busy.length === 1 ? "está" : "están"} trabajando`);
	if (m.pensando) partes.push("Juan IA está analizando");
	if (!partes.length) return m.esperanOk ? "Nadie está trabajando ahora: lo que sigue depende de tu OK" : "Tu equipo está tranquilo: no hay trabajo en curso";
	return partes.join(" · ");
}

/** La barra de controles (en el celular se desplaza de costado) se desvanece a la derecha mientras quede algo por ver. */
function maqCtrlBorde() {
	const c = document.getElementById("maq-ctrl");
	if (!c) return;
	if (!c.dataset.oyente) {
		c.dataset.oyente = "1";
		c.addEventListener("scroll", maqCtrlBorde, { passive: true });
	}
	c.classList.toggle("con-mas", c.scrollLeft + c.clientWidth < c.scrollWidth - 2);
}
addEventListener("resize", maqCtrlBorde);

const maqWebgl = () => {
	try {
		const c = document.createElement("canvas");
		return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
	} catch {
		return false;
	}
};

async function maquinaIniciar(lienzo) {
	if (maq.cargando || maq.escena || maq.lista) return;
	if (!maqWebgl()) {
		maq.error = "sin-webgl";
		maq.lista = true;
		return maquinaActualizar();
	}
	maq.cargando = true;
	maquinaActualizar();
	try {
		const { crearMaquina } = await import("/ui/maquina/escena.js");
		maq.cargando = false;
		const actual = document.getElementById("maq-lienzo");
		if (!actual || !maqEnVista()) return;
		maq.escena = crearMaquina(actual, {
			oscuro: temaOscuro(),
			movil: matchMedia("(pointer: coarse)").matches || innerWidth < 760,
			quieto: matchMedia("(prefers-reduced-motion: reduce)").matches,
			vista: maq.camara,
			carteles: maq.nombres,
			tactil: maqTactil(),
			// "Para acercar: Ctrl + rueda": un aviso corto sobre la escena, como en los mapas
			alAviso: texto => {
				const el = document.getElementById("maq-aviso");
				if (!el) return;
				el.textContent = texto;
				el.classList.add("on");
				clearTimeout(maqAvisoTimer);
				maqAvisoTimer = setTimeout(() => el.classList.remove("on"), 1400);
			},
			alElegir: d => {
				maq.sel = d;
				maq.escena?.elegir(d);
				maquinaActualizar();
			},
			alPasar: (d, x, y) => {
				const tip = document.getElementById("maq-tip");
				if (!tip) return;
				const m = maq.modelo;
				const fig = d?.tipo === "agente" ? m?.estaciones.flatMap(e => [...(e.agentes ?? []), ...(e.agente ? [e.agente] : [])]).find(a => a.id === d.id) : null;
				// una estación ya muestra su cartel al pasar el mouse: el globito queda para agentes y tareas
				const texto = d?.tipo === "estacion" ? "" : d?.tipo === "paquete" ? m?.paquetes.find(p => p.id === d.id)?.titulo : fig ? `${fig.nombre} · ${MAQ_POSE[fig.estado]}` : "";
				tip.hidden = !texto;
				if (texto) {
					tip.textContent = maqCorto(texto, 60);
					tip.style.transform = `translate(${Math.round(x + 14)}px, ${Math.round(y + 14)}px)`;
				}
			},
		});
		maq.tema = temaOscuro();
		maq.escena.alPerderContexto(() => {
			maquinaDestruir();
			maq.error = "contexto";
			maq.lista = true;
			maquinaActualizar();
		});
		maq.escena.actualizar(maquinaModelo());
		maq.escena.modo(maq.modo);
		maq.escena.pausar(maq.pausa);
		maq.escena.explorar(maq.explorar);
		if (maq.sel) maq.escena.elegir(maq.sel);
	} catch (e) {
		console.warn("Máquina de trabajo: no se pudo armar la vista 3D", e);
		maq.cargando = false;
		maq.error = "fallo";
		maq.lista = true;
	}
	maquinaActualizar();
}

function maquinaDestruir() {
	maq.escena?.destruir();
	maq.escena = null;
	maq.firma = "";
}

/** Después de cada repintado: si la vista es la máquina, el lienzo 3D vuelve a su lugar (o se arma); si no, se libera. */
function maquinaTrasPintar(el) {
	const lienzo = el.querySelector("#maq-lienzo");
	if (!lienzo) {
		if (maq.escena) maquinaDestruir();
		// saliste del Tablero: se sale también de la pantalla completa
		if (maq.full) {
			maq.full = false;
			document.documentElement.classList.remove("maq-pantalla");
			if (document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => {});
		}
		return;
	}
	if (maq.escena && !lienzo.contains(maq.escena.canvas)) maq.escena.montar(lienzo);
	maq.firma = "";
	if (!maq.escena && !maq.cargando) {
		// cada vez que entrás al Tablero: "De costado", sin nada elegido (pedido del dueño)
		Object.assign(maq, { camara: "lateral", sel: null, siguiendo: "", explorar: false });
		void maquinaIniciar(lienzo);
	}
	maquinaActualizar();
}

document.addEventListener("click", e => {
	const t = e.target.closest("[data-maq-modo],[data-maq-cam],[data-maq-pausa],[data-maq-lista],[data-maq-elegir],[data-maq-panel-cerrar],[data-maq-seguir-id],[data-maq-reintentar],[data-maq-juan],[data-maq-proyecto],[data-maq-explorar],[data-maq-leyenda],[data-maq-nombres],[data-maq-full]");
	if (!t) return;
	const d = t.dataset;
	if ("maqFull" in d) return maqPantallaCompleta(!maq.full);
	// tocar una estación desde la guía: se cierra la guía para ver la estación
	if (d.maqElegir && t.closest(".maq-leyenda")) {
		maqLeyenda = false;
		try {
			localStorage.setItem("maq-leyenda", "0");
		} catch {}
		maq.escena?.resaltar(null);
	}
	if ("maqNombres" in d) {
		maq.nombres = !maq.nombres;
		try {
			localStorage.setItem("maq-nombres", maq.nombres ? "1" : "0");
		} catch {}
		maq.escena?.carteles(maq.nombres);
		return maquinaActualizar();
	}
	if ("maqLeyenda" in d) {
		maqLeyenda = !maqLeyenda;
		try {
			localStorage.setItem("maq-leyenda", maqLeyenda ? "1" : "0");
		} catch {}
		return maquinaActualizar();
	}
	if ("maqJuan" in d) {
		if (d.maqJuan) juanAbierto = d.maqJuan;
		return go({ type: "juan" });
	}
	if (d.maqProyecto) {
		// un proyecto del Roadmap: se abre en su sección
		rmProyecto = d.maqProyecto;
		rmAbierto = null;
		return go({ type: "roadmap" });
	}
	if ("maqExplorar" in d) {
		maq.explorar = !maq.explorar;
		maq.escena?.explorar(maq.explorar);
	} else if (d.maqModo) {
		maq.modo = d.maqModo;
		maq.escena?.modo(maq.modo);
	} else if (d.maqCam) {
		maq.camara = d.maqCam;
		maq.siguiendo = "";
		maq.escena?.seguir(null);
		maq.escena?.camara(maq.camara);
	} else if ("maqPausa" in d) {
		maq.pausa = !maq.pausa;
		maq.escena?.pausar(maq.pausa);
	} else if ("maqLista" in d) {
		maq.lista = !maq.lista;
		if (!maq.lista && (maq.error || !maq.escena)) {
			maq.error = "";
			const l = document.getElementById("maq-lienzo");
			if (l) void maquinaIniciar(l);
		}
	} else if ("maqReintentar" in d) {
		maq.error = "";
		maq.lista = false;
		const l = document.getElementById("maq-lienzo");
		if (l) void maquinaIniciar(l);
	} else if (d.maqElegir) {
		const [tipo, ...resto] = d.maqElegir.split(":");
		maq.sel = { tipo, id: resto.join(":") };
		maq.escena?.elegir(maq.sel);
		if ((tipo === "estacion" || tipo === "agente") && maq.escena && !maq.lista) maq.escena.camara("estacion", maq.sel.id);
	} else if ("maqPanelCerrar" in d) {
		maq.sel = null;
		maq.escena?.elegir(null);
	} else if (d.maqSeguirId) {
		maq.siguiendo = maq.siguiendo === d.maqSeguirId ? "" : d.maqSeguirId;
		maq.escena?.seguir(maq.siguiendo || null);
	}
	maquinaActualizar();
});
document.addEventListener("change", e => {
	if (e.target.id !== "maq-seguir") return;
	maq.siguiendo = e.target.value;
	maq.sel = maq.siguiendo ? { tipo: "paquete", id: maq.siguiendo } : maq.sel;
	maq.escena?.seguir(maq.siguiendo || null);
	maq.escena?.elegir(maq.sel);
	maquinaActualizar();
});
addEventListener("keydown", e => {
	if (e.key !== "Escape" || !maqEnVista()) return;
	// Esc: primero suelta lo elegido; si no hay nada elegido, sale de la pantalla completa (si el navegador no la tomó)
	if (!maq.sel) {
		if (maq.full && !document.fullscreenElement) maqPantallaCompleta(false);
		return;
	}
	maq.sel = null;
	maq.escena?.elegir(null);
	maquinaActualizar();
});
