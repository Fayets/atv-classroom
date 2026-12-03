import { Cabecera } from "@/components/juan/Cabecera";
import { Experiencia } from "@/components/juan/Experiencia";
import {
  Hero,
  Entregables,
  Preguntas,
  Final,
  Pie,
} from "@/components/juan/Secciones";

export default function Inicio() {
  return (
    <Experiencia>
      <a className="saltar" href="#contenido">
        Ir al contenido
      </a>
      <Cabecera />
      <main id="contenido">
        <Hero />
        <Entregables />
        <Preguntas />
        <Final />
      </main>
      <Pie />
    </Experiencia>
  );
}
