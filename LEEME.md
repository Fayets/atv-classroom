# Juan IA · Alternativa B

Esta versión vive en la rama [`landing-02`](https://github.com/Fayets/atv-classroom/tree/landing-02). La otra landing se mantiene en [`landing-01`](https://github.com/Fayets/atv-classroom/tree/landing-01) del mismo repositorio.

Versión independiente en `ATV-LANDING 0`. La oferta viene del estado vigente de `ATV-LANDING`; la dirección visual viene de `ATV-LANDING 01`, ubicación aclarada por Bruno. Ninguna escritura de esta tarea se dirigió a los orígenes. El control final detectó dos cambios concurrentes en A, documentados en [la auditoría](auditoria/CAMBIOS-CONCURRENTES-A.md).

## Abrir y trabajar

Desde PowerShell:

```powershell
cd 'C:\Users\Bruno\Desktop\ATV-LANDING 0\web'
npm ci
npm run dev
```

Abrí **http://localhost:5195**. El puerto es distinto de A (5191) y de la referencia activa (5193).

## Revisar el export final

```powershell
npm run build
npm start
```

Detené antes el servidor de desarrollo si ocupa 5195. `npm start` sirve `web/out` localmente, con compresión y sin descargar otro servidor. No publica nada.

## Comprobaciones

```powershell
npm run typecheck
npm run lint
npm test
npm run qa:visual
npm run qa:ajustes
npm run integridad
npm run integridad:ajustes
```

`npm test` usa Edge headless sin audio (`--mute-audio`, con WebGL por software) y un servidor de pruebas separado en 5197; las solicitudes a 5198 se interceptan con respuestas de prueba. Para el caso sin endpoint y el caso sin JavaScript, mantené abierto el servidor 5195 sin endpoint, con `npm run dev` o con el export y `npm start`. No usa ni modifica los servidores de A o de la referencia.

La revisión visual usa 5195. Las capturas antes de adaptar ya se conservaron; no hace falta volver a ejecutar `capturar-antes.mjs`.

La actualización visual y la miniatura de clientes tienen **35 pruebas** y evidencias propias en `auditoria/ajustes-visuales/`. `qa:ajustes` revisa los tamaños solicitados sobre 5195. `integridad:ajustes` compara con la línea de base de esta etapa; el código 1 actual corresponde a cambios concurrentes de A registrados en [la auditoría de ajustes](auditoria/ajustes-visuales/CAMBIOS-CONCURRENTES-A.md). Para repetir la medición del export sin sobrescribir el informe inicial, servirlo en 5200 y ejecutar `node scripts/medir-produccion.mjs --etapa ajustes-visuales`.

La última revisión de cinta con tres secuencias en movimiento, glass rojo y referentes guarda sus pruebas y capturas en `auditoria/cinta-glass-referentes/`. Para capturar esos tres elementos sobre el export actual de 5195: `node scripts/capturar-cinta-referentes.mjs`.

## Rediseño completo (03/12/2026)

El rediseño visual (cerebro en WebGL, cinta, entregables en capas, FAQ, Tu Roadmap, panel del conocimiento y logo de Juan IA en el nav y el pie) está explicado en [CONTEXTO.md](CONTEXTO.md). Comandos nuevos, desde `web/`:

```powershell
npm run cerebro
```

```powershell
node scripts/capturar-rediseno.mjs --etapa despues
```

```powershell
node scripts/medir-vitals.mjs --etapa despues
```

```powershell
node scripts/vistazo.mjs --sel "#tu-roadmap" --tam 1440x900,390x844
```

- `npm run cerebro` vuelve a generar la forma del cerebro (`public/cerebro/forma.bin`) y su lámina de respaldo (`public/img/cerebro-papel.svg`). Solo hace falta si se cambia la geometría o la cámara.
- `capturar-rediseno.mjs` saca capturas de página completa y por sección en todos los tamaños sobre 5195 (Edge headless, sin audio) y las guarda en `auditoria/rediseno-completo/capturas/<etapa>/`.
- `medir-vitals.mjs` mide FCP, LCP, CLS, TBT e INP aproximado en PC y en un celular simulado (CPU ×4, red lenta) y guarda `auditoria/rediseno-completo/vitals-<etapa>.json`.
- `vistazo.mjs` es una captura rápida de una sección para iterar; guarda fuera del repo, en `D:\Landings - Copy\ATV\.pruebas-tmp-landing0\ver\`.

## Envío y configuración

Sin `NEXT_PUBLIC_PLAN_ENDPOINT` el formulario se ve completo y llega a la confirmación, pero **no envía nada**: no muestra carteles de prueba (regla del dueño), avisa en la consola y registra `form_envio_prueba`, nunca `form_envio_ok`. No hay un backend ni píxeles configurados. No publicar así.

Para conectar un servicio futuro, configurá esa variable en el entorno del build y usá el contrato de `web/src/contenido/embudo.ts`. La URL es pública en el JavaScript: nunca pongas credenciales ahí. Verificá CORS, entrega real, seguimiento y textos de confirmación antes de publicar. No reutilices endpoints de otro producto.

## Continuidad y respaldo

- [Contexto técnico y comercial](CONTEXTO.md).
- [Comparación visual y funcional](COMPARATIVA-LANDINGS.md).
- [Resultados de pruebas](auditoria/pruebas/resultado.json).
- [Capturas](auditoria/capturas/).
- Tags Git: `respaldo/destino-vacio-2026-12-03` y `respaldo/diseno-referencia-2026-12-03`.
- Checkpoint previo a los ajustes: `respaldo/antes-ajustes-visuales-2026-12-03`.
- Antes del rediseño completo: `respaldo/antes-rediseno-completo-2026-12-03`.

Las muestras son ilustrativas. No se publicó la landing ni se enviaron leads a sistemas reales.
