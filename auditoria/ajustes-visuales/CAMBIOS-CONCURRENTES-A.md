# Cambios concurrentes observados en A durante los ajustes

La línea de base de esta etapa se tomó el **03/12/2026 a las 04:16:52 UTC** en `integridad-a.json`: 314 archivos. No reemplaza el manifiesto histórico de la migración.

El control del **03/12/2026 a las 04:42:09 UTC** detectó 315 archivos y cinco diferencias:

| Ruta en `ATV-LANDING` | Observación | Última modificación UTC observada |
|---|---|---|
| `web/src/estilos/escenario.css` | SHA-256 distinto | 04:38:05 |
| `web/src/estilos/scroll-stack.css` | SHA-256 distinto | 04:31:58 |
| `web/src/viaje/control.ts` | SHA-256 distinto | 04:25:45 |
| `web/src/viaje/Paneles.tsx` | SHA-256 distinto | 04:34:05 |
| `web/public/img/llamada-clientes.webp` | Archivo nuevo | 04:33:54 |

Estos cambios se observaron durante el trabajo y no provienen de escrituras de esta tarea. Todos los destinos de edición, optimización, dependencias y compilación de esta tarea fueron rutas dentro de `ATV-LANDING 0`. No se revirtieron ni sincronizaron los cambios de A.

La miniatura creada aquí se llama **`ATV-LANDING 0/web/public/img/clientes-llamada.webp`**. Se generó leyendo el JPG indicado por Bruno en `ATV-LANDING/web/public/captura-llamadas/`; no se escribió en la carpeta de origen ni se creó `llamada-clientes.webp` en A.

La referencia `ATV-LANDING 01` mantiene sus **319 archivos sin diferencias** contra el manifiesto de esta etapa.

`npm run integridad:ajustes` termina con código 1 por las diferencias de A. Los manifiestos se conservan intactos para que el resultado sea comprobable. Ver [el control completo](verificacion-integridad.json).
