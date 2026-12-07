/* Reseñas reales de usuarios de la beta de Juan IA (capturas de WhatsApp, sin editar el texto).
   Las copias públicas tienen tapados los teléfonos y las fotos de perfil (herramientas/redactar-resenas.mjs).
   Falta la autorización de uso comercial de cada persona: ver MATERIALES-PENDIENTES.md. */

export type Resena = { id: string; nombre: string; alt: string; ancho: number; alto: number };

export const RESENAS: Resena[] = [
  { id: "laura", nombre: "Laura", ancho: 1320, alto: 1397, alt: "Mensaje de Laura: «Ya probando la IA, muy buena, felicidades y gracias por darnos acceso», con una sugerencia para cargar varios tickets." },
  { id: "vincent-nick", nombre: "Vincent y Nick Xanderz", ancho: 814, alto: 382, alt: "Mensajes de Vincent: «Muy top la IA, la use ahora para ajustar 3 script de vsl chat para mi cliente, y lo hizo genial», y de Nick Xanderz: «yo revise una call con JuanAI y me dio puntos muy buenos esta una locura»." },
  { id: "carlos", nombre: "Carlos Berrios", ancho: 1320, alto: 1425, alt: "Chat con Carlos Berrios: «Igual estoy avanzando bastante con Juan AI. De verdad que es una locura de herramienta»." },
  { id: "lorena", nombre: "Lorena Sánchez", ancho: 1320, alto: 936, alt: "Mensaje de Lorena Sánchez: «Holaa!! Estoy probando la IA y está increíble!», con una sugerencia para sumar más de un negocio, y la respuesta del equipo: «Tomado, ya implementando»." },
  { id: "ana", nombre: "Ana Scheffer", ancho: 1262, alto: 826, alt: "Mensaje de Ana Scheffer: «Me pareció espectacular! Me dio muy buenos consejos para retomar mis campañas», con una consulta sobre los números, y las respuestas del equipo." },
];
