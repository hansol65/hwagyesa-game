import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { ENDINGS, type Ending } from '../game/engine';
import { endingArt } from './EndingBook';

/**
 * 엔딩 공유: 버튼 하나. 폰에서는 공유 창(카톡 등), 안 되는 곳에서는 링크 복사.
 * 링크는 /s/<엔딩 id> → api/s.ts 가 카톡·트위터 미리보기(그림·제목)를 붙여 주고 게임(?e=)으로 보낸다.
 * 링크에는 엔딩 id만 싣는다 (이름은 안 싣는다).
 */
export function shareUrl(endingId: string) {
  const { origin, hostname } = window.location;
  // 로컬 개발 서버에는 /s/ 함수가 없어서 바로 ?e= 로
  const local = hostname === 'localhost' || hostname === '127.0.0.1';
  return local ? `${origin}/?e=${encodeURIComponent(endingId)}` : `${origin}/s/${encodeURIComponent(endingId)}`;
}

/** 주소에 ?e=엔딩 이 있으면 그 엔딩 */
export function challengeFromUrl(): Ending | null {
  const id = new URLSearchParams(window.location.search).get('e');
  return (id && ENDINGS.find((e) => e.id === id)) || null;
}

export function ShareButton({ ending }: { ending: Ending }) {
  const [note, setNote] = useState('');

  const share = async () => {
    const url = shareUrl(ending.id);
    const text = `나는 10년 뒤 ‘${ending.title}’. 너는 어떤 어른이 될까?`;
    if (navigator.share) {
      try {
        await navigator.share({ title: '매주 일요일', text, url });
        setNote('');
        return;
      } catch (e) {
        // 공유 창을 닫은 거면 아무것도 안 한다
        if ((e as DOMException)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setNote('링크를 복사했어요. 카톡에 붙여 넣으면 그림과 함께 보여요.');
    } catch {
      setNote(url);
    }
  };

  return (
    <div className="share">
      <button className="share-btn" onClick={share}>
        <Share2 size={16} strokeWidth={1.75} aria-hidden="true" />
        공유하기
      </button>
      <p className="share-note" role="status">{note}</p>
    </div>
  );
}

/** 시작 화면: 공유 링크로 들어왔을 때 */
export function ChallengeBanner({ owned }: { owned: string[] }) {
  const [ending] = useState(challengeFromUrl);
  if (!ending) return null;
  const no = ENDINGS.findIndex((e) => e.id === ending.id) + 1;
  const have = owned.includes(ending.id);
  return (
    <aside className="challenge">
      <img src={endingArt(ending.id, true)} alt="" width={120} height={80} />
      <p>
        <span className="ch-kicker">친구가 보낸 엔딩 · 엔딩 {String(no).padStart(2, '0')}</span>
        <strong>친구는 10년 뒤 ‘{ending.title}’</strong>
        <span className="ch-sub">{have ? '나도 본 엔딩이에요. 이번엔 다른 어른이 돼 볼까요?' : '나는 어떤 어른이 될까요? 같은 엔딩에 닿을 수 있을까요?'}</span>
      </p>
    </aside>
  );
}
