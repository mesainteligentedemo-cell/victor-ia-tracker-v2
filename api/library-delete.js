// Victor IA Tracker — /api/library-delete
// DELETE: Elimina un activo de la biblioteca por fileId
// Body JSON: { fileId }
// Retorna: { ok, deleted }

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'DELETE') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use DELETE.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  // Soporta fileId en body o como query param (?fileId=xxx)
  const fileId = body.fileId || req.query.fileId;

  if (!fileId) {
    return res.status(400).json({ ok: false, error: 'Falta el campo "fileId".' });
  }

  // ── Supabase (si está configurado) ──────────────────────────────────────────
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      // Primero obtenemos el activo para saber la URL de almacenamiento
      const getRes = await fetch(`${supabaseUrl}/rest/v1/library_assets?id=eq.${fileId}&select=id,storage_url,filename`, {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      });
      const rows = await getRes.json();
      if (!rows || rows.length === 0) {
        return res.status(404).json({ ok: false, error: `Activo ${fileId} no encontrado.` });
      }

      // Eliminar el registro de la BD
      const delRes = await fetch(`${supabaseUrl}/rest/v1/library_assets?id=eq.${fileId}`, {
        method: 'DELETE',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Prefer': 'return=minimal'
        }
      });
      if (!delRes.ok) {
        const errText = await delRes.text();
        throw new Error(`Supabase delete ${delRes.status}: ${errText}`);
      }

      return res.status(200).json({ ok: true, deleted: fileId, filename: rows[0].filename });
    } catch (e) {
      console.error('Supabase delete error:', e.message);
      return res.status(500).json({ ok: false, error: 'Error al eliminar de la base de datos.' });
    }
  }

  // ── Sin DB: retornar ok simulado ─────────────────────────────────────────────
  return res.status(200).json({
    ok: true,
    deleted: fileId,
    warning: 'Sin base de datos configurada — operación simulada. Configura SUPABASE_URL y SUPABASE_SERVICE_KEY en Vercel.'
  });
}