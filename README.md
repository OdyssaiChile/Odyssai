# OdyssAI

Plataforma de gestión para clínicas dentales y estéticas en Chile. WhatsApp,
agenda y pacientes en un solo lugar, con un asistente que redacta las respuestas
y deja que la clínica decida.

Nexus AI SpA · Santiago

---

## Levantar el proyecto

```bash
pnpm install
cp .env.example .env.local        # completar con las claves del proyecto
pnpm dev
```

Base de datos local (requiere Docker):

```bash
supabase start
supabase db reset                 # aplica las migraciones desde cero
pnpm db:tipos                     # regenera lib/supabase/tipos.ts
```

Sin Docker, el esquema se puede aplicar y probar contra cualquier PostgreSQL:

```bash
./supabase/tests/verificar.sh "postgresql://postgres@localhost:5432"
```

---

## Verificar

Ningún cambio se da por bueno porque alguien lo diga. Se da por bueno porque
estos comandos pasan.

```bash
pnpm verificar     # tipos + pruebas + compilación
pnpm db:probar     # esquema completo + 27 aserciones de aislamiento
```

Lo que queda demostrado en cada ejecución:

- La Clínica A no puede leer ni modificar nada de la Clínica B, ni pidiéndolo por id
- El rol de solo lectura no accede a notas clínicas
- Postgres impide reservar dos veces la misma hora del mismo profesional
- Una campaña no puede incluir a alguien sin consentimiento vigente
- Un mensaje repetido de Meta entra una sola vez
- Ninguna función de seguridad es alcanzable desde la API pública
- La llave de WhatsApp de una clínica solo la puede leer el servidor
- El asistente y el calendario del equipo ven exactamente las mismas horas
- El equipo de OdyssAI ve las suscripciones de todas las clínicas, pero ningún
  paciente de ninguna
- Confirmar dos veces la misma transferencia no regala un mes extra

---

## Cómo está organizado

```
app/
  (auth)/            entrar · crear clínica
  (app)/[clinica]/   el producto, siempre bajo el nombre de una clínica
  api/whatsapp/      webhook de Meta
  fuentes/           tipografías del sistema, autoalojadas
components/ui/       primitivas del sistema de diseño
lib/
  supabase/          tres clientes con papeles distintos
  dominio/           reglas de negocio tipadas
supabase/
  migrations/        única fuente del esquema
  tests/             pruebas de aislamiento y de reglas de negocio
pruebas/             pruebas unitarias
```

---

## Reglas que el CI hace cumplir

**La clave de servicio solo vive en `app/api/`.** Ignora la seguridad por fila:
usarla para responder a una persona con sesión significa que el aislamiento
entre clínicas pasa a depender de que cada consulta recuerde filtrar. En su
lugar se usa `lib/supabase/servidor.ts`, que actúa con la sesión de quien está
usando la aplicación.

**Los colores viven en `globals.css`.** Un hexadecimal suelto en un componente
hace fallar la compilación. Es la única forma de que el producto no termine con
una paleta distinta por pantalla.

**Los textos de pantalla viven en `lib/i18n/textos.ts`.** Una frase escrita
directamente en un componente hace fallar la compilación: el botón de idioma no
la alcanzaría y quedaría en español para siempre.

**El esquema vive en `supabase/migrations/`.** Nunca en el editor del panel de
Supabase. Si no se puede reconstruir la base desde el repositorio, no hay
entorno de pruebas posible ni forma de revisar un cambio antes de aplicarlo.

**Los tipos se generan, no se escriben.** `pnpm db:tipos` los saca de la base.
Si una columna cambia y el código no, deja de compilar.

---

## Decisiones y por qué

**Español en todo el código.** Tablas, columnas, funciones y componentes. El
producto es chileno, el equipo es chileno y quien mantenga esto lee castellano.

**La pantalla se puede cambiar a inglés.** Hay un botón ES/EN en el encabezado
y también en la pantalla de entrada. Las traducciones están escritas a mano en
`lib/i18n/textos.ts`, no generadas al vuelo: traducir en tiempo de ejecución
cuesta dinero en cada carga, agrega demora y deja la interfaz a medias si el
servicio falla. El tipado obliga a que ninguna frase quede sin traducir, y una
prueba detecta si se coló texto en el idioma equivocado.

**Región `sa-east-1`.** São Paulo está a 20–40 ms de Santiago. Europa está a
más de 200. Con una bandeja de entrada que consulta constantemente, la
diferencia se nota.

**WhatsApp por la API oficial, vía proveedor autorizado.** Las bibliotecas no
oficiales funcionan hasta que Meta bloquea el número, y el número es de la
clínica. Además así la clínica no tiene que crear ninguna cuenta.

**El cobro se valida a mano, por ahora.** La clínica transfiere, alguien de
OdyssAI revisa la cartola y confirma desde el panel interno (`/admin`). Es más
lento que una pasarela, pero permite vender desde el primer día sin esperar una
integración.

La forma de los datos ya está resuelta para Fintoc y MercadoPago: mismas tablas,
mismos estados, misma función de activación. Cuando se conecte una pasarela, su
webhook llamará a `confirmar_pago` igual que lo hace hoy una persona, así que no
habrá dos caminos que puedan quedar desalineados.

**Tipografías autoalojadas.** Cargarlas desde un tercero transmite la IP de
quien visita la página. Tratándose de pacientes, es un tratamiento de datos que
habría que declarar.

**Privacidad desde la primera migración.** Auditoría, consentimientos, derechos
de acceso y borrado, y retención están en el esquema, no pendientes para el
final. La Ley 21.719 entra en vigencia el 1 de diciembre de 2026 y los datos de
una clínica son datos sensibles.
