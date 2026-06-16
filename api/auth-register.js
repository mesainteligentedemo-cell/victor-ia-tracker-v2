// Victor IA Tracker — /api/auth-register
// POST { email, password, nombre } → { ok, token, user }
// Crea el usuario (password con PBKDF2) y abre sesión.
// Opcional: si REGISTER_INVITE_CODE está en env, exige { invite } correcto.

import { cors, parseBody, supabaseEnv, sb, hashPassword, newSessionToken } from './_lib.js';

const SESSION_DAYS = 30;

export default async function handler(req, res) {
  cors(res, 'POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Usa POST.' });

  if (!supabaseEnv().ok) {
    return res.status(500).json({ ok: false, error: 'Backend no configurado (SUPABASE_URL / SUPABASE_SERVICE_KEY).' });
  }

  const { email, password, nombre, invite } = parseBody(req);

  // Gate de invitación opcional (recomendado para una herramienta interna)
  const inviteCode = process.env.REGISTER_INVITE_CODE;
  if (inviteCode && invite !== inviteCode) {
    return res.status(403).json({ ok: false, error: 'Código de invitación inválido.' });
  }

  if (!email || !password) {
    return res.status(400).json({ ok: false, error: 'Email y contraseña son requeridos.' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ ok: false, error: 'Email inválido.' });
  }

  try {
    const existing = await sb('auth_usuarios').select('id').eq('email', cleanEmail).limit(1).run();
    if (existing && existing.length) {
      return res.status(409).json({ ok: false, error: 'Ya existe una cuenta con ese email.' });
    }

    // 1. Crear organización
    const orgInserted = await sb('auth_orgs').insert({
      nombre: cleanEmail
    }).run();
    const org = orgInserted[0];

    // 2. Crear usuario CON org_id
    const inserted = await sb('auth_usuarios').insert({
      email: cleanEmail,
      password_hash: hashPassword(password),
      nombre: (nombre || '').trim() || null,
      org_id: org.id,
    }).run();

    const user = inserted[0];
    const token = newSessionToken();
    const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    await sb('auth_sesiones').insert({ user_id: user.id, token, expires_at: expires }).run();

    return res.status(201).json({
      ok: true,
      token,
      expires_at: expires,
      user: { id: user.id, email: user.email, nombre: user.nombre || '', org_id: org.id },
    });
  } catch (e) {
    console.error('auth-register error:', e.message);
    return res.status(500).json({ ok: false, error: 'Error al crear la cuenta.' });
  }
}