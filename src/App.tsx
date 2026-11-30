import { useCallback, useEffect, useRef, useState } from 'react';
import { CrossroadsModal } from './components/CrossroadsModal';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { EndingScene } from './components/EndingScene';
import {
  GameHud,
  GameplayFloatingAlerts,
  PortraitDockedTopHud,
  PortraitHandheldDeck,
} from './components/GameHud';
import { GlossaryModal } from './components/GlossaryModal';
import { HistoricalMapModal } from './components/HistoricalMapModal';
import { Modals } from './components/Modals';
import { TitleOverlay } from './components/TitleOverlay';
import { RedDragonEngine } from './game/engine';
import type { CrossroadsId, CutsceneId, DifficultyMode, HudSnapshot, StageId } from './game/types';
import { classifyViewportLayout, type ViewportLayout } from './game/viewport';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  difficulty: 'medium',
  stageId: 0,
  stageTitle: 'O Eclipse de Cantão',
  stageYears: '1839–1900',
  hp: 6,
  maxHp: 6,
  stance: 'blue',
  weapon: null,
  weaponReady: true,
  confused: false,
  lowGravity: false,
  dashReady: true,
  dashCooldownPct: 1,
  abilityReady: true,
  bluePlatformsActive: 0,
  scrollsCollected: 0,
  scrollsTotal: 3,
  totalScrollsAcrossRun: 0,
  collectedScrollIds: [],
  governanceChoices: [],
  score: 0,
  bestScore: 0,
  elapsedTime: 0,
  progressPct: 0,
  highestUnlockedStage: 0,
  completedStageIds: [],
  muted: false,
  musicVolume: 0.75,
  musicTrackTitle: 'Crônica da Manhã',
  pickupToast: null,
  activeScroll: null,
  activeCutscene: null,
  activeCrossroads: null,
  boss: null,
  lastSummary: null,
};

const VALID_CUTSCENES: CutsceneId[] = [
  'prologue',
  't12',
  't23',
  't34',
  't45',
  't56',
  't67',
  'boss_intro',
  'epilogue',
];

const VALID_CROSSROADS: CrossroadsId[] = ['c1_1927', 'c2_1961', 'c3_2002'];

