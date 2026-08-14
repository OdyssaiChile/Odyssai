# Qué falta conectar para que OdyssAI funcione

Cinco conexiones externas. Están ordenadas por urgencia: la primera bloquea todo
lo demás, la última puede esperar al segundo mes.

Al final de cada una hay una **comprobación**. Si no puedes hacerla, el paso no
está terminado por mucho que la pantalla diga que sí.

---

## 1. Correo de acceso (SMTP) — 15 minutos · **bloquea todo**

**Por qué es lo primero:** OdyssAI entra por enlace al correo. Hoy usa el
servidor gratuito de Supabase, que **tiene un tope de 2 correos por hora** y no
se puede subir. Con eso ninguna clínica puede entrar, y ya nos pasó: los
registros muestran diez rechazos seguidos.

### Paso a paso

**1.1** Crea una cuenta en [resend.com](https://resend.com). El plan gratuito da
3.000 correos al mes, de sobra para empezar.

**1.2** En Resend, **Domains → Add Domain** y escribe el dominio de OdyssAI
(por ejemplo `odyss.ai`).

**1.3** Resend te muestra tres registros DNS: uno `MX` y dos `TXT` (SPF y DKIM).
Cópialos en el panel de tu proveedor de dominio. Sin estos, los correos llegan
a spam.

**1.4** Espera la verificación. Suele tardar entre 5 minutos y 2 horas.

**1.5** En Resend, **API Keys → Create API Key**. Cópiala.

**1.6** En Supabase:
```
supabase.com/dashboard/project/jrtkqycwxinkabnzzwbe/settings/auth
→ SMTP Settings → Enable Custom SMTP
```
Rellena:

| campo | valor |
|---|---|
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | la API key del paso 1.5 |
| Sender email | `hola@odyss.ai` |
| Sender name | `OdyssAI` |

**1.7** Guarda y sube el límite en **Auth → Rate Limits → emails** a `100`.

> **Comprobación:** pide tres enlaces de acceso seguidos a un Gmail. Los tres
> deben llegar a la bandeja principal, no a spam, en menos de un minuto.

---

## 2. WhatsApp Business API — 1 a 3 semanas · **el plazo largo**

**Empieza este trámite hoy**, aunque el resto no esté listo. Es lo único que no
se acelera trabajando más.

### 2.1 Elegir proveedor

OdyssAI trabaja como proveedor autorizado: la clínica **no crea ninguna cuenta
de Meta**. Ustedes dan de alta el número bajo su cuenta y se lo entregan
funcionando.

| proveedor | a favor | en contra |
|---|---|---|
| **360dialog** | precio por conversación bajo, multi-número simple | soporte en inglés |
| **Gupshup** | soporte en español, presencia en LATAM | consola más confusa |
| **Twilio** | mejor documentación, muy estable | el más caro |
| **Infobip** | fuerte en LATAM | formato de webhook propio |

**Pregunta que decide:** *"¿puedo dar de alta números de mis clientes bajo mi
propia cuenta de proveedor, sin que ellos creen una cuenta de Meta?"* Si la
respuesta es no, ese proveedor no sirve para este modelo.

> **Aviso:** el endpoint de alta (`/api/admin/canales`) asume el flujo estándar
> de Meta Cloud API. 360dialog entrega su propia API key en vez del token de
> Meta, e Infobip usa otro formato de webhook. Dime cuál eligen y lo ajusto.

### 2.2 Verificar la empresa ante Meta

1. Crea una cuenta en [business.facebook.com](https://business.facebook.com)
   con el correo de Nexus AI SpA.
2. **Configuración → Centro de seguridad → Verificación de empresa**.
3. Sube: certificado de sociedad, RUT de la empresa y un comprobante de
   domicilio a nombre de la empresa.
4. Meta responde en 2 a 10 días hábiles.

### 2.3 Dar de alta el primer número

Con el proveedor aprobado:

1. En su panel, agrega el número. Debe ser un número que **no tenga WhatsApp
   normal instalado**; si lo tiene, hay que borrarlo de la app primero.
2. Configura el webhook apuntando a:
   ```
   https://odyssai-zeta.vercel.app/api/whatsapp
   ```
   Token de verificación: el valor de `WHATSAPP_VERIFY_TOKEN`.
3. Suscríbete a los eventos `messages` y `message_status`.
4. Registra el canal en OdyssAI:
   ```bash
   curl -X POST https://odyssai-zeta.vercel.app/api/admin/canales \
     -H "Content-Type: application/json" \
     -d '{
       "orgId": "<id de la clínica>",
       "phoneNumberId": "<el que dio Meta>",
       "numero": "56912345678",
       "nombreVerificado": "Clínica Aurora",
       "token": "<token de acceso>"
     }'
   ```

### 2.4 Plantillas

Meta exige plantillas aprobadas para escribir pasadas 24 horas. Crea al menos:
recordatorio de hora, confirmación de reserva y reagendamiento. La revisión
tarda de minutos a 48 horas.

> **Comprobación:** dos clínicas con números distintos, mensajes simultáneos,
> cada uno en su propia bandeja. Es la prueba que el sistema anterior no pasaba.

---

## 3. Asistente de IA — 5 minutos

**3.1** Entra a [console.anthropic.com](https://console.anthropic.com) y crea
una cuenta de organización (no personal).

**3.2** **API Keys → Create Key**. Cópiala.

**3.3** En Vercel → Settings → Environment Variables:
```
ANTHROPIC_API_KEY = sk-ant-...
```

**3.4** Pon un límite de gasto en **Billing → Usage limits**. Con el modelo
actual, una clínica activa cuesta del orden de 2 a 5 USD al mes. Si ves 50, hay
un bucle.

> **Comprobación:** manda un WhatsApp de prueba a la clínica. En la bandeja
> debe aparecer un borrador con el nombre de una prestación real y una hora que
> exista en la agenda.

---

## 4. Cobro con Fintoc — 1 semana

Mientras tanto el cobro manual ya funciona desde el panel interno, así que esto
no bloquea vender.

**4.1** Solicita cuenta en [fintoc.com](https://fintoc.com) — requiere razón
social chilena y cuenta bancaria de empresa.

**4.2** Fintoc pide: certificado de sociedad, RUT, cédula del representante
legal y cartola bancaria.

**4.3** Con la cuenta activa, en **Desarrolladores → API Keys** copia la clave
secreta.

**4.4** En Vercel:
```
FINTOC_SECRET_KEY  = sk_live_...
FINTOC_WEBHOOK_SECRET = whsec_...
```

**4.5** Configura el webhook a `https://odyssai-zeta.vercel.app/api/fintoc`.

> Las tablas ya están listas: el webhook llamará a `confirmar_pago`, la misma
> función que usa una persona hoy. No habrá dos caminos distintos.

**Sobre MercadoPago:** la infraestructura está, pero tiene fricción real para
B2B chileno — las cuentas de prueba exigen que comprador y vendedor sean
cuentas de prueba, y una clínica chilena rara vez tiene MercadoPago. Fintoc
cobra por transferencia bancaria, que sí tiene todo el mundo.

---

## 5. Instagram y correo entrante — cuando haya demanda

La base ya admite ambos canales (`proveedor_canal` incluye `instagram` y
`email`). Falta el webhook de cada uno.

**Instagram** usa la misma cuenta de Meta Business del paso 2, así que el
trámite pesado ya estará hecho. Suscríbete a `messages` de la cuenta de
Instagram vinculada.

**Correo entrante** se resuelve con el webhook de Resend (Inbound), que ya
tendrás del paso 1.

> No hagas esto antes de tener el WhatsApp funcionando con clínicas reales. Un
> canal que nadie usa es superficie de mantenimiento sin retorno.

---

## Variables de entorno, todas juntas

```bash
# Base de datos
NEXT_PUBLIC_SUPABASE_URL=https://jrtkqycwxinkabnzzwbe.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...      # sin NEXT_PUBLIC_, nunca

# Asistente
ANTHROPIC_API_KEY=sk-ant-...

# WhatsApp
WHATSAPP_VERIFY_TOKEN=<cadena larga que inventes>
WHATSAPP_APP_SECRET=<lo da Meta>

# Cobro (cuando toque)
FINTOC_SECRET_KEY=sk_live_...
FINTOC_WEBHOOK_SECRET=whsec_...
```

> `SUPABASE_SERVICE_ROLE_KEY` **no lleva prefijo `NEXT_PUBLIC_`**. Con ese
> prefijo queda visible en el navegador y cualquiera puede saltarse toda la
> seguridad por fila.

---

## Además: dos cosas de infraestructura

**Plan Pro de Supabase (25 USD/mes).** No es opcional antes del primer cliente:
trae recuperación a un punto en el tiempo. Con datos de pacientes, no tenerla
es indefendible. **Ensaya una restauración antes de tener clientes** — un
respaldo que nunca se probó no es un respaldo.

**Trabajos programados.** Tres tareas necesitan correr solas:

```sql
select cron.schedule('recordatorios', '*/15 * * * *',
  $$ select net.http_post('https://odyssai-zeta.vercel.app/api/tareas/recordatorios') $$);

select cron.schedule('vencimientos', '0 9 * * *',
  $$ select public.marcar_vencidas() $$);

select cron.schedule('retencion', '0 3 * * 0',
  $$ select public.aplicar_retencion() $$);
```

El primero es el que más importa: la tabla de recordatorios se llena sola al
crear una cita, pero **hoy nadie los envía**. Y reducir inasistencias es el
argumento de venta.

---

## Orden recomendado

| semana | qué |
|---|---|
| 1 | SMTP (1) · iniciar trámite de WhatsApp (2.1–2.2) · IA (3) |
| 2 | Plan Pro + ensayo de restauración · trabajos programados |
| 3 | Alta del primer número de WhatsApp (2.3–2.4) |
| 4 | Piloto con una clínica real |
| 6 | Fintoc (4) si el piloto va bien |

**El único camino crítico es WhatsApp.** Todo lo demás cabe dentro de sus
plazos de espera.
