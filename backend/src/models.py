from datetime import date, datetime

from pony.orm import Optional, PrimaryKey, Required, Set, composite_key

from src.db import DB_SCHEMA, db


class Admin(db.Entity):
    """Miembro del equipo de ATV. rol: "admin" (edita el classroom) o "coach".
    El equipo entra con Google; la contraseña queda solo para el admin original."""

    _table_ = (DB_SCHEMA, "admins")

    id = PrimaryKey(int, auto=True)
    email = Required(str, unique=True)
    nombre = Optional(str)
    password_hash = Optional(str, nullable=True)
    activo = Required(bool, default=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    rol = Required(str, default="admin")
    area = Optional(str, nullable=True)
    google_sub = Optional(str, nullable=True)
    # Otro mail para entrar a esta misma cuenta con contraseña (quien la usa no tiene su Google): scripts/acceso_admin.py
    email_alterno = Optional(str, nullable=True)
    foto_url = Optional(str, nullable=True)
    voz_tab = Optional(int, nullable=True)  # con la voz de quién le sugiere el Tab (vacío = la propia)
    # Borrado del equipo: no aparece más ni entra, pero la fila queda para que sus mensajes y altas
    # sigan diciendo quién los hizo.
    borrado = Required(bool, default=False)


class SesionGuardada(db.Entity):
    """Sesiones en la base: sobreviven a un deploy. Se guarda el hash del token, nunca el token."""

    _table_ = (DB_SCHEMA, "sesiones")

    id = PrimaryKey(int, auto=True)
    token_hash = Required(str, unique=True)
    usuario_id = Required(int)
    tipo = Required(str)
    rol = Required(str)
    nombre = Required(str)
    email = Required(str)
    expira_en = Required(datetime)
    creado_en = Required(datetime, default=datetime.utcnow)
    miembro_id = Optional(int, nullable=True)  # si entró alguien del equipo del cliente
    # Dispositivos (dispositivos_service): navegador, ciudad aproximada (de la IP, que no se guarda) y última actividad.
    user_agent = Optional(str, nullable=True)
    ciudad = Optional(str, nullable=True)
    pais = Optional(str, nullable=True)
    ultima_actividad = Optional(datetime, nullable=True)


class ClienteExterno(db.Entity):
    _table_ = ("clients", "clientes")

    id = PrimaryKey(int, auto=True)
    nombre = Optional(str)
    email = Required(str, unique=True)
    emails_json = Optional(str, nullable=True)
    canal_discord = Optional(str, nullable=True)
    responsable = Optional(str, nullable=True)
    password_hash = Optional(str)
    plan_actual = Optional(str)
    estado_cliente = Optional(str)
    fecha_vencimiento = Optional(date)


class Programa(db.Entity):
    _table_ = (DB_SCHEMA, "programa")

    id = PrimaryKey(int, auto=True)
    titulo = Required(str)
    slug = Optional(str, unique=True)
    descripcion = Optional(str)
    orden = Required(int, default=0)
    cover_url = Optional(str)

    secciones = Set("Seccion")


class Seccion(db.Entity):
    _table_ = (DB_SCHEMA, "seccion")

    id = PrimaryKey(int, auto=True)
    programa = Required("Programa")
    titulo = Required(str)
    orden = Required(int, default=0)

    clases = Set("Clase")


class Clase(db.Entity):
    _table_ = (DB_SCHEMA, "clase")

    id = PrimaryKey(int, auto=True)
    seccion = Required("Seccion")
    titulo = Required(str)
    orden = Required(int, default=0)
    video_url = Optional(str)
    duracion_segundos = Optional(int)
    descripcion = Optional(str)
    # Video en "Próximamente": no le llega a nadie (sale el equipo grabando, etc.); los SOPs siguen.
    video_bloqueado = Required(bool, default=False)
    # Planes que NO ven el video ("high,boost,…"); video_bloqueado queda en True si hay alguno. Ver video_acceso.
    video_bloqueado_para = Optional(str, nullable=True)

    recursos = Set("ClaseRecurso")


class ClaseRecurso(db.Entity):
    _table_ = (DB_SCHEMA, "clase_recurso")

    id = PrimaryKey(int, auto=True)
    clase = Required("Clase")
    titulo = Required(str)
    url = Required(str)
    orden = Required(int, default=0)


class Progreso(db.Entity):
    _table_ = (DB_SCHEMA, "progreso")

    id = PrimaryKey(int, auto=True)
    clase_id = Required(int)
    admin_id = Optional(int)
    cliente_id = Optional(int)
    miembro_id = Optional(int, nullable=True)
    completado = Required(bool, default=False)
    completado_en = Optional(datetime)


class Nota(db.Entity):
    _table_ = (DB_SCHEMA, "nota")

    id = PrimaryKey(int, auto=True)
    clase_id = Required(int)
    admin_id = Optional(int)
    cliente_id = Optional(int)
    miembro_id = Optional(int, nullable=True)
    contenido = Required(str)
    creado_en = Required(datetime, default=datetime.utcnow)


class Mensaje(db.Entity):
    _table_ = (DB_SCHEMA, "mensaje")

    id = PrimaryKey(int, auto=True)
    sesion_id = Required(str)
    usuario_id = Required(int)
    tipo_usuario = Required(str)
    rol = Required(str)
    contenido = Required(str)
    creado_en = Required(datetime, default=datetime.utcnow)


class Frente(db.Entity):
    """Un problema del negocio que el cliente está trabajando: resolver → documentar sus SOPs → revisarlos con el coach."""

    _table_ = (DB_SCHEMA, "frente")

    id = PrimaryKey(int, auto=True)
    usuario_id = Required(int)
    tipo_usuario = Required(str)
    slug = Required(str)
    vistas_json = Required(str, default="[]")
    sop_link = Optional(str, nullable=True)
    # {id de plantilla (ClaseRecurso): link de la versión completa del cliente}
    sops_json = Optional(str, nullable=True)
    automatizado = Required(bool, default=False)
    revisado = Required(bool, default=False)
    creado_en = Required(datetime, default=datetime.utcnow)
    actualizado_en = Required(datetime, default=datetime.utcnow)
    composite_key(usuario_id, tipo_usuario, slug)


class ConsultaCoach(db.Entity):
    """Lo que la guía no pudo resolver con material y quedó para el coach."""

    _table_ = (DB_SCHEMA, "consulta_coach")

    id = PrimaryKey(int, auto=True)
    usuario_id = Required(int)
    tipo_usuario = Required(str)
    texto = Required(str)
    slug = Optional(str, nullable=True)
    estado = Required(str, default="pendiente")
    creado_en = Required(datetime, default=datetime.utcnow)


class SolicitudSop(db.Entity):
    """Un SOP que el cliente pidió porque la guía no encontró material. Se avisa al canal de Discord."""

    _table_ = (DB_SCHEMA, "solicitud_sop")

    id = PrimaryKey(int, auto=True)
    usuario_id = Required(int)
    tipo_usuario = Required(str)
    nombre = Required(str)
    area = Required(str)
    problema = Required(str, column="entregable")
    consulta = Optional(str, nullable=True)
    estado = Required(str, default="pendiente")  # pendiente | en_proceso | entregado
    avisado_discord = Required(bool, default=False)
    creado_en = Required(datetime, default=datetime.utcnow)
    entrega_url = Optional(str, nullable=True)  # el link del SOP que se le pasó
    resuelto_por = Optional(int, nullable=True)  # admins.id
    resuelto_en = Optional(datetime, nullable=True)


class Canal(db.Entity):
    """Mensajería: "cliente" es el canal privado de un cliente con todo el equipo;
    "anuncios" es un canal que leen todos y donde escribe solo el equipo;
    "grupo" es un canal creado por alguien del equipo que ven (y usan) los roles elegidos;
    "directo" es un mensaje privado entre dos personas del equipo (solo lo ven ellas dos);
    "archivo" es el chat de un cliente viejo traído de Discord: solo lectura, solo para el equipo."""

    _table_ = (DB_SCHEMA, "canales")

    id = PrimaryKey(int, auto=True)
    tipo = Required(str)
    cliente_id = Optional(int, nullable=True, unique=True)
    nombre = Required(str)
    descripcion = Optional(str, nullable=True)
    roles_json = Optional(str, nullable=True)  # grupo: ["equipo", "boost", ...] (ver roles_canal.py)
    creado_por = Optional(int, nullable=True)  # grupo: id del admin que lo creó
    # directo: mensaje privado entre dos del equipo, como un DM de Discord. Los ids de los dos (admins).
    participantes_json = Optional(str, nullable=True)
    orden = Optional(int, nullable=True)  # canales grupales y anuncios: el orden que les dio un admin (arrastrando)
    # Cliente archivado por el equipo (arrastrado a "Inactivos"): sale de su grupo, el chat sigue igual.
    inactivo = Required(bool, default=False)
    # Cliente en pausa (arrastrado a "Pausa"): solo puede leer su canal; para reanudar habla con Ventas.
    pausa = Required(bool, default=False)
    # Cliente vencido, arrastrado a "Vencidos": solo ordena la bandeja (el acceso lo decide la fecha de la ficha)
    # y hace que su chat se siga viendo aunque ya no tenga acceso.
    vencido = Required(bool, default=False)
    # Señas a mano (pedido de Mauri, 17-11-2026): None = lo decide solo (ficha sin onboarding ni mensajes);
    # True = el equipo lo puso en Señas; False = lo sacó de Señas y va a su grupo aunque no tenga mensajes.
    sena = Optional(bool, nullable=True)
    # Vencido pero lo dejamos entrar igual (casilla del panel derecho, Franco 01-12-2026): para no cortarle de golpe.
    gracia = Required(bool, default=False)
    # tipo "archivo": un chat viejo de cliente traído de Discord (las categorías "Canales inactivos N").
    # Acá va el N; lo ve solo el equipo, dentro de Inactivos, y nadie escribe (scripts/migrar_inactivos.py).
    archivo = Optional(str, nullable=True)
    ultimo_mensaje_en = Optional(datetime, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    mensajes = Set("MensajeCanal")


class MensajeCanal(db.Entity):
    """autor_tipo: "cliente" (id de clients.clientes) o "admin" (id de admins: todo el equipo)."""

    _table_ = (DB_SCHEMA, "mensajes_canal")

    id = PrimaryKey(int, auto=True)
    canal = Required(Canal)
    autor_tipo = Required(str)
    autor_id = Required(int)
    texto = Optional(str)  # puede ir vacío si el mensaje solo lleva adjuntos
    # Solo en el historial traído de Discord (id negativo): el nombre como aparecía allá.
    autor_nombre = Optional(str, nullable=True)
    # Si lo escribió alguien del equipo del cliente: autor_id sigue siendo el cliente y acá va quién.
    miembro_id = Optional(int, nullable=True)
    # Lo mandó alguien del área VA a nombre de otra cuenta del equipo ("Enviar como"): acá queda quién fue.
    enviado_por = Optional(int, nullable=True)
    respuesta_a = Optional(int, nullable=True)
    editado_en = Optional(datetime, nullable=True)
    borrado = Required(bool, default=False)
    creado_en = Required(datetime, default=datetime.utcnow)


class Reaccion(db.Entity):
    """Un emoji que alguien puso en un mensaje, como en Discord. quien: "equipo:5", "cliente:12" o "miembro:3"
    (las personas del equipo del cliente comparten cuenta pero reaccionan cada una por su lado)."""

    _table_ = (DB_SCHEMA, "reacciones")

    id = PrimaryKey(int, auto=True)
    mensaje_id = Required(int, index=True)
    canal_id = Required(int)
    quien = Required(str)
    emoji = Required(str)
    creado_en = Required(datetime, default=datetime.utcnow)
    composite_key(mensaje_id, quien, emoji)


class LecturaCanal(db.Entity):
    """Hasta qué mensaje leyó cada persona en cada canal (para los no leídos)."""

    _table_ = (DB_SCHEMA, "lecturas_canal")

    id = PrimaryKey(int, auto=True)
    canal_id = Required(int)
    lector_tipo = Required(str)
    lector_id = Required(int)
    ultimo_leido_id = Required(int, default=0)
    composite_key(canal_id, lector_tipo, lector_id)


class Mencion(db.Entity):
    """Un @ a alguien del equipo en un mensaje. Para el coach es una alerta: queda pendiente
    hasta que escribe en ese canal (o la marca como resuelta)."""

    _table_ = (DB_SCHEMA, "menciones")

    id = PrimaryKey(int, auto=True)
    mensaje_id = Required(int)
    canal_id = Required(int)
    admin_id = Required(int)
    creado_en = Required(datetime, default=datetime.utcnow)
    respondida_en = Optional(datetime, nullable=True)
    composite_key(mensaje_id, admin_id)


class Adjunto(db.Entity):
    """Archivo de un mensaje. Se sube antes de enviar (mensaje_id vacío) y se ata al enviar.
    Vive fuera de la carpeta pública: solo se baja con un link firmado."""

    _table_ = (DB_SCHEMA, "adjuntos")

    id = PrimaryKey(int, auto=True)
    canal_id = Required(int)
    mensaje_id = Optional(int, nullable=True)
    subido_por_tipo = Required(str)
    subido_por_id = Required(int)
    nombre = Required(str)
    archivo = Required(str, unique=True)
    tipo_mime = Required(str)
    tamano = Required(int)
    creado_en = Required(datetime, default=datetime.utcnow)


class ConsultaGuia(db.Entity):
    """Lo que alguien le preguntó a la guía y qué le recomendó. Es lo que el cerebro aprende de
    cada cliente: qué le preocupa, con sus palabras."""

    _table_ = (DB_SCHEMA, "consultas_guia")

    id = PrimaryKey(int, auto=True)
    usuario_id = Required(int)
    tipo_usuario = Required(str)
    texto = Required(str)
    clases_json = Required(str, default="[]")
    frente = Optional(str, nullable=True)
    # Para medir qué se pregunta: el área que eligió la guía, si fue un problema o la búsqueda de un SOP,
    # y cuántas clases o SOPs encontró (0 = no había material: ahí suele aparecer un SOP para crear).
    area = Optional(str, nullable=True)
    modo = Optional(str, nullable=True)  # "problema" | "sop"
    resultados = Optional(int, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)


# ---------- Lo que el cerebro aprende de las conversaciones ----------
# Base para lo que viene: completar con Tab en la voz de cada coach, seguimientos automáticos
# y una base de conocimiento por nicho. Todo hecho aprendido guarda su cita textual y el
# mensaje de donde salió: la IA propone, la evidencia queda.


class PerfilCliente(db.Entity):
    """Quién es el cliente según lo que dijo en sus conversaciones (no lo que cargó atv-clients)."""

    _table_ = (DB_SCHEMA, "cerebro_perfil_cliente")

    cliente_id = PrimaryKey(int)
    nicho = Optional(str, nullable=True)  # slug normalizado: "fitness", "idiomas", "marketing-digital"
    nicho_texto = Optional(str, nullable=True)  # como lo dijo el cliente
    # Segundo nivel: a quién le vende y qué ("entrenamiento para mujeres postparto"). Texto libre que el
    # código unifica con los que ya existen, así los clientes parecidos caen en el mismo.
    subnicho = Optional(str, nullable=True)
    nicho_cita = Optional(str, nullable=True)  # la frase del cliente que justifica el nicho
    # Cuándo se decidió el nicho mirando todo lo del cliente (ver nichos_service). Vacío = hay que revisarlo.
    nicho_revisado_en = Optional(datetime, nullable=True)
    que_vende = Optional(str, nullable=True)
    etapa = Optional(str, nullable=True)  # arrancando | validando | vendiendo | escalando
    facturacion = Optional(str, nullable=True)  # textual, solo si lo dijo
    objetivo = Optional(str, nullable=True)
    tono_cliente = Optional(str, nullable=True)  # cómo escribe el cliente: formal, relajado, ansioso…
    actualizado_en = Required(datetime, default=datetime.utcnow)


class HechoCerebro(db.Entity):
    """Algo concreto que pasó en una conversación, con la cita exacta que lo prueba."""

    _table_ = (DB_SCHEMA, "cerebro_hechos")

    id = PrimaryKey(int, auto=True)
    cliente_id = Required(int, index=True)
    canal_id = Required(int)
    tipo = Required(str)  # tema | dolor | objecion | recomendacion | le_funciono | no_le_funciono | logro | pedido
    texto = Required(str)  # resumen corto en tercera persona
    cita = Required(str)  # fragmento textual del mensaje
    concepto = Optional(str, nullable=True)  # id de conceptos.json, lo asigna el código
    mensaje_id = Required(int, index=True)
    autor_tipo = Required(str)  # cliente | admin
    autor_id = Required(int)
    dicho_en = Required(datetime)
    aprendido_en = Required(datetime, default=datetime.utcnow)
    modelo = Optional(str, nullable=True)


class VozEquipo(db.Entity):
    """Cómo escribe cada persona del equipo: rasgos medidos en código y mensajes de ejemplo.
    Es lo que se le da a la IA para que complete o haga seguimientos con su tono."""

    _table_ = (DB_SCHEMA, "cerebro_voz")

    admin_id = PrimaryKey(int)
    rasgos_json = Required(str, default="{}")
    muestras_json = Required(str, default="[]")  # ids de mensajes representativos
    mensajes_analizados = Required(int, default=0)
    actualizado_en = Required(datetime, default=datetime.utcnow)


class EstadoAprendizaje(db.Entity):
    """Hasta qué mensaje ya aprendió el cerebro, por canal."""

    _table_ = (DB_SCHEMA, "cerebro_estado")

    canal_id = PrimaryKey(int)
    ultimo_mensaje_id = Required(int, default=0)
    actualizado_en = Required(datetime, default=datetime.utcnow)


class SugerenciaIA(db.Entity):
    """Cada sugerencia de la IA al escribir (Tab) y si la persona la usó. Es lo que permite medir
    y mejorar: qué sugerencias sirven, de quién, en qué conversaciones."""

    _table_ = (DB_SCHEMA, "cerebro_sugerencias")

    id = PrimaryKey(int, auto=True)
    admin_id = Required(int, index=True)
    canal_id = Required(int)
    borrador = Optional(str, nullable=True)
    sugerencia = Required(str)
    usada = Required(bool, default=False)
    ms = Optional(int, nullable=True)
    modelo = Optional(str, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    # Con la voz de quién se escribió (cada uno puede elegir otra en Mi cuenta).
    voz_id = Optional(int, nullable=True)
    # Lo que de verdad se mandó después de aceptar la sugerencia: la corrección es cómo escribe esa persona.
    enviado = Optional(str, nullable=True)
    mensaje_id = Optional(int, nullable=True)
    cambio_pct = Optional(int, nullable=True)  # 0 = la mandó tal cual, 100 = la reescribió entera


class FotoPerfil(db.Entity):
    """Foto de perfil subida desde "Mi cuenta". Vive en el classroom (no toca atv-clients) y, para el
    equipo, manda por encima de la foto de Google."""

    _table_ = (DB_SCHEMA, "fotos_perfil")

    id = PrimaryKey(int, auto=True)
    tipo = Required(str)  # cliente | admin
    usuario_id = Required(int)
    archivo = Required(str, unique=True)
    actualizado_en = Required(datetime, default=datetime.utcnow)
    composite_key(tipo, usuario_id)


class AccionRapida(db.Entity):
    """Botón del panel derecho del chat: un mensaje armado que el coach manda con un clic
    (su link de agenda, un pedido de avance…). Cada persona del equipo tiene las suyas."""

    _table_ = (DB_SCHEMA, "acciones_rapidas")

    id = PrimaryKey(int, auto=True)
    admin_id = Required(int, index=True)
    nombre = Required(str)
    texto = Required(str)
    orden = Required(int, default=0)
    creado_en = Required(datetime, default=datetime.utcnow)


class GastoIA(db.Entity):
    """Tokens que se usaron por día y por uso (aprendizaje, tab). Sirve para ver el gasto real y para el
    tope diario del aprendizaje, sin depender de estimaciones."""

    _table_ = (DB_SCHEMA, "cerebro_gasto")

    id = PrimaryKey(int, auto=True)
    fecha = Required(date)
    uso = Required(str)
    llamadas = Required(int, default=0)
    entrada = Required(int, default=0)
    cache_escrita = Required(int, default=0)
    cache_leida = Required(int, default=0)
    salida = Required(int, default=0)
    composite_key(fecha, uso)


class MiembroCliente(db.Entity):
    """Alguien del equipo de un cliente (socio, setter, closer…). Entra con su mail y la misma clave
    del cliente; ve el chat del cliente y todo el classroom, y su acceso dura lo que dura el del cliente."""

    _table_ = (DB_SCHEMA, "miembros_cliente")

    id = PrimaryKey(int, auto=True)
    cliente_id = Required(int, index=True)
    email = Required(str, unique=True)
    nombre = Required(str)
    rol = Required(str)  # socio | setter | closer | editor | otro
    creado_en = Required(datetime, default=datetime.utcnow)


class OnboardingMiembro(db.Entity):
    """El formulario de onboarding de alguien del equipo de un cliente (Franco, 22-11-2026: Yousef, socio de
    Mehdi, maneja otro creador y el onboarding del mail lo llenó Mehdi con lo suyo). El coach se lo pide y a
    él le aparece el cartel, como el cierre de mes, hasta que lo complete. Mismas 49 preguntas, mismo formato."""

    _table_ = (DB_SCHEMA, "onboarding_miembros")

    id = PrimaryKey(int, auto=True)
    miembro_id = Required(int, unique=True)
    cliente_id = Required(int, index=True)
    pedido_por = Required(int)
    pedido_en = Required(datetime, default=datetime.utcnow)
    respuestas_json = Optional(str, nullable=True)  # {"1": "...", ...} igual que onboarding.forms
    completado_en = Optional(datetime, nullable=True)


class PruebaPlan(db.Entity):
    """Un plan prestado por unos días (la acción rápida "Boost 7 días"): al vencer, el cliente vuelve a
    plan_anterior. Si mientras tanto alguien le cambió el plan a mano, se respeta ese cambio."""

    _table_ = (DB_SCHEMA, "pruebas_plan")

    id = PrimaryKey(int, auto=True)
    cliente_id = Required(int, index=True)
    plan = Required(str)
    plan_anterior = Optional(str, nullable=True)
    desde = Required(datetime, default=datetime.utcnow)
    hasta = Required(datetime)
    admin_id = Optional(int, nullable=True)
    terminada_en = Optional(datetime, nullable=True)


class PermisoPlan(db.Entity):
    """Un interruptor de la pantalla Permisos: qué ve un plan (clases, sops, roadmaps, chat, comunidad, ia).
    Lo que no está guardado toma el valor por defecto de permisos_service."""

    _table_ = (DB_SCHEMA, "permisos_plan")

    plan = Required(str)
    clave = Required(str)
    valor = Required(str)
    PrimaryKey(plan, clave)


class LimiteEquipo(db.Entity):
    """Cuántas personas de su equipo puede sumar un cliente según su plan (si no está, va el de por defecto)."""

    _table_ = (DB_SCHEMA, "limites_equipo")

    plan = PrimaryKey(str)
    maximo = Required(int)


class RoadmapDoc(db.Entity):
    """Un documento del roadmap del cliente (el Google Doc de próximos pasos que deja cada coach).
    Mismo coach + mismo título = versiones del mismo roadmap: la más nueva es la vigente y las
    anteriores quedan como reemplazadas. El "que tenés que seguir ahora" lo marca el coach."""

    _table_ = (DB_SCHEMA, "roadmap_docs")

    id = PrimaryKey(int, auto=True)
    cliente_id = Required(int, index=True)
    coach_id = Optional(int, nullable=True)  # admins.id
    area = Optional(str, nullable=True)  # lo que trabaja ese coach: "Setting y closing"
    titulo = Required(str)  # "Ventas", "Roadmap inicial"
    tipo = Required(str, default="revision")  # inicial | revision | complementario
    url = Optional(str, nullable=True)  # un Doc externo (opcional: los pasos pueden vivir acá adentro)
    fathom_url = Optional(str, nullable=True)  # la grabación de la llamada, para que el cliente la vea
    # Próximos pasos escritos en el roadmap: [{"id", "texto", "quien": cliente|atv, "hecho", "hecho_en", "hecho_por"}].
    # Los tildan el cliente (o su equipo) y el coach.
    pasos_json = Optional(str, nullable=True)
    fecha = Required(date)
    pasos_total = Optional(int, nullable=True)
    paso_actual = Optional(int, nullable=True)
    principal = Required(bool, default=False)
    creado_por = Optional(int, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)


class CierreCompromiso(db.Entity):
    """Un compromiso del contexto (del chat o de una llamada) que alguien del equipo marcó como cumplido.
    La clave es la del compromiso en el contexto ("ch:<hecho>", "ll:<llamada>:<lado>:<i>")."""

    _table_ = (DB_SCHEMA, "contexto_cierres")

    clave = PrimaryKey(str)
    cliente_id = Required(int, index=True)
    admin_id = Required(int)
    cerrado_en = Required(datetime, default=datetime.utcnow)


class ReglaVoz(db.Entity):
    """Una regla que alguien del equipo le dio al Tab corrigiendo una sugerencia ("no repitas una pregunta
    que ya hice"). Es de su voz: entra en todas las sugerencias que se escriban con esa voz."""

    _table_ = (DB_SCHEMA, "cerebro_reglas_voz")

    id = PrimaryKey(int, auto=True)
    voz_id = Required(int, index=True)  # admins.id de quien es la voz
    texto = Required(str)
    creado_por = Required(int)
    sugerencia_id = Optional(int, nullable=True)  # la sugerencia que la originó
    creado_en = Required(datetime, default=datetime.utcnow)


class ErrorFront(db.Entity):
    """Lo que falla en el navegador (o una pantalla que quedó vacía al navegar): ruta, quién, dispositivo y
    el error. Sin esto los cuelgues no dejan rastro: Trabado recarga sola y nadie ve qué pasó."""

    _table_ = (DB_SCHEMA, "errores_front")

    id = PrimaryKey(int, auto=True)
    tipo = Required(str)  # error | promesa | render | pantalla-vacia
    mensaje = Required(str)
    pila = Optional(str, nullable=True)
    ruta = Optional(str, nullable=True)
    desde = Optional(str, nullable=True)  # la pantalla anterior
    version = Optional(str, nullable=True)
    agente = Optional(str, nullable=True)
    usuario = Optional(str, nullable=True)  # "admin:62", "cliente:89", "miembro:3"
    creado_en = Required(datetime, default=datetime.utcnow)


class ClaseCompartida(db.Entity):
    """Una clase que un coach le mandó a un cliente desde "Enviar clase": ese cliente (y su equipo) la ve
    aunque el video esté bloqueado para su plan."""

    _table_ = (DB_SCHEMA, "clases_compartidas")

    id = PrimaryKey(int, auto=True)
    cliente_id = Required(int, index=True)
    clase_id = Required(int)
    admin_id = Required(int)
    canal_id = Optional(int, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    composite_key(cliente_id, clase_id)


class AltaCliente(db.Entity):
    """Un alta hecha desde el classroom: crea la sesión de onboarding, el canal de Discord (contingencia)
    y la ficha en clients.clientes. El mail de onboarding sale aparte, una sola vez, con un botón."""

    _table_ = (DB_SCHEMA, "altas_clientes")

    id = PrimaryKey(int, auto=True)
    cliente_id = Required(int, index=True)
    session_id = Required(str)  # sesión de atv-onboarding
    nombre = Required(str)
    email = Required(str)
    plan = Required(str)  # como lo nombra el onboarding: Boost | Mentoría | Advantage
    canal = Required(str)
    discord_invite_url = Optional(str, nullable=True)
    discord_error = Optional(str, nullable=True)
    # Si el alta completó una ficha que ya existía (la de la seña): cómo estaba antes, para poder anular.
    ficha_previa = Optional(str, nullable=True)
    creado_por = Required(int)
    creado_en = Required(datetime, default=datetime.utcnow)
    mail_enviado_en = Optional(datetime, nullable=True)
    mail_enviado_por = Optional(int, nullable=True)


class FathomConexion(db.Entity):
    """El Fathom de cada coach, conectado desde Mi cuenta con su API key (cifrada: nadie la ve)."""

    _table_ = (DB_SCHEMA, "fathom_conexiones")

    id = PrimaryKey(int, auto=True)
    admin_id = Required(int, unique=True)
    clave_cifrada = Required(str)
    conectada_en = Required(datetime, default=datetime.utcnow)
    ultima_sync = Optional(datetime, nullable=True)
    error = Optional(str, nullable=True)  # lo último que respondió mal Fathom (clave vencida, etc.)
    # Webhook de Fathom: avisa apenas una llamada está lista (sin buscar cada 15 minutos).
    webhook_id = Optional(str, nullable=True)
    webhook_secreto_cifrado = Optional(str, nullable=True)  # el que devuelve Fathom al crearlo, para verificar la firma
    webhook_token = Optional(str, nullable=True, unique=True)  # parte de la URL: dice de qué coach es el aviso


class Llamada(db.Entity):
    """Una llamada grabada con Fathom por un coach (carpeta Llamadas). cliente_id: el cliente que
    estaba invitado (por su mail), si se encontró."""

    _table_ = (DB_SCHEMA, "llamadas")

    id = PrimaryKey(int, auto=True)
    admin_id = Required(int, index=True)
    fathom_id = Required(str, unique=True)  # recording_id de Fathom
    titulo = Optional(str, nullable=True)
    inicio = Optional(datetime, nullable=True)  # UTC
    duracion_min = Optional(int, nullable=True)
    url = Optional(str, nullable=True)
    share_url = Optional(str, nullable=True)
    invitados_json = Optional(str, nullable=True)  # [{"nombre", "email", "externo"}]
    transcripcion = Optional(str, nullable=True)
    resumen = Optional(str, nullable=True)  # el resumen que arma Fathom
    # Lo que se habló, para el contexto del próximo coach: temas, decisiones y compromisos, con cita.
    puntos_json = Optional(str, nullable=True)
    cliente_id = Optional(int, nullable=True, index=True)
    creado_en = Required(datetime, default=datetime.utcnow)


class RoadmapAprendido(db.Entity):
    """Lo que el cerebro guarda de cada roadmap armado con IA, para que el próximo salga mejor:
    el borrador que propuso la IA, cómo quedó después de que el coach lo corrigió (también si lo
    edita más tarde) y qué pasó con cada paso según la llamada siguiente."""

    _table_ = (DB_SCHEMA, "cerebro_roadmaps")

    id = PrimaryKey(int, auto=True)
    cliente_id = Required(int, index=True)
    coach_id = Required(int, index=True)  # quien lo armó
    voz_id = Optional(int, nullable=True)  # con la voz de quién se escribió
    doc_id = Optional(int, nullable=True, index=True)  # el roadmap guardado (vacío si quedó en borrador)
    fathom_url = Optional(str, nullable=True)
    transcripcion = Optional(str, nullable=True)
    borrador_json = Required(str)  # lo que propuso la IA
    final_json = Optional(str, nullable=True)  # lo que guardó el coach (pasos, título, mensaje)
    cambios_json = Optional(str, nullable=True)  # qué corrigió el coach: pasos sacados/agregados/reescritos, mensaje
    editado_despues = Required(bool, default=False)
    enviado = Required(bool, default=False)
    # Lo que la IA leyó en la llamada siguiente sobre los pasos de este roadmap: hecho / parcial / no, y el resultado.
    resultado_json = Optional(str, nullable=True)
    resultado_en = Optional(datetime, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    guardado_en = Optional(datetime, nullable=True)


class AvisoMail(db.Entity):
    """El último aviso por mail que se le mandó a un cliente por mensajes sin leer en su chat."""

    _table_ = (DB_SCHEMA, "avisos_mail")

    id = PrimaryKey(int, auto=True)
    canal_id = Required(int, unique=True)
    ultimo_mensaje_id = Required(int)  # hasta qué mensaje del equipo ya se avisó
    enviado_en = Required(datetime, default=datetime.utcnow)


class OnboardingCerebro(db.Entity):
    """Lo que el cliente contó en su formulario de onboarding, ya leído por el cerebro: las respuestas
    tal cual y la ficha armada (oferta, precio, avatar, facturación, objetivo…)."""

    _table_ = (DB_SCHEMA, "cerebro_onboarding")

    cliente_id = PrimaryKey(int)
    session_id = Required(str)
    respondido_en = Optional(datetime, nullable=True)
    respuestas_json = Required(str)  # {"5": "…", "6": "…"}
    ficha_json = Required(str)
    importado_en = Required(datetime, default=datetime.utcnow)


class PizarraOnboarding(db.Entity):
    """La pizarra a lápiz de un onboarding (carpeta Onboardings): lo que el cliente contó en el formulario,
    ordenado para el coach que lo atiende en el 1 a 1. Se arma una vez por formulario enviado; si el cliente
    lo vuelve a mandar, se rearma."""

    _table_ = (DB_SCHEMA, "pizarras_onboarding")

    id = PrimaryKey(int, auto=True)
    session_id = Required(str, unique=True)
    respondido_en = Optional(datetime, nullable=True)  # el formulario con el que se armó
    datos_json = Required(str)
    modelo = Optional(str, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)


class LlamadaBorrada(db.Entity):
    """Una llamada que alguien del equipo borró: la sincronización con Fathom no la vuelve a traer.
    Si después pegan su link a mano, vuelve (lo pidieron explícitamente)."""

    _table_ = (DB_SCHEMA, "llamadas_borradas")

    fathom_id = PrimaryKey(str)
    admin_id = Required(int)
    borrada_en = Required(datetime, default=datetime.utcnow)


class PushSuscripcion(db.Entity):
    """Un celular o navegador que aceptó notificaciones. Se guarda de quién es (equipo o cliente, y si es
    alguien del equipo del cliente) y lo que el navegador entrega para poder mandarle avisos."""

    _table_ = (DB_SCHEMA, "push_suscripciones")

    id = PrimaryKey(int, auto=True)
    tipo = Required(str)  # "admin" | "cliente"
    usuario_id = Required(int)
    miembro_id = Optional(int, nullable=True)
    endpoint = Required(str, unique=True)
    p256dh = Required(str)
    auth = Required(str)
    dispositivo = Optional(str, nullable=True)
    creada_en = Required(datetime, default=datetime.utcnow)


class PushClaves(db.Entity):
    """Las claves VAPID con las que el servidor firma las notificaciones. Se crean solas la primera vez."""

    _table_ = (DB_SCHEMA, "push_claves")

    id = PrimaryKey(int)
    privada = Required(str)
    publica = Required(str)


class PushAlertaEspera(db.Entity):
    """El último mensaje de un cliente sin respuesta del que ya se avisó a los admins (para no repetir)."""

    _table_ = (DB_SCHEMA, "push_alertas_espera")

    canal_id = PrimaryKey(int)
    mensaje_id = Required(int)


class NombreTitular(db.Entity):
    """Cómo se llama la persona dueña de la cuenta (la del mail principal), aparte del nombre de la ficha y
    del canal que pone Nick en el onboarding: "Oscar Lina" es la cuenta, "Oscar Triana" quien escribe."""

    _table_ = (DB_SCHEMA, "nombres_titular")

    cliente_id = PrimaryKey(int)
    nombre = Required(str)
    actualizado_en = Required(datetime, default=datetime.utcnow)


class MensajeTilde(db.Entity):
    """Un renglón de un update (#updates) que alguien del equipo tildó como hecho. La clave es el texto del
    renglón tal como está en el mensaje: si el autor edita otro renglón, los tildes de los demás siguen."""

    _table_ = (DB_SCHEMA, "mensajes_tildes")

    id = PrimaryKey(int, auto=True)
    mensaje_id = Required(int, index=True)
    canal_id = Required(int)
    clave = Required(str, 600)
    admin_id = Required(int)
    creado_en = Required(datetime, default=datetime.utcnow)
    composite_key(mensaje_id, clave)


class Encuesta(db.Entity):
    """Una encuesta en un canal de la comunidad: el mensaje es la pregunta y esto, sus opciones. La crea el equipo
    y vota cualquiera que vea el canal (una opción por persona, se puede cambiar)."""

    _table_ = (DB_SCHEMA, "encuestas")

    mensaje_id = PrimaryKey(int)
    canal_id = Required(int, index=True)
    opciones_json = Required(str)  # ["Martes 19 h", "Jueves 19 h", ...]
    cierra_en = Optional(datetime)  # sin fecha: queda abierta
    creado_en = Required(datetime, default=datetime.utcnow)


class EncuestaVoto(db.Entity):
    """El voto de una persona: quien como en las reacciones ("equipo:5", "cliente:12", "miembro:3")."""

    _table_ = (DB_SCHEMA, "encuestas_votos")

    id = PrimaryKey(int, auto=True)
    mensaje_id = Required(int, index=True)
    quien = Required(str)
    opcion = Required(int)
    creado_en = Required(datetime, default=datetime.utcnow)
    composite_key(mensaje_id, quien)


class MensajeSupport(db.Entity):
    """Alguien del equipo que respondió por el responsable un renglón de un update (#updates). Ej: la consulta de
    ads es de Juampi y la contesta Franco. Lo marca Mauri; el renglón sigue sin tildar hasta que se resuelva."""

    _table_ = (DB_SCHEMA, "mensajes_supports")

    id = PrimaryKey(int, auto=True)
    mensaje_id = Required(int, index=True)
    canal_id = Required(int)
    clave = Required(str, 600)  # la misma clave que el tilde
    admin_id = Required(int)  # quién dio el support
    marcado_por = Required(int)  # quién lo anotó (Mauri)
    creado_en = Required(datetime, default=datetime.utcnow)
    composite_key(mensaje_id, clave, admin_id)


class AvisoPersona(db.Entity):
    """Los avisos por WhatsApp de una persona del equipo: su número (aparte del perfil), si lo verificó, si
    aceptó recibirlos, si los pausó, y el estado de su lista de pendientes de #updates para no mandar de más:
    la última versión estable (pasados los minutos de espera tras una edición) y cuándo le llegó el último."""

    _table_ = (DB_SCHEMA, "avisos_personas")

    admin_id = PrimaryKey(int)
    whatsapp = Optional(str, nullable=True)  # solo dígitos, con código de país
    estado = Required(str, default="desconectado")  # desconectado | sin_verificar | conectado | invalido
    codigo_hash = Optional(str, nullable=True)
    codigo_vence = Optional(datetime, nullable=True)
    codigo_intentos = Required(int, default=0)
    verificado_en = Optional(datetime, nullable=True)
    acepta = Required(bool, default=False)
    pausado = Required(bool, default=False)
    candidata_hash = Optional(str, nullable=True)  # la lista como está ahora
    candidata_en = Optional(datetime, nullable=True)  # desde cuándo está así (la espera tras editar)
    estable_json = Optional(str, nullable=True)  # las claves que ya se pueden mandar
    dia = Optional(str, nullable=True)  # "2026-12-06" en la zona de los avisos
    envios_hoy = Required(int, default=0)
    ultimo_envio_en = Optional(datetime, nullable=True)
    estado_flujo = Optional(str, nullable=True)
    actualizado_en = Required(datetime, default=datetime.utcnow)


class AvisoAjustes(db.Entity):
    """Plantillas y horarios de los avisos (una sola fila)."""

    _table_ = (DB_SCHEMA, "avisos_ajustes")

    id = PrimaryKey(int)
    datos_json = Required(str)
    actualizado_por = Optional(int, nullable=True)
    actualizado_en = Required(datetime, default=datetime.utcnow)


class AvisoEnvio(db.Entity):
    """Un mensaje de WhatsApp de los avisos: el primero del día, un recordatorio o el código para verificar el
    número. Lo manda el script del VPS por el número de Theo y avisa cómo le fue."""

    _table_ = (DB_SCHEMA, "avisos_envios")

    id = PrimaryKey(int, auto=True)
    admin_id = Required(int, index=True)
    tipo = Required(str)  # primero | recordatorio | codigo
    clave = Required(str)  # "2026-12-06:2": el segundo del día; evita mandar dos veces el mismo
    destino = Required(str)
    texto = Optional(str, nullable=True)
    items_json = Optional(str, nullable=True)  # las claves de los renglones que llevó
    cantidad = Required(int, default=0)
    estado = Required(str, default="pendiente")  # pendiente | enviando | enviado | fallido | cancelado
    intentos = Required(int, default=0)
    error = Optional(str, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    enviado_en = Optional(datetime, nullable=True)
    composite_key(admin_id, clave)


class AvisoEvento(db.Entity):
    """Cuándo se prendió, se frenó o se reanudó el aviso de alguien (y por qué)."""

    _table_ = (DB_SCHEMA, "avisos_eventos")

    id = PrimaryKey(int, auto=True)
    admin_id = Required(int, index=True)
    evento = Required(str)
    detalle = Optional(str, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)


class UpdateRenglon(db.Entity):
    """Un renglón de un update de #updates, desarmado para que el cerebro aprenda cómo lo arma Mauri: a quién se
    lo asigna, de qué cliente, qué tipo de cosa, cuánta urgencia le pone y qué mensaje del cliente lo originó.
    Si se resolvió sale de mensajes_tildes (misma clave). Se rearma cada vez que el update se edita."""

    _table_ = (DB_SCHEMA, "cerebro_updates")

    id = PrimaryKey(int, auto=True)
    mensaje_id = Required(int, index=True)
    autor_id = Optional(int, nullable=True)  # quién publicó el update (Mauri)
    publicado_en = Required(datetime)
    orden = Required(int)  # posición dentro del update
    responsable = Required(str)  # como lo escribió: "Juan"
    responsable_id = Optional(int, nullable=True)  # admins.id si se reconoce
    slug = Optional(str, nullable=True)
    cliente_id = Optional(int, nullable=True, index=True)
    tipo = Optional(str, nullable=True)  # Entregable, Feedback, Asesoría, Agenda, Contenidos…
    tarea = Required(str, 600)
    clave = Required(str, 600)  # el renglón sin marcas: la misma clave que el tilde
    marca = Optional(str, nullable=True)  # lo que va adelante tal cual: "⚠️ ⏳ 1d 9h"
    alerta = Required(bool, default=False)  # ⚠️
    reloj = Required(bool, default=False)  # ⏳
    espera_horas = Optional(float, nullable=True)  # 1d 9h → 33
    origen_mensaje_id = Optional(int, nullable=True)  # último mensaje del cliente antes del update
    origen_en = Optional(datetime, nullable=True)


class CierreEnvio(db.Entity):
    """El formulario de cierre de mes que un admin mandó: a quiénes (los clientes con acceso en ese momento)
    y hasta cuándo tienen (3 días). Después del plazo, el cliente ve el cartel que vuelve hasta que lo llene."""

    _table_ = (DB_SCHEMA, "cierres_envios")

    periodo = PrimaryKey(str)  # "2026-10"
    admin_id = Required(int)
    enviado_en = Required(datetime, default=datetime.utcnow)
    vence_en = Required(datetime)
    destinatarios_json = Required(str)  # [cliente_id, ...]
    importado = Required(bool, default=False)  # traído del Typeform viejo: se ve en la carpeta, no se le pide a nadie


class CierreRespuesta(db.Entity):
    """Lo que respondió un cliente en el cierre de un mes: uno por creador si maneja varios (si lo llena
    alguien de su equipo, cuenta para el cliente). Con el primero ya no le queda pendiente."""

    _table_ = (DB_SCHEMA, "cierres_respuestas")

    id = PrimaryKey(int, auto=True)
    periodo = Required(str)
    cliente_id = Required(int, index=True)
    miembro_id = Optional(int, nullable=True)
    creador = Optional(str, default="")  # si el cliente maneja varios creadores, uno por cada uno ("" = el único)
    respuestas_json = Required(str)
    completado_en = Required(datetime, default=datetime.utcnow)
    composite_key(periodo, cliente_id, creador)


class CuelloDiagnostico(db.Entity):
    """Un diagnóstico de cuello de botella pedido desde la carpeta "Cuellos de botella": el cliente mandó un
    Loom con su traba, Jeremy (guía de ATV) arma el borrador, Juan lo corrige y lo aprueba. En paralelo el
    cerebro arma su propia versión sin que nadie la vea, para medir cuánto se parece a la final de Juan."""

    _table_ = (DB_SCHEMA, "cuellos_diagnosticos")

    id = PrimaryKey(int, auto=True)
    cliente_id = Required(int, index=True)
    admin_id = Required(int)  # quién lo pidió
    loom_url = Optional(str, nullable=True)
    contexto = Optional(str, nullable=True)  # lo que escribió el coach en una línea
    transcripcion = Optional(str, nullable=True)
    # pidiendo → esperando (Jeremy lo tiene) → borrador (volvió) → aprobado; error si algo falló
    estado = Required(str, default="pidiendo")
    error = Optional(str, nullable=True)
    token = Required(str, unique=True)  # va en la dirección de vuelta de Jeremy
    version_jeremy = Optional(str, nullable=True)
    capturas_jeremy = Optional(str, nullable=True)  # lo que devolvió Jeremy antes de ubicar las capturas
    version_cerebro = Optional(str, nullable=True)  # se muestra recién cuando Juan aprueba
    version_final = Optional(str, nullable=True)
    coincidencia_jeremy = Optional(float, nullable=True)  # 0..1 contra la final de Juan
    coincidencia_cerebro = Optional(float, nullable=True)
    doc_url = Optional(str, nullable=True)  # el Google Doc que se le mandó al cliente
    # El borrador reescrito con la voz del coach, antes de que Juan lo corrija: la base contra la que aprende la neurona.
    version_tono = Optional(str, nullable=True)
    tono_admin_id = Optional(int, nullable=True)
    formato = Optional(str, nullable=True, default="cuello")  # cuello · historias · reels · llamada · setting · embudo
    nota = Optional(str, nullable=True)  # lo que agrega el coach junto al Loom (va al final de la transcripción)
    aprobado_por = Optional(int, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    respondido_en = Optional(datetime, nullable=True)
    aprobado_en = Optional(datetime, nullable=True)


class CuelloLeccion(db.Entity):
    """Lo que aprendió la neurona de una corrección de Juan: va en cada pedido siguiente (a Jeremy y al
    cerebro). Juan la escribe o acepta la que propone la IA al aprobar."""

    _table_ = (DB_SCHEMA, "cuellos_lecciones")

    id = PrimaryKey(int, auto=True)
    diagnostico_id = Required(int, index=True)
    seccion = Required(str)
    antes = Optional(str, nullable=True)
    despues = Optional(str, nullable=True)
    texto = Required(str)
    activa = Required(bool, default=True)
    creado_en = Required(datetime, default=datetime.utcnow)


class PilotoConfig(db.Entity):
    """Cómo responde el piloto en nombre de cada persona del equipo. modo: "apagado", "borrador" (la IA
    deja la respuesta escrita y la persona la manda) o "automatico" (la manda sola). bloqueados_json: los
    temas que nunca salen solos aunque esté en automático: quedan como borrador "para vos"."""

    _table_ = (DB_SCHEMA, "piloto_config")

    admin_id = PrimaryKey(int)
    modo = Required(str, default="apagado")
    bloqueados_json = Optional(str, nullable=True)
    actualizado_en = Required(datetime, default=datetime.utcnow)
    actualizado_por = Optional(int, nullable=True)


class PilotoBorrador(db.Entity):
    """Cada respuesta que escribió el piloto. estado: "pendiente" (esperando a la persona), "enviado" (tal
    cual), "editado" (la cambió antes de mandarla), "descartado", "automatico" (salió solo) o "vencido" (el
    cliente siguió escribiendo o alguien contestó a mano antes). Lo que se mandó de verdad enseña la voz."""

    _table_ = (DB_SCHEMA, "piloto_borradores")

    id = PrimaryKey(int, auto=True)
    canal_id = Required(int, index=True)
    admin_id = Required(int, index=True)  # quien contesta (y en cuyo nombre sale)
    voz_id = Optional(int, nullable=True)  # con la voz de quién se escribió (la que eligió para el Tab)
    hasta_mensaje_id = Required(int)  # el último mensaje del cliente que contesta
    texto = Required(str)
    tema = Optional(str, nullable=True)  # dato, estrategia, plata, baja_o_queja, otro
    seguro = Required(bool, default=True)
    para_vos = Required(bool, default=False)  # en automático, no salió solo por el tema o la duda
    motivo = Optional(str, nullable=True)
    fuentes_json = Optional(str, nullable=True)  # qué usó: onboarding, llamadas, clases
    estado = Required(str, default="pendiente")
    mensaje_id = Optional(int, nullable=True, index=True)  # el mensaje que salió
    texto_final = Optional(str, nullable=True)
    cambio_pct = Optional(int, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    resuelto_en = Optional(datetime, nullable=True)


class ClaveLeverage(db.Entity):
    """La clave personal con la que el ATV Leverage de alguien del equipo lee el classroom (la API de agentes).
    Sale de "Entrar con el classroom" en Leverage: la persona acepta acá y su Leverage queda con su clave. Solo se
    guarda el sha256. Se corta desde el mismo Leverage (desconectar) o si la persona deja el equipo."""

    _table_ = (DB_SCHEMA, "claves_leverage")

    id = PrimaryKey(int, auto=True)
    admin_id = Required(int, index=True)
    sha256 = Required(str, unique=True)
    creada_en = Required(datetime, default=datetime.utcnow)
    usada_en = Optional(datetime, nullable=True)
    revocada_en = Optional(datetime, nullable=True)


class CodigoLeverage(db.Entity):
    """El código de un solo uso que el classroom le pasa a Leverage después de que la persona aceptó. Leverage lo
    cambia por la clave. Dura 5 minutos y está atado a la dirección de vuelta que pidió ese Leverage."""

    _table_ = (DB_SCHEMA, "codigos_leverage")

    id = PrimaryKey(int, auto=True)
    admin_id = Required(int)
    sha256 = Required(str, unique=True)
    vuelta = Required(str)
    creado_en = Required(datetime, default=datetime.utcnow)
    usado_en = Optional(datetime, nullable=True)


class SeguimientoEnvio(db.Entity):
    """Un mensaje de #seguimiento (la pantalla de Mauri): a nombre de otra cuenta del equipo, a canales de
    la comunidad o al chat de cada cliente de una oferta. Sale en el momento o programado (`cuando`)."""

    _table_ = (DB_SCHEMA, "seguimiento_envios")

    id = PrimaryKey(int, auto=True)
    creado_por = Required(int)  # quien lo armó (Mauri)
    cuenta_id = Required(int)  # a nombre de quién sale
    destino_json = Required(str)  # {"donde": "canal"|"chat", "canales": [...], "ofertas": [...], "clientes": [...]}
    texto = Required(str)  # todos los globitos juntos (para la lista de envíos)
    mensajes_json = Optional(str, nullable=True)  # modo secuencia: ["globito 1", "globito 2", ...] en ese orden
    cuando = Required(datetime)  # UTC; si ya pasó, sale en la próxima vuelta
    estado = Required(str, default="pendiente")  # pendiente · enviando · enviado · cancelado · error
    enviados = Required(int, default=0)
    error = Optional(str, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    enviado_en = Optional(datetime, nullable=True)


class FlexWin(db.Entity):
    """Monday Flex: un mensaje del canal #wins ya revisado. `cuenta` dice si suma al rango del cliente (el de la
    cuenta: lo que escribe su equipo también es suyo). Lo decide la IA (`origen` "ia") y el equipo lo puede
    corregir (`origen` "equipo", con quién lo hizo): eso ya no lo vuelve a tocar la IA, aunque se edite."""

    _table_ = (DB_SCHEMA, "flex_wins")

    mensaje_id = PrimaryKey(int)
    cliente_id = Required(int, index=True)
    cuenta = Required(bool, default=False)
    # Cuántas wins distintas trae el mensaje ("Win 1… Win 2…" suman por separado). Vacío = leído antes de que
    # existiera: cuenta 1 y la IA lo vuelve a leer una vez para saber cuántas son.
    cantidad = Optional(int, nullable=True)
    regla = Optional(int, nullable=True)  # con qué versión de la regla la leyó la IA (flex_service.REGLA)
    resumen = Optional(str, nullable=True)  # la win en pocas palabras ("cerró 3 ventas por cuotas")
    motivo = Optional(str, nullable=True)  # por qué cuenta o no (lo ve el equipo)
    origen = Required(str, default="ia")  # ia · equipo
    decidido_por = Optional(int, nullable=True)  # admin que la corrigió
    revisado_en = Required(datetime, default=datetime.utcnow)


class JuanPedido(db.Entity):
    """Un pedido a Juan AI en un chat de cliente: alguien del equipo tocó "Que conteste Juan AI" (modo "borrador")
    o "Abrir en Juan AI" (modo "abrir"), o lo armó solo un trigger de su Juan AI (origen "sin_respuesta"). Lo toma
    la app de Juan AI de esa persona, con su clave personal: si está cerrada, el pedido espera. estado: "pendiente",
    "tomado", "listo" (dejó el borrador o abrió el chat), "error" o "vencido" (pasó un día sin que nadie lo tome)."""

    _table_ = (DB_SCHEMA, "juan_pedidos")

    id = PrimaryKey(int, auto=True)
    canal_id = Required(int, index=True)
    admin_id = Required(int, index=True)  # quien lo pidió: el borrador sale a su nombre
    modo = Required(str, default="borrador")
    origen = Required(str, default="boton")
    estado = Required(str, default="pendiente")
    borrador_id = Optional(int, nullable=True)
    error = Optional(str, nullable=True)
    creado_en = Required(datetime, default=datetime.utcnow)
    tomado_en = Optional(datetime, nullable=True)
    listo_en = Optional(datetime, nullable=True)
