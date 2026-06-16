-- ════════════════════════════════════════════════════════════════════════════
-- Victor IA Tracker — Biblioteca + Autenticación  (migración completa)
-- Corre este SQL en el SQL Editor de tu proyecto Supabase:
--   https://supabase.com/dashboard/project/<tu-project>/sql/new
-- Es idempotente: puedes correrlo varias veces sin romper nada.
-- ════════════════════════════════════════════════════════════════════════════

-- Extensión para gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Categorías (enum)
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE asset_category AS ENUM (
    'imagenes', 'videos', 'presentaciones',
    'voice_overs', 'musica', 'documentos', 'otros'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Usuarios
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS auth_usuarios (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT        UNIQUE NOT NULL,
  password_hash TEXT        NOT NULL,            -- PBKDF2 (ver api/_lib.js)
  nombre        TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login    TIMESTAMPTZ
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Sesiones (token opaco con expiración)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS auth_sesiones (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES auth_usuarios(id) ON DELETE CASCADE,
  token      TEXT        UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sesiones_token ON auth_sesiones (token);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Biblioteca de activos
--    Nombre de tabla: library_assets  (compatible con api/create.js existente)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS library_assets (
  id            TEXT        PRIMARY KEY DEFAULT ('asset_' || substr(md5(random()::text), 1, 16)),
  user_id       UUID        REFERENCES auth_usuarios(id) ON DELETE CASCADE,
  filename      TEXT        NOT NULL,
  original_name TEXT        NOT NULL,
  category      asset_category NOT NULL DEFAULT 'otros',
  mime_type     TEXT        NOT NULL DEFAULT 'application/octet-stream',
  file_size     BIGINT      NOT NULL DEFAULT 0,
  storage_url   TEXT        NOT NULL,
  thumbnail_url TEXT        NOT NULL DEFAULT '',
  public_id     TEXT,                            -- public_id de Cloudinary (para borrar el binario)
  prompt        TEXT,                            -- prompt original que generó el activo
  metadata      JSONB       NOT NULL DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  eliminado_at  TIMESTAMPTZ                      -- soft-delete
);

-- Columnas que pueden faltar si la tabla ya existía (idempotente)
ALTER TABLE library_assets ADD COLUMN IF NOT EXISTS user_id      UUID REFERENCES auth_usuarios(id) ON DELETE CASCADE;
ALTER TABLE library_assets ADD COLUMN IF NOT EXISTS public_id    TEXT;
ALTER TABLE library_assets ADD COLUMN IF NOT EXISTS prompt       TEXT;
ALTER TABLE library_assets ADD COLUMN IF NOT EXISTS eliminado_at TIMESTAMPTZ;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Índices de búsqueda
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_library_user_id    ON library_assets (user_id);
CREATE INDEX IF NOT EXISTS idx_library_category   ON library_assets (category);
CREATE INDEX IF NOT EXISTS idx_library_created_at ON library_assets (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_library_active     ON library_assets (eliminado_at) WHERE eliminado_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_library_name_fts   ON library_assets USING gin (to_tsvector('spanish', original_name));

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. RLS — desactivado: el acceso pasa SIEMPRE por la service key vía /api/*,
--    que filtra por user_id del token de sesión. El frontend nunca toca Supabase.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE auth_usuarios  DISABLE ROW LEVEL SECURITY;
ALTER TABLE auth_sesiones  DISABLE ROW LEVEL SECURITY;
ALTER TABLE library_assets DISABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Verificación
-- ─────────────────────────────────────────────────────────────────────────────
SELECT 'auth_usuarios'  AS tabla, COUNT(*) FROM auth_usuarios
UNION ALL SELECT 'auth_sesiones',  COUNT(*) FROM auth_sesiones
UNION ALL SELECT 'library_assets', COUNT(*) FROM library_assets;