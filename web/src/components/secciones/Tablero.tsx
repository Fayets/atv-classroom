import { Titular, Rotulo } from "@/components/ui/piezas";
import { TableroVivo } from "@/components/demos/TableroVivo";

/* TABLERO. Antes de los capítulos, la promesa en una imagen: abrís la compu y el trabajo ya está hecho. */
export function Tablero() {
  return (
    <section className="seccion tablero-sec" id="tablero" aria-labelledby="tablero-titulo">
      <div className="env">
        <div className="tablero-cab">
          <Rotulo><b>Así se ve</b> · El Tablero · tu equipo, hoy</Rotulo>
          <Titular id="tablero-titulo" className="d2" lineas={["Abrís la compu.", <em key="e">El trabajo ya está hecho.</em>]} />
          <p className="lead" data-r="sube">En una pantalla ves qué espera tu OK, qué está en curso y qué se entregó hoy. Le pedís algo a tu equipo con tus palabras y cada agente toma lo suyo.</p>
        </div>
        <TableroVivo />
      </div>
    </section>
  );
}
