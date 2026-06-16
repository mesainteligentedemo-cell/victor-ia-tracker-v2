// Victor IA Tracker — /api/library-upload
// POST: Guarda un nuevo activo en la biblioteca
// Body JSON: { filename, original_name, category, mime_type, file_size, storage_url, thumbnail_url, metadata }
// Retorna: { ok, fileId, url }

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use POST.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const {
    filename, original_name, category, mime_type,
    file_size = 0, storage_url, thumbnail_url = '', metadata = {}
  } = body;

  // Validaciones básicas
  const VALID_CATEGORIES = ['imagenes','videos','presentaciones','voice_overs','musica','documentos','otros'];
  if (!filename || !original_name || !category || !storage_url) {
    return res.status(400).json({
      ok: false,
      error: 'Faltan campos requeridos: filename, original_name, category, storage_url'
    });
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({
      ok: false,
      error: `Categoría inválida. Usa: ${VALID_CATEGORIES.join(', ')}`
    });
  }

  const fileId = `asset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const created_at = new Date().toISOString();

  const asset = {
    id: fileId,
    filename,
    original_name,
    category,
    mime_type: mime_type || 'application/octet-stream',
    file_size: parseInt(file_size) || 0,
    storage_url,
    thumbnail_url,
    created_at,
    metadata
  };

  // ── Supabase (si está configurado) ──────────────────────────────────────────
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      const r = await fetch(`${supabaseUrl}/rest/v1/library_assets`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(asset)
      });
      if (!r.ok) {
        const errText = await r.text();
        throw new Error(`Supabase ${r.status}: ${errText}`);
      }
      const [saved] = await r.json();
      return res.status(201).json({ ok: true, fileId: saved.id, url: saved.storage_url, asset: saved });
    } catch (e) {
      console.error('Supabase insert error:', e.message);
      // No bloqueamos — retornamos el asset generado igual
    }
  }

  // ── Sin DB: retornar el asset generado (se pierde en serverless) ────────────
  // En producción SIEMPRE configurar SUPABASE_URL + SUPABASE_SERVICE_KEY
  return res.status(201).json({
    ok: true,
    fileId,
    url: storage_url,
    asset,
    warning: 'Sin base de datos configurada — el activo no persiste entre requests. Configura SUPABASE_URL y SUPABASE_SERVICE_KEY en Vercel.'
  });
}
