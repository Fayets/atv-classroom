import { chromium, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
const navegador = await chromium.launch({ channel: "chrome", headless: true });
try {
  const pagina = await navegador.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  await pagina.goto("http://localhost:5195");
  const secuencia = [];
  await expect
    .poll(
      async () => {
        const cifra = await pagina
          .locator(".gira-pista > span")
          .evaluateAll((elementos) => {
            const ventana = document
              .querySelector(".gira-ventana")
              .getBoundingClientRect();
            return elementos.find((e) => {
              const r = e.getBoundingClientRect();
              return (
                r.top >= ventana.top - 0.5 && r.bottom <= ventana.bottom + 0.5
              );
            })?.textContent;
          });
        if (cifra && secuencia[secuencia.length - 1] !== cifra)
          secuencia.push(cifra);
        return new Set(secuencia).size;
      },
      { timeout: 20000, intervals: [250, 500] },
    )
    .toBe(4);
  expect(secuencia.slice(0, 4)).toEqual([
    "10k USD",
    "50k USD",
    "100k USD",
    "250k USD",
  ]);
  await writeFile(
    new URL("../../auditoria/animacion-cifras.json", import.meta.url),
    JSON.stringify(
      {
        fecha: new Date().toISOString(),
        secuencia,
        metodo:
          "Observación de un ciclo real, sin adelantar la animación ni modificar la página.",
      },
      null,
      2,
    ) + "\n",
  );
  console.log(`Secuencia visible comprobada: ${secuencia.join(" → ")}.`);
} finally {
  await navegador.close();
}
