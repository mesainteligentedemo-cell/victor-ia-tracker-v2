// Victor IA Tracker — /api/library
// GET: Lista activos de la biblioteca
// Soporta ?category=imagenes|videos|presentaciones|voice_overs|musica|documentos|otros
// Soporta ?limit=N (default 50)
// Sin DB real: usa un store en memoria + env LIBRARY_STORE para persistencia via KV o similar.
// En producción Vercel: conectar a Supabase con la tabla library_assets.

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use GET.' });
  }

  const { category, limit = '50', search = '', from = '', to = '' } = req.query;
  const limitNum = Math.min(parseInt(limit) || 50, 200);

  // ── Supabase (si está configurado) ──────────────────────────────────────────
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      let url = `${supabaseUrl}/rest/v1/library_assets?select=*&order=created_at.desc&limit=${limitNum}`;
      if (category && category !== 'todos') url += `&category=eq.${category}`;
      if (search) url += `&original_name=ilike.*${encodeURIComponent(search)}*`;
      if (from) url += `&created_at=gte.${from}`;
      if (to)   url += `&created_at=lte.${to}`;

      const r = await fetch(url, {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        }
      });
      if (!r.ok) throw new Error(`Supabase ${r.status}`);
      const data = await r.json();
      return res.status(200).json({ ok: true, assets: data, total: data.length, source: 'supabase' });
    } catch (e) {
      console.error('Supabase error, falling back to demo data', e.message);
    }
  }

  // ── Demo data (sin DB configurada) ──────────────────────────────────────────
  const DEMO_ASSETS = [
    {
      id: 'demo-001', filename: 'victor-ia-hero.webp', original_name: 'Victor IA Hero Banner',
      category: 'imagenes', mime_type: 'image/webp', file_size: 284000,
      storage_url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
      thumbnail_url: 'https://res.cloudinary.com/demo/image/upload/c_thumb,w_300,h_200/sample.jpg',
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      metadata: { prompt: 'Hero image for Victor IA dashboard', model: 'GPT Image 2' }
    },
    {
      id: 'demo-002', filename: 'presentacion-roes.html', original_name: 'Propuesta ROES & CO',
      category: 'presentaciones', mime_type: 'text/html', file_size: 142000,
      storage_url: '#',
      thumbnail_url: '',
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
      metadata: { frames: 14, client: 'ROES & CO' }
    },
    {
      id: 'demo-003', filename: 'victor-vo-intro.mp3', original_name: 'Victor IA — Voice Over Intro',
      category: 'voice_overs', mime_type: 'audio/mpeg', file_size: 1840000,
      storage_url: '#',
      thumbnail_url: '',
      created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      metadata: { voice_id: 'iDEmt5MnqUotdwCIVplo', duration_s: 23 }
    },
    {
      id: 'demo-004', filename: 'lativa-spot-4k.mp4', original_name: 'LATIVA — Spot Comercial 4K',
      category: 'videos', mime_type: 'video/mp4', file_size: 98000000,
      storage_url: '#',
      thumbnail_url: '',
      created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
      metadata: { model: 'Seedance 2.0', duration_s: 45 }
    },
    {
      id: 'demo-005', filename: 'bg-music-luxury.mp3', original_name: 'Background Luxury Ambient',
      category: 'musica', mime_type: 'audio/mpeg', file_size: 4200000,
      storage_url: '#',
      thumbnail_url: '',
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
      metadata: { bpm: 90, genre: 'ambient' }
    }
  ];

  let assets = [...DEMO_ASSETS];
  if (category && category !== 'todos') assets = assets.filter(a => a.category === category);
  if (search) assets = assets.filter(a => a.original_name.toLowerCase().includes(search.toLowerCase()));
  if (from) assets = assets.filter(a => new Date(a.created_at) >= new Date(from));
  if (to)   assets = assets.filter(a => new Date(a.created_at) <= new Date(to));
  assets = assets.slice(0, limitNum);

  return res.status(200).json({ ok: true, assets, total: assets.length, source: 'demo' });
}
