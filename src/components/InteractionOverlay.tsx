import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  ShieldAlert,
  Sparkles,
  Terminal,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  GATEKEEPER_TRUST_QUESTION,
  LASER_TERMINAL_CHALLENGE,
  QuickChoice,
  VOICE_CONSOLE_CHALLENGE,
  WorldProp,
} from '../data/worldMap';
import { soundEngine } from '../utils/sound';

interface InteractionOverlayProps {
  prop: WorldProp;
  actor: 'P1' | 'P2';
  onClose: () => void;
  onWrongAttempt: (reaction: string) => void;
  onUnlockGate: () => void;
  onInspectDeskClue: (propId: string, clueText: string) => void;
  onUnlockLocker: () => void;
  onDisableLasers: () => void;
  onUnlockCoreDoor: () => void;
  lockerUnlocked: boolean;
  lasersCurrentlyDisabled: boolean;
  voiceUnlocked: boolean;
  bothOnPads: boolean;
  portalOpen: boolean;
}

const DESK_CLUE_DETAILS: Record<string, { title: string; body: string; summary: string }> = {
  'ornament-shelf': {
    title: 'Toy & Ornament Shelf',
    body: 'Movie Clue: “In ‘How the Grinch Stole Christmas’, how many sizes did the Grinch’s heart grow?” -> Digit 2.',
    summary: 'Digit 2 = Grinch heart sizes',
  },
  'eggnog-table': {
    title: 'Eggnog & Cookie Table',
    body: 'Song Clue on coaster: “In ‘The Twelve Days of Christmas’, how many Golden Rings are given?” -> Digit 3.',
    summary: 'Digit 3 = Golden Rings count',
  },
  'sticky-monitor': {
    title: 'Monitor Sticky Notes',
    body: 'Yellow note: “Digit 1 = Total reindeer pulling Santa’s sleigh INCLUDING Rudolph.” Pink note: “Digit 4 = Number of Wet Bandits in ‘Home Alone’.”',
    summary: 'Digit 1 = Reindeer w/ Rudolph · Digit 4 = Wet Bandits',
  },
};

