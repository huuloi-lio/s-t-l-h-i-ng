import React, { useEffect, useState } from 'react';
import { Check, HelpCircle, RotateCcw, Send, Volume2 } from 'lucide-react';
import { audioManager } from '../game/audio';
import {
  evaluateQ1Answer,
  Q1_EXPERT_HINT,
  Q1_PROMPT_TEXT,
  Q2_OPTIONS,
  Q2_QUESTION,
  Q3_OPTIONS,
  Q3_QUESTION,
  Q4_OPTIONS,
  Q4_QUESTION,
  SPEAKER_META,
} from '../game/storyData';
import type { DialogueLine, QuizResult, SpeakerId } from '../game/types';

function VoiceWaveBars() {
  return (
    <span className="inline-flex items-end gap-[2px] h-3.5 ml-1.5" aria-label="Đang nói">
      <span className="w-[3px] h-full bg-[#0f766e] rounded-sm voice-wave-bar" style={{ animationDelay: '0ms' }} />
      <span className="w-[3px] h-full bg-[#0f766e] rounded-sm voice-wave-bar" style={{ animationDelay: '160ms' }} />
      <span className="w-[3px] h-full bg-[#0f766e] rounded-sm voice-wave-bar" style={{ animationDelay: '320ms' }} />
    </span>
  );
}

interface DialogueBoxProps {
  line: DialogueLine;
  speakingSpeaker: SpeakerId | null;
  currentIndex: number;
  totalLines: number;
  nextLabel?: string;
  onNext: () => void;
  extraAction?: React.ReactNode;
}

