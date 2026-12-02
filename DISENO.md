# ATV Leverage — dirección de diseño (rediseño integral, 28/11/2026)

No se entrega: es la guía para quien siga el trabajo. Lo que se entrega vive en `ui/`.

## Idea: "consola serena"
Software que se usa horas. El marco se retira, el contenido manda y lo secundario aparece cuando se pide.

1. **El marco se retira.** Barra lateral baja de contraste y compacta: entra entera en 1280×720. Sin bandejas con
   pestaña. Se conserva la firma: la píldora de tinta con filo rojo en la sección activa.
2. **Una sola superficie.** La hoja es la tarjeta. Adentro: listas con líneas finas y aire, no tarjetas anidadas.
   Tarjeta solo para un objeto que se puede abrir o mover (una oportunidad, un proyecto, un agente).
3. **Cabecera de producto, no de landing.** Título de 20 px, una línea de contexto, la acción principal a la derecha.
   Sin titulares gigantes ni saludos que ocupan media pantalla.
4. **Revelación progresiva.** Filtros en un botón, acciones secundarias en menú `⋯`, detalle en panel lateral
   (hoja desde abajo en el celular).
5. **El rojo significa "te necesita" o la acción principal.** Nada de rojo decorativo.

## Se conserva
Marca (hueso, carbón, rojo `#c0392b`, Helvetica Now), voseo, secciones y flujos, píldora activa, cápsula de
pestañas, rótulos en mono para metadatos (con medida), carpetas de cartón de Biblioteca.

## Tokens y componentes
Viven en `ui/ds.css` (se carga después de `atv.css`) y `ui/app/00-z-ds.js` (menús).
- Radios 8 / 12 / 16. Espaciado en base 4. Sombra solo en lo que flota.
- Letra: 11.5 (rótulo) · 12.5 (meta) · 13.5 (cuerpo) · 15 (subtítulo) · 20 (título de pantalla). Nada por debajo de 11.
- Controles: 34 px con mouse, 44 px con dedo (`pointer: coarse`).

