/**
 * 공유 링크 /s/<엔딩 id> (vercel.json 에서 /api/s?e=<id> 로 넘긴다).
 * 카톡·트위터 같은 미리보기 봇은 자바스크립트를 안 돌려서, 엔딩마다 그림·제목을 담은 작은 HTML을 준다.
 * 사람은 바로 게임(/?e=<id>)으로 넘어간다.
 */
import { ENDING_TITLES } from './_endings.js';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get('e') ?? '';
  const title = Object.hasOwn(ENDING_TITLES, id) ? ENDING_TITLES[id] : null;
  const base = `${url.protocol}//${url.host}`;
  const game = title ? `${base}/?e=${encodeURIComponent(id)}` : `${base}/`;
  const ogTitle = title ? `친구는 10년 뒤 ‘${title}’` : '매주 일요일';
  const desc = '일요일마다 무엇을 고르느냐에 따라 10년 뒤 다른 어른이 돼요. 너는 어떤 어른이 될까?';
  const image = `${base}/og/${title ? encodeURIComponent(id) : 'cover'}.jpg`;

  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>${esc(ogTitle)} · 매주 일요일</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="매주 일요일">
<meta property="og:title" content="${esc(ogTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(title ? `${base}/s/${encodeURIComponent(id)}` : `${base}/`)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url=${esc(game)}">
<link rel="canonical" href="${esc(game)}">
</head>
<body>
<script>location.replace(${JSON.stringify(game)})</script>
<p><a href="${esc(game)}">매주 일요일로 가기</a></p>
</body>
</html>`;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
  });
}
