// ---------- Classroom: el piloto que contesta a los clientes ----------
// Corre en el servidor del classroom; acá se ve qué hizo hoy, lo que quedó para el equipo y el modo de cada coach.
// El classroom se abre en el navegador de Leverage, al costado, y queda abierto aunque cambies de vista.
const MODOS_CLS = [["apagado", "Apagado"], ["borrador", "Borrador"], ["automatico", "Automático"]];
const CLS_DEFECTO = "https://classroom.atvos.io";

async function cargarClassroom() {
	const r = await api("/classroom/piloto");
	extra.classroom = await r.json().catch(() => ({ conectado: false, error: "No respondió" }));
	renderBody();
}

function abrirEnNavegador(url) {
	const dock = document.getElementById("dock");
	if (!dock.firstChild) {
		store("webUrl", url);
		dock.innerHTML = webHtml();
	} else {
		const web = document.getElementById("web");
		if (web && web.getURL?.() !== url) web.loadURL(url);
	}
	dock.classList.add("open", "ancho");
	document.querySelector(".app").classList.add("docked", "cls");
}

/** Al entrar a la vista se abre el classroom, salvo que el navegador ya esté en él (no se pierde donde estabas). */
function abrirClassroom() {
	if (!IN_APP) return;
	const base = extra.classroom?.url ?? CLS_DEFECTO;
	const web = document.getElementById("web");
	const actual = web?.getURL?.() ?? "";
	abrirEnNavegador(actual.startsWith(base) ? actual : `${base}/mensajes`);
}

// ---------- Responder: buscar al cliente, ver su chat y pedirle a Juan IA la respuesta ----------
let clsTab = stored("clsTab", "consultas");
let clsConsultas = null;
let clsFiltro = stored("clsFiltro", "sin");
let clsConsulta = null;
let clsResultados = null;
let clsSel = null;
// En el celular el chat abierto ocupa la pantalla (como Mensajes en el Classroom); con la flecha, o con "atrás" del
// teléfono, se vuelve a la lista.
let clsAbierta = false;
function abrirPantallaCls() {
	if (!clsAbierta && matchMedia("(max-width:760px)").matches) history.pushState({ cls: true }, "");
	clsAbierta = true;
}
function cerrarPantallaCls() {
	if (!clsAbierta) return;
	clsAbierta = false;
	lastBody = "";
	if (view.type === "classroom") renderBody();
}
addEventListener("popstate", cerrarPantallaCls);
let clsChat = null;
let clsError = "";
let clsBuscarEn = 0;
let clsSondeo = null;
// La respuesta de Juan IA se lee entera en la charla; "Editar" la vuelve un campo que crece con el texto.
let clsEditando = false;
// Lo que se está armando para el equipo o el Roadmap desde este chat (una ficha dentro de la charla).
let clsPanel = null;
// Mensajes que se mandaron y todavía no confirmó el classroom: se ven enseguida, en gris.
let clsSaliendo = [];

// Lo que se hizo desde cada chat (pedidos a agentes, tareas del Roadmap) y las sugerencias que dejaste de lado.
// Se guarda en esta compu: el classroom no sabe de tu equipo, y así cada chat recuerda qué salió de él.
let clsVinculos = stored("clsVinculos", {});
let clsDescartadas = stored("clsDescartadas", []);
const vinculosDe = id => (clsVinculos[id] ??= []);
const guardarVinculos = () => store("clsVinculos", clsVinculos);

async function buscarClientesCls(q) {
	const yo = ++clsBuscarEn;
	const r = await api(`/classroom/clientes?buscar=${encodeURIComponent(q)}`);
	const d = await r.json().catch(() => ({}));
	if (yo !== clsBuscarEn) return;
	clsResultados = r.ok ? (d.clientes ?? []) : [];
	const caja = document.getElementById("cls-resultados");
	if (caja) caja.innerHTML = resultadosClsHtml();
	else if (view.type === "classroom") renderBody();
}

/** Desde un pedido de la Bandeja o del Tablero: abre Responder con ese cliente y su respuesta armada. */
async function abrirRespuestaCls(nombre) {
	clsTab = "responder";
	store("clsTab", clsTab);
	store("clsBuscar", nombre);
	go({ type: "classroom" });
	await buscarClientesCls(nombre);
	const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
	const c = (clsResultados ?? []).find(x => norm(x.nombre) === norm(nombre)) ?? (clsResultados ?? [])[0];
	if (c) await abrirClienteCls(c.cliente_id, c.nombre);
}

async function abrirClienteCls(id, nombre) {
	clsSel = { id: Number(id), nombre };
	clsChat = null;
	clsError = "";
	clsEditando = false;
	clsPanel = null;
	clsSaliendo = [];
	abrirPantallaCls();
	renderBody();
	await cargarChatCls({ abajo: true });
}

/** Trae el chat abierto. Si estabas leyendo más arriba, no te baja: te avisa que hay mensajes nuevos. */
async function cargarChatCls({ abajo = false } = {}) {
	if (!clsSel) return;
	const pedido = clsSel.id;
	const r = await api(`/classroom/chat?cliente_id=${pedido}`);
	const d = await r.json().catch(() => ({}));
	if (clsSel?.id !== pedido) return;
	const antes = clsChat?.chat?.mensajes?.length ?? 0;
	if (!r.ok) clsError = d.error ?? "El classroom no devolvió el chat.";
	else {
		clsChat = d;
		clsError = "";
		// Lo que ya llegó al classroom deja de estar "saliendo".
		const textos = new Set((d.chat?.mensajes ?? []).map(m => m.texto));
		clsSaliendo = clsSaliendo.filter(s => !textos.has(s.texto));
	}
	if (clsTab === "consultas" && clsConsulta?.marca?.estado === "armando" && d.estado === "listo" && clsConsulta.marca.quien === clsConsultasYo) {
		clsConsulta.marca.estado = "lista";
		void marcarConsulta("marcar", "lista").then(cargarConsultas);
	}
	clearTimeout(clsSondeo);
	// Con el chat abierto se mira cada 10 segundos (cada 6 mientras Juan IA arma la respuesta): así llega lo que contesta el cliente.
	if (view.type === "classroom" && (clsTab === "consultas" || clsTab === "responder")) clsSondeo = setTimeout(sondearCls, clsChat?.estado === "armando" ? 6000 : 10000);
	if (view.type !== "classroom") return;
	const caja = document.getElementById("cls-msgs");
	const alFinal = abajo || !caja || caja.scrollHeight - caja.scrollTop - caja.clientHeight < 80;
	renderBody();
	const nuevos = (clsChat?.chat?.mensajes?.length ?? 0) - antes;
	requestAnimationFrame(() => {
		if (alFinal) bajarChatCls();
		else if (nuevos > 0 && antes) avisarNuevosCls(nuevos);
	});
}

function sondearCls() {
	if (view.type !== "classroom" || document.hidden) {
		clsSondeo = setTimeout(sondearCls, 10000);
		return;
	}
	if (clsTab === "consultas") void cargarConsultas();
	if (clsTab === "responder" && clsResultados) void buscarClientesCls(stored("clsBuscar", ""));
	if (clsSel && (clsAbierta || !matchMedia("(max-width:760px)").matches)) void cargarChatCls();
	else clsSondeo = setTimeout(sondearCls, 10000);
}

