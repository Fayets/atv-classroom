/* Reseñas reales de usuarios de la beta de Juan IA (capturas de WhatsApp, sin editar el texto).
   Las copias públicas tienen tapados los teléfonos (herramientas/redactar-resenas.mjs); las fotos de perfil se ven.
   Permiso de uso de cada persona: confirmado por el dueño el 08/12 (ver MATERIALES-PENDIENTES.md).
   El orden es la prioridad: la primera es la más concreta (qué hizo con Juan IA). El muro reparte las columnas solo. */

export type Resena = { id: string; nombre: string; alt: string; ancho: number; alto: number };

export const RESENAS: Resena[] = [
  { id: "carlos-semana", nombre: "Carlos Berrios", ancho: 1600, alto: 994, alt: "Mensaje de Carlos Berrios: «le saqué bastante provecho a Juan AI», le ayudó a pulir los guiones de reels, la estructura de las secuencias de historias y el proceso de setting, y cuenta que tiene una llamada con una lead para el nuevo precio de $700." },
  { id: "laura", nombre: "Laura", ancho: 1320, alto: 1397, alt: "Mensaje de Laura: «Ya probando la IA, muy buena, felicidades y gracias por darnos acceso», con una sugerencia para cargar varios tickets." },
  { id: "reels-sop", nombre: "", ancho: 1079, alto: 1362, alt: "Chat: «La he usado para ayudarme a pulir la estructura/guiones de los reels y videos de YouTube de mi creadora. Pulir el proceso de setting y crear un sop de eso», y «Realmente si se le da buen contexto y se le hacen buenas preguntas te da buenas respuestas»." },
  { id: "vincent-nick", nombre: "Vincent y Nick Xanderz", ancho: 814, alto: 382, alt: "Mensajes de Vincent: «Muy top la IA, la use ahora para ajustar 3 script de vsl chat para mi cliente, y lo hizo genial», y de Nick Xanderz: «yo revise una call con JuanAI y me dio puntos muy buenos esta una locura»." },
  { id: "evergreen", nombre: "", ancho: 1600, alto: 690, alt: "Mensaje a Franco: «Estoy usando JuanAI para mejorar los procesos evergreen que estoy montando y me está ayudando mucho. Es una locura lo bien que habéis conseguido que parezca como si te escribiera el propio Juan», con tres sugerencias." },
  { id: "carlos", nombre: "Carlos Berrios", ancho: 1320, alto: 1425, alt: "Chat con Carlos Berrios: «Igual estoy avanzando bastante con Juan AI. De verdad que es una locura de herramienta»." },
  { id: "criterio", nombre: "", ancho: 1079, alto: 644, alt: "Chat: «muy buena la experiencia bro, me ayudó muchísimo y se nota que tiene criterio, qué es lo que valoro en una IA»." },
  { id: "ana", nombre: "Ana Scheffer", ancho: 1262, alto: 826, alt: "Mensaje de Ana Scheffer: «Me pareció espectacular! Me dio muy buenos consejos para retomar mis campañas», con una consulta sobre los números, y las respuestas del equipo." },
  { id: "historias", nombre: "", ancho: 1080, alto: 538, alt: "Chat: «Juan IA muy bueno! le pedí feedback de mis historias con la estructura de un video de Youtube. Es una herramienta muy buena porque te ayuda a afinar detalles que aveces no ves»." },
  { id: "fascinante", nombre: "", ancho: 1080, alto: 419, alt: "Chat: «Fascinante la herramienta amigo, le ando exprimiendo todos los días y te juro que es lo mejor que he encontrado en mucho tiempo»." },
  { id: "lorena", nombre: "Lorena Sánchez", ancho: 1320, alto: 936, alt: "Mensaje de Lorena Sánchez: «Holaa!! Estoy probando la IA y está increíble!», con una sugerencia para sumar más de un negocio, y la respuesta del equipo: «Tomado, ya implementando»." },
  { id: "sops", nombre: "", ancho: 1322, alto: 222, alt: "Chat: «por el momento lo veo bien, le pido sops y los entrega como juan»." },
  { id: "diez", nombre: "", ancho: 537, alt: "Chat: una sugerencia para poder editar los mensajes y «Pero de ahí por lo menos para mi está 1000000/10».", alto: 161 },
];

/* Testimonios en video (los 4 que mandó el dueño el 08/12): llamadas grabadas con subtítulos. El original es vertical
   con mucho negro; se recortó a la franja de la llamada con los subtítulos (480 × 400) y se pasó a MP4 liviano.
   Orden: los que cuentan un uso concreto primero; el de cámara apagada al final. */
export type Video = { id: string; duracion: string };
export const VIDEOS: Video[] = [
  { id: "testimonio-2", duracion: "0:33" },
  { id: "testimonio-4", duracion: "0:47" },
  { id: "testimonio-1", duracion: "0:26" },
  { id: "testimonio-3", duracion: "0:15" },
];
