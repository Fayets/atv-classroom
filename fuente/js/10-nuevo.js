// Entradas simples: suman la clase "in" cuando el bloque aparece
["radar", "kit", "atr"].forEach(id => { const el = document.getElementById(id); once(el, () => el.classList.add("in"), .3); });

// Pestañas (guiones y memoria por cliente)
const pestanas = (cont, btnSel, paneSel) => {
  if (!cont) return;
  const bs = [...cont.querySelectorAll(btnSel)], ps = [...cont.querySelectorAll(paneSel)];
  const ir = n => { bs.forEach((b, i) => b.classList.toggle("on", i === n)); ps.forEach((p, i) => p.classList.toggle("on", i === n)); };
  let auto = null, i = 0, manual = false;
  bs.forEach((b, n) => b.addEventListener("click", () => { manual = true; clearInterval(auto); auto = null; ir(n); }));
  if (!RM) visible(cont, v => { if (manual) return; if (v && auto === null) auto = setInterval(() => { i = (i + 1) % bs.length; ir(i); }, 3800); else if (!v && auto) { clearInterval(auto); auto = null; } });
};
pestanas(document.getElementById("guion"), ".guion-tabs button", ".guion-doc .g");
pestanas(document.getElementById("memo"), ".memo-tabs button", ".memo-body .mc");

// Tablero: fecha de hoy, pedido que se escribe solo y un OK que se aprueba
(() => {
  const m = document.getElementById("tbMock"); if (!m) return;
  const f = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("tbFecha").textContent = f.charAt(0).toUpperCase() + f.slice(1);
  const ask = document.getElementById("tbAsk");
  const PEDIDOS = ["Armame la semana de contenido para empujar la clase del jueves", "¿Qué anuncio está quemado?", "Editame el video de ayer con mi estilo", "Mostrame qué le funciona a mi competencia", "Calificá los DMs de hoy"];
  if (RM) { ask.textContent = PEDIDOS[0]; return; }
  const ok = document.getElementById("tbOk"), cur = document.getElementById("tbCur"), badge = document.getElementById("tbBadge"), c1 = document.getElementById("tbCard1");
  let alive = false, running = false;
  async function escribir() {
    if (running) return; running = true; let k = 0;
    while (alive) {
      const t = PEDIDOS[k++ % PEDIDOS.length];
      for (let i = 1; i <= t.length && alive; i++) { ask.textContent = t.slice(0, i); await sleep(34); }
      await sleep(1600);
      if (k % 2 === 1 && alive) {
        // el dueño aprueba el primer OK pendiente
        c1.querySelector(".p").textContent = "Aprobado ✓"; await sleep(700);
        c1.classList.add("go"); await sleep(520); c1.style.display = "none";
        ok.textContent = 2; badge.textContent = 2; cur.textContent = 6; badge.classList.add("bump"); setTimeout(() => badge.classList.remove("bump"), 320);
        await sleep(2600);
        c1.style.display = ""; c1.querySelector(".p").textContent = "Aprobar"; c1.classList.remove("go"); c1.classList.add("new"); setTimeout(() => c1.classList.remove("new"), 600);
        ok.textContent = 3; badge.textContent = 3; cur.textContent = 5;
      }
      ask.textContent = ""; await sleep(500);
    }
    running = false;
  }
  visible(m, v => { alive = v; if (v) escribir(); });
})();

// Organigrama: crear un puesto
(() => {
  const btn = document.getElementById("orgAdd"), ul = document.getElementById("orgNew"), n = document.getElementById("orgN"); if (!btn) return;
  const PUESTOS = ["Diseñador", "Community manager", "Copywriter de emails", "Productor de podcast", "Asistente de lanzamientos", "Investigador de mercado", "Editor para el cliente B", "Analista de retención"];
  let k = 0;
  const sumar = () => {
    if (k >= PUESTOS.length) { ul.innerHTML = ""; k = 0; }
    const li = document.createElement("li"); li.textContent = PUESTOS[k++]; ul.appendChild(li);
    n.textContent = k + (k === 1 ? " creado" : " creados");
    btn.textContent = k >= PUESTOS.length ? "↺ Empezar de nuevo" : "+ Crear otro puesto";
  };
  btn.addEventListener("click", sumar);
  once(document.getElementById("org"), async () => { if (RM) { sumar(); return; } await sleep(900); sumar(); await sleep(700); sumar(); }, .5);
})();

