import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Terminal, UserCheck, XCircle } from 'lucide-react';
import { ChallengeStep, ChoiceOption, ROLE_INFO } from '../data/gameContent';
import { soundEngine } from '../utils/sound';

interface ChoiceStepPanelProps {
  step: ChallengeStep;
  onSuccess: (step: ChallengeStep) => void;
  onWrongAttempt: (reaction: string) => void;
  isLockedOut: boolean;
}

export function ChoiceStepPanel({
  step,
  onSuccess,
  onWrongAttempt,
  isLockedOut,
}: ChoiceStepPanelProps) {
  const [wrongNumbers, setWrongNumbers] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);

  // Reset local step state whenever step.id changes
  useEffect(() => {
    setWrongNumbers([]);
    setSolved(false);
    setFeedback(null);
    setShowHint(false);
  }, [step.id]);

  const handleSelectOption = (option: ChoiceOption) => {
    if (solved || isLockedOut || wrongNumbers.includes(option.number)) return;

    if (option.isCorrect) {
      soundEngine.playSuccess();
      setSolved(true);
      setFeedback({ type: 'success', text: option.reaction });
    } else {
      soundEngine.playSuspicion();
      setWrongNumbers((prev) => [...prev, option.number]);
      setFeedback({ type: 'error', text: option.reaction });
      onWrongAttempt(option.reaction);
    }
  };

  // Keyboard shortcuts: 1, 2, 3 to pick option; Enter to advance after solved
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isLockedOut) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (!solved && (e.key === '1' || e.key === '2' || e.key === '3')) {
        const num = Number(e.key) as 1 | 2 | 3;
        const found = step.options.find((o) => o.number === num);
        if (found) {
          e.preventDefault();
          handleSelectOption(found);
        }
      } else if (solved && e.key === 'Enter') {
        e.preventDefault();
        soundEngine.playClick();
        onSuccess(step);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const roleMeta = ROLE_INFO[step.role];
  const isP1 = step.role === 'P1';

  return (
    <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 md:p-8">
      {/* Turn Assignment Header (No Pills, Clean Metadata Separators) */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#203935]">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isP1 ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {isP1 ? (
              <UserCheck className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Terminal className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#9FB5B0]">
              <span className={isP1 ? 'text-amber-300 font-semibold' : 'text-emerald-300 font-semibold'}>
                {roleMeta.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{roleMeta.badge}</span>
            </div>
            <h2 className="font-display text-xl md:text-2xl font-semibold text-[#F5F2EB] mt-0.5">
              {step.title}
            </h2>
          </div>
        </div>

        {step.hint && !solved && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShowHint((prev) => !prev);
            }}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#CFE0DC] bg-[#182E2A] hover:bg-[#1E3934] border border-[#2B4B45] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <HelpCircle className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
          </button>
        )}
      </div>

      {/* Prompt / Speaker Dialogue */}
      <div className="mt-6">
        <p className="text-xs font-medium text-[#9FB5B0] mb-2">
          Speaking: <span className="text-[#F5F2EB]">{step.speaker}</span>
        </p>
        <p className="text-base md:text-lg leading-relaxed text-[#F5F2EB]">{step.prompt}</p>

        {showHint && step.hint && (
          <div className="mt-4 p-4 rounded-lg bg-[#162B27] border border-amber-500/30 text-sm text-amber-100">
            <span className="font-semibold text-amber-300">Co-op Hint: </span>
            {step.hint}
          </div>
        )}
      </div>

      {/* Numbered Choices (1, 2, 3) */}
      <div className="mt-6 space-y-3" role="group" aria-label="Answer choices">
        {step.options.map((option) => {
          const isWrong = wrongNumbers.includes(option.number);
          const isChosenSuccess = solved && option.isCorrect;

          let containerStyles =
            'bg-[#162B27] border-[#294742] hover:border-amber-400/70 hover:bg-[#1B332E] text-[#F5F2EB] cursor-pointer';
          if (isWrong) {
            containerStyles =
              'bg-[#1F1517] border-red-500/30 text-[#9FB5B0] opacity-70 cursor-not-allowed';
          } else if (isChosenSuccess) {
            containerStyles =
              'bg-emerald-950/60 border-emerald-400/70 text-emerald-50 cursor-default';
          } else if (solved) {
            containerStyles =
              'bg-[#132421] border-[#1F3733] text-[#839994] opacity-55 cursor-default';
          }

          return (
            <button
              key={option.number}
              type="button"
              disabled={isWrong || solved || isLockedOut}
              onClick={() => handleSelectOption(option)}
              className={`w-full min-h-[54px] text-left px-4 py-3.5 rounded-lg border transition-all duration-150 flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${containerStyles}`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`font-mono tabular-nums text-sm font-semibold w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                    isWrong
                      ? 'bg-red-500/15 text-red-300'
                      : isChosenSuccess
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-[#0F1E1B] text-amber-300 border border-[#2C4B45]'
                  }`}
                >
                  {option.number}
                </span>
                <span className={`text-sm md:text-base font-medium ${isWrong ? 'line-through' : ''}`}>
                  {option.text}
                </span>
              </div>

              {isWrong && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-300 shrink-0 whitespace-nowrap">
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Rejected</span>
                </span>
              )}
              {isChosenSuccess && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 shrink-0 whitespace-nowrap">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Verified</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Immediate Feedback & Advance CTA */}
      {feedback && (
        <div
          className={`mt-6 p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            feedback.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
              : 'bg-red-950/40 border-red-500/40 text-red-100'
          }`}
          role="status"
        >
          <div className="space-y-1">
            <p className="text-sm font-medium">{feedback.text}</p>
            {feedback.type === 'success' && (
              <p className="text-xs text-emerald-300/90">{step.successFeedback}</p>
            )}
          </div>

          {feedback.type === 'success' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onSuccess(step);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B1715] bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 cursor-pointer"
            >
              <span>{step.id === 's4-coordinates' ? 'Open Portal' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {!solved && (
        <p className="mt-4 text-xs text-[#89A19C]">
          Tip: Click an option or press keys <span className="font-mono text-[#CFE0DC]">1</span>,{' '}
          <span className="font-mono text-[#CFE0DC]">2</span>, or{' '}
          <span className="font-mono text-[#CFE0DC]">3</span>.
        </p>
      )}
    </div>
  );
}
