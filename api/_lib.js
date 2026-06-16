// Victor IA Tracker — Helpers compartidos para las funciones serverless.
// Sin dependencias externas: usa fetch (Supabase REST) + node:crypto.
// El sitio es estático (framework: null en Vercel), así que NO usamos SDKs npm.

import crypto from 'node:crypto';

// ─────────────────────────────────────────────────────────────────────────────
// CORS
// ─────────────────────────────────────────────────────────────────────────────
export function cors(res, methods = 'GET,POST,OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-user-id');
}

// Parsea el body sin importar si llega como string u objeto
export function parseBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  return body || {};
}

// ─────────────────────────────────────────────────────────────────────────────
// Config Supabase
// ─────────────────────────────────────────────────────────────────────────────
export function supabaseEnv() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
  return { url, key, ok: !!(url && key) };
}

// Cliente REST mínimo sobre PostgREST.
//   sb('library_assets').select('*').eq('user_id', id).run()
export function sb(table) {
  const { url, key } = supabaseEnv();
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
  const params = [];
  const state = { method: 'GET', body: null, prefer: null };

  const api = {
    select(cols = '*') { params.push(`select=${encodeURIComponent(cols)}`); return api; },
    eq(col, val)       { params.push(`${col}=eq.${encodeURIComponent(val)}`); return api; },
    is(col, val)       { params.push(`${col}=is.${val}`); return api; },
    gte(col, val)      { params.push(`${col}=gte.${encodeURIComponent(val)}`); return api; },
    lte(col, val)      { params.push(`${col}=lte.${encodeURIComponent(val)}`); return api; },
    ilike(col, val)    { params.push(`${col}=ilike.${encodeURIComponent(val)}`); return api; },
    order(col, asc=false){ params.push(`order=${col}.${asc ? 'asc' : 'desc'}`); return api; },
    limit(n)           { params.push(`limit=${parseInt(n) || 50}`); return api; },
    insert(obj)        { state.method = 'POST';  state.body = obj; state.prefer = 'return=representation'; return api; },
    update(obj)        { state.method = 'PATCH'; state.body = obj; state.prefer = 'return=representation'; return api; },
    remove()           { state.method = 'DELETE'; state.prefer = 'return=representation'; return api; },
    async run() {
      let endpoint = `${url}/rest/v1/${table}`;
      if (params.length) endpoint += `?${params.join('&')}`;
      const init = { method: state.method, headers: { ...headers } };
      if (state.prefer) init.headers.Prefer = state.prefer;
      if (state.body)   init.body = JSON.stringify(state.body);
      const r = await fetch(endpoint, init);
      const text = await r.text();
      let data; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
      if (!r.ok) {
        const msg = (data && data.message) ? data.message : `Supabase ${r.status}`;
        throw new Error(msg);
      }
      return data;
    },
  };
  return api;
}

// ─────────────────────────────────────────────────────────────────────────────
// Passwords — PBKDF2 (sin bcrypt, 100% nativo)
//   formato almacenado:  pbkdf2$<iter>$<saltHex>$<hashHex>
// ─────────────────────────────────────────────────────────────────────────────
const PBKDF2_ITER = 120000;
const PBKDF2_KEYLEN = 32;
const PBKDF2_DIGEST = 'sha256';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.pbkdf2Sync(password, salt, PBKDF2_ITER, PBKDF2_KEYLEN, PBKDF2_DIGEST);
  return `pbkdf2$${PBKDF2_ITER}$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  try {
    const [scheme, iterStr, saltHex, hashHex] = String(stored).split('$');
    if (scheme !== 'pbkdf2') return false;
    const iter = parseInt(iterStr, 10);
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.pbkdf2Sync(password, salt, iter, expected.length, PBKDF2_DIGEST);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch { return false; }
}

export function newSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

// ─────────────────────────────────────────────────────────────────────────────
// Autenticación: valida el token de sesión y devuelve el userId + orgId.
//   Token aceptado en header  Authorization: Bearer <token>  o  x-user-id
//   Devuelve { userId, orgId, token, error }. Si error, el handler responde 401.
// ─────────────────────────────────────────────────────────────────────────────
export async function requireAuth(req) {
  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim()
              : (req.headers['x-session-token'] || '').trim();
  if (!token) return { error: 'No autenticado. Falta el token de sesión.' };

  const { ok } = supabaseEnv();
  if (!ok) return { error: 'Backend no configurado (SUPABASE_URL / SUPABASE_SERVICE_KEY).' };

  try {
    const rows = await sb('auth_sesiones')
      .select('user_id,expires_at')
      .eq('token', token)
      .limit(1)
      .run();
    const session = rows && rows[0];
    if (!session) return { error: 'Sesión inválida.' };
    if (new Date(session.expires_at) < new Date()) return { error: 'Sesión expirada. Inicia sesión de nuevo.' };

    // Obtener org_id del usuario
    const userRows = await sb('auth_usuarios')
      .select('org_id')
      .eq('id', session.user_id)
      .limit(1)
      .run();
    const user = userRows && userRows[0];

    return { userId: session.user_id, orgId: user?.org_id, token };
  } catch (e) {
    return { error: `Error de autenticación: ${e.message}` };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Cloudinary — firma para uploads firmados (sin SDK).
//   Firma = sha1( "param1=val1&param2=val2..." + api_secret )
//   Los params se ordenan alfabéticamente y se excluye file/api_key/resource_type.
// ─────────────────────────────────────────────────────────────────────────────
export function cloudinaryEnv() {
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey:    process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    ok: !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
  };
}

export function cloudinarySign(params) {
  const { apiSecret } = cloudinaryEnv();
  const toSign = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');
}

// Elimina un recurso de Cloudinary por public_id (REST, sin SDK).
export async function cloudinaryDestroy(publicId, resourceType = 'image') {
  const { cloudName, apiKey, apiSecret, ok } = cloudinaryEnv();
  if (!ok || !publicId) return false;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = cloudinarySign({ public_id: publicId, timestamp });
  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature,
  });
  try {
    const r = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
      { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form }
    );
    const data = await r.json();
    return data.result === 'ok' || data.result === 'not found';
  } catch (e) {
    console.error('cloudinaryDestroy error:', e.message);
    return false;
  }
}

// Deriva la categoría de la biblioteca a partir del MIME o tipo de recurso.
export function categoriaFromMime(mime = '', resourceType = '') {
  if (resourceType === 'image' || mime.startsWith('image/')) return 'imagenes';
  if (resourceType === 'video' || mime.startsWith('video/')) return 'videos';
  if (mime.startsWith('audio/')) return 'voice_overs';
  if (mime === 'text/html') return 'presentaciones';
  if (mime === 'application/pdf' || mime.includes('document') || mime.includes('word')) return 'documentos';
  return 'otros';
}
