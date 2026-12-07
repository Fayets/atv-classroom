/* El controlador ÚNICO del iceberg: lo usan los rótulos, los marcadores, los conectores, la escena 3D y el SVG de
   respaldo. Nadie más decide qué capa está activa.
   - Recorrido automático: cada `intervalo` ms pasa a la capa siguiente, solo mientras la sección se ve y la pestaña
     está visible.
   - Elegir a mano (clic o toque) activa esa capa y pausa el recorrido `pausaManual` ms; después sigue solo.
   - `pausado` = la persona apretó "Pausar recorrido": no avanza hasta que lo reanude. */

export type EstadoIceberg = { activa: number; auto: boolean; pausado: boolean; vuelta: number };
type Oyente = (e: EstadoIceberg) => void;

// 07/12: el dueño lo sentía lento (antes 4,6 s por capa y 9 s después de elegir a mano)
export const TIEMPOS = { intervalo: 2800, pausaManual: 6000 };

export class ControladorIceberg {
  private estado: EstadoIceberg = { activa: 0, auto: true, pausado: false, vuelta: 0 };
  private oyentes = new Set<Oyente>();
  private reloj = 0;
  private visible = false;
  private hastaManual = 0;

  constructor(private total: number, private tiempos = TIEMPOS) {}

  leer = () => this.estado;
  suscribir = (f: Oyente) => { this.oyentes.add(f); return () => { this.oyentes.delete(f); }; };

  private emitir(cambios: Partial<EstadoIceberg>) {
    this.estado = { ...this.estado, ...cambios };
    this.oyentes.forEach((f) => f(this.estado));
  }

  elegir(i: number, manual = true) {
    const activa = ((i % this.total) + this.total) % this.total;
    if (manual) this.hastaManual = performance.now() + this.tiempos.pausaManual;
    this.emitir({ activa, vuelta: this.estado.vuelta + (activa === 0 && !manual ? 1 : 0) });
    this.programar();
  }

  pausar(p: boolean) { this.emitir({ pausado: p }); this.programar(); }
  setVisible(v: boolean) { if (this.visible === v) return; this.visible = v; this.programar(); }

  private programar() {
    clearTimeout(this.reloj);
    if (!this.visible || this.estado.pausado || !this.estado.auto) return;
    const espera = Math.max(this.tiempos.intervalo, this.hastaManual - performance.now());
    this.reloj = window.setTimeout(() => {
      if (document.hidden) { this.programar(); return; }
      this.elegir(this.estado.activa + 1, false);
    }, espera);
  }

  destruir() { clearTimeout(this.reloj); this.oyentes.clear(); }
}
