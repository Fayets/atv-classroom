// ---------- Galería de anuncios ----------
// Cuando un agente entrega una búsqueda de la Biblioteca de Meta, en el chat se ven los creativos, no la ruta.
const RUTA_ANUNCIOS = /\/investigacion\/anuncios-[^/]+\.md$/;
/** Los archivos que se muestran de un mensaje: si trae una búsqueda de anuncios, sus creativos sueltos ya están en la galería. */
const archivosVisibles = texto => {
	const todos = archivosDe(texto);
	return todos.some(r => RUTA_ANUNCIOS.test(r)) ? todos.filter(r => !/\/investigacion\/creativos\//.test(r)) : todos;
};
const galerias = new Map();
const mediaLocal = ruta => `/media/archivo?path=${encodeURIComponent(ruta)}`;
const fuenteDe = f => (!f ? "" : "local" in f ? mediaLocal(f.local) : f.remoto);
const diasTxt = n => (n === null || n === undefined ? "" : n === 1 ? "1 día" : `${n} días`);
function cargarGaleria(ruta) {
	if (galerias.has(ruta)) return;
	galerias.set(ruta, { estado: "cargando" });
	api(`/anuncios?archivo=${encodeURIComponent(ruta)}`)
		.then(async r => galerias.set(ruta, r.ok ? { estado: "ok", d: await r.json() } : { estado: "error" }))
		.catch(() => galerias.set(ruta, { estado: "error" }))
		.finally(() => {
			lastBody = "";
			renderBody();
		});
}
/** El anunciante que se buscó: el que más aparece. Sus anuncios van primero. */
function principalDe(d) {
	const n = new Map();
	for (const c of d.creativos) n.set(c.anunciante, (n.get(c.anunciante) ?? 0) + 1);
	return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
const ordenGaleria = d => {
	const p = principalDe(d);
	return [...d.creativos].sort((a, b) => (b.anunciante === p) - (a.anunciante === p) || (b.dias ?? -1) - (a.dias ?? -1));
};
function creativoCard(ruta, c, max) {
	const mini = c.miniatura ? `<img src="${esc(mediaLocal(c.miniatura))}" alt="" loading="lazy">` : `<span class="gletra">${esc((c.anunciante || "?").charAt(0).toUpperCase())}</span>`;
	return `<button class="gcard" data-creativo="${esc(ruta)}" data-id="${esc(c.id)}"><span class="gthumb">${mini}${c.dias !== null ? `<span class="gdias ${c.dias === max ? "top" : ""}">${diasTxt(c.dias)}</span>` : ""}${c.video ? `<span class="gplay" aria-hidden="true"></span>` : ""}${c.duracion ? `<span class="gdur">${esc(c.duracion)}</span>` : ""}</span><b>${esc(c.titulo || "Sin texto")}</b><small>${esc(c.anunciante)}</small></button>`;
}
function galeriaHtml(ruta) {
	const g = galerias.get(ruta);
	if (!g) cargarGaleria(ruta);
	if (!g || g.estado !== "ok" || !g.d.creativos.length) return g?.estado === "error" ? fileCard(ruta) : `<div class="galeria cargando"><span class="gthumb"></span><span class="gthumb"></span><span class="gthumb"></span><span class="gthumb"></span></div>`;
	const lista = ordenGaleria(g.d).slice(0, 4);
	const max = Math.max(...g.d.creativos.map(c => c.dias ?? 0));
	return `<div class="galeria"><div class="ggrid">${lista.map(c => creativoCard(ruta, c, max)).join("")}</div><div class="gpie"><button class="b" data-galeria-todos="${esc(ruta)}">Ver los ${g.d.creativos.length} creativos</button><small>${g.d.consulta ? `${esc(g.d.consulta)} · ` : ""}Biblioteca de anuncios de Meta${g.d.leida ? ` · ${new Date(`${g.d.leida}T12:00:00`).toLocaleDateString("es-AR", { day: "numeric", month: "short" })}` : ""}</small></div></div>`;
}
function capaCreativo(html) {
	let capa = document.getElementById("creativo-capa");
	if (!html) return capa?.remove();
	if (!capa) {
		capa = document.createElement("div");
		capa.id = "creativo-capa";
		capa.setAttribute("role", "dialog");
		capa.setAttribute("aria-modal", "true");
		document.body.append(capa);
	}
	capa.innerHTML = `<div class="ccaja">${html}<button class="ic ccerrar" data-creativo-cerrar aria-label="Cerrar">${ic("x")}</button></div>`;
}
function detalleCreativo(ruta, id) {
	const g = galerias.get(ruta);
	const c = g?.d?.creativos.find(x => x.id === id);
	if (!c) return;
	const poster = c.miniatura ? mediaLocal(c.miniatura) : "";
	const medio = c.video
		? `<video class="cmedio" src="${esc(fuenteDe(c.video))}" ${poster ? `poster="${esc(poster)}"` : ""} controls playsinline preload="metadata"></video>`
		: c.imagen
			? `<img class="cmedio" src="${esc(fuenteDe(c.imagen))}" alt="">`
			: `<span class="cmedio gletra">${esc(c.anunciante.charAt(0))}</span>`;
	const datos = [c.dias !== null ? `<span class="tag">${diasTxt(c.dias)} activo</span>` : "", c.duracion ? `<span class="tag">${esc(c.duracion)}</span>` : "", c.destino ? `<span class="tag">Lleva a ${esc(c.destino.replace(/^www\./, ""))}</span>` : "", c.variantes > 1 ? `<span class="tag">${c.variantes} variantes</span>` : ""].join("");
	capaCreativo(`<div class="cdet">${medio}<div class="ctexto"><span class="cquien">${esc(c.anunciante)}</span><h3>${esc(c.titulo || "Sin texto")}</h3><div class="ctags">${datos}</div><p class="cdice">${esc(c.texto)}</p>${c.transcripcion ? `<details class="ctrans"><summary>Lo que dice el video</summary><p>${esc(c.transcripcion)}</p></details>` : ""}<div class="cacc"><a class="b p" href="${esc(c.link)}" target="_blank" rel="noopener">Ver en la Biblioteca de Meta</a><button class="b ghost" data-galeria-todos="${esc(ruta)}">Ver todos</button></div>${c.video && "remoto" in c.video ? `<small class="muted">El video se ve desde Meta: si dejó de cargar, abrilo en la Biblioteca.</small>` : ""}</div></div>`);
}
function todosCreativos(ruta, soloPrincipal = true) {
	const g = galerias.get(ruta);
	if (!g?.d) return;
	const p = principalDe(g.d);
	const lista = ordenGaleria(g.d).filter(c => !soloPrincipal || c.anunciante === p);
	const max = Math.max(...g.d.creativos.map(c => c.dias ?? 0));
	const otros = g.d.creativos.length - g.d.creativos.filter(c => c.anunciante === p).length;
	capaCreativo(`<div class="ctodos"><div class="ctodos-cab"><h3>Anuncios de ${esc(g.d.consulta || p)}</h3>${otros ? `<div class="ctodos-f"><button class="bwchip ${soloPrincipal ? "on" : ""}" data-galeria-filtro="${esc(ruta)}" data-solo="1">De ${esc(p)} · ${g.d.creativos.length - otros}</button><button class="bwchip ${soloPrincipal ? "" : "on"}" data-galeria-filtro="${esc(ruta)}" data-solo="0">Todos · ${g.d.creativos.length}</button></div>` : ""}</div><div class="ggrid todos">${lista.map(c => creativoCard(ruta, c, max)).join("")}</div></div>`);
}
document.addEventListener("click", e => {
	if (e.target.closest("[data-creativo-cerrar]") || e.target.id === "creativo-capa") return capaCreativo("");
	const todos = e.target.closest("[data-galeria-todos]");
	if (todos) return todosCreativos(todos.dataset.galeriaTodos);
	const f = e.target.closest("[data-galeria-filtro]");
	if (f) return todosCreativos(f.dataset.galeriaFiltro, f.dataset.solo === "1");
	const c = e.target.closest("[data-creativo]");
	if (c) detalleCreativo(c.dataset.creativo, c.dataset.id);
});
document.addEventListener("keydown", e => {
	if (e.key === "Escape" && document.getElementById("creativo-capa")) capaCreativo("");
});

function fileCard(ruta, titulo) {
	const partes = ruta.split("/");
	const nombre = titulo || (partes.at(-1) === "index.html" ? partes.at(-2) : partes.at(-1));
	const ext = ruta.split(".").at(-1).toLowerCase();
	const vista = vistaDe(ruta);
	const foto = vista ? `<img alt="" src="/media/archivo?path=${encodeURIComponent(vista)}" onerror="this.remove()">` : "";
	const afuera = ext === "html" ? `<button class="b ghost" data-ver-afuera="${esc(ruta)}">Abrir en el navegador</button>` : "";
	// Un agente puede nombrar un archivo que todavía no hizo ("va a quedar en..."): sin archivo, la tarjeta no se abre.
	if (existeArchivo.get(ruta)?.ok === false) return `<div class="filecard falta" data-falta="${esc(ruta)}"><span class="fopen"><span class="fthumb">${ic("file-text")}</span><span class="ftext"><b>${esc(nombre)}</b><small>Todavía no está en la carpeta</small></span></span></div>`;
	if (/^(mp3|m4a|wav|ogg|oga|opus|aac|webm)$/.test(ext)) return `<div class="filecard sonido"><span class="fopen"><span class="fthumb">${ic("mic")}</span><span class="ftext"><b>${esc(nombre)}</b><audio controls preload="none" src="/media/archivo?path=${encodeURIComponent(ruta)}"></audio></span></span></div>`;
	return `<div class="filecard"><button class="fopen" data-file="${esc(ruta)}"><span class="fthumb">${ic("file-text")}${foto}</span><span class="ftext"><b>${esc(nombre)}</b><small>${CLASE_ARCHIVO[ext] ?? "Imagen"} · Abrir acá</small></span></button>${afuera}</div>`;
}

/** Qué archivos nombrados en el chat existen de verdad. Lo que falta se vuelve a mirar cada tanto: puede aparecer después. */
const existeArchivo = new Map();
const REMIRAR_FALTANTE_MS = 15_000;
let mirandoArchivos = false;
async function revisarArchivos() {
	if (mirandoArchivos) return;
	const ahora = Date.now();
	const rutas = [...new Set([...document.querySelectorAll("#body .filecard [data-file], #body .filecard[data-falta]")].map(b => b.dataset.file ?? b.dataset.falta))];
	const mirar = rutas.filter(r => {
		const e = existeArchivo.get(r);
		return !e || (!e.ok && ahora - e.at > REMIRAR_FALTANTE_MS);
	});
	if (!mirar.length) return;
	mirandoArchivos = true;
	try {
		const res = await api("/files/existen", { method: "POST", body: JSON.stringify({ paths: mirar.slice(0, 100) }) });
		if (!res.ok) return;
		const { existen } = await res.json();
		let cambio = false;
		for (const r of mirar.slice(0, 100)) {
			const ok = existen[r] !== false;
			if ((existeArchivo.get(r)?.ok ?? true) !== ok) cambio = true;
			existeArchivo.set(r, { ok, at: ahora });
		}
		if (cambio) {
			lastBody = "";
			renderBody();
		}
	} finally {
		mirandoArchivos = false;
	}
}

function runHtml(a, run, working) {
	const answer = run.items.findLast(m => m.text);
	const steps = groupSteps(run.items.flatMap(m => [...(m.text && m !== answer ? [{ kind: "nota", text: sinMencion(m.text) }] : []), ...(m.steps ?? [])]));
	const last = run.items.at(-1);
	const label = working ? `<span data-since="${esc(run.since)}">Trabajando</span>` : `Trabajó ${lasted(run.since, last.at)}`;
	const now = working && steps.length ? `<div class="wnow">${esc(steps.at(-1).text)}</div>` : "";
	const work = steps.length ? `<div class="work">${fold(`run:${run.id}`, label, `<ol class="trace">${steps.map(stepHtml).join("")}</ol>`)}${now}</div>` : "";
	if (!answer) return work;
	const archivos = archivosVisibles(answer.text);
	const texto = blocksOf(sinRutasSueltas(sinMencion(answer.text))).filter(b => b.trim());
	const burbuja = b => `<div class="bub">${md(b, { enlaces: true })}</div>`;
	return `${work}<div class="msg">${avatar(a)}<div class="stack">${texto.slice(0, 1).map(burbuja).join("")}${archivos.map(r => (RUTA_ANUNCIOS.test(r) ? galeriaHtml(r) : fileCard(r, state.requests?.findLast(q => q.file === r)?.title))).join("")}${texto.slice(1).map(burbuja).join("")}</div>${answer.at ? `<small class="when">${ago(answer.at)}</small>` : ""}</div>`;
}

function chatHtml(a) {
	const list = runsOf([...messages, ...sending]);
	if (!list.length) {
		const hello = a.role === "asistente" ? (carpeta ? `Soy el Asistente de ${esc(state.carpeta?.nombre ?? "este cliente")}. Pedime lo que necesites y yo lo reparto con el equipo.` : "Soy tu Asistente. Preguntame lo que quieras o pedime que arme tu equipo.") : `Escribile a ${esc(a.name)} para darle una orden.`;
		return `<div class="empty"><b>${esc(a.name)}</b>${hello}</div>`;
	}
	const rows = list.map((m, i) =>
		m.notice
			? `<div class="work">${fold(`notice:${m.id}`, "Aviso del sistema", `<div class="note">${esc(m.text.replace("[Leverage] ", ""))}</div>`, "boxed")}</div>`
			: m.jeremy
			? `<div class="msg">${avatar({ id: "jeremy" })}<div class="stack"><small class="jnom">Jeremy${veredictoJeremy(m.jeremy)}</small><div class="bub">${md(m.jeremy)}</div></div></div>`
			: m.juan
			? `<div class="msg">${avatar(state.agents.find(x => x.role === "juan") ?? { id: "juan" })}<div class="stack"><small class="jnom">Juan</small><div class="bub">${md(m.juan)}</div></div></div>`
			: m.role === "user"
			? `<div class="me"><div class="bub">${md(m.text)}</div>${m.at ? `<small class="when">${ago(m.at)}</small>` : ""}</div>`
			: runHtml(a, m, a.busy && i === list.length - 1),
	);
	const dichos = new Set(messages.flatMap(m => archivosDe(m.text)));
	const pendientes = (state.requests ?? []).filter(r => r.agentId === a.id && r.kind === "entrega" && r.file && r.state === "pendiente" && !dichos.has(r.file));
	if (pendientes.length) rows.push(`<div class="msg">${avatar(a)}<div class="stack">${pendientes.map(r => fileCard(r.file, r.title)).join("")}</div></div>`);
	// Los mensajes para clientes del classroom que este agente dejó listos: el texto exacto y el botón, acá mismo.
	const mensajes = (state.requests ?? []).filter(r => r.agentId === a.id && r.kind === "accion" && / en el classroom$/.test(r.title ?? "") && (r.state === "pendiente" || Date.now() - new Date(r.at) < 24 * 3600_000));
	if (mensajes.length) rows.push(`<div class="msg">${avatar(a)}<div class="stack">${mensajes.map(mensajeCard).join("")}</div></div>`);
	// Mientras trabaja se ve qué está haciendo (buscando, transcribiendo…), no solo los puntitos.
	if (a.busy || sending.length) rows.push(`<div class="msg">${avatar(a)}<div class="typing-fila"><div class="typing"><i></i><i></i><i></i></div>${a.busy && a.ahora ? `<span class="typing-paso">${esc(pasoLegible(a.ahora))}</span>` : ""}</div></div>`);
	rows.push(paseHtml(a));
	return `<div class="col">${rows.join("")}</div>`;
}

/** Un mensaje para un cliente del classroom, listo para salir a tu nombre: se ve tal cual y sale con un clic. */
function mensajeCard(r) {
	const cliente = /^(?:Para vos: )?Contestarle a (.+) en el classroom$/.exec(r.title ?? "")?.[1] ?? "el cliente";
	const pendiente = r.state === "pendiente";
	const estado = pendiente ? `<i></i>Listo para mandar` : { aprobado: "Mandado", hecho: "Mandado", rechazado: "Descartado", descartado: "Descartado" }[r.state] ?? esc(r.state);
	return `<div class="okcard msjcard"><div class="okst ${pendiente ? "on" : ""}">${estado}</div><b>Para ${esc(cliente)} · sale a tu nombre</b><div class="msjtexto">${esc(r.payload ?? "")}</div>${pendiente ? `<div class="oka"><button class="b p" data-approve="${r.id}">Mandar</button><button class="b" data-view="bandeja">Cambiarlo</button></div>` : ""}</div>`;
}

let storyOpen = null;

/** Lo que espera al dueño se entiende y se aprueba acá mismo; el detalle y la respuesta quedan en la Bandeja. */
function okCard(p) {
	const r = state.requests.find(x => x.id === p.story.pedido);
	const pendiente = r?.state === "pendiente";
	const estado = pendiente ? `<i></i>Espera tu OK` : r ? esc(r.state[0].toUpperCase() + r.state.slice(1)) : "Te necesito";
	return `<div class="okcard"><div class="okst ${pendiente ? "on" : ""}">${estado}</div><b>${esc(p.story.title)}</b><p><span>Recomienda:</span> ${esc(sinMencion(p.text).replaceAll("**", ""))}</p>${pendiente ? `<div class="oka"><button class="b p" data-approve="${r.id}">Aprobar</button><button class="b" data-view="bandeja">Ver detalle</button></div>` : ""}</div>`;
}

/** Jeremy manda texto corrido: sus títulos en mayúsculas son las secciones. */
function seccionesDe(lectura) {
	const secciones = [];
	for (const linea of (lectura ?? "").split("\n")) {
		const t = linea.trim();
		if (t && t.length < 70 && t === t.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(t)) secciones.push({ titulo: t, parrafos: [] });
		else if (t && secciones.length) secciones.at(-1).parrafos.push(t);
	}
	return secciones;
}

/** El roadmap sale de sus acciones: qué hacer primero y qué número destraba el paso siguiente. */
function accionesDe(secciones) {
	const arranque = secciones.find(s => /ARRANCAR/.test(s.titulo));
	return (arranque?.parrafos ?? []).flatMap(p => {
		const m = /^Acci[oó]n\s*(\d+)\s*[—–:,-]+\s*([^.]+)\./.exec(p);
		if (!m) return [];
		const puerta = /N[uú]mero puerta:\s*(.+?)(?:\.\s|\.$|$)/.exec(p)?.[1] ?? "";
		const falla = /N[uú]mero puerta:.+?\.\s+(Si [^.]+|Regla: [^.;]+)/.exec(p)?.[1] ?? "";
		return [{ n: m[1], titulo: m[2].trim(), puerta, falla }];
	});
}

const mermaidSvg = new Map();
const mermaidPidiendo = new Set();
let mermaidListo = null;

function cargarMermaid() {
	mermaidListo ??= new Promise((ok, no) => {
		const s = document.createElement("script");
		s.src = "/ui/vendor/mermaid-11.12.2.min.js";
		s.onload = () => {
			window.mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "base", flowchart: { curve: "basis", wrappingWidth: 240 }, themeVariables: { fontFamily: "inherit", fontSize: "16px", primaryColor: "#ffffff", primaryTextColor: "#242321", primaryBorderColor: "#D3D0CA", lineColor: "#777775" } });
			ok(window.mermaid);
		};
		s.onerror = no;
		document.head.append(s);
	});
	return mermaidListo;
}

