# OdyssAI · Manual para salir a producción

Todo lo que falta, en el orden en que hay que hacerlo. Cada paso termina con una comprobación concreta: si no se puede verificar, no está hecho.

---

# ETAPA 0 · Lo que no depende de programar

Estas cuatro cosas se hacen en paralelo al desarrollo. Dos tienen plazos que ustedes no controlan, así que empiezan hoy.

## 0.1 Liberar el cupo de Supabase

Intenté pausar el proyecto de Augustin dos veces desde aquí y la confirmación no llegó a tu pantalla.

```
supabase.com/dashboard
  → augustinfrance-aico's Project
  → Settings → General → Pause project
```

Sin actividad desde el 17 de julio, 4 cuentas de prueba, ningún cliente. Pausar es reversible; eliminar no. Elige tú.

**Verificar:** el panel muestra 1 de 2 proyectos activos.

## 0.2 Elegir el proveedor de WhatsApp — *el plazo largo*

**Este es el único paso que no se puede acelerar trabajando más.** Entre solicitud y número operativo pasan entre una y tres semanas.

Candidatos y qué preguntar a cada uno:

| | qué confirmar |
|---|---|
| 360dialog | precio por conversación en Chile · ¿permiten multi-WABA bajo la cuenta de ustedes? |
| Gupshup | soporte en español · pasos propios además del flujo estándar de Meta |
| Twilio | más caro, mejor documentado · ¿conviene para empezar? |
| Infobip | presencia en LATAM · condiciones de reventa |

La pregunta decisiva para los cuatro: **¿pueden ustedes dar de alta números de sus clientes bajo su propia cuenta de proveedor?** De eso depende que la clínica no tenga que crear nada, que es la promesa del producto.

**Verificar:** número de caso abierto y verificación de Nexus AI SpA en Meta Business en revisión.

## 0.3 Dominio y correo

- Dominio definitivo (`odyss.ai`, `odyssai.cl`)
- Correo transaccional con dominio propio y SPF/DKIM configurados. Sin esto, los enlaces de acceso caen en spam y **nadie puede entrar al producto**.
- Proveedor sugerido: Resend o Postmark, ambos simples de configurar en Supabase Auth.

**Verificar:** enviarse un enlace de acceso a una cuenta de Gmail y que llegue a la bandeja principal.

## 0.4 Marca

Presentar OdyssAI en INAPI, clases 9 y 42. Es lo único irreversible si alguien se adelanta.

---

# ETAPA 1 · Cerrar el recorrido del usuario

Sin esto, una clínica que se registre no puede usar el producto. **Es la etapa que decide si hay algo que vender.**

## 1.1 Pantalla de Ajustes

Crear `app/(app)/[clinica]/ajustes/page.tsx` como índice, con enlaces a las secciones. Hoy `/ajustes` da 404 y está en el menú.

Secciones que debe listar:
- Prestaciones · Equipo clínico · Horarios · WhatsApp · Plantillas · Privacidad · Suscripción

**Verificar:** hacer clic en cada elemento del menú principal sin encontrar un 404.

## 1.2 Prestaciones — *la pieza que desbloquea todo*

`app/(app)/[clinica]/ajustes/prestaciones/page.tsx`

Formulario: nombre, duración, buffer, precio, si el precio se muestra, color, activa.

**Cargar plantillas por vertical al crear la clínica.** Una dental empieza con: consulta, limpieza, tapadura, endodoncia, extracción, blanqueamiento. Una estética con: consulta, limpieza facial, depilación láser, botox, ácido hialurónico.

Esto se puede sembrar desde `crear_organizacion()` según el campo `vertical`, que ya existe. Una clínica pasa de "pantalla vacía" a "agenda usable" sin escribir nada.

**Verificar:** crear una clínica nueva y poder reservar una hora sin haber configurado nada.

## 1.3 Equipo clínico y horarios

`ajustes/equipo-clinico` — profesionales, sus prestaciones y su horario semanal.

