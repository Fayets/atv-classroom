import type { CSSProperties } from "react";
import { CASOS, CIRCUITO as C, FLUJO, PANTALLA_ROADMAP, PILARES, REFERENTES } from "@/contenido/copy";
import { RENGLONES } from "@/contenido/formulario";

/* 02 · Arriba de la pantalla del Roadmap: el circuito entero (pedido del dueño, 08/12; reemplaza la tira
   "Tu negocio → Juan IA → Roadmap + entregables").
   - Tu negocio es la información: los renglones del formulario (salen de formulario.ts).
   - Juan IA la procesa: el cerebro del centro, alimentado desde arriba por lo que compré, lo que hice y lo que di
     (cifras de PILARES, con caras).
   - El Roadmap con los entregables es lo que cambia tu negocio: los hitos de la pantalla de abajo y tres entregables.
   Misma forma en PC y en el celular (en el celular las tarjetas se achican y quedan solo los dibujos).
   Movimiento (solo con JS, con la clase .anima de Comportamiento y sin "reducir movimiento"): lo de arriba fluye
   todo el tiempo hacia el cerebro, y una luz va del negocio al cerebro, el cerebro late y la luz sigue hasta el
   Roadmap, que se enciende. Quieto, se ve el estado final. */

const v = (o: Record<string, string | number>) => o as CSSProperties;
const pilar = (id: string) => PILARES.find((p) => p.id === id)!;

function Caras({ id }: { id: string }) {
  const fila = (lista: readonly { nombre: string; foto: string }[]) => <span className="ct-caras">{lista.map((r) => <img key={r.foto} src={r.foto} alt="" title={r.nombre || undefined} width="22" height="22" loading="lazy" />)}</span>;
  if (id === "conocimiento") return fila(REFERENTES);
  if (id === "experiencia") return <span className="ct-caras"><img src="/img/juan-avatar-176.webp" alt="Juan" width="22" height="22" loading="lazy" /></span>;
  // lo que di: los casos de éxito cuando estén (la foto del equipo no va, pedido del 08/12)
  return CASOS.length ? fila(CASOS.slice(0, 6)) : null;
}

const Tilde = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>;

export function Circuito() {
  const datos = RENGLONES.slice(0, -1); // sin "Te lo enviamos a": es el contacto, no información del negocio
  return (
    <div className="ct revelar" data-anima aria-label="Cómo funciona">
      {/* lo que alimenta a Juan IA */}
      <div className="ct-arriba">
        <p className="ct-alimento">{C.alimento}</p>
        <ul className="ct-fuentes">
          {C.fuentes.map((f, i) => {
            const p = pilar(f.id);
            return (
              <li key={f.id} className="ct-fuente" style={v({ "--i": i })}>
                <span className="ct-verbo">{f.verbo}</span>
                <b className="ct-cifra num">{p.cifra}<small>{p.moneda}</small></b>
                <span className="ct-detalle">{f.detalle}</span>
                <Caras id={f.id} />
              </li>
            );
          })}
        </ul>
        <svg className="ct-venas" viewBox="0 0 540 64" aria-hidden="true">
          {["M90 0C90 38 270 26 270 64", "M270 0V64", "M450 0C450 38 270 26 270 64"].map((d, i) => (
            <g key={d}><path className="ct-vena" d={d} /><path className="ct-flujo" d={d} style={v({ "--i": i })} /></g>
          ))}
        </svg>
      </div>

      <div className="ct-fila">
        {/* 1 · Tu negocio: la información */}
        <div className="ct-caja ct-negocio">
          <p className="ct-cab"><span className="ct-n">1</span>{FLUJO[0]}</p>
          <ul className="ct-datos" aria-label="Lo que contás de tu negocio">
            {datos.map((d, i) => <li key={d} style={v({ "--w": `${46 + ((i * 23) % 40)}%`, "--i": i })}><span>{d}</span><i aria-hidden="true" /></li>)}
          </ul>
          <p className="ct-que">{C.pasos[0]}</p>
        </div>

        <span className="ct-cable ct-cable--1" aria-hidden="true"><i /></span>

        {/* 2 · Juan IA: la procesa */}
        <div className="ct-cerebro">
          <span className="ct-nucleo">
            <span className="ct-orbita" aria-hidden="true" />
            <img src="/logo/juan-ia.svg" alt="" width="64" height="64" />
          </span>
          <p className="ct-cerebro-tx"><span className="ct-n">2</span><span className="ct-cerebro-col"><span className="ct-cab">{FLUJO[1]}</span><span className="ct-que">{C.pasos[1]}</span></span></p>
        </div>

        <span className="ct-cable ct-cable--2" aria-hidden="true"><i /></span>

        {/* 3 · Roadmap + entregables: lo que cambia tu negocio */}
        <div className="ct-caja ct-salida">
          <p className="ct-cab"><span className="ct-n">3</span>{FLUJO[2]}</p>
          <span className="ct-hitos" aria-hidden="true">
            {PANTALLA_ROADMAP.hitos.map((h) => <i key={h.titulo} className={h.estado} />)}
          </span>
          <ul className="ct-entregas">
            {C.entregables.map((e, i) => <li key={e} style={v({ "--i": i })}><span className="ct-tic"><Tilde /></span><span className="ct-entrega">{e}</span></li>)}
          </ul>
          <p className="ct-que">{C.pasos[2]}</p>
        </div>
      </div>
    </div>
  );
}
