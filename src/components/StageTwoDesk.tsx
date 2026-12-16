import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coffee,
  KeyRound,
  Search,
  Sparkles,
  StickyNote,
  Terminal,
} from 'lucide-react';
import { DESK_HOTSPOTS, DeskHotspot, STAGE_2_INTERCOM_STEP } from '../data/gameContent';
import { soundEngine } from '../utils/sound';
import { ChoiceStepPanel } from './ChoiceStepPanel';
import { ResilientImage } from './ResilientImage';

interface StageTwoDeskProps {
  deskImageSrc: string;
  onUnlockBonusNote: (note: string) => void;
  onIntercomCleared?: () => void;
  onWrongAttempt: (reaction: string) => void;
  onCompleteStage: () => void;
  isLockedOut: boolean;
}

const TARGET_DIGITS = [8, 9, 3, 5];

export function StageTwoDesk({
  deskImageSrc,
  onUnlockBonusNote,
  onIntercomCleared,
  onWrongAttempt,
  onCompleteStage,
  isLockedOut,
}: StageTwoDeskProps) {
  const [inspectedIds, setInspectedIds] = useState<string[]>([]);
  const [activeClueId, setActiveClueId] = useState<DeskHotspot['id'] | null>(null);
  const [intercomCleared, setIntercomCleared] = useState(false);

  // 4-wheel rotating brass lock tumblers
  const [tumblers, setTumblers] = useState<number[]>([0, 0, 0, 0]);
  const [lockFeedback, setLockFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [drawerUnlocked, setDrawerUnlocked] = useState(false);

  const handleInspect = (item: DeskHotspot) => {
    soundEngine.playClick();
    setActiveClueId(item.id);
    if (!inspectedIds.includes(item.id)) {
      setInspectedIds((prev) => [...prev, item.id]);
      if (item.bonusTip) {
        onUnlockBonusNote(
          'Coaster Secret Handshake: 1. Double Finger-Guns -> 2. Dramatic Scarf Flip -> 3. Shout “Yare yare… Merry Crisis!”'
        );
      }
    }
  };

  const rotateTumbler = (index: number, delta: 1 | -1) => {
    if (drawerUnlocked || isLockedOut || !intercomCleared) return;
    soundEngine.playClick();
    setLockFeedback(null);
    setTumblers((prev) =>
      prev.map((val, i) => (i === index ? (val + delta + 10) % 10 : val))
    );
  };

  const handleUnlockDrawer = () => {
    if (drawerUnlocked || isLockedOut || !intercomCleared) return;
    const isMatch = tumblers.every((digit, idx) => digit === TARGET_DIGITS[idx]);

    if (isMatch) {
      soundEngine.playStageClear();
      setDrawerUnlocked(true);
      setLockFeedback({
        type: 'success',
        text: 'Click-clack! The brass combination lock pops open, revealing Shard 2 (KEY-8935) and the inner vault door!',
      });
    } else {
      soundEngine.playSuspicion();
      const reaction =
        'The brass tumblers rattle locked: “Wrong 4-digit combo! Inspect the Sticky Notes, Anime Shelf, and Eggnog Coaster directly on the desk.”';
      setLockFeedback({ type: 'error', text: reaction });
      onWrongAttempt(reaction);
    }
  };

  const activeClue = DESK_HOTSPOTS.find((i) => i.id === activeClueId);

  const getClueIcon = (id: DeskHotspot['id']) => {
    if (id === 'notes') return <StickyNote className="w-4 h-4 text-amber-300" aria-hidden="true" />;
    if (id === 'figurines') return <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />;
    return <Coffee className="w-4 h-4 text-amber-300" aria-hidden="true" />;
  };

  return (
    <div className="space-y-6">
      {/* Interactive Visual Crime-Scene Desk Search */}
      <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-300">
              Player 2 · Visual Scene Search ({inspectedIds.length}/3 objects inspected)
            </p>
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB] mt-0.5">
              Search the Traitor Elf’s Workbench
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#B8CCC7]">
            <Search className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            Click glowing targets on the desk
          </span>
        </div>

        {/* Desk Scene with Interactive Hotspots Overlay */}
        <div className="relative rounded-xl overflow-hidden border border-[#2B4B45] bg-[#0B1715]">
          <ResilientImage
            src={deskImageSrc}
            alt="The Traitor Elf's cluttered wooden workbench with anime figurines, eggnog mug, sticky notes, and a brass lock"
            fallbackTitle="The Traitor Elf’s Workbench"
            className="w-full h-[260px] sm:h-[320px] object-cover"
          />

          {DESK_HOTSPOTS.map((spot) => {
            const isInspected = inspectedIds.includes(spot.id);
            const isSelected = activeClueId === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => handleInspect(spot)}
                aria-label={`Inspect ${spot.title}`}
                style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-2 rounded-lg border text-xs font-semibold shadow-lg transition-transform duration-150 hover:scale-105 cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  isSelected
                    ? 'bg-amber-400 text-[#0B1715] border-amber-200'
                    : isInspected
                    ? 'bg-[#0F2420]/90 text-emerald-300 border-emerald-400/70'
                    : 'bg-[#0B1715]/90 text-[#F5F2EB] border-amber-400/80'
                }`}
              >
                {isInspected ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Search className="w-3.5 h-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                )}
                <span className="whitespace-nowrap">{spot.title}</span>
              </button>
            );
          })}
        </div>

        {/* Quick-Inspect Summary Row (Accessible backup + digit tracker) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {DESK_HOTSPOTS.map((spot) => {
            const isInspected = inspectedIds.includes(spot.id);
            const isSelected = activeClueId === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => handleInspect(spot)}
                className={`px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isSelected
                    ? 'bg-[#1B3530] border-amber-400 text-[#F5F2EB]'
                    : 'bg-[#162B27] border-[#294742] hover:border-amber-400/60 text-[#E6ECEA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    {getClueIcon(spot.id)}
                    {spot.title}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-amber-300">
                    {isInspected ? spot.decodedDigitValue : '?'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {activeClue && (
          <div className="p-4 rounded-lg bg-[#162B27] border border-[#2C4B45]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-amber-300">
                {activeClue.title} · {activeClue.decodedDigitLabel}
              </p>
              <span className="font-mono tabular-nums text-xs text-emerald-300">
                Decoded: {activeClue.decodedDigitValue}
              </span>
            </div>
            <p className="text-sm text-[#F5F2EB] mt-1.5 leading-relaxed">{activeClue.clueText}</p>
            {activeClue.bonusTip && (
              <p className="text-xs text-amber-200/95 mt-2 pt-2 border-t border-[#26423D]">
                {activeClue.bonusTip}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Phase A: Player 1 handles Security Camera Cover Story, then Phase B: Player 2 spins Brass Lock */}
      {!intercomCleared ? (
        <ChoiceStepPanel
          step={STAGE_2_INTERCOM_STEP}
          onSuccess={() => {
            setIntercomCleared(true);
            onIntercomCleared?.();
          }}
          onWrongAttempt={onWrongAttempt}
          isLockedOut={isLockedOut}
        />
      ) : (
        <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex items-center gap-3 pb-5 border-b border-[#203935]">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
              <Terminal className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#9FB5B0]">
                <span className="text-emerald-300 font-semibold">Player 2 · The Hacker</span>
                <span aria-hidden="true">·</span>
                <span>4-Wheel Brass Tumbler Lock</span>
              </div>
              <h2 className="font-display text-xl md:text-2xl font-semibold text-[#F5F2EB] mt-0.5">
                Dial the 4-Digit Locker Combination
              </h2>
            </div>
          </div>

          <p className="text-sm text-[#CFE0DC] leading-relaxed">
            Spin the four brass wheels to match Digits 1–4 from the workbench clues, then pull the handle to unlock the drawer.
          </p>

          {/* 4-Wheel Rotating Brass Tumblers */}
          <div className="flex flex-wrap items-center justify-center gap-4 py-2">
            {tumblers.map((digit, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center bg-[#0D1A18] border border-[#2B4B45] rounded-xl p-3 w-20"
              >
                <span className="text-[11px] font-medium text-[#9FB5B0] mb-1.5">
                  Digit {idx + 1}
                </span>
                <button
                  type="button"
                  disabled={drawerUnlocked || isLockedOut}
                  onClick={() => rotateTumbler(idx, 1)}
                  aria-label={`Increase digit ${idx + 1}`}
                  className="w-full h-9 rounded-md bg-[#162B27] hover:bg-[#1E3934] border border-[#294742] flex items-center justify-center text-amber-300 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <ChevronUp className="w-5 h-5" aria-hidden="true" />
                </button>

                <div
                  className={`my-2 w-full h-14 rounded-lg border flex items-center justify-center font-mono tabular-nums text-2xl font-bold ${
                    drawerUnlocked
                      ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                      : 'bg-[#182E2A] border-amber-500/40 text-amber-200'
                  }`}
                >
                  {digit}
                </div>

                <button
                  type="button"
                  disabled={drawerUnlocked || isLockedOut}
                  onClick={() => rotateTumbler(idx, -1)}
                  aria-label={`Decrease digit ${idx + 1}`}
                  className="w-full h-9 rounded-md bg-[#162B27] hover:bg-[#1E3934] border border-[#294742] flex items-center justify-center text-amber-300 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <ChevronDown className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {!drawerUnlocked ? (
              <button
                type="button"
                disabled={isLockedOut}
                onClick={handleUnlockDrawer}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1715] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Turn Brass Handle</span>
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
                <span>Proceed to Stage 3</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {lockFeedback && (
            <div
              className={`p-4 rounded-lg border text-sm ${
                lockFeedback.type === 'success'
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                  : 'bg-red-950/40 border-red-500/40 text-red-100'
              }`}
              role="status"
            >
              {lockFeedback.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
