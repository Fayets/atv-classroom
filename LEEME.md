# Juan IA · Alternativa B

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

`npm test` usa Chrome instalado y un servidor de pruebas separado en 5197; las solicitudes a 5198 se interceptan con respuestas de prueba. Para el caso sin endpoint y el caso sin JavaScript, mantené abierto el servidor 5195 sin endpoint, con `npm run dev` o con el export y `npm start`. No usa ni modifica los servidores de A o de la referencia.

La revisión visual usa 5195. Las capturas antes de adaptar ya se conservaron; no hace falta volver a ejecutar `capturar-antes.mjs`.

La actualización visual y la miniatura de clientes tienen **35 pruebas** y evidencias propias en `auditoria/ajustes-visuales/`. `qa:ajustes` revisa los tamaños solicitados sobre 5195. `integridad:ajustes` compara con la línea de base de esta etapa; el código 1 actual corresponde a cambios concurrentes de A registrados en [la auditoría de ajustes](auditoria/ajustes-visuales/CAMBIOS-CONCURRENTES-A.md). Para repetir la medición del export sin sobrescribir el informe inicial, servirlo en 5200 y ejecutar `node scripts/medir-produccion.mjs --etapa ajustes-visuales`.

La última revisión de cinta con tres secuencias en movimiento, glass rojo y referentes guarda sus pruebas y capturas en `auditoria/cinta-glass-referentes/`. Para capturar esos tres elementos sobre el export actual de 5195: `node scripts/capturar-cinta-referentes.mjs`.

## Envío y configuración

Sin `NEXT_PUBLIC_PLAN_ENDPOINT` el formulario permite presentar el recorrido, avisa que no envía y no registra una conversión real. No hay un backend ni píxeles configurados.

Para conectar un servicio futuro, configurá esa variable en el entorno del build y usá el contrato de `web/src/contenido/embudo.ts`. La URL es pública en el JavaScript: nunca pongas credenciales ahí. Verificá CORS, entrega real, seguimiento y textos de confirmación antes de publicar. No reutilices endpoints de otro producto.

## Continuidad y respaldo

- [Contexto técnico y comercial](CONTEXTO.md).
- [Comparación visual y funcional](COMPARATIVA-LANDINGS.md).
- [Resultados de pruebas](auditoria/pruebas/resultado.json).
- [Capturas](auditoria/capturas/).
- Tags Git: `respaldo/destino-vacio-2026-12-03` y `respaldo/diseno-referencia-2026-12-03`.
- Checkpoint previo a los ajustes: `respaldo/antes-ajustes-visuales-2026-12-03`.

Las muestras son ilustrativas. No se publicó la landing ni se enviaron leads a sistemas reales.