function bajarChatCls() {
	const m = document.getElementById("cls-msgs");
	if (m) m.scrollTop = m.scrollHeight;
	document.getElementById("cls-nuevos")?.remove();
}

function avisarNuevosCls(n) {
	const pie = document.querySelector(".cls-chat .cls-pie");
	if (!pie) return;
	document.getElementById("cls-nuevos")?.remove();
	pie.insertAdjacentHTML("afterbegin", `<button type="button" class="cls-nuevos" id="cls-nuevos" data-cls-bajar>${n === 1 ? "1 mensaje nuevo" : `${n} mensajes nuevos`}${ic("chevron-down")}</button>`);
}

// Al llegar abajo de la charla, el aviso de mensajes nuevos ya no hace falta.
document.addEventListener("scroll", e => {
	if (e.target.id !== "cls-msgs") return;
	const m = e.target;
	if (m.scrollHeight - m.scrollTop - m.clientHeight < 40) document.getElementById("cls-nuevos")?.remove();
}, true);

/** La cara de un cliente: sus iniciales en un color que sale del nombre, así cada uno se reconoce de un vistazo. */
function caraCls(nombre) {
	let h = 0;
	for (const ch of String(nombre ?? "")) h = (h * 31 + ch.codePointAt(0)) >>> 0;
	return `<span class="cls-cara t${h % 6}">${esc(initials(nombre))}</span>`;
}

