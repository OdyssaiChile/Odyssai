# OdyssAI · Auditoría antes de salir a mercado

Revisión crítica del estado actual, hecha buscando razones para **no** aprobar el lanzamiento.
11 de agosto de 2026

---

## Veredicto

**No está listo para vender.** Los cimientos son sólidos —el aislamiento entre clínicas está probado, la agenda no permite doble booking, el cobro funciona— pero **una clínica que se registre hoy queda atrapada en una pantalla vacía sin forma de avanzar**, y hay tres enlaces del menú que llevan a error 404.

La distancia hasta poder vender es de **dos a tres semanas de trabajo**, no de meses. Ninguno de los problemas es arquitectónico: son piezas que faltan, no piezas mal hechas.

Hay una excepción importante que sí es de fondo: **la aplicación no aplica los límites que la base de datos define**. Una clínica morosa opera con normalidad y el consumo de IA no se cuenta nunca. Es decir, hoy el producto no se puede cobrar de verdad.

---

## 🔴 Bloqueantes — sin esto no se puede vender

### 1. El recorrido de una clínica nueva termina en un callejón sin salida

Esto es lo más grave del informe. El recorrido real:

```
Se registra → crea su clínica → llega a Inicio
   → "No tienes horas agendadas"
   → va a Agenda → no aparece el formulario de reservar
      (porque no hay prestaciones cargadas)
   → busca dónde crear prestaciones → no existe la pantalla
   → intenta Ajustes → 404
   → intenta Equipo → 404
   → abandona
```

**No existe ninguna pantalla para cargar prestaciones ni profesionales**, que son exactamente las dos cosas sin las cuales la agenda no funciona. El formulario de reserva está condicionado a que haya prestaciones, así que se esconde solo y no explica por qué.

Faltan además: `/ajustes` (índice), `/equipo`, `/campanas`.

### 2. Tres enlaces del menú llevan a un 404

`Campañas`, `Equipo` y `Ajustes` están en la barra de navegación de toda la aplicación y ninguno tiene página. Cualquiera que haga clic ve un error.

Es el mismo defecto que la auditoría del sistema anterior señaló como síntoma de trabajo inacabado. Repetirlo sería difícil de explicar.

### 3. No se puede cerrar sesión

No hay ningún botón, en ninguna pantalla. Alguien que entra en un computador compartido de la recepción no tiene forma de salir salvo borrar las cookies del navegador.

En una clínica, donde el computador de recepción lo usan varias personas por turno, esto no es un detalle de comodidad: es un problema de acceso a datos de pacientes.

### 4. La aplicación ignora la suscripción

La base de datos sabe si una clínica está morosa. La aplicación nunca lo consulta.

- `app.puede()` existe, está probada, y **no se llama desde ninguna pantalla**
- `registrar_consumo()` existe y **no se llama nunca**: el tope de conversaciones con IA jamás se alcanza
- Una clínica en estado `morosa` sigue creando citas, enviando mensajes y usando el asistente con normalidad

**Consecuencia comercial:** hoy nadie tiene un motivo real para pagar la segunda mensualidad. El producto no distingue entre quien pagó y quien no.

### 5. No hay página de privacidad ni términos

La Ley 21.719 entra en vigencia el **1 de diciembre de 2026** y exige informar el tratamiento de datos **antes** de recogerlos. Hoy se pide un correo en `/entrar` y se guardan datos de pacientes sin que exista una sola página que explique qué se hace con ellos.

El esquema tiene el registro de tratamientos y los derechos ARCO implementados. Lo que falta es la parte visible, que es justamente la que mira un fiscalizador.

### 6. Un error muestra pantalla blanca

No existen `error.tsx`, `not-found.tsx` ni `loading.tsx`. Si una consulta falla en producción, la clínica ve la pantalla de error genérica de Next, sin explicación ni forma de volver.

---

## 🟠 Serios — se pueden lanzar sin esto, pero duelen rápido

### 7. La agenda no cabe en un teléfono

```js
gridTemplateColumns: `repeat(${Math.min(equipo.length, 4)}, minmax(220px, 1fr))`
```

Cuatro columnas de 220 px mínimo = 880 px. Un teléfono tiene 375. La pantalla se desborda horizontalmente.

Una recepcionista mira la agenda desde el mostrador, muchas veces en el teléfono. Esta es la pantalla que más se va a usar y es la que peor se ve en el dispositivo donde más se usa.

