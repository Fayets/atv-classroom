import { LanzamientoProvider } from "@/components/movimiento/Lanzamiento";
import { Coreografia } from "@/components/movimiento/Coreografia";
import { calcularEtapa } from "@/contenido/lanzamiento";
import { Cabecera } from "@/components/secciones/Cabecera";
import { Hero } from "@/components/secciones/Hero";
import { Numeros } from "@/components/secciones/Numeros";
import { Tablero } from "@/components/secciones/Tablero";
import { Equipo } from "@/components/secciones/Equipo";
import { Contenido } from "@/components/secciones/Contenido";
import { Produccion } from "@/components/secciones/Produccion";
import { Anuncios } from "@/components/secciones/Anuncios";
import { Ventas } from "@/components/secciones/Ventas";
import { Todo } from "@/components/secciones/Todo";
import { Comparar } from "@/components/secciones/Comparar";
import { Mientras } from "@/components/secciones/Mientras";
import { Instalacion } from "@/components/secciones/Instalacion";
import { Preguntas } from "@/components/secciones/Preguntas";
import { Final } from "@/components/secciones/Final";
import { Pie, Visto } from "@/components/secciones/Pie";

export default function Inicio() {
  return (
    <LanzamientoProvider inicial={calcularEtapa()}>
      <a className="saltar" href="#final">Ir a reservar mi lugar</a>
      <Cabecera />
      <main id="inicio">
        <Hero />
        <Numeros />
        <Tablero />
        <Equipo />
        <Contenido />
        <Produccion />
        <Anuncios />
        <Ventas />
        <Todo />
        <Comparar />
        <Mientras />
        <Instalacion />
        <Preguntas />
        <Final />
      </main>
      <Pie />
      <Visto />
      <Coreografia />
    </LanzamientoProvider>
  );
}
