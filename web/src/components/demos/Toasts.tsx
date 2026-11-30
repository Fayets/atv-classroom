"use client";

import { useEffect, useRef, useState } from "react";
import { useReducido } from "@/components/movimiento/useCliente";

/* Notificaciones en vivo (las de la landing anterior): van entrando de a una mientras la caja está a la vista. */
export const AVISOS = [
  { ic: "✉", t: "Nuevo chat · respondió MARKETING", s: "Historia de hoy · hace 4 s" },
  { ic: "✓", t: "Calificado · factura 4k por mes", s: "La IA le mandó el link de agenda", r: true },
  { ic: "◷", t: "Agendó · jueves 19 h", s: "El setter ya tiene el resumen" },
  { ic: "✉", t: "Nuevo chat · respondió CLASE", s: "Reel del lunes · hace 9 s" },
  { ic: "↻", t: "Seguimiento enviado", s: "No respondió en 3 días · caso real" },
];

type Aviso = (typeof AVISOS)[number] & { k: number; fase: "in" | "out" | "" };

export function Toasts({ inicio = 0, cada = 3400, max = 1, className = "" }: { inicio?: number; cada?: number; max?: number; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const reducido = useReducido();
  const [listaAnim, setLista] = useState<Aviso[]>([]);
  const lista: Aviso[] = reducido ? [{ ...AVISOS[inicio % AVISOS.length], k: 0, fase: "in" }] : listaAnim;
  useEffect(() => {
    if (reducido) return;
    let i = inicio, k = 0, timer: ReturnType<typeof setInterval> | null = null;
    const empujar = () => {
      const nuevo: Aviso = { ...AVISOS[i++ % AVISOS.length], k: k++, fase: "" };
      setLista((l) => [...l.map((a, n) => (n < l.length - max + 1 ? { ...a, fase: "out" as const } : a)), nuevo].slice(-(max + 1)));
      requestAnimationFrame(() => requestAnimationFrame(() => setLista((l) => l.map((a) => (a.k === nuevo.k ? { ...a, fase: "in" } : a)))));
      setTimeout(() => setLista((l) => l.filter((a) => a.fase !== "out")), 600);
    };
    const o = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer) { empujar(); timer = setInterval(empujar, cada); }
      else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    });
    if (caja.current) o.observe(caja.current);
    return () => { o.disconnect(); if (timer) clearInterval(timer); };
  }, [inicio, cada, max, reducido]);
  return (
    <div className={`toasts ${className}`} ref={caja} aria-hidden="true">
      {lista.map((a) => (
        <div key={a.k} className={`toast ${a.fase}`}>
          <span className={`ic ${a.r ? "r" : ""}`}>{a.ic}</span>
          <span><b>{a.t}</b><small>{a.s}</small></span>
        </div>
      ))}
    </div>
  );
}
