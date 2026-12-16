import { useState } from 'react';
import { ArrowRight, CheckCircle2, Cpu, ShieldCheck, XCircle, Zap } from 'lucide-react';
import {
  CircuitNode,
  PlayerRole,
  STAGE_1_BLUFF_STEP,
  STAGE_1_CIRCUIT_NODES,
} from '../data/gameContent';
import { soundEngine } from '../utils/sound';
import { ChoiceStepPanel } from './ChoiceStepPanel';

interface StageOneFirewallProps {
  onRoleChange: (role: PlayerRole) => void;
  onWrongAttempt: (reaction: string) => void;
  onCompleteStage: () => void;
  isLockedOut: boolean;
}

// Interleave targets and decoys so players read & deduce instead of clicking top 3
const ORDERED_NODES: CircuitNode[] = [
  STAGE_1_CIRCUIT_NODES[0], // Target: Saint Nicholas
  STAGE_1_CIRCUIT_NODES[3], // Decoy: Camelot
  STAGE_1_CIRCUIT_NODES[1], // Target: Toradora Ep 19
  STAGE_1_CIRCUIT_NODES[4], // Decoy: Jaws
  STAGE_1_CIRCUIT_NODES[2], // Target: Nakatomi 1988
  STAGE_1_CIRCUIT_NODES[5], // Decoy: October Pumpkin
];

export function StageOneFirewall({
  onRoleChange,
  onWrongAttempt,
  onCompleteStage,
  isLockedOut,
}: StageOneFirewallProps) {
  const [bluffCleared, setBluffCleared] = useState(false);
  const [bypassedIds, setBypassedIds] = useState<string[]>([]);
  const [trippedIds, setTrippedIds] = useState<string[]>([]);
  const [circuitFeedback, setCircuitFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const allTargetsBypassed = bypassedIds.length === 3;

  const handleToggleNode = (node: CircuitNode) => {
    if (isLockedOut || allTargetsBypassed) return;
    if (bypassedIds.includes(node.id) || trippedIds.includes(node.id)) return;

    if (node.isTarget) {
      soundEngine.playSuccess();
      const next = [...bypassedIds, node.id];
      setBypassedIds(next);
      if (next.length === 3) {
        soundEngine.playStageClear();
        setCircuitFeedback({
          type: 'success',
          text: 'All 3 Traitor Elf security nodes bypassed! Outer Firewall unlocked and Shard 1 (ERA-03) extracted.',
        });
      } else {
        setCircuitFeedback({
          type: 'success',
          text: `${node.code} bypassed (${next.length}/3). Keep tracing the Traitor Elf’s real profile!`,
        });
      }
    } else {
      soundEngine.playSuspicion();
      setTrippedIds((prev) => [...prev, node.id]);
      setCircuitFeedback({ type: 'error', text: node.failReaction });
      onWrongAttempt(node.failReaction);
    }
  };

  if (!bluffCleared) {
    return (
      <div className="space-y-4">
        <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-5">
          <p className="text-xs font-semibold text-amber-300">
            Mission Briefing · Who Is the Traitor Elf?
          </p>
          <p className="text-sm text-[#CFE0DC] mt-1.5 leading-relaxed">
            Formerly Santa’s Head Toy-Tester, the <strong className="text-[#F5F2EB]">Traitor Elf</strong> turned rogue after discovering Nicolas’s hidden basement device—and protected the town’s Time Machine with locks built around his anime &amp; holiday obsessions. Bluff his Security AI to get inside!
          </p>
        </div>

        <ChoiceStepPanel
          step={STAGE_1_BLUFF_STEP}
          onSuccess={() => {
            setBluffCleared(true);
            onRoleChange('P2');
          }}
          onWrongAttempt={onWrongAttempt}
          isLockedOut={isLockedOut}
        />
      </div>
    );
  }

  return (
    <div className="bg-[#11221F] border border-[#24403B] rounded-xl p-6 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#203935]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#9FB5B0]">
              <span className="text-emerald-300 font-semibold">Player 2 · The Hacker</span>
              <span aria-hidden="true">·</span>
              <span>Circuit Matrix Bypass</span>
            </div>
            <h2 className="font-display text-xl md:text-2xl font-semibold text-[#F5F2EB] mt-0.5">
              Cut the 3 Traitor Elf Security Nodes
            </h2>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs text-[#9FB5B0]">Nodes Bypassed</p>
          <p className="font-mono tabular-nums text-lg font-bold text-emerald-300">
            {bypassedIds.length} / 3
          </p>
        </div>
      </div>

      <p className="text-sm md:text-base text-[#CFE0DC] leading-relaxed">
        Player 1’s bluff exposed the firewall wiring. Select the <strong className="text-[#F5F2EB]">3 genuine circuit nodes</strong> tied to the Traitor Elf’s Christmas &amp; anime profile (and avoid the 3 decoy traps!).
      </p>

      {/* 6 Tactile Circuit Breaker Switches */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {ORDERED_NODES.map((node) => {
          const isBypassed = bypassedIds.includes(node.id);
          const isTripped = trippedIds.includes(node.id);

          let cardClass =
            'bg-[#152A26] border-[#294742] hover:border-amber-400/70 hover:bg-[#19332E] text-[#F5F2EB] cursor-pointer';
          if (isBypassed) {
            cardClass =
              'bg-emerald-950/55 border-emerald-400/70 text-emerald-50 cursor-default';
          } else if (isTripped) {
            cardClass =
              'bg-[#221518] border-red-500/35 text-[#9FB5B0] opacity-75 cursor-not-allowed';
          }

          return (
            <button
              key={node.id}
              type="button"
              disabled={isBypassed || isTripped || isLockedOut || allTargetsBypassed}
              onClick={() => handleToggleNode(node)}
              className={`p-4 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${cardClass}`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-mono tabular-nums text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  {node.code}
                </span>
                {isBypassed && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Bypassed
                  </span>
                )}
                {isTripped && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-300">
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    Decoy Trap
                  </span>
                )}
              </div>

              <div>
                <p className={`text-sm font-semibold ${isTripped ? 'line-through' : ''}`}>
                  {node.label}
                </p>
                <p className="text-xs text-[#9FB5B0] mt-1 leading-snug">{node.clueHint}</p>
              </div>
            </button>
          );
        })}
      </div>

      {circuitFeedback && (
        <div
          className={`p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            circuitFeedback.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
              : 'bg-red-950/40 border-red-500/40 text-red-100'
          }`}
          role="status"
        >
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm font-medium">{circuitFeedback.text}</p>
          </div>

          {allTargetsBypassed && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onCompleteStage();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B1715] bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
            >
              <span>Enter Workshop</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
