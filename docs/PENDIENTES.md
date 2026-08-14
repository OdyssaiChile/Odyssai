# Pendientes que necesitan una decisión de Nexus

Cosas que no puedo resolver desde el código y que bloquean pasos siguientes.

---

## 1. Número de WhatsApp de contacto

**Dónde:** `app/(app)/[clinica]/ajustes/whatsapp/solicitar.tsx`

Hoy el botón "Solicitar mi número" apunta a `+56 9 0000 0000`, un marcador.
Es el botón que una clínica aprieta para pedir que le habiliten su WhatsApp,
así que hoy esa solicitud no llega a ninguna parte.

**Qué hace falta:** el número real de contacto comercial.

---

## 2. Proveedor autorizado de WhatsApp (BSP)

**Dónde:** `app/api/admin/canales/route.ts`

El endpoint de alta asume el flujo estándar de Meta Cloud API: recibe
`phone_number_id`, `waba_id` y el token, y guarda la credencial cifrada.

Algunos proveedores agregan pasos propios:

| proveedor | diferencia a confirmar |
|---|---|
| 360dialog | entrega una API key propia en vez del token de Meta |
| Gupshup | usa su propio identificador de aplicación |
| Twilio | envuelve la API de Meta con su propio esquema de credenciales |
| Infobip | tiene su propio formato de webhook entrante |

**Qué hace falta:** cuál se eligió. Según la respuesta puede haber que
ajustar el endpoint de alta y, en el caso de Infobip, también el formato que
espera el webhook entrante.

**Por qué urge:** es el plazo largo del proyecto. Entre solicitud y número
operativo pasan de una a tres semanas, y sin número no hay piloto.

---

## 3. Liberar el cupo de Supabase

Intenté pausar el proyecto de Augustin dos veces desde la herramienta y la
confirmación no llegó a la pantalla de Nexus.

```
supabase.com/dashboard
  → augustinfrance-aico's Project
  → Settings → General → Pause project
```

Sin actividad desde el 17 de julio, 4 cuentas de prueba, ningún cliente.
Pausar es reversible; eliminar no.

**Qué hace falta:** hacerlo desde el panel y avisar. Con el cupo libre se crea
`odyssai-prod` en São Paulo y se aplican las 12 migraciones.
