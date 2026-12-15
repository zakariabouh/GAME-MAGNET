import { Home, RotateCcw, Trophy } from 'lucide-react';
import { formatDuration } from './GameHUD';

interface GameOverScreenProps {
  score: number;
  bestScore: number;
  survivalTime: number;
  level: number;
  isNewBest: boolean;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function GameOverScreen({
  score,
  bestScore,
  survivalTime,
  level,
  isNewBest,
  onRestart,
  onMainMenu,
}: GameOverScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#040711]/75 p-5 backdrop-blur-sm">
      <div className="flex w-full max-w-md flex-col items-center rounded-xl border border-slate-800 bg-slate-950/95 p-7 text-center sm:p-9">
        <h2 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          GAME OVER
        </h2>

        {isNewBest && (
          <p className="mt-2.5 flex items-center gap-1.5 text-xs font-bold tracking-[0.18em] text-amber-300">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>NEW BEST SCORE</span>
          </p>
        )}

        <div className="mt-7 grid w-full grid-cols-3 gap-4 border-y border-slate-800/80 py-5">
          <div className="flex flex-col items-center">
            <span className="text-xs font-medium tracking-wider text-slate-400">
              FINAL SCORE
            </span>
            <span className="mt-1 font-mono-tabular text-2xl font-bold text-sky-300">
              {score.toLocaleString()}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-xs font-medium tracking-wider text-slate-400">
              SURVIVAL
            </span>
            <span className="mt-1 font-mono-tabular text-2xl font-bold text-white">
              {formatDuration(survivalTime)}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-xs font-medium tracking-wider text-slate-400">
              BEST SCORE
            </span>
            <span className="mt-1 font-mono-tabular text-2xl font-bold text-amber-300">
              {bestScore.toLocaleString()}
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-400">
          Reached Level <span className="font-mono-tabular font-semibold text-slate-200">{level}</span>
        </p>

        <div className="mt-7 flex w-full flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-sky-400 px-5 py-2.5 font-display text-base font-bold text-slate-950 transition-colors hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-sky-300 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900 px-5 py-2.5 font-display text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-slate-400 whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
