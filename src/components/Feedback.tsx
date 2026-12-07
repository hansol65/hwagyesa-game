import { useEffect, useRef, useState, type RefObject } from 'react';
import { X } from 'lucide-react';

/**
 * 한 마디 남기기: 기분 한 번 누르기 + 하고 싶은 말(선택). /api/feedback 으로 보낸다.
 * 이름·연락처는 받지 않는다.
 * 엔딩 화면에서 엔딩 카드를 읽고 아래로 내리면 팝업(FeedbackPopup)으로 한 번 뜬다.
 */
/** 마지막으로 보낸 때. 최근에 보냈으면 팝업을 저절로 띄우지 않는다 */
const SENT_KEY = 'hwagyesa-feedback-sent';
const QUIET_DAYS = 7;
const MOODS = [
  ['fun', '재밌었어요'],
  ['meh', '그냥 그래요'],
  ['bored', '지루했어요'],
] as const;

type Mood = (typeof MOODS)[number][0];

export function Feedback({ ending, onSent }: { ending?: string; onSent?: () => void }) {
  const [mood, setMood] = useState<Mood | null>(null);
  const [msg, setMsg] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  if (state === 'done') {
    return <p className="fb-done" role="status">고마워요. 다음 판을 만들 때 꼭 읽을게요.</p>;
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mood && !msg.trim()) return;
    setState('sending');
    try {
      const r = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood, msg, ending }),
      });
      setState(r.ok ? 'done' : 'error');
      if (r.ok) {
        try {
          localStorage.setItem(SENT_KEY, String(Date.now()));
        } catch {
          /* 저장이 안 돼도 괜찮다 */
        }
        onSent?.();
      }
    } catch {
      setState('error');
    }
  };

  return (
    <form className="feedback" onSubmit={send}>
      <h3 className="fb-title">한 판 해 보니 어땠어요?</h3>
      <p className="fb-lead">한 번만 눌러 주셔도 다음 업데이트에 큰 힘이 돼요.</p>
      <div className="fb-moods" role="radiogroup" aria-label="한 판 해 본 느낌">
        {MOODS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={mood === id}
            className={mood === id ? 'fb-mood on' : 'fb-mood'}
            onClick={() => setMood(mood === id ? null : id)}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="fb-label" htmlFor="fb-msg">
        바라는 점이나 이상했던 장면 (안 써도 돼요)
      </label>
      <textarea
        id="fb-msg"
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
        maxLength={800}
        rows={3}
        placeholder="예: 학생회 장면이 너무 길었어요"
      />
      <div className="fb-row">
        <button className="share-btn" type="submit" disabled={state === 'sending' || (!mood && !msg.trim())}>
          {state === 'sending' ? '보내는 중…' : '보내기'}
        </button>
        {state === 'error' && <span className="fb-err" role="alert">지금은 못 보냈어요. 잠시 뒤에 다시 눌러 주세요.</span>}
      </div>
    </form>
  );
}

function sentRecently() {
  try {
    const t = Number(localStorage.getItem(SENT_KEY));
    return !!t && Date.now() - t < QUIET_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * 엔딩 카드(after)의 아래쪽이 화면 위로 올라가면(= 엔딩을 다 읽고 내리면) 한 번 뜬다.
 * 닫거나 보내면 이 판에서는 다시 안 뜬다. 버튼(open)으로는 언제든 다시 연다.
 */
export function FeedbackPopup({ ending, after }: { ending: string; after: RefObject<HTMLElement> }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(false);

  const open = () => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    setShown(true);
  };
  const close = () => ref.current?.close();

  useEffect(() => {
    if (shown || sentRecently()) return;
    const onScroll = () => {
      const el = after.current;
      if (!el || window.scrollY < 80) return;
      // 엔딩 카드 바닥이 화면 가운데보다 위로 올라가면
      if (el.getBoundingClientRect().bottom < window.innerHeight * 0.5) {
        window.removeEventListener('scroll', onScroll);
        setTimeout(open, 400);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [shown, after]);

  return (
    <>
      <button className="textlink fb-open" type="button" onClick={open}>
        의견 남기기
      </button>
      <dialog
        ref={ref}
        className="fb-dialog"
        aria-label="한 판 해 보니 어땠어요?"
        onClick={(e) => {
          // 바깥(어두운 곳)을 누르면 닫는다
          if (e.target === e.currentTarget) close();
        }}
      >
        <button className="fb-close" type="button" onClick={close} aria-label="닫기">
          <X size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <Feedback ending={ending} onSent={() => setTimeout(close, 1600)} />
      </dialog>
    </>
  );
}
