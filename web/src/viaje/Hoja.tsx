import type { Documento } from "@/contenido/muestras";
import { MarcaJ } from "./piezas";

/* Un entregable de Juan IA: la hoja de cuaderno de la app (margen rojo, renglones de 26 px). Lleva "Muestra" en la
   cabecera: es un ejemplo escrito para la página, no el trabajo de un cliente. */
export function Hoja({ doc, id }: { doc: Documento; id?: string }) {
  // "Concepto de anuncio · Tres ángulos": en pantallas angostas, la segunda parte va en su renglón (sin el punto medio)
  const [titulo, bajada] = doc.titulo.split(" · ");
  return (
    <article className="hoja" aria-labelledby={id}>
      <header className="hoja-cab">
        <span className="hoja-marca"><MarcaJ /> Juan IA</span>
        <span className="hoja-muestra">Muestra</span>
      </header>
      <h3 id={id} className="hoja-titulo">{titulo}{bajada && <span className="hoja-titulo-b"><span className="hoja-titulo-sep"> · </span>{bajada}</span>}</h3>
      <p className="hoja-para">{doc.para}</p>
      {doc.metricas && (
        <ol className="hoja-metricas" aria-label="Embudo del último mes">
          {doc.metricas.map(([nombre, valor, alerta]) => (
            <li key={nombre} className={alerta ? "alerta" : undefined} style={{ ["--v" as string]: Number(valor) / Number(doc.metricas![0][1]) }}>
              <span>{nombre}</span><b>{valor}</b><i aria-hidden="true" />
            </li>
          ))}
        </ol>
      )}
      {doc.secciones.map((s) => (
        <section key={s.rotulo} className="hoja-sec">
          <h4>{s.rotulo}</h4>
          {s.lineas.map((l) => <p key={l}>{l}</p>)}
        </section>
      ))}
      {doc.historias && (
        <section className="hoja-sec">
          <h4>Secuencia de historias</h4>
          <ol className="historias">
            {doc.historias.map((h, i) => (
              <li key={h.tipo}>
                <span className="historia-n">{i + 1}/{doc.historias!.length}</span>
                <span className="historia-tipo">{h.tipo}</span>
                <span className="historia-tx">{h.texto}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
