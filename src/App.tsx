import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Gamepad2,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Terminal,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FacilityCanvas, FacilityProgressState } from './components/FacilityCanvas';
import { InteractionOverlay } from './components/InteractionOverlay';
import { ResilientImage } from './components/ResilientImage';
import { SnowfallCanvas } from './components/SnowfallCanvas';
import { WorldProp } from './data/worldMap';
import { soundEngine } from './utils/sound';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'LOCKOUT' | 'VICTORY';

interface SavedStats {
  completions: number;
  bestStrikes: number | null;
  bestSeconds: number | null;
}

const STATS_STORAGE_KEY = 'hidden_vault_2d_stats_v1';
const TITLE_HERO_IMG = '/src/assets/images/title_vault_hero_1797341969492.jpg';
const VICTORY_PORTAL_IMG = '/src/assets/images/victory_nicolas_portal_1797341970162.jpg';
const MAX_STRIKES = 3;
const LOCKDOWN_SECONDS = 45;

function getSuspicionLabel(strikes: number): string {
  if (strikes === 0) return 'Clear';
  if (strikes === 1) return 'Curious';
  if (strikes === 2) return 'Alarmed';
  return 'Locked Out';
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');

  // 2D World Progression State
  const [gateOpen, setGateOpen] = useState(false);
  const [inspectedProps, setInspectedProps] = useState<string[]>([]);
  const [clueNotes, setClueNotes] = useState<string[]>([]);
  const [lockerUnlocked, setLockerUnlocked] = useState(false);
  const [lasersDisabledUntil, setLasersDisabledUntil] = useState(0);
  const [laserCountdown, setLaserCountdown] = useState(0);
  const [voiceUnlocked, setVoiceUnlocked] = useState(false);
  const [lockdownRemaining, setLockdownRemaining] = useState<number | null>(null);
  const [padsStatus, setPadsStatus] = useState({ p1: false, p2: false });
  const [portalOpen, setPortalOpen] = useState(false);

  // Co-op Control Helpers
  const [followMode, setFollowMode] = useState(true);
  const [activeClickTarget, setActiveClickTarget] = useState<'P1' | 'P2'>('P1');
  const [resetNonce, setResetNonce] = useState(0);

  // Active Interaction Overlay
  const [activeModal, setActiveModal] = useState<{ prop: WorldProp; actor: 'P1' | 'P2' } | null>(null);
  const [nearbyProp, setNearbyProp] = useState<{ prop: WorldProp; actor: 'P1' | 'P2' } | null>(null);

  // Suspicion & Timer
  const [suspicionStrikes, setSuspicionStrikes] = useState(0);
  const [totalStrikesRun, setTotalStrikesRun] = useState(0);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [stats, setStats] = useState<SavedStats>(() => {
    try {
      const raw = localStorage.getItem(STATS_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as SavedStats;
    } catch {
      // Ignore storage read errors
    }
    return { completions: 0, bestStrikes: null, bestSeconds: null };
  });

  // 1-second tick for Elapsed Timer & Final Lockdown Countdown
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setLockdownRemaining((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setActiveModal(null);
          setAlertBanner('Facility self-lockdown reached zero! Reach the Time Portal faster!');
          setGameState('LOCKOUT');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [gameState]);

  // Smooth 250ms tick for Laser Shutdown Countdown
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((lasersDisabledUntil - Date.now()) / 1000));
      setLaserCountdown(remaining);
    }, 250);
    return () => window.clearInterval(interval);
  }, [gameState, lasersDisabledUntil]);

  // Open Time Portal automatically when both players stand on P1 & P2 Floor Pads
  useEffect(() => {
    if (gameState === 'PLAYING' && voiceUnlocked && !portalOpen && padsStatus.p1 && padsStatus.p2) {
      soundEngine.playVictory();
      setPortalOpen(true);
      setAlertBanner(null);
    }
  }, [gameState, voiceUnlocked, portalOpen, padsStatus]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) soundEngine.playClick();
  };

  const startNewGame = () => {
    soundEngine.playStageClear();
    setGameState('PLAYING');
    setGateOpen(false);
    setInspectedProps([]);
    setClueNotes([]);
    setLockerUnlocked(false);
    setLasersDisabledUntil(0);
    setLaserCountdown(0);
    setVoiceUnlocked(false);
    setLockdownRemaining(null);
    setPadsStatus({ p1: false, p2: false });
    setPortalOpen(false);
    setActiveModal(null);
    setNearbyProp(null);
    setSuspicionStrikes(0);
    setTotalStrikesRun(0);
    setAlertBanner(null);
    setElapsedSeconds(0);
    setResetNonce((n) => n + 1);
  };

  const retryAfterLockout = () => {
    soundEngine.playClick();
    setSuspicionStrikes(0);
    setAlertBanner(null);
    setActiveModal(null);
    if (voiceUnlocked && !portalOpen) {
      setLockdownRemaining(LOCKDOWN_SECONDS);
    }
    setGameState('PLAYING');
  };

  const raiseSuspicion = useCallback((reason: string) => {
    setSuspicionStrikes((prev) => {
      const next = prev + 1;
      if (next >= MAX_STRIKES) {
        setActiveModal(null);
        setGameState('LOCKOUT');
      }
      return next;
    });
    setTotalStrikesRun((prev) => prev + 1);
    setAlertBanner(reason);
  }, []);

  const handleHazardHit = useCallback(
    (actor: 'P1' | 'P2', hazard: 'laser' | 'drone') => {
      soundEngine.playSuspicion();
      if (hazard === 'drone') {
        raiseSuspicion(
          `${actor} was caught in a Patrol Drone’s spotlight! Hide behind desks or Dash ([Shift]) past it.`
        );
      } else {
        raiseSuspicion(
          `${actor} hit an active security laser! Hack the Laser Terminal for a 6s shutdown or Dash through gaps.`
        );
      }
    },
    [raiseSuspicion]
  );

  const handleInteractProp = useCallback((prop: WorldProp, actor: 'P1' | 'P2') => {
    soundEngine.playClick();
    setActiveModal({ prop, actor });
  }, []);

  const handlePadStatusChange = useCallback((p1On: boolean, p2On: boolean) => {
    setPadsStatus({ p1: p1On, p2: p2On });
  }, []);

  const handleEnterPortal = useCallback(() => {
    soundEngine.playVictory();
    setStats((prev) => {
      const next: SavedStats = {
        completions: prev.completions + 1,
        bestStrikes:
          prev.bestStrikes === null ? totalStrikesRun : Math.min(prev.bestStrikes, totalStrikesRun),
        bestSeconds:
          prev.bestSeconds === null ? elapsedSeconds : Math.min(prev.bestSeconds, elapsedSeconds),
      };
      try {
        localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
    setGameState('VICTORY');
  }, [elapsedSeconds, totalStrikesRun]);

  const handleInspectDeskClue = useCallback((propId: string, clueText: string) => {
    setInspectedProps((prev) => (prev.includes(propId) ? prev : [...prev, propId]));
    setClueNotes((prev) => (prev.includes(clueText) ? prev : [...prev, clueText]));
  }, []);

  let currentObjective = 'Walk to the Gatekeeper Sentry ([E]) and earn trust to enter!';
  let currentPhase = 1;
  if (gateOpen && !lockerUnlocked) {
    currentObjective =
      'Dodge the Lounge Patrol Drone, search the 3 props, and crack the Brass Locker!';
    currentPhase = 2;
  } else if (lockerUnlocked && !voiceUnlocked) {
    currentObjective =
      'Hack the Laser Terminal, dodge the Corridor Drone, and reach the Voice Console!';
    currentPhase = 3;
  } else if (voiceUnlocked && !portalOpen) {
    currentObjective =
      'LOCKDOWN! Sprint north & stand on BOTH P1 + P2 Pads before time runs out!';
    currentPhase = 4;
  } else if (portalOpen) {
    currentObjective = 'Portal open! Walk into the glowing Chronosphere Portal NOW!';
    currentPhase = 4;
  }

  const facilityProgress: FacilityProgressState = {
    gateOpen,
    inspectedProps,
    lockerUnlocked,
    lasersDisabledUntil,
    voiceUnlocked,
    portalOpen,
    lockdownActive: lockdownRemaining !== null && !portalOpen,
    isModalOpen: activeModal !== null || gameState !== 'PLAYING',
    followMode,
    activeClickTarget,
    resetNonce,
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1715] text-[#F5F2EB] relative">
      <SnowfallCanvas />

      <header className="relative z-10 border-b border-[#1E3631] bg-[#0D1B18]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setGameState('TITLE_MENU');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#F5F2EB] hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            The Hidden Vault
          </button>

          <nav aria-label="Mission phases" className="hidden md:flex items-center gap-6 text-sm font-medium">
            {[
              { n: 1, label: '1. Earn Trust' },
              { n: 2, label: '2. Stealth Lounge' },
              { n: 3, label: '3. Laser Gauntlet' },
              { n: 4, label: '4. Time Portal' },
            ].map((item) => {
              const isActive = gameState === 'PLAYING' && currentPhase === item.n;
              const isDone = gameState === 'VICTORY' || (gameState === 'PLAYING' && currentPhase > item.n);
              return (
                <span
                  key={item.n}
                  className={`whitespace-nowrap shrink-0 pb-0.5 ${
                    isActive
                      ? 'text-amber-300 border-b-2 border-amber-400'
                      : isDone
                      ? 'text-emerald-300'
                      : 'text-[#89A19C]'
                  }`}
                >
                  {item.label}
                </span>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            {gameState === 'TITLE_MENU' ? (
              <button
                type="button"
                onClick={startNewGame}
                className="px-4 py-2 text-xs font-semibold text-[#0B1715] bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Play Now
              </button>
            ) : (
              <button
                type="button"
                onClick={startNewGame}
                className="px-4 py-2 text-xs font-semibold text-[#F5F2EB] bg-[#182E2A] hover:bg-[#213E39] border border-[#2C4B45] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Restart
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 py-6">
        {gameState === 'TITLE_MENU' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch py-2">
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-medium text-amber-300">
                  2D Top-Down Stealth Escape · Patrol Drones, Lasers &amp; Christmas Trivia
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F2EB] mt-3 leading-tight">
                  The God of Merit &amp; The Hidden Vault
                </h1>
                <p className="mt-4 text-base text-[#CFE0DC] leading-relaxed max-w-2xl">
                  Centuries ago, a towering god named <strong className="text-[#F5F2EB]">Nicolas</strong> left a present-destroying device in a hidden basement. A rogue <strong className="text-[#F5F2EB]">Traitor Elf</strong> found it and erased every Christmas present.
                </p>
                <p className="mt-3 text-base text-[#CFE0DC] leading-relaxed max-w-2xl">
                  Earn the Gatekeeper’s trust outside, slip past sweeping <strong className="text-[#F5F2EB]">Patrol Drones</strong>, dash across <strong className="text-[#F5F2EB]">Security Lasers</strong>, crack the elf’s Christmas trivia locks, and escape through the Time Portal before lockdown!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-[#11221F]/95 border border-[#24403B]">
                  <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
                    <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Player 1 · The Impersonator</span>
                  </div>
                  <p className="text-sm text-[#B8CCC7] mt-2 leading-relaxed">
                    Move: <span className="font-mono text-amber-300">W A S D</span> · Dash:{' '}
                    <span className="font-mono text-amber-300">Shift</span> · Interact:{' '}
                    <span className="font-mono text-amber-300">E</span>
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-[#11221F]/95 border border-[#24403B]">
                  <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                    <Terminal className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Player 2 · The Hacker</span>
                  </div>
                  <p className="text-sm text-[#B8CCC7] mt-2 leading-relaxed">
                    Move: <span className="font-mono text-emerald-300">Arrows</span> · Dash:{' '}
                    <span className="font-mono text-emerald-300">/</span> · Interact:{' '}
                    <span className="font-mono text-emerald-300">Enter</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={startNewGame}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-[#0B1715] bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer"
                >
                  <span>Enter Snowy Town Square</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <div className="text-xs text-[#9FB5B0] flex items-center gap-2">
                  <span>Supports Click-to-Walk &amp; Auto-Follow</span>
                  {stats.completions > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-300 tabular-nums">
                        Best: {stats.bestStrikes ?? 0} strikes /{' '}
                        {formatDuration(stats.bestSeconds ?? 0)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#24403B] bg-[#11221F]">
              <ResilientImage
                src={TITLE_HERO_IMG}
                alt="Snowy midnight town square outside the brass-and-emerald time machine vault"
                fallbackTitle="The Hidden Time Machine Vault"
                className="w-full h-full min-h-[320px] object-cover"
              />
            </div>
          </section>
        )}

        {gameState === 'PLAYING' && (
          <div className="space-y-4">
            {/* Compact Objective, Countdown & Suspicion HUD */}
            <div className="bg-[#11221F]/95 border border-[#24403B] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-amber-300">Current Objective</p>
                <p className="text-sm sm:text-base font-semibold text-[#F5F2EB] truncate">
                  {currentObjective}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                {lockdownRemaining !== null && !portalOpen && (
                  <span className="font-mono tabular-nums text-xs font-bold text-red-400">
                    LOCKDOWN: {lockdownRemaining}s
                  </span>
                )}

                {laserCountdown > 0 && (
                  <span className="font-mono tabular-nums text-xs font-bold text-emerald-300">
                    LASERS OFF: {laserCountdown}s
                  </span>
                )}

                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-[#9FB5B0] tabular-nums">
                    Suspicion:{' '}
                    <strong
                      className={
                        suspicionStrikes === 0
                          ? 'text-emerald-300'
                          : suspicionStrikes === 1
                          ? 'text-amber-300'
                          : 'text-red-300'
                      }
                    >
                      {suspicionStrikes}/{MAX_STRIKES} · {getSuspicionLabel(suspicionStrikes)}
                    </strong>
                  </span>
                  <div className="flex items-center gap-1">
                    {[0, 1, 2].map((idx) => (
                      <span
                        key={idx}
                        className={`w-4 h-2.5 rounded-xs ${
                          idx < suspicionStrikes
                            ? suspicionStrikes >= 2
                              ? 'bg-red-500'
                              : 'bg-amber-400'
                            : 'bg-[#1D3530] border border-[#2B4B45]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#CFE0DC]">
                  <Clock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>{formatDuration(elapsedSeconds)}</span>
                </div>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#CFE0DC] bg-[#162B27] hover:bg-[#1E3934] border border-[#294742] rounded-lg cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#9FB5B0]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>{muted ? 'Muted' : 'Audio'}</span>
                </button>
              </div>
            </div>

            {alertBanner && (
              <div
                className="px-4 py-3 rounded-xl bg-amber-950/45 border border-amber-500/40 flex items-center justify-between gap-3 text-sm text-amber-100"
                role="alert"
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{alertBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAlertBanner(null)}
                  className="text-xs text-amber-300 hover:underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <FacilityCanvas
              progress={facilityProgress}
              onInteractProp={handleInteractProp}
              onHazardHit={handleHazardHit}
              onPadStatusChange={handlePadStatusChange}
              onEnterPortal={handleEnterPortal}
              onDisableFollowMode={() => setFollowMode(false)}
              onNearbyPropChange={setNearbyProp}
              onDashTriggered={() => soundEngine.playClick()}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 bg-[#11221F]/95 border border-[#24403B] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-xs text-[#CFE0DC]">
                  <Gamepad2 className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>
                    <strong className="text-amber-300">P1:</strong> WASD + Shift(Dash) + E
                    <span className="mx-2 text-[#546B66]">·</span>
                    <strong className="text-emerald-300">P2:</strong> Arrows + /(Dash) + Enter
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setFollowMode((prev) => !prev);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      followMode
                        ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                        : 'bg-[#162B27] border-[#294742] text-[#B8CCC7]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>P2 Auto-Follow: {followMode ? 'ON' : 'OFF'}</span>
                  </button>

                  {!followMode && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setActiveClickTarget((prev) => (prev === 'P1' ? 'P2' : 'P1'));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#162B27] border border-[#294742] text-xs font-medium text-amber-300 cursor-pointer"
                    >
                      Click Moves: {activeClickTarget}
                    </button>
                  )}

                  {nearbyProp && (
                    <button
                      type="button"
                      onClick={() => handleInteractProp(nearbyProp.prop, nearbyProp.actor)}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1715] text-xs font-bold cursor-pointer"
                    >
                      Interact: {nearbyProp.prop.label}
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#11221F]/95 border border-[#24403B] rounded-xl px-5 py-3.5 flex flex-col justify-center">
                <p className="text-[11px] font-semibold text-emerald-300">
                  Recovered Lounge Clues ({clueNotes.length}/3)
                </p>
                {clueNotes.length === 0 ? (
                  <p className="text-xs text-[#89A19C] mt-0.5">
                    Sneak past the Lounge Drone to collect all 4 locker digits.
                  </p>
                ) : (
                  <p className="text-xs text-[#E6ECEA] mt-0.5 truncate">
                    {clueNotes.join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {gameState === 'LOCKOUT' && (
          <div className="max-w-2xl mx-auto bg-[#11221F]/95 border border-red-500/40 rounded-xl p-8 text-center space-y-6 my-8">
            <div className="w-14 h-14 rounded-xl bg-red-500/15 text-red-300 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-red-300">Suspicion 3/3 · Security Lockout</p>
              <h1 className="font-display text-3xl font-bold text-[#F5F2EB] mt-2">
                Security Alarm Triggered!
              </h1>
              <p className="text-sm sm:text-base text-[#CFE0DC] mt-3 leading-relaxed">
                {alertBanner ?? 'The facility AI spotted you!'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={retryAfterLockout}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B1715] bg-amber-400 hover:bg-amber-300 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear Alarm &amp; Continue</span>
              </button>
              <button
                type="button"
                onClick={startNewGame}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#F5F2EB] bg-[#182E2A] border border-[#2C4B45] rounded-lg cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Restart Mission</span>
              </button>
            </div>
          </div>
        )}

        {gameState === 'VICTORY' && (
          <section className="bg-[#11221F]/95 border border-[#24403B] rounded-xl overflow-hidden">
            <div className="relative">
              <ResilientImage
                src={VICTORY_PORTAL_IMG}
                alt="Golden and emerald time portal opening onto Nicolas, God of Merit, beside shelves of Christmas presents"
                fallbackTitle="The Sanctuary of Nicolas, God of Merit"
                className="w-full h-[320px] md:h-[400px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1715] via-[#0B1715]/45 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Portal Traversed · Chronosphere Synced</span>
                </div>
                <h1 className="font-display text-3xl md:text-4xl font-bold text-[#F5F2EB] mt-2">
                  You Met Nicolas, God of Merit!
                </h1>
              </div>
            </div>

            <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-3 text-base text-[#CFE0DC] leading-relaxed">
                <p>
                  Stepping through the swirling Chronosphere portal, you face{' '}
                  <strong className="text-[#F5F2EB]">Nicolas, the God of Merit</strong> inside his ancient sanctuary.
                </p>
                <p>
                  Hearing how the Traitor Elf abused his hidden basement device, Nicolas agrees to dismantle it forever. Every erased Christmas gift shimmers back beneath the tree!
                </p>
              </div>

              <div className="lg:col-span-4 bg-[#0D1A18] border border-[#24403B] rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <Trophy className="w-4 h-4" />
                  <span>Escape Summary</span>
                </div>
                <div className="space-y-2 text-sm border-t border-b border-[#203935] py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[#9FB5B0]">Suspicion Strikes</span>
                    <span className="font-mono tabular-nums font-semibold text-[#F5F2EB]">
                      {totalStrikesRun}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#9FB5B0]">Escape Time</span>
                    <span className="font-mono tabular-nums font-semibold text-[#F5F2EB]">
                      {formatDuration(elapsedSeconds)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startNewGame}
                  className="w-full py-3 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1715] font-semibold text-sm cursor-pointer"
                >
                  Play Again
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {activeModal && gameState === 'PLAYING' && (
        <InteractionOverlay
          prop={activeModal.prop}
          actor={activeModal.actor}
          onClose={() => setActiveModal(null)}
          onWrongAttempt={raiseSuspicion}
          onUnlockGate={() => {
            setGateOpen(true);
            setAlertBanner(null);
            setActiveModal(null);
          }}
          onInspectDeskClue={handleInspectDeskClue}
          onUnlockLocker={() => {
            setLockerUnlocked(true);
            setActiveModal(null);
          }}
          onDisableLasers={() => {
            setLasersDisabledUntil(Date.now() + 6000);
            setLaserCountdown(6);
            setActiveModal(null);
          }}
          onUnlockCoreDoor={() => {
            setVoiceUnlocked(true);
            setLockdownRemaining(LOCKDOWN_SECONDS);
            setAlertBanner(null);
            setActiveModal(null);
          }}
          lockerUnlocked={lockerUnlocked}
          lasersCurrentlyDisabled={laserCountdown > 0}
          voiceUnlocked={voiceUnlocked}
          bothOnPads={padsStatus.p1 && padsStatus.p2}
          portalOpen={portalOpen}
        />
      )}
    </div>
  );
}