// Piloto automático: tres niveles
(() => {
  const p = document.getElementById("piloto"); if (!p) return;
  const bs = [...p.querySelectorAll(".pl-seg button")], lis = [...p.querySelectorAll(".pl-list li")], ft = document.getElementById("plFt"), clk = document.getElementById("plClk");
  const TX = [
    "<b>Apagado.</b> El equipo prepara todo y cada cosa espera tu OK.",
    "<b>Lo interno.</b> Entregas, guiones y reportes avanzan solos. Lo que publica, gasta o le escribe a alguien te sigue esperando.",
    "<b>Todo.</b> El equipo avanza sin esperarte. Cuando volvés, está todo listo para revisar.",
  ];
  const poner = m => {
    bs.forEach((b, i) => b.classList.toggle("on", i === m));
    lis.forEach((li, i) => { const auto = m === 2 || (m === 1 && li.dataset.t === "i"); setTimeout(() => li.classList.toggle("auto", auto), RM ? 0 : i * 110); });
    ft.innerHTML = TX[m];
  };
  bs.forEach((b, i) => b.addEventListener("click", () => poner(i)));
  poner(1);
  if (RM) return;
  let min = 3 * 60 + 14;
  setInterval(() => { min = (min + 1) % 1440; clk.textContent = String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0"); }, 2500);
})();

// Juan IA: preguntas de ejemplo
(() => {
  const j = document.getElementById("jia"); if (!j) return;
  const q = document.getElementById("jiaQ"), a = document.getElementById("jiaA");
  const R = {
    "¿Por dónde arrancamos esta semana?": "Por lo que ya te funcionó. Miro tus piezas que más conversaciones calificadas trajeron y armamos la semana con eso: 90 % de lo probado, 10 % de ideas nuevas.",
    "Haceme la ingeniería inversa de la meta": "Decime cuánto querés facturar y tu ticket. De ahí saco cuántos cierres hacen falta, cuántas llamadas, cuántas agendas, cuántos chats y cuánto hay que invertir.",
    "¿Cuál es la limitación que frena más este negocio?": a.textContent,
  };
  let busy = false;
  j.querySelectorAll(".jia-s button").forEach(b => b.addEventListener("click", async () => {
    if (busy) return; busy = true;
    const nueva = b.textContent, vieja = q.textContent;
    q.textContent = nueva; b.textContent = vieja;
    const t = R[nueva] || "";
    if (RM) { a.textContent = t; busy = false; return; }
    a.innerHTML = '<span class="ty3"><i></i><i></i><i></i></span>'; await sleep(900);
    for (let i = 2; i <= t.length; i += 2) { a.textContent = t.slice(0, i); await sleep(14); }
    a.textContent = t; busy = false;
  }));
})();

// Packaging: prueba A/B/C y se queda la que gana
(() => {
  const p = document.getElementById("pack"); if (!p || RM) { if (p) p.querySelectorAll(".th")[1].classList.add("gana"); return; }
  const ths = [...p.querySelectorAll(".th")];
  let alive = false, running = false;
  async function loop() {
    if (running) return; running = true;
    while (alive) {
      ths.forEach(t => t.classList.remove("gana", "on"));
      for (let r = 0; r < 2 && alive; r++) for (const t of ths) { t.classList.add("on"); await sleep(520); t.classList.remove("on"); }
      ths[1].classList.add("gana"); await sleep(5200);
    }
    running = false;
  }
  visible(p, v => { alive = v; if (v) loop(); });
})();

// Campaña: nace apagada, la prende el dueño
(() => {
  const c = document.getElementById("camp"), sw = document.getElementById("campSw"); if (!sw) return;
  const tx = document.getElementById("campSwTx"), g = document.getElementById("campGasto").querySelector("b"), nota = document.getElementById("campNota");
  let on = false, gasto = 0, t = null;
  sw.addEventListener("click", () => {
    on = !on; sw.setAttribute("aria-pressed", on); c.classList.toggle("on", on);
    tx.textContent = on ? "Prendida por vos" : "Apagada";
    nota.textContent = on ? "Prendida · el trafficker la mira cada día" : "En pausa · dejó de gastar al instante";
    clearInterval(t);
    if (on) t = setInterval(() => { gasto += .37; g.textContent = "US$ " + gasto.toFixed(2).replace(".", ","); }, 900);
  });
})();

// Puntaje del lead
(() => {
  const el = document.getElementById("leadScore"); if (!el || RM) return;
  const to = +el.dataset.to; el.textContent = "0";
  once(el, () => { const t0 = performance.now(); const st = t => { const p = Math.min(1, (t - t0) / 1300), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }, .6);
})();

// Contador de funciones vistas (aparece al llegar a la primera y se va en el formulario final)
(() => {
  const box = document.getElementById("visto"), fx = [...document.querySelectorAll("[data-fx]")]; if (!box || !fx.length) return;
  const n = document.getElementById("vistoN"), arc = document.getElementById("vistoArc"), tx = document.getElementById("vistoTx"), sub = document.getElementById("vistoSub"), ring = box.querySelector(".ring");
  const TOTAL = fx.length, L = 97.4, vistas = new Set();
  let enFinal = false;
  const pintar = () => {
    const k = vistas.size; n.textContent = k; arc.style.strokeDashoffset = L * (1 - k / TOTAL);
    tx.textContent = k === 1 ? "función vista" : "funciones vistas";
    sub.textContent = k >= TOTAL ? "Y abajo hay +40 más" : k > TOTAL * .5 ? "Hay +60 adentro. Todavía falta" : "Hay +60 adentro. Seguí bajando";
    ring.classList.remove("bump"); ring.offsetWidth; ring.classList.add("bump");
    box.classList.toggle("on", k > 0 && !enFinal);
  };
  const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { vistas.add(e.target.dataset.fx); o.unobserve(e.target); pintar(); } }), { threshold: .12 });
  fx.forEach(el => o.observe(el));
  const fin = document.getElementById("final");
  if (fin) visible(fin, v => { enFinal = v; box.classList.toggle("on", vistas.size > 0 && !v); });
})();
