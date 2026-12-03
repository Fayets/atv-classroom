import { test, expect } from "@playwright/test";

/* La hoja del Roadmap muestra de a 5 renglones (pedido del dueño, 03/12): con 10 preguntas son 2 hojas. Al frente va la
   hoja de la pregunta actual; las flechas de abajo dejan mirar la otra sin cambiar de pregunta. En el celular la hoja
   no se muestra (la pregunta va primero). */
test("la hoja del Roadmap va de a 5 renglones y se pasa de hoja con las flechas", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('[data-cta="inicio"]').click();
  const f = page.locator("#tu-roadmap .fp--pagina");
  await expect(f.getByLabel("¿Qué vendés?", { exact: true })).toBeInViewport();
  const hoja = f.locator(".fp-hoja");
  const renglones = hoja.locator(".fp-renglon");
  const num = hoja.locator(".fp-hojas-num");
  const anterior = hoja.getByRole("button", { name: "Hoja anterior" });
  const siguiente = hoja.getByRole("button", { name: "Hoja siguiente" });

  // al empezar: hoja 1 de 2, con las 5 primeras preguntas
  await expect(num).toHaveText("Hoja 1 de 2");
  await expect(renglones).toHaveCount(5);
  await expect(renglones.first()).toContainText("Lo que vendés");
  await expect(anterior).toBeDisabled();
  const alto = (await hoja.boundingBox())!.height;

  // mirar la hoja 2 no cambia de pregunta, y la hoja mide lo mismo
  await siguiente.click();
  await expect(num).toHaveText("Hoja 2 de 2");
  await expect(renglones).toHaveCount(5);
  await expect(renglones.last()).toContainText("Te lo enviamos a");
  await expect(siguiente).toBeDisabled();
  await expect(f.getByLabel("¿Qué vendés?", { exact: true })).toBeVisible();
  expect(Math.abs((await hoja.boundingBox())!.height - alto)).toBeLessThan(2);

  // al responder hasta la sexta pregunta, la hoja 2 pasa sola al frente
  await f
    .getByLabel("¿Qué vendés?", { exact: true })
    .fill("Un programa de nutrición que vendo por llamada.");
  await expect(num).toHaveText("Hoja 1 de 2"); // escribir vuelve a mostrar la hoja de la pregunta
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await f.getByLabel("De 1k a menos de 5k USD", { exact: true }).check();
  await f
    .getByLabel("¿A dónde querés llegar?", { exact: true })
    .fill("Llegar a 10 clientes nuevos.");
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await f.getByLabel("Convertir más ventas", { exact: true }).check();
  await f.getByLabel("Redes sociales", { exact: true }).check();
  await expect(
    f.getByLabel("De 2 a 5 personas", { exact: true }),
  ).toBeVisible();
  await expect(num).toHaveText("Hoja 2 de 2");
  await expect(renglones.first()).toContainText("Tu equipo");

  // la hoja 1 conserva lo respondido y "Cambiar" lleva a esa pregunta (y a su hoja)
  await anterior.click();
  await expect(num).toHaveText("Hoja 1 de 2");
  await expect(renglones.first()).toContainText(
    "Un programa de nutrición que vendo por llamada.",
  );
  await hoja.getByRole("button", { name: "Cambiar: lo que vendés" }).click();
  await expect(f.getByLabel("¿Qué vendés?", { exact: true })).toBeVisible();
  await expect(num).toHaveText("Hoja 1 de 2");

  // en el celular no hay hoja ni paginador
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(hoja.locator(".fp-hojas")).toBeHidden();
});