function readViewportLayout(): ViewportLayout {
  if (typeof window === 'undefined') {
    return classifyViewportLayout(1280, 720, false);
  }
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return classifyViewportLayout(window.innerWidth, window.innerHeight, coarse);
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RedDragonEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [endingStartSec, setEndingStartSec] = useState(0);
  const [layout, setLayout] = useState<ViewportLayout>(() => readViewportLayout());

  const handleTouchDir = useCallback((dir: 'left' | 'right', active: boolean) => {
    engineRef.current?.setTouchDirection(dir, active);
  }, []);

  const handleTouchJump = useCallback((active: boolean) => {
    engineRef.current?.setTouchJump(active);
  }, []);

  const handleTouchAction = useCallback(
    (action: 'jump' | 'dash' | 'stance' | 'ability' | 'weapon') => {
      engineRef.current?.triggerTouchAction(action);
    },
    []
  );

  // Track responsive screen layout across resize & orientation changes
  useEffect(() => {
    const updateLayout = () => {
      setLayout(readViewportLayout());
    };
    updateLayout();
    window.addEventListener('resize', updateLayout);
    window.addEventListener('orientationchange', updateLayout);
    return () => {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('orientationchange', updateLayout);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new RedDragonEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    // Support ?autostart=1, ?stage=1..7, ?boss=1, ?difficulty=easy|medium|hard, ?cutscene=..., ?crossroads=...
    const params = new URLSearchParams(window.location.search);
    const diffParam = params.get('difficulty');
    if (diffParam === 'easy' || diffParam === 'medium' || diffParam === 'hard') {
      engine.setDifficulty(diffParam as DifficultyMode);
    }
    const cutsceneParam = params.get('cutscene') as CutsceneId | null;
    const crossroadsParam = params.get('crossroads') as CrossroadsId | null;
    const stageParam = Number(params.get('stage') || '0');
    const stageId = (stageParam >= 1 && stageParam <= 7 ? stageParam - 1 : 0) as StageId;
    const jumpToBoss = params.get('boss') === '1';

    if (params.get('ending') === '1') {
      const startSec = Number(params.get('endingT') || '0');
      setEndingStartSec(Number.isFinite(startSec) && startSec >= 0 ? startSec : 0);
      engine.openEnding();
    } else if (cutsceneParam && VALID_CUTSCENES.includes(cutsceneParam)) {
      engine.openCutscene(cutsceneParam);
    } else if (crossroadsParam && VALID_CROSSROADS.includes(crossroadsParam)) {
      const nextMap: Record<CrossroadsId, StageId> = {
        c1_1927: 2,
        c2_1961: 4,
        c3_2002: 6,
      };
      engine.openCrossroads(crossroadsParam, nextMap[crossroadsParam]);
    } else if (params.get('autostart') === '1' || params.has('stage')) {
      engine.startGame(stageId, jumpToBoss, true);
    }
    if (params.get('map') === '1') {
      setMapOpen(true);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Re-sync canvas resolution right after switching between full-bleed & handheld split-screen
  const isGameplayHudPhase =
    hud.phase !== 'title' &&
    hud.phase !== 'cutscene' &&
    hud.phase !== 'crossroads' &&
    hud.phase !== 'ending';
  const isPortraitHandheld = layout.useHandheldSplit && isGameplayHudPhase;

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      engineRef.current?.resize();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isPortraitHandheld, layout.width, layout.height, hud.boss?.active]);

  // Freeze physics cleanly while Historical Map or Archives overlay is open
  useEffect(() => {
    engineRef.current?.setOverlayPaused(mapOpen || glossaryOpen);
  }, [mapOpen, glossaryOpen]);

  // Allow Esc to close Glossary modal cleanly
  useEffect(() => {
    if (!glossaryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setGlossaryOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [glossaryOpen]);

  return (
    <main
      data-layout-mode={layout.mode}
      className={
        isPortraitHandheld
          ? 'relative w-screen h-[100dvh] overflow-hidden flex flex-col bg-[#2b170e]'
          : 'relative w-screen h-[100dvh] overflow-hidden bg-[#181526]'
      }
    >
      {/* Slot 1: Portrait Mobile Docked Top HUD (never overlaps the game sky or player) */}
      {isPortraitHandheld && (
        <PortraitDockedTopHud
          hud={hud}
          onOpenMap={() => setMapOpen(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onTogglePause={() => engineRef.current?.togglePause()}
          onRestartStage={() => engineRef.current?.restartStage()}
        />
      )}

      {/* Slot 2: Persistent Pixel-Art Canvas Viewport — stable tree position, never remounts */}
      <div
        className={
          isPortraitHandheld
            ? 'relative w-full flex-1 min-h-[240px] max-h-[395px] bg-[#181526] border-y-[3px] border-[#592914] overflow-hidden shrink-0'
            : 'fixed inset-0'
        }
      >
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          className="pixel-canvas block w-full h-full"
        />
        {isPortraitHandheld && (
          <div className="absolute inset-x-0 top-2 z-10 pointer-events-none">
            <GameplayFloatingAlerts hud={hud} />
          </div>
        )}
      </div>

      {/* Slot 3: Portrait Mobile Chronicle Progress Ribbon + Dedicated Carved-Wood Handheld Touch Deck */}
      {isPortraitHandheld && (
        <PortraitHandheldDeck
          hud={hud}
          onTouchDir={handleTouchDir}
          onTouchJump={handleTouchJump}
          onTouchAction={handleTouchAction}
        />
      )}

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleOverlay
          layoutMode={layout.mode}
          difficulty={hud.difficulty}
          bestScore={hud.bestScore}
          highestUnlockedStage={hud.highestUnlockedStage}
          completedStageIds={hud.completedStageIds}
          totalScrollsCollected={hud.totalScrollsAcrossRun}
          muted={hud.muted}
          musicVolume={hud.musicVolume}
          onChangeDifficulty={(mode) => engineRef.current?.setDifficulty(mode)}
          onStart={(stageId) => engineRef.current?.startGame(stageId, false, false)}
          onOpenMap={() => setMapOpen(true)}
          onOpenGlossary={() => setGlossaryOpen(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onChangeMusicVolume={(vol) => engineRef.current?.setMusicVolume(vol)}
        />
      )}

      {/* Desktop & Mobile Landscape Full-Bleed HUD + Floating Touch Controls */}
      {!isPortraitHandheld && isGameplayHudPhase && (
        <GameHud
          hud={hud}
          layoutMode={layout.mode}
          showTouchControls={layout.showTouchControls}
          onOpenMap={() => setMapOpen(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onChangeMusicVolume={(vol) => engineRef.current?.setMusicVolume(vol)}
          onTogglePause={() => engineRef.current?.togglePause()}
          onRestartStage={() => engineRef.current?.restartStage()}
          onTouchDir={handleTouchDir}
          onTouchJump={handleTouchJump}
          onTouchAction={handleTouchAction}
        />
      )}

      {hud.phase === 'cutscene' && hud.activeCutscene && (
        <CutsceneOverlay
          cutscene={hud.activeCutscene}
          onComplete={() => engineRef.current?.completeCutscene()}
          onAdvanceBlip={(pitch) => engineRef.current?.playDialogueBlip(pitch)}
        />
      )}

      {hud.phase === 'crossroads' && hud.activeCrossroads && (
        <CrossroadsModal
          crossroads={hud.activeCrossroads}
          onSelect={(choiceId) => engineRef.current?.selectCrossroadsChoice(choiceId)}
        />
      )}

      {hud.phase === 'ending' && (
        <EndingScene
          summary={hud.lastSummary}
          initialElapsedSec={endingStartSec}
          onComplete={() => {
            setEndingStartSec(0);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      <Modals
        hud={hud}
        onDismissScroll={() => engineRef.current?.dismissScroll()}
        onResume={() => engineRef.current?.togglePause()}
        onRestartStage={() => engineRef.current?.restartStage()}
        onNextStage={() => engineRef.current?.nextStage()}
        onOpenMap={() => setMapOpen(true)}
        onOpenGlossary={() => setGlossaryOpen(true)}
        onChangeDifficulty={(mode) => engineRef.current?.setDifficulty(mode)}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onChangeMusicVolume={(vol) => engineRef.current?.setMusicVolume(vol)}
        onReturnTitle={() => engineRef.current?.returnToTitle()}
      />

      {mapOpen && (
        <HistoricalMapModal
          currentStageId={hud.stageId}
          highestUnlockedStage={hud.highestUnlockedStage}
          completedStageIds={hud.completedStageIds}
          collectedScrollIds={hud.collectedScrollIds}
          isPlaying={hud.phase === 'playing' || hud.phase === 'paused'}
          onPlayStage={(stageId) => {
            setMapOpen(false);
            engineRef.current?.replayStage(stageId);
          }}
          onClose={() => setMapOpen(false)}
        />
      )}

      {glossaryOpen && (
        <GlossaryModal
          collectedScrollIds={hud.collectedScrollIds}
          onClose={() => setGlossaryOpen(false)}
        />
      )}
    </main>
  );
}
