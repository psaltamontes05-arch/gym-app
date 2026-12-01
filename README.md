# Gym App

App personal para crear rutinas de entrenamiento (tablas de ejercicios con series/reps/kg) y ver tu calendario de entrenos con racha y días de descanso.

Stack: Vite + React + TypeScript + Tailwind, datos en Supabase (Postgres + Auth), desplegado en Vercel.

## 1. Crear el proyecto en Supabase

1. Ve a https://supabase.com, crea una cuenta y un proyecto nuevo (gratis).
2. En el proyecto, abre **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](./supabase/schema.sql) y pulsa **Run**. Esto crea las tablas y la seguridad por usuario.
3. En **Project Settings → API** copia:
   - **Project URL**
   - **anon public key**
4. En **Authentication → Providers**, asegúrate de que "Email" está activado. Si no quieres confirmar email cada vez, en **Authentication → Settings** puedes desactivar "Confirm email" (uso personal).

## 2. Configurar el proyecto en local

```bash
cp .env.example .env.local
```

Edita `.env.local` y pon tu URL y anon key:

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

```bash
npm install
npm run dev
```

Abre la URL que te indique (normalmente http://localhost:5173), regístrate con tu email/contraseña y empieza a crear rutinas.

## 3. Desplegar en Vercel (para usarla desde el móvil)

1. En https://vercel.com, "Add New Project" → importa el repo `gym-app` de GitHub.
2. En **Environment Variables** añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los mismos valores de tu `.env.local`.
3. Deploy. Vercel te da una URL (ej. `gym-app.vercel.app`) que puedes abrir y guardar en la pantalla de inicio del móvil como si fuera una app.
4. Cada vez que hagas `git push`, Vercel vuelve a desplegar automáticamente.
