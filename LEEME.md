# ATV Landing · Juan IA

Esta versión vive en la rama [`landing-01`](https://github.com/Fayets/atv-classroom/tree/landing-01). La alternativa de `ATV-LANDING 0` se mantiene en [`landing-02`](https://github.com/Fayets/atv-classroom/tree/landing-02) del mismo repositorio.

- `web/`: la landing actual. **Juan IA · experiencia inmersiva a pantalla completa** (Next.js 16 + Three.js).
  La pantalla no scrollea: la rueda, el trackpad, el dedo o el teclado recorren 4 escenas (Inicio, Entregables,
  Preguntas frecuentes, Tu Roadmap) dentro del universo de partículas de Juan IA. Juan IA es el único producto. `npm run dev` en `web/` → http://localhost:5191. Build: `npx next build` → `web/out/`.
  Versión accesible como página normal: http://localhost:5191/?lectura
- `FEEDBACK-JUAN.md`: el feedback de Juan (02/12) punto por punto y qué se hizo.
- `COPY-JUAN-IA.md`: copy anterior de Juan IA (OBSOLETO desde el 02/12; el texto vigente está en `web/src/viaje/Paneles.tsx`). `COPY-LANDING.md`: el copy de la landing anterior de Leverage.
- `sitio/` y `fuente/`: la landing estática anterior de Leverage (sin cambios).
- Todo el estado del proyecto, decisiones y pendientes: `D:\Landings - Copy\ATV\CONTEXTO.md`, sección R.
  Lo último (refinamiento comercial del 02/12, sección S) está en `CONTEXTO.md` de este repo.
- Versiones anteriores: `ATV-LANDING 02` (Juan IA con scroll, descartada) y `ATV-LANDING 01` (landing de Leverage).
