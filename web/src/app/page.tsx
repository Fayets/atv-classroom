import { Cabecera } from "@/componentes/Cabecera";
import { Hero } from "@/componentes/Hero";
import { Demo } from "@/componentes/Demo";
import { SeccionFormulario } from "@/componentes/SeccionFormulario";
import { Entregables } from "@/componentes/Entregables";
import { Fuentes } from "@/componentes/Fuentes";
import { SeccionIceberg } from "@/iceberg/SeccionIceberg";
import { Valor } from "@/componentes/Valor";
import { Resenas } from "@/componentes/Resenas";
import { Preguntas } from "@/componentes/Preguntas";
import { Cierre } from "@/componentes/Cierre";
import { Comportamiento } from "@/componentes/Comportamiento";

/* LANDING 03 · Juan IA. Página normal con scroll natural (sin escenas fijas ni scroll secuestrado).
   Orden: hero → demo → formulario temprano → entregables → fuentes → iceberg 3D → valor → reseñas → preguntas → cierre. */
export default function Inicio() {
  return (
    <>
      <Cabecera />
      <main id="contenido">
        {/* la página va por encima; el cierre queda detrás y aparece al final (ver Cierre.tsx) */}
        <div className="frente">
          <Hero />
          <Demo />
          <SeccionFormulario />
          <Entregables />
          <Fuentes />
          <SeccionIceberg />
          <Valor />
          <Resenas />
          <Preguntas />
        </div>
        <Cierre />
      </main>
      <Comportamiento />
    </>
  );
}
