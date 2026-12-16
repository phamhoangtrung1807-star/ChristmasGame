import { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Power,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { STAGE_4_MOTIVES } from '../data/gameContent';
import { soundEngine } from '../utils/sound';

interface StageFourCoreProps {
  onWrongAttempt: (reaction: string) => void;
  onCompleteGame: () => void;
  isLockedOut: boolean;
}

const ERA_CHOICES = ['01 (Roman)', '03 (4th Century)', '09 (Medieval)'];
const KEY_CHOICES = ['3589', '8935', '8953'];
const DATE_CHOICES = ['1224 (Dec 24)', '1225 (Dec 25)', '1231 (Dec 31)'];

export function StageFourCore({
  onWrongAttempt,
  onCompleteGame,
  isLockedOut,
}: StageFourCoreProps) {
  // Player 2 Temporal Ring Dials (start off-target so player actually dials them!)
  const [eraIdx, setEraIdx] = useState(0);
  const [keyIdx, setKeyIdx] = useState(0);
  const [dateIdx, setDateIdx] = useState(0);

  // Player 1 Motive Selection
  const [selectedMotive, setSelectedMotive] = useState<number | null>(null);
  const [wrongMotives, setWrongMotives] = useState<number[]>([]);

  // Dual Co-op Ignition Switches
  const [p1Armed, setP1Armed] = useState(false);
  const [p2Armed, setP2Armed] = useState(false);
  const [coreFeedback, setCoreFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [portalOpened, setPortalOpened] = useState(false);

  const cycleDial = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    length: number,
    delta: 1 | -1
  ) => {
    if (portalOpened || isLockedOut) return;
    soundEngine.playClick();
    setP2Armed(false);
    setCoreFeedback(null);
    setter((prev) => (prev + delta + length) % length);
  };

  const handleArmP1 = () => {
    if (portalOpened || isLockedOut) return;
    if (selectedMotive === null) {
      soundEngine.playClick();
      setCoreFeedback({
        type: 'error',
        text: 'Player 1: Select your temporal destination & motive first!',
      });
      return;
    }

    const opt = STAGE_4_MOTIVES.find((m) => m.number === selectedMotive);
    if (!opt) return;

    if (opt.isCorrect) {
      soundEngine.playSuccess();
      setP1Armed(true);
      setCoreFeedback({
        type: 'success',
        text: p2Armed
          ? 'BOTH PLAYERS ARMED! Click “Ignite Time Portal” to travel back to Nicolas!'
          : 'Player 1 Voice Seal armed! Waiting for Player 2 to arm the 3 Coordinate Dials.',
      });
    } else {
      soundEngine.playSuspicion();
      setWrongMotives((prev) => [...prev, opt.number]);
      setSelectedMotive(null);
      setCoreFeedback({ type: 'error', text: opt.reaction });
      onWrongAttempt(opt.reaction);
    }
  };

  const handleArmP2 = () => {
    if (portalOpened || isLockedOut) return;
    // Correct targets: Era index 1 ('03'), Key index 1 ('8935'), Date index 1 ('1225')
    if (eraIdx === 1 && keyIdx === 1 && dateIdx === 1) {
      soundEngine.playSuccess();
      setP2Armed(true);
      setCoreFeedback({
        type: 'success',
        text: p1Armed
          ? 'BOTH PLAYERS ARMED! Click “Ignite Time Portal” to travel back to Nicolas!'
          : 'Player 2 Coordinate Dials locked (03 · 8935 · 1225)! Waiting for Player 1’s Voice Seal.',
      });
    } else {
      soundEngine.playSuspicion();
      const reaction =
        'Chronosphere dials spark: “Coordinate mismatch! Check all 3 Shards in your Mission Dossier (03 · 8935 · 1225).”';
      setCoreFeedback({ type: 'error', text: reaction });
      onWrongAttempt(reaction);
    }
  };

  const handleLaunchPortal = () => {
    if (!p1Armed || !p2Armed || portalOpened || isLockedOut) return;
    soundEngine.playVictory();
    setPortalOpened(true);
    onCompleteGame();
  };

  return (
    <div className="space-y-6">
      {/* Player 2: 3 Rotating Chronosphere Coordinate Rings */}
      <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#203935]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-300">
                Player 2 · The Hacker · Combine All 3 Shards
              </p>
              <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Align the 3 Chronosphere Dials
              </h2>
            </div>
          </div>

          {p2Armed && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Armed
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              title: '1. Era Ring',
              value: ERA_CHOICES[eraIdx],
              onPrev: () => cycleDial(setEraIdx, ERA_CHOICES.length, -1),
              onNext: () => cycleDial(setEraIdx, ERA_CHOICES.length, 1),
            },
            {
              title: '2. Locker Key Ring',
              value: KEY_CHOICES[keyIdx],
              onPrev: () => cycleDial(setKeyIdx, KEY_CHOICES.length, -1),
              onNext: () => cycleDial(setKeyIdx, KEY_CHOICES.length, 1),
            },
            {
              title: '3. Date Anchor Ring',
              value: DATE_CHOICES[dateIdx],
              onPrev: () => cycleDial(setDateIdx, DATE_CHOICES.length, -1),
              onNext: () => cycleDial(setDateIdx, DATE_CHOICES.length, 1),
            },
          ].map((dial) => (
            <div
              key={dial.title}
              className="p-4 rounded-xl bg-[#0D1A18] border border-[#26423D] flex flex-col items-center text-center gap-3"
            >
              <span className="text-xs font-medium text-[#9FB5B0]">{dial.title}</span>
              <div className="flex items-center justify-between gap-2 w-full">
                <button
                  type="button"
                  disabled={p2Armed || isLockedOut}
                  onClick={dial.onPrev}
                  aria-label={`Previous ${dial.title}`}
                  className="w-9 h-9 rounded-lg bg-[#162B27] hover:bg-[#1E3934] border border-[#294742] flex items-center justify-center text-amber-300 cursor-pointer disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>

                <span className="font-mono tabular-nums text-sm font-bold text-[#F5F2EB]">
                  {dial.value}
                </span>

                <button
                  type="button"
                  disabled={p2Armed || isLockedOut}
                  onClick={dial.onNext}
                  aria-label={`Next ${dial.title}`}
                  className="w-9 h-9 rounded-lg bg-[#162B27] hover:bg-[#1E3934] border border-[#294742] flex items-center justify-center text-amber-300 cursor-pointer disabled:opacity-50"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Player 1: Temporal Voice Seal */}
      <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#203935]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-300">
                Player 1 · The Impersonator · Voice Motive Lock
              </p>
              <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
                State Your Mission Purpose
              </h2>
            </div>
          </div>

          {p1Armed && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Armed
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {STAGE_4_MOTIVES.map((opt) => {
            const isWrong = wrongMotives.includes(opt.number);
            const isChosen = selectedMotive === opt.number;
            return (
              <button
                key={opt.number}
                type="button"
                disabled={isWrong || p1Armed || isLockedOut}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedMotive(opt.number);
                  setCoreFeedback(null);
                }}
                className={`w-full p-3.5 rounded-lg border text-left text-sm transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isWrong
                    ? 'bg-[#221518] border-red-500/35 text-[#89A19C] line-through opacity-70 cursor-not-allowed'
                    : isChosen
                    ? 'bg-amber-950/50 border-amber-400 text-amber-100'
                    : 'bg-[#162B27] border-[#294742] hover:border-amber-400/60 text-[#F5F2EB]'
                }`}
              >
                <span className="font-mono text-amber-300 font-semibold w-6">{opt.number}.</span>
                <span>{opt.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual Co-op Ignition Console */}
      <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 space-y-4">
        <p className="text-xs font-semibold text-[#CFE0DC]">
          Dual Co-op Ignition · Both Players Must Arm Their Console
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={p1Armed || isLockedOut}
            onClick={handleArmP1}
            className={`py-3.5 px-4 rounded-lg border font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              p1Armed
                ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 cursor-default'
                : 'bg-[#162B27] hover:bg-[#1E3934] border-amber-400/70 text-amber-300'
            }`}
          >
            <Power className="w-4 h-4" aria-hidden="true" />
            <span>{p1Armed ? 'P1 Voice Seal Armed' : 'P1 · Arm Voice Seal'}</span>
          </button>

          <button
            type="button"
            disabled={p2Armed || isLockedOut}
            onClick={handleArmP2}
            className={`py-3.5 px-4 rounded-lg border font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              p2Armed
                ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 cursor-default'
                : 'bg-[#162B27] hover:bg-[#1E3934] border-emerald-400/70 text-emerald-300'
            }`}
          >
            <Power className="w-4 h-4" aria-hidden="true" />
            <span>{p2Armed ? 'P2 Dials Armed' : 'P2 · Arm Coordinate Dials'}</span>
          </button>
        </div>

        {p1Armed && p2Armed && (
          <button
            type="button"
            onClick={handleLaunchPortal}
            className="w-full py-4 px-6 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1715] font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>Ignite Time Portal to Nicolas</span>
          </button>
        )}

        {coreFeedback && (
          <div
            className={`p-4 rounded-lg border text-sm ${
              coreFeedback.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                : 'bg-red-950/40 border-red-500/40 text-red-100'
            }`}
            role="status"
          >
            {coreFeedback.text}
          </div>
        )}
      </div>
    </div>
  );
}
