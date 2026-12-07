// Capturas sin ventana: Edge headless, silenciado (--mute-audio), por CDP.
// Uso: node herramientas/capturas.mjs plan.json   (plan: { url, pasos: [{ w, h, movil, quieto, ir, carga, js, espera, salida, completa }] })
// argumentos: banderas extra para Edge (por ejemplo ["--disable-webgl"] para probar el respaldo sin 3D).
// completa: true = captura de la página entera (marca todo lo .revelar como visto antes).
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const plan = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const PUERTO = 9333 + Math.floor(Math.random() * 400)
const perfil = mkdtempSync(join(tmpdir(), 'edge-cdp-'))
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  ...(plan.argumentos ?? []), `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, 'about:blank',
], { stdio: 'ignore' })
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))

let ws, id = 0
const pendientes = new Map()
const consola = []
function enviar(method, params = {}) {
  return new Promise((ok, mal) => {
    const n = ++id
    pendientes.set(n, { ok, mal })
    ws.send(JSON.stringify({ id: n, method, params, sessionId: globalThis.sesion }))
  })
}
try {
  let objetivo
  for (let i = 0; i < 60 && !objetivo; i++) {
    await dormir(250)
    objetivo = await fetch(`http://127.0.0.1:${PUERTO}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null)
  }
  ws = new WebSocket(objetivo.webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pendientes.has(m.id)) {
      const p = pendientes.get(m.id)
      pendientes.delete(m.id)
      m.error ? p.mal(new Error(m.error.message)) : p.ok(m.result)
    } else if (m.method === 'Runtime.exceptionThrown') consola.push('EXCEPCIÓN: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).split('\n')[0])
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) consola.push(`${m.params.type}: ` + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300))
  }
  await enviar('Runtime.enable')
  await enviar('Page.enable')
  for (const p of plan.pasos) {
    await enviar('Emulation.setDeviceMetricsOverride', { width: p.w, height: p.h, deviceScaleFactor: 1, mobile: Boolean(p.movil) })
    await enviar('Emulation.setTouchEmulationEnabled', { enabled: Boolean(p.movil) })
    await enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: p.quieto ? 'reduce' : 'no-preference' }] })
    if (p.ir || !plan.cargado) {
      await enviar('Page.navigate', { url: p.ir ?? plan.url })
      await dormir(p.carga ?? 2500)
      plan.cargado = true
    }
        if (p.js) {
      const r = await enviar('Runtime.evaluate', { expression: `(async()=>{${p.js}})()`, awaitPromise: true, returnByValue: true })
      if (r.exceptionDetails) consola.push('JS del plan: ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).split('\n')[0])
      else if (r.result?.value !== undefined) console.log(JSON.stringify(r.result.value))
    }
    await dormir(p.espera ?? 600)
    if (p.salida) {
      let extra = {}
      if (p.completa) {
        await enviar('Runtime.evaluate', { expression: "document.querySelectorAll('.revelar').forEach(e=>e.classList.add('visto'))" })
        await dormir(900)
        const m = await enviar('Page.getLayoutMetrics')
        extra = { captureBeyondViewport: true, clip: { x: 0, y: 0, width: p.w, height: Math.ceil(m.cssContentSize.height), scale: p.escala ?? 0.5 } }
      }
      const s = await enviar('Page.captureScreenshot', { format: p.formato ?? 'png', ...extra })
      writeFileSync(p.salida, Buffer.from(s.data, 'base64'))
      console.log('captura:', p.salida)
    }
  }
} catch (e) {
  console.log('ERROR', e.message)
} finally {
  if (consola.length) console.log('CONSOLA:\n' + [...new Set(consola)].join('\n'))
  ws?.close()
  edge.kill()
}