export function InteractionOverlay({
  prop,
  actor,
  onClose,
  onWrongAttempt,
  onUnlockGate,
  onInspectDeskClue,
  onUnlockLocker,
  onDisableLasers,
  onUnlockCoreDoor,
  lockerUnlocked,
  lasersCurrentlyDisabled,
  voiceUnlocked,
  bothOnPads,
  portalOpen,
}: InteractionOverlayProps) {
  const [wrongNums, setWrongNums] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [tumblers, setTumblers] = useState<number[]>([0, 0, 0, 0]);
  const [solvedLocal, setSolvedLocal] = useState(false);

  useEffect(() => {
    setWrongNums([]);
    setFeedback(null);
    setSolvedLocal(false);
  }, [prop.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const detail = DESK_CLUE_DETAILS[prop.id];
    if (detail) {
      soundEngine.playSuccess();
      onInspectDeskClue(prop.id, detail.summary);
    }
  }, [prop.id, onInspectDeskClue]);

  const handleChoice = (choice: QuickChoice, onWin: () => void) => {
    if (solvedLocal || wrongNums.includes(choice.num)) return;
    if (choice.correct) {
      soundEngine.playStageClear();
      setSolvedLocal(true);
      setFeedback({ ok: true, text: choice.quip });
      window.setTimeout(() => {
        onWin();
      }, 650);
    } else {
      soundEngine.playSuspicion();
      setWrongNums((prev) => [...prev, choice.num]);
      setFeedback({ ok: false, text: choice.quip });
      onWrongAttempt(choice.quip);
    }
  };

  useEffect(() => {
    if (
      prop.id !== 'gatekeeper' &&
      prop.id !== 'voice-console' &&
      prop.id !== 'laser-terminal'
    ) {
      return;
    }
    const data =
      prop.id === 'gatekeeper'
        ? GATEKEEPER_TRUST_QUESTION
        : prop.id === 'laser-terminal'
        ? LASER_TERMINAL_CHALLENGE
        : VOICE_CONSOLE_CHALLENGE;
    const onWin =
      prop.id === 'gatekeeper'
        ? onUnlockGate
        : prop.id === 'laser-terminal'
        ? onDisableLasers
        : onUnlockCoreDoor;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const num = Number(e.key) as 1 | 2 | 3 | 4;
        const found = data.choices.find((c) => c.num === num);
        if (found) {
          e.preventDefault();
          handleChoice(found, onWin);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const renderChoiceModal = (
    data: typeof GATEKEEPER_TRUST_QUESTION,
    onWin: () => void,
    roleLabel: string,
    isHacker = false
  ) => (
    <div className="space-y-4">
      <div
        className={`flex items-center gap-2 text-xs font-semibold ${
          isHacker ? 'text-emerald-300' : 'text-amber-300'
        }`}
      >
        {isHacker ? (
          <Zap className="w-4 h-4" aria-hidden="true" />
        ) : (
          <UserCheck className="w-4 h-4" aria-hidden="true" />
        )}
        <span>
          {roleLabel} · {data.speaker}
        </span>
      </div>
      <h2 className="font-display text-2xl font-bold text-[#F5F2EB]">{data.title}</h2>
      <p className="text-sm sm:text-base text-[#CFE0DC] leading-relaxed">{data.prompt}</p>

      <div className="space-y-2.5 pt-1">
        {data.choices.map((c) => {
          const isWrong = wrongNums.includes(c.num);
          const isWin = solvedLocal && c.correct;
          return (
            <button
              key={c.num}
              type="button"
              disabled={isWrong || solvedLocal}
              onClick={() => handleChoice(c, onWin)}
              className={`w-full p-3.5 rounded-lg border text-left text-sm transition-colors flex items-center gap-3 cursor-pointer ${
                isWrong
                  ? 'bg-[#221518] border-red-500/35 text-[#89A19C] line-through opacity-70 cursor-not-allowed'
                  : isWin
                  ? 'bg-emerald-950/60 border-emerald-400 text-emerald-100'
                  : 'bg-[#162B27] border-[#294742] hover:border-amber-400 text-[#F5F2EB]'
              }`}
            >
              <span className="font-mono font-bold text-amber-300 w-6 shrink-0">{c.num}.</span>
              <span>{c.text}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg border text-sm ${
            feedback.ok
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
              : 'bg-red-950/40 border-red-500/40 text-red-100'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={prop.label}
    >
      <div className="relative w-full max-w-xl bg-[#11221F] border border-[#2C4B45] rounded-xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close interaction"
          className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-[#162B27] hover:bg-[#1E3934] border border-[#294742] flex items-center justify-center text-[#CFE0DC] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {prop.id === 'gatekeeper' &&
          renderChoiceModal(
            GATEKEEPER_TRUST_QUESTION,
            onUnlockGate,
            `${actor} · Facility Entrance`
          )}

        {DESK_CLUE_DETAILS[prop.id] && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Christmas Clue Logged (No spoilers—solve the number!)</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F5F2EB]">
              {DESK_CLUE_DETAILS[prop.id].title}
            </h2>
            <p className="text-sm sm:text-base text-[#CFE0DC] leading-relaxed">
              {DESK_CLUE_DETAILS[prop.id].body}
            </p>
            <div className="p-3 rounded-lg bg-[#0D1A18] border border-emerald-500/30 font-mono text-xs text-emerald-300">
              {DESK_CLUE_DETAILS[prop.id].summary}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1715] font-semibold text-sm cursor-pointer"
            >
              Continue Sneaking
            </button>
          </div>
        )}

        {prop.id === 'brass-locker' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Terminal className="w-4 h-4" aria-hidden="true" />
              <span>{actor} · Brass Locker Combination</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F5F2EB]">
              Unlock the 4-Digit Locker
            </h2>
            {lockerUnlocked ? (
              <div className="p-4 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-sm text-emerald-100 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>Already unlocked! Security clearance granted for East Corridor.</span>
              </div>
            ) : (
              <>
                <p className="text-sm text-[#CFE0DC]">
                  Dial the 4 digits solved from the Toy Shelf, Eggnog Table, and Sticky Notes:
                </p>
                <div className="flex items-center justify-center gap-3 py-2">
                  {tumblers.map((digit, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col items-center bg-[#0D1A18] border border-[#2B4B45] rounded-xl p-2.5 w-18"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setFeedback(null);
                          setTumblers((prev) =>
                            prev.map((v, i) => (i === idx ? (v + 1) % 10 : v))
                          );
                        }}
                        aria-label={`Increase digit ${idx + 1}`}
                        className="w-full h-8 rounded bg-[#162B27] hover:bg-[#1E3934] flex items-center justify-center text-amber-300 cursor-pointer"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <div className="my-1.5 font-mono tabular-nums text-2xl font-bold text-amber-200">
                        {digit}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setFeedback(null);
                          setTumblers((prev) =>
                            prev.map((v, i) => (i === idx ? (v + 9) % 10 : v))
                          );
                        }}
                        aria-label={`Decrease digit ${idx + 1}`}
                        className="w-full h-8 rounded bg-[#162B27] hover:bg-[#1E3934] flex items-center justify-center text-amber-300 cursor-pointer"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (tumblers.join('') === '9352') {
                      soundEngine.playStageClear();
                      setFeedback({
                        ok: true,
                        text: 'Unlocked! Key 9352 verified. Head east and hack the Laser Terminal!',
                      });
                      window.setTimeout(onUnlockLocker, 650);
                    } else {
                      soundEngine.playSuspicion();
                      const msg =
                        'Wrong combination! Check the Lounge props and solve each Christmas trivia number.';
                      setFeedback({ ok: false, text: msg });
                      onWrongAttempt(msg);
                    }
                  }}
                  className="w-full py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1715] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Unlock Brass Locker</span>
                </button>
                {feedback && (
                  <div
                    className={`p-3 rounded-lg border text-sm ${
                      feedback.ok
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                        : 'bg-red-950/40 border-red-500/40 text-red-100'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {prop.id === 'laser-terminal' &&
          (lasersCurrentlyDisabled ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <Zap className="w-4 h-4" aria-hidden="true" />
                <span>Lasers Currently Offline</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F5F2EB]">
                Sprint East Now!
              </h2>
              <p className="text-sm text-[#CFE0DC]">
                The Master Laser Beam is down! Use <strong className="text-amber-300">Shift</strong> to dash through the corridor before it reactivates!
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-lg bg-emerald-400 text-[#0B1715] font-semibold text-sm cursor-pointer"
              >
                Go!
              </button>
            </div>
          ) : (
            renderChoiceModal(
              LASER_TERMINAL_CHALLENGE,
              onDisableLasers,
              `${actor} · Laser Override`,
              true
            )
          ))}

        {prop.id === 'voice-console' &&
          (voiceUnlocked ? (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-emerald-300">
                Core Vault Door Unlocked
              </h2>
              <p className="text-sm text-[#CFE0DC]">
                Lockdown timer is ticking! Sprint north into the Chronosphere Time Chamber!
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-lg bg-amber-400 text-[#0B1715] font-semibold text-sm cursor-pointer"
              >
                Back to Map
              </button>
            </div>
          ) : (
            renderChoiceModal(
              VOICE_CONSOLE_CHALLENGE,
              onUnlockCoreDoor,
              `${actor} · Mainframe Lock`
            )
          ))}

        {prop.id === 'chrono-core' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              <span>Chronosphere Core</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F5F2EB]">
              {portalOpen
                ? 'The Time Portal Is Open!'
                : 'Step Onto Both Co-op Floor Pads'}
            </h2>
            <p className="text-sm text-[#CFE0DC] leading-relaxed">
              {portalOpen
                ? 'Walk either character directly into the glowing golden-emerald Time Portal before the lockdown timer expires!'
                : bothOnPads
                ? 'Both pads are active—the Time Portal is charging!'
                : 'Have Player 1 stand on the Amber P1 Pad (left) and Player 2 stand on the Emerald P2 Pad (right) at the same time to open the Time Portal!'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-lg bg-amber-400 text-[#0B1715] font-semibold text-sm cursor-pointer"
            >
              Return to Chamber
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
