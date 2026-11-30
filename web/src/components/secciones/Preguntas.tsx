import { Titular } from "@/components/ui/piezas";

const FAQ = [
  ["¿Los agentes publican o gastan sin preguntarme?", "No. Todo lo que gasta plata, publica o le escribe a alguien llega a tu Bandeja y espera tu OK. Las campañas se arman en pausa y no sale un peso hasta que vos las prendés. Si activás el piloto automático, vos elegís hasta dónde avanza el equipo solo."],
  ["¿Sirve si manejo varios clientes?", "Sí. Cada cliente tiene su propio equipo y su propia memoria: su estilo, su tono, lo que le gusta y lo que no. Si manejás 10 clientes, tenés 10 equipos que ya saben cómo trabaja cada uno. Nada se cruza entre ellos."],
  ["¿Tengo que publicar todos los días para que funcione?", "No. Mi marca hoy genera demanda con 3 reels y 1 video de YouTube por mes. El equipo te arma el calendario para empujar tu oferta: no necesitás publicar más, necesitás publicar lo correcto."],
  ["¿Tengo que saber de IA o escribir prompts?", "No. Le pedís las cosas con tus palabras, como a una persona de tu equipo. Cada agente ya sabe cómo se hace su trabajo porque aprendió de quien lo hace en ATV."],
  ["¿Reemplaza a ManyChat?", "Para las automatizaciones de Instagram, sí. Le decís a tu equipo qué querés que pase cuando alguien comenta una palabra en tu historia o tu reel y te la arma completa, lista para prender. Además la IA lee la respuesta y califica a la persona."],
  ["¿Qué pasa con lo que le corrijo al equipo?", "Queda guardado. Lo que le corregís a un agente, lo recuerda para siempre y lo aplica la próxima vez sin que se lo repitas."],
  ["¿Qué pasa si no entro en esta tanda?", "Pasás a la lista de espera de la tanda siguiente, en el orden en que te anotaste. Lo instalamos con cada persona, por eso entran pocos por vez."],
];

/* PREGUNTAS. El titular queda fijo; las siete respuestas cortas, a la derecha, como renglones que se abren. Se abre
   una por vez: todas comparten el mismo `name`, y el navegador cierra la abierta al abrir otra (acordeón nativo). */
export function Preguntas() {
  return (
    <section className="seccion preguntas" id="preguntas" aria-labelledby="faq-titulo">
      <div className="env faq-grilla">
        <div className="faq-fijo">
          <span className="rotulo"><b>Preguntas</b> · Siete respuestas cortas</span>
          <Titular id="faq-titulo" className="d2" lineas={["Lo que querés saber", <em key="e">antes de reservar.</em>]} />
        </div>
        <div className="faq" data-r="aparece">
          {FAQ.map(([q, a], i) => (
            <details key={q} name="faq">
              <summary><span className="faq-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span><span className="faq-q">{q}</span><span className="faq-mas" aria-hidden="true" /></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
