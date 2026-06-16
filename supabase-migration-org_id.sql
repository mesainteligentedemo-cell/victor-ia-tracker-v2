-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION: Multi-tenancy con org_id
-- Ejecutar en Supabase → SQL Editor → New Query
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Crear tabla de organizaciones (idempotente)
CREATE TABLE IF NOT EXISTS auth_orgs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',
  stripe_customer_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Agregar org_id a auth_usuarios (nullable primero para backfill)
ALTER TABLE auth_usuarios ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES auth_orgs(id);

-- 3. Agregar org_id a library_assets
ALTER TABLE library_assets ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES auth_orgs(id);

-- 4. Índices
CREATE INDEX IF NOT EXISTS idx_library_org ON library_assets (org_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_org ON auth_usuarios (org_id);

-- 5. Backfill: crear 1 org por usuario existente sin org_id (preserva datos)
INSERT INTO auth_orgs (nombre)
SELECT DISTINCT email
FROM auth_usuarios
WHERE org_id IS NULL
ON CONFLICT DO NOTHING;

-- 6. Asignar org_id a usuarios que aún no lo tienen (match por email)
UPDATE auth_usuarios u
SET org_id = (SELECT id FROM auth_orgs WHERE nombre = u.email LIMIT 1)
WHERE u.org_id IS NULL;

-- 7. Verificar que todos los usuarios tengan org_id asignado
SELECT COUNT(*) as usuarios_sin_org FROM auth_usuarios WHERE org_id IS NULL;
-- Resultado debe ser 0