El horario alimenta `app.calcular_horarios()`, que ya está construido y probado. Sin una regla de disponibilidad cargada, la lista de horas libres sale vacía y la reserva no funciona.

**Verificar:** cargar "lunes a viernes, 9 a 18" y ver que aparecen huecos en la agenda.

## 1.4 Equipo de la clínica (invitaciones)

`ajustes/equipo` — invitar por correo, cambiar rol, suspender.

La tabla `invitaciones` y el tope de asientos por plan ya están hechos y probados. Falta la pantalla y el correo con el enlace.

**Verificar:** invitar a un segundo correo, aceptar, y que esa persona vea la clínica; que el tercero sea rechazado con `TOPE_USUARIOS` en el plan Consultorio.

## 1.5 Cerrar sesión

Menú de perfil en el encabezado, con: nombre, correo, cambiar clínica, cerrar sesión.

```ts
await supabase.auth.signOut();
```

**Verificar:** cerrar sesión en el computador de recepción y que la siguiente persona vea la pantalla de entrada.

## 1.6 Selector de clínica

`misClinicas()` ya existe. Si devuelve más de una, mostrar un desplegable en el encabezado.

**Verificar:** con dos clínicas, cambiar entre ellas sin tocar la barra de direcciones.

## 1.7 Registrar consentimiento

Botón en la ficha del paciente para otorgar o revocar el consentimiento de marketing, indicando el origen (`optin_whatsapp`, `firma_presencial`, `formulario_web`).

**Sin esto las campañas no le llegan a nadie**, porque la base las bloquea correctamente.

**Verificar:** otorgar consentimiento a un paciente y ver que aparece en `audiencia_marketing`.

## 1.8 Campañas

`app/(app)/[clinica]/campanas/page.tsx` — hoy está en el menú y da 404.

Mínimo: listar campañas, crear una eligiendo plantilla y audiencia, y ver cuántos quedaron fuera por falta de consentimiento (que es información valiosa, no un error).

---

# ETAPA 2 · Hacer que la suscripción signifique algo

Hoy una clínica morosa opera con normalidad. **Esta etapa es la que hace que el producto se pueda cobrar.**

## 2.1 Aplicar los límites del plan

Crear un ayudante en `lib/dominio/limites.ts` que envuelva `app.puede()`, y usarlo antes de cada acción con tope:

| acción | clave |
|---|---|
| enviar mensaje | `conversaciones_ia` |
| crear campaña | `campanas` |
| invitar miembro | `usuarios` |
| conectar número | `canales` |

Cuando `permitido` es `false` con motivo `morosa`, mostrar una barra fija: *"Tu suscripción venció. Puedes ver y exportar todo lo tuyo; para volver a enviar mensajes, regulariza el pago."* Nunca ocultar ni borrar datos.

**Verificar:** poner una clínica en `morosa` y comprobar que no puede enviar un mensaje, pero sí ver todo y exportar.

## 2.2 Contar el consumo

En `app/api/mensajes/route.ts` y tras generar cada borrador:

```ts
await servicio.rpc('registrar_consumo', { p_org, p_clave: 'conversaciones_ia' });
```

Requiere exponer `registrar_consumo` como puerta pública para el rol de servicio, igual que `token_de_canal`.

**Verificar:** enviar 3 mensajes y ver el contador en 3 en la tabla `consumo`.

## 2.3 Avisar antes del tope

Cuando el uso supere el 80 %: *"Te quedan 100 conversaciones este mes. Con tu ritmo llegarás al tope el 24."*

Avisar antes evita la llamada enojada del día que se corta.

## 2.4 Vencimientos automáticos

Programar `marcar_vencidas()` a diario:

```sql
select cron.schedule('vencimientos', '0 9 * * *', $$ select public.marcar_vencidas(); $$);
```

## 2.5 Recordatorios de citas

La tabla `recordatorios` se llena sola al crear una cita, pero **nadie los envía**. Falta el trabajo programado que los tome y llame al envío de WhatsApp.

