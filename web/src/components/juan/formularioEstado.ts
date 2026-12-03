"use client";

import { useSyncExternalStore } from "react";
import type { Segmento } from "@/contenido/embudo";
import { medir } from "./medir";

/* Estado único del formulario. Lo comparten el formulario de "Tu Roadmap" (en la página) y el del modal que abren las
   otras CTA: si la persona empieza en uno y sigue en el otro, encuentra las mismas respuestas, el mismo paso y el mismo
   resultado. Vive en memoria (una sola copia por pestaña) y guarda en la sesión del navegador solo las respuestas del
   negocio, nunca el contacto.
   - 10 pasos desde el 03/12 (pedido del dueño, para ver la hoja con más de 5 renglones): las 4 preguntas del negocio, 5
     preguntas de prueba (canal, equipo, precio, horas, prioridad; ver EMBUDO.pruebas) y el contacto.
   - Un solo envío a la vez para toda la página (no importa desde cuál de los dos se envíe).
   - El inicio y el abandono se miden una sola vez por visita. */

export type Respuestas = {
  negocio: string;
  rango: string;
  objetivo: string;
  freno: string;
  canal: string;
  equipo: string;
  precio: string;
  horas: string;
  prioridad: string;
  nombre: string;
  email: string;
  whatsapp: string;
  acepto: boolean;
};
export type Campo = keyof Respuestas;
export type Errores = Partial<Record<Campo, string>>;
export type Envio = "editando" | "enviando" | "ok" | "error";
export type Resultado = {
  segmento: Segmento;
  prueba: boolean;
  planUrl?: string;
  fecha: string;
};
export type EstadoFormulario = {
  r: Respuestas;
  paso: number;
  errores: Errores;
  estado: Envio;
  resultado: Resultado | null;
};

export const TOTAL = 10;
const CLAVE = "atv-plan-v1";
// lo que se guarda en la sesión: las respuestas del negocio (nunca nombre, email ni WhatsApp)
const DEL_NEGOCIO = [
  "negocio",
  "rango",
  "objetivo",
  "freno",
  "canal",
  "equipo",
  "precio",
  "horas",
  "prioridad",
] as const;
type DelNegocio = Pick<Respuestas, (typeof DEL_NEGOCIO)[number]>;
const delNegocio = (r: Respuestas): DelNegocio =>
  Object.fromEntries(DEL_NEGOCIO.map((k) => [k, r[k]])) as DelNegocio;
const INICIAL: EstadoFormulario = {
  r: {
    negocio: "",
    rango: "",
    objetivo: "",
    freno: "",
    canal: "",
    equipo: "",
    precio: "",
    horas: "",
    prioridad: "",
    nombre: "",
    email: "",
    whatsapp: "",
    acepto: false,
  },
  paso: 0,
  errores: {},
  estado: "editando",
  resultado: null,
};

let actual = INICIAL;
let restaurado = false;
let empezado = false;
let enviando = false;
const oyentes = new Set<() => void>();

const guardar = () => {
  if (!restaurado || actual.estado === "ok") return;
  try {
    sessionStorage.setItem(
      CLAVE,
      JSON.stringify({ r: delNegocio(actual.r), paso: actual.paso }),
    );
  } catch {
    /* sin almacenamiento */
  }
};

export const leer = () => actual;

export function actualizar(
  cambio:
    | Partial<EstadoFormulario>
    | ((e: EstadoFormulario) => Partial<EstadoFormulario>),
) {
  actual = {
    ...actual,
    ...(typeof cambio === "function" ? cambio(actual) : cambio),
  };
  guardar();
  oyentes.forEach((avisar) => avisar());
}

const suscribir = (avisar: () => void) => {
  oyentes.add(avisar);
  return () => {
    oyentes.delete(avisar);
  };
};
export const useFormulario = () =>
  useSyncExternalStore(suscribir, leer, () => INICIAL);

/* Se llama al montar cualquiera de los dos formularios (después de hidratar, para no romper el HTML del servidor).
   La primera vez recupera lo escrito en esta sesión y empieza a escuchar el abandono; después no hace nada. */
export function restaurar() {
  if (restaurado) return;
  restaurado = true;
  let g: { r?: Partial<Respuestas>; paso?: number } | null = null;
  try {
    g = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
  } catch {
    /* sin almacenamiento */
  }
  if (g?.r) {
    const guardado = delNegocio({ ...INICIAL.r, ...g.r });
    actualizar((e) => ({
      r: { ...e.r, ...guardado },
      paso: Math.max(0, Math.min(Number(g.paso) || 0, TOTAL - 1)),
    }));
  }
  // abandono: se fue con el formulario empezado y sin enviar
  addEventListener("pagehide", () => {
    if (empezado && !enviando)
      medir("form_abandono", { paso: actual.paso + 1 }, { unaVez: true });
  });
}

export function marcarInicio(ubicacion: string) {
  if (empezado) return;
  empezado = true;
  medir("form_inicio", { ubicacion }, { unaVez: true });
}

/* El candado del envío: true si este pedido puede salir (y queda tomado hasta liberarlo o terminar bien). */
export function tomarEnvio() {
  if (enviando) return false;
  enviando = true;
  return true;
}
export function liberarEnvio() {
  enviando = false;
}
export function olvidarSesion() {
  try {
    sessionStorage.removeItem(CLAVE);
  } catch {
    /* nada */
  }
}
