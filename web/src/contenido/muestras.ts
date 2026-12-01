/* Muestras de entregables y de la demostración de Juan IA.
   SON EJEMPLOS ILUSTRATIVOS escritos para esta página (un negocio de servicios que vende por llamada): muestran la
   forma y el nivel de detalle de lo que entrega Juan IA, no son resultados reales de un cliente. En la interfaz se
   identifican como "Muestra" en la cabecera de cada documento. */

export type Seccion = { rotulo: string; lineas: string[] };
export type Documento = { titulo: string; para: string; secciones: Seccion[]; historias?: { tipo: string; texto: string }[]; metricas?: [string, string, boolean?][] };

/* ---------- Capítulo 04: entregables (copy aprobado en nombre y descripción) ---------- */
export const ENTREGABLES: { id: string; nombre: string; descripcion: string; doc: Documento }[] = [
  {
    id: "contenido",
    nombre: "Contenido",
    descripcion: "Guiones de Reels, secuencias de historias y estrategias para atraer potenciales clientes.",
    doc: {
      titulo: "Guion de Reel · «Es caro»",
      para: "Atraer a quien ya tiene la objeción del precio",
      secciones: [
        { rotulo: "Gancho · 0 a 3 s", lineas: ["«Si te dicen que es caro, el problema casi nunca es el precio.»"] },
        { rotulo: "Desarrollo", lineas: ["1. Lo que la persona compara: tu precio contra lo que cree que va a lograr.", "2. Por qué bajar el precio no arregla eso: baja el valor percibido.", "3. Lo que sí cambia la respuesta: mostrar el resultado antes de decir el número."] },
        { rotulo: "Cierre", lineas: ["«Comentá VALOR y te paso las tres preguntas que hago antes de dar el precio.»"] },
      ],
      historias: [
        { tipo: "Encuesta", texto: "¿Te dijeron «es caro» esta semana?" },
        { tipo: "Contexto", texto: "Lo que en realidad están comparando" },
        { tipo: "Caso", texto: "Mismo precio, otra forma de presentarlo" },
        { tipo: "Llamado", texto: "Respondé VALOR y te mando las preguntas" },
      ],
    },
  },
  {
    id: "ventas",
    nombre: "Ventas",
    descripcion: "Scripts de setting, respuestas a objeciones, seguimiento y estrategias de cierre.",
    doc: {
      titulo: "Script de setting · Primer contacto",
      para: "Calificar antes de ofrecer la llamada",
      secciones: [
        { rotulo: "Apertura", lineas: ["«Vi que respondiste la historia de ayer. ¿Qué te hizo escribir justo ahora?»"] },
        { rotulo: "Calificación", lineas: ["«¿Qué vendés hoy y más o menos cuánto estás facturando por mes?»", "«Si en 90 días esto estuviera resuelto, ¿qué cambiaría en tu negocio?»", "«¿Qué probaste hasta ahora y por qué creés que no funcionó?»"] },
        { rotulo: "Objeción · «Lo voy a pensar»", lineas: ["«Perfecto. Para pensarlo bien, ¿qué es lo que todavía no te cierra: el momento, la inversión o si va a funcionar en tu caso?»"] },
        { rotulo: "Seguimiento · día 2", lineas: ["«Te dejo el caso que te comenté. Fijate el paso 2: es justo donde estabas trabado.»"] },
      ],
    },
  },
  {
    id: "publicidad",
    nombre: "Publicidad",
    descripcion: "Ángulos de venta, conceptos creativos y guiones para tus próximos anuncios.",
    doc: {
      titulo: "Concepto de anuncio · Tres ángulos",
      para: "Probar en paralelo y quedarse con el que rinda",
      secciones: [
        { rotulo: "Ángulo 1 · El costo de no cambiar", lineas: ["«Cada mes que tu agenda depende de vos, tu techo es tu tiempo.»"] },
        { rotulo: "Ángulo 2 · El mecanismo", lineas: ["«No necesitás más seguidores: necesitás que los que ya te escriben lleguen a la llamada.»"] },
        { rotulo: "Ángulo 3 · La prueba", lineas: ["«El mismo proceso que usamos en nuestro negocio, aplicado al tuyo.»"] },
        { rotulo: "Guion · 20 s", lineas: ["0–3 s · Pregunta directa a cámara.", "3–14 s · Antes y después del proceso, en tres pasos.", "14–20 s · Llamado a pedir el diagnóstico."] },
      ],
    },
  },
  {
    id: "oferta",
    nombre: "Oferta",
    descripcion: "Recomendaciones para mejorar tu propuesta, posicionamiento y comunicación.",
    doc: {
      titulo: "Revisión de oferta",
      para: "Que se entienda qué se compra y por qué ahora",
      secciones: [
        { rotulo: "Lo que hoy se entiende", lineas: ["«Sesiones de acompañamiento»: describe el formato, no el resultado."] },
        { rotulo: "Propuesta", lineas: ["Nombrar el resultado concreto y en cuánto tiempo se trabaja.", "Separar lo que hace la persona de lo que hace tu equipo.", "Mostrar el proceso en tres etapas antes del precio."] },
        { rotulo: "Comunicación", lineas: ["Una frase para la bio, una para los anuncios y una para la llamada, que digan lo mismo."] },
      ],
    },
  },
  {
    id: "crecimiento",
    nombre: "Crecimiento",
    descripcion: "Análisis de tus números, identificación del cuello de botella y un plan de acción priorizado.",
    doc: {
      titulo: "Diagnóstico de números · Último mes",
      para: "Encontrar dónde se corta el embudo",
      metricas: [["Conversaciones", "120"], ["Llamadas", "18"], ["Asistieron", "11"], ["Cierres", "2", true]],
      secciones: [
        { rotulo: "Cuello de botella", lineas: ["De 18 llamadas agendadas solo 11 se presentan, y de esas cierran 2: el problema no es la demanda, es lo que pasa entre agendar y cerrar."] },
        { rotulo: "Plan priorizado", lineas: ["Semana 1 · Confirmación y recordatorios de la llamada.", "Semana 2 · Guion de llamada con preguntas de calificación.", "Semana 3 · Seguimiento para quienes dijeron «lo pienso»."] },
      ],
    },
  },
];