const textoMermaid = t => `"${String(t).replace(/"/g, "#quot;").replace(/\s+/g, " ").trim()}"`;

/** El diagrama sale del texto de Jeremy: cada acción, la puerta que la destraba y qué se hace si no se cumple. */
function diagramaJeremy(grieta, acciones) {
	const lineas = ["flowchart TD", `G[${textoMermaid(grieta)}]:::grieta`];
	acciones.forEach((a, i) => {
		lineas.push(`${i ? `P${i} -->|"Se cumple"|` : "G -->"} A${i + 1}[${textoMermaid(`${a.n} · ${a.titulo}`)}]:::accion`);
		if (a.puerta) lineas.push(`A${i + 1} --> P${i + 1}{{${textoMermaid(a.puerta)}}}:::puerta`);
		if (a.falla) lineas.push(`P${i + 1} -.->|"No"| F${i + 1}[${textoMermaid(a.falla)}]:::falla`);
	});
	lineas.push("classDef grieta fill:#FEEAE9,stroke:#B40210,color:#B40210", "classDef accion fill:#242321,stroke:#242321,color:#ffffff", "classDef puerta fill:#E7EEF9,stroke:#1351C2,color:#1351C2", "classDef falla fill:#ffffff,stroke:#929190,stroke-dasharray:4 3,color:#3F3F46");
	return lineas.join("\n");
}

async function pintarMermaid(fuente) {
	if (mermaidPidiendo.has(fuente)) return;
	mermaidPidiendo.add(fuente);
	try {
		const m = await cargarMermaid();
		const { svg } = await m.render(`jeremy-${mermaidPidiendo.size}`, fuente);
		mermaidSvg.set(fuente, svg);
	} catch (e) {
		console.error(e);
		mermaidSvg.set(fuente, "");
	}
	lastBody = "";
	renderBody();
}

/** Mientras se arma, o si falla, se ven los pasos: nunca un hueco. */
function mermaidHtml(fuente, acciones) {
	const svg = mermaidSvg.get(fuente);
	if (svg) return `<div class="jmer">${svg}</div>`;
	if (svg === undefined) void pintarMermaid(fuente);
	return roadmapJeremy(acciones);
}

const roadmapJeremy = acciones => `<ol class="jroad">${acciones.map(a => `<li><span class="jn">${esc(a.n)}</span><b>${esc(a.titulo)}</b>${a.puerta ? `<small>Puerta: ${esc(a.puerta)}</small>` : ""}</li>`).join("")}</ol>`;

function lecturaCard(p) {
	const secciones = seccionesDe(state.jeremy?.lectura);
	const incomoda = secciones.find(s => /INC[OÓ]MODA/.test(s.titulo))?.parrafos[0] ?? p.text;
	const acciones = accionesDe(secciones);
	const grieta = incomoda.split(/\.\s/)[0].replace(/\bel payload\b/, "los datos");
	return `<div class="jcard"><div class="okst">Lectura de ${esc(p.story.title)}</div><p>${esc(incomoda)}</p>${acciones.length ? mermaidHtml(diagramaJeremy(grieta, acciones), acciones) : ""}<div class="oka"><button class="b" data-story="${p.id}">Ver lectura completa</button></div></div>`;
}

function jeremyVisor(p) {
	const secciones = seccionesDe(state.jeremy?.lectura).filter(s => s.parrafos.length);
	const acciones = accionesDe(secciones);
	const cuerpo = secciones.filter(s => !/ARRANCAR/.test(s.titulo)).map(s => `<section><h3>${esc(s.titulo[0] + s.titulo.slice(1).toLowerCase())}</h3>${s.parrafos.map(x => `<p>${esc(x)}</p>`).join("")}</section>`).join("");
	const arranque = secciones.find(s => /ARRANCAR/.test(s.titulo));
	return `<div class="sover" data-story-close><div class="sbox jbox" role="dialog" aria-label="Lectura de Jeremy" data-modal-stay><div class="shead">${avatar({ id: p.agentId })}<span><b>Lectura de Jeremy</b><small>${esc(p.story.title)} · ${hora(p.at)}</small></span><button class="ic" data-story-close aria-label="Cerrar">${ic("x")}</button></div><div class="jbody">${acciones.length ? `<section><h3>Por dónde arrancar</h3>${arranque.parrafos.map(x => `<p>${esc(x)}</p>`).join("")}</section>` : ""}${cuerpo}</div></div></div>`;
}

let juanAbierto = null;
/** La nota de voz que se está pasando a texto: ya se ve en la charla. */
let juanEnviando = null;
// La última respuesta de Juan que llegó mientras mirabas la charla (para animar solo esa) y cuántos mensajes tenía cada charla.
let juanNueva = null;
const juanContados = new Map();
let juanTema = "para-vos";
/** De qué cliente se habla en un chat nuevo. Vacío es una charla general. */
let juanProyecto = null;
const proyectoElegido = () => juanProyecto ?? carpeta ?? "";
const nombreProyecto = id => (state.clientes ?? []).find(c => c.id === id)?.nombre;
let juanError = "";
const JUAN_TEMAS = [
	["para-vos", "Para vos", ["¿Por dónde arrancamos esta semana?", "¿Cuál es la limitación que frena más este negocio?"]],
	["oferta", "Oferta", ["¿Cómo valido esta oferta?", "Armame la frase de la oferta con el método de ATV"]],
	["contenido", "Contenido", ["¿Qué dolor ataco esta semana?", "¿Qué le cambiarías al calendario?"]],
	["ventas", "Ventas", ["¿Cómo califico en 2 preguntas?", "¿Qué le falta al proceso de agendamiento?"]],
	["metricas", "Métricas", ["¿Qué número miro primero?", "Haceme la ingeniería inversa de la meta"]],
];

