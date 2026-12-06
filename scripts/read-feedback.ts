// 쌓인 피드백 읽기: KV_REST_API_URL=... KV_REST_API_TOKEN=... npx tsx scripts/read-feedback.ts [개수]
// (Vercel에서 `vercel env pull .env.local` 로 받아 두면 값이 거기 있다)
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
if (!url || !token) {
  console.log('KV_REST_API_URL / KV_REST_API_TOKEN 이 필요해요.');
  process.exit(1);
}
const n = Number(process.argv[2] ?? 50);
const r = await fetch(`${url}/lrange/feedback/0/${n - 1}`, { headers: { Authorization: `Bearer ${token}` } });
const { result } = (await r.json()) as { result: string[] };
const MOOD: Record<string, string> = { fun: '재밌음', meh: '그냥', bored: '지루함' };
for (const raw of result) {
  const e = JSON.parse(raw) as { t: string; mood: string | null; msg: string; ending: string | null };
  console.log(`${e.t.slice(0, 16).replace('T', ' ')}  ${(e.mood ? MOOD[e.mood] : '-').padEnd(4)}  ${e.ending ?? ''}\n  ${e.msg || '(말 없음)'}`);
}
export {};
