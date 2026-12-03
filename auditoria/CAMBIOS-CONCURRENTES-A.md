# Cambios concurrentes detectados en A al cierre

Fecha: 3 de diciembre de 2026, aproximadamente 01:07 de Argentina (04:07 UTC).

Todas las operaciones de escritura de esta tarea se dirigieron a `ATV-LANDING 0`. La auditoría inicial y los controles intermedios confirmaron 314 archivos de A sin diferencias. En un control posterior aparecieron dos cambios respecto del manifiesto inicial:

| Archivo en `ATV-LANDING` | Última escritura observada | Diferencia revisada |
|---|---|---|
| `web/src/estilos/escenario.css` | 01:05:17 Argentina / 04:05:17 UTC | Reglas para posición, visibilidad y animación secuencial de la píldora del proceso. |
| `web/src/viaje/Paneles.tsx` | 01:05:23 Argentina / 04:05:23 UTC | La píldora de escritorio pasó de debajo del cerebro a arriba del título; se agregó un comentario del pedido del 03/12. |

No se atribuye el cambio a una persona o aplicación específica. Es concurrente con este trabajo y no corresponde a una operación de escritura de esta tarea. No se restauró ni editó A.

Se revisó el contenido actual: la promesa, las cuatro cifras, las tres fuentes, las cuatro FAQ, portadas y cierre mantienen el contenido que usa B. `Formulario.tsx`, `embudo.ts`, los materiales y el resto de los archivos de A conservan los hashes iniciales. El ajuste visual de A no se trasladó a B: cada alternativa conserva su arquitectura visual.

El manifiesto inicial `integridad-a.json` se conserva sin reemplazar. `verificacion-integridad.json` informa las dos diferencias. La referencia `ATV-LANDING 01` mantiene 319 archivos con cero diferencias.

Por este motivo, el resultado correcto del control final es **A: dos diferencias concurrentes; referencia: cero diferencias**. No corresponde afirmar que todo A es idéntico al inicio ni marcar la comprobación de integridad inicial como si siguiera dando cero. `npm run integridad` devuelve código 1 mientras esas diferencias existan, para hacerlas visibles.

No afecta los resultados de build, tipos, lint, pruebas funcionales, accesibilidad o responsive de B. No se publicó ninguna alternativa.
