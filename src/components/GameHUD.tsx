import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Heart,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameHUDState } from '../game/types';

interface GameHUDProps {
  hud: GameHUDState;
  isPaused: boolean;
  isMuted: boolean;
  onToggleMode: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onResume: () => void;
  onMainMenu: () => void;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function GameHUD({
  hud,
  isPaused,
  isMuted,
  onToggleMode,
  onTogglePause,
  onToggleMute,
  onResume,
  onMainMenu,
}: GameHUDProps) {
  const isAttract = hud.effectiveMode === 'attract';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Score/Best/Level (Left) & Health/Time/Actions (Right) */}
      <div className="flex items-start justify-between gap-4">
        {/* TOP LEFT */}
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline gap-3">
            <span className="text-xs font-medium tracking-wider text-slate-400">
              SCORE
            </span>
            <span className="font-mono-tabular text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {hud.score.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 sm:text-sm">
            <span>
              Best{' '}
              <span className="font-mono-tabular font-semibold text-slate-200">
                {hud.bestScore.toLocaleString()}
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>
              Level{' '}
              <span className="font-mono-tabular font-semibold text-sky-300">
                {hud.level}
              </span>
            </span>
          </div>
        </div>

        {/* TOP RIGHT */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-3">
            {/* Three-life health bar + explicit icons and count */}
            <div
              className="flex items-center gap-2.5"
              aria-label={`Health: ${hud.lives} of ${hud.maxLives} lives`}
            >
              <div className="flex items-center gap-1.5">
                {Array.from({ length: hud.maxLives }).map((_, idx) => {
                  const alive = idx < hud.lives;
                  return (
                    <div
                      key={idx}
                      className="flex items-center gap-1"
                    >
                      <Heart
                        className={`h-4 w-4 transition-transform duration-200 sm:h-5 sm:w-5 ${
                          alive
                            ? 'fill-rose-500 text-rose-400 scale-100'
                            : 'fill-transparent text-slate-700 scale-90'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="hidden h-2 w-20 overflow-hidden rounded-sm bg-slate-800/90 sm:block">
                <div
                  className={`h-full transition-all duration-200 ${
                    hud.lives === 1 ? 'bg-rose-500' : 'bg-sky-400'
                  }`}
                  style={{ width: `${(hud.lives / hud.maxLives) * 100}%` }}
                />
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-slate-300">
                {hud.lives}/{hud.maxLives}
              </span>
            </div>

            <span aria-hidden="true" className="text-slate-700">
              |
            </span>

            <span className="font-mono-tabular text-sm font-semibold text-slate-100 sm:text-base">
              {formatDuration(hud.elapsedTime)}
            </span>

            {/* Functional audio & pause controls */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/75 text-slate-300 backdrop-blur-sm transition-colors hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-sky-300" />
                )}
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={isPaused ? 'Resume game' : 'Pause game'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/75 text-slate-300 backdrop-blur-sm transition-colors hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {isPaused ? (
                  <Play className="h-4 w-4 text-sky-300" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Top-Center Event Warning or Active Event Indicator */}
      <div className="pointer-events-none absolute top-20 left-1/2 flex w-full max-w-md -translate-x-1/2 flex-col items-center px-4 sm:top-16">
        {hud.pendingWarning && (
          <div className="flex w-full max-w-xs flex-col items-center gap-1.5 rounded-lg border border-amber-400/40 bg-slate-950/85 px-4 py-2.5 text-center backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span>INCOMING · {hud.pendingWarning.label}</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-amber-400 transition-all duration-75"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(
                      100,
                      (hud.pendingWarning.timeLeft / hud.pendingWarning.duration) * 100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {!hud.pendingWarning && hud.activeEvent && (
          <div className="flex w-full max-w-sm flex-col items-center gap-1 rounded-lg border border-purple-400/35 bg-slate-950/80 px-4 py-2 text-center backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-purple-200">
              <span>{hud.activeEvent.label}</span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span className="font-mono-tabular text-purple-300">
                {hud.activeEvent.timeLeft.toFixed(1)}s
              </span>
            </div>
            <p className="text-xs text-slate-400">{hud.activeEvent.description}</p>
            <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-purple-400 transition-all duration-75"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(
                      100,
                      (hud.activeEvent.timeLeft / hud.activeEvent.duration) * 100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Bar: Magnetic Mode Indicator, Control Instructions & Touch Toggle */}
      <div className="flex flex-col items-center justify-end gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        {/* Mode indicator + Reversal status */}
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 font-display text-sm font-bold tracking-wider sm:text-base ${
                isAttract ? 'text-sky-300' : 'text-rose-400'
              }`}
            >
              {isAttract ? (
                <ArrowDownToLine className="h-4 w-4 text-sky-400" />
              ) : (
                <ArrowUpFromLine className="h-4 w-4 text-rose-400" />
              )}
              <span>{isAttract ? 'ATTRACT MODE' : 'REPEL MODE'}</span>
            </span>

            {hud.isReversed && (
              <span className="text-xs font-semibold tracking-wide text-amber-300">
                · POLARITY REVERSED
              </span>
            )}
          </div>

          <p className="hidden text-xs text-slate-400 sm:block">
            Left Click: Attract · Right Click: Repel · Space: Switch Mode
          </p>
        </div>

        {/* Interactive Mode Switch Button (prominent on mobile/touch, always usable) */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleMode();
            }}
            className={`flex min-h-[44px] items-center gap-2.5 rounded-lg border px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
              isAttract
                ? 'border-sky-500/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                : 'border-rose-500/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
            }`}
          >
            {isAttract ? (
              <>
                <ArrowUpFromLine className="h-4 w-4 text-rose-300" />
                <span>Switch to Repel</span>
              </>
            ) : (
              <>
                <ArrowDownToLine className="h-4 w-4 text-sky-300" />
                <span>Switch to Attract</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Pause Modal Overlay */}
      {isPaused && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/80 p-6 backdrop-blur-md"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex w-full max-w-sm flex-col items-center rounded-xl border border-slate-800 bg-slate-950/95 p-8 text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Game Paused
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Score {hud.score.toLocaleString()} · Level {hud.level} ·{' '}
              {formatDuration(hud.elapsedTime)}
            </p>

            <div className="mt-7 flex w-full flex-col gap-3">
              <button
                type="button"
                onClick={onResume}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-6 py-2.5 font-display text-base font-semibold text-slate-950 transition-colors hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-sky-300"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-800 bg-slate-900 px-6 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-700 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-slate-400"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
