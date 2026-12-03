/* NÚMEROS. Un renglón de libro contable: la cifra grande manda, las demás la acompañan, separadas por hilos finos.
   Las cifras cuentan hasta su valor al entrar (Coreografia, data-contar). */
const CIFRAS = [
  { n: 200, pre: "+", suf: "k", t: "dólares por mes. El negocio que escalé con estos mismos procesos.", grande: true },
  { n: 225, pre: "+", suf: "", t: "negocios de distintos nichos donde ya funcionó el método." },
  { n: 17, pre: "", suf: "", t: "agentes en 15 puestos y 4 áreas. Y los que quieras crear." },
  { n: 100, pre: "+", suf: "", t: "herramientas que tu equipo sabe usar desde el primer día." },
  { fijo: "24/7", t: "trabajan aunque vos no estés. Con 12 rutinas que corren solas.", rojo: true },
];

export function Numeros() {
  return (
    <section className="numeros" aria-label="Números de ATV Leverage">
      <div className="env">
        <dl className="libro">
          {CIFRAS.map((c, i) => (
            <div key={i} className={`asiento ${c.grande ? "grande" : ""} ${c.rojo ? "rojo" : ""}`} data-r="sube">
              <dt className="vh">{c.fijo ?? `${c.pre}${c.n}${c.suf}`}</dt>
              <dd className="cifra" aria-hidden="true">
                {c.fijo ? c.fijo : <span data-contar={c.n} data-pre={c.pre} data-suf={c.suf}>{`${c.pre}${c.n}${c.suf}`}</span>}
              </dd>
              <dd className="desc">{c.t}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
