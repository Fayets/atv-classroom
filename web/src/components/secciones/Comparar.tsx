import { Titular } from "@/components/ui/piezas";

const FILAS: [string, string, string, string, string][] = [
  ["Cuándo arranca", "El día de la instalación", "Semanas entre buscar y capacitar", "Semanas de onboarding", "Meses de prueba y error"],
  ["Horario", "Todo el día, todos los días", "El suyo", "Según contrato", "Lo que dejes armado"],
  ["Qué cubre", "Investigación, contenido, video, diseño, anuncios, landings, DMs y clientes", "Lo que sabe cada uno", "Lo que entra en el alcance", "Lo que logres conectar"],
  ["Aprende tu estilo", "Cada corrección queda guardada, cliente por cliente", "Hasta que se va", "Depende de quién te toque", "No aprende"],
  ["Califica leads", "Sí, con IA y tus criterios", "A mano", "Depende", "Con reglas fijas"],
  ["Sabe qué pieza vendió", "Cada contacto con la pieza que lo trajo", "No", "Un informe por mes", "Si lo armás vos"],
  ["Cómo ves el trabajo", "Cada acción registrada y aprobada por vos", "Lo que te cuentan", "Un informe por mes", "Lo que mires vos"],
  ["Método", "El de ATV, actualizado", "El suyo", "El de la agencia", "El que armes"],
];

/* COMPARAR. La columna de ATV Leverage se levanta del resto, como la hoja que elegís de la pila. */
export function Comparar() {
  return (
    <section className="seccion comparar" id="comparar" aria-labelledby="comparar-titulo">
      <div className="env">
        <div className="comparar-cab">
          <span className="rotulo"><b>Comparar</b> · Lo que hoy resolvés con cinco proveedores</span>
          <Titular id="comparar-titulo" className="d2" lineas={["Otro editor. Otro setter. Otra agencia.", <em key="e">O un equipo que hace todo.</em>]} />
        </div>
        <p className="cmp-pista rotulo" aria-hidden="true">Deslizá para comparar →</p>
        <div className="cmp-caja" data-r="aparece" tabIndex={0} aria-label="Tabla comparativa (se desliza de costado)">
          <table className="cmp">
            <thead>
              <tr><th scope="col"><span className="vh">Qué se compara</span></th><th scope="col" className="us"><small>Un solo equipo</small>ATV Leverage</th><th scope="col">Editor + setter freelance</th><th scope="col">Agencia</th><th scope="col">ManyChat + herramientas sueltas</th></tr>
            </thead>
            <tbody>
              {FILAS.map(([q, a, b, c, d]) => (
                <tr key={q}><th scope="row">{q}</th><td className="us"><span className="ck" aria-hidden="true">✓</span>{a}</td><td>{b}</td><td>{c}</td><td>{d}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
