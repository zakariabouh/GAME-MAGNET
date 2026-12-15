import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameOverScreen } from './components/GameOverScreen';
import { StartScreen } from './components/StartScreen';
import { soundEngine } from './game/audio';
import {
  createWorld,
  getEffectiveMode,
  loadBestScore,
  resizeWorld,
  seedDemoParticles,
  startNewGame,
  stepWorld,
} from './game/physics';
import { renderWorld } from './game/renderer';
import { GameHUDState, GameStatus, SimulationWorld } from './game/types';

function extractHUDState(world: SimulationWorld, isTouchDevice: boolean): GameHUDState {
  return {
    score: world.score,
    bestScore: world.bestScore,
    level: world.level,
    lives: world.lives,
    maxLives: world.maxLives,
    elapsedTime: world.elapsedTime,
    selectedMode: world.magnet.selectedMode,
    effectiveMode: world.magnet.effectiveMode,
    isReversed: world.activeEvent?.type === 'magnetic_reversal',
    activeEvent: world.activeEvent ? { ...world.activeEvent } : null,
    pendingWarning: world.pendingWarning ? { ...world.pendingWarning } : null,
    isTouchDevice,
    isNewBest: world.isNewBest,
    comboCount: world.comboCount,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<SimulationWorld | null>(null);
  const activeTouchIdRef = useRef<number | null>(null);
  const isTouchRef = useRef<boolean>(false);

  const [status, setStatus] = useState<GameStatus>('MENU');
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [hud, setHud] = useState<GameHUDState>(() => ({
    score: 0,
    bestScore: loadBestScore(),
    level: 1,
    lives: 3,
    maxLives: 3,
    elapsedTime: 0,
    selectedMode: 'attract',
    effectiveMode: 'attract',
    isReversed: false,
    activeEvent: null,
    pendingWarning: null,
    isTouchDevice: false,
    isNewBest: false,
    comboCount: 0,
  }));

  const syncHUD = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    setHud(extractHUDState(world, isTouchRef.current));
  }, []);

  const handleStartGame = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    soundEngine.unlock();
    startNewGame(world);
    setShowGameOverModal(false);
    setStatus('PLAYING');
    syncHUD();
  }, [syncHUD]);

  const handleMainMenu = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    world.status = 'MENU';
    world.activeEvent = null;
    world.pendingWarning = null;
    world.magnet.mouseOverride = null;
    world.magnet.isPointerDown = false;
    seedDemoParticles(world);
    setShowGameOverModal(false);
    setStatus('MENU');
    syncHUD();
  }, [syncHUD]);

  const handleToggleMode = useCallback(() => {
    const world = worldRef.current;
    if (!world || world.status !== 'PLAYING') return;
    soundEngine.unlock();
    const nextMode = world.magnet.selectedMode === 'attract' ? 'repel' : 'attract';
    world.magnet.selectedMode = nextMode;
    world.magnet.effectiveMode = getEffectiveMode(world);
    world.magnet.switchPulse = 1;
    soundEngine.playModeSwitch(world.magnet.effectiveMode);
    syncHUD();
  }, [syncHUD]);

  const handlePause = useCallback(() => {
    const world = worldRef.current;
    if (!world || world.status !== 'PLAYING') return;
    world.status = 'PAUSED';
    world.magnet.mouseOverride = null;
    world.magnet.isPointerDown = false;
    setStatus('PAUSED');
    syncHUD();
  }, [syncHUD]);

  const handleResume = useCallback(() => {
    const world = worldRef.current;
    if (!world || world.status !== 'PAUSED') return;
    soundEngine.unlock();
    world.status = 'PLAYING';
    setStatus('PLAYING');
    syncHUD();
  }, [syncHUD]);

  const handleToggleMute = useCallback(() => {
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
  }, []);

  // Initialize Canvas, SimulationWorld, and 60 FPS requestAnimationFrame loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const getViewportSize = () => ({
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    });

    const initial = getViewportSize();
    canvas.width = Math.floor(initial.width * initial.dpr);
    canvas.height = Math.floor(initial.height * initial.dpr);
    canvas.style.width = `${initial.width}px`;
    canvas.style.height = `${initial.height}px`;

    const world = createWorld(initial.width, initial.height);
    worldRef.current = world;
    setHud(extractHUDState(world, isTouchRef.current));

    let dpr = initial.dpr;
    const handleResize = () => {
      const next = getViewportSize();
      dpr = next.dpr;
      canvas.width = Math.floor(next.width * dpr);
      canvas.height = Math.floor(next.height * dpr);
      canvas.style.width = `${next.width}px`;
      canvas.style.height = `${next.height}px`;
      resizeWorld(world, next.width, next.height);
    };

    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccumulator = 0;
    let prevStatus: GameStatus = world.status;
    let modalShownForRun = false;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      stepWorld(world, dt);
      renderWorld(ctx, world, dpr);

      if (world.status !== prevStatus) {
        prevStatus = world.status;
        if (world.status !== 'GAME_OVER') {
          modalShownForRun = false;
        }
        setStatus(world.status);
        setHud(extractHUDState(world, isTouchRef.current));
      }

      if (world.status === 'GAME_OVER' && !modalShownForRun && world.gameOverTimer >= 0.55) {
        modalShownForRun = true;
        setShowGameOverModal(true);
        setHud(extractHUDState(world, isTouchRef.current));
      }

      hudSyncAccumulator += dt;
      if (world.status === 'PLAYING' && hudSyncAccumulator >= 0.08) {
        hudSyncAccumulator = 0;
        setHud(extractHUDState(world, isTouchRef.current));
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Auto-pause when browser tab becomes inactive
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && worldRef.current?.status === 'PLAYING') {
        handlePause();
      }
    };
    const handleWindowBlur = () => {
      if (worldRef.current) {
        worldRef.current.magnet.mouseOverride = null;
        worldRef.current.magnet.isPointerDown = false;
        if (worldRef.current.status === 'PLAYING') {
          handlePause();
        }
      }
    };
    const handleWindowMouseUp = () => {
      if (worldRef.current) {
        worldRef.current.magnet.mouseOverride = null;
        worldRef.current.magnet.isPointerDown = false;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [handlePause]);

  // Keyboard controls: Spacebar switches mode, Escape/P pauses, R restarts on Game Over
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const world = worldRef.current;
      if (!world) return;

      if (e.code === 'Space') {
        if (world.status === 'PLAYING') {
          e.preventDefault();
          handleToggleMode();
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (world.status === 'PLAYING') {
          e.preventDefault();
          handlePause();
        } else if (world.status === 'PAUSED') {
          e.preventDefault();
          handleResume();
        }
      } else if (e.code === 'KeyR' && world.status === 'GAME_OVER') {
        e.preventDefault();
        handleStartGame();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePause, handleResume, handleStartGame, handleToggleMode]);

  // Canvas mouse & touch listeners (using non-passive touch listeners to prevent mobile scroll)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateTargetFromClient = (clientX: number, clientY: number) => {
      const world = worldRef.current;
      if (!world) return;
      const rect = canvas.getBoundingClientRect();
      world.magnet.targetX = Math.max(0, Math.min(world.width, clientX - rect.left));
      world.magnet.targetY = Math.max(0, Math.min(world.height, clientY - rect.top));
    };

    const handleMouseMove = (e: MouseEvent) => {
      const world = worldRef.current;
      if (!world || world.status !== 'PLAYING') return;
      isTouchRef.current = false;
      world.magnet.inputSource = 'mouse';
      updateTargetFromClient(e.clientX, e.clientY);
    };

    const handleMouseDown = (e: MouseEvent) => {
      const world = worldRef.current;
      if (!world || world.status !== 'PLAYING') return;
      soundEngine.unlock();
      isTouchRef.current = false;
      world.magnet.inputSource = 'mouse';
      updateTargetFromClient(e.clientX, e.clientY);

      const prevEffective = world.magnet.effectiveMode;
      if (e.button === 0) {
        world.magnet.mouseOverride = 'attract';
        world.magnet.isPointerDown = true;
      } else if (e.button === 2) {
        world.magnet.mouseOverride = 'repel';
        world.magnet.isPointerDown = true;
      }

      const nextEffective = getEffectiveMode(world);
      world.magnet.effectiveMode = nextEffective;
      if (nextEffective !== prevEffective) {
        world.magnet.switchPulse = 0.85;
        soundEngine.playModeSwitch(nextEffective);
      }
      syncHUD();
    };

    const handleMouseUp = () => {
      const world = worldRef.current;
      if (!world) return;
      world.magnet.mouseOverride = null;
      world.magnet.isPointerDown = false;
    };

    const handleTouchStart = (e: TouchEvent) => {
      const world = worldRef.current;
      if (!world || world.status !== 'PLAYING') return;
      e.preventDefault();
      soundEngine.unlock();
      isTouchRef.current = true;
      world.magnet.inputSource = 'touch';
      world.magnet.mouseOverride = null;

      if (activeTouchIdRef.current === null && e.changedTouches.length > 0) {
        const touch = e.changedTouches[0];
        activeTouchIdRef.current = touch.identifier;
        world.magnet.isPointerDown = true;
        updateTargetFromClient(touch.clientX, touch.clientY);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const world = worldRef.current;
      if (!world || world.status !== 'PLAYING') return;
      e.preventDefault();

      for (let i = 0; i < e.touches.length; i++) {
        const touch = e.touches[i];
        if (touch.identifier === activeTouchIdRef.current) {
          updateTargetFromClient(touch.clientX, touch.clientY);
          break;
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const world = worldRef.current;
      if (!world) return;
      if (world.status === 'PLAYING') {
        e.preventDefault();
      }

      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchIdRef.current) {
          activeTouchIdRef.current = null;
          world.magnet.isPointerDown = false;
          break;
        }
      }
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
      canvas.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [syncHUD]);

  return (
    <main
      className="relative h-full w-full overflow-hidden bg-[#040711] select-none touch-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none ${
          status === 'PLAYING' ? 'cursor-crosshair' : 'cursor-default'
        }`}
      />

      {status === 'MENU' && (
        <StartScreen
          bestScore={hud.bestScore}
          isMuted={isMuted}
          onPlay={handleStartGame}
          onToggleMute={handleToggleMute}
        />
      )}

      {(status === 'PLAYING' || status === 'PAUSED') && (
        <GameHUD
          hud={hud}
          isPaused={status === 'PAUSED'}
          isMuted={isMuted}
          onToggleMode={handleToggleMode}
          onTogglePause={status === 'PAUSED' ? handleResume : handlePause}
          onToggleMute={handleToggleMute}
          onResume={handleResume}
          onMainMenu={handleMainMenu}
        />
      )}

      {status === 'GAME_OVER' && showGameOverModal && (
        <GameOverScreen
          score={hud.score}
          bestScore={hud.bestScore}
          survivalTime={hud.elapsedTime}
          level={hud.level}
          isNewBest={hud.isNewBest}
          onRestart={handleStartGame}
          onMainMenu={handleMainMenu}
        />
      )}
    </main>
  );
}
