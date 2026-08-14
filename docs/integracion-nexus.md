# De Nexus a OdyssAI — qué se rescata y qué no

Nexus tenía buenas ideas de producto atrapadas en una implementación que no
servía: una demo estática con datos falsos, restos en francés, y un carrusel de
"8 módulos" de los que uno solo existía.

Este documento decide, funcionalidad por funcionalidad, qué entra a OdyssAI y
bajo qué forma. La regla es simple: **entra la intención, no la implementación.**

---

## Lo que se rescata

### 1. Perfil de la clínica → el cerebro del asistente

Nexus lo llamaba "Perfil de empresa". Es lo más valioso que tenía, porque es de
donde el asistente saca su contexto: descripción, historia, equipo, tono, FAQ,
horarios de atención, documentos.

**En OdyssAI:** tabla `perfil_clinica`, una fila por organización. El asistente
la lee en cada borrador. Sin esto la IA responde genérico; con esto responde
como esa clínica.

Cambios respecto de Nexus:
- El "catálogo de productos" **no se duplica**: OdyssAI ya tiene `prestaciones`
  con duración, buffer y precio, que además alimentan la agenda. Nexus tenía
  ambos y se contradecían.
- Se agregan campos clínicos que Nexus no tenía y aquí importan:
  contraindicaciones y si la prestación requiere evaluación previa.

### 2. Mensajería unificada → un paciente, todos sus canales

Nexus prometía "1 perfil, 3 chats" (WhatsApp, Instagram, correo). La idea es
correcta: la recepción no debe adivinar por dónde escribió alguien.

**En OdyssAI:** `canales` ya existe; se extiende el enum de proveedor a
`instagram` y `email`. `conversaciones` ya es única por (canal, paciente), así
que un paciente puede tener varias y la bandeja las muestra juntas con el
origen marcado.

Lo que **no** se copia: los filtros por segmento mezclados con los filtros por
canal en la misma barra. Son dos ejes distintos y confundían.

### 3. Clientes & CRM → ya existe, mejor

Nexus tenía "fichas de cliente". OdyssAI tiene `pacientes` con consentimiento,
historial clínico, notas separadas por tipo y derechos ARCO. Es estrictamente
superior para una clínica.

**Lo único que falta y se agrega:** segmentos (nuevo, recurrente, VIP,
ocasional, perdido). En Nexus eran etiquetas manuales; aquí se **calculan** a
partir de citas y mensajes reales, porque una etiqueta que hay que mantener a
mano queda desactualizada en una semana.

### 4. Pilotaje → actividad del asistente

Nexus lo llamaba "Pilotaje Nexus: todo lo que Nexus gestiona por ti". Buena
idea: la clínica necesita ver qué hizo la IA sin revisar conversación por
conversación.

**En OdyssAI:** vista `actividad` que unifica citas, recordatorios, borradores
y envíos automáticos en una sola línea de tiempo, con su estado. No es una
tabla nueva: es una vista sobre lo que ya existe, para no duplicar la verdad.

### 5. Modo ausencia → sí, pero con límites clínicos

Nexus lo llamaba "Modo vacaciones" con permisos: confirmar pedidos, dar
precios, agendar, escalar urgencias, ofrecer descuentos.

**En OdyssAI:** tabla `modo_ausencia`, con los permisos adaptados al contexto
clínico. Diferencias que no son negociables:

- **No existe permiso para "confirmar pedidos"**. Una clínica no vende cajas.
- **Escalar urgencias es obligatorio, no opcional.** Si alguien escribe con
  dolor, sangrado o una reacción a un tratamiento, se avisa al equipo siempre.
  En Nexus era un interruptor que se podía apagar; en salud eso no se ofrece.
- **El asistente nunca opina sobre salud**, esté o no en modo ausencia.

### 6. Estadísticas → con la métrica que importa

Nexus mostraba conversaciones, clientes nuevos, tasa de respuesta, mejores
horas, preguntas frecuentes.

**En OdyssAI** se conservan, y se agrega la que decide la venta:
**inasistencias evitadas**. Una dental con 15 % de inasistencias pierde ~6
horas de sillón por semana. Esa cifra es el argumento comercial; las demás son
contexto.

Se descarta el "Resumen del día en audio": suena bien en una demo y nadie lo
escucha dos veces.

### 7. Tutorial → onboarding con verificación real

Nexus tenía 5 pasos con casillas que el usuario marcaba a mano ("Marcar como
hecho"). Eso miente: se puede completar el tutorial sin configurar nada.

**En OdyssAI:** los pasos se **verifican contra la base**. "Prestaciones
cargadas" se marca solo cuando hay prestaciones. No hay botón de marcar como
hecho.

---

## Lo que se descarta

| de Nexus | por qué no entra |
|---|---|
| Modo demo con datos falsos | Enseña una app que no existe. Si no hay datos, se dice. |
| Carrusel de "8 módulos" | Siete no existían. Prometer módulos vacíos quema la confianza. |
| Créditos de campaña (500/semana + "Impulsar 5€") | Segunda moneda encima del plan. El plan ya define los topes. |
| "Recuperación de carrito abandonado" | Una clínica no tiene carrito. El equivalente real es el recordatorio de cita. |
| Restos en francés (`#/vacances`, `Aprem`, `Récurrents`) | Vestigio de otro producto y otro mercado. |
| "Consejo Augus" | Referencias al desarrollador anterior dentro del producto. |
| Encabezados con emoji | El sistema de Felipe usa tipografía y color, no emoji. |
| Ruta por hash (`app.html#/crm`) | Una sola página que finge ser varias. No se puede compartir un enlace. |
| Selector de color de acento | Rompe el sistema de diseño que se pagó por definir. |
| "Exportar mis datos (próximamente)" | Un botón que no hace nada es peor que ausente. Y aquí ya funciona de verdad. |

---

## Lo que se agrega y Nexus no tenía

- **Consentimiento verificable** por propósito, con evidencia y revocación.
- **Contraindicaciones por prestación**, que el asistente debe respetar.
- **Escalada clínica obligatoria** ante señales de urgencia.
- **Segmentos calculados**, no etiquetados a mano.
- **Inasistencias evitadas** como métrica principal.

---

## Orden de construcción

1. Esquema: perfil, canales multi-origen, segmentos, ausencia, onboarding
2. El asistente lee el perfil completo
3. Pantallas: perfil, mensajería unificada, actividad, ausencia, estadísticas, tutorial
4. Conexiones externas (WhatsApp, SMTP, Instagram) — ver `docs/conexiones.md`