export function DialogueBox({
  line,
  speakingSpeaker,
  currentIndex,
  totalLines,
  nextLabel = 'Tiếp tục',
  onNext,
  extraAction,
}: DialogueBoxProps) {
  const [displayed, setDisplayed] = useState('');
  const [doneTyping, setDoneTyping] = useState(false);

  useEffect(() => {
    setDisplayed('');
    setDoneTyping(false);
    let idx = 0;
    const text = line.text;
    const timer = window.setInterval(() => {
      idx += 2;
      if (idx >= text.length) {
        setDisplayed(text);
        setDoneTyping(true);
        window.clearInterval(timer);
      } else {
        setDisplayed(text.slice(0, idx));
      }
    }, 18);
    return () => window.clearInterval(timer);
  }, [line.id, line.text]);

  const meta = SPEAKER_META[line.speaker];
  const isSpeaking = speakingSpeaker === line.speaker;

  const handlePrimary = () => {
    if (!doneTyping) {
      setDisplayed(line.text);
      setDoneTyping(true);
      return;
    }
    onNext();
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[min(780px,94vw)] z-30 pointer-events-auto">
      <div className="bg-[#faf8f4] border border-[#1c2833]/15 rounded-xl shadow-[0_14px_38px_rgba(15,23,42,0.22)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="font-bold text-[15px] tracking-tight whitespace-nowrap"
              style={{ color: meta.color }}
            >
              {line.speakerLabel}
            </span>
            {isSpeaking && <VoiceWaveBars />}
            <span className="text-[#1c2833]/35 text-xs">·</span>
            <span className="text-xs text-[#475569] truncate">
              {line.emotion || meta.role}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {totalLines > 1 && (
              <span className="text-xs text-[#64748b] tabular-nums">
                {currentIndex + 1}/{totalLines}
              </span>
            )}
            <button
              type="button"
              onClick={() => audioManager.speak(line.speaker, line.text)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0f766e] hover:bg-[#0f766e]/10 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              title="Nghe lại lời thoại"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Nghe lại
            </button>
          </div>
        </div>

        <p className="text-[15px] sm:text-base leading-relaxed text-[#1c2833] min-h-[3.2rem]">
          {displayed}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2.5 mt-3 pt-3 border-t border-[#1c2833]/10">
          {extraAction}
          <button
            type="button"
            onClick={handlePrimary}
            className="px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#0f766e] hover:bg-[#0d645e] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {doneTyping ? nextLabel : 'Hiện hết'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface CoHaiQuizBoxProps {
  speakingSpeaker: SpeakerId | null;
  onComplete: (result: QuizResult) => void;
}

export function CoHaiQuizBox({ speakingSpeaker, onComplete }: CoHaiQuizBoxProps) {
  const [step, setStep] = useState<'q1' | 'q2' | 'q3' | 'q4'>('q1');

  // Q1 free-text state
  const [q1Input, setQ1Input] = useState('');
  const [q1Attempts, setQ1Attempts] = useState(0);
  const [q1Feedback, setQ1Feedback] = useState<string | null>(null);
  const [q1Matched, setQ1Matched] = useState<string[]>([]);
  const [q1Score, setQ1Score] = useState(0);
  const [q1Done, setQ1Done] = useState(false);
  const [showExpertHint, setShowExpertHint] = useState(false);

  // Q2 multi-select state
  const [q2Selected, setQ2Selected] = useState<string[]>([]);
  const [q2Feedback, setQ2Feedback] = useState<string | null>(null);
  const [q2Score, setQ2Score] = useState(0);
  const [q2Done, setQ2Done] = useState(false);

  // Q3 single-select state
  const [q3Selected, setQ3Selected] = useState<string>('');
  const [q3Feedback, setQ3Feedback] = useState<string | null>(null);
  const [q3Score, setQ3Score] = useState(0);
  const [q3Done, setQ3Done] = useState(false);

  // Q4 single-select state
  const [q4Selected, setQ4Selected] = useState<string>('');
  const [q4Feedback, setQ4Feedback] = useState<string | null>(null);
  const [q4Score, setQ4Score] = useState(0);
  const [q4Done, setQ4Done] = useState(false);

  // Speak question when moving to a new step
  useEffect(() => {
    const prompt =
      step === 'q1'
        ? Q1_PROMPT_TEXT
        : step === 'q2'
          ? Q2_QUESTION
          : step === 'q3'
            ? Q3_QUESTION
            : Q4_QUESTION;
    audioManager.speak('cohai', prompt);
  }, [step]);

  const handleQ1Submit = () => {
    if (!q1Input.trim()) return;
    const ev = evaluateQ1Answer(q1Input);
    const nextAttempt = q1Attempts + 1;
    setQ1Attempts(nextAttempt);
    setQ1Matched(ev.matchedGroups.map((g) => g.label));
    const bestScore = Math.max(q1Score, ev.score);
    setQ1Score(bestScore);

    if (ev.passed) {
      audioManager.playCorrectChime();
      const msg =
        ev.matchedGroups.length === 3
          ? 'Trời ơi con nói rõ quá xá! Cô hiểu hết trơn rồi: dưới đáy có hố xoáy khoét hàm ếch, khúc sông cong nước chảy xiết, lại thêm đất yếu tải nặng nữa!'
          : 'À ra là vậy! Cô vỗ đùi cái đét mới hiểu ra nè! Hèn gì trời nắng ráo mà nhà Cô Ba vẫn sụp xuống sông bất ngờ vậy.';
      setQ1Feedback(msg);
      setQ1Done(true);
      audioManager.speak('cohai', msg);
    } else if (ev.matchedGroups.length === 1) {
      audioManager.playSoftError();
      const missingHint = ev.missingGroups[0]?.hint ?? Q1_EXPERT_HINT;
      const msg = `À ra vậy, nhưng mà con kể thêm chút nữa coi: ${missingHint}`;
      setQ1Feedback(msg);
      if (nextAttempt >= 2) {
        setQ1Done(true);
      }
      audioManager.speak('cohai', msg);
    } else {
      audioManager.playSoftError();
      const msg =
        'Cô nghe còn mơ hồ quá con ơi… Ở tuốt dưới đáy sông có cái gì khoét rỗng chân bờ thành hàm ếch, rồi khúc sông cong nước chảy ra sao hả con?';
      setQ1Feedback(msg);
      if (nextAttempt >= 2) {
        setQ1Done(true);
      }
      audioManager.speak('cohai', msg);
    }
  };

  const toggleQ2Option = (id: string) => {
    if (q2Done) return;
    setQ2Selected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleQ2Submit = () => {
    if (q2Selected.length === 0) return;
    const correctIds = Q2_OPTIONS.filter((o) => o.correct).map((o) => o.id);
    const hits = q2Selected.filter((id) => correctIds.includes(id)).length;
    const wrongs = q2Selected.filter((id) => !correctIds.includes(id)).length;
    const raw = Math.max(0, hits - wrongs * 0.75);
    const score = Math.round((raw / correctIds.length) * 25);
    setQ2Score(score);
    setQ2Done(true);
    if (score >= 20) {
      audioManager.playCorrectChime();
      const msg = 'Đúng y boong! Có mấy dấu hiệu đó là cả xóm phải cảnh giác liền nha con.';
      setQ2Feedback(msg);
      audioManager.speak('cohai', msg);
    } else {
      audioManager.playSoftError();
      const msg =
        'Mình nhớ để ý đủ 4 dấu hiệu nha con: nền nhà nứt mới, cây ven bờ nghiêng, cửa gỗ kẹt cứng, và nước dưới bến có xoáy hay sủi bọt lạ!';
      setQ2Feedback(msg);
      audioManager.speak('cohai', msg);
    }
  };

  const handleQ3Submit = () => {
    if (!q3Selected) return;
    const ok = Q3_OPTIONS.find((o) => o.id === q3Selected)?.correct ?? false;
    setQ3Score(ok ? 25 : 0);
    setQ3Done(true);
    if (ok) {
      audioManager.playCorrectChime();
      const msg = 'Ừa đúng rồi! Của cải còn làm lại được, chứ người phải chạy thoát thân ngay lập tức!';
      setQ3Feedback(msg);
      audioManager.speak('cohai', msg);
    } else {
      audioManager.playSoftError();
      const msg =
        'Nguy hiểm lắm con ơi! Khi nghe tiếng răng rắc là đất đang gãy rồi, phải hô hoán cả nhà chạy ra ngoài liền, bỏ lại tài sản nặng!';
      setQ3Feedback(msg);
      audioManager.speak('cohai', msg);
    }
  };

  const handleQ4Submit = () => {
    if (!q4Selected) return;
    const ok = Q4_OPTIONS.find((o) => o.id === q4Selected)?.correct ?? false;
    setQ4Score(ok ? 20 : 0);
    setQ4Done(true);
    if (ok) {
      audioManager.playCorrectChime();
      const msg =
        'Nghe con giải thích cô thấy nhẹ lòng hẳn ra. Bữa nay cô nói lại cho mấy nhà kế bên biết để giữ an toàn lâu dài luôn!';
      setQ4Feedback(msg);
      audioManager.speak('cohai', msg);
    } else {
      audioManager.playSoftError();
      const msg =
        'Giải pháp bền vững nhất là di dời khỏi hành lang cảnh báo, không xây nặng sát mép sông, giữ cây xanh, kè hộ chân và ngăn khai thác cát trái phép đó con.';
      setQ4Feedback(msg);
      audioManager.speak('cohai', msg);
    }
  };

  const stepIndex = step === 'q1' ? 1 : step === 'q2' ? 2 : step === 'q3' ? 3 : 4;
  const currentText =
    step === 'q1' ? Q1_PROMPT_TEXT : step === 'q2' ? Q2_QUESTION : step === 'q3' ? Q3_QUESTION : Q4_QUESTION;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[min(820px,95vw)] max-h-[82vh] overflow-y-auto z-30 pointer-events-auto">
      <div className="bg-[#faf8f4] border border-[#1c2833]/15 rounded-xl shadow-[0_14px_42px_rgba(15,23,42,0.28)] p-4 sm:p-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-[15px] text-[#9a3412] whitespace-nowrap">Cô Hai</span>
            {speakingSpeaker === 'cohai' && <VoiceWaveBars />}
            <span className="text-[#1c2833]/35 text-xs">·</span>
            <span className="text-xs text-[#475569] tabular-nums whitespace-nowrap">
              Câu hỏi {stepIndex}/4
            </span>
          </div>
          <button
            type="button"
            onClick={() => audioManager.speak('cohai', currentText)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0f766e] hover:bg-[#0f766e]/10 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Nghe lại
          </button>
        </div>

        <p className="text-[15px] sm:text-base font-medium leading-relaxed text-[#1c2833] mb-3">
          {currentText}
        </p>

        {/* STEP Q1: Free text */}
        {step === 'q1' && (
          <div className="space-y-3">
            <textarea
              value={q1Input}
              onChange={(e) => setQ1Input(e.target.value)}
              disabled={q1Done && q1Score >= 30}
              rows={3}
              placeholder="Gõ câu trả lời bằng tiếng Việt (có dấu hoặc không dấu đều được)… Ví dụ: Dưới đáy sông có hố xoáy khoét hàm ếch, khúc sông cong chảy xiết, đất yếu…"
              className="w-full rounded-lg border border-[#1c2833]/20 bg-white px-3.5 py-2.5 text-sm text-[#1c2833] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
            />

            {q1Matched.length > 0 && (
              <p className="text-xs text-[#0f766e] font-medium">
                Ý chính đã nhận diện: {q1Matched.join(' · ')} ({q1Score}/30 điểm)
              </p>
            )}

            {showExpertHint && (
              <div className="rounded-lg bg-[#e6f4f1] border border-[#0f766e]/25 px-3.5 py-2.5 text-xs leading-relaxed text-[#134e4a]">
                {Q1_EXPERT_HINT}
              </div>
            )}

            {q1Feedback && (
              <div className="rounded-lg bg-[#fffbeb] border border-[#b45309]/25 px-3.5 py-2.5 text-sm leading-relaxed text-[#78350f]">
                {q1Feedback}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowExpertHint((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0f766e] hover:bg-[#0f766e]/10 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {showExpertHint ? 'Ẩn gợi ý' : 'Xem gợi ý từ Chuyên gia My'}
              </button>

              <div className="flex items-center gap-2">
                {!(q1Done && q1Score >= 30) && (
                  <button
                    type="button"
                    onClick={handleQ1Submit}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#0f766e] hover:bg-[#0d645e] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Giải thích cho Cô Hai
                  </button>
                )}
                {q1Done && (
                  <button
                    type="button"
                    onClick={() => setStep('q2')}
                    className="px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#b45309] hover:bg-[#92400e] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Câu tiếp theo
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP Q2: Multi-select */}
        {step === 'q2' && (
          <div className="space-y-2.5">
            <div className="grid sm:grid-cols-2 gap-2">
              {Q2_OPTIONS.map((opt) => {
                const picked = q2Selected.includes(opt.id);
                const stateStyle = q2Done
                  ? opt.correct
                    ? 'border-[#0f766e] bg-[#e6f4f1] text-[#134e4a]'
                    : picked
                      ? 'border-[#b91c1c] bg-[#fef2f2] text-[#7f1d1d]'
                      : 'border-[#1c2833]/12 bg-white/60 text-[#64748b]'
                  : picked
                    ? 'border-[#0f766e] bg-[#e6f4f1] text-[#1c2833]'
                    : 'border-[#1c2833]/15 bg-white hover:border-[#0f766e]/50 text-[#1c2833]';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleQ2Option(opt.id)}
                    className={`flex items-start gap-2.5 text-left px-3 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${stateStyle}`}
                  >
                    <span className={`mt-0.5 w-4 h-4 shrink-0 rounded border flex items-center justify-center ${picked ? 'bg-[#0f766e] border-[#0f766e] text-white' : 'border-[#94a3b8] bg-white'}`}>
                      {picked && <Check className="w-3 h-3" />}
                    </span>
                    <span className="leading-snug">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {q2Feedback && (
              <div className="rounded-lg bg-[#fffbeb] border border-[#b45309]/25 px-3.5 py-2.5 text-sm text-[#78350f]">
                {q2Feedback} <span className="font-semibold tabular-nums">({q2Score}/25 điểm)</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              {!q2Done ? (
                <button
                  type="button"
                  onClick={handleQ2Submit}
                  disabled={q2Selected.length === 0}
                  className="px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#0f766e] hover:bg-[#0d645e] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
                >
                  Kiểm tra đáp án
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep('q3')}
                  className="px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#b45309] hover:bg-[#92400e] rounded-lg transition-colors cursor-pointer"
                >
                  Câu tiếp theo
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP Q3: Single select */}
        {step === 'q3' && (
          <div className="space-y-2.5">
            <div className="space-y-2">
              {Q3_OPTIONS.map((opt) => {
                const picked = q3Selected === opt.id;
                const stateStyle = q3Done
                  ? opt.correct
                    ? 'border-[#0f766e] bg-[#e6f4f1] text-[#134e4a]'
                    : picked
                      ? 'border-[#b91c1c] bg-[#fef2f2] text-[#7f1d1d]'
                      : 'border-[#1c2833]/12 bg-white/60 text-[#64748b]'
                  : picked
                    ? 'border-[#0f766e] bg-[#e6f4f1] text-[#1c2833]'
                    : 'border-[#1c2833]/15 bg-white hover:border-[#0f766e]/50 text-[#1c2833]';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => !q3Done && setQ3Selected(opt.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${stateStyle}`}
                  >
                    {opt.text}
                  </button>
                );
              })}
            </div>

            {q3Feedback && (
              <div className="rounded-lg bg-[#fffbeb] border border-[#b45309]/25 px-3.5 py-2.5 text-sm text-[#78350f]">
                {q3Feedback} <span className="font-semibold tabular-nums">({q3Score}/25 điểm)</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              {!q3Done ? (
                <button
                  type="button"
                  onClick={handleQ3Submit}
                  disabled={!q3Selected}
                  className="px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#0f766e] hover:bg-[#0d645e] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
                >
                  Trả lời Cô Hai
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep('q4')}
                  className="px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#b45309] hover:bg-[#92400e] rounded-lg transition-colors cursor-pointer"
                >
                  Câu cuối cùng
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP Q4: Single select */}
        {step === 'q4' && (
          <div className="space-y-2.5">
            <div className="space-y-2">
              {Q4_OPTIONS.map((opt) => {
                const picked = q4Selected === opt.id;
                const stateStyle = q4Done
                  ? opt.correct
                    ? 'border-[#0f766e] bg-[#e6f4f1] text-[#134e4a]'
                    : picked
                      ? 'border-[#b91c1c] bg-[#fef2f2] text-[#7f1d1d]'
                      : 'border-[#1c2833]/12 bg-white/60 text-[#64748b]'
                  : picked
                    ? 'border-[#0f766e] bg-[#e6f4f1] text-[#1c2833]'
                    : 'border-[#1c2833]/15 bg-white hover:border-[#0f766e]/50 text-[#1c2833]';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => !q4Done && setQ4Selected(opt.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${stateStyle}`}
                  >
                    {opt.text}
                  </button>
                );
              })}
            </div>

            {q4Feedback && (
              <div className="rounded-lg bg-[#fffbeb] border border-[#b45309]/25 px-3.5 py-2.5 text-sm text-[#78350f]">
                {q4Feedback} <span className="font-semibold tabular-nums">({q4Score}/20 điểm)</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              {!q4Done ? (
                <button
                  type="button"
                  onClick={handleQ4Submit}
                  disabled={!q4Selected}
                  className="px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#0f766e] hover:bg-[#0d645e] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
                >
                  Trả lời Cô Hai
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onComplete({
                      q1Score,
                      q1Max: 30,
                      q1MatchedGroups: q1Matched,
                      q1Answer: q1Input,
                      q2Score,
                      q2Max: 25,
                      q2Selected,
                      q3Score,
                      q3Max: 25,
                      q3Selected,
                      q4Score,
                      q4Max: 20,
                      q4Selected,
                    })
                  }
                  className="px-4 py-2 text-sm font-semibold text-[#faf8f4] bg-[#b45309] hover:bg-[#92400e] rounded-lg transition-colors cursor-pointer"
                >
                  Xem bảng tổng kết
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
