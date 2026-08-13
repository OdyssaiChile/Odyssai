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
    equipo: 'Equipo',
    ajustes: 'Ajustes',
    secciones: 'Secciones',
    cambiarIdioma: 'Cambiar idioma',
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
    equipo: 'Team',
    ajustes: 'Settings',
    secciones: 'Sections',
    cambiarIdioma: 'Change language',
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
