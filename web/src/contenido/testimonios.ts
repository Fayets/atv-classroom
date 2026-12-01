/* Testimonios y casos. VACÍO A PROPÓSITO: en el proyecto no hay testimonios reales verificados (con autorización de la
   persona). Mientras la lista esté vacía, el capítulo 07 no muestra el bloque de testimonios ni la frase que lo
   presenta: nunca se publican ejemplos inventados.
   Para sumar uno: completar todos los campos con datos reales y autorizados. `origen` distingue si el resultado es de
   la consultoría de ATV (histórico) o de alguien que usa Juan IA: se muestra en la tarjeta y no se mezclan. */

export type Testimonio = {
  nombre: string;
  negocio: string; // qué vende / nicho
  origen: "consultoria-atv" | "juan-ia";
  problema: string; // con qué llegó
  trabajo: string; // qué se hizo
  resultado: string; // resultado verificado, con período
  cita: string; // sus palabras, textuales
  foto?: string; // /img/... con autorización
  video?: string; // URL de YouTube o archivo propio
};

export const TESTIMONIOS: Testimonio[] = [];
