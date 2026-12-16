import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Radio,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  GestureMove,
  PlayerRole,
  STAGE_3_COMBO_SEQUENCE,
  STAGE_3_GESTURES,
  STAGE_3_SLEIGH_OPTIONS,
} from '../data/gameContent';
import { soundEngine } from '../utils/sound';

interface StageThreeMimicryProps {
  onRoleChange: (role: PlayerRole) => void;
  onWrongAttempt: (reaction: string) => void;
  onCompleteStage: () => void;
  isLockedOut: boolean;
}

const TARGET_PITCH = 105;
const TARGET_PHASE = 7;

export function StageThreeMimicry({
  onRoleChange,
  onWrongAttempt,
  onCompleteStage,
  isLockedOut,
}: StageThreeMimicryProps) {
  // Part A: Player 1 Handshake Combo
  const [comboProgress, setComboProgress] = useState<GestureMove['id'][]>([]);
  const [comboFeedback, setComboFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [showComboHint, setShowComboHint] = useState(false);
  const [comboCleared, setComboCleared] = useState(false);

  // Part B: Player 2 Live Oscilloscope + Lyric Key
  const [pitch, setPitch] = useState(78);
  const [phase, setPhase] = useState(3);
  const [selectedSleigh, setSelectedSleigh] = useState<number | null>(null);
  const [wrongSleighs, setWrongSleighs] = useState<number[]>([]);
  const [tunerFeedback, setTunerFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [vaultSynced, setVaultSynced] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Compute waveform match percentage (0 - 100)
  const pitchDiff = Math.abs(pitch - TARGET_PITCH);
  const phaseDiff = Math.abs(phase - TARGET_PHASE);
  const pitchScore = Math.max(0, 1 - pitchDiff / 45);
  const phaseScore = Math.max(0, 1 - phaseDiff / 6);
  const matchPercent = Math.round((pitchScore * 0.6 + phaseScore * 0.4) * 100);
  const isResonant = matchPercent >= 92;

  // Live oscilloscope animation
  useEffect(() => {
    if (!comboCleared) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let time = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle grid lines
      ctx.strokeStyle = 'rgba(41, 71, 66, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      // Target Wave (Amber/Gold)
      ctx.beginPath();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FBBF24';
      for (let x = 0; x < w; x++) {
        const normX = x / w;
        const y =
          h / 2 +
          Math.sin(normX * Math.PI * (TARGET_PITCH / 18) + TARGET_PHASE * 0.5 + time) *
            (h * 0.3);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Player Wave (Emerald)
      ctx.beginPath();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isResonant ? '#34D399' : '#6EE7B7';
      ctx.globalAlpha = isResonant ? 1 : 0.78;
      for (let x = 0; x < w; x++) {
        const normX = x / w;
        const y =
          h / 2 +
          Math.sin(normX * Math.PI * (pitch / 18) + phase * 0.5 + time) * (h * 0.3);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      time += 0.045;
      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(animId);
  }, [comboCleared, pitch, phase, isResonant]);

  const handlePerformMove = (move: GestureMove) => {
    if (comboCleared || isLockedOut) return;
    const expectedId = STAGE_3_COMBO_SEQUENCE[comboProgress.length];

    if (move.id === expectedId) {
      soundEngine.playSuccess();
      const next = [...comboProgress, move.id];
      setComboProgress(next);

      if (next.length === STAGE_3_COMBO_SEQUENCE.length) {
        soundEngine.playStageClear();
        setComboCleared(true);
        onRoleChange('P2');
        setComboFeedback({
          type: 'success',
          text: '99.8% Gesture & Catchphrase Match! Camera unlocks the Acoustic Waveform Tuner for Player 2.',
        });
      } else {
        setComboFeedback({
          type: 'success',
          text: `Move ${next.length}/3 nailed: ${move.label}! Keep the combo going!`,
        });
      }
    } else {
      soundEngine.playSuspicion();
      const reaction =
        'Mimicry Camera buzzes: “Wrong move! Check the Eggnog Coaster tip for the exact 3-step greeting order.”';
      setComboFeedback({ type: 'error', text: reaction });
      onWrongAttempt(reaction);
    }
  };

  const handleSelectSleigh = (num: number) => {
    if (vaultSynced || isLockedOut || wrongSleighs.includes(num)) return;
    soundEngine.playClick();
    setSelectedSleigh(num);
    setTunerFeedback(null);
  };

  const handleLockVoiceSync = () => {
    if (vaultSynced || isLockedOut) return;
    if (!isResonant) {
      soundEngine.playClick();
      setTunerFeedback({
        type: 'error',
        text: `Signal match is ${matchPercent}%. Tune Pitch & Phase sliders until Signal Match reaches 92%+!`,
      });
      return;
    }

    if (selectedSleigh === null) {
      soundEngine.playClick();
      setTunerFeedback({
        type: 'error',
        text: 'Select the Jingle Bells sleigh lyric key (1, 2, or 3) before locking!',
      });
      return;
    }

    const option = STAGE_3_SLEIGH_OPTIONS.find((o) => o.number === selectedSleigh);
    if (!option) return;

    if (option.isCorrect) {
      soundEngine.playStageClear();
      setVaultSynced(true);
      setTunerFeedback({
        type: 'success',
        text: 'Resonance & Lyric Key locked! Inner Vault blast doors swing open, revealing Shard 3 (1225)!',
      });
    } else {
      soundEngine.playSuspicion();
      setWrongSleighs((prev) => [...prev, option.number]);
      setSelectedSleigh(null);
      setTunerFeedback({ type: 'error', text: option.reaction });
      onWrongAttempt(option.reaction);
    }
  };

  return (
    <div className="space-y-6">
      {/* PART A: Player 1 Handshake Combo Builder */}
      {!comboCleared ? (
        <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#203935]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#9FB5B0]">
                  <span className="text-amber-300 font-semibold">Player 1 · The Impersonator</span>
                  <span aria-hidden="true">·</span>
                  <span>3-Step Handshake Combo</span>
                </div>
                <h2 className="font-display text-xl md:text-2xl font-semibold text-[#F5F2EB] mt-0.5">
                  Perform the Traitor Elf’s Secret Greeting
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowComboHint((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#CFE0DC] bg-[#182E2A] hover:bg-[#1E3934] border border-[#2B4B45] rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <HelpCircle className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>{showComboHint ? 'Hide Hint' : 'Show Coaster Hint'}</span>
            </button>
          </div>

          <p className="text-sm md:text-base text-[#CFE0DC] leading-relaxed">
            The Inner Vault camera wants the Traitor Elf’s exact <strong className="text-[#F5F2EB]">3-move anime handshake</strong> in order! Trigger the 3 right moves from the pads below.
          </p>

          {showComboHint && (
            <div className="p-4 rounded-lg bg-[#162B27] border border-amber-500/30 text-sm text-amber-100">
              <span className="font-semibold text-amber-300">Coaster Clues: </span>
              1. Double Finger-Guns → 2. Dramatic Scarf Flip → 3. Shout “Yare yare… Merry Crisis!”
            </div>
          )}

          {/* 3-Slot Combo Sequence Tray */}
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((slotIdx) => {
              const filledId = comboProgress[slotIdx];
              const move = STAGE_3_GESTURES.find((m) => m.id === filledId);
              const isNext = slotIdx === comboProgress.length;
              return (
                <div
                  key={slotIdx}
                  className={`p-3.5 rounded-lg border text-center transition-colors ${
                    move
                      ? 'bg-emerald-950/50 border-emerald-400/60 text-emerald-100'
                      : isNext
                      ? 'bg-[#162B27] border-amber-400/70 text-amber-200'
                      : 'bg-[#0D1A18] border-[#203935] text-[#6E8580]'
                  }`}
                >
                  <p className="text-[11px] font-mono tabular-nums">Move {slotIdx + 1}</p>
                  <p className="text-xs font-semibold mt-1 truncate">
                    {move ? move.label : isNext ? 'Waiting…' : 'Locked'}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 5 Tactile Gesture Pads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {STAGE_3_GESTURES.map((move) => {
              const alreadyDone = comboProgress.includes(move.id);
              return (
                <button
                  key={move.id}
                  type="button"
                  disabled={alreadyDone || isLockedOut}
                  onClick={() => handlePerformMove(move)}
                  className={`p-4 rounded-xl border text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    alreadyDone
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200 opacity-65 cursor-default'
                      : 'bg-[#152A26] border-[#294742] hover:border-amber-400 hover:bg-[#1A342F] text-[#F5F2EB] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                    {alreadyDone && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-sm font-semibold mt-2">{move.label}</p>
                  <p className="text-xs text-[#9FB5B0] mt-0.5">{move.sublabel}</p>
                </button>
              );
            })}
          </div>

          {comboFeedback && (
            <div
              className={`p-4 rounded-lg border text-sm ${
                comboFeedback.type === 'success'
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                  : 'bg-red-950/40 border-red-500/40 text-red-100'
              }`}
              role="status"
            >
              {comboFeedback.text}
            </div>
          )}
        </div>
      ) : (
        /* PART B: Player 2 Live Voice Waveform Tuner + Jingle Bells Key */
        <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#203935]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
                <Radio className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#9FB5B0]">
                  <span className="text-emerald-300 font-semibold">Player 2 · The Hacker</span>
                  <span aria-hidden="true">·</span>
                  <span>Live Waveform &amp; Lyric Sync</span>
                </div>
                <h2 className="font-display text-xl md:text-2xl font-semibold text-[#F5F2EB] mt-0.5">
                  Match the Traitor Elf’s Voiceprint
                </h2>
              </div>
            </div>

            <div className="text-right">
              <p className="text-xs text-[#9FB5B0]">Signal Match</p>
              <p
                className={`font-mono tabular-nums text-lg font-bold ${
                  isResonant ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {matchPercent}% {isResonant ? '· Aligned' : ''}
              </p>
            </div>
          </div>

          {/* Live Oscilloscope Canvas */}
          <div className="bg-[#0A1412] border border-[#24403B] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9FB5B0]">
              <span className="inline-flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>Gold = Target Voiceprint · Emerald = Your Mimic Signal</span>
              </span>
              <span className={isResonant ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                {isResonant ? 'Resonance Ready (92%+)' : 'Tune sliders to align waves'}
              </span>
            </div>

            <canvas
              ref={canvasRef}
              width={640}
              height={130}
              className="w-full h-[130px] rounded-lg bg-[#07100E] border border-[#1B312D]"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[#CFE0DC]">Pitch Frequency</span>
                  <span className="font-mono tabular-nums text-amber-300">{pitch} Hz</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={140}
                  value={pitch}
                  disabled={vaultSynced || isLockedOut}
                  onChange={(e) => {
                    setPitch(Number(e.target.value));
                    setTunerFeedback(null);
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[#CFE0DC]">Harmonic Phase</span>
                  <span className="font-mono tabular-nums text-emerald-300">Phase {phase}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={phase}
                  disabled={vaultSynced || isLockedOut}
                  onChange={(e) => {
                    setPhase(Number(e.target.value));
                    setTunerFeedback(null);
                  }}
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Acoustic Lyric Key Check */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-[#F5F2EB]">
              Confirm the opening line of “Jingle Bells” to seal the acoustic lock:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STAGE_3_SLEIGH_OPTIONS.map((opt) => {
                const isWrong = wrongSleighs.includes(opt.number);
                const isChosen = selectedSleigh === opt.number;
                return (
                  <button
                    key={opt.number}
                    type="button"
                    disabled={isWrong || vaultSynced || isLockedOut}
                    onClick={() => handleSelectSleigh(opt.number)}
                    className={`p-3.5 rounded-lg border text-left text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isWrong
                        ? 'bg-[#221518] border-red-500/35 text-[#89A19C] line-through opacity-70 cursor-not-allowed'
                        : isChosen
                        ? 'bg-emerald-950/60 border-emerald-400 text-emerald-100'
                        : 'bg-[#162B27] border-[#294742] hover:border-amber-400/60 text-[#F5F2EB]'
                    }`}
                  >
                    <span className="font-mono text-amber-300 mr-2">{opt.number}.</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            {!vaultSynced ? (
              <button
                type="button"
                disabled={isLockedOut}
                onClick={handleLockVoiceSync}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1715] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
              >
                <span>Lock Voice Sync</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onCompleteStage();
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1715] font-semibold text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
              >
                <span>Enter Chronosphere Core</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {tunerFeedback && (
            <div
              className={`p-4 rounded-lg border text-sm ${
                tunerFeedback.type === 'success'
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                  : 'bg-red-950/40 border-red-500/40 text-red-100'
              }`}
              role="status"
            >
              {tunerFeedback.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