/* ---------- Capítulo 05: demostración de Juan IA ---------- */
export type Caso = {
  id: string;
  problema: string; // lo que elige la persona
  vos: string; // cómo lo cuenta
  juan: string; // la primera lectura de Juan IA
  estrategia: string[];
  entregables: { nombre: string; muestra: string[] }[];
};

export const CASOS: Caso[] = [
  {
    id: "lo-van-a-pensar",
    problema: "Me dicen que lo van a pensar",
    vos: "Tengo conversaciones con potenciales clientes, pero cuando les presento mi oferta me dicen que lo van a pensar.",
    juan: "Antes de generar más demanda, trabajemos en cómo estás convirtiendo las conversaciones que ya tenés.",
    estrategia: ["Calificar antes de ofrecer: que a la llamada llegue quien puede y quiere.", "Tratar la objeción en la conversación, no después.", "Un seguimiento con contenido, no con «¿y, lo pensaste?»."],
    entregables: [
      { nombre: "Script de calificación comercial", muestra: ["«¿Qué vendés hoy y cuánto estás facturando por mes?»", "«Si esto estuviera resuelto en 90 días, ¿qué cambiaría?»", "«¿Qué probaste y por qué creés que no funcionó?»"] },
      { nombre: "Respuestas a las principales objeciones", muestra: ["«Lo voy a pensar» → «¿Qué te falta para decidir: el momento, la inversión o si funciona en tu caso?»", "«Es caro» → «¿Caro comparado con qué resultado?»"] },
      { nombre: "Secuencia de seguimiento", muestra: ["Día 1 · Resumen de lo que hablaron y el próximo paso.", "Día 3 · Un caso parecido al suyo.", "Día 6 · Pregunta abierta para cerrar o liberar."] },
      { nombre: "Plan para mejorar tu proceso de ventas", muestra: ["1. Filtro de calificación en el primer mensaje.", "2. Guion de llamada con las tres objeciones más comunes.", "3. Seguimiento de 6 días con contenido."] },
    ],
  },
  {
    id: "clientes",
    problema: "No consigo suficientes clientes",
    vos: "Publico, pero me escriben pocas personas y casi ninguna termina comprando.",
    juan: "Antes de publicar más, revisemos qué está atrayendo tu contenido y qué le pedís a quien te escribe.",
    estrategia: ["Contenido que muestre el problema que resolvés, no solo lo que sabés.", "Un llamado claro en cada pieza para empezar la conversación.", "Una primera respuesta que califique y lleve a la llamada."],
    entregables: [
      { nombre: "Calendario de contenido de 2 semanas", muestra: ["Lunes · Reel: el error más común de tu cliente.", "Miércoles · Historias: caso real en 4 pantallas.", "Viernes · Reel: cómo es trabajar con vos."] },
      { nombre: "Guiones de Reels", muestra: ["Gancho: «Si te escriben pocos, no es el algoritmo.»", "Cierre: «Comentá CLIENTES y te paso el paso a paso.»"] },
      { nombre: "Mensaje de primera respuesta", muestra: ["«Gracias por escribir. Para ayudarte bien: ¿qué vendés y qué te gustaría que cambie este mes?»"] },
    ],
  },
  {
    id: "contenido",
    problema: "No sé qué contenido publicar",
    vos: "Cada semana me siento a pensar qué subir y termino publicando lo primero que se me ocurre.",
    juan: "El contenido sale más fácil cuando cada pieza tiene un trabajo: atraer, generar confianza o vender. Ordenemos eso primero.",
    estrategia: ["Tres pilares a partir de lo que vendés.", "Una semana tipo, para no empezar de cero cada lunes.", "Ideas sacadas de las preguntas reales de tus clientes."],
    entregables: [
      { nombre: "Tus tres pilares de contenido", muestra: ["Problema · lo que le pasa a tu cliente antes de conocerte.", "Proceso · cómo trabajás y por qué funciona.", "Prueba · casos y resultados."] },
      { nombre: "Secuencia de historias", muestra: ["1 · Encuesta para abrir la conversación.", "2 · El problema en una frase.", "3 · Un caso.", "4 · Llamado a responder."] },
      { nombre: "10 ideas de Reels", muestra: ["«Lo que nadie te dice de…»", "«Tres señales de que…»", "«Así trabajamos un caso de…»"] },
    ],
  },
  {
    id: "anuncios",
    problema: "Mis anuncios dejaron de funcionar",
    vos: "Los anuncios que me andaban bien ahora me traen contactos más caros y de peor calidad.",
    juan: "Cuando un anuncio se cansa, rara vez el problema es el presupuesto. Probemos ángulos nuevos y revisemos a dónde llega la gente.",
    estrategia: ["Renovar el ángulo, no solo la imagen.", "Medir costo por conversación que califica, no por contacto.", "Alinear el anuncio con lo primero que ve la persona al llegar."],
    entregables: [
      { nombre: "Tres ángulos de venta nuevos", muestra: ["El costo de no cambiar.", "El mecanismo.", "La prueba."] },
      { nombre: "Guiones de anuncios", muestra: ["0–3 s · Pregunta directa.", "3–14 s · Antes y después.", "14–20 s · Llamado."] },
      { nombre: "Criterio para cortar o escalar", muestra: ["Escalar: costo por conversación calificada estable 3 días.", "Cortar: frecuencia alta y caída sostenida de respuestas."] },
    ],
  },
];
