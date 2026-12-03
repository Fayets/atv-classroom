// Saca el copy completo de la landing a ../COPY-LANDING.md leyendo el HTML del build (out/index.html), sin navegador.
// Uso (desde web/, después de `npx next build`): node scripts/copy.mjs
// Por sección: primero el texto comercial en orden de lectura; después, aparte, el texto de adentro de las demos.
import { readFileSync, writeFileSync } from 'node:fs'

const html = readFileSync('out/index.html', 'utf8')
const cuerpo = html.slice(html.indexOf('<body'), html.lastIndexOf('</body>'))
// Clases exactas (no partes de otra clase: "fx-org" no es la demo "org")
const DEMOS = new Set(['ventana', 'tel', 'tablero-escena', 'tablero-movil', 'piloto', 'org', 'cadena', 'pestanas', 'fichero', 'cal', 'ads', 'registro', 'kit', 'mesa', 'trans2', 'abanico', 'campana-escena', 'cmp', 'pase', 'dm', 'qa', 'metricas', 'conv', 'capturas', 'video-fila'])
const FUERAS = new Set(['saltar', 'visto', 'nav-menu', 'toasts', 'cinta'])
const tiene = (clase, set) => clase.split(/\s+/).some((c) => set.has(c))
const BLOQUE = new Set(['h1', 'h2', 'h3', 'h4', 'p', 'li', 'dt', 'dd', 'summary', 'button', 'figcaption', 'label', 'div', 'section', 'article', 'header', 'footer', 'tr', 'th', 'td', 'ol', 'ul', 'dl', 'details', 'nav', 'figure', 'form', 'main'])
const VACIOS = new Set(['img', 'br', 'input', 'source', 'meta', 'link', 'hr', 'path', 'circle', 'rect', 'use'])
const ent = (t) => t.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')

// Recorre etiquetas con una pila; cada texto se guarda con su sección, si está en una demo y en qué bloque.
const tokens = cuerpo.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').match(/<[^>]+>|[^<]+/g)
const pila = []
const secciones = []; let actual = null
const nueva = (nombre) => { actual = { nombre, copy: [''], demos: new Map() }; secciones.push(actual) }
nueva('BARRA')
for (const t of tokens) {
  if (t.startsWith('</')) {
    const tag = t.slice(2, -1).trim().toLowerCase()
    while (pila.length) { const p = pila.pop(); if (p.tag === tag) break }
    if (BLOQUE.has(tag)) { actual.copy.push(''); for (const v of actual.demos.values()) v.push('') }
    continue
  }
  if (t.startsWith('<')) {
    const m = t.match(/^<([a-zA-Z0-9]+)/); if (!m) continue
    const tag = m[1].toLowerCase(), clase = (t.match(/class="([^"]*)"/) || [])[1] || ''
    // Las cifras (+200k, 17…) van en un texto solo para lectores de pantalla (.vh): ese sí se incluye
    const oculto = (/aria-hidden="true"/.test(t) && !/class="cifra"/.test(t)) || tiene(clase, FUERAS)
    const padre = pila.at(-1)
    const nodo = { tag, oculto: oculto || padre?.oculto, demo: padre?.demo || (tiene(clase, DEMOS) ? clase.split(' ')[0] + '#' + Math.random().toString(36).slice(2, 6) : null), titulo: /^h[1-3]$/.test(tag) ? tag : padre?.titulo }
    if (tag === 'section' || tag === 'footer') { const idm = t.match(/id="([^"]+)"/); nueva((idm ? idm[1] : clase.split(' ')[0] || tag).toUpperCase()) }
    if (!VACIOS.has(tag) && !t.endsWith('/>')) pila.push(nodo)
    if (BLOQUE.has(tag)) { actual.copy.push(tag === 'li' ? '• ' : /^h[23]$/.test(tag) ? (tag === 'h2' ? '## ' : '### ') : ''); if (nodo.demo) { if (!actual.demos.has(nodo.demo)) actual.demos.set(nodo.demo, ['']); actual.demos.get(nodo.demo).push('') } }
    else actual.copy[actual.copy.length - 1] += ' '
    continue
  }
  const p = pila.at(-1)
  if (!p || p.oculto) continue
  const txt = ent(t)
  if (p.demo) { if (!actual.demos.has(p.demo)) actual.demos.set(p.demo, ['']); const a = actual.demos.get(p.demo); a[a.length - 1] += txt }
  else actual.copy[actual.copy.length - 1] += txt
}

const limpiar = (arr) => {
  const out = []
  for (let l of arr) { l = l.replace(/\s+/g, ' ').replace(/ ([.,:;])/g, '$1').trim(); if (!l || /^(•|##|###)$/.test(l)) continue; if (out.at(-1) !== l) out.push(l) }
  return out
}
let md = '# Copy completo — ATV Leverage (landing)\n\nSacado del HTML de la página tal como se publica (build de producción). En cada sección va primero el texto comercial\nen orden de lectura (## y ### son títulos de capítulo y de subsección) y después, aparte, el texto que vive adentro de\nlas demos (pantallas de Leverage, teléfonos, tablas de ejemplo). Los textos que cambian solos o al tocar algo (otras\npestañas, mensajes que se escriben, respuestas de Juan IA) muestran su estado inicial.\n'
for (const s of secciones) {
  const copy = limpiar(s.copy)
  const demos = [...s.demos.entries()].map(([k, v]) => [k.split('#')[0], limpiar(v).join(' / ')]).filter(([, v]) => v.length > 3)
  if (!copy.length && !demos.length) continue
  md += `\n---\n\n# ${s.nombre}\n\n${copy.join('\n\n')}\n`
  if (demos.length) md += `\n**Texto dentro de las demos**\n\n${demos.map(([k, v]) => `- *${k}:* ${v}`).join('\n')}\n`
}
writeFileSync('../COPY-LANDING.md', md)
console.log('listo:', md.split(/\s+/).length, 'palabras')
