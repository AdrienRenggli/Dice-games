// Cloudflare Worker: the shared Hall of fame & shame for the Yatzy page.
//   GET    /entries       list all entries
//   POST   /entries       add one  {name, score, date: 'YYYY-MM-DD', mode: 'classic' | 'dry'}
//   DELETE /entries/:id   hide one (soft delete, restorable in the database)
// No login: anyone with the site can add or delete, by design. Inputs are validated here.

const ALLOWED_ORIGINS = [
  /^https:\/\/la-ine\.github\.io$/,
  /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/, // local testing
];
const FAME_ABOVE = 300, SHAME_BELOW = 170, MAX_SCORE = 375, MAX_ENTRIES = 1000;

function corsHeaders(req) {
  const origin = req.headers.get('Origin') || '';
  if (!ALLOWED_ORIGINS.some(r => r.test(origin))) return { Vary: 'Origin' };
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (data, status, headers) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});

export default {
  async fetch(req, env) {
    const h = corsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const path = new URL(req.url).pathname.replace(/\/+$/, '');

    try {
      if (path === '/entries' && req.method === 'GET') {
        const { results } = await env.DB
          .prepare('SELECT id, name, score, date, mode FROM entries WHERE deleted_at IS NULL ORDER BY score DESC, date ASC')
          .all();
        return json({ entries: results }, 200, h);
      }

      if (path === '/entries' && req.method === 'POST') {
        let body;
        try { body = await req.json(); } catch { return json({ error: 'Invalid JSON' }, 400, h); }
        const name = String(body.name ?? '').trim().replace(/\s+/g, ' ');
        const score = Number(body.score);
        const date = String(body.date ?? '');
        const mode = body.mode === 'dry' ? 'dry' : 'classic';
        if (!name || name.length > 24) return json({ error: 'Name must be 1 to 24 characters' }, 400, h);
        if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return json({ error: `Score must be 0 to ${MAX_SCORE}` }, 400, h);
        if (!(score > FAME_ABOVE || score < SHAME_BELOW)) return json({ error: `Only above ${FAME_ABOVE} or below ${SHAME_BELOW}` }, 400, h);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return json({ error: 'Date must be YYYY-MM-DD' }, 400, h);

        const { count } = await env.DB.prepare('SELECT COUNT(*) AS count FROM entries WHERE deleted_at IS NULL').first();
        if (count >= MAX_ENTRIES) return json({ error: 'The Hall is full' }, 409, h);

        const id = crypto.randomUUID();
        await env.DB.prepare('INSERT INTO entries (id, name, score, date, mode) VALUES (?, ?, ?, ?, ?)')
          .bind(id, name, score, date, mode).run();
        return json({ entry: { id, name, score, date, mode } }, 201, h);
      }

      const del = path.match(/^\/entries\/([0-9a-f-]{36})$/);
      if (del && req.method === 'DELETE') {
        const r = await env.DB.prepare("UPDATE entries SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL")
          .bind(del[1]).run();
        return r.meta.changes ? json({ ok: true }, 200, h) : json({ error: 'Not found' }, 404, h);
      }

      return json({ error: 'Not found' }, 404, h);
    } catch (e) {
      return json({ error: 'Server error' }, 500, h);
    }
  },
};
