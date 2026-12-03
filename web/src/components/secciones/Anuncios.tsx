import { Capitulo, FxRotulo } from "@/components/ui/Capitulo";
import { Mano } from "@/components/ui/piezas";
import { Entra } from "@/components/movimiento/Entra";
import { Campana } from "@/components/demos/Campana";
import { Fatiga } from "@/components/demos/Fatiga";

const BIBLIOTECA = [
  { t: "\"Dejá de perseguir clientes\"", s: "Video · 34 s", p: 1, d: "147", a: "Clase gratis", top: true },
  { t: "\"Lo que nadie te dice de vender por DM\"", s: "Estático", p: 0.42, d: "61", a: "Formulario" },
  { t: "\"3 errores al armar tu oferta\"", s: "Carrusel", p: 0.1, d: "9", a: "Perfil" },
];
const FORMATOS = ["Video con guion", "UGC", "Estático nativo", "Notas de Apple", "Titular de noticia", "Captura de chat", "Post de Facebook", "Jingle", "Claymation", "Lego", "Historia animada", "Foto fija", "Estático 3D", "Calentamiento de audiencia", "Ganchos", "Copy largo", "Estrategia creativa"];

/* 04 ANUNCIOS. Control: la campaña se prende con tu mano (y tu sello), la fatiga se lee con sellos de ganador y
   quemado, la competencia se lee por días prendidos y los formatos llenan la página. */
export function Anuncios() {
  return (
    <section className="seccion anuncios" id="anuncios" aria-labelledby="anuncios-titulo">
      <div className="env">
        <Capitulo
          num="04"
          id="anuncios-titulo"
          izq={<><b>04</b> · Anuncios</>}
          der="Meta Ads"
          lineas={["Anuncios totalmente controlados.", <em key="e">No sale un peso sin tu OK.</em>]}
          lead="Tu trafficker arma la campaña, mira qué anuncio se quemó antes de que te cueste y lee lo que le funciona a tu competencia. Vos decidís cuándo se prende."
        />

        {/* 16 Campañas */}
        <article className="fx dos al-reves" data-fx="16">
          <div className="fx-tx">
            <FxRotulo area="Anuncios" nombre="Campañas" />
            <h3 className="d3" data-r="sube">Campañas armadas en minutos.</h3>
            <p className="texto" data-r="sube">Tu trafficker arma la estructura y te maneja la campaña. No sale un peso hasta que vos la prendés.</p>
            <Mano>la arma el equipo. <span className="rojo">la prendés vos.</span></Mano>
          </div>
          <div data-r="sube">
            <Campana />
          </div>
        </article>

        {/* 17 Fatiga */}
        <article className="fx" data-fx="17">
          <div className="fx-tx fx-ancho">
            <FxRotulo area="Anuncios" nombre="Fatiga de anuncios" />
            <h3 className="d3" data-r="sube">Sabés qué anuncio está quemado antes de que te cueste.</h3>
            <p className="texto" data-r="sube">Revisa la frecuencia de cada anuncio y te dice cuál está quemado, cuál hay que renovar y cuál está sano. Primero lo urgente.</p>
          </div>
          <div data-r="aparece"><Fatiga /></div>
        </article>

        {/* 18 Biblioteca + 19 Creativos */}
        <div className="duo">
          <article className="fx-panel" data-fx="18" data-r="sube">
            <div className="fx-tx">
              <FxRotulo area="Anuncios" nombre="Biblioteca de Meta" />
              <h3 className="d3">Mirás qué le funciona a tu competencia.</h3>
              <p className="texto">Lee los anuncios activos de cualquier marca en la Biblioteca de Meta: qué dicen, cuántos días llevan prendidos y a dónde mandan. El que lleva meses activo es el que le vende.</p>
            </div>
            <Entra className="bibl">
              <div className="bibl-fila cab rotulo"><span>Anuncio activo</span><span>Días prendido</span><span>A dónde manda</span></div>
              {BIBLIOTECA.map((b, i) => (
                <div className={`bibl-fila ${b.top ? "top" : ""}`} key={b.t} style={{ "--i": i } as React.CSSProperties}>
                  <div><b>{b.t}</b><small>{b.s}</small></div>
                  <div className="dias"><i style={{ "--p": b.p } as React.CSSProperties} /><b>{b.d}</b></div>
                  <span>{b.a}</span>
                </div>
              ))}
              <p className="bibl-nota"><em>147 días prendido.</em> Nadie paga cinco meses por un anuncio que no vende.</p>
            </Entra>
          </article>
          <article className="fx-panel" data-fx="19" data-r="sube">
            <div className="fx-tx">
              <FxRotulo area="Anuncios" nombre="Creativos" />
              <h3 className="d3">Creativos que se frenan en el feed.</h3>
              <p className="texto">Guiones de anuncios en video, UGC, estáticos nativos y más de 15 formatos más. No vas a dejar de hacer anuncios: vas a hacerlos mejor.</p>
            </div>
            <Entra className="formatos">
              {FORMATOS.map((f, i) => <span key={f} style={{ "--i": i } as React.CSSProperties}>{f}</span>)}
              <span className="total" style={{ "--i": FORMATOS.length } as React.CSSProperties}>19 formatos en total</span>
            </Entra>
            <span className="rotulo">Algunos de los formatos que escribe tu equipo</span>
          </article>
        </div>
      </div>
    </section>
  );
}
