"use client";

import { useState } from "react";
import { Titular, Boton, Mano } from "@/components/ui/piezas";

const GRUPOS: [string, string, [string, string][]][] = [
  ["A", "Orden y control", [["Tablero del día.", "Qué espera tu OK, qué está en curso y qué se entregó."], ["Bandeja de aprobaciones.", "Lo que gasta, publica o le escribe a alguien pasa por vos."], ["Roadmap de un paso por vez.", "El paso siguiente se abre cuando aprobás el anterior."], ["Plan desde tu meta.", "De la plata que querés hacer salen los cierres, las llamadas, los chats y el gasto."], ["12 rutinas que corren solas.", "Reporte diario, lectura del jueves, calendario del sábado, guiones del lunes."], ["KPIs por área.", "Cada equipo con su número del día y su meta."], ["Canal #ceo.", "El resumen de cada director: ingresos, desperdicio, acciones y qué necesita de vos."], ["Desde el teléfono.", "Escaneás un código y aprobás desde donde estés."]]],
  ["B", "Investigación", [["Medición de reels.", "Hasta 15 links: duración, cortes y transcripción de cada uno."], ["Landings de tu competencia.", "Captura completa y texto, guardados en tu biblioteca."], ["Cuentas de tu nicho.", "Los referentes grandes y los que están cerca tuyo."], ["Tus métricas de Instagram.", "Historias, reels y posts. Las historias se guardan antes de que se borren."], ["Swipes.", "Las piezas que funcionaron, guardadas para volver a usarlas."], ["Biblioteca.", "Tu material, el del mercado y tus casos en un solo lugar."], ["Colores de marca automáticos.", "Los saca de lo que ya publicás."]]],
  ["C", "Documentos y tableros", [["Word, PDF, Excel y presentaciones.", "Armados y revisados antes de llegarte."], ["Tableros de Miro.", "Procesos, embudos, matrices y reportes con tu sistema visual."], ["Dashboards.", "Números, gráficos y tablas de lo que pidas."], ["Recorridos visuales.", "Capturas con flechas y notas para explicar un proceso."], ["Links privados para tu cliente.", "Le mandás el entregable sin adjuntar nada."], ["VSL y webinars.", "El guion completo, con la estructura de ATV."]]],
  ["D", "Embudos y anuncios", [["Dominio propio.", "Tu landing publicada en tu dominio."], ["Formularios.", "Cada respuesta puede despertar a un agente."], ["Revisión del píxel.", "Te avisa si no está registrando antes de que gastes."], ["Informe de 72 horas.", "Cada campaña con su semáforo."], ["Búsqueda de intereses.", "Los públicos de Meta para tu nicho."], ["Tus reels como anuncios.", "Los que ya publicaste, listos para pautar."], ["Plantillas de embudo.", "Clase gratis, diagnóstico o VSL, con la estructura de ATV."]]],
  ["E", "Ventas y clientes", [["Embudo de setting.", "Chats, conversaciones, pitches, agendas, shows y cierres."], ["Revisión de cada setteo.", "El Director de Ventas lee el chat y marca qué mejorar."], ["Contexto antes de cada llamada.", "El Closer te deja quién es y qué dijo."], ["Objeciones que vuelven a marketing.", "Con las palabras exactas del lead."], ["Seguimiento de clientes.", "Onboardings, inactivos y candidatos a subir de plan."], ["Tus links de agenda y de cobro.", "Siempre los reales, nunca inventados."], ["Lista de no contactar.", "A quien pongas ahí, nadie le escribe."]]],
  ["F", "Conexiones y seguridad", [["19 apps de un clic.", "Gmail, Calendar, Drive, Notion, Stripe, HubSpot, Calendly, Slack y más."], ["Tu propio software.", "Con tres niveles de permiso. Borrar siempre pide tu OK."], ["Claves que el agente nunca ve.", "Las usa sin poder leerlas."], ["Horario libre.", "Definís en qué horas no querés que te molesten."], ["Copia diaria.", "De todo lo que hizo tu equipo."], ["Habilidades nuevas desde el chat.", "Le enseñás un proceso tuyo y queda guardado."], ["Navegador propio.", "Los agentes usan el suyo, separado del tuyo."]]],
];

/* Y HAY MÁS. No es un acordeón (ese formato es el de las Preguntas): es un fichero para hacer lo que pide el texto,
   "fijate cuántas de estas cosas hoy hacés a mano". Elegís un área en las pestañas, marcás las funciones y el número
   de la izquierda las va sumando. Todo el contenido está en la página (las áreas no elegidas quedan ocultas con hidden). */
export function Todo() {
  const [area, setArea] = useState(0);
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const total = GRUPOS.reduce((t, g) => t + g[2].length, 0);
  const tocar = (id: string) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  return (
    <section className="seccion todo" id="todo" aria-labelledby="todo-titulo">
      <div className="env todo-grilla">
        <div className="todo-fijo">
          <span className="rotulo"><b>Y hay más</b> · Lo que no entró más arriba</span>
          <span className="todo-mas" aria-hidden="true">+40</span>
          <Titular id="todo-titulo" className="d3" lineas={["Lo que viste es solo una parte.", <em key="e">Adentro hay +40 funciones más.</em>]} />
          <p className="texto" data-r="sube">Esto es lo que también viene adentro, sin contratar nada aparte. Abrí cada área y fijate cuántas de estas cosas hoy hacés a mano, pagás por separado o directamente no hacés. Y lo que no está en la lista, se lo pedís con tus palabras.</p>
          <div className="todo-cuenta" aria-live="polite">
            <b>{marcadas.length}</b>
            <span>de {total} hoy las hacés a mano, las pagás por separado o no las hacés.<small>Tocá las que te pasan.</small></span>
          </div>
          <div className="todo-cierre">
            <Mano trazo="nada">y la lista no termina acá.</Mano>
            <Boton>Quiero mi equipo</Boton>
          </div>
        </div>
        <div className="fichero" data-r="aparece">
          <div className="fichero-tabs" role="tablist" aria-label="Áreas">
            {GRUPOS.map(([l, n, items], i) => {
              const m = items.filter(([b]) => marcadas.includes(l + b)).length;
              return (
                <button key={l} type="button" role="tab" id={"ft-" + l} aria-selected={area === i} aria-controls={"fp-" + l} className={area === i ? "on" : ""} onClick={() => setArea(i)}>
                  <span className="ft-letra">{l}</span><b>{n}</b><small>{m ? `${m} de ${items.length}` : items.length}</small>
                </button>
              );
            })}
          </div>
          {GRUPOS.map(([l, n, items], i) => (
            <div key={l} className="fichero-panel" role="tabpanel" id={"fp-" + l} aria-labelledby={"ft-" + l} hidden={area !== i}>
              <p className="fichero-titulo"><span>{l}</span>{n}</p>
              <ul>
                {items.map(([b, t], k) => {
                  const on = marcadas.includes(l + b);
                  return (
                    <li key={b} style={{ "--k": k } as React.CSSProperties}>
                      <button type="button" aria-pressed={on} className={on ? "on" : ""} onClick={() => tocar(l + b)}>
                        <span className="ficha-check" aria-hidden="true" />
                        <span><b>{b}</b> {t}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
