# Cómo desplegar OdyssAI — paso a paso

## Lo que ya está hecho

- Proyecto `odyssai-prod` creado en São Paulo (`nqvndojhpdufpehkifop`)
- Extensiones instaladas: pgcrypto, btree_gist, pg_trgm, unaccent
- Migración `base` aplicada (funciones de texto, teléfono, RUT)
- Tablas `organizaciones`, `membresias`, `sedes`, `equipo_odyssai`, `permisos_soporte` creadas

## Lo que falta aplicar en Supabase

Las migraciones restantes se aplican desde tu máquina con la CLI de Supabase.
Es un solo comando que las ejecuta todas en orden:

```bash
# 1. Clona el repositorio
git clone https://github.com/OdyssaiChile/Odyssai.git
cd Odyssai

# 2. Instala la CLI de Supabase (si no la tienes)
npm install -g supabase

# 3. Conecta al proyecto
supabase link --project-ref nqvndojhpdufpehkifop

# 4. Aplica TODAS las migraciones de una vez
supabase db push
```

Si `db push` dice que algunas ya están aplicadas, es normal: ya apliqué
las primeras. Dirá "already applied" y pasará a las siguientes.

Si da error, aplica cada una manualmente desde el editor SQL del dashboard:
  supabase.com/dashboard → odyssai-prod → SQL Editor → pegar y ejecutar

El orden importa. Son estas, de arriba a abajo:

1. `20260810000200_organizaciones.sql` (parcialmente aplicada — funciones y políticas RLS)
2. `20260810000300_pacientes.sql`
3. `20260810000400_agenda.sql`
4. `20260810000500_conversaciones.sql`
5. `20260810000600_suscripciones.sql`
6. `20260810000700_privacidad.sql`
7. `20260810000800_secretos.sql`
8. `20260810000900_disponibilidad_servidor.sql`
9. `20260810001000_cobro.sql`
10. `20260810001100_consultas_app.sql`
11. `20260810001200_origen_telefono.sql`

## Cómo desplegar en Vercel (correctamente)

Lo que hiciste —subir el ZIP— no funciona porque Vercel necesita compilar
el código, y para eso necesita:
- El repositorio completo con `package.json`
- Las variables de entorno configuradas

### Paso 1: sube el repositorio a GitHub

```bash
# En tu máquina, descomprime el .tgz que tienes
tar -xzf odyssai-repo.tgz
cd odyssai
git remote add origin https://github.com/OdyssaiChile/Odyssai.git
git push -u origin main --force
```

### Paso 2: conecta Vercel al repositorio

1. Entra a `vercel.com/odyssai/odyssai`
2. Settings → Git → Connected Git Repository
3. Si ya está conectado a `OdyssaiChile/Odyssai`, bien
4. Si no: desconecta y reconecta al repositorio correcto

### Paso 3: configura las variables de entorno

En Vercel → Settings → Environment Variables, agrega:

```
NEXT_PUBLIC_SUPABASE_URL     = https://nqvndojhpdufpehkifop.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY = (la clave anon del proyecto — Supabase → Settings → API)
SUPABASE_SERVICE_ROLE_KEY     = (la clave service_role — Supabase → Settings → API)
```

⚠️ La clave `SUPABASE_SERVICE_ROLE_KEY` NO lleva prefijo `NEXT_PUBLIC_`.
   Con ese prefijo quedaría visible en el navegador y cualquiera podría
   saltarse toda la seguridad.

### Paso 4: despliega

Opción A (automático): haz push al repositorio y Vercel compila solo.

Opción B (manual): en Vercel → Deployments → Redeploy.

### Paso 5: verifica

1. Abre `odyssai-zeta.vercel.app`
2. Deberías ver la pantalla de entrada (email + botón)
3. Entra con tu correo → crea una clínica → llegas al Inicio

Si ves pantalla blanca o un error, revisa:
- ¿Las variables de entorno están puestas? (la causa más común)
- ¿La URL de Supabase es la del proyecto nuevo, no la del viejo?

### Paso 6: dominio propio (cuando quieras)

En Vercel → Domains → agrega `app.odyss.ai` o el que elijan.
Vercel te dará un registro DNS para configurar en tu proveedor de dominio.

---

## Datos del proyecto Supabase

| | |
|---|---|
| Nombre | odyssai-prod |
| ID | nqvndojhpdufpehkifop |
| Región | sa-east-1 (São Paulo) |
| URL | https://nqvndojhpdufpehkifop.supabase.co |
| Dashboard | supabase.com/dashboard/project/nqvndojhpdufpehkifop |

Las claves (anon y service_role) están en:
  Dashboard → Settings → API → Project API keys
