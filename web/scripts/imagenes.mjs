// Genera las versiones livianas de las imágenes (AVIF y WebP en varios anchos) a partir de los originales.
// Uso: node scripts/imagenes.mjs   (desde web/)
// - Originales: web/originales/img/ (se copian solos la primera vez desde public/img; nunca se sobrescriben).
// - Salida:     web/public/img/v/<nombre>-<ancho>.avif|webp  y  src/contenido/imagenes.ts (qué anchos hay de cada una).
// El JPG original sigue en public/img como respaldo para navegadores sin AVIF/WebP.
import { readdirSync, mkdirSync, existsSync, copyFileSync, writeFileSync, statSync } from 'node:fs'
import { join, parse } from 'node:path'
import sharp from 'sharp'

const PUB = 'public/img', ORIG = 'originales/img', SAL = 'public/img/v'
const ANCHOS = [160, 320, 480, 720, 960, 1280, 1600]
mkdirSync(ORIG, { recursive: true }); mkdirSync(SAL, { recursive: true })
for (const f of readdirSync(PUB)) if (/\.(jpe?g|png)$/i.test(f) && !existsSync(join(ORIG, f))) copyFileSync(join(PUB, f), join(ORIG, f))

const manifiesto = {}
let antes = 0, despues = 0
for (const f of readdirSync(ORIG).filter((x) => /\.(jpe?g|png)$/i.test(x)).sort()) {
  const { name } = parse(f)
  const img = sharp(join(ORIG, f))
  const { width } = await img.metadata()
  const anchos = [...new Set([...ANCHOS.filter((a) => a < width), width])]
  // Capturas de interfaz (texto chico): un poco más de calidad que las fotos, para que se lean igual de nítidas
  const ui = /leverage-|landing-|reporte|edicion-comparacion/.test(name)
  for (const a of anchos) {
    const base = sharp(join(ORIG, f)).resize({ width: a, withoutEnlargement: true })
    const avif = join(SAL, `${name}-${a}.avif`), webp = join(SAL, `${name}-${a}.webp`)
    if (!existsSync(avif)) await base.clone().avif({ quality: ui ? 62 : 55, effort: 5, chromaSubsampling: ui ? '4:4:4' : '4:2:0' }).toFile(avif)
    if (!existsSync(webp)) await base.clone().webp({ quality: ui ? 84 : 80, effort: 5, smartSubsample: true }).toFile(webp)
  }
  manifiesto[name] = anchos
  const mayor = anchos.at(-1)
  antes += statSync(join(ORIG, f)).size; despues += statSync(join(SAL, `${name}-${mayor}.avif`)).size
  console.log(`${name.padEnd(28)} ${String(width).padStart(4)}px → ${anchos.join(', ')}  (${(statSync(join(ORIG, f)).size / 1024).toFixed(0)} KB → AVIF ${(statSync(join(SAL, `${name}-${mayor}.avif`)).size / 1024).toFixed(0)} KB / WebP ${(statSync(join(SAL, `${name}-${mayor}.webp`)).size / 1024).toFixed(0)} KB a tamaño completo)`)
}
writeFileSync('src/contenido/imagenes.ts', `// Generado por scripts/imagenes.mjs: anchos disponibles de cada imagen en public/img/v (AVIF y WebP). No editar a mano.\nexport const VARIANTES: Record<string, number[]> = ${JSON.stringify(manifiesto, null, 2)};\n`)
console.log(`\nTamaño completo: ${(antes / 1024).toFixed(0)} KB en JPG → ${(despues / 1024).toFixed(0)} KB en AVIF`)
