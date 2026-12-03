/* Las partículas del cerebro, ya calculadas en public/cerebro/forma.bin (npm run cerebro). Bajarlas cuesta ~57 KB
   comprimidos y nada de trabajo del procesador; si el archivo no llega, se calculan acá con el mismo algoritmo. */
export type DatosCerebro = {
  n: number;
  forma: Float32Array;
  region: Float32Array;
  capa: Float32Array;
  semilla: Float32Array;
};

export async function cargarCerebro(n: number): Promise<DatosCerebro> {
  try {
    const res = await fetch("/cerebro/forma.bin");
    if (!res.ok) throw new Error(String(res.status));
    const buf = await res.arrayBuffer();
    const total = buf.byteLength / 7;
    if (!Number.isInteger(total)) throw new Error("formato");
    const cant = Math.min(n, total);
    const pos = new Int16Array(buf, 0, total * 3);
    const info = new Uint8Array(buf, total * 6, total);
    const forma = new Float32Array(cant * 3),
      region = new Float32Array(cant),
      capa = new Float32Array(cant),
      semilla = new Float32Array(cant);
    for (let i = 0; i < cant; i++) {
      forma[i * 3] = pos[i * 3] / 12000;
      forma[i * 3 + 1] = pos[i * 3 + 1] / 12000;
      forma[i * 3 + 2] = pos[i * 3 + 2] / 12000;
      region[i] = info[i] & 3;
      capa[i] = (info[i] >> 2) & 1;
      semilla[i] = ((i * 2654435761) % 1000) / 1000;
    }
    return { n: cant, forma, region, capa, semilla };
  } catch {
    const { generarCerebro } = await import("./cerebro");
    const g = generarCerebro(n, 0);
    return {
      n: g.n,
      forma: g.forma,
      region: g.region,
      capa: g.capa,
      semilla: g.semilla,
    };
  }
}
