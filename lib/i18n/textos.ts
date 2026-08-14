/**
 * Textos de la interfaz, en español y en inglés.
 *
 * Dos decisiones importantes detrás de este archivo:
 *
 *   · Los textos están escritos a mano, no traducidos al vuelo por un modelo.
 *     Traducir en tiempo de ejecución cuesta dinero en cada carga, agrega
 *     demora, produce terminología distinta en cada pantalla y deja la
 *     interfaz a medias si el servicio falla.
 *
 *   · El español es el original y el inglés la traducción. El producto se
 *     vende en Chile; el inglés existe para socios, inversionistas y clínicas
 *     con equipo extranjero.
 *
 * El tipo `Textos` se deriva del diccionario español, así que si se agrega una
 * frase y falta su versión en inglés, el proyecto deja de compilar.
 */

export const IDIOMAS = ['es', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];

export const IDIOMA_POR_DEFECTO: Idioma = 'es';

export const NOMBRE_IDIOMA: Record<Idioma, string> = {
  es: 'Español',
  en: 'English',
};

const es = {
  marca: {
    lema: 'Concéntrate en tus metas. El resto lo hacemos nosotros.',
  },

  navegacion: {
    inicio: 'Inicio',
    conversaciones: 'Conversaciones',
    agenda: 'Agenda',
    pacientes: 'Pacientes',
    campanas: 'Campañas',
    actividad: 'Actividad',
    estadisticas: 'Estadísticas',
    equipo: 'Equipo',
    ajustes: 'Ajustes',
    secciones: 'Secciones',
    cambiarIdioma: 'Cambiar idioma',
    cerrarSesion: 'Cerrar sesión',
    cambiarClinica: 'Cambiar de clínica',
  },

  roles: {
    propietario: 'Propietaria',
    admin: 'Administradora',
    agente: 'Equipo',
    lectura: 'Solo lectura',
  },

  entrar: {
    titulo: 'Entra a tu clínica',
    subtitulo: 'Te enviamos un enlace al correo. Sin contraseñas.',
    correo: 'Correo electrónico',
    marcador: 'tu@clinica.cl',
    enviar: 'Enviar enlace',
    enviando: 'Enviando…',
    revisaCorreo: 'Revisa tu correo',
    revisaCorreoDetalle: 'Abre el enlace desde este mismo dispositivo.',
    errorEnvio: 'No pudimos enviar el enlace. Revisa el correo e inténtalo otra vez.',
  },

  crearClinica: {
    titulo: 'Crea tu clínica',
    subtitulo:
      'Con esto ya puedes empezar. Las prestaciones, el equipo y el WhatsApp se configuran después.',
    nombre: 'Nombre de la clínica',
    nombreAyuda: 'Es el nombre que verán tus pacientes.',
    razonSocial: 'Razón social',
    razonSocialAyuda: 'Opcional. Aparecerá en las boletas.',
    tipo: 'Tipo de clínica',
    dental: 'Dental',
    estetica: 'Estética',
    otro: 'Otra',
    crear: 'Crear clínica',
    error: 'No pudimos crearla. Revisa los datos e inténtalo otra vez.',
  },

  inicio: {
    horasHoy: 'Horas de hoy',
    esperando: 'Esperando respuesta',
    atendidoSemana: 'Atendido esta semana',
    agendaDeHoy: 'Agenda de hoy',
    verAgenda: 'Ver la agenda',
    abrirConversaciones: 'Abrir conversaciones',
    diaLibre: 'El día está libre',
    diaLibreDetalle:
      'Cuando alguien reserve una hora, aparecerá aquí con su nombre y el tratamiento.',
    agendarHora: 'Agendar una hora',
    todoRespondido: 'Todo respondido',
    confirmada: 'Confirmada',
    porConfirmar: 'Por confirmar',
    soloPlantilla: 'Solo plantilla',
    sinLeer: 'sin leer',
  },

  conversaciones: {
    titulo: 'Conversaciones',
    abiertas: 'abiertas',
    sinConversaciones: 'Sin conversaciones',
    elegirUna: 'Elige una conversación',
    elegirUnaDetalle:
      'Selecciona a alguien de la lista para ver el historial y responder.',
    sinMensajes: 'sin mensajes',
    soloPlantilla: 'Solo plantilla',
    aunSinMensajes: 'Aún no hay mensajes en esta conversación.',
    verAnteriores: 'Ver mensajes anteriores',
    cargando: 'Cargando…',
    noSeEnvio: 'no se envió',
    asistente: 'asistente',
    proximaHora: 'Próxima hora',
    sinHoras: 'Sin horas agendadas',
    soloLectura: 'Tu rol permite ver esta conversación, pero no responder.',
  },

  redactor: {
    borrador: 'Borrador del asistente',
    borradorEditado: 'Borrador del asistente · editado',
    descartar: 'Descartar y escribir de cero',
    marcador: 'Escribe tu respuesta…',
    etiquetaCampo: 'Escribe tu respuesta',
    enviar: 'Enviar',
    enviarTalCual: 'Enviar tal cual',
    enviando: 'Enviando…',
    atajo: 'Ctrl + Enter para enviar',
    ventanaCerrada: 'Ventana cerrada',
    sinPlantillas:
      'Todavía no tienes plantillas aprobadas. Se crean en Ajustes y las revisa Meta antes de poder usarlas.',
    enviarPlantilla: 'Enviar plantilla',
    errorGenerico: 'No pudimos enviar el mensaje.',
  },


  agenda: {
    titulo: 'Agenda',
    hoy: 'Hoy',
    anterior: 'Día anterior',
    siguiente: 'Día siguiente',
    sinCitas: 'No hay horas para este día',
    sinCitasDetalle: 'Cuando alguien reserve, aparecerá aquí con su nombre y el tratamiento.',
    todasLasSedes: 'Todas las sedes',
    todosProfesionales: 'Todos los profesionales',
    pendiente: 'Pendiente',
    confirmada: 'Confirmada',
    llego: 'Llegó',
    atendida: 'Atendida',
    noAsistio: 'No asistió',
    cancelada: 'Cancelada',
    sinProfesionales: 'Todavía no hay profesionales',
    sinProfesionalesDetalle: 'Agrega al equipo clínico en Ajustes para poder agendar horas.',
    ocupacion: 'ocupación',
    libres: 'horas libres',
  },

  plantillas: {
    titulo: 'Plantillas',
    subtitulo:
      'Sirven para retomar una conversación cuando pasaron más de 24 horas. Meta revisa cada una antes de habilitarla.',
    nueva: 'Nueva plantilla',
    nombre: 'Nombre interno',
    nombreAyuda: 'Solo minúsculas, números y guion bajo. Así lo exige Meta.',
    categoria: 'Categoría',
    utilidad: 'Utilidad',
    marketing: 'Marketing',
    cuerpo: 'Mensaje',
    cuerpoAyuda: 'Usa {{1}}, {{2}} para los datos que cambian en cada envío.',
    guardar: 'Guardar y enviar a revisión',
    guardando: 'Guardando…',
    pendiente: 'En revisión',
    aprobada: 'Aprobada',
    rechazada: 'Rechazada',
    pausada: 'Pausada',
    sinPlantillas: 'Todavía no hay plantillas',
    sinPlantillasDetalle: 'Crea la primera para poder retomar conversaciones antiguas.',
    error: 'No pudimos guardarla. Revisa el nombre y el texto.',
  },


  reserva: {
    titulo: 'Reservar una hora',
    paciente: 'Paciente',
    buscarPaciente: 'Buscar por nombre, teléfono o RUT',
    nuevoPaciente: 'Es alguien nuevo',
    nombre: 'Nombre',
    apellido: 'Apellido',
    telefono: 'Teléfono',
    prestacion: 'Prestación',
    profesional: 'Profesional',
    cualquiera: 'El primero disponible',
    horasLibres: 'Horas libres',
    sinHoras: 'No quedan horas libres en los próximos días',
    sinHorasDetalle: 'Revisa el horario del profesional en Ajustes, o prueba con otra prestación.',
    reservar: 'Reservar',
    reservando: 'Reservando…',
    reservada: 'Hora reservada',
    ocupada: 'Esa hora se acaba de ocupar. Estas quedan libres:',
    noDisponible: 'El profesional no está disponible en ese horario.',
    elegirPaciente: 'Elige o crea un paciente para continuar',
    elegirPrestacion: 'Elige una prestación para ver las horas libres',
  },

  pacientes: {
    titulo: 'Pacientes',
    buscar: 'Buscar por nombre, teléfono o RUT',
    nuevo: 'Nuevo paciente',
    sinResultados: 'Sin resultados',
    sinResultadosDetalle: 'Prueba con otro nombre, o crea la ficha si es alguien nuevo.',
    sinPacientes: 'Todavía no hay pacientes',
    sinPacientesDetalle: 'Se crean solos cuando alguien escribe por WhatsApp, o los puedes agregar a mano.',
    datos: 'Datos',
    historial: 'Historial',
    notas: 'Notas',
    proximaHora: 'Próxima hora',
    ultimaVisita: 'Última visita',
    sinVisitas: 'Sin visitas registradas',
    sinCerrar: 'Falta marcar si asistió',
    totalCitas: 'Horas registradas',
    escribirNota: 'Escribe una nota…',
    agregarNota: 'Agregar nota',
    notaClinica: 'Nota clínica',
    notaGeneral: 'Nota general',
    sinNotas: 'Todavía no hay notas',
    consentimiento: 'Consentimiento de marketing',
    otorgado: 'Otorgado',
    sinConsentimiento: 'No otorgado',
    guardar: 'Guardar',
    guardando: 'Guardando…',
    abrirConversacion: 'Abrir conversación',
  },

  whatsapp: {
    titulo: 'WhatsApp',
    subtitulo:
      'OdyssAI provee el número y se encarga del trámite con Meta. Tú no tienes que crear ninguna cuenta.',
    pendiente: 'En proceso de conexión',
    pendienteDetalle:
      'Estamos gestionando la habilitación de tu número con Meta. Te avisamos apenas quede listo; suele tomar entre 1 y 3 días hábiles.',
    conectado: 'Conectado',
    desconectado: 'Desconectado',
    errorEstado: 'Con problemas',
    numero: 'Número',
    nombreVerificado: 'Nombre que ven tus pacientes',
    sinCanal: 'Todavía no tienes WhatsApp conectado',
    sinCanalDetalle:
      'Escríbenos y coordinamos la habilitación. Puedes usar un número nuevo o mantener el que ya tienes.',
    solicitar: 'Solicitar mi número',
    solicitado: 'Solicitud enviada. Te contactamos dentro del día hábil.',
  },



  prestaciones: {
    titulo: 'Prestaciones',
    subtitulo: 'Los tratamientos que ofrece la clínica. La duración y el buffer determinan los huecos de la agenda.',
    nueva: 'Nueva prestación',
    nombre: 'Nombre',
    duracion: 'Duración (min)',
    buffer: 'Tiempo entre pacientes (min)',
    precio: 'Precio (CLP)',
    precioVisible: 'Mostrar precio al paciente',
    color: 'Color',
    guardar: 'Guardar',
    guardando: 'Guardando…',
    editar: 'Editar',
    sinPrestaciones: 'Todavía no hay prestaciones',
    sinPrestacionesDetalle: 'Sin prestaciones la agenda no puede funcionar. Crea la primera para empezar a agendar.',
    error: 'No pudimos guardarla. Revisa los datos.',
    eliminada: 'Prestación desactivada',
  },

  equipoClinico: {
    titulo: 'Equipo clínico',
    subtitulo: 'Los profesionales que atienden pacientes. Cada uno tiene su propio horario.',
    nuevo: 'Nuevo profesional',
    nombre: 'Nombre',
    tratamiento: 'Tratamiento (Dr., Dra., etc.)',
    color: 'Color en la agenda',
    guardar: 'Guardar',
    guardando: 'Guardando…',
    sinProfesionales: 'Todavía no hay profesionales',
    sinProfesionalesDetalle: 'Sin profesionales no se pueden agendar horas. Agrega al primero.',
    error: 'No pudimos guardarla. Revisa los datos.',
    prestacionesAsignadas: 'Prestaciones que atiende',
  },


  perfil: {
    titulo: 'Perfil de la clínica',
    subtitulo: 'Esto es lo que el asistente sabe de ustedes. Mientras más completo, mejor responde.',
    descripcion: 'Descripción',
    descripcionAyuda: 'Qué hace la clínica, qué la distingue, para quién es. Escribe como se lo contarías a un paciente nuevo.',
    historia: 'Trayectoria',
    historiaAyuda: 'Desde cuándo, cuántos pacientes, certificaciones. Opcional.',
    equipo: 'Equipo',
    equipoAyuda: 'Quiénes atienden y en qué. El asistente los nombra cuando corresponde.',
    sitioWeb: 'Sitio web',
    tono: 'Cómo debe hablar el asistente',
    tonoAyuda: 'Ejemplos: cercano y tranquilizador · directo y breve · formal.',
    horarioAtencion: 'Horario de atención',
    horarioAyuda: 'El que ve el paciente. Las horas agendables salen del horario de cada profesional.',
    telefonoUrgencias: 'Teléfono de urgencias',
    guardar: 'Guardar',
    guardando: 'Guardando…',
    guardado: 'Guardado',
    completado: 'completo',
    preguntas: 'Preguntas frecuentes',
    preguntasSubtitulo: 'El asistente responde estas tal cual, sin inventar. Es la forma más directa de controlar qué se dice sobre precios y requisitos.',
    pregunta: 'Pregunta',
    respuesta: 'Respuesta',
    agregarPregunta: 'Agregar pregunta',
    sinPreguntas: 'Todavía no hay preguntas frecuentes',
    sinPreguntasDetalle: 'Agrega al menos tres: precios, formas de pago y cómo agendar son las que más llegan.',
  },

  actividad: {
    titulo: 'Actividad',
    subtitulo: 'Todo lo que OdyssAI gestiona: horas, recordatorios, borradores y avisos.',
    todo: 'Todo',
    citas: 'Horas',
    recordatorios: 'Recordatorios',
    borradores: 'Borradores',
    escaladas: 'Avisos',
    sinActividad: 'Todavía no hay actividad',
    sinActividadDetalle: 'Cuando alguien escriba o se agende una hora, aparecerá aquí.',
    pendiente: 'Pendiente',
    hoy: 'Hoy',
    proximo: 'Próximo',
    pasado: 'Pasado',
  },

  ausencia: {
    titulo: 'Modo ausencia',
    subtitulo: 'Cuando no hay nadie, el asistente contesta. Tú decides hasta dónde.',
    activo: 'Activo',
    inactivo: 'Inactivo',
    activar: 'Activar',
    desactivar: 'Desactivar',
    desde: 'Desde',
    hasta: 'Hasta',
    hastaAyuda: 'Se apaga solo en esta fecha. Más seguro que depender de acordarse.',
    bienvenida: 'Primer mensaje',
    bienvenidaAyuda: 'Lo recibe quien escriba. Después el asistente responde con el perfil de la clínica.',
    permisos: 'Qué puede hacer sin preguntar',
    darPrecios: 'Dar precios del listado',
    agendar: 'Agendar horas',
    reagendar: 'Cambiar horas ya tomadas',
    avisarA: 'A quién avisar ante una urgencia',
    avisarAyuda: 'Si lo dejas vacío, se avisa a quienes tengan rol de propietaria.',
    siempre: 'Esto pasa siempre, actives lo que actives',
    siempreEscala: 'Ante dolor, sangrado, una reacción o si piden hablar con una persona, el asistente no responde: avisa al equipo.',
    siempreSalud: 'El asistente nunca da diagnósticos ni opina sobre síntomas.',
    guardar: 'Guardar',
    guardando: 'Guardando…',
  },

  estadisticas: {
    titulo: 'Estadísticas',
    subtitulo: 'Cómo va la clínica. Los números salen de la actividad real, no de estimaciones.',
    periodo7: '7 días',
    periodo30: '30 días',
    periodo90: '90 días',
    conversaciones: 'Conversaciones',
    pacientesNuevos: 'Pacientes nuevos',
    horasAgendadas: 'Horas agendadas',
    inasistencias: 'Inasistencias',
    tasaRespuesta: 'Respondidas',
    borradoresAceptados: 'Borradores aceptados',
    ingresos: 'Atendido',
    sinDatos: 'Todavía no hay suficientes datos',
    sinDatosDetalle: 'Los gráficos se construyen con la actividad real. Aparecerán solos.',
    mejoresHoras: 'Cuándo escriben tus pacientes',
    vsAnterior: 'vs. periodo anterior',
  },

  puestaEnMarcha: {
    titulo: 'Puesta en marcha',
    subtitulo: 'Lo que falta para que la clínica funcione sola.',
    listo: 'listo',
    perfil: 'Describir la clínica',
    perfilDetalle: 'Sin esto el asistente responde genérico.',
    prestaciones: 'Cargar prestaciones',
    prestacionesDetalle: 'Sin prestaciones no se puede agendar.',
    equipoClinico: 'Agregar al equipo clínico',
    equipoClinicoDetalle: 'Quién atiende y qué atiende.',
    horarios: 'Definir horarios',
    horariosDetalle: 'De ahí salen las horas disponibles.',
    whatsapp: 'Conectar WhatsApp',
    whatsappDetalle: 'Lo gestionamos nosotros; tú solo lo pides.',
    preguntasPaso: 'Escribir preguntas frecuentes',
    preguntasPasoDetalle: 'Al menos tres. Precios, pagos y cómo agendar.',
    ir: 'Ir',
    todoListo: 'Todo listo',
    todoListoDetalle: 'La clínica está configurada. El asistente ya puede trabajar.',
  },

  canales: {
    todos: 'Todos',
    whatsapp: 'WhatsApp',
    instagram: 'Instagram',
    email: 'Correo',
  },







  errores: {
    titulo: 'Algo salió mal',
    detalle: 'No pudimos cargar esta pantalla. Ya quedó registrado; vuelve a intentarlo.',
    reintentar: 'Reintentar',
    volver: 'Volver al inicio',
    noEncontrado: 'No encontramos esta página',
    noEncontradoDetalle: 'Puede que el enlace esté antiguo o que no tengas acceso.',
    enCamino: 'En camino',
    enCaminoDetalle: 'Esta sección todavía no está disponible. Te avisamos apenas quede lista.',
  },

  etapas: {
    contacto: 'Contacto',
    interesado: 'Interesado',
    paciente: 'Paciente',
    inactivo: 'Inactivo',
    bloqueado: 'Bloqueado',
  },
};

