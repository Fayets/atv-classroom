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