> Es el argumento de venta más directo que tienen. Una dental con 15 % de inasistencias y 40 pacientes semanales pierde ~6 horas de sillón por semana; a $45.000 la hora son $270.000 semanales, contra $149.000 al mes del plan Clínica. **La venta se hace con ese número, no con la palabra "IA".**

---

# ETAPA 3 · Que se vea bien donde se usa

## 3.1 Agenda en teléfono

Bajo 768 px, cambiar de columnas por profesional a **una sola lista cronológica** con el nombre del profesional en cada tarjeta.

```
09:00  Camila Muñoz · Limpieza · Dra. Rojas
10:00  Josefa Peña · Control · Dr. Soto
```

**Verificar:** abrir la agenda en un teléfono real y que no haya desplazamiento horizontal.

## 3.2 Bandeja en teléfono

Bajo 1024 px: mostrar solo la lista; al tocar una conversación, el hilo ocupa la pantalla completa con un botón de volver.

## 3.3 Tema oscuro

Reemplazar `data-tema="claro"` fijo por una cookie, igual que el idioma, y añadir el botón junto al selector ES/EN. El tema ya está implementado; solo es inalcanzable.

## 3.4 Pantallas de error

Crear `app/error.tsx`, `app/not-found.tsx` y `app/loading.tsx` con el sistema de diseño. Un fallo debe decir qué pasó y ofrecer volver, no mostrar la pantalla blanca de Next.

---

# ETAPA 4 · Legal y confianza

**Plazo real: 1 de diciembre de 2026.** Llegar preparado es además argumento de venta frente a Vambe y Dentipilot.

## 4.1 Páginas públicas

- `/privacidad` — qué datos se tratan, con qué base legal, quiénes son los encargados (Meta, Anthropic, Supabase, Vercel), cuánto se conservan, cómo ejercer los derechos ARCO
- `/terminos` — condiciones del servicio
- Enlace a ambas desde `/entrar` y `/crear-clinica`, **antes** de pedir el primer dato

El contenido sale de la tabla `tratamientos`, ya sembrada en la migración de privacidad.

## 4.2 Contrato con la clínica

La clínica es responsable de los datos de sus pacientes; OdyssAI es encargado. Hace falta un anexo de tratamiento de datos que la clínica firme al contratar. **Esto lo revisa un abogado, no se improvisa.**

## 4.3 Aviso al paciente

En el primer contacto por WhatsApp, informar que la clínica usa asistencia automatizada y que puede pedir atención humana. Una línea en el mensaje de bienvenida.

## 4.4 Panel de privacidad

`ajustes/privacidad` — registrar solicitudes ARCO, exportar los datos de un paciente y anonimizar. Las funciones `exportar_paciente()` y `anonimizar_paciente()` ya están hechas y probadas; falta la pantalla.

---

# ETAPA 5 · Infraestructura de producción

## 5.1 Crear el proyecto

Una vez liberado el cupo:

```bash
# Región sa-east-1 (São Paulo): 20–40 ms desde Santiago contra 200+ desde Europa
supabase link --project-ref <ref-de-produccion>
supabase db push
```

**Verificar:** `supabase db diff` sale vacío. Si muestra algo, el esquema y las migraciones divergieron.

## 5.2 Plan Pro de Supabase — no opcional

25 USD al mes. Lo que trae y por qué importa:

- **Recuperación a un punto en el tiempo.** Con datos de pacientes, no tenerla es indefendible.
- Respaldos diarios de 7 días
- Sin pausa automática por inactividad

**Verificar:** hacer una restauración de prueba a un proyecto temporal **antes** de tener el primer cliente. Un respaldo que nunca se probó no es un respaldo.

