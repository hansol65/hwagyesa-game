import { useState } from 'react';

/**
 * 한 마디 남기기: 기분 한 번 누르기 + 하고 싶은 말(선택). /api/feedback 으로 보낸다.
 * 이름·연락처는 받지 않는다.
 */
const MOODS = [
  ['fun', '재밌었어요'],
  ['meh', '그냥 그래요'],
  ['bored', '지루했어요'],
] as const;

type Mood = (typeof MOODS)[number][0];

export function Feedback({ ending }: { ending?: string }) {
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
