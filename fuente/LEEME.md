# ATV Leverage — landing (versión completa, con las correcciones de Franco)

Carpeta lista para subir tal cual a cualquier hosting estático (Vercel, Netlify, Cloudflare Pages, el mismo servidor de leverage.atvos.io). Reemplaza a la landing anterior y usa el mismo brand system 2026.

## Qué hay

- `index.html` — toda la landing (HTML + CSS + JS en un solo archivo).
- `assets/` — las mismas fuentes, logos, fotos, capturas y el video de la landing anterior.
- `.fuente/` — las partes con las que se armó (ver abajo). No hace falta subirla.

## Cómo está ordenada

1. **Hero** — "Armé un equipo de growth que trabaja 24/7. Y ahora es tuyo." con la cuenta regresiva de la tanda.
2. **Números** — +200k, +225 negocios, 17 agentes, +100 herramientas, 24/7.
3. **Tablero** — recreación de la pantalla "Tu equipo, hoy" de la app.
4. **01 El equipo** — equipo a medida, el método adentro (los mejores de cada industria → el equipo de ATV → tus agentes), piloto automático, memoria por cliente, Juan IA.
5. **02 Contenido** — radar, investigación, calendario, guiones, packaging.
6. **03 Producción** — edición con tu estilo, transcripción, piezas gráficas, tu estilo cargado desde tu perfil, landings.
7. **04 Anuncios** — campañas, fatiga, Biblioteca de Meta, creativos.
8. **05 Ventas** — bandeja de DMs, calificación, atribución, automatizaciones, CRM.
9. **Y hay más** — "+40 funciones más": 42 ítems en seis grupos desplegables.
10. **Comparar**, **Mientras lo pensás**, **Cómo se instala**, **Preguntas** y el **formulario final**.

Abajo a la izquierda queda fijo un contador ("7 funciones vistas · hay +60 adentro") con el botón de reservar. Aparece al llegar a la primera función y se esconde en el formulario.

## Criterios que pidió Franco (19/11)

- **Números con signo más.** Nada de totales exactos que parezcan poco ("24 funciones"): se usa "+40", "+60", "+100". Las funciones no van numeradas.
- **Que se entienda que es mucho, sin mostrar qué hay adentro.** No se publican las fuentes del método (cantidad de clases, documentos, tableros o procesos).
- **Solo lo que está probado.** La generación de imágenes, voz, música y clips con IA quedó afuera.

## De dónde sale cada dato

- **Textos de las funciones:** del documento "Ventajas ATV Leverage".
- **Números del producto** (17 agentes, 15 puestos, 4 áreas, 12 rutinas, 19 formatos de anuncio, 19 apps de un clic): contados en la app instalada, versión 0.2.45. Si la app cambia, hay que actualizarlos a mano.
- **"+60 funciones" y "+100 herramientas":** son 24 funciones con demo más 42 en "Y hay más" (66), y 115 herramientas contadas en la app.
- **Números de ATV** (826 chats, 277 conversaciones, 42 pitches, 22 links): los de la landing anterior.
- **Todo lo que dice "Ejemplo ilustrativo"** (radar, transcripción, Biblioteca de Meta, lead calificado, atribución, CRM, reglas de memoria, campaña): son datos inventados para mostrar cómo se ve. Conviene cambiarlos por capturas o números reales cuando los tengas.

## Lanzamiento por tandas

Igual que antes. Al final de `index.html`, en el `<script>`, está la constante `LANZ`:

```js
const LANZ = { FECHA: "2026-11-19T19:00:00-03:00", CUPOS: { total: 10, quedan: 10 }, ETAPA: "auto", enviarA: "" };
```

- `FECHA`: cuándo abre la primera tanda (hora de Argentina). Antes muestra la cuenta regresiva.
- `CUPOS`: lugares de la tanda y cuántos quedan. Actualizá `quedan` a mano; en 0 pasa sola a "lista de espera para diciembre".
- `ETAPA`: `"auto"`, o forzá `"pre"`, `"abierta"` o `"espera"`.
- `enviarA`: a dónde va el formulario. Está en `/equipo/lista`: se guarda en la base de leverage.atvos.io y se ve en la web del panel, sección **Lista de espera** (con planilla para descargar). Funciona con la landing publicada en leverage.atvos.io. Si no se puede guardar, la landing avisa y no muestra la confirmación.

## Dónde tocar cada cosa

Todo está en `index.html`:

- **Textos:** cada sección empieza con un comentario `<!-- ===== NOMBRE ===== -->` y cada función con `<!-- 06 Radar -->`, `<!-- 16 Campañas -->`, etc. La frase en rojo de cada título es lo que va dentro de `<em>`.
- **Puestos del organigrama:** sección `01 EQUIPO`, bloque `.org-cols`. Los puestos que aparecen al tocar "Crear un puesto" están en el `<script>`, lista `PUESTOS`.
- **Formatos de anuncio:** función 19, bloque `.formatos`.
- **"Y hay más":** sección `TODO LO QUE INCLUYE`. Si agregás o sacás un ítem, cambiá el número de `.ct` de ese grupo.
- **Preguntas:** sección `PREGUNTAS`, un `<details>` por pregunta.
- **Contador de funciones:** cuenta solo los elementos con `data-fx`. Si agregás una función, sumale ese atributo.
- **Colores y fuentes:** al principio del `<style>`, en `:root`.

## Carpeta `.fuente`

`index.html` es la fuente de verdad y se edita directo. `.fuente/` guarda cómo se armó, por si querés rehacerla desde las partes:

- `partes/*.html` — las secciones, en orden.
- `css/` y `js/` — los estilos y scripts de lo nuevo.
- `index.anterior.html` — la landing anterior, de donde salen las demos animadas (bandeja, automatización, video, anuncios, embudos, calendario).
- `armar.py` — junta todo en `index.html`.

```bash
python3 -I .fuente/armar.py
```

Ojo: volver a armar pisa lo que hayas editado a mano en `index.html`.

## Para verla local

```bash
python3 -m http.server 8765
```

Después abrí http://localhost:8765/
