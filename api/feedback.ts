/**
 * 플레이어 한 마디를 받아 Upstash Redis 목록(feedback)에 쌓는다. Vercel 함수.
 *
 * 켜는 법: Vercel 프로젝트 → Storage(Marketplace) → Upstash Redis 연결.
 * 연결하면 KV_REST_API_URL / KV_REST_API_TOKEN 이 자동으로 들어온다.
 * 읽는 법: Upstash 콘솔 Data Browser에서 feedback 키, 또는 scripts/read-feedback.ts.
 */
const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

const MOODS = ['fun', 'meh', 'bored'] as const;
const MAX_LEN = 800;
/** 한 사람(IP)이 10분에 보낼 수 있는 수 */
const PER_10MIN = 5;

async function redis(cmd: (string | number)[][]) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  return (await r.json()) as { result: unknown }[];
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export async function POST(request: Request) {
  if (!URL_ || !TOKEN) return json(503, { error: 'not-configured' });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'bad-json' });
  }
  const mood = MOODS.includes(body.mood as (typeof MOODS)[number]) ? (body.mood as string) : null;
  const msg = typeof body.msg === 'string' ? body.msg.trim().slice(0, MAX_LEN) : '';
  const ending = typeof body.ending === 'string' ? body.ending.slice(0, 40) : null;
  if (!mood && !msg) return json(400, { error: 'empty' });

  const ip = (request.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
  const rateKey = `fb-rate:${ip}`;
  const [count] = await redis([['INCR', rateKey], ['EXPIRE', rateKey, 600, 'NX']]);
  if (Number(count.result) > PER_10MIN) return json(429, { error: 'too-many' });

  const entry = { t: new Date().toISOString(), mood, msg, ending };
  await redis([['LPUSH', 'feedback', JSON.stringify(entry)], ['LTRIM', 'feedback', 0, 4999]]);
  return json(200, { ok: true });
}