/**
 * La forma del diccionario, con los textos como cadenas cualquiera.
 *
 * Sin este paso, TypeScript tomaría las frases en español como el único valor
 * válido y rechazaría la traducción. Lo que interesa fijar es la estructura:
 * que ninguna clave falte ni sobre en el inglés.
 */
export type Textos = {
  [Seccion in keyof typeof es]: { [Clave in keyof (typeof es)[Seccion]]: string };
};

const en: Textos = {
  marca: {
    lema: 'Focus on your goals. We handle the rest.',
  },

  navegacion: {
    inicio: 'Home',
    conversaciones: 'Conversations',
    agenda: 'Schedule',
    pacientes: 'Patients',
    campanas: 'Campaigns',
    actividad: 'Activity',
    estadisticas: 'Stats',
    equipo: 'Team',
    ajustes: 'Settings',
    secciones: 'Sections',
    cambiarIdioma: 'Change language',
    cerrarSesion: 'Sign out',
    cambiarClinica: 'Switch clinic',
  },

  roles: {
    propietario: 'Owner',
    admin: 'Administrator',
    agente: 'Team member',
    lectura: 'Read only',
  },

  entrar: {
    titulo: 'Sign in to your clinic',
    subtitulo: "We'll email you a link. No passwords.",
    correo: 'Email address',
    marcador: 'you@clinic.com',
    enviar: 'Send link',
    enviando: 'Sending…',
    revisaCorreo: 'Check your email',
    revisaCorreoDetalle: 'Open the link from this same device.',
    errorEnvio: "We couldn't send the link. Check the address and try again.",
  },

  crearClinica: {
    titulo: 'Create your clinic',
    subtitulo:
      'This is enough to get started. Services, team and WhatsApp are set up afterwards.',
    nombre: 'Clinic name',
    nombreAyuda: 'This is the name your patients will see.',
    razonSocial: 'Legal name',
    razonSocialAyuda: 'Optional. It will appear on invoices.',
    tipo: 'Type of clinic',
    dental: 'Dental',
    estetica: 'Aesthetics',
    otro: 'Other',
    crear: 'Create clinic',
    error: "We couldn't create it. Check the details and try again.",
  },

  inicio: {
    horasHoy: "Today's appointments",
    esperando: 'Awaiting reply',
    atendidoSemana: 'Seen this week',
    agendaDeHoy: "Today's schedule",
    verAgenda: 'Open schedule',
    abrirConversaciones: 'Open conversations',
    diaLibre: 'The day is clear',
    diaLibreDetalle:
      "When someone books, they'll show up here with their name and treatment.",
    agendarHora: 'Book an appointment',
    todoRespondido: 'All caught up',
    confirmada: 'Confirmed',
    porConfirmar: 'To confirm',
    soloPlantilla: 'Template only',
    sinLeer: 'unread',
  },

  conversaciones: {
    titulo: 'Conversations',
    abiertas: 'open',
    sinConversaciones: 'No conversations',
    elegirUna: 'Pick a conversation',
    elegirUnaDetalle: 'Select someone from the list to see the history and reply.',
    sinMensajes: 'no messages',
    soloPlantilla: 'Template only',
    aunSinMensajes: 'No messages in this conversation yet.',
    verAnteriores: 'Load earlier messages',
    cargando: 'Loading…',
    noSeEnvio: 'not delivered',
    asistente: 'assistant',
    proximaHora: 'Next appointment',
    sinHoras: 'Nothing booked',
    soloLectura: 'Your role lets you read this conversation, but not reply.',
  },

  redactor: {
    borrador: 'Assistant draft',
    borradorEditado: 'Assistant draft · edited',
    descartar: 'Discard and write from scratch',
    marcador: 'Write your reply…',
    etiquetaCampo: 'Write your reply',
    enviar: 'Send',
    enviarTalCual: 'Send as is',
    enviando: 'Sending…',
    atajo: 'Ctrl + Enter to send',
    ventanaCerrada: 'Window closed',
    sinPlantillas:
      "You don't have approved templates yet. They're created in Settings and Meta reviews them before you can use them.",
    enviarPlantilla: 'Send template',
    errorGenerico: "We couldn't send the message.",
  },


  agenda: {
    titulo: 'Schedule',
    hoy: 'Today',
    anterior: 'Previous day',
    siguiente: 'Next day',
    sinCitas: 'Nothing booked for this day',
    sinCitasDetalle: 'When someone books, they show up here with their name and treatment.',
    todasLasSedes: 'All locations',
    todosProfesionales: 'All practitioners',
    pendiente: 'Pending',
    confirmada: 'Confirmed',
    llego: 'Arrived',
    atendida: 'Seen',
    noAsistio: 'No show',
    cancelada: 'Cancelled',
    sinProfesionales: 'No practitioners yet',
    sinProfesionalesDetalle: 'Add your clinical team in Settings to start booking.',
    ocupacion: 'booked',
    libres: 'slots free',
  },

  plantillas: {
    titulo: 'Templates',
    subtitulo:
      'Used to resume a conversation after more than 24 hours. Meta reviews each one before enabling it.',
    nueva: 'New template',
    nombre: 'Internal name',
    nombreAyuda: 'Lowercase, numbers and underscores only. Meta requires it.',
    categoria: 'Category',
    utilidad: 'Utility',
    marketing: 'Marketing',
    cuerpo: 'Message',
    cuerpoAyuda: 'Use {{1}}, {{2}} for details that change on each send.',
    guardar: 'Save and submit for review',
    guardando: 'Saving…',
    pendiente: 'Under review',
    aprobada: 'Approved',
    rechazada: 'Rejected',
    pausada: 'Paused',
    sinPlantillas: 'No templates yet',
    sinPlantillasDetalle: 'Create the first one to resume older conversations.',
    error: "We couldn't save it. Check the name and the text.",
  },


  reserva: {
    titulo: 'Book an appointment',
    paciente: 'Patient',
    buscarPaciente: 'Search by name, phone or ID',
    nuevoPaciente: 'Someone new',
    nombre: 'First name',
    apellido: 'Last name',
    telefono: 'Phone',
    prestacion: 'Service',
    profesional: 'Practitioner',
    cualquiera: 'First available',
    horasLibres: 'Open slots',
    sinHoras: 'No open slots in the coming days',
    sinHorasDetalle: "Check the practitioner's hours in Settings, or try another service.",
    reservar: 'Book',
    reservando: 'Booking…',
    reservada: 'Appointment booked',
    ocupada: 'That slot was just taken. These are still open:',
    noDisponible: 'The practitioner is not available at that time.',
    elegirPaciente: 'Pick or create a patient to continue',
    elegirPrestacion: 'Pick a service to see open slots',
  },

  pacientes: {
    titulo: 'Patients',
    buscar: 'Search by name, phone or ID',
    nuevo: 'New patient',
    sinResultados: 'No results',
    sinResultadosDetalle: 'Try another name, or create the record if they are new.',
    sinPacientes: 'No patients yet',
    sinPacientesDetalle: 'They appear on their own when someone messages on WhatsApp, or you can add them manually.',
    datos: 'Details',
    historial: 'History',
    notas: 'Notes',
    proximaHora: 'Next appointment',
    ultimaVisita: 'Last visit',
    sinVisitas: 'No visits on record',
    sinCerrar: 'Not marked as seen yet',
    totalCitas: 'Appointments on record',
    escribirNota: 'Write a note…',
    agregarNota: 'Add note',
    notaClinica: 'Clinical note',
    notaGeneral: 'General note',
    sinNotas: 'No notes yet',
    consentimiento: 'Marketing consent',
    otorgado: 'Granted',
    sinConsentimiento: 'Not granted',
    guardar: 'Save',
    guardando: 'Saving…',
    abrirConversacion: 'Open conversation',
  },

  whatsapp: {
    titulo: 'WhatsApp',
    subtitulo:
      'OdyssAI provides the number and handles the paperwork with Meta. You do not need to create any account.',
    pendiente: 'Connection in progress',
    pendienteDetalle:
      'We are getting your number approved with Meta. We will let you know as soon as it is ready; it usually takes 1 to 3 business days.',
    conectado: 'Connected',
    desconectado: 'Disconnected',
    errorEstado: 'Having trouble',
    numero: 'Number',
    nombreVerificado: 'Name your patients see',
    sinCanal: 'No WhatsApp connected yet',
    sinCanalDetalle:
      'Get in touch and we will arrange it. You can use a new number or keep the one you already have.',
    solicitar: 'Request my number',
    solicitado: 'Request sent. We will contact you within the business day.',
  },



  prestaciones: {
    titulo: 'Services',
    subtitulo: 'The treatments your clinic offers. Duration and buffer determine the schedule slots.',
    nueva: 'New service',
    nombre: 'Name',
    duracion: 'Duration (min)',
    buffer: 'Gap between patients (min)',
    precio: 'Price (CLP)',
    precioVisible: 'Show price to patient',
    color: 'Color',
    guardar: 'Save',
    guardando: 'Saving…',
    editar: 'Edit',
    sinPrestaciones: 'No services yet',
    sinPrestacionesDetalle: 'The schedule cannot work without services. Create the first one to start booking.',
    error: "We couldn't save it. Check the details.",
    eliminada: 'Service deactivated',
  },

  equipoClinico: {
    titulo: 'Clinical team',
    subtitulo: 'The practitioners who see patients. Each one has their own hours.',
    nuevo: 'New practitioner',
    nombre: 'Name',
    tratamiento: 'Title (Dr., etc.)',
    color: 'Color on the schedule',
    guardar: 'Save',
    guardando: 'Saving…',
    sinProfesionales: 'No practitioners yet',
    sinProfesionalesDetalle: 'Without practitioners you cannot book appointments. Add the first one.',
    error: "We couldn't save it. Check the details.",
    prestacionesAsignadas: 'Services they provide',
  },


  perfil: {
    titulo: 'Clinic profile',
    subtitulo: 'This is what the assistant knows about you. The more complete, the better it answers.',
    descripcion: 'Description',
    descripcionAyuda: 'What the clinic does, what sets it apart, who it is for. Write it as you would tell a new patient.',
    historia: 'Track record',
    historiaAyuda: 'Since when, how many patients, certifications. Optional.',
    equipo: 'Team',
    equipoAyuda: 'Who sees patients and for what. The assistant names them when relevant.',
    sitioWeb: 'Website',
    tono: 'How the assistant should speak',
    tonoAyuda: 'Examples: warm and reassuring · direct and brief · formal.',
    horarioAtencion: 'Opening hours',
    horarioAyuda: 'What the patient sees. Bookable slots come from each practitioner schedule.',
    telefonoUrgencias: 'Emergency phone',
    guardar: 'Save',
    guardando: 'Saving…',
    guardado: 'Saved',
    completado: 'complete',
    preguntas: 'Common questions',
    preguntasSubtitulo: 'The assistant answers these verbatim, no improvising. It is the most direct way to control what gets said about prices and requirements.',
    pregunta: 'Question',
    respuesta: 'Answer',
    agregarPregunta: 'Add question',
    sinPreguntas: 'No common questions yet',
    sinPreguntasDetalle: 'Add at least three: prices, payment methods and how to book are the most asked.',
  },

  actividad: {
    titulo: 'Activity',
    subtitulo: 'Everything OdyssAI handles: appointments, reminders, drafts and alerts.',
    todo: 'All',
    citas: 'Appointments',
    recordatorios: 'Reminders',
    borradores: 'Drafts',
    escaladas: 'Alerts',
    sinActividad: 'No activity yet',
    sinActividadDetalle: 'When someone writes or books, it shows up here.',
    pendiente: 'Pending',
    hoy: 'Today',
    proximo: 'Upcoming',
    pasado: 'Past',
  },

  ausencia: {
    titulo: 'Away mode',
    subtitulo: 'When nobody is in, the assistant replies. You decide how far it goes.',
    activo: 'Active',
    inactivo: 'Inactive',
    activar: 'Turn on',
    desactivar: 'Turn off',
    desde: 'From',
    hasta: 'Until',
    hastaAyuda: 'It switches off by itself on this date. Safer than relying on remembering.',
    bienvenida: 'First message',
    bienvenidaAyuda: 'Whoever writes gets this. After that the assistant replies using the clinic profile.',
    permisos: 'What it may do without asking',
    darPrecios: 'Quote listed prices',
    agendar: 'Book appointments',
    reagendar: 'Move existing appointments',
    avisarA: 'Who to alert on an urgent message',
    avisarAyuda: 'If left empty, owners get the alert.',
    siempre: 'This happens regardless of what you turn on',
    siempreEscala: 'On pain, bleeding, a reaction, or a request for a human, the assistant does not reply: it alerts the team.',
    siempreSalud: 'The assistant never diagnoses or comments on symptoms.',
    guardar: 'Save',
    guardando: 'Saving…',
  },

  estadisticas: {
    titulo: 'Statistics',
    subtitulo: 'How the clinic is doing. Figures come from real activity, not estimates.',
    periodo7: '7 days',
    periodo30: '30 days',
    periodo90: '90 days',
    conversaciones: 'Conversations',
    pacientesNuevos: 'New patients',
    horasAgendadas: 'Appointments booked',
    inasistencias: 'No-shows',
    tasaRespuesta: 'Answered',
    borradoresAceptados: 'Drafts accepted',
    ingresos: 'Seen',
    sinDatos: 'Not enough data yet',
    sinDatosDetalle: 'Charts are built from real activity. They will appear on their own.',
    mejoresHoras: 'When your patients write',
    vsAnterior: 'vs. previous period',
  },

  puestaEnMarcha: {
    titulo: 'Getting started',
    subtitulo: 'What is left for the clinic to run on its own.',
    listo: 'done',
    perfil: 'Describe the clinic',
    perfilDetalle: 'Without this the assistant answers generically.',
    prestaciones: 'Add services',
    prestacionesDetalle: 'No services means no booking.',
    equipoClinico: 'Add the clinical team',
    equipoClinicoDetalle: 'Who sees patients and for what.',
    horarios: 'Set schedules',
    horariosDetalle: 'Open slots come from here.',
    whatsapp: 'Connect WhatsApp',
    whatsappDetalle: 'We handle it; you just request it.',
    preguntasPaso: 'Write common questions',
    preguntasPasoDetalle: 'At least three. Prices, payment and how to book.',
    ir: 'Go',
    todoListo: 'All set',
    todoListoDetalle: 'The clinic is configured. The assistant can work now.',
  },

  canales: {
    todos: 'All',
    whatsapp: 'WhatsApp',
    instagram: 'Instagram',
    email: 'Email',
  },







  errores: {
    titulo: 'Something went wrong',
    detalle: "We couldn't load this screen. It's been logged; please try again.",
    reintentar: 'Try again',
    volver: 'Back to home',
    noEncontrado: "We couldn't find this page",
    noEncontradoDetalle: 'The link may be outdated, or you may not have access.',
    enCamino: 'On the way',
    enCaminoDetalle: 'This section is not available yet. We will let you know as soon as it is.',
  },

  etapas: {
    contacto: 'Lead',
    interesado: 'Interested',
    paciente: 'Patient',
    inactivo: 'Inactive',
    bloqueado: 'Blocked',
  },
};

export const DICCIONARIOS: Record<Idioma, Textos> = { es, en };

export function esIdioma(valor: string | undefined): valor is Idioma {
  return valor === 'es' || valor === 'en';
}
