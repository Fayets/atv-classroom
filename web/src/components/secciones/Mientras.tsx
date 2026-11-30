import { Titular } from "@/components/ui/piezas";

const COSTOS = [
  ["01", "Un anuncio quemado sigue gastando.", "Nadie miró la frecuencia. Te enterás cuando ya te costó."],
  ["02", "Un lead calificado se enfría en tu bandeja.", "Estaba entre 40 mensajes. Lo viste tres días después."],
  ["03", "Otro video sale distinto.", "Otro editor, otro criterio. Tu marca cambia en cada pieza."],
  ["04", "Publicás sin saber qué vende.", "Mirás los likes. La pieza que trajo al que compró no la conocés."],
  ["05", "Tu competencia pauta lo que funciona.", "Su anuncio lleva meses prendido. Vos todavía no lo viste."],
  ["06", "Y todo sigue pasando por vos.", "Cada hora que editás, respondés o diseñás es una hora que no vendés."],
];

/* MIENTRAS LO PENSÁS. De noche otra vez, pero sin piloto: las seis semanas sin equipo se apilan una sobre otra
   mientras bajás (cada hoja queda pegada un poco más abajo que la anterior). Solo CSS: funciona igual en el celular. */
export function Mientras() {
  return (
    <section className="seccion oscura mientras" id="mientras" aria-labelledby="mientras-titulo">
      <div className="env mientras-grilla">
        <div className="mientras-cab">
          <span className="rotulo"><b>Mientras lo pensás</b> · Lo que pasa cada semana sin equipo</span>
          <Titular id="mientras-titulo" className="d2" lineas={["No entrar también", "tiene un costo.", <em key="e">Lo pagás todas las semanas.</em>]} />
        </div>
        <ol className="pila">
          {COSTOS.map(([n, b, p], i) => (
            <li key={n} className={i === 5 ? "ultima" : ""} style={{ "--i": i } as React.CSSProperties}>
              <span className="pila-n">{n}</span>
              <div><b>{b}</b><p>{p}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
