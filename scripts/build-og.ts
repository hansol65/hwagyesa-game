/**
 * 카톡·트위터 링크 미리보기용 그림과 목록을 만든다.  npm run og
 *
 *   public/art/endings/<id>.webp → public/og/<id>.jpg  (1200×630, 미리보기는 webp를 못 읽는 곳이 있어서 jpg)
 *   public/art/bg/lantern-temple.webp → public/og/cover.jpg  (첫 화면 링크)
 *   src/data/endings.json → api/_endings.ts  (api/s.ts 가 엔딩 제목을 읽는다)
 *
 * 엔딩 그림이나 제목이 바뀌면 다시 돌린다.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import endingsData from '../src/data/endings.json';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/og');
fs.mkdirSync(OUT, { recursive: true });

async function og(src: string, out: string) {
  // 도트 그림이라 키울 때 뭉개지지 않게 nearest, 위아래만 조금 잘라 1200×630
  await sharp(src)
    .resize(1200, 800, { kernel: 'nearest', fit: 'cover' })
    .resize(1200, 630, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(out);
}

const endings = (endingsData as { endings: { id: string; title: string }[] }).endings;
for (const e of endings) {
  const src = path.join(ROOT, 'public/art/endings', `${e.id}.webp`);
  if (fs.existsSync(src)) await og(src, path.join(OUT, `${e.id}.jpg`));
  else console.warn(`그림 없음: ${e.id}`);
}
await og(path.join(ROOT, 'public/art/bg/lantern-temple.webp'), path.join(OUT, 'cover.jpg'));

const list = Object.fromEntries(endings.map((e) => [e.id, e.title]));
fs.writeFileSync(
  path.join(ROOT, 'api/_endings.ts'),
  `// scripts/build-og.ts 가 만든다. 손으로 고치지 말 것\nexport const ENDING_TITLES: Record<string, string> = ${JSON.stringify(list, null, 2)};\n`,
);
console.log(`엔딩 ${endings.length}개 + 표지 → public/og/`);