/** "14:05" si fue hoy, "ayer", o el día. */
function cuandoCls(iso) {
	if (!iso) return "";
	const d = new Date(iso);
	const hoy = new Date();
	if (d.toDateString() === hoy.toDateString()) return d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
	if (new Date(hoy - 864e5).toDateString() === d.toDateString()) return "ayer";
	return d.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

function resultadosClsHtml() {
	if (clsResultados === null) return `<p class="muted spad">Buscando…</p>`;
	if (!clsResultados.length) return `<p class="muted spad">No encontré clientes con ese nombre.</p>`;
	return clsResultados
		.map(c => {
			const u = c.ultimo;
			const previa = u ? `${u.de === "cliente" ? "" : "Vos: "}${u.texto ?? ""}` : [c.grupo, c.coach ? `con ${c.coach}` : ""].filter(Boolean).join(" · ");
			return `<button class="cls-cli ${clsSel?.id === c.cliente_id ? "on" : ""} ${c.sin_leer ? "sin-leer" : ""}" data-cls-cliente="${c.cliente_id}" data-nombre="${esc(c.nombre)}">${caraCls(c.nombre)}<span class="cls-txt"><span class="cls-cli-top"><b>${esc(c.nombre)}</b>${u ? `<time>${esc(cuandoCls(u.cuando))}</time>` : ""}</span><small>${esc(previa)}</small></span>${c.sin_leer ? `<span class="cls-sinleer" aria-label="${c.sin_leer} sin leer">${c.sin_leer}</span>` : ""}</button>`;
		})
		.join("");
}

function mensajeClsHtml(m, saliendo = false) {
	const delCliente = m.de === "cliente";
	const adj = (m.adjuntos ?? []).map(a => `<button class="cls-adj" data-cls-url="${esc(a.url)}">${ic("file-text")}<span>${esc(a.nombre)}</span></button>`).join("");
	const looms = (m.looms ?? []).map(u => `<button class="cls-adj" data-cls-url="${esc(u)}">${ic("video")}<span>Loom</span></button>`).join("");
	const hora = m.cuando ? new Date(m.cuando).toLocaleString("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
	return `<div class="cls-msg ${delCliente ? "" : "eq"} ${saliendo ? "saliendo" : ""}"><small><b>${esc(delCliente ? (clsChat?.chat?.cliente?.nombre ?? "Cliente") : m.de)}</b> ${saliendo ? "Enviando…" : esc(hora)}</small>${m.texto ? `<div class="cls-burbuja">${inline(m.texto)}</div>` : ""}${adj || looms ? `<div class="cls-adjs">${adj}${looms}</div>` : ""}</div>`;
}

// ---------- Lo que sale de un chat hacia el resto de Leverage ----------
// Juan IA lee el chat y, si es de un área del equipo, propone pasárselo a quien corresponde. Si el mismo tema se repite
// en varias consultas, propone sumarlo al Roadmap (algo para resolver de una vez para todos). Nada sale sin tu clic.
const TEMAS_CLS = [
	{ clave: "anuncios", nombre: "anuncios", re: /anuncio|leads?\b|campa[ñn]a|presupuesto|\bads\b|pauta/i, area: "marketing", pedido: (n, q) => `Revisá los anuncios de ${n}\nEs cliente del Classroom y escribió: «${q}». Decime qué cambiamos y armá el plan.`, tarea: "Clase para clientes: cómo leer los resultados de los anuncios" },
	{ clave: "landing", nombre: "la landing", re: /landing|formulario|p[aá]gina de venta/i, area: "sistemas", pedido: (n, q) => `Revisá la landing de ${n}\nEs cliente del Classroom y escribió: «${q}». Pasame qué cambiarías.`, tarea: "Plantilla de landing para los clientes" },
	{ clave: "contenido", nombre: "contenido", re: /historias?\b|reels?\b|contenido|gui[oó]n|lanzamiento/i, area: "contenido", pedido: (n, q) => `Armá ejemplos de contenido para ${n}\nEs cliente del Classroom y escribió: «${q}».`, tarea: "Ejemplos de secuencias de historias para lanzamientos" },
	{ clave: "precio", nombre: "precios", re: /precio|cobrar|oferta|programa grupal|d[oó]lares|usd/i, area: "ventas", pedido: (n, q) => `Prepará una guía de precio para ${n}\nEs cliente del Classroom y escribió: «${q}».`, tarea: "Guía de precios para programas grupales" },
];
const temaDe = texto => TEMAS_CLS.find(t => t.re.test(texto ?? ""));
const quienesCls = () => (state.agents ?? []).filter(a => a.connected !== false && !["juan", "jeremy", "revisor"].includes(a.role));
const agenteDeArea = area => state.agents?.find(a => a.role === "captain" && a.department === area) ?? state.agents?.find(a => a.department === area) ?? state.agents?.find(a => a.role === "asistente");
const etiquetaAgente = a => `${a.name}${a.title ? ` · ${a.title}` : a.department ? ` · ${nombre(a.department)}` : ""}`;
const roadmapsCls = () => (state.roadmaps?.length ? state.roadmaps : state.roadmap ? [state.roadmap] : []);
function tareaRoadmapCls(id) {
	for (const r of roadmapsCls()) for (const p of r.pasos ?? []) for (const t of p.tareas ?? []) if (t.id === id) return { r, p, t };
	return null;
}
function buscarTareaCls(texto) {
	for (const r of roadmapsCls()) for (const p of r.pasos ?? []) for (const t of p.tareas ?? []) if (t.texto === texto) return { r, p, t };
	return null;
}
const corto = (t, n = 80) => (String(t ?? "").length > n ? `${String(t).slice(0, n - 1).trimEnd()}…` : String(t ?? ""));

/** El pedido que dejó el agente por lo que le pediste desde este chat (el primero suyo después de pedírselo). */
function pedidoDeVinculo(v) {
	if (v.pedido) return state.requests?.find(r => r.id === v.pedido) ?? null;
	return (state.requests ?? []).filter(r => r.agentId === v.agentId && Date.parse(r.at) >= Date.parse(v.at) - 1000).sort((a, b) => a.at.localeCompare(b.at))[0] ?? null;
}

function eventoClsHtml(v) {
	if (v.tipo === "roadmap") {
		const x = v.tareaId ? tareaRoadmapCls(v.tareaId) : null;
		const estado = !x ? "Ya no está en el Roadmap" : x.t.estado === "hecha" ? "Hecha" : `Pendiente · hito ${x.p.n}`;
		return `<div class="cls-evento"><span class="cls-evento__ic">${ic("route")}</span><span class="cls-evento__txt"><b>Sumaste al Roadmap</b><span>«${esc(corto(v.texto, 90))}»</span></span><span class="cls-evento__estado ${x?.t.estado === "hecha" ? "ok" : ""}">${esc(estado)}</span><button class="linkb" data-view="roadmap">Ver en el Roadmap</button></div>`;
	}
	const a = state.agents?.find(x => x.id === v.agentId);
	const r = pedidoDeVinculo(v);
	const ESTADOS = { pendiente: "Espera tu OK", aprobado: r?.porPiloto ? "Aprobado por el piloto" : "Aprobado", cambios: "Lo está corrigiendo", reemplazado: "Lo está corrigiendo", rechazado: "Lo dejaste de lado" };
	const estado = r ? (ESTADOS[r.state] ?? r.state) : a?.busy ? "Trabajando" : "Recibido";
	const clase = r?.state === "pendiente" ? "espera" : r?.state === "aprobado" ? "ok" : !r && a?.busy ? "vivo" : "";
	const bots = r?.state === "pendiente" ? `<button class="b" data-ver-pedido="${esc(r.id)}">Ver</button><button class="b go" data-approve="${esc(r.id)}">Aprobar</button>` : `<button class="linkb" data-agent="${esc(v.agentId)}">Abrir su chat</button>`;
	const extraRm = v.tareaId ? `<small>También en el Roadmap${tareaRoadmapCls(v.tareaId)?.t.estado === "hecha" ? " · hecha" : ""}</small>` : "";
	return `<div class="cls-evento">${a ? avatar(a, "sm") : `<span class="cls-evento__ic">${ic("users")}</span>`}<span class="cls-evento__txt"><b>Le pediste a ${esc(a?.name ?? "tu equipo")}</b><span>«${esc(corto(r?.title ?? v.texto.split("\n")[0], 90))}»</span>${extraRm}</span><span class="cls-evento__estado ${clase}">${esc(estado)}</span><span class="cls-evento__bots">${bots}</span></div>`;
}

/** Lo que Juan IA propone hacer con este chat. Una sola cosa por vez, y nunca lo que ya hiciste o descartaste. */
function sugerenciaCls() {
	if (!clsSel || !clsChat?.chat) return null;
	const delCliente = (clsChat.chat.mensajes ?? []).filter(m => m.de === "cliente").slice(-3).map(m => m.texto).join(" ");
	const tema = temaDe(`${clsConsulta?.que ?? ""} ${delCliente}`);
	if (!tema) return null;
	const hechos = vinculosDe(clsSel.id);
	const fuera = clave => clsDescartadas.includes(`${clsSel.id}:${clave}`);
	const a = agenteDeArea(tema.area);
	if (a && !hechos.some(v => v.tipo === "agente") && !fuera(`agente-${tema.clave}`)) return { clave: `agente-${tema.clave}`, tipo: "agente", tema, agente: a };
	const repetidas = (clsConsultas?.consultas ?? []).filter(q => tema.re.test(q.que)).length;
	if (repetidas >= 2 && !buscarTareaCls(tema.tarea) && !hechos.some(v => v.tipo === "roadmap") && !fuera(`roadmap-${tema.clave}`)) return { clave: `roadmap-${tema.clave}`, tipo: "roadmap", tema, repetidas };
	return null;
}

function sugerenciaClsHtml() {
	const s = sugerenciaCls();
	if (!s || clsPanel) return "";
	const texto = s.tipo === "agente" ? `Esto es de ${s.tema.nombre}. ¿Se lo pasamos a <b>${esc(s.agente.name)}</b>${s.agente.title ? ` (${esc(s.agente.title)})` : ""} para que lo revise?` : `Ya van <b>${s.repetidas} consultas</b> sobre ${s.tema.nombre}. ¿Sumamos al Roadmap «${esc(s.tema.tarea)}», así queda resuelto para todos?`;
	return `<div class="cls-sug"><span class="cls-sug__marca">Juan IA · sugerencia</span><p>${texto}</p><div class="cls-sug__bots"><button class="b ghost" data-cls-sug-no="${s.clave}">Ahora no</button><button class="b go" data-cls-sug-si="${s.clave}">Preparar el pedido</button></div></div>`;
}

/** La ficha para pedírselo al equipo o sumarlo al Roadmap: se ve dentro de la charla, con todo editable. */
function panelClsHtml() {
	const p = clsPanel;
	if (!p) return "";
	if (p.tipo === "roadmap") {
		const r = roadmapsCls().find(x => x.pasos?.some(y => y.estado !== "aprobado"));
		if (!r) return `<div class="cls-panel"><b class="cls-panel__tit">Sumar al Roadmap</b><p class="muted">No hay un proyecto en marcha en el Roadmap. Creá uno desde Roadmap y volvé.</p><div class="cls-panel__bots"><button class="b ghost" data-cls-panel-x>Cerrar</button><button class="b" data-view="roadmap">Ir al Roadmap</button></div></div>`;
		const pasos = r.pasos.filter(y => y.estado !== "aprobado");
		const elegido = p.paso ?? pasos.find(y => y.estado === "en curso")?.n ?? pasos[0].n;
		return `<form class="cls-panel" id="cls-panel" data-tipo="roadmap"><b class="cls-panel__tit">${ic("route")}Sumar al Roadmap</b>
			<label class="cls-panel__campo"><span>Hito de «${esc(r.titulo)}»</span><select id="cls-panel-paso">${pasos.map(y => `<option value="${y.n}" ${y.n === elegido ? "selected" : ""}>${y.n}. ${esc(y.titulo)}</option>`).join("")}</select></label>
			<label class="cls-panel__campo"><span>La tarea</span><textarea id="cls-panel-texto" rows="2">${esc(p.texto)}</textarea></label>
			<div class="cls-panel__bots"><button type="button" class="b ghost" data-cls-panel-x>Cancelar</button><button class="b go" type="submit">Sumar al Roadmap</button></div></form>`;
	}
	const gente = quienesCls();
	const r = roadmapsCls().find(x => x.pasos?.some(y => y.estado === "en curso"));
	const hito = r?.pasos.find(y => y.estado === "en curso");
	return `<form class="cls-panel" id="cls-panel" data-tipo="agente"><b class="cls-panel__tit">${ic("users")}Pedirle al equipo</b>
		<label class="cls-panel__campo"><span>Para</span><select id="cls-panel-agente">${gente.map(a => `<option value="${esc(a.id)}" ${a.id === p.agentId ? "selected" : ""}>${esc(etiquetaAgente(a))}</option>`).join("")}</select></label>
		<label class="cls-panel__campo"><span>El pedido</span><textarea id="cls-panel-texto" rows="3">${esc(p.texto)}</textarea></label>
		${hito ? `<label class="cls-panel__check"><input type="checkbox" id="cls-panel-rm" ${p.conRoadmap ? "checked" : ""}><span>Sumarlo también como tarea del Roadmap (hito ${hito.n}, «${esc(hito.titulo)}»). Cuando apruebes lo que entregue, la tarea queda hecha.</span></label>` : ""}
		<div class="cls-panel__bots"><button type="button" class="b ghost" data-cls-panel-x>Cancelar</button><button class="b go" type="submit">Pedírselo</button></div></form>`;
}

function respuestaClsHtml() {
	const d = clsChat;
	if (!d) return "";
	const quien = d.quien ?? "vos";
	if (d.estado === "armando") return `<div class="cls-resp armando"><b>Juan IA está armando la respuesta</b><small>Lee el chat, abre lo que mandó adjunto y transcribe los Looms. Puede tardar unos minutos.</small></div>`;
	const fallo = d.estado === "fallo" ? `<div class="soft-note">Juan IA terminó sin dejar la respuesta. Mirá su chat para ver qué pasó, o probá de nuevo.</div>` : "";
	const b = d.borrador;
	if (!b) return fallo;
	// Entera, sin caja con scroll: crece con el texto y se lee bajando por la charla.
	const cuerpo = clsEditando ? `<textarea id="cls-texto" class="cls-resp-edit" aria-label="Respuesta para ${esc(clsSel?.nombre ?? "el cliente")}">${esc(b.texto)}</textarea>` : `<div class="cls-resp-txt">${md(b.texto)}</div>`;
	return `${fallo}<div class="cls-resp"><div class="cls-resp-top"><b>Respuesta armada</b><span class="sp"></span><small>solo la ves vos</small></div>
	${cuerpo}
	${b.explicacion ? `<div class="cls-porque"><b>Qué le estás diciendo, en simple</b><span>${inline(b.explicacion)}</span></div>` : ""}
	<div class="cls-resp-acc"><button class="b ghost" data-cls-editar>${clsEditando ? "Listo" : "Editar"}</button><button class="b ghost" data-cls-otra>Pedir otra</button><button class="b ghost" data-cls-descartar="${clsSel?.id}">Descartar</button><span class="sp"></span><button class="b go" data-cls-mandar="${clsSel?.id}">Mandar como ${esc(quien)}</button></div></div>`;
}

function responderHtml() {
	const izq = `<section class="cls-buscar"><label class="cls-lbl"><span class="tbvh">Buscar un cliente</span><span class="cls-lupa">${ic("search")}<input id="cls-buscar" placeholder="Buscar un cliente" autocomplete="off" value="${esc(stored("clsBuscar", ""))}"></span></label><div id="cls-resultados" class="cls-lista">${resultadosClsHtml()}</div></section>`;
	if (!clsSel) return `<div class="cls-resp-grid">${izq}<section class="cls-chat vacio"><div class="empty"><b>Elegí un cliente</b>Vas a ver su chat y, con un botón, Juan IA te arma la respuesta correcta para que la mandes vos.</div></section></div>`;
	return `<div class="cls-resp-grid ${clsAbierta ? "abierta" : ""}">${izq}${chatPaneHtml()}</div>`;
}

/** La caja de abajo: escribirle al cliente, pedirle la respuesta a Juan IA, o llevarlo al equipo o al Roadmap. */
function cajaClsHtml(bloqueada, armando) {
	const nombreCorto = (clsSel?.nombre ?? "").split(/\s+/)[0];
	const juan = `<button type="button" class="cls-accion cls-accion--juan" data-cls-armar ${armando || bloqueada || !clsChat ? "disabled" : ""} data-tip="Juan IA lee todo, también los Looms y los adjuntos, y la escribe en tu voz"><span class="cls-j" aria-hidden="true">J</span><span>${armando ? "Armando…" : `<span class="cls-largo">Armar con </span>Juan IA`}</span></button>`;
	const equipo = `<button type="button" class="cls-accion" data-cls-panel="agente" data-tip="Pedirle al equipo" aria-label="Pedirle al equipo">${ic("users")}<span>Equipo</span></button>`;
	const roadmap = `<button type="button" class="cls-accion" data-cls-panel="roadmap" data-tip="Sumar al Roadmap" aria-label="Sumar al Roadmap">${ic("route")}<span>Roadmap</span></button>`;
	return `<form class="cls-caja" id="cls-form"><label class="tbvh" for="cls-escribir">Mensaje para ${esc(clsSel?.nombre ?? "el cliente")}</label><textarea id="cls-escribir" rows="1" placeholder="${bloqueada ? "La está respondiendo otra persona" : `Escribile a ${esc(nombreCorto || "tu cliente")}…`}" ${bloqueada ? "disabled" : ""}></textarea><div class="cls-caja__pie">${juan}${equipo}${roadmap}<span class="sp"></span><button class="cls-enviar" type="submit" aria-label="Mandar" ${bloqueada ? "disabled" : ""}>${ic("arrow-up")}</button></div></form>`;
}

function chatPaneHtml() {
	if (!clsSel) return `<section class="cls-chat vacio"><div class="empty"><b>Elegí una consulta</b>Vas a ver el chat del cliente y, con un botón, Juan IA te arma la respuesta correcta para que la mandes vos.</div></section>`;
	const d = clsChat;
	const c = d?.chat?.cliente ?? {};
	const m = clsConsulta?.marca;
	const deOtro = m && clsConsultasYo && m.quien !== clsConsultasYo;
	const tomada = m ? `<small class="cls-tomada ${deOtro ? "otro" : ""}">${deOtro ? `La está respondiendo ${esc(m.quien)}` : "Tomada por vos · el equipo lo ve"}</small>` : "";
	const canal = d?.chat?.canal_id;
	const soltar = m && !deOtro;
	const acciones = `${soltar ? `<button data-cls-soltar>${ic("x")}<span>Soltar la consulta</span></button>` : ""}${canal ? `<button data-cls-canal="${canal}">${ic("arrow-up-right")}<span>Abrir en el classroom</span></button>` : ""}`;
	const cab = `<div class="cls-chat-top"><button class="ic cls-volver" data-cls-volver aria-label="Volver a la lista">${ic("chevron-left")}</button>${caraCls(clsSel.nombre)}<span class="cls-quien"><b>${esc(clsSel.nombre)}</b><small>${esc([c.plan, c.vence ? `vence ${c.vence}` : ""].filter(Boolean).join(" · "))}</small></span><span class="sp"></span><span class="ds-solo-grande">${tomada}</span>${acciones ? menuDs("cls-mas", { nombre: "Acciones de la consulta", cuerpo: acciones }) : ""}</div>${m ? `<div class="cls-estado ds-solo-chico"><small class="cls-tomada ${deOtro ? "otro" : ""}">${deOtro ? `La está respondiendo ${esc(m.quien)}` : "Tomada por vos · el equipo lo ve"}</small></div>` : ""}`;
	// La charla: los mensajes y lo que salió de ella hacia el equipo o el Roadmap, en el orden en que pasó.
	const linea = [...(d?.chat?.mensajes ?? []).map(x => ({ at: x.cuando ?? "", html: mensajeClsHtml(x) })), ...vinculosDe(clsSel.id).map(v => ({ at: v.at, html: eventoClsHtml(v) }))].sort((a, b) => String(a.at).localeCompare(String(b.at)));
	const cuerpo = clsError ? `<div class="soft-note">${esc(clsError)}</div>` : !d ? `<p class="muted">Abriendo el chat…</p>` : `${linea.map(x => x.html).join("")}${clsSaliendo.map(s => mensajeClsHtml({ de: d.quien ?? "Vos", texto: s.texto }, true)).join("")}`;
	const armando = d?.estado === "armando";
	return `<section class="cls-chat">${cab}<div class="cls-msgs" id="cls-msgs" data-cliente="${clsSel.id}">${cuerpo}${respuestaClsHtml()}${sugerenciaClsHtml()}${panelClsHtml()}</div><div class="cls-pie">${cajaClsHtml(Boolean(deOtro), armando)}</div></section>`;
}

let clsConsultasYo = null;

async function cargarConsultas() {
	const r = await api("/classroom/consultas");
	const d = await r.json().catch(() => ({}));
	clsConsultas = r.ok ? d : { error: d.error ?? "El classroom no devolvió las consultas.", consultas: [] };
	clsConsultasYo = d.yo ?? null;
	if (clsConsulta) clsConsulta = (clsConsultas.consultas ?? []).find(x => x.clave === clsConsulta.clave) ?? { ...clsConsulta, marca: undefined, cerrada: true };
	if (view.type === "classroom" && clsTab === "consultas") renderBody();
}

async function marcarConsulta(accion, estado) {
	if (!clsConsulta || clsConsulta.cerrada) return true;
	const r = await api(`/classroom/consultas/${accion}`, { method: "POST", body: JSON.stringify({ clave: clsConsulta.clave, cliente: clsConsulta.cliente, estado }) });
	if (!r.ok) {
		clsError = (await r.json().catch(() => ({}))).error ?? "No se pudo.";
		return false;
	}
	return true;
}

async function abrirConsulta(clave) {
	const q = (clsConsultas?.consultas ?? []).find(x => x.clave === clave);
	if (!q) return;
	clsConsulta = q;
	if (q.cliente_id) return abrirClienteCls(q.cliente_id, q.cliente);
	// Un chat que dejó el piloto viene sin id de cliente: se busca por nombre.
	const r = await api(`/classroom/clientes?buscar=${encodeURIComponent(q.cliente)}`);
	const c = ((await r.json().catch(() => ({}))).clientes ?? [])[0];
	if (c) return abrirClienteCls(c.cliente_id, c.nombre);
	clsError = `No encontré a ${q.cliente} en el classroom.`;
	abrirPantallaCls();
	renderBody();
}

function consultasHtml() {
	const d = clsConsultas;
	const todas = d?.consultas ?? [];
	const yo = clsConsultasYo;
	const sin = todas.filter(q => !q.marca);
	const mias = todas.filter(q => q.marca && q.marca.quien === yo);
	const lista = clsFiltro === "mias" ? mias : clsFiltro === "todas" ? todas : sin;
	const filtro = (id, nombre, n) => `<button class="${clsFiltro === id ? "on" : ""}" data-cls-filtro="${id}">${nombre} · ${n}</button>`;
	const espera = h => (h === null || h === undefined ? "" : `<small class="cls-espera ${h >= 12 ? "mucha" : h >= 4 ? "media" : ""}">espera ${h} h</small>`);
	const estado = q => {
		if (!q.marca) return "";
		const txt = q.marca.quien === yo ? ({ tomada: "Tomada por vos", armando: "Juan IA está armando", lista: "Respuesta lista" })[q.marca.estado] ?? "" : `La está respondiendo ${q.marca.quien}`;
		return `<small class="cls-q-estado">${esc(txt)}</small>`;
	};
	const items = !d ? `<p class="muted spad">Trayendo las consultas…</p>` : d.error ? `<div class="soft-note">${esc(d.error)}</div>` : !lista.length ? `<p class="muted spad">${clsFiltro === "mias" ? "No tenés consultas tomadas." : "No hay consultas pendientes."}</p>` : lista.map(q => `<button class="cls-q ${clsConsulta?.clave === q.clave ? "on" : ""}" data-cls-consulta="${esc(q.clave)}"><span class="cls-q-top"><b>${esc(q.cliente)}</b>${espera(q.espera_horas)}<span class="sp"></span>${estado(q)}</span><span class="cls-q-que">${esc(q.tipo)} · ${esc(q.que)}</span><small class="cls-q-de">${q.origen === "update" ? `del update de Mauri${q.para ? ` · para ${esc(q.para)}` : ""}` : "chat que dejó el piloto"}</small></button>`).join("");
	const aviso = d && !d.en_la_nube && !d.error ? `<div class="soft-note">Sin conexión con la base del equipo: la lista se ve, pero no se puede tomar ni ver quién la está respondiendo.</div>` : "";
	return `<div class="cls-resp-grid ${clsAbierta && clsSel ? "abierta" : ""}"><section class="cls-consultas"><div class="seg cls-filtros">${filtro("sin", "Sin tomar", sin.length)}${filtro("mias", "Mías", mias.length)}${filtro("todas", "Todas", todas.length)}</div>${aviso}<div class="cls-q-lista">${items}</div></section>${chatPaneHtml()}</div>`;
}

/** Consultas y Responder son mensajería: en pantallas grandes la página no se desliza, solo la lista y la charla. */
const clsMensajeria = () => view.type === "classroom" && (clsTab === "consultas" || clsTab === "responder") && Boolean(extra.classroom?.conectado && !extra.classroom.error);

function classroomHtml() {
	const c = extra.classroom;
	const tab = (id, nombre) => `<button role="tab" aria-selected="${clsTab === id}" class="${clsTab === id ? "on" : ""}" data-cls-tab="${id}">${nombre}</button>`;
	// Arriba: el classroom al que está conectado y las pestañas en la cápsula (atv.css). Las consultas sin tomar llevan su número.
	const sinTomar = (clsConsultas?.consultas ?? []).filter(q => !q.marca).length;
	const host = (c?.url ?? CLS_DEFECTO).replace(/^https?:\/\//, "");
	const tabs = `<div class="vt-cab cls-cab"><span class="vt-tit"><b>${cabIc()}Classroom</b><small>${c?.conectado ? `<i class="cls-ok"></i>${esc(host)} · conectado` : esc(host)}</small></span>${c?.conectado && !c.error ? `<div class="seg cls-tabs" role="tablist" aria-label="Classroom">${tab("consultas", `Consultas${sinTomar ? ` <span class="cls-n">${sinTomar}</span>` : ""}`)}${tab("responder", "Responder")}${tab("piloto", "Piloto")}</div>` : ""}</div>`;
	if (c?.conectado && !c.error && clsTab === "consultas") return `${tabs}${consultasHtml()}`;
	if (c?.conectado && !c.error && clsTab === "responder") return `${tabs}${responderHtml()}`;
	return `${tabs}${pilotoClsHtml()}`;
}

function pilotoClsHtml() {
	const c = extra.classroom;
	if (!c) return `<div class="empty"><b>Cargando el classroom</b></div>`;
	if (!c.conectado)
		return `<div class="cls"><div class="empty"><b>${c.vencida ? "Tu conexión con el classroom se cortó" : "Falta entrar con tu cuenta del classroom"}</b>${c.vencida ? "Entrá de nuevo con tu cuenta y sigue como antes. " : ""}Se abre el classroom, aceptás y listo: las consultas, las respuestas y lo que mandes salen a tu nombre. No hace falta pegar ninguna clave.</div><button class="b p" data-classroom-entrar ${conectandoClassroom ? "disabled" : ""}>${conectandoClassroom ? "Esperando que aceptes en el classroom…" : "Entrar con el classroom"}</button>${provError.classroomLogin ? `<div class="who">${esc(provError.classroomLogin)}</div>` : ""}</div>`;
	if (c.error) return `<div class="cls"><div class="empty"><b>El classroom no respondió</b>${esc(c.error)}</div><button class="b" data-cls-recargar>Reintentar</button></div>`;
	const h = c.hoy ?? {};
	const tile = (n, txt, rojo) => `<div class="cls-tile ${rojo ? "rojo" : ""}"><b>${n ?? 0}</b><small>${txt}</small></div>`;
	const modos = (c.modos ?? []).map(m => `<div class="cls-fila"><span>${esc(m.nombre)}</span><div class="seg cls-seg" role="radiogroup" aria-label="Modo de ${esc(m.nombre)}">${MODOS_CLS.map(([id, nom]) => `<button role="radio" aria-checked="${m.modo === id}" class="${m.modo === id ? "on" : ""}" data-cls-modo="${m.admin_id}" data-modo="${id}">${nom}</button>`).join("")}</div></div>`).join("");
	const espera = iso => (iso ? `espera hace ${lasted(iso, new Date()).replace(/ 0 min$/, "")}` : "");
	const paraVos = (c.para_vos ?? []).map(p => `<button class="cls-vos" data-cls-canal="${p.canal_id}">${caraCls(p.cliente ?? "Cliente")}<span class="cls-txt"><b>${esc(p.cliente ?? "Cliente")}</b><small>${esc(p.motivo ?? "")}</small></span><small class="cls-espera">${espera(p.creado_en)}</small></button>`).join("");
	const n = (c.para_vos ?? []).length;
	return `<div class="cls clsdos">
	<section class="cls-izq"><h2 class="cls-tit">Esperan respuesta <span>${n}</span></h2><p class="muted">Los chats de clientes que el piloto dejó para el equipo. Al tocar uno se abre en el classroom, con la respuesta propuesta.</p>${paraVos ? `<div class="cls-lista">${paraVos}</div>` : `<p class="tbvacio">Ningún cliente espera respuesta.</p>`}${IN_APP ? `<button class="b ghost" data-cls-abrir>Abrir el classroom</button>` : `<a class="b ghost" href="${esc(c.url)}/mensajes" target="_blank" rel="noreferrer">Abrir el classroom</a>`}</section>
	<section class="cls-der">
		<div class="ajcard"><h3 class="clabel">Hoy</h3><div class="cls-tiles">${tile(h.automatico, "salieron solos")}${tile(h.enviado, "borradores enviados tal cual")}${tile(h.editado, "editados antes de mandar")}${tile(n, "para el equipo", n > 0)}</div></div>
		<div class="ajcard"><h3 class="clabel">Modo de cada coach</h3><div class="cls-modos">${modos || `<div class="muted">No hay coaches activos.</div>`}</div></div>
		<div class="ajcard"><h3 class="clabel">Conocimiento</h3><div class="muted">${c.llamadasJuan ? `${c.llamadasJuan} llamadas de Fathom de Juan en esta compu. La IA de Juan las lee para contestar como él.` : "Las llamadas de Fathom de Juan se bajan solas en la próxima media hora."}</div></div>
	</section>
</div>`;
}

document.addEventListener("click", async e => {
	const t = e.target.closest("[data-cls-modo],[data-cls-canal],[data-cls-abrir],[data-cls-recargar]");
	if (!t) return;
	const base = extra.classroom?.url ?? CLS_DEFECTO;
	if (t.dataset.clsCanal) {
		if (IN_APP) abrirEnNavegador(`${base}/mensajes?c=${encodeURIComponent(t.dataset.clsCanal)}`);
		else window.open(`${base}/mensajes?c=${encodeURIComponent(t.dataset.clsCanal)}`, "_blank", "noreferrer");
		return;
	}
	if ("clsAbrir" in t.dataset) return abrirEnNavegador(`${base}/mensajes`);
	if ("clsRecargar" in t.dataset) return cargarClassroom();
	const r = await api(`/classroom/piloto/${t.dataset.clsModo}`, { method: "PUT", body: JSON.stringify({ modo: t.dataset.modo }) });
	if (!r.ok) {
		extra.classroom = { ...extra.classroom, error: (await r.json().catch(() => ({}))).error ?? "No se pudo cambiar el modo" };
		return renderBody();
	}
	await cargarClassroom();
});

document.addEventListener("click", e => {
	if (e.target.closest("[data-cls-volver]")) {
		if (history.state?.cls) history.back();
		else cerrarPantallaCls();
		return;
	}
	if (e.target.closest('[data-view="classroom"], [data-cls-tab]')) clsAbierta = false;
}, true);

document.addEventListener("input", e => {
	if (e.target.id !== "cls-buscar") return;
	store("clsBuscar", e.target.value);
	clearTimeout(e.target._t);
	e.target._t = setTimeout(() => buscarClientesCls(e.target.value.trim()), 250);
});

// Los campos de la charla crecen con lo que escribís (donde el navegador no lo hace solo).
const crecenSolos = typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content");
document.addEventListener("input", e => {
	if (crecenSolos || !e.target.matches?.(".cls-chat textarea")) return;
	e.target.style.height = "auto";
	e.target.style.height = `${e.target.scrollHeight}px`;
});

/** Mandarle algo al cliente: se ve al toque en la charla y queda en su chat del classroom. */
async function mandarCls(texto, boton) {
	if (!clsSel || !texto.trim()) return false;
	const id = clsSel.id;
	const enConsultas = clsTab === "consultas" && clsConsulta && !clsConsulta.cerrada;
	clsSaliendo.push({ texto: texto.trim() });
	if (boton) boton.disabled = true;
	renderBody();
	requestAnimationFrame(bajarChatCls);
	const r = await api(`/classroom/respuesta/${id}/mandar`, { method: "POST", body: JSON.stringify({ texto: texto.trim() }) }).catch(() => null);
	const d = await r?.json().catch(() => ({}));
	if (!r?.ok) {
		clsSaliendo = clsSaliendo.filter(s => s.texto !== texto.trim());
		clsError = d?.error ?? "No se pudo mandar. Probá de nuevo.";
		renderBody();
		return false;
	}
	clsEditando = false;
	if (enConsultas) await marcarConsulta("marcar", "respondida");
	void cargarConsultas();
	if (clsResultados) void buscarClientesCls(stored("clsBuscar", ""));
	await cargarChatCls({ abajo: true });
	return true;
}

document.addEventListener("submit", async e => {
	const f = e.target;
	if (f.id === "cls-form") {
		e.preventDefault();
		const caja = document.getElementById("cls-escribir");
		const texto = caja?.value ?? "";
		if (!texto.trim()) return caja?.focus();
		caja.value = "";
		caja.style.height = "";
		const ok = await mandarCls(texto, f.querySelector(".cls-enviar"));
		const otra = document.getElementById("cls-escribir");
		if (!ok && otra) otra.value = texto;
		otra?.focus();
		return;
	}
	if (f.id !== "cls-panel" || !clsSel) return;
	e.preventDefault();
	const texto = document.getElementById("cls-panel-texto")?.value.trim() ?? "";
	if (!texto) return document.getElementById("cls-panel-texto")?.focus();
	const boton = f.querySelector('[type="submit"]');
	boton.disabled = true;
	const lista = vinculosDe(clsSel.id);
	const cliente = clsSel.nombre;
	const sugerida = clsPanel?.clave;
	if (f.dataset.tipo === "roadmap") {
		const r = roadmapsCls().find(x => x.pasos?.some(y => y.estado !== "aprobado"));
		const paso = Number(document.getElementById("cls-panel-paso")?.value);
		const ya = buscarTareaCls(texto);
		if (!ya) {
			const res = await api("/roadmap/editar", { method: "POST", body: JSON.stringify({ agregarTarea: true, paso, texto, ...(r?.id ? { roadmap: r.id } : {}) }) }).catch(() => null);
			if (!res?.ok) {
				boton.disabled = false;
				return avisoCls("No se pudo sumar al Roadmap. Probá de nuevo.");
			}
			await loadState();
		}
		const tareaId = buscarTareaCls(texto)?.t.id ?? null;
		// La misma tarea no se repite: ni en el Roadmap ni en la charla.
		if (ya && lista.some(v => v.tipo === "roadmap" && v.tareaId === tareaId)) avisoCls("Esa tarea ya está en el Roadmap, y vinculada a este chat.");
		else {
			lista.push({ id: `v${Date.now().toString(36)}`, tipo: "roadmap", texto, at: new Date().toISOString(), cliente, tareaId });
			avisoCls(ya ? "Esa tarea ya estaba en el Roadmap: quedó vinculada a este chat." : `Listo: «${corto(texto, 60)}» está en el Roadmap.`);
		}
	} else {
		const agentId = document.getElementById("cls-panel-agente")?.value;
		const conRoadmap = Boolean(document.getElementById("cls-panel-rm")?.checked);
		if (lista.some(v => v.tipo === "agente" && v.agentId === agentId && v.texto === texto)) {
			boton.disabled = false;
			return avisoCls("Eso ya se lo pediste desde este chat.");
		}
		let tareaId = null;
		if (conRoadmap) {
			const r = roadmapsCls().find(x => x.pasos?.some(y => y.estado === "en curso"));
			const hito = r?.pasos.find(y => y.estado === "en curso");
			const textoRm = `${corto(texto.split("\n")[0], 90)} (Classroom · ${cliente})`;
			if (hito && !buscarTareaCls(textoRm)) {
				await api("/roadmap/editar", { method: "POST", body: JSON.stringify({ agregarTarea: true, paso: hito.n, texto: textoRm, ...(r.id ? { roadmap: r.id } : {}) }) }).catch(() => null);
				await loadState();
			}
			tareaId = buscarTareaCls(textoRm)?.t.id ?? null;
		}
		const at = new Date().toISOString();
		const res = await api(`/agents/${agentId}/order`, { method: "POST", body: JSON.stringify({ text: texto }) }).catch(() => null);
		if (!res?.ok) {
			boton.disabled = false;
			return avisoCls("El pedido no llegó. Probá de nuevo.");
		}
		lista.push({ id: `v${Date.now().toString(36)}`, tipo: "agente", agentId, texto, at, cliente, tareaId });
		const a = state.agents.find(x => x.id === agentId);
		avisoCls(`Se lo pediste a ${a?.name ?? "tu equipo"}. Lo ves en su chat, en el Tablero y en Equipo.`);
		void loadState();
	}
	if (sugerida) clsDescartadas.push(`${clsSel.id}:${sugerida}`), store("clsDescartadas", clsDescartadas);
	guardarVinculos();
	clsPanel = null;
	renderBody();
	requestAnimationFrame(bajarChatCls);
});

// Enter manda (Mayús+Enter baja de renglón). En el celular, Enter baja de renglón y se manda con la flecha.
document.addEventListener("keydown", e => {
	if (e.target.id !== "cls-escribir" || e.key !== "Enter" || e.shiftKey || e.isComposing || matchMedia("(pointer: coarse)").matches) return;
	e.preventDefault();
	e.target.form?.requestSubmit();
});

/** La ficha para el equipo, con el pedido ya escrito a partir del chat. */
function abrirPanelCls(tipo, sugerencia = null) {
	const nombreCli = clsSel?.nombre ?? "el cliente";
	// Lo que le pasa al cliente: la consulta abierta o, si no, su último mensaje sobre el tema (no un "gracias").
	const suyos = (clsChat?.chat?.mensajes ?? []).filter(m => m.de === "cliente").map(m => m.texto ?? "");
	const tema = sugerencia?.tema ?? temaDe(`${clsConsulta?.que ?? ""} ${suyos.slice(-3).join(" ")}`);
	const sobreElTema = tema ? suyos.filter(t => tema.re.test(t)) : [];
	const que = String(clsConsulta?.que ?? sobreElTema[0] ?? suyos.at(-1) ?? "").trim().replace(/[.!…\s]+$/, "");
	if (tipo === "roadmap") clsPanel = { tipo, texto: tema?.tarea ?? `Resolver lo que pidió ${nombreCli}: ${corto(que, 90)}`, clave: sugerencia?.clave };
	else {
		const a = sugerencia?.agente ?? (tema ? agenteDeArea(tema.area) : null) ?? state.agents?.find(x => x.role === "asistente");
		clsPanel = { tipo, agentId: a?.id, texto: tema ? tema.pedido(nombreCli, corto(que, 120)) : `Ayudame con ${nombreCli}\nEs cliente del Classroom y escribió: «${corto(que, 120)}».`, conRoadmap: false, clave: sugerencia?.clave };
	}
	lastBody = "";
	renderBody();
	requestAnimationFrame(() => {
		bajarChatCls();
		document.getElementById("cls-panel-texto")?.focus();
	});
}

document.addEventListener("click", async e => {
	const t = e.target.closest("[data-cls-tab],[data-cls-cliente],[data-cls-armar],[data-cls-otra],[data-cls-mandar],[data-cls-descartar],[data-cls-url],[data-cls-filtro],[data-cls-consulta],[data-cls-soltar],[data-cls-editar],[data-cls-panel],[data-cls-panel-x],[data-cls-sug-si],[data-cls-sug-no],[data-cls-bajar]");
	if (!t) return;
	if (t.dataset.clsTab) {
		clsTab = t.dataset.clsTab;
		store("clsTab", clsTab);
		if (clsTab === "consultas") void cargarConsultas();
		if (clsTab === "responder" && clsResultados === null) void buscarClientesCls(stored("clsBuscar", ""));
		lastBody = "";
		return renderBody();
	}
	if (t.dataset.clsFiltro) {
		clsFiltro = t.dataset.clsFiltro;
		store("clsFiltro", clsFiltro);
		return renderBody();
	}
	if ("clsBajar" in t.dataset) return bajarChatCls();
	if (t.dataset.clsConsulta) return abrirConsulta(t.dataset.clsConsulta);
	if ("clsSoltar" in t.dataset) {
		cerrarMenusDs();
		await marcarConsulta("soltar");
		return cargarConsultas();
	}
	if (t.dataset.clsCliente) {
		clsConsulta = null;
		return abrirClienteCls(t.dataset.clsCliente, t.dataset.nombre);
	}
	if (t.dataset.clsUrl) return IN_APP ? abrirEnNavegador(t.dataset.clsUrl) : window.open(t.dataset.clsUrl, "_blank", "noreferrer");
	if (!clsSel) return;
	if ("clsEditar" in t.dataset) {
		// Al cerrar la edición, lo escrito queda como la respuesta que se va a mandar.
		const campo = document.getElementById("cls-texto");
		if (clsEditando && campo && clsChat?.borrador) clsChat.borrador.texto = campo.value;
		clsEditando = !clsEditando;
		lastBody = "";
		renderBody();
		if (clsEditando) requestAnimationFrame(() => document.getElementById("cls-texto")?.focus());
		return;
	}
	if (t.dataset.clsPanel) return abrirPanelCls(t.dataset.clsPanel);
	if ("clsPanelX" in t.dataset) {
		clsPanel = null;
		lastBody = "";
		return renderBody();
	}
	if (t.dataset.clsSugSi) {
		const s = sugerenciaCls();
		return abrirPanelCls(s?.tipo ?? "agente", s);
	}
	if (t.dataset.clsSugNo) {
		clsDescartadas.push(`${clsSel.id}:${t.dataset.clsSugNo}`);
		store("clsDescartadas", clsDescartadas);
		lastBody = "";
		return renderBody();
	}
	if (t.dataset.clsMandar) {
		const texto = document.getElementById("cls-texto")?.value ?? clsChat?.borrador?.texto ?? "";
		return mandarCls(texto, t);
	}
	t.disabled = true;
	const enConsultas = clsTab === "consultas" && clsConsulta && !clsConsulta.cerrada;
	// Desde Consultas, armar la respuesta es tomarla: el equipo ve que la está respondiendo esta persona.
	if (enConsultas && ("clsArmar" in t.dataset || "clsOtra" in t.dataset) && !(await marcarConsulta("tomar"))) {
		t.disabled = false;
		return renderBody();
	}
	let r;
	if ("clsArmar" in t.dataset || "clsOtra" in t.dataset) {
		clsEditando = false;
		r = await api("/classroom/armar", { method: "POST", body: JSON.stringify({ cliente_id: clsSel.id, nombre: clsSel.nombre, otra: "clsOtra" in t.dataset }) });
	} else r = await api(`/classroom/respuesta/${t.dataset.clsDescartar}/descartar`, { method: "POST", body: "{}" });
	const d = await r.json().catch(() => ({}));
	clsError = r.ok ? "" : (d.error ?? "No se pudo.");
	t.disabled = false;
	if (r.ok && enConsultas) {
		if ("clsArmar" in t.dataset || "clsOtra" in t.dataset) await marcarConsulta("marcar", "armando");
		else if (t.dataset.clsDescartar) await marcarConsulta("soltar");
		void cargarConsultas();
	}
	await cargarChatCls({ abajo: true });
});

/** Lo que pediste desde un chat sigue su curso en el resto de Leverage: acá se entera el chat (y vos, con un aviso). */
async function sincronizarCls() {
	if (!state?.requests) return;
	let cambio = false;
	for (const lista of Object.values(clsVinculos))
		for (const v of lista) {
			if (v.tipo !== "agente") continue;
			const r = pedidoDeVinculo(v);
			if (!r) continue;
			if (!v.pedido) {
				v.pedido = r.id;
				cambio = true;
			}
			if (!v.avisado) {
				v.avisado = true;
				cambio = true;
				avisoCls(`${r.author ?? "Tu equipo"} terminó lo que le pediste por ${v.cliente}: ${r.state === "aprobado" ? "lo aprobó el piloto." : "espera tu OK."}`);
			}
			// Aprobado lo que entregó: la tarea del Roadmap que salió del mismo pedido queda hecha.
			if (r.state === "aprobado" && v.tareaId && !v.tareaHecha) {
				v.tareaHecha = true;
				cambio = true;
				const x = tareaRoadmapCls(v.tareaId);
				if (x && x.t.estado !== "hecha") {
					await api("/roadmap/tarea", { method: "POST", body: JSON.stringify({ id: v.tareaId, hecha: true, ...(x.r.id ? { roadmap: x.r.id } : {}) }) }).catch(() => null);
					void loadState();
				}
			}
		}
	if (!cambio) return;
	guardarVinculos();
	if (view.type === "classroom") renderBody();
}
setInterval(() => void sincronizarCls(), 3000);

// Con el teclado del celular abierto, el chat a pantalla completa se achica a lo que queda visible.
if (window.visualViewport) {
	const vv = window.visualViewport;
	const ajustar = () => {
		document.documentElement.style.setProperty("--vv-alto", `${vv.height}px`);
		document.documentElement.style.setProperty("--vv-arriba", `${vv.offsetTop}px`);
	};
	vv.addEventListener("resize", ajustar);
	vv.addEventListener("scroll", ajustar);
	ajustar();
}

// Al pasar de celular a pantalla grande (o al revés) la mensajería cambia de forma: se vuelve a pintar.
matchMedia("(max-width:760px)").addEventListener?.("change", () => {
	if (view.type !== "classroom") return;
	lastBody = "";
	renderBody();
});

/** Los avisos del Classroom salen sobre la charla, justo encima de la caja: no tapan la lista ni la cabecera. */
function avisoCls(texto) {
	avisoDeVoz(texto);
	const t = document.querySelector(".vozaviso");
	const c = document.querySelector(".cls-chat:not(.vacio)")?.getBoundingClientRect();
	const pie = document.querySelector(".cls-chat .cls-pie")?.getBoundingClientRect();
	if (!t || !c?.width || !pie) return;
	const z = dsZoom();
	t.style.left = `${(c.left + c.width / 2) / z}px`;
	t.style.bottom = `${(innerHeight - pie.top + 12) / z}px`;
	t.style.maxWidth = `${(c.width - 32) / z}px`;
	t.style.width = "max-content";
}
