// Victor IA Tracker — /api/auth-me
// GET  (Authorization: Bearer <token>) → { ok, user, usage:{ count, bytes } }
//   Valida sesión y devuelve el usuario + uso de almacenamiento.
// DELETE (logout) → borra la sesión actual.

import { cors, supabaseEnv, sb, requireAuth } from './_lib.js';

export default async function handler(req, res) {
  cors(res, 'GET,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (!supabaseEnv().ok) {
    return res.status(500).json({ ok: false, error: 'Backend no configurado.' });
  }

  const auth = await requireAuth(req);
  if (auth.error) return res.status(401).json({ ok: false, error: auth.error });

  // ── Logout ──
  if (req.method === 'DELETE') {
    try {
      await sb('auth_sesiones').remove().eq('token', auth.token).run();
      return res.status(200).json({ ok: true, loggedOut: true });
    } catch (e) {
      return res.status(500).json({ ok: false, error: 'Error al cerrar sesión.' });
    }
  }

  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Usa GET o DELETE.' });

  try {
    const users = await sb('auth_usuarios')
      .select('id,email,nombre,created_at,last_login')
      .eq('id', auth.userId)
      .limit(1)
      .run();
    const user = users && users[0];
    if (!user) return res.status(401).json({ ok: false, error: 'Usuario no encontrado.' });

    // Uso de almacenamiento del usuario (activos no eliminados)
    let count = 0, bytes = 0;
    try {
      const assets = await sb('library_assets')
        .select('file_size')
        .eq('user_id', auth.userId)
        .is('eliminado_at', 'null')
        .limit(10000)
        .run();
      count = assets.length;
      bytes = assets.reduce((s, a) => s + (Number(a.file_size) || 0), 0);
    } catch {}

    return res.status(200).json({ ok: true, user, usage: { count, bytes } });
  } catch (e) {
    console.error('auth-me error:', e.message);
    return res.status(500).json({ ok: false, error: 'Error al validar sesión.' });
  }
}