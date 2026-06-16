// Victor IA Tracker — /api/library-upload  (POST, auth)
// Registra en Supabase un activo YA subido (a Cloudinary o a otra URL/CDN).
// El binario no pasa por aquí: el navegador sube a Cloudinary con la firma de
// /api/library-sign y luego llama a este endpoint con los metadatos resultantes.
//
// Body: { filename, original_name, category, mime_type, file_size,
//         storage_url, thumbnail_url, public_id, prompt, metadata }
import { cors, parseBody, supabaseEnv, sb, requireAuth, categoriaFromMime } from './_lib.js';

const VALID = ['imagenes','videos','presentaciones','voice_overs','musica','documentos','otros'];

export default async function handler(req, res) {
  cors(res, 'POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Usa POST.' });

  if (!supabaseEnv().ok) return res.status(500).json({ ok: false, error: 'Backend no configurado.' });

  const auth = await requireAuth(req);
  if (auth.error) return res.status(401).json({ ok: false, error: auth.error });

  const b = parseBody(req);
  const {
    filename, original_name, storage_url,
    mime_type = 'application/octet-stream',
    file_size = 0, thumbnail_url = '', public_id = null,
    prompt = '', metadata = {},
  } = b;

  if (!filename || !original_name || !storage_url) {
    return res.status(400).json({ ok: false, error: 'Faltan campos: filename, original_name, storage_url.' });
  }

  // Categoría: explícita si es válida, si no se infiere del MIME.
  let category = b.category;
  if (!VALID.includes(category)) category = categoriaFromMime(mime_type);

  // Límite duro de tamaño (100 MB)
  const size = parseInt(file_size) || 0;
  if (size > 100 * 1024 * 1024) {
    return res.status(413).json({ ok: false, error: 'El archivo excede el límite de 100MB.' });
  }

  const asset = {
    id: `asset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    user_id: auth.userId,
    org_id: auth.orgId,
    filename: String(filename).slice(0, 255),
    original_name: String(original_name).slice(0, 300),
    category,
    mime_type,
    file_size: size,
    storage_url,
    thumbnail_url,
    public_id,
    prompt: String(prompt || '').slice(0, 2000),
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
  };

  try {
    const saved = await sb('library_assets').insert(asset).run();
    const row = saved[0];
    return res.status(201).json({ ok: true, fileId: row.id, url: row.storage_url, thumbnail: row.thumbnail_url, asset: row });
  } catch (e) {
    console.error('library-upload error:', e.message);
    return res.status(500).json({ ok: false, error: e.message });
  }
}
