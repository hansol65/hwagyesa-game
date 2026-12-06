// 판마다 얼마나 같은 장면이 나오나: npx tsx scripts/variety.ts [판 수]
// 두 판을 이어서 했을 때 겹치는 장면 비율과, 장면 칸마다 나올 수 있는 장면 수를 본다.
import { advance, choose, enterStudent, enterUniversity, newGame, startNextYear } from '../src/game/engine';
import { CHAPTERS } from '../src/game/calendar';
import type { GameState } from '../src/game/types';
import { DREAMS } from '../src/game/dreams';

function play(history: string[][] = []): { ids: string[]; bySlot: string[] } {
  let s: GameState = newGame('테스트', 'female', Math.random, undefined, history.flat());
  const ids: string[] = [];
  const bySlot: string[] = [];
  for (let i = 0; i < 500; i++) {
    if (s.phase === 'graduated') {
      const st = CHAPTERS[s.chapter].stage;
      if (st === 'kid') s = enterStudent(s, Math.random, DREAMS[0].id);
      else if (st === 'student') s = enterUniversity(s, Math.random);
      else break;
      continue;
    }
    if (s.phase === 'yearEnd') { s = startNextYear(s, Math.random); continue; }
    if (s.phase === 'result') { s = advance(s, Math.random); continue; }
    ids.push(s.event!.id);
    bySlot.push(`${s.chapter}-${s.slotIndex}`);
    s = choose(s, Math.floor(Math.random() * s.event!.choices.length), Math.random);
  }
  return { ids, bySlot };
}

const N = Number(process.argv[2] ?? 2000);
const perSlot = new Map<string, Map<string, number>>();
let overlap = 0;
let prev: string[] | null = null;
let hist: string[][] = [];
for (let i = 0; i < N; i++) {
  const { ids, bySlot } = play(process.argv.includes('--hist') ? hist : []);
  ids.forEach((id, j) => {
    const m = perSlot.get(bySlot[j]) ?? new Map();
    m.set(id, (m.get(id) ?? 0) + 1);
    perSlot.set(bySlot[j], m);
  });
  if (prev) overlap += ids.filter((x) => prev!.includes(x)).length / ids.length;
  prev = ids;
  hist = [...hist, ids].slice(-2);
}
console.log(`바로 앞 판과 겹치는 장면: ${Math.round((overlap / (N - 1)) * 100)}%`);
for (const [k, m] of [...perSlot].sort()) {
  const top = [...m].sort((a, b) => b[1] - a[1]);
  const share = Math.round((top[0][1] / N) * 100);
  console.log(`${k.padEnd(5)} 장면 ${String(m.size).padStart(3)}가지 · 가장 잦은 것 ${share}% (${top[0][0]})`);
}