## Investigación (fuentes leídas o consultadas)
| Fuente | Qué se tomó |
|---|---|
| [Linear: behind the latest design refresh](https://linear.app/now/behind-the-latest-design-refresh) | Barra más tenue que el contenido, menos separadores y más suaves, menos íconos; se mantiene la densidad |
| [Linear: how we redesigned the UI](https://linear.app/now/how-we-redesigned-the-linear-ui) | Alinear el marco, cabeceras y filtros simplificados, paneles laterales para metadatos, probar cada tipo de vista |
| [Nimbus (Nuvemshop/Tiendanube), patrones](https://nuvemshop.dev/documentation/patterns) | Página con título + acción primaria; menú lateral que en el celular es cajón; bottom sheet solo en celular; estado vacío que ofrece el próximo paso |
| [Bling: nova interface](https://blog.bling.com.br/nova-interface-bling/) | Solo las acciones principales a la vista y el resto en "Más ações"; filtros activos visibles y quitables de a uno |
| [RD Station CRM: funil de vendas](https://www.rdstation.com/produtos/crm/vendas/funil-de-vendas/) | Embudo por etapas con filtros guardables |
| [Stripe Apps: empty state](https://docs.stripe.com/stripe-apps/patterns/empty-state) (resumen de búsqueda) | Distinguir vacío de error; "Limpiar filtros" solo cuando hay filtros |
| [Attio: record pages](https://attio.com/help/academy/introduction/record-pages) (resumen de búsqueda) | Atributos clave primero; el resto en secciones |
| [WCAG 2.2, tamaño de objetivo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) | 24 px mínimo (AA); 44 px (AAA) para dedo |

**No se consiguió** documentación útil de interfaz de Omie, Conta Azul, Asaas, PipeRun, Pluga, Nibo ni Hotmart, y no se
revisaron capturas de Behance, Dribbble o Mobbin: la investigación fue sobre texto (documentación y artículos).

### Máquina de trabajo v2 (01/12): agentes como figuras 3D
Búsqueda de "oficinas" y "fábricas" 3D de agentes de IA, y de figuras de robots de IA estilizados. Se leyeron
descripciones y resúmenes (no se copió código ni modelos: las figuras y la escena son propias, hechas con Three.js).
| Fuente | Qué se tomó |
|---|---|
| [AI Office (Gaurav2693)](https://deepwiki.com/Gaurav2693/ai-office) | Cada agente con su puesto y su pose según lo que hace |
| [Claw3D](https://awesome.ecosyste.ms/projects/github.com%2Fiamlukethedev%2Fclaw3d) | Agentes como personajes en un espacio 3D en vez de filas de una tabla |
| [The Delegation](https://prompts.brightcoding.dev/blog/stop-coding-ai-agents-blindly-the-delegation-exposes-multi-agent-workflows-in-3d) | Mostrar el flujo entre agentes como movimiento visible (lo usamos solo con trabajo real) |
| [Agent Force Studio 3D](https://deepwiki.com/richard-devbot/SDLC-rstack/4.4-agent-force-studio-3d) | Estaciones por etapa y estados de cada agente en la escena |
| [Agent Office dashboard](https://freelancehunt.com/en/showcase/work/agent-office-dashbord-ai-agentov/2043161.html) | Oficina por equipos con el estado de cada uno a la vista |
| [Termi Protocol](https://producthunt.com/products/termi-protocol) · [PixelFloor](https://github.com/fumeilab/pixelfloor) | Piso de oficina con agentes "vivos" (descartamos el pixel art: no va con ATV) |
| [Simulador de conferencia multi-agente (dev.to)](https://dev.to/harishkotra/building-a-3d-multi-agent-ai-conference-simulator-with-react-threejs-zustand-and-local-llms-3m2h) | Three.js + estado de la app como única fuente de verdad de la escena |
| [Robot compañero estilizado (CGTrader)](https://www.cgtrader.com/3d-models/various/various-models/futuristic-stylized-companion-bot) · [AI friendly face robot (Sketchfab)](https://www.sketchfab.com/3d-models/ai-friendly-face-robot-1ace59414e304cce9431b2d2ca3c9e7b) | El lenguaje de "figura de IA": cuerpo claro y brillante, cara de vidrio oscuro con ojos de luz |

### Juan IA v3 y "Juan trabajando" (01/12)
| Fuente | Qué se tomó |
|---|---|
| [UXPin: chat UI 2026](https://www.uxpin.com/studio/blog/chat-user-interface-design/) · [Smashing: patrones de interfaces de IA](https://www.smashingmagazine.com/2025/07/design-patterns-ai-interfaces/) | Chat para lo abierto y controles para lo concreto; el estado vacío enseña qué preguntar |
| [Cloudscape: chat de IA generativa](https://cloudscape.design/patterns/genai/generative-AI-chat/) · [Siemens iX: AI message](https://ix.siemens.io/docs/components/ai-message/guide) | Acciones del mensaje pocas y discretas (Copiar); cada respuesta como bloque propio |
| [LogRocket](https://blog.logrocket.com/how-create-liquid-glass-effects-css-and-svg/) · [Frontend Masters](https://frontendmasters.com/blog/?p=6644): vidrio en la web | Vidrio = translúcido + `backdrop-filter` + filo de luz; CSS no refracta; cuidar el contraste del texto |
| [assistant-ui: thinking indicator](https://www.assistant-ui.com/elements/thinking-indicator) · [Tabler: text shimmer](https://docs.tabler.io/ui/components/text-shimmer.md) | La línea de estado con brillo, el nombre de la etapa y el tiempo que pasa |
| [Smashing: transparencia de la IA (2026)](https://smashingmagazine.com/2026/05/practical-interface-patterns-ai-transparency/) | Lista de pasos que se va tildando en vez de una barra de progreso |
| [Patrones de UI de agentes (DEV)](https://dev.to/khiem_nguyen_cb052493dab2/8-agent-ui-patterns-52d) · [LangChain frontend](https://docs.langchain.com/oss/javascript/langchain/frontend/overview) | Herramientas visibles con su estado; respuesta sin saltos de diseño; respetar "reducir movimiento" |

Lo propio de Juan: una escena distinta por etapa real (leer el SOP, mirar tus números, armar el plan, escribir) en
la tinta de la app, con el rojo solo en lo activo.

Lo propio de ATV: los estados salen del `state` real (nada se mueve si no hay trabajo), el rojo queda solo para "te
necesita" (luz arriba de la figura, Tu OK), y cada área lleva su color del Tablero.

## Hecho (29/11)
Marco, Tablero, Programados, Historial, Bandeja, chats, Equipo, Roadmap, Ventas, Contenido, Juan IA, Classroom,
Biblioteca, Gestión y Configuración. El detalle, lo verificado y lo pendiente están en `../CONTEXTO.md`, sección L.

## Juan IA, rediseño (29/11)
Idea: un asesor, no un chat más. Se distingue por composición y letra (sin degradados, brillos ni animaciones): titular
grande, la caja como centro con su filo rojo, una sola lista de lecturas del negocio y un historial que se retira.

Referencias consultadas (resúmenes de búsqueda; son análisis de terceros, no especificaciones oficiales):
- [Comparación de cajas de ChatGPT, Claude, Perplexity y Gemini](https://aiuxplayground.com/teardowns/compare/design-the-composer): etiquetas a la vista cuando el modo es el producto; menú cuando la mayoría solo escribe. De ahí la "mirada" en un menú.
- [Nielsen Norman Group: prompt suggestions](https://www.nngroup.com/articles/prompt-suggestions/): las sugerencias se ignoran si están mal ubicadas o no sirven; lista simple junto a la caja.
- [Cloudscape: support prompts](https://cloudscape.design/gen-ai/patterns/support-prompts/): la pregunta insertada queda editable.
- [RD Station: inteligencia artificial](https://www.rdstation.com/inteligencia-artificial/): el copiloto parte de los datos de la empresa (negocios trabados, plan de seguimiento).
