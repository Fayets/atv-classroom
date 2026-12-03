/* Lanzamiento por tandas. Igual que en la landing anterior (sitio/index.html, constante LANZ): cambiá solo esto.
   - FECHA: cuándo abre la primera tanda (hora de Argentina).
   - CUPOS: lugares de la primera tanda y cuántos quedan (actualizalo a mano a medida que se llenan).
   - ETAPA: "auto" decide sola con la fecha y los cupos. Forzá "pre", "abierta" o "espera" si hace falta.
   - enviarA: a dónde va el formulario (POST con {nombre, instagram, whatsapp, tanda, etapa}). "/equipo/lista" se
     guarda en la base de leverage.atvos.io: funciona con la landing publicada ahí. Vacía = solo muestra la confirmación. */
export const LANZ = {
  FECHA: "2026-11-19T19:00:00-03:00",
  CUPOS: { total: 10, quedan: 10 },
  ETAPA: "auto" as "auto" | Etapa,
  enviarA: "/equipo/lista",
};

export type Etapa = "pre" | "abierta" | "espera";

export function calcularEtapa(ahora = Date.now()): Etapa {
  if (LANZ.ETAPA !== "auto") return LANZ.ETAPA;
  if (LANZ.CUPOS.quedan <= 0) return "espera";
  return ahora < new Date(LANZ.FECHA).getTime() ? "pre" : "abierta";
}

/* Los textos que cambian con la etapa, tal cual estaban en la landing anterior. */
export function textosDeEtapa(e: Etapa) {
  const q = LANZ.CUPOS.quedan, t = LANZ.CUPOS.total;
  if (e === "abierta")
    return {
      aviso: `Primera tanda abierta · quedan ${q} de ${t} lugares · cuando se llene, lista de espera para enero`,
      avisoCta: "Entrar ahora →",
      heroMeta: `Primera tanda abierta · quedan ${q} lugares`,
      heroCta: "Entrar en la primera tanda",
      lzEstado: "Abierta ahora",
      lzCuenta: `${q} de ${t}`,
      lzSub: "lugares libres en la primera tanda",
      lzBot: "Cuando se llene, la siguiente tanda es lista de espera para enero.",
      t1: { titulo: "Abierta ahora", sub: `Quedan ${q} de ${t} lugares`, estado: "open" as const, progreso: (t - q) / t },
      t2: { titulo: "Lista de espera", sub: "Se abre cuando se llena la primera", estado: "" as const },
      instCta: "Entrar en la primera tanda",
      finTanda: `Abierta · quedan ${q} de ${t} lugares`,
      finLead: `La primera tanda está abierta y quedan ${q} lugares. Dejanos tus datos y te escribimos hoy por WhatsApp con el acceso. Cuando se llene, la siguiente tanda pasa a lista de espera para enero.`,
      finBtn: "Entrar en la primera tanda",
      okLabel: "Lugar reservado",
      okTanda: "Primera tanda · diciembre",
      okTx: "Te escribimos hoy por WhatsApp con el acceso. Si no confirmás en 24 h, el lugar pasa al siguiente.",
      tanda: "1 · diciembre",
    };
  if (e === "espera")
    return {
      aviso: "Primera tanda completa · lista de espera para enero abierta · el orden de la lista es el orden de entrada",
      avisoCta: "Anotarme para enero →",
      heroMeta: "Primera tanda completa · lista de espera para enero",
      heroCta: "Anotarme en la lista de enero",
      lzEstado: "Completa",
      lzCuenta: "Enero",
      lzSub: "lista de espera abierta · entrás en el orden en que te anotás",
      lzBot: `Los ${t} lugares de la primera tanda ya están tomados.`,
      t1: { titulo: "Completa", sub: `${t} de ${t} lugares · instalando`, estado: "full" as const, progreso: 1 },
      t2: { titulo: "Lista de espera abierta", sub: "Si te anotás hoy, entrás acá", estado: "open" as const },
      instCta: "Anotarme para enero",
      finTanda: "Primera tanda completa · lista de espera para enero",
      finLead: "La primera tanda se llenó. Anotate hoy y te guardamos el lugar en la tanda de enero, en el orden en que llegan los pedidos. Si se libera un lugar antes, te escribimos.",
      finBtn: "Anotarme en la lista de enero",
      okLabel: "Estás en la lista",
      okTanda: "Tanda de enero",
      okTx: "Te guardamos el lugar en el orden en que te anotaste. Si se libera uno antes, te escribimos por WhatsApp: el primero que confirma se lo queda.",
      tanda: "enero (lista de espera)",
    };
  return {
    aviso: "Este jueves abrimos la primera tanda de accesos · cupos limitados · cuando se llene, lista de espera para enero",
    avisoCta: "Reservar mi lugar →",
    heroMeta: "Primera tanda · abre este jueves",
    heroCta: "Reservar mi lugar en la primera tanda",
    lzEstado: "Abre este jueves",
    lzCuenta: "—",
    lzSub: `para que abra la primera tanda · ${t} lugares`,
    lzBot: "Cuando se llene, la siguiente tanda es lista de espera para enero.",
    t1: { titulo: "Abre este jueves", sub: `${t} lugares · se reservan hoy`, estado: "open" as const, progreso: 0 },
    t2: { titulo: "Lista de espera", sub: "Se abre cuando se llena la primera", estado: "" as const },
    instCta: "Reservar mi lugar en la primera tanda",
    finTanda: "Abre este jueves · cupos limitados",
    finLead: "Dejanos tus datos y el jueves te escribimos por WhatsApp con el acceso. Son pocos lugares: cuando se llenan, la siguiente tanda pasa a lista de espera para enero.",
    finBtn: "Reservar mi lugar",
    okLabel: "Lugar reservado",
    okTanda: "Primera tanda · este jueves",
    okTx: "El jueves te escribimos por WhatsApp con el acceso. Si no confirmás en 24 h, el lugar pasa al siguiente.",
    tanda: "1 · diciembre",
  };
}
export type TextosEtapa = ReturnType<typeof textosDeEtapa>;
