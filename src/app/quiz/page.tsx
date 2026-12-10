'use client';

import { useState } from 'react';
import quizData from '@/data/quiz.json';
import { IconArrowRight, IconShare } from '@/components/ui/Icons';
import { soundEngine } from '@/lib/audio/soundEngine';

function QuizScaleVisual({ id }: { id: string }) {
  if (id === 'sun-earth-model') {
    return (
      <svg viewBox="0 0 360 64" className="w-full h-16" aria-hidden="true">
        <line x1="54" y1="32" x2="324" y2="32" stroke="rgba(255,255,255,0.14)" strokeDasharray="3 4" />
        <circle cx="42" cy="32" r="22" fill="#FFB347" />
        <circle cx="324" cy="32" r="10" fill="none" stroke="#6B93D6" strokeOpacity="0.45" />
        <circle cx="324" cy="32" r="2.2" fill="#6B93D6" />
        <text x="188" y="22" fill="#FFB347" fontSize="11" textAnchor="middle">15 m apart (107 Sun widths)</text>
      </svg>
    );
  }
  if (id === 'light-to-earth') {
    return (
      <svg viewBox="0 0 360 64" className="w-full h-16" aria-hidden="true">
        <circle cx="36" cy="32" r="14" fill="#FFB347" />
        <line x1="56" y1="32" x2="316" y2="32" stroke="#FFF4D6" strokeWidth="2" strokeDasharray="8 6" />
        <circle cx="326" cy="32" r="7" fill="#6B93D6" />
        <text x="186" y="22" fill="#FFF4D6" fontSize="11" textAnchor="middle">c = 299,792 km/s · 8m 20s</text>
      </svg>
    );
  }
  if (id === 'saturn-rings-thickness') {
    return (
      <svg viewBox="0 0 360 64" className="w-full h-16" aria-hidden="true">
        <ellipse cx="180" cy="32" rx="140" ry="12" fill="none" stroke="#E4D191" strokeWidth="2" />
        <circle cx="180" cy="32" r="16" fill="#E4D191" />
        <text x="180" y="58" fill="#8A8F98" fontSize="11" textAnchor="middle">282,000 km wide · 10–30 m thin</text>
      </svg>
    );
  }
  if (id === 'venus-day-year') {
    return (
      <svg viewBox="0 0 360 64" className="w-full h-16" aria-hidden="true">
        <rect x="24" y="14" width="243" height="12" rx="6" fill="#E3BB76" />
        <rect x="24" y="36" width="224" height="12" rx="6" fill="#6B93D6" fillOpacity="0.6" />
        <text x="275" y="24" fill="#E3BB76" fontSize="11">Spin: 243d</text>
        <text x="256" y="46" fill="#F1F2F4" fontSize="11">Orbit: 224.7d</text>
      </svg>
    );
  }
  if (id === 'pale-blue-dot-distance') {
    return (
      <svg viewBox="0 0 360 64" className="w-full h-16" aria-hidden="true">
        <line x1="110" y1="6" x2="210" y2="58" stroke="#FFB347" strokeOpacity="0.22" strokeWidth="28" />
        <circle cx="162" cy="32" r="2.2" fill="#7DD3FC" />
        <text x="246" y="36" fill="#7DD3FC" fontSize="11">40.5 AU · 0.12 px</text>
      </svg>
    );
  }
  if (id === 'saturn-density') {
    return (
      <svg viewBox="0 0 360 64" className="w-full h-16" aria-hidden="true">
        <rect x="24" y="16" width="100" height="10" rx="5" fill="#6B93D6" />
        <rect x="24" y="36" width="69" height="10" rx="5" fill="#E4D191" />
        <text x="134" y="25" fill="#6B93D6" fontSize="11">Water: 1.00 g/cm³</text>
        <text x="102" y="45" fill="#E4D191" fontSize="11">Saturn: 0.687 g/cm³</text>
      </svg>
    );
  }
  if (id === 'neptune-winds') {
    return (
      <svg viewBox="0 0 360 64" className="w-full h-16" aria-hidden="true">
        <path d="M 30 24 Q 140 12, 260 24 T 330 24" fill="none" stroke="#3F54BA" strokeWidth="3" />
        <path d="M 48 42 Q 160 32, 280 42 T 340 42" fill="none" stroke="#7DD3FC" strokeWidth="2.5" />
        <text x="180" y="16" fill="#7DD3FC" fontSize="11" textAnchor="middle">Up to 2,100 km/h supersonic jets</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 360 64" className="w-full h-16" aria-hidden="true">
      <rect x="20" y="24" width="318" height="14" rx="7" fill="#FFB347" />
      <rect x="338.5" y="24" width="3" height="14" rx="1.5" fill="#7DD3FC" />
      <text x="180" y="16" fill="#FFB347" fontSize="11" textAnchor="middle">Sun: 99.86% · All 8 planets: 0.14%</text>
    </svg>
  );
}

export default function QuizPage() {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = quizData[index];

  const handleChoose = (optIndex: number) => {
    if (selected !== null) return;
    setSelected(optIndex);
    const isCorrect = optIndex === q.correctIndex;
    soundEngine.playQuizFeedback(isCorrect);
    if (isCorrect) {
      setScore((s) => s + 1);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
    } else {
      setStreak(0);
    }
  };

  const handleNext = () => {
    if (index + 1 >= quizData.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  };

  const handleRestart = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setFinished(false);
  };

  const downloadResultCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#05060A';
    ctx.fillRect(0, 0, 1200, 630);

    ctx.fillStyle = '#8A8F98';
    ctx.font = '600 18px monospace';
    ctx.fillText('ORBITALIS · SOLAR SYSTEM QUIZ', 72, 92);

    ctx.fillStyle = '#FFB347';
    ctx.font = 'bold 124px sans-serif';
    ctx.fillText(`${score} / ${quizData.length}`, 72, 270);

    ctx.fillStyle = '#F1F2F4';
    ctx.font = '32px sans-serif';
    ctx.fillText('Every answer verified against NASA Planetary Fact Sheets.', 72, 345);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `orbitalis-quiz-${score}-of-${quizData.length}.png`;
    a.click();
  };

  return (
    <div className="min-h-[100dvh] pt-28 pb-24 px-6 sm:px-12 max-w-3xl mx-auto flex flex-col justify-center">
      {!finished ? (
        <div className="orbital-panel p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--color-muted)] mb-6">
            <span>Question {index + 1} of {quizData.length}</span>
            <div className="flex items-center gap-4 tabular-nums">
              {streak > 1 && <span className="text-[#4ADE80]">Streak ×{streak}</span>}
              <span>Score: {score}</span>
            </div>
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-4xl font-bold leading-tight text-[#F1F2F4]">
            {q.question}
          </h1>

          <div className="mt-8 space-y-3">
            {q.options.map((opt, i) => {
              const isChosen = selected === i;
              const isCorrect = i === q.correctIndex;
              const showState = selected !== null;

              let bg = 'rgba(255,255,255,0.04)';
              if (showState && isCorrect) {
                bg = 'rgba(74,222,128,0.16)';
              } else if (showState && isChosen && !isCorrect) {
                bg = 'rgba(248,113,113,0.16)';
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => handleChoose(i)}
                  className="w-full text-left px-5 py-4 rounded-xl transition-colors min-h-[52px] flex items-center justify-between text-base hover:bg-white/[0.08] disabled:hover:bg-transparent"
                  style={{ background: bg }}
                >
                  <span>{opt}</span>
                  {showState && isCorrect && (
                    <span className="text-sm font-medium text-[#4ADE80]">Correct</span>
                  )}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="mt-6 pt-5 space-y-4">
              <div className="rounded-xl bg-[#05060A]/80 px-4 py-3">
                <QuizScaleVisual id={q.id} />
              </div>
              <p className="text-sm text-[#F1F2F4]/85 leading-relaxed">
                {q.explanation}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <a
                  href={q.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[var(--color-muted)] underline underline-offset-4 hover:text-[#FFB347]"
                >
                  Source: {q.sourceLabel}
                </a>
                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-pill btn-pill--accent text-sm"
                >
                  {index + 1 >= quizData.length ? 'See result' : 'Next question'}
                  <IconArrowRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="orbital-panel p-8 sm:p-12 text-center">
          <p className="text-sm text-[var(--color-muted)]">
            Final score{bestStreak > 1 ? ` · Best streak ×${bestStreak}` : ''}
          </p>
          <h1
            className="mt-4 font-[family-name:var(--font-display)] font-bold text-[#FFB347] tabular-nums"
            style={{ fontSize: 'clamp(3.5rem, 8vw, 6rem)' }}
          >
            {score} / {quizData.length}
          </h1>
          <p className="mt-4 text-base text-[#F1F2F4]/85 max-w-md mx-auto">
            {score >= 7
              ? 'Deep-space navigator. You feel the true scale between worlds.'
              : score >= 5
                ? 'Solid orbital instincts. Take another drift past Saturn and Neptune.'
                : 'Space is stranger than textbooks make it look — explore the worlds and try again.'}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={downloadResultCard}
              className="btn-pill btn-pill--accent"
            >
              <IconShare size={15} />
              Save result card
            </button>
            <button type="button" onClick={handleRestart} className="btn-pill">
              Play again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