## 5.3 Variables de entorno en Vercel

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY      ← nunca con prefijo NEXT_PUBLIC
WHATSAPP_APP_SECRET
WHATSAPP_VERIFY_TOKEN
ANTHROPIC_API_KEY
```

Distintas para producción y para pruebas. Ninguna clave de producción en el entorno de pruebas.

## 5.4 Seguridad de Supabase Auth

- Activar protección contra contraseñas filtradas
- Activar autenticación de dos factores y exigirla a propietarios y administradores
- Ajustar la caducidad del enlace de acceso a 1 hora
- Restringir las URL de redirección al dominio propio

## 5.5 Límite de peticiones

Añadir control de frecuencia en `/api/mensajes` (30 por minuto por clínica) y en `/api/whatsapp` (por dirección de origen). Con Upstash Redis o el rate limiting de Vercel.

Y limitar el tamaño del cuerpo en el webhook:

```ts
const largo = Number(peticion.headers.get('content-length') ?? 0);
if (largo > 1_000_000) return new NextResponse('too large', { status: 413 });
```

## 5.6 Observabilidad

Sentry en la aplicación y en los endpoints, con `beforeSend` que elimine cuerpos de mensajes y teléfonos antes de enviar nada.

Alertas para: fallos del webhook, tasa de error de Meta sobre 2 %, borradores que no se generan, cobros vencidos.

## 5.7 Conectar el número de la primera clínica

Con el proveedor ya aprobado:

1. Dar de alta el número en el panel del proveedor
2. Configurar el webhook apuntando a `https://<dominio>/api/whatsapp`
3. Registrar el canal:

```bash
curl -X POST https://<dominio>/api/admin/canales \
  -H "Content-Type: application/json" \
  -d '{"orgId":"...","phoneNumberId":"...","numero":"56912345678","token":"..."}'
```

4. Enviarse un mensaje al número y comprobar que aparece en la bandeja

**Verificar:** dos clínicas con números distintos, mensajes simultáneos, cada uno en su bandeja. Es la prueba que el sistema anterior no podía pasar.

---

# ETAPA 6 · Piloto

## 6.1 Tres clínicas

Una dental pequeña, una estética mediana, una con dos sucursales. Gratis a cambio de dos horas semanales de comentarios.

## 6.2 Qué medir desde el primer día

| métrica | para qué |
|---|---|
| Minutos hasta el primer mensaje respondido | mide si el onboarding funciona |
| Tasa de aceptación de borradores | mide si el asistente sirve |
| **Inasistencias antes y después** | **es el argumento de venta** |
| Citas creadas desde WhatsApp | mide el circuito completo |
| Coste por clínica (IA + WhatsApp + infraestructura) | **debe ser menos del 20 % del plan** o no hay margen |

## 6.3 Criterios para abrir las ventas

- [ ] 3 pilotos usándolo a diario durante 3 semanas seguidas
- [ ] Cero incidentes de cruce entre clínicas
- [ ] Aceptación de borradores sobre 60 %
- [ ] Reducción de inasistencias medible en al menos 2 de los 3
- [ ] Restauración de respaldo ensayada
- [ ] Documentación legal publicada
- [ ] Al menos un piloto dispuesto a pagar

---

# Calendario sugerido

| semana | trabajo |
|---|---|
| 1 | Etapa 0 (en paralelo) + Ajustes, prestaciones, equipo clínico |
| 2 | Cerrar sesión, selector de clínica, consentimiento, campañas |
| 3 | Límites de plan, consumo, recordatorios, vencimientos |
| 4 | Móvil, tema oscuro, errores, legal |
| 5 | Producción, número real, primer piloto |
| 6–8 | Piloto y ajustes |

**Cinco semanas hasta el primer piloto real. Ocho hasta abrir ventas**, con una persona a tiempo completo más ustedes en producto.

---

# Dos pendientes que necesito de ustedes

1. **El número de WhatsApp de contacto.** Hoy el botón "Solicitar mi número" apunta a `+56 9 0000 0000`, un marcador. Está en `app/(app)/[clinica]/ajustes/whatsapp/solicitar.tsx`.

2. **Qué proveedor de WhatsApp eligieron.** El endpoint de alta asume el flujo estándar de Meta Cloud API. Algunos proveedores agregan un paso propio, y hay que ajustarlo antes de conectar el primer número real.
