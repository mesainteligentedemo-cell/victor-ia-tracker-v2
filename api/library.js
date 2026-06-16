// Victor IA Tracker — /api/library  (GET, auth)
// Lista los activos del usuario autenticado.
// Query: ?category=imagenes ?search=logo ?from=ISO ?to=ISO ?limit=N
import { cors, supabaseEnv, sb, requireAuth } from './_lib.js';

const CATEGORIES = ['imagenes','videos','presentaciones','voice_overs','musica','documentos','otros'];

export default async function handler(req, res) {
  cors(res, 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Usa GET.' });

  if (!supabaseEnv().ok) {
    return res.status(500).json({ ok: false, error: 'Backend no configurado.', assets: [], categories: CATEGORIES });
  }

  const auth = await requireAuth(req);
  if (auth.error) return res.status(401).json({ ok: false, error: auth.error });

  const { category, limit = '100', search = '', from = '', to = '' } = req.query;
  const limitNum = Math.min(parseInt(limit) || 100, 500);

  try {
    let q = sb('library_assets')
      .select('*')
      .eq('user_id', auth.userId)
      .is('eliminado_at', 'null')
      .order('created_at')
      .limit(limitNum);

    if (category && category !== 'todos' && CATEGORIES.includes(category)) q = q.eq('category', category);
    if (search) q = q.ilike('original_name', `*${search}*`);
    if (from)   q = q.gte('created_at', from);
    if (to)     q = q.lte('created_at', to);

    const data = await q.run();
    const totalBytes = data.reduce((s, a) => s + (Number(a.file_size) || 0), 0);

    return res.status(200).json({
      ok: true,
      assets: data,
      total: data.length,
      totalBytes,
      categories: CATEGORIES,
    });
  } catch (e) {
    console.error('library GET error:', e.message);
    return res.status(500).json({ ok: false, error: e.message, assets: [], categories: CATEGORIES });
  }
}
