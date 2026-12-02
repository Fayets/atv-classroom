import type { IconoCapitulo } from "./estaciones";

/* Piezas chicas: flecha, la marca de Juan IA y los íconos del riel (trazo fino propio, 24×24, todos con la misma
   familia: un círculo de nodo y líneas de 1.5). */

export const Flecha = ({ abajo = false }: { abajo?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={abajo ? { transform: "rotate(90deg)" } : undefined}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

/* La marca de Juan IA: el ícono de la app (public/logo/juan-ia.svg). El tamaño lo da cada lugar con .marca-j */
export const MarcaJ = ({ clara = false }: { clara?: boolean }) => (
  <img className={`marca-j${clara ? " marca-j--clara" : ""}`} src="/logo/juan-ia.svg" alt="" aria-hidden="true" width={26} height={26} decoding="async" />
);

const TRAZOS: Record<IconoCapitulo, React.ReactNode> = {
  // un cerebro esquemático: dos lóbulos
  inicio: <><path d="M12 5.5c-1.4-1.5-4.6-1.2-5.2 1-2 .3-2.6 2.6-1.4 3.9-1.2 1.4-.4 3.7 1.4 3.9.3 2.3 3.4 3 5.2 1.4" /><path d="M12 5.5c1.4-1.5 4.6-1.2 5.2 1 2 .3 2.6 2.6 1.4 3.9 1.2 1.4.4 3.7-1.4 3.9-.3 2.3-3.4 3-5.2 1.4" /><path d="M12 5.5v10.2M12 15.7V19" /></>,
  // documentos en abanico
  entregables: <><path d="M7 5.5h7l3 3v10H7z" /><path d="M14 5.5v3h3" /><path d="M9.5 12h5M9.5 14.5h5M9.5 17h3" /><path d="M5 8v12.5h9" /></>,
  // un globo de diálogo con un signo de pregunta
  preguntas: <><path d="M4.5 6.5h15v9h-8l-4 3.5v-3.5h-3z" /><path d="M10.2 9.4a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.3" /><circle cx="12" cy="13.9" r="0.5" fill="currentColor" /></>,
  // un camino con dos hitos: el Roadmap
  plan: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16" /></>,
};

export const Icono = ({ nombre }: { nombre: IconoCapitulo }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TRAZOS[nombre]}</svg>
);
