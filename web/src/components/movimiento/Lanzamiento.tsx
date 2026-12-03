"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { calcularEtapa, textosDeEtapa, LANZ, type Etapa, type TextosEtapa } from "@/contenido/lanzamiento";
import { useCliente } from "./useCliente";

/* La etapa del lanzamiento la decide el navegador (depende de la hora del que mira). El servidor manda la que
   correspondía al exportar; si al abrir cambió, se corrige sola. */
type Valor = { etapa: Etapa; tx: TextosEtapa; cuenta: string };
const Ctx = createContext<Valor | null>(null);

function cuentaRegresiva() {
  let d = Math.max(0, new Date(LANZ.FECHA).getTime() - Date.now()) / 1000;
  const dd = Math.floor(d / 86400); d -= dd * 86400;
  const hh = Math.floor(d / 3600); d -= hh * 3600;
  const mm = Math.floor(d / 60); const ss = Math.floor(d - mm * 60);
  const p = (n: number) => String(n).padStart(2, "0");
  return dd > 0 ? `${dd}d ${p(hh)}h ${p(mm)}m` : `${p(hh)}:${p(mm)}:${p(ss)}`;
}

export function LanzamientoProvider({ inicial, children }: { inicial: Etapa; children: ReactNode }) {
  const etapa = useCliente(() => calcularEtapa(), inicial);
  const [cuenta, setCuenta] = useState("—");
  useEffect(() => {
    if (etapa !== "pre") return;
    const tic = () => setCuenta(cuentaRegresiva());
    const primero = setTimeout(tic, 0);
    const t = setInterval(tic, 1000);
    return () => { clearTimeout(primero); clearInterval(t); };
  }, [etapa]);
  return <Ctx.Provider value={{ etapa, tx: textosDeEtapa(etapa), cuenta }}>{children}</Ctx.Provider>;
}

export function useLanzamiento() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLanzamiento fuera de LanzamientoProvider");
  return v;
}
