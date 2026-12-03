"use client";

import { useSyncExternalStore, type ReactElement } from "react";
import ScrollStack, { ScrollStackItem } from "./ScrollStack";

/* La mesa de la escena 02. En el celular parado (pedido del dueño, 02/12) las portadas se apilan al scrollear
   (ScrollStack), la pila queda centrada en su lugar y la invitación va fija abajo, fuera de la pila. En PC, en el modo
   lectura, sin JS o con movimiento reducido queda la mesa de siempre (el servidor también arma esa, así nada depende de
   que cargue el JS). */
const CONSULTA = "(max-aspect-ratio: 85/100) and (prefers-reduced-motion: no-preference)";
const suscribir = (aviso: () => void) => {
  const m = matchMedia(CONSULTA);
  m.addEventListener("change", aviso);
  return () => m.removeEventListener("change", aviso);
};
const enPila = () => matchMedia(CONSULTA).matches && document.documentElement.classList.contains("inmersivo");

export function MesaEntregables({ portadas, pie }: { portadas: ReactElement[]; pie: ReactElement }) {
  const pila = useSyncExternalStore(suscribir, enPila, () => false);
  if (!pila) return <div className="mesa" data-libre="">{portadas}{pie}</div>;
  return (
    <div className="mesa mesa--pila">
      <ScrollStack
        className="pila"
        raiz={{ "data-libre": "" }}
        itemDistance={12}
        itemStackDistance={14}
        stackPosition="centro"
        itemScale={0.04}
        baseScale={0.84}
        dimAmount={0.28}
        holdDistance={12}
        smoothScroll={false}
      >
        {portadas.map((p) => <ScrollStackItem key={p.key}>{p}</ScrollStackItem>)}
      </ScrollStack>
      {pie}
    </div>
  );
}
