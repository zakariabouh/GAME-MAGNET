import { useState } from 'react';
import { HelpCircle, Play, Trophy, Volume2, VolumeX, X } from 'lucide-react';

interface StartScreenProps {
  bestScore: number;
  isMuted: boolean;
  onPlay: () => void;
  onToggleMute: () => void;
}

export function StartScreen({
  bestScore,
  isMuted,
  onPlay,
  onToggleMute,
}: StartScreenProps) {
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [iconError, setIconError] = useState(false);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-[#040711]/45 p-5 backdrop-blur-[2px] sm:p-8">
      {/* Minimal top-right sound toggle */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-800/90 bg-slate-950/80 text-slate-300 backdrop-blur-md transition-colors hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          {isMuted ? (
            <VolumeX className="h-5 w-5 text-slate-400" />
          ) : (
            <Volume2 className="h-5 w-5 text-sky-300" />
          )}
        </button>
      </div>

      {/* Center Hero Title & Primary Actions */}
      <div className="mx-auto flex w-full max-w-xl flex-col items-center text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-950 shadow-[0_0_28px_rgba(56,189,248,0.18)] sm:h-24 sm:w-24">
          {!iconError ? (
            <img
              src="/src/assets/images/the_magnet_icon_1797374822861.jpg"
              alt="THE MAGNET game icon"
              referrerPolicy="no-referrer"
              onError={() => setIconError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
              <circle cx="32" cy="32" r="22" stroke="#38BDF8" strokeWidth="2.5" strokeOpacity="0.5" />
              <circle cx="32" cy="32" r="14" stroke="#F43F5E" strokeWidth="2.5" />
              <circle cx="32" cy="32" r="6" fill="#E0F2FE" />
            </svg>
          )}
        </div>

        <h1 className="font-display text-5xl font-extrabold tracking-tight text-white sm:text-7xl">
          THE MAGNET
        </h1>

        <p className="mt-3 font-display text-base font-semibold tracking-[0.22em] text-sky-300 sm:text-lg">
          CONTROL THE CHAOS.
        </p>

        <p className="mt-4 max-w-md text-balance text-sm leading-relaxed text-slate-300 sm:text-base">
          Attract energy. Repel danger. Survive as long as you can.
        </p>

        {/* Best Score Display */}
        <div className="mt-7 flex items-center gap-2.5 text-sm text-slate-300">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span className="tracking-wide text-slate-400">BEST SCORE</span>
          <span className="font-mono-tabular text-lg font-bold text-white">
            {bestScore.toLocaleString()}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-7 flex w-full max-w-xs flex-col gap-3 sm:max-w-sm sm:flex-row">
          <button
            type="button"
            onClick={onPlay}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2.5 rounded-lg bg-sky-400 px-6 py-3 font-display text-base font-bold tracking-wide text-slate-950 transition-colors hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>PLAY</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHowToPlay(true)}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/80 px-6 py-3 font-display text-sm font-semibold tracking-wide text-slate-200 backdrop-blur-md transition-colors hover:border-slate-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 whitespace-nowrap"
          >
            <HelpCircle className="h-4 w-4 text-slate-400" />
            <span>HOW TO PLAY</span>
          </button>
        </div>
      </div>

      {/* Quiet bottom legend */}
      <div className="mx-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-400">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
          <span>Blue +10</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rotate-45 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
          <span>Red Hazard</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
          <span>Gold +50</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
          <span>Purple Chaos</span>
        </span>
      </div>

      {/* How To Play Modal */}
      {showHowToPlay && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-to-play-title"
        >
          <div className="relative w-full max-w-lg rounded-xl border border-slate-800 bg-slate-950 p-6 text-left sm:p-8">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
              <h2
                id="how-to-play-title"
                className="font-display text-2xl font-bold text-white"
              >
                How to Play
              </h2>
              <button
                type="button"
                onClick={() => setShowHowToPlay(false)}
                aria-label="Close instructions"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition-colors hover:border-slate-700 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-sm leading-relaxed text-slate-300">
              <div>
                <h3 className="font-display text-sm font-semibold text-white">
                  Controls
                </h3>
                <ul className="mt-2 space-y-1.5 text-slate-300">
                  <li>
                    <span className="font-semibold text-sky-300">Left Click / Hold:</span>{' '}
                    Attract nearby particles toward your core.
                  </li>
                  <li>
                    <span className="font-semibold text-rose-400">Right Click / Hold:</span>{' '}
                    Repel nearby particles away from your core.
                  </li>
                  <li>
                    <span className="font-semibold text-white">Spacebar:</span>{' '}
                    Switch between Attraction and Repulsion modes.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-200">Touchscreen:</span>{' '}
                    Touch and hold to apply your field; tap the bottom button to switch modes.
                  </li>
                </ul>
              </div>

              <div className="border-t border-slate-800/80 pt-4">
                <h3 className="font-display text-sm font-semibold text-white">
                  Particles
                </h3>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400" />
                    <div>
                      <span className="font-semibold text-sky-300">Blue Energy</span>
                      <p className="text-xs text-slate-400">Attract to collect (+10 pts).</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rotate-45 bg-rose-500" />
                    <div>
                      <span className="font-semibold text-rose-400">Red Hazard</span>
                      <p className="text-xs text-slate-400">Repel away! Costs 1 life on hit.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400" />
                    <div>
                      <span className="font-semibold text-amber-300">Gold Bonus</span>
                      <p className="text-xs text-slate-400">Rare high-speed energy (+50 pts).</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-purple-400" />
                    <div>
                      <span className="font-semibold text-purple-300">Purple Chaos</span>
                      <p className="text-xs text-slate-400">Unpredictable swerves & polarity flips.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-800/80 pt-4 text-xs text-slate-400">
                Every 15 seconds the arena intensifies. Every 30 seconds a special anomaly triggers—watch for the warning banner.
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowHowToPlay(false);
                  onPlay();
                }}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-sky-400 px-6 py-2.5 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-sky-300"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start Playing</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
