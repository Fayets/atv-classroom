"use client";

import { useSyncExternalStore } from "react";

/* ¿Pidió menos movimiento? En el servidor (y antes de hidratar) se asume que no: el HTML sale igual para todos. */
const consultaReducir = () => (typeof window === "undefined" ? null : matchMedia("(prefers-reduced-motion: reduce)"));
export function useReducido() {
  return useSyncExternalStore(
    (avisar) => { const m = consultaReducir(); m?.addEventListener("change", avisar); return () => m?.removeEventListener("change", avisar); },
    () => Boolean(consultaReducir()?.matches),
    () => false,
  );
}

/* Un valor que solo existe en el navegador (la fecha de hoy, la etapa según la hora local). En el servidor vale
   `servidor`. `leer` tiene que devolver un valor estable (string, número) para no repintar de más. */
const nada = () => () => {};
export function useCliente<T extends string | number | boolean>(leer: () => T, servidor: T) {
  return useSyncExternalStore(nada, leer, () => servidor);
}
