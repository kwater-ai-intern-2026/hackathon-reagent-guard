/* Vercel 서버 함수: 시연 자료를 Redis(Upstash)에 저장해 모든 브라우저·기기가 같은 자료를 보게 한다.
   GET  /api/db?since=<rev>  → 서버 자료가 since보다 새로우면 전체를, 같으면 {same:true}만 돌려준다
   POST /api/db {base, st}   → 서버 rev가 base와 같을 때만 저장한다 (다르면 409: 다른 사람이 먼저 저장함)
   환경 변수(Vercel > Storage > Upstash Redis 를 연결하면 자동으로 생긴다): KV_REST_API_URL, KV_REST_API_TOKEN */
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const REV = 'reagent-guard:v4:rev', DOC = 'reagent-guard:v4:state';
const MAX = 3500000; // 자료 크기 한도 (글자 수)
/* 서버에서 한 번에 확인하고 저장한다: rev가 base와 같을 때만 쓰고 rev를 1 올린다 */
const CAS = "local c=tonumber(redis.call('GET',KEYS[1]) or '0'); if c~=tonumber(ARGV[1]) then return -1 end; redis.call('SET',KEYS[2],ARGV[2]); redis.call('SET',KEYS[1],tostring(c+1)); return c+1";

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({ error: 'nostore' });
  try {
    if (req.method === 'GET') {
      const since = Number((req.query && req.query.since) ?? -1);
      const [rev, raw] = await redis(['MGET', REV, DOC]); // 한 번에 읽어 rev와 자료가 어긋나지 않게 한다
      const n = Number(rev || 0);
      if (!n || !raw) return res.status(200).json({ ok: true, rev: 0, empty: true });
      if (n <= since) return res.status(200).json({ ok: true, rev: n, same: true });
      return res.status(200).json({ ok: true, rev: n, st: JSON.parse(raw) });
    }
    if (req.method === 'POST') {
      let b = req.body;
      if (typeof b === 'string') b = JSON.parse(b);
      if (!b || typeof b.base !== 'number' || !b.st || !Array.isArray(b.st.items) || !Array.isArray(b.st.requests)) return res.status(400).json({ error: 'bad-request' });
      const s = JSON.stringify(b.st);
      if (s.length > MAX) return res.status(413).json({ error: 'too-large' });
      const out = await redis(['EVAL', CAS, '2', REV, DOC, String(b.base), s]);
      if (out === -1) return res.status(409).json({ error: 'conflict' });
      return res.status(200).json({ ok: true, rev: out });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(500).json({ error: 'server', message: String(e.message || e) });
  }
};
