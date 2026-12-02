/* Embudos de Ventas (pedido de Juan y su equipo, 02/12): "no pusiste los embudos… pusiste el mismo gráfico que hay en
   otro sistema". Reemplazan al embudo vertical (trapecios) del Reporte y suman uno en Contactos:
   - Reporte: un embudo HORIZONTAL que se angosta de izquierda a derecha, con cuánto pasa y cuánto se pierde en cada
     salto; "tu mayor fuga" (dónde se va la plata, con lo que valdría arreglarla: el FOMO); y un embudo por origen
     (historias, reels, otros) para ver qué trae gente que compra y qué trae solo volumen.
   - Contactos: el filtro de pasos como un embudo en flechas (cuántos hay en cada paso; tocar filtra) y un aviso de
     dónde hay más gente esperando.
   Usa lo que ya trae /ig/embudo y /ig/contactos; no pide datos nuevos. Estilos: ui/ds-vivo.css → "embudos". */

// Lo sano de cada salto (los rangos de Ops que ya usaba el reporte, más dos razonables). Con esto se elige la fuga.
const EMB_SANO = { conversaciones: 60, pitches: 30, calendlys: 60, shows: 80, cierres: 25 };
const EMB_SALTO = { conversaciones: "Tasa de conversación", pitches: "Pitch rate", calendlys: "Link enviado", shows: "Show rate", cierres: "Close rate" };
const EMB_PERDIDA = { conversaciones: "no siguieron la charla", pitches: "sin pitch", calendlys: "sin link", shows: "no llegaron a la llamada", cierres: "sin cierre" };

