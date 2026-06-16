// Victor IA Tracker — /api/auth-login
// POST { email, password } → { ok, token, user:{ id, email, nombre } }
// Crea una sesión de 30 días.

import { cors, parseBody, supabaseEnv, sb, verifyPassword, newSessionToken } from './_lib.js';

const SESSION_DAYS = 30;

export default async function handler(req, res) {
  cors(res, 'POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Usa POST.' });

  if (!supabaseEnv().ok) {
    return res.status(500).json({ ok: false, error: 'Backend no configurado (SUPABASE_URL / SUPABASE_SERVICE_KEY).' });
  }

  const { email, password } = parseBody(req);
  if (!email || !password) {
    return res.status(400).json({ ok: false, error: 'Email y contraseña son requeridos.' });
  }

  const cleanEmail = String(email).trim().toLowerCase();

  try {
    const users = await sb('auth_usuarios')
      .select('id,email,nombre,password_hash')
      .eq('email', cleanEmail)
      .limit(1)
      .run();

    const user = users && users[0];
    // Mensaje genérico para no filtrar si el email existe
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ ok: false, error: 'Email o contraseña incorrectos.' });
    }

    const token = newSessionToken();
    const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();

    await sb('auth_sesiones').insert({ user_id: user.id, token, expires_at: expires }).run();
    // last_login (no bloquea si falla)
    try { await sb('auth_usuarios').update({ last_login: new Date().toISOString() }).eq('id', user.id).run(); } catch {}

    return res.status(200).json({
      ok: true,
      token,
      expires_at: expires,
      user: { id: user.id, email: user.email, nombre: user.nombre || '' },
    });
  } catch (e) {
    console.error('auth-login error:', e.message);
    return res.status(500).json({ ok: false, error: 'Error al iniciar sesión.' });
  }
}
