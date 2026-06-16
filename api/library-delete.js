// Victor IA Tracker — /api/library-delete  (DELETE, auth)
// Soft-delete en Supabase + borra el binario en Cloudinary (si hay public_id).
// Body: { fileId }   (o ?fileId=)
import { cors, parseBody, supabaseEnv, sb, requireAuth, cloudinaryDestroy } from './_lib.js';

export default async function handler(req, res) {
  cors(res, 'DELETE,POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'DELETE' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Usa DELETE.' });
  }

  if (!supabaseEnv().ok) return res.status(500).json({ ok: false, error: 'Backend no configurado.' });

  const auth = await requireAuth(req);
  if (auth.error) return res.status(401).json({ ok: false, error: auth.error });

  const fileId = parseBody(req).fileId || req.query.fileId;
  if (!fileId) return res.status(400).json({ ok: false, error: 'Falta "fileId".' });

  try {
    // Trae el activo SOLO si pertenece al usuario y no está eliminado.
    const rows = await sb('library_assets')
      .select('id,public_id,filename,mime_type,eliminado_at')
      .eq('id', fileId)
      .eq('user_id', auth.userId)
      .limit(1)
      .run();

    const asset = rows && rows[0];
    if (!asset || asset.eliminado_at) {
      return res.status(404).json({ ok: false, error: 'Activo no encontrado.' });
    }

    // Borra el binario en Cloudinary (no bloquea el soft-delete si falla).
    if (asset.public_id) {
      const rt = (asset.mime_type || '').startsWith('video/') ? 'video'
               : (asset.mime_type || '').startsWith('image/') ? 'image' : 'raw';
      await cloudinaryDestroy(asset.public_id, rt);
    }

    // Soft-delete.
    await sb('library_assets')
      .update({ eliminado_at: new Date().toISOString() })
      .eq('id', fileId)
      .eq('user_id', auth.userId)
      .run();

    return res.status(200).json({ ok: true, deleted: fileId, filename: asset.filename });
  } catch (e) {
    console.error('library-delete error:', e.message);
    return res.status(500).json({ ok: false, error: e.message });
  }
}
