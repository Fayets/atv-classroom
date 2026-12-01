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
  // una idea suelta → un documento hecho
  diferencia: <><circle cx="6" cy="12" r="2" /><path d="M8.5 12h3.5" /><path d="M14 6.5h4.5l1.5 1.5V17.5H14z" /><path d="M15.5 10.5h3M15.5 13h3M15.5 15.2h2" /></>,
  // tres fuentes que convergen
  conocimiento: <><circle cx="5" cy="6" r="1.6" /><circle cx="19" cy="6" r="1.6" /><circle cx="12" cy="20" r="1.6" /><circle cx="12" cy="11.5" r="2.6" /><path d="M6.3 7l3.6 2.8M17.7 7l-3.6 2.8M12 18.4v-4.3" /></>,
  // documentos en abanico
  entregables: <><path d="M7 5.5h7l3 3v10H7z" /><path d="M14 5.5v3h3" /><path d="M9.5 12h5M9.5 14.5h5M9.5 17h3" /><path d="M5 8v12.5h9" /></>,
  // la conversación con Juan
  juan: <><path d="M4.5 6.5h15v9h-8l-4 3.5v-3.5h-3z" /><path d="M13 9v3.2a1.6 1.6 0 0 1-3.2 0" /></>,
  // la red: un centro y cuatro áreas
  leverage: <><circle cx="12" cy="12" r="2.4" /><circle cx="5" cy="5.5" r="1.6" /><circle cx="19" cy="5.5" r="1.6" /><circle cx="5" cy="18.5" r="1.6" /><circle cx="19" cy="18.5" r="1.6" /><path d="M6.2 6.7l3.9 3.6M17.8 6.7l-3.9 3.6M6.2 17.3l3.9-3.6M17.8 17.3l-3.9-3.6" /></>,
  // barras que suben
  resultados: <><path d="M4.5 19.5h15" /><path d="M7 19.5v-4M11 19.5v-7M15 19.5v-9.5M19 19.5V6" /><path d="M5.5 12.5l4.5-4 3.5 2.5 5-5.5" /></>,
  // un punto de partida y un camino
  plan: <><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="3.5" /><circle cx="12" cy="12" r="0.6" fill="currentColor" /></>,
};

export const Icono = ({ nombre }: { nombre: IconoCapitulo }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TRAZOS[nombre]}</svg>
);