/* Juan IA (ui/ds-juan.css): un asesor, no un chat más. La caja es el centro; la mirada y el cliente viven adentro. */
const juanCaja = (chat, cerca) => {
	const tema = JUAN_TEMAS.find(t => t[0] === juanTema) ?? JUAN_TEMAS[0];
	const mirada = menuDs("juan-mirada", { icono: "", texto: `<span class="jx-mirada__ico ${tema[0] === "para-vos" ? "" : "elegida"}">${ic("sliders-horizontal")}</span><span class="jx-mirada__txt"><span class="jx-mirada__rot">Mirada:</span> ${tema[1]}${ic("chevron-down")}</span>`, nombre: `Mirada: ${tema[1]}`, izq: true, cuerpo: `<span class="ds-menu__etq">Mirar tu negocio desde</span>${JUAN_TEMAS.map(([id, n]) => `<button type="button" class="${id === tema[0] ? "on" : ""}" aria-pressed="${id === tema[0]}" data-juan-tema="${id}">${n}</button>`).join("")}` });
	const cliente = chat
		? `<span class="jx-pastilla" title="Cliente: ${esc(nombreProyecto(chat.proyecto) ?? "General")}">${ic("folder-open")}<span>${esc(nombreProyecto(chat.proyecto) ?? "General")}</span></span>`
		: `<label class="jx-pastilla is-elige ${proyectoElegido() ? "elegida" : ""}" title="Cliente: ${esc(nombreProyecto(proyectoElegido()) ?? "General")}">${ic("folder-open")}<select id="juan-proyecto" aria-label="De qué cliente hablamos"><option value="">General</option>${(state.clientes ?? []).map(c => `<option value="${esc(c.id)}" ${c.id === proyectoElegido() ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>`;
	const enviar = chat?.esperando
		? `<button class="jx-enviar" type="button" data-juan-frenar="${chat.id}" data-tip="Frenar" aria-label="Frenar a Juan"><i class="jx-freno"></i></button>`
		: `<button class="jx-enviar" type="submit" aria-label="Enviar a Juan">${ic("arrow-up")}</button>`;
	return `<form class="jx-caja ${cerca ? "cerca" : ""}" id="juan-form"><div id="thumbs"></div><textarea id="juan-input" rows="${cerca ? 1 : 2}" aria-label="Mensaje para Juan" placeholder="${cerca ? "Seguí la charla…" : matchMedia("(max-width:760px)").matches ? "Escribile a Juan IA…" : "Escribile a Juan IA: qué está trabado o qué querés decidir…"}"></textarea><div class="jx-pie"><button type="button" class="jx-icono" id="attach" data-tip="Adjuntar" aria-label="Adjuntar archivo">${ic("plus")}</button><input type="file" id="attach-input" multiple hidden>${cerca ? "" : mirada}${cliente}<span class="jx-esp"></span>${botonVoz("juan-input")}${enviar}</div></form>${juanError ? `<div class="jx-error" role="alert">${esc(juanError)}</div>` : ""}`;
};

const juanPlegados = new Set();

/** Lo técnico no se lee en la charla: la ruta pasa a ser una tarjeta y la cita del SOP no se muestra. */
const textoDeJuan = texto => sinRutasSueltas(texto).split("\n").filter(l => !/^\s*sale del? .*(sop|clase \d|advantage|marketing 100k|radar)/i.test(l)).join("\n");

const PASO_VERBO = { leer: "Leer", buscar: "Buscar", editar: "Editar" };
const nombreDePaso = detalle => String(detalle ?? "").replace(/^[a-z]+:\/\//, "").split("/").filter(Boolean).at(-1)?.replace(/[-_]/g, " ") ?? "";

/** El agente a veces describe el paso en inglés: ahí se arma en castellano con lo que hizo de verdad. */
function pasoLegible(p) {
	if (p.text && !/^[A-Z][a-z]+ing\b/.test(p.text)) return p.text;
	if (p.kind === "comando") return "Ejecutar un comando";
	const nombre = nombreDePaso(p.detail);
	if (p.kind === "herramienta") return nombre ? nombre[0].toUpperCase() + nombre.slice(1) : "Usar una herramienta";
	return `${PASO_VERBO[p.kind] ?? "Revisar"} ${nombre}`.trim();
}

/** Lo que hizo, en renglones livianos: mientras trabaja se ve abierto, después se pliega. */
function accionesHtml(pasos, clave, vivo) {
	if (!pasos?.length) return "";
	const abierto = vivo ? !juanPlegados.has(clave) : juanPlegados.has(clave);
	const textos = pasos.map(pasoLegible).filter((t, i, todos) => t !== todos[i - 1]);
	const filas = textos.map((t, i) => `<div class="jpaso ${vivo && i === textos.length - 1 ? "ahora" : ""}">${esc(t)}</div>`).join("");
	const titulo = vivo ? "Trabajando" : `${textos.length} ${textos.length === 1 ? "acción" : "acciones"}`;
	return `<div class="jacc ${abierto ? "abierta" : ""}"><button data-juan-plegar="${esc(clave)}">${titulo}${ic("chevron-down")}</button>${abierto ? `<div class="jpasos">${filas}</div>` : ""}</div>`;
}

let juanBusca = "";
let juanHistorial = false; // los chats arrancan guardados: se despliegan con el ícono de arriba a la izquierda
const juanAngosto = matchMedia("(max-width:1099px)");

/** El logo oficial de Juan IA (el mismo de la landing, ui/juan-ia.svg, sin tocar): la marca del chat y el centro del
 * indicador de "pensando". Se usa como imagen, así su forma no se deforma y sus ids internos no chocan con la página. */
const juanLogo = (clase = "") => `<img class="jx-logo ${clase}" src="/ui/juan-ia.svg" alt="" aria-hidden="true" draggable="false" decoding="async">`;
const JUAN_MARCA = `<span class="jx-marca" aria-hidden="true">${juanLogo()}</span>`;

/** Mientras Juan responde: el logo con un aro que gira y una luz que lo cruza, y al lado lo que está haciendo de verdad.
 * Las etapas salen de lo que informa el servicio (st.juanPasos[chat]): antes de que el servidor confirme, "Recibiendo tu
 * consulta"; sin pasos todavía, "Preparando la respuesta"; con pasos, el último, con su ícono. No hay etapas inventadas,
 * ni razonamiento privado, ni demoras para lucirse: si la respuesta llega rápido, el indicador se va. */
// v2 (01/12, pedido del dueño: "animaciones que tengan que ver con el tema y que cambien a medida que avanza"): una tarjeta
// con una mini escena distinta por etapa (recibe tu mensaje, lee el SOP, mira tus números, arma el plan, usa una
// herramienta, ejecuta, escribe la respuesta), el texto de la etapa con un brillo que lo recorre, el tiempo que va
// pasando y los pasos ya hechos tildados debajo. Animaciones en ds-juan.css ("Juan trabajando", prefijo jxa-).
const JUAN_ESCENA = {
	recibe: () => `<span class="jxa jxa-recibe"><i class="jxa-burbuja"></i><i class="jxa-p"></i><i class="jxa-p"></i><i class="jxa-p"></i><span class="jxa-nucleo">${juanLogo()}</span></span>`,
	leer: () => `<span class="jxa jxa-leer"><span class="jxa-hoja"><i></i><i></i><i></i><i></i><i></i></span><i class="jxa-scan"></i></span>`,
	buscar: () => `<span class="jxa jxa-buscar"><span class="jxa-barras"><i></i><i></i><i></i><i></i><i></i></span><svg class="jxa-curva" viewBox="0 0 64 40" aria-hidden="true"><polyline points="3,33 15,25 27,28 39,15 51,18 61,6"/></svg></span>`,
	editar: () => `<span class="jxa jxa-editar"><span class="jxa-lista"><i><b></b><s></s></i><i><b></b><s></s></i><i><b></b><s></s></i></span></span>`,
	herramienta: () => `<span class="jxa jxa-herramienta">${MAQ_ICONO}</span>`,
	comando: () => `<span class="jxa jxa-comando"><span class="jxa-term"><b>›</b><span class="jxa-tipeo"></span><i class="jxa-cursor"></i></span></span>`,
	prepara: () => `<span class="jxa jxa-prepara"><i></i><i></i><i></i><b class="jxa-pluma"></b></span>`,
};
const JUAN_HACE = { recibe: "Recibiendo", leer: "Leyendo", buscar: "Mirando tus números", editar: "Armando", herramienta: "Usando una herramienta", comando: "Ejecutando", prepara: "Escribiendo" };
const JUAN_TILDE = '<svg class="jx-proc__tilde" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
function juanProcesando(chat, pasos, enviando) {
	const n = pasos.length;
	const ultimo = pasos.at(-1);
	const tipo = enviando ? "recibe" : !n ? "prepara" : JUAN_ESCENA[ultimo.kind] ? ultimo.kind : "prepara";
	const etapa = enviando ? { clave: "recibe", texto: "Recibiendo tu consulta" } : !n ? { clave: "prepara", texto: "Preparando la respuesta" } : { clave: `p${n}`, texto: pasoLegible(ultimo) };
	// el reloj: desde que mandaste el mensaje (lo llena juanTiempos(), así repintar no cambia el HTML)
	const desde = enviando ? (juanEnviando ? (juanEnviando.desde ??= Date.now()) : 0) : Date.parse(chat.at ?? "") || 0;
	const hechos = pasos.slice(0, -1).map(pasoLegible).filter((t, i, todos) => t !== todos[i - 1]);
	const lista = hechos.length ? `<ul class="jx-proc__hechos">${hechos.slice(-3).map(t => `<li>${JUAN_TILDE}<span>${esc(t)}</span></li>`).join("")}${hechos.length > 3 ? `<li class="mas">y ${hechos.length - 3} más</li>` : ""}</ul>` : "";
	return `<div class="jx-el jx-proc" role="status" aria-live="polite" data-tipo="${tipo}"><div class="jx-proc__cab"><span class="jx-proc__logo">${juanLogo()}<i class="jx-proc__aro" aria-hidden="true"></i><i class="jx-proc__brillo" aria-hidden="true"></i></span><b>Juan IA</b><span class="jx-proc__hace">${JUAN_HACE[tipo]}</span>${desde ? `<span class="jx-proc__tiempo" data-desde="${desde}"></span>` : ""}</div><div class="jx-proc__cuerpo"><span class="jx-proc__escena" data-etapa="${etapa.clave}" aria-hidden="true">${JUAN_ESCENA[tipo]()}</span><div class="jx-proc__txt"><p class="jx-proc__etapa" data-etapa="${etapa.clave}"><span class="jx-proc__brilla">${esc(etapa.texto)}…</span></p>${lista}</div></div></div>`;
}
/** El tiempo que lleva Juan con tu consulta: se escribe acá cada segundo (no en el HTML, para no repintar la charla). */
function juanTiempos() {
	for (const t of document.querySelectorAll(".jx-proc__tiempo[data-desde]")) {
		const s = Math.max(0, Math.round((Date.now() - Number(t.dataset.desde)) / 1000));
		t.textContent = s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
	}
}
setInterval(juanTiempos, 1000);
/** Si el mensaje no salió: se dice en simple y se puede reintentar con el mismo texto. */
let juanFallo = null;
const juanFalloHtml = () => `<div class="jx-el jx-proc is-error" role="alert"><span class="jx-proc__logo">${juanLogo()}</span><div class="jx-proc__txt"><p class="jx-proc__etapa"><span>No se pudo completar la respuesta.</span> <button class="jx-proc__reintentar" data-juan-reintentar>Reintentar</button></p>${juanFallo?.error ? `<p class="jx-proc__det">${esc(juanFallo.error)}</p>` : ""}</div></div>`;
const ICONO_HISTORIAL = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 8v4l3 2"/></svg>';

/** El historial: buscar, hoy / antes, y borrar. */
function juanRiel(chats) {
	const q = juanBusca.trim().toLowerCase();
	const lista = q ? chats.filter(c => `${c.titulo} ${nombreProyecto(c.proyecto) ?? ""}`.toLowerCase().includes(q)) : chats;
	const hoy = new Date().toDateString();
	const fila = c => `<li class="${c.id === juanAbierto ? "on" : ""}"><button class="jx-chat" data-juan-abrir="${c.id}" ${c.id === juanAbierto ? 'aria-current="true"' : ""}><b>${esc(c.titulo)}</b><small>${c.esperando ? "Pensando…" : `${nombreProyecto(c.proyecto) ? `${esc(nombreProyecto(c.proyecto))} · ` : ""}${ago(c.at)}`}</small></button><button class="jx-borrar" data-juan-borrar="${c.id}" data-tip="Borrar" aria-label="Borrar el chat ${esc(c.titulo)}">${ic("trash-2")}</button></li>`;
	const grupo = (titulo, l) => (l.length ? `<h3>${titulo}</h3><ul>${l.map(fila).join("")}</ul>` : "");
	return `<aside class="jx-riel" aria-label="Conversaciones con Juan">
		<header><b>Conversaciones</b><button class="jx-icono" data-juan-nuevo data-tip="Chat nuevo" aria-label="Chat nuevo">${ic("pencil")}</button><button class="jx-icono jx-cerrar" data-jx-historial aria-label="Cerrar las conversaciones">${ic("x")}</button></header>
		<label class="jx-busca">${ic("search")}<span class="ds-sr">Buscar una conversación</span><input id="jx-busca" type="search" autocomplete="off" placeholder="Buscar" value="${esc(juanBusca)}"></label>
		<div class="jx-lista">${grupo("Hoy", lista.filter(c => new Date(c.at).toDateString() === hoy))}${grupo(lista.some(c => new Date(c.at).toDateString() === hoy) ? "Antes" : "Recientes", lista.filter(c => new Date(c.at).toDateString() !== hoy))}${lista.length ? "" : `<p>${q ? "Ninguna conversación con eso." : "Todavía no hablaste con Juan."}</p>`}</div>
	</aside>`;
}

function juanHtml() {
	const chats = state.juanChats ?? [];
	const hablando = juanEnviando && (juanEnviando.id ?? null) === (juanAbierto ?? null) ? { rol: "yo", texto: juanEnviando.marca } : null;
	const abierto = chats.find(c => c.id === juanAbierto);
	const chat = hablando ? { ...(abierto ?? { id: "", titulo: "", proyecto: proyectoElegido() || undefined }), mensajes: [...(abierto?.mensajes ?? []), hablando], esperando: true } : abierto;
	const verRiel = juanHistorial;
	const botonHistorial = `<button class="jx-icono jx-abrir" data-jx-historial aria-expanded="${verRiel}" aria-label="${verRiel ? "Guardar las conversaciones" : "Ver las conversaciones"}" data-tip="Conversaciones">${ICONO_HISTORIAL}</button>`;
	const marco = (clase, contenido) => `<div class="jx ${clase} ${verRiel ? "con-riel" : ""}">${verRiel ? juanRiel(chats) : ""}<section class="jx-main">${contenido}</section></div>`;

	const tema = JUAN_TEMAS.find(t => t[0] === juanTema) ?? JUAN_TEMAS[0];

	// La charla (rediseño 01/12): barra y caja de vidrio flotando sobre el hilo; cada respuesta de Juan es una tarjeta
	// con su firma, lo que consultó, el texto y "Copiar". Las sugerencias quedan solo en el inicio: una vez que mandaste tu
	// primer mensaje no aparecen más (pedido del dueño, 01/12).
	if (chat) {
		// La respuesta que acaba de llegar se arma de a partes (solo esa y solo un momento: si la charla se repinta, lo
		// demás no vuelve a animarse). Se nota comparando cuántos mensajes tenía esta charla la vez anterior.
		if (abierto) {
			const antes = juanContados.get(abierto.id);
			if (antes !== undefined && abierto.mensajes.length > antes && abierto.mensajes.at(-1)?.rol === "juan") juanNueva = { chat: abierto.id, i: abierto.mensajes.length - 1, hasta: Date.now() + 2500 };
			juanContados.set(abierto.id, abierto.mensajes.length);
		}
		const esNueva = i => juanNueva && juanNueva.chat === chat.id && juanNueva.i === i && Date.now() < juanNueva.hasta;
		const respuesta = (m, i) => {
			const texto = m.frenado ? "" : textoDeJuan(m.texto);
			const copiar = texto ? (copies.set(`juan-${chat.id}-${i}`, texto), `<button class="jx-accion" data-copy="juan-${esc(chat.id)}-${i}" aria-label="Copiar la respuesta">${ic("copy")}<span>Copiar</span></button>`) : "";
			return `<article class="jx-el jx-resp${m.frenado ? " is-frenada" : ""}${esNueva(i) ? " is-nueva" : ""}"><header class="jx-resp__cab">${JUAN_MARCA}<b>Juan IA</b>${accionesHtml(m.pasos, `${chat.id}-${i}`, false)}</header><div class="jx-el__txt">${m.frenado ? `<p class="jx-pensando">${esc(m.texto)}</p>` : `${md(texto)}${archivosDe(m.texto).map(r => fileCard(r)).join("")}`}</div>${copiar ? `<footer class="jx-resp__pie">${copiar}</footer>` : ""}</article>`;
		};
		// tu mensaje recién mandado (el que todavía no confirmó el servidor) sube; los demás quedan quietos
		const burbujas = chat.mensajes.map((m, i) => (m.rol === "yo" ? `<div class="jx-yo${m === hablando ? " is-nueva" : ""}">${md(m.texto)}</div>` : respuesta(m, i))).join("");
		const vivos = chat.esperando ? (state.juanPasos?.[chat.id] ?? []) : [];
		const espera = chat.esperando ? juanProcesando(chat, vivos, Boolean(hablando)) : juanFallo && (juanFallo.chat ?? null) === (juanAbierto ?? null) ? juanFalloHtml() : "";
		const n = chat.mensajes.length;
		const sub = `${esc(nombreProyecto(chat.proyecto) ?? "General")} · ${n} ${n === 1 ? "mensaje" : "mensajes"}`;
		return marco("jx-charla", `<header class="jx-barra"><button class="jx-boton" data-juan-nuevo>${ic("chevron-left")}<span>Inicio</span></button><div class="jx-barra__t"><b class="jx-titulo">${esc(chat.titulo || "Chat nuevo")}</b><small>${sub}</small></div>${botonHistorial}</header><div class="jmsgs jx-hilo" data-charla="${chat.id}:${chat.mensajes.length}"><div class="jx-col">${burbujas}${espera}</div></div><div class="jx-abajo">${juanCaja(chat, true)}</div>`);
	}

	// Juan habla primero: las preguntas salen de lo que está pasando en tu negocio. Tocar una la deja escrita en la caja
	// (data-juan-idea), lista para mandar o para cambiarla.
	const preguntas = preguntasDeJuan(tema);
	const primero = (state.settings?.owner?.name ?? "").split(/\s+/)[0];
	const de = nombreProyecto(proyectoElegido());
	const filas = preguntas.map(p => `<li><button data-juan-idea="${esc(p.texto)}"><span class="jx-dato"><b>${esc(p.dato)}</b><small>${esc(p.de)}</small></span><span class="jx-preg">${esc(p.texto)}</span>${ic("arrow-up-right")}</button></li>`).join("");
	// El inicio (pedido del dueño, 01/12): el saludo arriba a la izquierda, las conversaciones arriba a la derecha, las
	// sugerencias justo encima de la caja y la caja siempre abajo, como en la charla.
	return marco("jx-inicio", `<header class="jx-cab">
		<div class="jx-saludo"><p class="jx-quien">${JUAN_MARCA}<span>Juan IA <i>·</i> asesor del método ATV</span></p><h1>¿Qué destrabamos hoy${primero ? `, ${esc(primero)}` : ""}?</h1><p class="jx-bajada">${de ? `Estoy mirando <b>${esc(de)}</b>.` : "Conozco tu roadmap, tus pendientes y tus métricas."}</p></div>
		${botonHistorial}
	</header>
	<div class="jx-medio">${filas ? `<section class="jx-lecturas" aria-labelledby="jx-lec"><h2 id="jx-lec">${tema[0] === "para-vos" ? "Lo que yo miraría" : `Desde ${tema[1].toLowerCase()}`}</h2><ul>${filas}</ul></section>` : ""}</div>
	<div class="jx-abajo">${juanCaja(null, false)}</div>`);
}

/** Las preguntas con las que Juan abre la charla: salen del estado real (roadmap, lo que espera tu OK, KPIs, reportes).
 * Si no hay nada que mirar, quedan las del tema elegido. Siempre tres como mucho: simple. */
function preguntasDeJuan(tema) {
	const senales = [];
	const r = state.roadmap;
	const paso = r?.pasos?.find(p => p.estado === "en curso");
	if (paso) senales.push({ de: "Roadmap", dato: `${paso.n}/${r.pasos.length}`, texto: `Estoy en «${paso.titulo}». ¿Qué tendría que estar listo para aprobar este paso?` });
	const piden = pending().length;
	if (piden) senales.push({ de: piden === 1 ? "Pendiente" : "Pendientes", dato: String(piden), texto: `Tengo ${piden} ${piden === 1 ? "pedido" : "pedidos"} esperando mi OK. ¿Cuál aprobarías primero y por qué?` });
	const kpi = proposed()[0];
	if (kpi) senales.push({ de: "Meta", dato: String(kpi.target), texto: `${kpi.proposedBy} propuso medir «${kpi.name}» con meta ${kpi.target}. ¿Es el número correcto para esta etapa?` });
	// En "Para vos" van las señales del negocio y se completa con las del tema; en las otras miradas, las del tema.
	const delTema = tema[2].map(texto => ({ de: tema[1] === "Para vos" ? "Idea" : tema[1], dato: "→", texto }));
	return (tema[0] === "para-vos" ? [...senales, ...delTema] : delTema).slice(0, 4);
}

async function enviarAJuan() {
	const input = document.getElementById("juan-input");
	const escrito = input?.value.trim() ?? "";
	if (audiosEnCamino()) return;
	const archivos = attached.splice(0);
	paintThumbs();
	const texto = [escrito || (archivos.length ? "Mirá esto." : ""), ...lineasAdjuntos(archivos)].filter(Boolean).join("\n\n");
	if (!texto) return;
	guardarEscrito("juan-input", "");
	input.value = "";
	grow(input);
	estadoScroll.juan.pegado = true;
	// Tu mensaje se ve al toque, con el indicador al lado, mientras el servidor lo recibe.
	const enviando = { id: juanAbierto ?? null, marca: texto };
	juanEnviando = enviando;
	juanFallo = null;
	lastBody = "";
	renderBody();
	const res = await api("/juan/chats", { method: "POST", body: JSON.stringify({ texto, chat: juanAbierto ?? undefined, proyecto: proyectoElegido() || undefined }) }).catch(() => null);
	const cuerpo = res ? await res.json().catch(() => ({})) : {};
	if (juanEnviando === enviando) juanEnviando = null;
	juanError = res?.ok ? "" : (cuerpo.error ?? "No se pudo enviar");
	if (res?.ok) {
		juanAbierto = cuerpo.id;
		await loadState();
	} else {
		juanFallo = { chat: enviando.id, texto, error: cuerpo.error ?? "" };
	}
	if (!res?.ok && (!input.isConnected || !input.value)) {
		const caja = document.getElementById("juan-input");
		if (caja) {
			caja.value = escrito;
			grow(caja);
			guardarEscrito("juan-input", escrito);
		}
		// Si no salió, los archivos vuelven a quedar listos para mandar.
		attached.push(...archivos);
		paintThumbs();
	}
	lastBody = "";
	renderBody();
}

async function frenarJuan(id) {
	const res = await api(`/juan/chats/${id}/frenar`, { method: "POST" });
	juanError = res.ok ? "" : "No se pudo frenar a Juan";
	if (res.ok) await loadState();
	lastBody = "";
	renderBody();
}

async function borrarChatDeJuan(id) {
	const chat = (state.juanChats ?? []).find(c => c.id === id);
	if (!chat || !confirm(`¿Borrar el chat "${chat.titulo}"? No se puede recuperar.`)) return;
	const res = await api(`/juan/chats/${id}`, { method: "DELETE" });
	juanError = res.ok ? "" : "No se pudo borrar el chat";
	if (res.ok) {
		if (juanAbierto === id) juanAbierto = null;
		await loadState();
	}
	lastBody = "";
	renderBody();
}

document.addEventListener("change", e => {
	if (e.target.id !== "juan-proyecto") return;
	juanProyecto = e.target.value;
	lastBody = "";
	renderBody();
});

document.addEventListener("submit", e => {
	if (e.target.id !== "juan-form") return;
	e.preventDefault();
	void enviarAJuan();
});

/** Buscar en la Bandeja filtra la lista mientras escribís. */
document.addEventListener("input", e => {
	if (e.target.id !== "bw-busca") return;
	bwBusca = e.target.value;
	renderBody();
});

/** Escribir en un chat de la Bandeja le manda el mensaje a ese agente (o a #ceo). */
document.addEventListener("submit", async e => {
	if (e.target.id !== "bw-form") return;
	e.preventDefault();
	const caja = document.getElementById("bw-input");
	const escrito = caja.value.trim();
	if (audiosEnCamino()) return;
	const adjuntos = attached.splice(0);
	const texto = [escrito || (adjuntos.length ? "Mirá esto." : ""), ...lineasAdjuntos(adjuntos)].filter(Boolean).join("\n\n");
	if (!texto) return;
	caja.value = "";
	caja.style.height = "";
	bwBajarHasta = Date.now() + 15_000;
	if (bandejaChat === "ceo") {
		await api("/ceo", { method: "POST", body: JSON.stringify({ text: texto }) });
		return loadState();
	}
	bwEnviando.push({ chat: bandejaChat, text: texto, at: new Date().toISOString() });
	renderBody();
	const res = await api(`/agents/${bandejaChat}/order`, { method: "POST", body: JSON.stringify({ text: texto }) });
	if (!res.ok) {
		bwEnviando.splice(bwEnviando.findIndex(s => s.text === texto), 1);
		caja.value = escrito;
		attached.push(...adjuntos);
		renderBody();
		return;
	}
	void cargarHiloBandeja();
});

/** El pedido del tablero va a quien elegiste (el Asistente por defecto) y se abre su chat en la Bandeja,
 * donde se ve tu mensaje y lo que contesta. Si no se pudo mandar, el texto vuelve a la caja. */
document.addEventListener("submit", async e => {
	if (e.target.id !== "tb-form") return;
	e.preventDefault();
	const caja = document.getElementById("tb-input");
	const texto = caja.value.trim();
	const destino = tbDestino();
	if (!texto || !destino || audiosEnCamino()) return;
	caja.value = "";
	caja.style.height = "";
	bandejaChat = destino.id;
	store("bandejaChat", bandejaChat);
	bwAbierto = true;
	bwFoco = null;
	bwBajarHasta = Date.now() + 15_000;
	bwEnviando.push({ chat: destino.id, text: texto, at: new Date().toISOString() });
	go({ type: "bandeja" });
	const res = await api(`/agents/${destino.id}/order`, { method: "POST", body: JSON.stringify({ text: texto }) }).catch(() => null);
	if (!res?.ok) {
		bwEnviando.splice(bwEnviando.findIndex(s => s.text === texto), 1);
		avisoDeVoz("Tu pedido no llegó. Probá de nuevo.");
		renderBody();
		const otra = document.getElementById("bw-input");
		if (otra) otra.value = texto;
		return;
	}
	await loadState();
	void cargarHiloBandeja();
});

/** Al escribir @ en el chat de un agente aparecen Juan, que responde antes de que el agente actúe, y Jeremy, que revisa lo que hizo. */
const MENCION = /(^|\s)@(\p{L}*)$/u;

function mencionables() {
	const juan = state.agents.find(a => a.role === "juan");
	return [
		...(juan ? [{ id: "juan", nombre: "Juan IA", sub: "Responde antes de que el agente actúe", av: avatar(juan) }] : []),
		...(state.conJeremy === false ? [] : [{ id: "jeremy", nombre: "Jeremy", sub: state.jeremyRevision ? "Revisa lo que hizo el agente" : "Falta conectarlo en Ajustes, Tus claves", av: avatar({ id: "jeremy" }) }]),
	];
}

/** Las cajas donde se le escribe a un agente: el chat, la Bandeja y la barra del Tablero. En todas se puede etiquetar. */
const CAJAS_MENCION = new Set(["input", "bw-input", "tb-input"]);
const cajaConMencion = el => Boolean(el && CAJAS_MENCION.has(el.id) && !(el.id === "bw-input" && document.querySelector(".bwhilo")?.dataset.chat === "ceo"));
let cajaMencion = null;

function mencionEnCurso(input) {
	const antes = input.value.slice(0, input.selectionStart);
	const m = MENCION.exec(antes);
	const opciones = m ? mencionables().filter(o => o.id.startsWith(m[2].toLowerCase())) : [];
	return opciones.length ? { desde: antes.length - m[2].length - 1, hasta: input.selectionStart, opciones } : null;
}

function pintarMencion(input) {
	const abierta = document.getElementById("mpop");
	const en = input && mencionEnCurso(input);
	if (!en) return void abierta?.remove();
	const ids = en.opciones.map(o => o.id).join(",");
	if (abierta?.dataset.ids === ids) return;
	abierta?.remove();
	cajaMencion = input;
	input.closest(".composer, .bwcaja, .tbpedido")?.insertAdjacentHTML("afterbegin", `<div class="mpop" id="mpop" role="listbox" aria-label="Etiquetar" data-ids="${ids}">${en.opciones.map((o, i) => `<button type="button" class="mitem ${i ? "" : "on"}" role="option" data-mencion="${o.id}">${o.av}<span><b>${o.nombre}</b><small>${o.sub}</small></span></button>`).join("")}</div>`);
}

/** Las etiquetas se pintan mientras escribís: una copia del texto atrás de la caja, que solo se ve cuando hay una mención. */
const ETIQUETA = /(^|\s)(@(?:juan|jeremy))(?![\p{L}\p{N}])/giu;
// La copia con las menciones tiene que moverse con la caja: si no, al escribir mucho el cursor queda lejos del texto.
document.addEventListener("scroll", e => {
	if (e.target?.id !== "input") return;
	const espejo = document.getElementById("espejo");
	if (espejo) espejo.scrollTop = e.target.scrollTop;
}, true);

function pintarEspejo(input) {
	const espejo = document.getElementById("espejo");
	if (!input || !espejo) return;
	const nombres = mencionables().map(o => o.id);
	const hay = [...input.value.matchAll(ETIQUETA)].some(m => nombres.includes(m[2].slice(1).toLowerCase()));
	input.parentElement.classList.toggle("con-mencion", hay);
	espejo.innerHTML = hay ? `${esc(input.value).replace(ETIQUETA, '$1<span class="at">$2</span>')}${input.value.endsWith("\n") ? " " : ""}` : "";
	espejo.scrollTop = input.scrollTop;
}

function elegirMencion(id) {
	const input = cajaMencion?.isConnected ? cajaMencion : document.getElementById("input");
	const en = input && mencionEnCurso(input);
	const elegido = id ?? document.querySelector("#mpop .mitem.on")?.dataset.mencion;
	document.getElementById("mpop")?.remove();
	if (!en || !elegido) return;
	input.value = `${input.value.slice(0, en.desde)}@${elegido} ${input.value.slice(en.hasta)}`;
	const caret = en.desde + elegido.length + 2;
	input.setSelectionRange(caret, caret);
	input.focus();
	if (input.id === "input") grow(input);
	else input.dispatchEvent(new Event("input", { bubbles: true }));
	pintarEspejo(input);
}

document.addEventListener("input", e => {
	if (!cajaConMencion(e.target)) return;
	pintarMencion(e.target);
	if (e.target.id === "input") pintarEspejo(e.target);
});
document.addEventListener(
	"scroll",
	e => {
		if (e.target.id === "input") pintarEspejo(e.target);
	},
	true,
);
document.addEventListener("click", e => {
	const mencion = e.target.closest("[data-mencion]");
	if (mencion) return void elegirMencion(mencion.dataset.mencion);
	if (cajaConMencion(e.target)) pintarMencion(e.target);
	else document.getElementById("mpop")?.remove();
});
document.addEventListener("mousedown", e => {
	if (e.target.closest("[data-mencion]")) e.preventDefault();
});
// Va antes que el Enter que envía: con la lista abierta, Enter o Tab eligen al marcado y las flechas se mueven.
document.addEventListener(
	"keydown",
	e => {
		if (!cajaConMencion(e.target) || !document.getElementById("mpop")) return;
		if ((e.key === "Enter" && !e.shiftKey) || e.key === "Tab") {
			e.preventDefault();
			e.stopImmediatePropagation();
			elegirMencion();
		} else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			e.stopImmediatePropagation();
			const items = [...document.querySelectorAll("#mpop .mitem")];
			const i = items.findIndex(x => x.classList.contains("on"));
			items[i]?.classList.remove("on");
			items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.classList.add("on");
		} else if (e.key === "Escape") {
			e.stopImmediatePropagation();
			document.getElementById("mpop").remove();
		}
	},
	true,
);

document.addEventListener("keydown", e => {
	if (e.target.id === "juan-input" && e.key === "Enter" && !e.shiftKey) {
		e.preventDefault();
		void enviarAJuan();
	}
});

document.addEventListener("click", e => {
	const hist = e.target.closest("[data-jx-historial]");
	if (hist || (juanHistorial && view.type === "juan" && e.target.classList?.contains("con-riel"))) {
		juanHistorial = !juanHistorial;
		lastBody = "";
		return renderBody();
	}
	const t = e.target.closest("[data-juan-nuevo],[data-juan-abrir],[data-juan-borrar],[data-juan-frenar],[data-juan-tema],[data-juan-idea],[data-juan-plegar],[data-juan-reintentar]");
	if (!t) return;
	const d = t.dataset;
	if ((d.juanAbrir || "juanNuevo" in d) && juanAngosto.matches) juanHistorial = false;
	if (d.juanBorrar) return void borrarChatDeJuan(d.juanBorrar);
	if (d.juanFrenar) return void frenarJuan(d.juanFrenar);
	if ("juanReintentar" in d) {
		const caja = document.getElementById("juan-input");
		if (caja && !caja.value.trim() && juanFallo?.texto) caja.value = juanFallo.texto;
		return void document.getElementById("juan-form")?.requestSubmit();
	}
	if (d.juanPlegar) juanPlegados[juanPlegados.has(d.juanPlegar) ? "delete" : "add"](d.juanPlegar);
	if ("juanNuevo" in d) juanAbierto = null;
	if (d.juanAbrir) juanAbierto = d.juanAbrir;
	if (d.juanTema) juanTema = d.juanTema;
	juanError = "";
	lastBody = "";
	renderBody();
	if (d.juanIdea) {
		const input = document.getElementById("juan-input");
		input.value = d.juanIdea;
		grow(input);
		input.focus();
	}
});

// Una imagen que el agente nombró pero no guardó: en vez del ícono roto, un aviso claro.
document.addEventListener(
	"error",
	e => {
		const img = e.target;
		if (!(img instanceof HTMLImageElement) || !img.closest(".bub, .tx, .jel, #file") || img.dataset.rota) return;
		img.dataset.rota = "1";
		const aviso = document.createElement("span");
		aviso.className = "sinimg";
		aviso.textContent = `No está la imagen${img.alt && !/\.(png|jpe?g|webp)$/i.test(img.alt) ? `: ${img.alt}` : ""}. Quien la mandó no la llegó a guardar.`;
		img.replaceWith(aviso);
	},
	true,
);

/** A quién le pasó trabajo este agente y siguen en eso: el pedido viaja de él a ellos mientras trabajan. */
function paseHtml(a) {
	const alcanzo = [...(state.pases?.[a.id] ?? [])].reverse();
	const todos = alcanzo.map(p => ({ ...state.agents.find(x => x.id === p.id), desde: p.at })).filter(x => x.id && (x.busy || x.queued));
	const trabajando = todos.slice(0, 3);
	if (!trabajando.length) return "";
	const inicio = Math.min(...trabajando.map(x => Date.parse(x.desde)));
	const cuadro = (x, i) => `<div class="pase-ag"><span class="pase-cuadro pase-anim" style="animation-delay:${i * 0.7}s">${avatar(x)}</span><b>${esc(x.name)}</b><small>${esc(x.ahora ? pasoLegible(x.ahora) : x.busy ? "Trabajando" : "Por arrancar")}</small></div>`;
	return `<div class="pase" aria-label="Tu equipo trabajando"><div class="pase-fila"><div class="pase-ag"><span class="pase-cuadro yo">${avatar(a)}</span><b>${esc(a.name)}</b></div><div class="pase-via" aria-hidden="true"><i class="pase-anim"></i><i class="pase-anim"></i></div><div class="pase-equipo">${trabajando.map(cuadro).join("")}</div></div><div class="pase-pie"><span class="pase-punto pase-anim"></span>${todos.length === 1 ? `${esc(todos[0].name)} está trabajando en lo que le pasó` : `${todos.length} trabajando en lo que les pasó`}<small>${ago(new Date(inicio).toISOString())}</small></div></div>`;
}

/** En la barra el roadmap se ve de un vistazo: en qué paso va y cuánto falta. */
function roadmapFila() {
	const r = state.roadmap;
	const on = view.type === "roadmap" ? "on" : "";
	if (!r) return `<button class="row ${on}" data-view="roadmap">${ic("route")}Roadmap</button>`;
	const actual = r.pasos.find(p => p.estado === "en curso");
	const tramos = r.pasos.map(p => `<i class="${p.estado === "aprobado" ? "ok" : p.estado === "en curso" ? "ahora" : ""}"></i>`).join("");
	return `<button class="rmfila ${on}" data-view="roadmap"><span class="rmfila-top">${ic("route")}<b>Roadmap</b><small>${actual ? `${actual.n} de ${r.pasos.length}` : "Terminado"}</small></span><span class="rmfila-paso">${esc(actual ? actual.titulo : r.titulo)}</span><span class="rmfila-barra">${tramos}</span></button>`;
}

/** Roadmap como sendero: un círculo por paso en zigzag, el paso abierto con sus tareas y el punto de encuentro antes del siguiente. */
const RM = { ancho: 1000, izq: 300, der: 720, fila: 170, top: 92 };
let rmAbierto = null;
let rmVista = { x: 0, y: 0, s: 1 };
/** Alto real de cada tarjeta abierta, medido en pantalla: el cálculo previo es solo para la primera vez. */
const rmAltos = new Map();

/** Lo que se entregó mientras el paso estuvo abierto: archivos que pasaron por la Bandeja y lo que se publicó. */
/** Lo entregado en una tarea, a la vista: qué es (el Miro, el Typeform, el archivo) y un botón para abrirlo. Las versiones viejas, plegadas. */
const rmNombreDe = e => {
	if (e.link) {
		try {
			const u = new URL(e.link);
			const host = u.hostname.replace(/^www\./, "");
			const cola = u.pathname.split("/").filter(Boolean).at(-1) ?? "";
			return { icono: "globe", texto: `${host}${cola ? ` · ${cola.length > 18 ? `${cola.slice(0, 16)}…` : cola}` : ""}` };
		} catch {
			return { icono: "globe", texto: e.link };
		}
	}
	return { icono: "file-text", texto: (e.archivo ?? "").split("/").at(-1) };
};
const rmAbrir = e => (e.link ? `<a href="${esc(e.link)}" target="_blank" rel="noreferrer">Abrir</a>` : `<button data-file="${esc(e.archivo)}">Ver</button>`);
const rmFila = (e, extra = "", t) => {
	const n = rmNombreDe(e);
	const lapiz = t ? `<button class="rmcitar" data-rm-citar="${esc(t.texto)}" data-rm-ref="${esc(e.link ?? e.archivo)}" aria-label="Pedir un cambio en ${esc(t.texto)}" title="Pedir un cambio">${ic("pencil")}</button>` : "";
	return `<span class="rmentrega ${extra}">${ic(n.icono)}<span class="rmentrega-n">${esc(n.texto)}</span>${rmAbrir(e)}${lapiz}</span>`;
};
/** El link que un agente dejó escrito en el texto de la tarea también es una entrega. */
const rmLinkDe = t => t.link ?? /https:\/\/[^\s)]+/.exec(t.texto)?.[0]?.replace(/[.,;]+$/, "");
function rmEntregaHtml(t) {
	const link = rmLinkDe(t);
	const filas = [link && { link }, t.archivo && { archivo: t.archivo }].filter(Boolean);
	if (!filas.length) return "";
	const viejas = t.versiones ?? [];
	return `<span class="rmentregas">${filas.map(e => rmFila(e, "", t)).join("")}${viejas.length ? `<details class="rmvers"><summary>${viejas.length === 1 ? "1 versión anterior" : `${viejas.length} versiones anteriores`}</summary>${viejas.map(v => [v.link && { link: v.link }, v.archivo && { archivo: v.archivo }].filter(Boolean).map(e => rmFila(e, "vieja")).join("")).join("")}</details>` : ""}</span>`;
}

/** Lo que ocupa la tarjeta abierta, para que el paso siguiente quede debajo y no tapado. */
function rmAltoTarjeta(p) {
	const lineas = texto => Math.ceil((texto?.length ?? 0) / 50);
	const tareas = p.tareas.length ? 24 + p.tareas.reduce((n, t) => n + lineas(t.texto) * 20 + (t.quien ? 18 : 0) + 14, 0) : 60;
	const pie = p.estado === "en curso" ? 40 + lineas(p.listoCuando || "x") * 18 + 52 : 40;
	const entregas = p.tareas.reduce((n, t) => n + (t.link ? 1 : 0) + (t.archivo ? 1 : 0) + (t.versiones?.length ? 1 : 0), 0);
	const partes = p.partes?.length ? p.partes.length * 90 + 40 : 0;
	return 32 + 22 + lineas(p.detalle) * 20 + tareas + pie + entregas * 34 + partes;
}

/** El Roadmap como una expedición por hitos (estilos .rm2 en atv.css). Arriba, el plan y cuánto falta en total; en el
 * medio, el riel de hitos: cada uno con su número (o el tilde), su estado y su barrita, y el elegido en tinta; abajo, el
 * hito elegido entero: sus tareas por partes (se tildan, se editan y se suman como siempre), y al costado su punto de
 * encuentro, lo que se logró, lo que se entregó, quiénes trabajan en él y las notas. Se pasa de hito tocando el riel o
 * con las flechas de abajo. Las acciones (data-rm-*) son las mismas de antes. */
/** Los proyectos: el server manda roadmaps (varios); si solo manda roadmap (uno), es la lista de uno. */
let rmProyecto = null;
let rmNuevo = false;
const rmProyectos = () => state.roadmaps ?? (state.roadmap ? [{ id: "principal", ...state.roadmap }] : []);
const rmTerminado = r => r.pasos.length > 0 && r.pasos.every(p => p.estado === "aprobado");

/** La pantalla principal del Roadmap: tus proyectos en marcha (cada uno con su riel de hitos chiquito, en qué hito va y
 * quiénes trabajan) y, abajo, los terminados. Tocar uno abre su roadmap. "Nuevo proyecto" arranca otro. */
function roadmapHtml() {
	const lista = rmProyectos();
	const abierto = lista.find(r => r.id === rmProyecto);
	// (La máquina de trabajo ya no vive acá: desde el 01/12 es el Tablero. 02-m-maquina.js)
	if (abierto) return proyectoHtml(abierto);
	rmProyecto = null;
	const enMarcha = lista.filter(r => !rmTerminado(r));
	const terminados = lista.filter(rmTerminado);
	const fecha = iso => new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
	const ficha = r => {
		const total = r.pasos.reduce((n, p) => n + p.tareas.length, 0);
		const hechas = r.pasos.reduce((n, p) => n + p.tareas.filter(t => t.estado === "hecha").length, 0);
		const pct = total ? Math.round((hechas / total) * 100) : 0;
		const actual = r.pasos.find(p => p.estado === "en curso");
		const fin = rmTerminado(r);
		const gente = [...new Set(r.pasos.flatMap(p => p.tareas.map(t => t.quien)).filter(Boolean))].slice(0, 5);
		const esperan = r.pasos.flatMap(p => p.tareas).filter(t => t.estado === "espera_ok").length;
		const caras = gente.map(n => {
			const ag = state.agents.find(a => a.name === n);
			return ag ? avatar(ag, "xs") : `<span class="lv-ava xs">${esc(initials(n === "Vos" ? state.settings?.owner?.name || "Vos" : n))}</span>`;
		}).join("");
		return `<li><button class="rm3-ficha ${fin ? "is-fin" : ""}" data-rm-proyecto="${esc(r.id)}">
			<span class="rm3-ficha__cab"><span class="rm2-chip">${fin ? "Terminado" : actual ? `Hito ${actual.n} de ${r.pasos.length}` : "Sin arrancar"}</span>${esperan ? `<span class="rm3-ok">${esperan} ${esperan === 1 ? "espera" : "esperan"} tu OK</span>` : ""}<span class="rm3-pct">${pct}<small>%</small></span></span>
			<b class="rm3-ficha__t">${esc(r.titulo)}</b>
			${r.meta ? `<span class="rm3-meta">Meta: ${esc(r.meta)}</span>` : ""}
			<span class="rm3-riel" aria-hidden="true">${r.pasos.map(p => `<i class="${p.estado === "aprobado" ? "ok" : p.estado === "en curso" ? "ahora" : ""}"></i>`).join("")}</span>
			<span class="rm3-ahora">${fin ? `Terminado${r.terminadoAt ? ` el ${fecha(r.terminadoAt)}` : ""} · ${r.pasos.length} hitos, ${total} tareas` : actual ? `Ahora: <b>${esc(actual.titulo)}</b> · ${actual.tareas.filter(t => t.estado === "hecha").length} de ${actual.tareas.length} tareas` : "Todavía no arrancó"}</span>
			<span class="rm3-pie"><span class="rm3-caras">${caras}</span><span class="rm3-abrir">Abrir ${ic("chevron-right")}</span></span>
		</button></li>`;
	};
	const nuevo = rmNuevo
		? `<form class="rm3-nuevo" id="rm-nuevo"><b>Proyecto nuevo</b><label>Nombre<input id="rm-nuevo-titulo" maxlength="80" placeholder="Ej.: Lanzamiento del curso de marzo" autocomplete="off" required></label><label>Meta <small>(opcional)</small><input id="rm-nuevo-meta" maxlength="120" placeholder="Ej.: 50 alumnos antes del 31 de marzo" autocomplete="off"></label><div class="rm3-nuevo__bots"><button type="button" class="b" data-rm-nuevo-no>Cancelar</button><button class="b go">Crear proyecto</button></div><small class="rm3-nota">Arranca con un primer hito vacío: Juan te arma las tareas o las sumás vos.</small></form>`
		: "";
	return `<div class="rm2 rm3" id="rm2">
	${cabDs("Roadmap", enMarcha.length ? `${enMarcha.length} ${enMarcha.length === 1 ? "proyecto" : "proyectos"} en marcha · ${terminados.length} terminado${terminados.length === 1 ? "" : "s"}` : "Ningún proyecto en marcha", rmNuevo ? "" : `<button class="b go rm3-crear" data-rm-nuevo>${ic("plus")}Nuevo proyecto</button>`)}
	${nuevo}
	${enMarcha.length ? `<ul class="rm3-lista">${enMarcha.map(ficha).join("")}</ul>` : `<div class="tb2-vacio"><b>No hay proyectos en marcha</b><span>Creá uno, o pedile al Asistente un plan de varios pasos y aparece acá.</span></div>`}
	${terminados.length ? `<section class="rm3-hechos"><h2>Terminados<span>${terminados.length}</span></h2><ul class="rm3-lista">${terminados.map(ficha).join("")}</ul></section>` : ""}
</div>`;
}

/** Un proyecto: el roadmap como expedición por hitos (lo de abajo). */
function proyectoHtml(r) {
	const actual = r.pasos.find(p => p.estado === "en curso");
	const abierto = r.pasos.find(p => p.n === rmAbierto) ?? actual ?? r.pasos.at(-1);
	const hechasDe = p => p.tareas.filter(t => t.estado === "hecha").length;
	const total = r.pasos.reduce((n, p) => n + p.tareas.length, 0);
	const hechas = r.pasos.reduce((n, p) => n + hechasDe(p), 0);
	const aprobados = r.pasos.filter(p => p.estado === "aprobado").length;
	const pct = total ? Math.round((hechas / total) * 100) : 0;
	const ESTADO = { aprobado: "Aprobado", "en curso": "En curso", pendiente: "Más adelante" };
	const fecha = iso => new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
	const marca = { aprobado: "hecha", espera_ok: "espera", hecha: "hecha", pendiente: "" };
	const tarea = t => {
		const pedido = state.requests.find(x => x.tareaRoadmap === t.id && x.state === "pendiente");
		return `<li class="${marca[t.estado]}"><button class="rmcheck" data-rm-tarea="${esc(t.id)}" data-hecha="${t.estado === "hecha" ? "" : "1"}" aria-label="${t.estado === "hecha" ? "Destildar" : "Tildar"}: ${esc(t.texto)}">${t.estado === "hecha" ? ic("check") : ""}</button><span class="rmtexto"><span class="rmt" data-rm-editar="tarea" data-id="${esc(t.id)}" title="Tocá para editar">${esc(t.texto)}</span>${t.quien ? `<small>${esc(t.quien)}</small>` : ""}${rmEntregaHtml(t)}</span>${t.estado === "espera_ok" ? `<button class="rmok" ${pedido ? `data-ver-pedido="${pedido.id}"` : `data-view="bandeja"`}>Tu OK</button>` : ""}${rmLinkDe(t) || t.archivo ? "" : `<button class="rmborrar rmcitar-t" data-rm-citar="${esc(t.texto)}" data-rm-ref="tarea del roadmap" aria-label="Pedir un cambio en: ${esc(t.texto)}" title="Pedir un cambio">${ic("pencil")}</button>`}<button class="rmborrar" data-rm-borrar-tarea="${esc(t.id)}" data-texto="${esc(t.texto)}" aria-label="Sacar la tarea: ${esc(t.texto)}" title="Sacar la tarea">${ic("x")}</button></li>`;
	};
	// Con partes, el hito se lee en orden: cada tramo con sus tareas y su cierre.
	const cuerpo = p => {
		const mas = parte => (p.estado === "aprobado" ? "" : `<button class="rmmas" data-rm-agregar="tarea" data-n="${p.n}" data-parte="${esc(parte ?? "")}">+ Agregar tarea</button>`);
		if (!p.tareas.length) return p.subpasosPedidos && Date.now() - Date.parse(p.subpasosPedidos) < 15 * 60_000 ? `<p class="rmvacio rmarmando">Juan está armando los subpasos…</p>` : `<div class="rmsinpasos"><p class="rmvacio">Todavía no tiene subpasos.</p><button class="b" data-rm-subpasos>Que Juan arme los subpasos</button>${mas()}</div>`;
		if (!p.partes?.length) return `<div class="rmparte"><ul>${p.tareas.map(tarea).join("")}</ul>${mas()}</div>`;
		const enCurso = p.partes.find(pa => p.tareas.some(t => t.parte === pa.clave && t.estado !== "hecha") || !p.tareas.some(t => t.parte === pa.clave));
		const tramo = pa => {
			const suyas = p.tareas.filter(t => t.parte === pa.clave);
			const listas = suyas.filter(t => t.estado === "hecha").length;
			const estado = suyas.length && listas === suyas.length ? "hecha" : pa === enCurso && p.estado === "en curso" ? "ahora" : "";
			return `<div class="rmparte ${estado}"><div class="rmparte-h"><span class="rmparte-n">${estado === "hecha" ? ic("check") : `${p.n}${esc(pa.clave)}`}</span><b>${esc(pa.titulo)}</b><small>${listas} de ${suyas.length}</small></div><ul>${suyas.map(tarea).join("")}</ul>${mas(pa.clave)}${pa.cierre ? `<div class="rmparte-c">Cierra cuando: ${esc(pa.cierre)}</div>` : ""}</div>`;
		};
		const sueltas = p.tareas.filter(t => !p.partes.some(pa => pa.clave === t.parte));
		return `${p.partes.map(tramo).join("")}${sueltas.length ? `<div class="rmparte otras"><div class="rmparte-h"><b>Otras tareas del hito</b></div><ul>${sueltas.map(tarea).join("")}</ul></div>` : ""}`;
	};
	// Quiénes trabajan en el hito: los nombres de las tareas, con su cara si son del equipo.
	const equipoDe = p => [...new Set(p.tareas.map(t => t.quien).filter(Boolean))].map(n => {
		const ag = state.agents.find(a => a.name === n);
		const hechasSuyas = p.tareas.filter(t => t.quien === n && t.estado === "hecha").length;
		const suyas = p.tareas.filter(t => t.quien === n).length;
		return `<li${ag ? ` data-agent="${ag.id}" role="button" tabindex="0"` : ""}>${ag ? avatar(ag, "xs") : `<span class="lv-ava xs">${esc(initials(n === "Vos" ? state.settings?.owner?.name || "Vos" : n))}</span>`}<span><b>${esc(n)}</b><small>${hechasSuyas} de ${suyas}</small></span></li>`;
	}).join("");
	const entregasDe = p => p.tareas.flatMap(t => [rmLinkDe(t) && { link: rmLinkDe(t), t }, t.archivo && { archivo: t.archivo, t }].filter(Boolean));

	const hito = p => {
		const listas = hechasDe(p);
		const clase = p.estado === "aprobado" ? "ok" : p.estado === "en curso" ? "ahora" : "";
		return `<li class="rm2-hito ${clase} ${p.n === abierto.n ? "on" : ""}"><button data-rm-paso="${p.n}" aria-current="${p.n === abierto.n ? "step" : "false"}"><span class="rm2-punto">${p.estado === "aprobado" ? ic("check") : p.n}</span><span class="rm2-hito__txt"><small>${ESTADO[p.estado] ?? ""}</small><b>${esc(p.titulo)}</b><span class="rm2-barrita" aria-hidden="true"><i style="width:${p.tareas.length ? (listas / p.tareas.length) * 100 : 0}%"></i></span><small>${p.tareas.length ? `${listas} de ${p.tareas.length} tareas` : "Sin tareas"}</small></span></button></li>`;
	};

	const p = abierto;
	const listas = hechasDe(p);
	const anterior = r.pasos.find(x => x.n === p.n - 1);
	const siguiente = r.pasos.find(x => x.n === p.n + 1);
	const fechas = [p.inicio && `Arrancó el ${fecha(p.inicio)}`, p.aprobadoAt && `aprobado el ${fecha(p.aprobadoAt)}`].filter(Boolean).join(", ");
	const puerta = p.estado === "en curso"
		? `<div class="rm2-puerta"><span class="rmrombo" aria-hidden="true"></span><small>Punto de encuentro</small><p>${esc(p.listoCuando || "Revisás lo de este hito y lo aprobás")}</p><button class="b go" data-rm-aprobar="${p.n}" data-faltan="${p.tareas.length - listas}">${p.n === r.pasos.length ? "Aprobar y cerrar el plan" : `Aprobar y abrir el hito ${p.n + 1}`}</button>${p.tareas.length - listas ? `<span class="rm2-faltan">Faltan ${p.tareas.length - listas} ${p.tareas.length - listas === 1 ? "tarea" : "tareas"}</span>` : ""}</div>`
		: p.estado === "aprobado"
			? `<div class="rm2-puerta is-ok">${ic("check")}<small>Hito aprobado${p.aprobadoAt ? ` · ${ago(p.aprobadoAt).toLowerCase()}` : ""}</small>${p.listoCuando ? `<p>${esc(p.listoCuando)}</p>` : ""}</div>`
			: `<div class="rm2-puerta is-luego"><small>Todavía no arrancó</small><p>Se abre cuando apruebes el hito ${p.n - 1}${anterior ? `, «${esc(anterior.titulo)}»` : ""}.</p>${p.listoCuando ? `<p class="rm2-cuando">Va a estar listo cuando: ${esc(p.listoCuando)}</p>` : ""}</div>`;
	const entregas = entregasDe(p);
	const lado = `<aside class="rm2-lado">
		${puerta}
		${p.resultado ? `<section class="rm2-caja rm2-logro"><h3>Lo que se logró</h3><p>${esc(p.resultado)}</p></section>` : ""}
		<section class="rm2-caja"><h3>Entregas<span>${entregas.length}</span></h3>${entregas.length ? `<div class="rm2-entregas">${entregas.map(e => rmFila(e.link ? { link: e.link } : { archivo: e.archivo }, "", e.t)).join("")}</div>` : `<p class="rm2-vacio">Lo que entregue el equipo en este hito va a quedar acá.</p>`}</section>
		${equipoDe(p) ? `<details class="rm2-caja" data-ds-plegado="rm-gente" ${dsPlegados.has("rm-gente") ? "open" : ""}><summary><h3>Quiénes trabajan</h3></summary><ul class="rm2-gente">${equipoDe(p)}</ul></details>` : ""}
		${p.notas?.length ? `<details class="rm2-caja" data-ds-plegado="rm-notas" ${dsPlegados.has("rm-notas") ? "open" : ""}><summary><h3>Notas<span>${p.notas.length}</span></h3></summary><ul class="rm2-notas">${p.notas.map(n => `<li>${esc(n)}</li>`).join("")}</ul></details>` : ""}
	</aside>`;
	const fin = rmTerminado(r);
	const otros = rmProyectos().filter(x => x.id !== r.id && !rmTerminado(x)).length;
	const banner = fin ? `<section class="rm3-fin"><span class="rm3-fin__sello">${ic("check")}</span><div><small>Proyecto terminado${r.terminadoAt ? ` · ${new Date(r.terminadoAt).toLocaleDateString("es-AR", { day: "numeric", month: "long" })}` : ""}</small><b>Se aprobaron los ${r.pasos.length} hitos y las ${total} tareas.</b>${r.pasos.at(-1)?.resultado ? `<p>${esc(r.pasos.at(-1).resultado)}</p>` : ""}</div><span class="sp"></span><button class="b" data-rm-proyecto="">${otros === 1 ? "Ver el otro en marcha" : otros ? `Ver los otros ${otros} en marcha` : "Volver a tus proyectos"}</button><button class="b go" data-rm-nuevo data-rm-proyecto="">${ic("plus")}Nuevo proyecto</button></section>` : "";
	return `<div class="rm2" id="rm2">
	<div class="rm3-arriba"><button class="rm3-volver" data-rm-proyecto="">${ic("chevron-left")}Tus proyectos</button></div>
	${banner}
	<header class="rm2-cab">
		<div class="rm2-titulo"><p class="tb2-ojo">Proyecto · ${actual ? `hito ${actual.n} de ${r.pasos.length}` : fin ? "terminado" : "sin arrancar"}</p><h1>${esc(r.titulo)}</h1>${r.meta ? `<p class="rm2-meta">${ic("route")}<span>Meta: <b>${esc(r.meta)}</b></span></p>` : ""}</div>
		<div class="rm2-avance" aria-label="Avance del plan"><b>${pct}<small>%</small></b><span><small>${hechas} de ${total} tareas · ${aprobados} de ${r.pasos.length} hitos aprobados</small><span class="rm2-tira" aria-hidden="true">${r.pasos.map(x => `<i class="${x.estado === "aprobado" ? "ok" : x.estado === "en curso" ? "ahora" : ""}" style="--lleno:${x.tareas.length ? hechasDe(x) / x.tareas.length : 0}"></i>`).join("")}</span></span></div>
	</header>
	<nav class="rm2-riel" aria-label="Hitos del plan"><ol>${r.pasos.map(hito).join("")}</ol></nav>
	<section class="rm2-paso is-${p.estado === "aprobado" ? "ok" : p.estado === "en curso" ? "ahora" : "luego"}" aria-label="Hito ${p.n}: ${esc(p.titulo)}">
		<div class="rm2-principal">
			<header class="rm2-paso__cab">
				<div class="rm2-paso__ojo"><span>Hito ${p.n} de ${r.pasos.length}</span><span class="rm2-chip">${ESTADO[p.estado] ?? ""}</span>${fechas ? `<span class="rm2-fechas">${fechas}</span>` : ""}${menuDs("rm-hito", { nombre: "Acciones del hito", cuerpo: `<button data-ds-ir=".rm2-paso__cab h2[data-rm-editar]">${ic("pencil")}<span>Cambiar el título</span></button><button data-ds-ir="[data-rm-agregar=paso]">${ic("plus")}<span>Agregar un hito después</span></button><button data-rm-borrar-paso="${p.n}" data-titulo="${esc(p.titulo)}">${ic("trash-2")}<span>Sacar este hito</span></button>` })}</div>
				<h2 data-rm-editar="titulo" data-n="${p.n}" title="Tocá para editar">${esc(p.titulo)}</h2>
				${p.detalle ? `<p class="rm2-detalle" data-rm-editar="detalle" data-n="${p.n}" title="Tocá para editar">${esc(p.detalle)}</p>` : `<p class="rm2-detalle rm2-sin" data-rm-editar="detalle" data-n="${p.n}">Sumá una descripción</p>`}
				${p.tareas.length ? `<div class="rm2-progreso"><span class="rm2-barrita" aria-hidden="true"><i style="width:${(listas / p.tareas.length) * 100}%"></i></span><small>${listas} de ${p.tareas.length} tareas listas</small></div>` : ""}
			</header>
			<div class="rm2-tareas">${cuerpo(p)}</div>
			<div class="rm2-nuevo-hito"><button class="rmmas ds-sr" tabindex="-1" data-rm-agregar="paso" data-n="${p.n}">+ Agregar un hito después de este</button></div>
		</div>
		${lado}
	</section>
	<nav class="rm2-pasar" aria-label="Pasar de hito">${anterior ? `<button data-rm-paso="${anterior.n}">${ic("chevron-left")}<span><small>Hito ${anterior.n}</small><b>${esc(anterior.titulo)}</b></span></button>` : "<span></span>"}${siguiente ? `<button class="sig" data-rm-paso="${siguiente.n}"><span><small>Hito ${siguiente.n}</small><b>${esc(siguiente.titulo)}</b></span>${ic("chevron-right")}</button>` : "<span></span>"}</nav>
</div>`;
}

/** Entrar a un proyecto, volver a la lista y crear uno. Ir a Roadmap desde la barra (o las migas) vuelve a la lista. */
document.addEventListener("click", e => {
	if (e.target.closest("[data-view=roadmap]")) {
		rmProyecto = null;
		rmNuevo = false;
		return;
	}
	const nuevo = e.target.closest("[data-rm-nuevo],[data-rm-nuevo-no]");
	if (nuevo) {
		rmNuevo = "rmNuevo" in nuevo.dataset;
		rmProyecto = null;
		lastBody = "";
		renderBody();
		renderArriba();
		document.getElementById("rm-nuevo-titulo")?.focus();
		document.getElementById("body")?.scrollTo({ top: 0 });
		window.scrollTo(0, 0);
		return;
	}
	const t = e.target.closest("[data-rm-proyecto]");
	if (!t) return;
	rmProyecto = t.dataset.rmProyecto || null;
	rmAbierto = null;
	lastBody = "";
	renderBody();
	renderArriba();
	document.getElementById("body")?.scrollTo({ top: 0 });
		window.scrollTo(0, 0);
});
document.addEventListener("submit", async e => {
	if (e.target.id !== "rm-nuevo") return;
	e.preventDefault();
	const titulo = document.getElementById("rm-nuevo-titulo").value.trim();
	if (!titulo) return;
	const res = await api("/roadmap/nuevo", { method: "POST", body: JSON.stringify({ titulo, meta: document.getElementById("rm-nuevo-meta").value.trim() }) });
	const cuerpo = await res.json().catch(() => ({}));
	if (!res.ok) return avisoDeVoz(cuerpo.error ?? "No se pudo crear el proyecto.");
	rmNuevo = false;
	await loadState();
	rmProyecto = cuerpo.id ?? null;
	rmAbierto = null;
	lastBody = "";
	renderBody();
	renderArriba();
});

/** Editar en el lugar: el texto pasa a ser un campo; Enter guarda, Esc cancela y salir del campo también guarda. */
function rmEditor(el, valor, guardar, multilinea = false, placeholder = "") {
	const campo = document.createElement(multilinea ? "textarea" : "input");
	campo.className = `rmeditor ${el.tagName === "B" ? "titulo" : ""}`;
	campo.value = valor;
	campo.placeholder = placeholder;
	if (multilinea) campo.rows = 3;
	el.replaceWith(campo);
	campo.focus();
	campo.select?.();
	let listo = false;
	const cerrar = async ok => {
		if (listo) return;
		listo = true;
		const nuevo = campo.value.trim();
		campo.remove();
		if (ok && nuevo && nuevo !== valor.trim()) return void (await guardar(nuevo));
		lastBody = "";
		renderBody();
	};
	campo.addEventListener("keydown", e => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			void cerrar(true);
		}
		if (e.key === "Escape") void cerrar(false);
	});
	campo.addEventListener("blur", () => void cerrar(true));
}

async function rmPost(ruta, cuerpo) {
	// Cada acción dice de qué proyecto es (el server real con un solo roadmap lo ignora).
	const res = await api(ruta, { method: "POST", body: JSON.stringify({ ...cuerpo, ...(rmProyecto && rmProyecto !== "principal" ? { roadmap: rmProyecto } : {}) }) });
	if (!res.ok) alert((await res.json().catch(() => ({}))).error ?? "No se pudo");
	await loadState();
	lastBody = "";
	renderBody();
}

document.addEventListener("click", e => {
	const editar = e.target.closest("[data-rm-editar],[data-rm-agregar]");
	if (editar) {
		const d = editar.dataset;
		if (d.rmEditar === "tarea") return rmEditor(editar, editar.textContent, v => rmPost("/roadmap/editar", { tarea: d.id, texto: v }));
		if (d.rmEditar === "titulo") return rmEditor(editar, editar.textContent, v => rmPost("/roadmap/editar", { paso: Number(d.n), titulo: v }));
		if (d.rmEditar === "detalle") return rmEditor(editar, editar.textContent, v => rmPost("/roadmap/editar", { paso: Number(d.n), detalle: v }), true);
		if (d.rmAgregar === "tarea") return rmEditor(editar, "", v => rmPost("/roadmap/editar", { agregarTarea: true, paso: Number(d.n), parte: d.parte || undefined, texto: v }), false, "Nueva tarea y Enter");
		if (d.rmAgregar === "paso") return rmEditor(editar, "", v => rmPost("/roadmap/editar", { agregarPaso: true, paso: Number(d.n), titulo: v }), false, "Título del paso nuevo y Enter");
	}
	const borrar = e.target.closest("[data-rm-borrar-tarea],[data-rm-borrar-paso]");
	if (borrar) {
		const d = borrar.dataset;
		if (d.rmBorrarTarea) {
			if (!confirm(`¿Sacás la tarea "${d.texto}"?`)) return;
			return void rmPost("/roadmap/borrar", { tarea: d.rmBorrarTarea });
		}
		if (!confirm(`¿Sacás el paso "${d.titulo}" con todas sus tareas? Los pasos de después se corren un lugar.`)) return;
		rmAbierto = null;
		return void rmPost("/roadmap/borrar", { paso: Number(d.rmBorrarPaso) });
	}
	const lapiz = e.target.closest("[data-rm-citar]");
	if (lapiz) {
		const asistente = state.agents.find(a => a.role === "asistente");
		if (!asistente) return;
		citaChat = { titulo: lapiz.dataset.rmCitar, ref: lapiz.dataset.rmRef };
		go({ type: "agent", id: asistente.id });
		paintThumbs();
		const input = document.getElementById("input");
		input?.setAttribute("placeholder", "Contale al Asistente qué cambiar");
		input?.focus();
		return;
	}
	if (e.target.closest("[data-cita-x]")) {
		citaChat = null;
		return void paintThumbs();
	}
	const t = e.target.closest("[data-rm-paso],[data-rm-tarea],[data-rm-aprobar],[data-rm-subpasos]");
	if (!t) return;
	const d = t.dataset;
	if ("rmSubpasos" in d) return void rmPost("/roadmap/subpasos", {});
	if (d.rmTarea) return void rmPost("/roadmap/tarea", { id: d.rmTarea, hecha: Boolean(d.hecha) });
	if (d.rmAprobar) {
		const faltan = Number(d.faltan);
		if (faltan > 0 && !confirm(`Quedan ${faltan} ${faltan === 1 ? "tarea sin tildar" : "tareas sin tildar"}. ¿Aprobás el paso igual?`)) return;
		rmAbierto = null;
		return void rmPost("/roadmap/aprobar", { paso: Number(d.rmAprobar) });
	}
	// Tocar un hito (en el riel o en las flechas de abajo) lo abre abajo; el riel acompaña para que se vea el elegido.
	rmAbierto = Number(d.rmPaso);
	lastBody = "";
	renderBody();
	document.querySelector(".rm2-hito.on")?.scrollIntoView({ block: "nearest", inline: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
	if (t.closest(".rm2-pasar")) document.querySelector(".rm2-riel")?.scrollIntoView({ block: "start", behavior: "smooth" });
});

// Moverse por el mapa: arrastrar para desplazarse, pellizcar o Ctrl + rueda para acercar. Solo se toca el transform.
let rmArrastre = null;
const rmAplicar = () => {
	const mundo = document.getElementById("rmundo");
	if (mundo) mundo.style.transform = `translate(${rmVista.x}px,${rmVista.y}px) scale(${rmVista.s})`;
};
document.addEventListener("pointerdown", e => {
	const mapa = e.target.closest?.("#rmap");
	if (!mapa || e.button !== 0 || e.target.closest("button,a,input,textarea,[data-rm-editar]")) return;
	rmArrastre = { x: e.clientX - rmVista.x, y: e.clientY - rmVista.y };
	mapa.classList.add("arrastrando");
});
document.addEventListener("pointermove", e => {
	if (!rmArrastre) return;
	rmVista = { ...rmVista, x: e.clientX - rmArrastre.x, y: e.clientY - rmArrastre.y };
	rmAplicar();
});
document.addEventListener("pointerup", () => {
	if (!rmArrastre) return;
	rmArrastre = null;
	document.getElementById("rmap")?.classList.remove("arrastrando");
});
document.addEventListener(
	"wheel",
	e => {
		const mapa = e.target.closest?.("#rmap");
		const mundo = document.getElementById("rmundo");
		if (!mapa || !mundo) return;
		e.preventDefault();
		if (e.ctrlKey) {
			const caja = mundo.parentElement.getBoundingClientRect();
			const base = mundo.offsetLeft;
			const px = e.clientX - caja.left - base;
			const py = e.clientY - caja.top - mundo.offsetTop;
			const s = Math.min(1.8, Math.max(0.4, rmVista.s * Math.exp(-e.deltaY * 0.01)));
			rmVista = { s, x: px - (px - rmVista.x) * (s / rmVista.s), y: py - (py - rmVista.y) * (s / rmVista.s) };
		} else rmVista = { ...rmVista, x: rmVista.x - e.deltaX, y: rmVista.y - e.deltaY };
		rmAplicar();
	},
	{ passive: false },
);

function ceoHtml() {
	const todos = [...state.ceo, ...bwEnviando.filter(s => s.chat === "ceo").map((s, i) => ({ id: `env${i}`, at: s.at, author: state.persona || state.settings?.owner?.name || "Vos", agentId: "dueno", text: s.text }))];
	if (!todos.length) return `<div class="empty"><b>#ceo</b>Acá te van a reportar tus captains cuando tengas un departamento.</div>`;
	const body = p => (p.story?.tag === "Te necesito" ? okCard(p) : p.story?.tag === "Jeremy" && state.jeremy?.lectura ? lecturaCard(p) : p.story ? `<button class="storycard" data-story="${p.id}"><span class="stag">${esc(p.story.tag)}</span><b>${esc(p.story.title)}</b><span class="sview">Ver</span></button>` : `<div class="tx">${md(p.text)}</div>`);
	const open = state.ceo.find(p => p.id === storyOpen);
	const viewer = open?.story?.tag === "Jeremy" ? jeremyVisor(open) : open?.story ? `<div class="sover" data-story-close><div class="sbox" role="dialog" aria-label="${esc(open.story.title)}" data-modal-stay><div class="shead">${avatar({ id: open.agentId })}<span><b>${esc(open.author)}</b><small>${hora(open.at)}</small></span><button class="ic" data-story-close aria-label="Cerrar">${ic("x")}</button></div><div class="sbody"><span class="stag">${esc(open.story.tag)}</span><h2>${esc(open.story.title)}</h2><div>${md(open.text)}</div>${open.story.ticket ? `<button class="b" data-view="tickets">Ver ${esc(open.story.ticket)}</button>` : ""}</div></div></div>` : "";
	return `<div class="col" style="gap:2px">${todos.map(p => `<div class="cmsg">${avatar({ id: p.agentId })}<div><div class="nm"><b>${esc(p.author)}</b><small>${hora(p.at)}</small></div>${body(p)}</div></div>`).join("")}</div>${viewer}`;
}

function reqCard(r) {
	const mode = changing.get(r.id);
	const open = Boolean(mode);
	const asks = r.kind === "ok";
	const prompts = { cambios: "¿Qué querés que cambie?", rechazar: "¿Por qué? Es opcional, pero ayuda a que no lo repita", responder: "Tu respuesta" };
	const sends = { cambios: "Enviar cambios", rechazar: "Rechazar", responder: "Responder" };
	return `<div class="card req" style="max-width:none"><div class="ch"><span class="doc">${ic("file-text")}</span><span><b>${esc(actionOf(r)?.title ?? r.title)}</b><small>${esc(r.author)} · ${{ ok: "pide tu OK", accion: "quiere hacer esto" }[r.kind] ?? "entrega"} · ${hora(r.at)}</small></span><span class="sp"></span><span class="state ${r.state === "pendiente" ? "pend" : ""}">${esc(r.state)}</span></div>
	<div class="body2">${md(r.detail)}${r.payload ? payloadHtml(r.payload) : ""}${r.file ? `<div><button class="b" data-file="${esc(r.file)}">Ver archivo</button></div>` : ""}${r.note ? `<div class="who">Tu nota: ${esc(r.note)}</div>` : ""}
	${open ? `<textarea id="nota-${r.id}" placeholder="${prompts[mode]}"></textarea>` : ""}</div>
	${r.state === "pendiente" ? `<div class="ca">${open ? `<button class="b p" data-send-changes="${r.id}">${sends[mode]}</button><button class="b ghost" data-cancel="${r.id}">Cancelar</button>` : `<button class="b p" data-approve="${r.id}">Aprobar</button><button class="b" data-changes="${r.id}" data-mode="${asks ? "responder" : "cambios"}">${asks ? "Responder" : "Pedir cambios"}</button><span class="sp"></span><button class="b ghost danger" data-changes="${r.id}" data-mode="rechazar">Rechazar</button>`}</div>` : ""}</div>`;
}

function kpiCard(k) {
	return `<div class="card req" style="max-width:none"><div class="ch"><span class="doc">${ic("clock")}</span><span><b>Nuevo KPI: ${esc(k.name)}</b><small>${esc(k.proposedBy)} · meta ${esc(k.target)}</small></span></div><div class="body2"><code>${esc(k.command)}</code></div><div class="ca"><button class="b p" data-kpi-ok="${k.id}">Aprobar</button><button class="b" data-kpi-no="${k.id}">Rechazar</button></div></div>`;
}

const VERBS = { SEND: "Mandar", CREATE: "Crear", UPDATE: "Actualizar", DELETE: "Borrar", REPLY: "Responder", POST: "Publicar", ADD: "Agregar", REMOVE: "Sacar", MOVE: "Mover", INSERT: "Agregar", CANCEL: "Cancelar", SCHEDULE: "Programar", UPLOAD: "Subir" };
const NOUNS = { EMAIL: "un mail", MESSAGE: "un mensaje", EVENT: "un evento", DRAFT: "un borrador", FILE: "un archivo", ROW: "una fila", PAGE: "una página", INVOICE: "una factura", CONTACT: "un contacto", COMMENT: "un comentario" };

/** GMAIL_SEND_EMAIL se lee como "Mandar un mail" y trae el logo de Gmail. */
function actionOf(r) {
	if (r.kind !== "accion") return null;
	const parts = /^[A-Z0-9_]+$/.test(r.title) ? r.title.split("_") : null;
	if (!parts) return { title: r.title, app: "" };
	const [app, verb, ...rest] = parts;
	const noun = rest.length === 1 && NOUNS[rest[0]] ? NOUNS[rest[0]] : rest.join(" ").toLowerCase();
	return { title: `${VERBS[verb] ?? nombre((verb ?? "").toLowerCase())} ${noun}`.trim(), app: app.toLowerCase() };
}

const FIELDS = { recipient_email: "Para", to: "Para", cc: "Copia", bcc: "Copia oculta", subject: "Asunto", body: "Mensaje", text: "Texto", message: "Mensaje", title: "Título", summary: "Título", description: "Descripción", amount: "Monto", start_datetime: "Empieza", end_datetime: "Termina" };

/** Lo que se va a mandar, escrito para una persona. Si no tiene forma simple, se muestra tal cual. */
function payloadHtml(raw) {
	let data = null;
	try {
		data = JSON.parse(raw);
	} catch {
		return `<pre class="payload">${esc(raw)}</pre>`;
	}
	const rows = data && typeof data === "object" && !Array.isArray(data) ? Object.entries(data) : [];
	if (!rows.length || rows.some(([, v]) => typeof v === "object" && v !== null)) return `<pre class="payload">${esc(raw)}</pre>`;
	return `<dl class="pay">${rows.map(([k, v]) => `<dt>${esc(FIELDS[k] ?? nombre(k.replaceAll("_", " ")))}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
}


document.addEventListener("input", e => {
	if (e.target.id !== "jx-busca") return;
	juanBusca = e.target.value;
	lastBody = "";
	renderBody();
});
document.addEventListener("keydown", e => {
	if (e.key !== "Escape" || view.type !== "juan" || !juanHistorial) return;
	juanHistorial = false;
	lastBody = "";
	renderBody();
});
juanAngosto.addEventListener("change", () => {
	juanHistorial = false;
	if (view.type === "juan") {
		lastBody = "";
		renderBody();
	}
});