### 8. La bandeja en móvil obliga a scroll infinito

Bajo 1024 px la lista de conversaciones y el hilo se apilan verticalmente. Para leer un mensaje hay que pasar por toda la lista primero. Falta el patrón habitual: lista, y al tocar, el hilo ocupa la pantalla completa con un botón de volver.

### 9. Sin selector de clínica

`misClinicas()` existe pero solo se usa para el redireccionamiento inicial. Alguien que administre dos clínicas —el caso que más paga— tiene que escribir la dirección web a mano para cambiar entre ellas.

### 10. El tema oscuro es inalcanzable

`app/layout.tsx` tiene `data-tema="claro"` fijo. Felipe entregó el tema oscuro completo, está implementado en los tokens, y **no hay forma de activarlo**. Trabajo de diseño pagado que el producto no usa.

### 11. El consentimiento se muestra pero no se puede registrar

La ficha del paciente indica si hay consentimiento de marketing. No existe ningún lugar donde otorgarlo o revocarlo.

Como la base impide enviar campañas sin consentimiento vigente —correctamente—, el resultado es que **las campañas no le pueden llegar a nadie, nunca**. La funcionalidad está bloqueada por una pieza de interfaz que falta.

### 12. Sin límite de peticiones

`/api/mensajes` y `/api/whatsapp` no tienen ningún control de frecuencia. Un fallo en un cliente, o alguien malintencionado, puede agotar la cuota de WhatsApp de una clínica o disparar la factura de IA.

### 13. El webhook acepta cuerpos de cualquier tamaño

`await peticion.text()` sin límite. Un cuerpo de 100 MB consume memoria del servidor antes de que se valide la firma.

---

## 🟡 Menores — anotar y resolver después del piloto

14. **Sin autenticación de dos factores.** La arquitectura la definía obligatoria para propietarios. Con datos de salud, es exigible.
15. **La raíz `/` no es pública de verdad.** El middleware la deja pasar, pero la página consulta la sesión: alguien sin sesión ve un error en vez de una landing.
16. **No hay landing ni página de precios.** No existe dónde explicar el producto ni mostrar los planes, que ya están en la base y marcados como públicos.
17. **`/admin` es inalcanzable salvo escribiendo la URL.** Funciona, pero no hay enlace desde ninguna parte.
18. **Sin observabilidad.** No hay Sentry ni registro estructurado: un fallo en producción solo se detecta si un cliente avisa.
19. **El botón "Solicitar mi número" apunta a `+56 9 0000 0000`,** un marcador.
20. **El endpoint de alta de canal asume el flujo estándar de Meta.** Algunos proveedores autorizados agregan un paso propio; hay que confirmar cuál se eligió.

---

## Lo que sí está bien, y es mucho

Para que la lista de arriba no distorsione el balance:

| | estado |
|---|---|
| Aislamiento entre clínicas | ✅ 47 comprobaciones automáticas, ninguna falla |
| Doble booking | ✅ imposible por restricción de la base, no por validación de pantalla |
| Idempotencia de WhatsApp | ✅ un reintento de Meta no duplica mensajes |
| Credenciales | ✅ cifradas en la caja fuerte, inalcanzables desde el navegador |
| Consentimiento | ✅ la base impide enviar sin él, aunque falte la pantalla |
| Cobro | ✅ manual funcionando, listo para Fintoc y MercadoPago sin rehacer nada |
| Frontera del equipo de plataforma | ✅ ve suscripciones, no ve pacientes |
| Auditoría | ✅ toda escritura sensible queda registrada |
| Tipos | ✅ generados desde la base; el código no puede desalinearse |
| Idiomas | ✅ español e inglés, sin traducción en tiempo de ejecución |
| Compilación | ✅ 15 rutas, sin errores de tipo |

**El problema no es la calidad de lo construido. Es que faltan piezas del recorrido.**

---

## Estimación honesta

| bloque | trabajo |
|---|---|
| Bloqueantes 1–6 | 8–10 días |
| Serios 7–13 | 5–6 días |
| Preparación de producción (ver manual) | 3–4 días |
| **Total hasta poder vender** | **3 a 4 semanas** con una persona a tiempo completo |

El camino crítico sigue siendo externo: **la aprobación del proveedor de WhatsApp**. Si ese trámite no está iniciado, empieza mañana — es lo único que no se puede acelerar con trabajo.