/** La cinta del embudo: un SVG que se angosta según los números, con una meseta por paso y curvas entre pasos. */
function cintaEmbudo(valores) {
	const W = 1000;
	const H = 150;
	const n = valores.length;
	const max = Math.max(1, valores[0]);
	const col = W / n;
	// raíz cuadrada: los pasos chicos (shows, cierres) siguen viéndose al lado de los chats
	const alto = v => Math.max(12, Math.sqrt(v / max) * (H - 8));
	const arriba = [];
	const abajo = [];
	valores.forEach((v, i) => {
		const x0 = i * col + col * 0.2;
		const x1 = i * col + col * 0.8;
		const y = (H - alto(v)) / 2;
		arriba.push([x0, y], [x1, y]);
		abajo.push([x0, H - y], [x1, H - y]);
	});
	const tramo = pts => pts.map(([x, y], k) => {
		if (k === 0) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
		if (k % 2 === 1) return `L${x.toFixed(1)} ${y.toFixed(1)}`;
		const [px, py] = pts[k - 1];
		const m = (x - px) / 2;
		return `C${(px + m).toFixed(1)} ${py.toFixed(1)} ${(x - m).toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
	}).join(" ");
	const ida = tramo(arriba);
	const vuelta = tramo(abajo.slice().reverse()).replace(/^M/, "L");
	// también los bordes: de x=0 a la primera meseta y de la última a W
	const d = `M0 ${arriba[0][1].toFixed(1)} L${ida.slice(1)} L${W} ${arriba.at(-1)[1].toFixed(1)} L${W} ${abajo.at(-1)[1].toFixed(1)} ${vuelta} L0 ${abajo[0][1].toFixed(1)} Z`;
	return `<svg class="hf-cinta" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
		<defs><linearGradient id="hf-g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="var(--hf-a)"/><stop offset="0.65" stop-color="var(--hf-b)"/><stop offset="1" stop-color="var(--hf-c)"/></linearGradient>
		<linearGradient id="hf-brillo" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
		<path d="${d}" fill="url(#hf-g)"/><path d="${d}" fill="url(#hf-brillo)"/>
		${valores.slice(1).map((_, i) => `<line x1="${((i + 1) * col).toFixed(1)}" x2="${((i + 1) * col).toFixed(1)}" y1="0" y2="${H}" class="hf-corte"/>`).join("")}
	</svg>`;
}

/** Dónde se va más gente comparado con lo sano, y cuánto valdría arreglarlo (con las tasas de hoy hacia adelante). */
function fugaEmbudo(r) {
	const ids = PASOS_EMBUDO.map(([id]) => id);
	let peor = null;
	for (let i = 1; i < ids.length; i++) {
		const antes = r[ids[i - 1]] ?? 0;
		const ahora = r[ids[i]] ?? 0;
		const sano = EMB_SANO[ids[i]];
		if (!antes || !sano) continue;
		const tasa = tasaSalto(r, ids[i], antes, ahora) ?? 0;
		const brecha = tasa / sano;
		if (brecha < 1 && (!peor || brecha < peor.brecha)) peor = { i, antes, ahora, tasa, sano, brecha };
	}
	if (!peor) return null;
	// si ese salto llegara a lo sano: cuánta gente más pasa, y cuántos cierres serían con las tasas de los saltos siguientes
	const extra = Math.max(0, Math.round((peor.antes * peor.sano) / 100) - peor.ahora);
	let cierres = extra;
	for (let k = peor.i + 1; k < ids.length; k++) cierres *= (r[ids[k - 1]] ?? 0) ? (r[ids[k]] ?? 0) / r[ids[k - 1]] : 0;
	return { ...peor, desde: ids[peor.i - 1], hasta: ids[peor.i], perdidos: peor.antes - peor.ahora, extra, cierres: Math.round(cierres * 10) / 10 };
}

/** La tasa de un salto, igual en las fichas y en la fuga: el show rate es shows sobre (shows + no shows). */
const tasaSalto = (r, id, antes, ahora) => (id === "shows" ? pctRep(r.shows ?? 0, (r.shows ?? 0) + (r.noShows ?? 0)) : pctRep(ahora, antes));
const nombrePaso = id => PASOS_EMBUDO.find(p => p[0] === id)?.[1] ?? id;
const ORIGEN_NOMBRE = { historia: "Historias", reel: "Reels", otro: "Otros", anuncio: "Anuncios" };
const ORIGEN_ICONO = { historia: "instagram", reel: "video", otro: "inbox", anuncio: "activity" };

/** El embudo principal del reporte, horizontal, con los saltos y la fuga. */
function embudoReporteHtml(r) {
	const valores = PASOS_EMBUDO.map(([id]) => r[id] ?? 0);
	const sub = { chats: r.origenes ? repartoChats(r) : "", calendlys: r.agendas ? `${num(r.agendas)} agendaron` : "", shows: r.noShows ? `${num(r.noShows)} no vinieron` : "" };
	const pasos = PASOS_EMBUDO.map(([id, n], i) => `<button class="hf-paso ${dms.repPaso === id ? "on" : ""}" data-rep-paso="${id}" aria-pressed="${dms.repPaso === id}" style="--i:${i}"><small>${id === "calendlys" ? "Calendlys" : n}</small><b>${num(r[id] ?? 0)}</b>${sub[id] ? `<i>${esc(sub[id])}</i>` : `<i class="hf-pct">${i ? `${pctRep(r[id] ?? 0, valores[0]) ?? 0} % del total` : "el 100 %"}</i>`}</button>`).join("");
	const saltos = PASOS_EMBUDO.slice(1).map(([id], k) => {
		const antes = valores[k];
		const ahora = valores[k + 1];
		const tasa = tasaSalto(r, id, antes, ahora);
		const zona = tasa == null ? "" : tasa >= EMB_SANO[id] ? "ok" : tasa >= EMB_SANO[id] * 0.7 ? "warn" : "alert";
		return `<div class="hf-salto ${zona}" style="--i:${k}" title="${EMB_SALTO[id]}"><b>${tasa == null ? "—" : `${tasa} %`}</b><small>${antes > ahora ? `−${num(antes - ahora)} ${EMB_PERDIDA[id]}` : EMB_SALTO[id]}</small></div>`;
	}).join("");
	const fuga = fugaEmbudo(r);
	const fugaHtml = fuga
		? `<aside class="hf-fuga">
			<span class="hf-fuga__ic">${icv("flame")}</span>
			<div class="hf-fuga__tx"><small>Tu mayor fuga</small><b>${esc(nombrePaso(fuga.desde))} → ${esc(nombrePaso(fuga.hasta))}: ${fuga.tasa} %</b>
			<span>Se quedaron <strong>${num(fuga.perdidos)}</strong> ${EMB_PERDIDA[fuga.hasta]}. Llevándolo al ${fuga.sano} %, son <strong>${num(fuga.extra)} más</strong> ${fuga.cierres >= 1 ? `y ≈ <strong>${String(fuga.cierres).replace(".", ",")} ${fuga.cierres === 1 ? "cierre" : "cierres"} más</strong>` : "en el paso siguiente"} con tus tasas de hoy.</span></div>
			<button class="b p" data-rep-paso="${fuga.desde}">Ver ${esc(nombrePaso(fuga.desde).toLowerCase())}</button>
		</aside>`
		: `<aside class="hf-fuga is-bien"><span class="hf-fuga__ic">${icv("trending-up")}</span><div class="hf-fuga__tx"><small>Sin fugas</small><b>Todos los saltos están en rango sano.</b></div></aside>`;
	return `<section class="hf" aria-label="Embudo de ventas">
		<div class="hf-pasos">${pasos}</div>
		<div class="hf-dibujo">${cintaEmbudo(valores)}<div class="hf-saltos">${saltos}</div></div>
		${fugaHtml}
	</section>`;
}

/** Un embudo chico por origen: qué trae volumen y qué trae gente que compra. Sale de quién está en cada paso. */
function embudosOrigenHtml(r) {
	const det = r.detalle ?? {};
	const tiene = PASOS_EMBUDO.some(([id]) => (det[id] ?? []).some(p => p.origen));
	if (!tiene) return "";
	const origenes = [...new Set(PASOS_EMBUDO.flatMap(([id]) => (det[id] ?? []).map(p => p.origen).filter(Boolean)))];
	const filas = origenes.map(o => {
		const v = PASOS_EMBUDO.map(([id]) => (det[id] ?? []).filter(p => p.origen === o).length);
		return { o, v, cierre: pctRep(v.at(-1), v[0]) ?? 0 };
	}).sort((a, b) => b.v[0] - a.v[0]);
	const mejor = filas.reduce((m, f) => (f.cierre > (m?.cierre ?? -1) ? f : m), null);
	const max = Math.max(1, ...filas.map(f => f.v[0]));
	return `<section class="hfo" aria-label="Embudo por origen">
		<header class="hfo-cab"><b>Por dónde entra la plata</b><small>Cada origen con su propio embudo: chats → cierres</small></header>
		<div class="hfo-fila hfo-th" aria-hidden="true"><span></span><span class="hfo-barras">${PASOS_EMBUDO.map(([id, n]) => `<span>${id === "calendlys" ? "Calendlys" : id === "conversaciones" ? "Convers." : n}</span>`).join("")}</span><span>Cierre</span></div>
		${filas.map(f => `<div class="hfo-fila ${f === mejor && f.cierre > 0 ? "is-mejor" : ""}">
			<span class="hfo-nom"><span class="hfo-ic">${icv(ORIGEN_ICONO[f.o] ?? "inbox")}</span><b>${esc(ORIGEN_NOMBRE[f.o] ?? f.o)}</b>${f === mejor && f.cierre > 0 ? `<em>Mejor fuente</em>` : ""}</span>
			<span class="hfo-barras">${f.v.map((x, i) => `<i style="--w:${((x / max) * 100).toFixed(1)}%;--i:${i}" title="${nombrePaso(PASOS_EMBUDO[i][0])}: ${num(x)}"><span>${num(x)}</span></i>`).join("")}</span>
			<span class="hfo-cierre"><b>${f.cierre} %</b><small>${num(f.v.at(-1))} ${f.v.at(-1) === 1 ? "cierre" : "cierres"}</small></span>
		</div>`).join("")}
	</section>`;
}

/** Contactos: los pasos como un embudo en flechas; cada flecha filtra. Debajo, dónde hay más gente esperando. */
function embudoContactosHtml() {
	const cuenta = id => filtradosCto({ paso: id }).length;
	const flechas = PASOS_CTO.map(([id, n], i) => {
		const c = cuenta(id);
		return `<button class="cte-paso ${ctos.paso === id ? "on" : ""} ${c ? "" : "cero"}" data-cto-paso="${id}" aria-pressed="${ctos.paso === id}" style="--i:${i}"><small>${n}</small><b>${num(c)}</b></button>`;
	}).join("");
	const noVino = cuenta("no_vino");
	const todos = cuenta("todos");
	// dónde hay más gente parada (sin contar el cierre): ahí está el próximo mensaje que hay que mandar
	const parados = PASOS_CTO.slice(0, -1).map(([id, n]) => ({ id, n, c: cuenta(id) })).sort((a, b) => b.c - a.c)[0];
	const aviso = parados?.c
		? `<button class="cte-aviso" data-cto-paso="${parados.id}">${icv("hand")}<span><b>${num(parados.c)} ${parados.c === 1 ? "persona está" : "personas están"} en ${esc(parados.n)}</b> · escribiles hoy para que avancen</span></button>`
		: "";
	return `<div class="cte">
		<button class="cte-todos ${ctos.paso === "todos" ? "on" : ""}" data-cto-paso="todos" aria-pressed="${ctos.paso === "todos"}"><small>Todos</small><b>${num(todos)}</b></button>
		<div class="cte-flechas">${flechas}</div>
		<button class="cte-novino ${ctos.paso === "no_vino" ? "on" : ""} ${noVino ? "" : "cero"}" data-cto-paso="no_vino" aria-pressed="${ctos.paso === "no_vino"}">${icv("moon")}<span>No vino <b>${num(noVino)}</b></span></button>
	</div>${aviso}`;
}
