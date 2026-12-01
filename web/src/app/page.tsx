import { Experiencia } from "@/viaje/Experiencia";
import { Paneles } from "@/viaje/Paneles";

/* Juan IA · universo inmersivo. La pantalla es la experiencia: las estaciones (HTML del servidor, legibles sin
   WebGL y sin JS) viven todas en el mismo escenario y la Experiencia las muestra según el progreso del viaje. */
export default function Pagina() {
  return (
    <Experiencia>
      <Paneles />
    </Experiencia>
  );
}
