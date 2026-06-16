# Victor IA Tracker — Biblioteca con Supabase + Cloudinary

Sistema de biblioteca de activos con almacenamiento real (Cloudinary), base de
datos (Supabase) y autenticación por sesión. Sitio estático en Vercel, **sin
paso de build** y **sin dependencias npm** (todo usa `fetch` + `node:crypto`).

---

## Arquitectura

```
Login/registro ─► /api/auth-login | /api/auth-register ─► token de sesión (localStorage)
                                                            │
Subir archivo ─► /api/library-sign (firma) ─► POST directo a Cloudinary ─┐
                                                                          ▼
                                            /api/library-upload ─► fila en Supabase
                                                                          │
Ver/buscar ────► /api/library (filtra por user_id del token) ◄────────────┘
Eliminar ──────► /api/library-delete (soft-delete + borra binario en Cloudinary)
```

El binario **nunca** pasa por Vercel (evita el límite de 4.5 MB del body). El
navegador sube directo a Cloudinary con una firma temporal del backend.

---

## 1. Supabase

1. Crea un proyecto en https://supabase.com.
2. Abre **SQL Editor → New query**, pega el contenido de
   [`supabase-library-migration.sql`](supabase-library-migration.sql) y ejecútalo.
   Crea: `auth_usuarios`, `auth_sesiones`, `library_assets` (+ índices).
3. En **Project Settings → API** copia:
   - `Project URL`  → `SUPABASE_URL`
   - `service_role` key (secreta) → `SUPABASE_SERVICE_KEY`

> RLS está desactivado a propósito: el frontend nunca habla con Supabase. Todo
> acceso pasa por `/api/*` con la service key y se filtra por el `user_id` del
> token de sesión.

## 2. Cloudinary

1. Crea una cuenta en https://cloudinary.com (el plan gratuito alcanza).
2. En el **Dashboard** copia:
   - `Cloud name` → `CLOUDINARY_CLOUD_NAME`
   - `API Key`    → `CLOUDINARY_API_KEY`
   - `API Secret` → `CLOUDINARY_API_SECRET`
3. No hace falta upload preset: usamos **uploads firmados** (signed). La carpeta
   `victor-ia-tracker/<user_id>` se crea sola en la primera subida.
4. Transformaciones de thumbnail (`c_thumb,w_300,h_300,q_auto,f_auto`) se generan
   on-the-fly vía URL — no requieren configuración.

## 3. Variables de entorno en Vercel

**Project → Settings → Environment Variables** (Production + Preview):

```
SUPABASE_URL            = https://xxxx.supabase.co
SUPABASE_SERVICE_KEY    = eyJ...            (service_role, secreta)
CLOUDINARY_CLOUD_NAME   = xxxx
CLOUDINARY_API_KEY      = xxxx
CLOUDINARY_API_SECRET   = xxxx
REGISTER_INVITE_CODE    = (opcional) exige este código al registrarse
N8N_CREATE_WEBHOOK      = (opcional) ya existente para /api/create
```

Tras añadirlas, **redeploy** (Deployments → ⋯ → Redeploy) para que las funciones
las tomen.

## 4. Primer uso

1. Entra a `/login.html` → pestaña **Crear cuenta** (usa el código de invitación
   si configuraste `REGISTER_INVITE_CODE`).
2. Quedas con sesión iniciada (token de 30 días en `localStorage`).
3. `/biblioteca.html` → **Subir activo**: arrastra un archivo (máx 100 MB).
   Se sube a Cloudinary y se registra en Supabase, asociado a tu usuario.

---

## Endpoints

| Método | Ruta                   | Auth | Descripción                                      |
|--------|------------------------|------|--------------------------------------------------|
| POST   | `/api/auth-register`   | —    | Crea usuario + sesión                            |
| POST   | `/api/auth-login`      | —    | Inicia sesión, devuelve token                    |
| GET    | `/api/auth-me`         | ✅   | Usuario actual + uso de almacenamiento           |
| DELETE | `/api/auth-me`         | ✅   | Logout (borra la sesión)                         |
| GET    | `/api/library`         | ✅   | Lista activos del usuario (filtros)              |
| POST   | `/api/library-sign`    | ✅   | Firma para subir directo a Cloudinary            |
| POST   | `/api/library-upload`  | ✅   | Registra el activo subido en Supabase            |
| DELETE | `/api/library-delete`  | ✅   | Soft-delete + borra binario en Cloudinary        |
| POST   | `/api/create`          | —    | (existente) cola de generación + auto-guardado   |

Auth = header `Authorization: Bearer <token>`.

## Seguridad

- Contraseñas con **PBKDF2** (120k iteraciones, SHA-256, salt aleatorio) — nativo.
- Tokens de sesión opacos de 256 bits con expiración (30 días).
- Cada query de biblioteca se filtra por `user_id` del token: un usuario sólo ve
  y borra sus propios activos.
- Límite de subida 100 MB (validado en cliente y servidor).
- Uploads firmados: el `API_SECRET` nunca llega al navegador.
- Borrado = soft-delete (`eliminado_at`) + destrucción del binario en Cloudinary.

## Notas

- Si las env vars de Supabase faltan, los endpoints responden 500 con un mensaje
  claro (no hay modo demo silencioso que confunda en producción).
- `/api/create` puede recibir `user_id` en el body para asociar los activos
  auto-generados (imagen/video/voz/etc.) al usuario correcto en la biblioteca.
- Stack: Vercel Serverless (Node), Supabase (Postgres + PostgREST), Cloudinary.
  Cero `node_modules`, cero build.
