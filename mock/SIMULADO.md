# Qué es real y qué es simulado en la demo (mock)

Todo vive en `mock/.guardado.json`. Nada sale de esta computadora. `POST /mock/reiniciar` vuelve a cero.

- **Guarda**: el cambio queda y se ve en la app, como lo haría el servidor.
- **Simula**: en la app real habla con un servicio de afuera; acá se finge el resultado.
- **No probado**: solo existe en la app real (Electron) o no se llegó a probar.

| Acción | En la demo |
|---|---|
| Onboarding propio y de un cliente (pasos, objetivo, material, equipo) | Guarda |
| La cuenta hacia atrás del objetivo | Cálculo propio del mock (la real la hace el servidor) |
| Crear, abrir y borrar carpetas de clientes; negocio, redes, sumar equipo | Guarda. Los agentes del cliente son copias |
| "Leer su perfil" y "Leer su voz" | Simula (datos inventados, 3,5 s) |
| Conectar apps (Composio), Instagram, Classroom | Simula: la página de autorizar conecta al toque |
| Claves (Composio, Zernio, Vercel, proveedores, propias, Jeremy, equipo) | Guarda solo la máscara; no se validan contra nadie |
| Servidores MCP y "Tu software" | Guarda; no se conecta a ninguna dirección |
| Licencias (propia y de equipo) | Simula: vale cualquier `LEV-XXXX-XXXX`. `GET /mock/licencia?estado=falta\|vencida\|aviso\|ok` muestra cada pantalla |
| Pedir lectura a Jeremy | Simula (4 s) |
| Chrome de los agentes, navegador y computer use (permisos por agente) | Guarda el permiso; no se abre ningún Chrome ni se maneja la compu |
| Teléfono (red privada y QR) | Simula: la dirección del QR no existe |
| Cuenta de Claude (entrar, salir, reiniciar agentes) | Simula |
| Links de agenda y cobro, CRM, workflows | Guarda |
| Importar el paquete del equipo | No: responde que en la demo no se importa |
| Pedidos a agentes, aprobaciones, tickets, automatizaciones, Juan IA, ventas | Simula al equipo (`equipo.mjs`, `general.mjs`, `comercial.mjs`) |
| Classroom: consultas, chats, mandar, Juan IA armando, modos del piloto | Guarda (`st.classroom`, `classroom.mjs`). El cliente contesta solo a los 7 s; si pregunta algo, entra como consulta nueva |
| Juan IA pensando (pasos de a uno, plan para aprobar, frenar) | Simula (`equipo.mjs`): pregunta simple sin pasos; del negocio, "leer SOP" y "revisar números"; si pide un plan, además lo arma y lo deja en la Bandeja |
| Máquina de trabajo (Roadmap) | No guarda nada propio: dibuja lo mismo que el resto de la app |
| Navegador lateral (`#dock`) y botones de ventana en Mac | No probado: necesita Electron |

## A confirmar con ATV
- La forma de las respuestas de estas rutas se dedujo de lo que lee `ui/`; el servidor real puede diferir.
- Classroom: la caja de escribir manda con `POST /classroom/respuesta/:cliente/mandar` aunque no haya respuesta armada.
  Falta confirmar que el servidor real lo acepte así. `ultimo` y `sin_leer` en `/classroom/clientes` son opcionales: sin
  ellos, la lista muestra grupo y coach como antes.
- "Links guardados" y "software conectado" avisan solo con una notificación del sistema cuando la ventana **no**
  está en primer plano: con la app a la vista no se ve ninguna confirmación (así venía la interfaz).
