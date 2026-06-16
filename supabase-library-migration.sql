-- Victor IA Tracker — Biblioteca de Activos
-- Corre este SQL en el SQL Editor de tu proyecto Supabase
-- https://supabase.com/dashboard/project/<tu-project>/sql/new

-- 1. Tipo enum para categorías
DO $$ BEGIN
  CREATE TYPE asset_category AS ENUM (
    'imagenes', 'videos', 'presentaciones',
    'voice_overs', 'musica', 'documentos', 'otros'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Tabla principal
CREATE TABLE IF NOT EXISTS library_assets (
  id              TEXT        PRIMARY KEY DEFAULT ('asset_' || substr(md5(random()::text), 1, 16)),
  user_id         UUID,                             -- para multi-tenant (opcional por ahora)
  filename        TEXT        NOT NULL,
  original_name   TEXT        NOT NULL,
  category        asset_category NOT NULL DEFAULT 'otros',
  mime_type       TEXT        NOT NULL DEFAULT 'application/octet-stream',
  file_size       BIGINT      NOT NULL DEFAULT 0,
  storage_url     TEXT        NOT NULL,
  thumbnail_url   TEXT        NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata        JSONB       NOT NULL DEFAULT '{}'::jsonb
);

-- 3. Índices de búsqueda
CREATE INDEX IF NOT EXISTS idx_library_category    ON library_assets (category);
CREATE INDEX IF NOT EXISTS idx_library_created_at  ON library_assets (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_library_name        ON library_assets USING gin (to_tsvector('spanish', original_name));

-- 4. RLS (Row Level Security) — desactivado para uso con service key
-- Si usas anon key desde el frontend, activa RLS y agrega políticas.
ALTER TABLE library_assets DISABLE ROW LEVEL SECURITY;

-- 5. Datos de ejemplo para verificar que todo funciona
INSERT INTO library_assets (id, filename, original_name, category, mime_type, file_size, storage_url, thumbnail_url, metadata)
VALUES
  ('asset_demo_001', 'victor-ia-hero.webp', 'Victor IA Hero Banner', 'imagenes', 'image/webp', 284000,
   'https://res.cloudinary.com/demo/image/upload/sample.jpg',
   'https://res.cloudinary.com/demo/image/upload/c_thumb,w_300,h_200/sample.jpg',
   '{"prompt": "Hero image for Victor IA", "model": "GPT Image 2"}'::jsonb),

  ('asset_demo_002', 'lativa-spot-4k.mp4', 'LATIVA — Spot Comercial 4K', 'videos', 'video/mp4', 98000000,
   '#', '',
   '{"model": "Seedance 2.0", "duration_s": 45}'::jsonb)

ON CONFLICT (id) DO NOTHING;

-- 6. Verificar
SELECT id, original_name, category, created_at FROM library_assets ORDER BY created_at DESC LIMIT 10;
