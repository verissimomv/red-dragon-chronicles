import { useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { getDifficultyProfile } from '../game/rules';
import type { HudSnapshot } from '../game/types';
import type { ScreenLayoutMode } from '../game/viewport';

interface TouchHandlers {
  onTouchDir: (dir: 'left' | 'right', active: boolean) => void;
  onTouchJump: (active: boolean) => void;
  onTouchAction: (action: 'jump' | 'dash' | 'stance' | 'ability' | 'weapon') => void;
}

interface GameHudProps extends TouchHandlers {
  hud: HudSnapshot;
  layoutMode: ScreenLayoutMode;
  showTouchControls: boolean;
  onOpenMap: () => void;
  onToggleMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onTogglePause: () => void;
  onRestartStage: () => void;
}

interface PortraitDockedTopHudProps {
  hud: HudSnapshot;
  onOpenMap: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestartStage: () => void;
}

interface PortraitHandheldDeckProps extends TouchHandlers {
  hud: HudSnapshot;
}

const ROMAN_ACTS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

function PixelHeartIcon({ filled, className }: { filled: boolean; className: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="1" width="3" height="2" fill="#380c1c" />
      <rect x="7" y="1" width="3" height="2" fill="#380c1c" />
      <rect x="1" y="2" width="10" height="4" fill="#380c1c" />
      <rect x="2" y="6" width="8" height="2" fill="#380c1c" />
      <rect x="4" y="8" width="4" height="2" fill="#380c1c" />
      <rect x="5" y="10" width="2" height="1" fill="#380c1c" />
      <rect x="2" y="2" width="3" height="3" fill={filled ? '#ff2a55' : '#dfd2b5'} />
      <rect x="7" y="2" width="3" height="3" fill={filled ? '#ff2a55' : '#dfd2b5'} />
      <rect x="2" y="4" width="8" height="2" fill={filled ? '#f01e4a' : '#dfd2b5'} />
      <rect x="3" y="6" width="6" height="2" fill={filled ? '#b81139' : '#bfb091'} />
      <rect x="5" y="8" width="2" height="2" fill={filled ? '#8a0a29' : '#bfb091'} />
      {filled && (
        <>
          <rect x="3" y="2" width="2" height="1" fill="#ff9eb5" />
          <rect x="3" y="3" width="1" height="1" fill="#ffffff" />
        </>
      )}
    </svg>
  );
}

function StanceGlyph({ isBlue, className }: { isBlue: boolean; className: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" fill="#1c1430" />
      <rect x="2" y="2" width="12" height="12" fill={isBlue ? '#1c96db' : '#db3530'} />
      <rect x="2" y="2" width="12" height="2" fill={isBlue ? '#78e0ff' : '#ff8570'} />
      {isBlue ? (
        <>
          <rect x="4" y="9" width="8" height="3" fill="#e6fbff" />
          <rect x="5" y="5" width="6" height="2" fill="#9ef0ff" />
        </>
      ) : (
        <>
          <rect x="7" y="3" width="3" height="4" fill="#fff099" />
          <rect x="5" y="7" width="6" height="2" fill="#fff099" />
          <rect x="6" y="9" width="3" height="4" fill="#fff099" />
        </>
      )}
    </svg>
  );
}

function UtilityButtons({
  muted,
  compact,
  onOpenMap,
  onToggleMute,
  onTogglePause,
  onRestartStage,
}: {
  muted: boolean;
  compact: boolean;
  onOpenMap: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestartStage: () => void;
}) {
  const btnSize = compact ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9';
  const iconSize = compact ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <div className="flex flex-row gap-1 sm:gap-1.5 pointer-events-auto shrink-0">
      <button
        type="button"
        tabIndex={-1}
        data-testid="hud-open-map"
        aria-label="Abrir mapa histórico"
        title="Mapa Histórico"
        onClick={(e) => {
          e.currentTarget.blur();
          onOpenMap();
        }}
        className={`sv-btn-wood ${btnSize} flex items-center justify-center cursor-pointer`}
      >
        <svg viewBox="0 0 16 16" className={iconSize} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="3" width="4" height="10" fill="#6b3416" />
          <rect x="6" y="2" width="4" height="10" fill="#8c481e" />
          <rect x="11" y="3" width="4" height="10" fill="#6b3416" />
          <rect x="2" y="4" width="2" height="8" fill="#f7e7c1" />
          <rect x="7" y="3" width="2" height="8" fill="#ffe596" />
          <rect x="12" y="4" width="2" height="8" fill="#f7e7c1" />
          <rect x="3" y="8" width="2" height="2" fill="#1b7a4f" />
          <rect x="7" y="6" width="2" height="2" fill="#c83226" />
        </svg>
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
        title="Áudio [M]"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleMute();
        }}
        className={`sv-btn-wood ${btnSize} flex items-center justify-center cursor-pointer`}
      >
        <svg viewBox="0 0 16 16" className={iconSize} shapeRendering="crispEdges" fill="currentColor">
          <rect x="2" y="6" width="3" height="4" />
          <rect x="5" y="4" width="2" height="8" />
          <rect x="7" y="2" width="2" height="12" />
          {muted ? (
            <rect x="11" y="6" width="4" height="4" fill="#b91c1c" />
          ) : (
            <rect x="11" y="5" width="2" height="6" />
          )}
        </svg>
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label="Pausar jogo"
        title="Pausar [Esc / P]"
        onClick={(e) => {
          e.currentTarget.blur();
          onTogglePause();
        }}
        className={`sv-btn-wood ${btnSize} flex items-center justify-center cursor-pointer`}
      >
        <svg viewBox="0 0 16 16" className={iconSize} shapeRendering="crispEdges" fill="currentColor">
          <rect x="4" y="3" width="3" height="10" />
          <rect x="9" y="3" width="3" height="10" />
        </svg>
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label="Reiniciar fase"
        title="Reiniciar Fase [R]"
        onClick={(e) => {
          e.currentTarget.blur();
          onRestartStage();
        }}
        className={`sv-btn-wood ${btnSize} flex items-center justify-center cursor-pointer`}
      >
        <svg viewBox="0 0 16 16" className={iconSize} shapeRendering="crispEdges" fill="currentColor">
          <rect x="4" y="3" width="8" height="2" />
          <rect x="10" y="5" width="2" height="6" />
          <rect x="4" y="11" width="8" height="2" />
          <rect x="4" y="5" width="2" height="4" />
          <rect x="2" y="6" width="6" height="2" />
        </svg>
      </button>
    </div>
  );
}

/**
 * Reusable dual-thumb multi-touch gamepad supporting simultaneous holds
 * (e.g., Left/Right with thumb 1 + Jump/Dash/Power/Weapon/Stance with thumb 2).
 */
function MultiTouchGamepad({
  hud,
  variant,
  onTouchDir,
  onTouchJump,
  onTouchAction,
}: {
  hud: HudSnapshot;
  variant: 'handheld-deck' | 'landscape-overlay';
} & TouchHandlers) {
  const isBlue = hud.stance === 'blue';
  const isDeck = variant === 'handheld-deck';

  const leftPointersRef = useRef<Set<number>>(new Set());
  const rightPointersRef = useRef<Set<number>>(new Set());
  const jumpPointersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    return () => {
      leftPointersRef.current.clear();
      rightPointersRef.current.clear();
      jumpPointersRef.current.clear();
      onTouchDir('left', false);
      onTouchDir('right', false);
      onTouchJump(false);
    };
  }, [onTouchDir, onTouchJump]);

  const handleDirDown = (dir: 'left' | 'right') => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without capture
    }
    const set = dir === 'left' ? leftPointersRef.current : rightPointersRef.current;
    set.add(e.pointerId);
    onTouchDir(dir, true);
  };

  const handleDirUp = (dir: 'left' | 'right') => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const set = dir === 'left' ? leftPointersRef.current : rightPointersRef.current;
    set.delete(e.pointerId);
    if (set.size === 0) {
      onTouchDir(dir, false);
    }
  };

  const handleJumpDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    jumpPointersRef.current.add(e.pointerId);
    onTouchJump(true);
  };

  const handleJumpUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    jumpPointersRef.current.delete(e.pointerId);
    if (jumpPointersRef.current.size === 0) {
      onTouchJump(false);
    }
  };

  const handleInstantActionDown =
    (action: 'dash' | 'stance' | 'ability' | 'weapon') =>
    (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onTouchAction(action);
    };

  return (
    <div
      data-testid="mobile-gamepad"
      className={
        isDeck
          ? 'w-full max-w-[440px] mx-auto flex items-end justify-between gap-2 touch-none select-none'
          : 'w-full flex items-end justify-between gap-2 pointer-events-auto touch-none select-none opacity-90'
      }
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Left Thumb Cluster: L-Shoulder Stance Switch + Large Directional Pad */}
      <div className={`flex flex-col items-start ${isDeck ? 'gap-3' : 'gap-1.5'} touch-none`}>
        <button
          type="button"
          aria-label="Alternar postura"
          onPointerDown={handleInstantActionDown('stance')}
          className={`${
            isDeck ? 'px-3 h-10 text-xs' : 'px-2.5 h-8 text-[10px]'
          } border-2 border-[#3b1f10] shadow-[0_3px_0_#1e0e08] inline-flex items-center gap-1.5 font-display font-bold text-white touch-none select-none active:translate-y-0.5 ${
            isBlue ? 'bg-[#1c86b5]' : 'bg-[#c83226]'
          }`}
        >
          <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 shrink-0" shapeRendering="crispEdges" aria-hidden="true">
            {isBlue ? (
              <>
                <rect x="2" y="6" width="8" height="3" fill="#e0f7ff" />
                <rect x="3" y="3" width="6" height="2" fill="#8ce8ff" />
              </>
            ) : (
              <>
                <rect x="5" y="1" width="3" height="4" fill="#ffe885" />
                <rect x="3" y="5" width="6" height="2" fill="#ffe885" />
                <rect x="4" y="7" width="3" height="4" fill="#ffe885" />
              </>
            )}
          </svg>
          <span>E · {isBlue ? 'Jade' : 'Carmim'}</span>
        </button>

        <div className={`flex items-center ${isDeck ? 'gap-3' : 'gap-2'} touch-none`}>
          <button
            type="button"
            aria-label="Mover esquerda"
            onPointerDown={handleDirDown('left')}
            onPointerUp={handleDirUp('left')}
            onPointerCancel={handleDirUp('left')}
            className={`sv-btn-wood ${
              isDeck ? 'w-[62px] h-[62px] text-2xl' : 'w-12 h-12 text-lg'
            } flex items-center justify-center font-bold touch-none select-none active:scale-95`}
          >
            ◀
          </button>
          <button
            type="button"
            aria-label="Mover direita"
            onPointerDown={handleDirDown('right')}
            onPointerUp={handleDirUp('right')}
            onPointerCancel={handleDirUp('right')}
            className={`sv-btn-wood ${
              isDeck ? 'w-[62px] h-[62px] text-2xl' : 'w-12 h-12 text-lg'
            } flex items-center justify-center font-bold touch-none select-none active:scale-95`}
          >
            ▶
          </button>
        </div>
      </div>

      {/* Right Thumb Cluster: 2-Tier Ergonomic Action Arc (Poder/Arma above Dash/Pulo) */}
      <div className={`flex flex-col items-end ${isDeck ? 'gap-3' : 'gap-1.5'} touch-none`}>
        {/* Upper Action Tier: Stance Power [F] + Era Weapon [X] */}
        <div className={`flex items-center ${isDeck ? 'gap-2.5 pr-1' : 'gap-1.5 pr-0.5'} touch-none`}>
          <button
            type="button"
            aria-label="Usar postura"
            onPointerDown={handleInstantActionDown('ability')}
            className={`${
              isDeck ? 'min-w-[74px] h-11 px-2.5' : 'min-w-[60px] h-9 px-2'
            } border-2 border-[#3b1f10] shadow-[0_3px_0_#1e0e08] flex flex-col items-center justify-center leading-none text-white touch-none select-none active:translate-y-0.5 ${
              isBlue ? 'bg-[#19729c]' : 'bg-[#a8261c]'
            }`}
          >
            <span className={`${isDeck ? 'text-[11px]' : 'text-[10px]'} font-display font-bold`}>
              {isBlue ? 'Plataf.' : 'Quebra'}
            </span>
            <span className="text-[9px] opacity-90 mt-0.5 font-mono-num">
              {isBlue ? `${hud.bluePlatformsActive}/2 [F]` : '[F]'}
            </span>
          </button>

          <button
            type="button"
            aria-label="Usar arma histórica"
            onPointerDown={handleInstantActionDown('weapon')}
            className={`sv-btn-wood ${
              isDeck ? 'min-w-[74px] max-w-[92px] h-11 px-2' : 'min-w-[60px] max-w-[78px] h-9 px-1.5'
            } flex flex-col items-center justify-center leading-none touch-none select-none active:scale-95`}
          >
            <span className={`${isDeck ? 'text-[11px]' : 'text-[10px]'} font-display font-bold truncate max-w-[78px]`}>
              {hud.weapon ? hud.weapon.shortName : 'Arma'}
            </span>
            <span className="text-[9px] text-[#7c1d16] mt-0.5 font-mono-num">[X]</span>
          </button>
        </div>

        {/* Lower Primary Tier: Dash (with live cooldown bar) + Large Primary Jump Button */}
        <div className={`flex items-end ${isDeck ? 'gap-3' : 'gap-2'} touch-none`}>
          <button
            type="button"
            aria-label="Dash"
            onPointerDown={handleInstantActionDown('dash')}
            className={`sv-btn-wood ${
              isDeck ? 'w-[60px] h-[56px]' : 'w-12 h-11'
            } flex flex-col items-center justify-center leading-none touch-none select-none active:scale-95 px-1.5`}
          >
            <span className={`${isDeck ? 'text-base' : 'text-sm'} font-bold text-[#8c231c]`}>»</span>
            <span className="text-[10px] font-display font-bold mt-0.5">Dash</span>
            <div className="w-full h-1.5 bg-[#9e7c50] border border-[#4a210f] mt-1 overflow-hidden">
              <div
                className="h-full origin-left transition-transform duration-75"
                style={{
                  transform: `scaleX(${hud.dashCooldownPct})`,
                  backgroundColor: hud.dashReady ? '#d93829' : '#6e5a42',
                }}
              />
            </div>
          </button>

          <button
            type="button"
            aria-label="Pular"
            onPointerDown={handleJumpDown}
            onPointerUp={handleJumpUp}
            onPointerCancel={handleJumpUp}
            className={`sv-btn-primary ${
              isDeck ? 'w-[70px] h-[70px]' : 'w-14 h-14'
            } flex flex-col items-center justify-center leading-none touch-none select-none active:scale-95`}
          >
            <span className={`${isDeck ? 'text-lg' : 'text-base'} font-bold leading-none`}>▲</span>
            <span className={`${isDeck ? 'text-xs' : 'text-[10px]'} font-display font-bold mt-1`}>Pulo</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Portrait Mobile Zone 1: Docked Top Carved-Wood Status Bar (sits cleanly ABOVE the game viewport).
 */
export function PortraitDockedTopHud({
  hud,
  onOpenMap,
  onToggleMute,
  onTogglePause,
  onRestartStage,
}: PortraitDockedTopHudProps) {
  const isBlue = hud.stance === 'blue';
  const actRoman = ROMAN_ACTS[hud.stageId] ?? String(hud.stageId + 1);
  const diffProfile = getDifficultyProfile(hud.difficulty);
  const compactHearts = hud.maxHp > 6;

  return (
    <header
      className="shrink-0 bg-[#3a1f12] border-b-2 border-[#592914] px-2 pb-1.5 select-none z-20"
      style={{ paddingTop: 'max(0.4rem, env(safe-area-inset-top))' }}
    >
      {/* Row 1: Hearts + Act/Scrolls/Score + Utility Buttons */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="sv-wood-box px-2 py-1 flex items-center gap-1.5 min-w-0">
          <div
            className={compactHearts ? 'grid grid-cols-5 gap-0.5' : 'flex items-center gap-0.5'}
            aria-label={`Vida ${hud.hp} de ${hud.maxHp}`}
          >
            {Array.from({ length: hud.maxHp }, (_, idx) => (
              <PixelHeartIcon
                key={idx}
                filled={idx < hud.hp}
                className={compactHearts ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
              />
            ))}
          </div>
          <span className="text-[11px] font-mono-num font-bold text-[#3b1f10] shrink-0">
            {hud.hp}/{hud.maxHp}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="sv-wood-box px-2 py-1 text-right leading-none">
            <div className="text-[10px] font-mono-num font-bold text-[#9c3222] whitespace-nowrap">
              Ato {actRoman} · {diffProfile.label}
            </div>
            <div className="mt-1 flex items-center justify-end gap-1 text-[10px] font-mono-num">
              <svg viewBox="0 0 12 12" className="w-3 h-3 shrink-0" shapeRendering="crispEdges" aria-hidden="true">
                <rect x="2" y="2" width="8" height="8" fill="#fff4d1" />
                <rect x="1" y="1" width="10" height="2" fill="#c83226" />
                <rect x="1" y="9" width="10" height="2" fill="#c83226" />
                <rect x="2" y="5" width="8" height="2" fill="#d98a2b" />
              </svg>
              <span className="text-[#7c1d16] font-bold" aria-label={`Pergaminhos ${hud.scrollsCollected} de ${hud.scrollsTotal}`}>
                {hud.scrollsCollected}/{hud.scrollsTotal}
              </span>
              <span className="text-[#9e7442]">·</span>
              <span className="text-[#3b1f10] font-bold">{hud.score}</span>
            </div>
          </div>

          <UtilityButtons
            muted={hud.muted}
            compact={true}
            onOpenMap={onOpenMap}
            onToggleMute={onToggleMute}
            onTogglePause={onTogglePause}
            onRestartStage={onRestartStage}
          />
        </div>
      </div>

      {/* Row 2: Active Stance + Era Weapon OR Boss Health Bar */}
      {hud.boss && hud.boss.active ? (
        <div className="mt-1.5 sv-wood-dark px-2.5 py-1.5">
          <div className="flex items-baseline justify-between gap-2 text-[11px]">
            <span className="font-display font-bold text-[#ffe596] truncate">{hud.boss.name}</span>
            <span className="font-mono-num text-[#fca5a5] whitespace-nowrap">
              Fase {hud.boss.phase}/3 · {Math.round(hud.boss.hp)}/{hud.boss.maxHp}
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#24110b] border border-[#a45b2a] mt-1 overflow-hidden">
            <div
              className="h-full origin-left transition-transform duration-100"
              style={{
                transform: `scaleX(${Math.max(0, hud.boss.hp / hud.boss.maxHp)})`,
                backgroundColor: hud.boss.shieldActive ? '#ffd859' : '#e03e2d',
              }}
            />
          </div>
          {hud.boss.shieldActive && (
            <div className="text-[10px] text-[#ffe596] font-semibold mt-0.5 truncate">
              Escudo Ativo · Use Carmim [E] + Quebra [F] ou Dash
            </div>
          )}
        </div>
      ) : (
        <div className="mt-1.5 flex items-center justify-between gap-2 px-2 py-1 bg-[#26140c] border border-[#6b361a] text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <StanceGlyph isBlue={isBlue} className="w-4 h-4 shrink-0" />
            <span className={`font-bold truncate ${isBlue ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'}`}>
              {isBlue ? `Ordem Jade (${hud.bluePlatformsActive}/2)` : 'Ruptura Carmim'}
            </span>
          </div>
          <div className="text-[#f7e7c1] font-mono-num text-[10px] truncate">
            Arma: <strong className="text-[#ffd859]">{hud.weapon ? hud.weapon.shortName : 'Nenhuma'}</strong>
          </div>
        </div>
      )}
    </header>
  );
}

/**
 * Portrait Mobile Zone 3: Slim Chronicle Progress Ribbon + Dedicated Carved-Wood Handheld Touch Deck.
 */
export function PortraitHandheldDeck({
  hud,
  onTouchDir,
  onTouchJump,
  onTouchAction,
}: PortraitHandheldDeckProps) {
  const actRoman = ROMAN_ACTS[hud.stageId] ?? String(hud.stageId + 1);
  const pct = Math.max(0, Math.min(100, Math.round(hud.progressPct)));

  return (
    <section
      aria-label="Controles móveis"
      className="flex-1 min-h-[196px] sv-handheld-deck flex flex-col justify-between select-none z-20"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      {/* Slim Chronicle Progress Ribbon right under the framed screen */}
      <div className="px-3 py-1.5 bg-[#24120a] border-b border-[#592914] flex items-center justify-between gap-3 shrink-0">
        <div className="text-[11px] font-bold text-[#f6e4bc] truncate">
          <span className="text-[#ffd859] font-mono-num">Ato {actRoman}</span> · {hud.stageTitle}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="w-16 h-2 bg-[#160b06] border border-[#8c481e] overflow-hidden">
            <div
              className="h-full bg-[#e09f3e] origin-left transition-transform duration-150"
              style={{ transform: `scaleX(${pct / 100})` }}
            />
          </div>
          <span className="text-[10px] font-mono-num font-bold text-[#e6c78c] w-7 text-right">{pct}%</span>
        </div>
      </div>

      {/* Ergonomic Handheld Control Deck centered cleanly in the thumb zone */}
      <div className="flex-1 flex items-center px-3.5 py-2.5">
        <MultiTouchGamepad
          hud={hud}
          variant="handheld-deck"
          onTouchDir={onTouchDir}
          onTouchJump={onTouchJump}
          onTouchAction={onTouchAction}
        />
      </div>
    </section>
  );
}

/**
 * Floating Debuff Alerts & Pickup Toasts (used inside the framed Portrait screen AND Desktop/Landscape HUD).
 */
export function GameplayFloatingAlerts({ hud }: { hud: HudSnapshot }) {
  if (!hud.confused && !hud.lowGravity && !hud.pickupToast) return null;

  return (
    <div className="pointer-events-none flex flex-col items-center gap-1.5 px-2">
      {(hud.confused || hud.lowGravity) && (
        <div className="flex flex-wrap justify-center items-center gap-1.5">
          {hud.confused && (
            <div className="px-2.5 py-1 bg-[#4c1d95] border-2 border-[#d8b4fe] text-[10px] sm:text-[11px] font-display font-bold text-[#faf5ff]">
              ÓPIO: CONTROLES INVERTIDOS (USE ARMA [X])
            </div>
          )}
          {hud.lowGravity && (
            <div className="px-2.5 py-1 bg-[#701a75] border-2 border-[#f5d0fe] text-[10px] sm:text-[11px] font-display font-bold text-[#fdf4ff]">
              MONÓLITO: GRAVIDADE DISTORCIDA
            </div>
          )}
        </div>
      )}

      {hud.pickupToast && (
        <div className="max-w-md sv-wood-box px-3 py-1.5 sm:px-4 sm:py-2 text-center">
          <div className="font-display text-[11px] sm:text-sm font-bold text-[#7c1d16]">
            {hud.pickupToast.title}
          </div>
          <div className="text-[11px] sm:text-xs font-medium text-[#3b1f10] mt-0.5">
            {hud.pickupToast.subtitle}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Full-bleed Overlay HUD for Desktop and Mobile Landscape (widescreen).
 * On Mobile Landscape, shrinks top HUD to a razor-slim single row and keeps floating multi-touch controls visible!
 */
export function GameHud({
  hud,
  layoutMode,
  showTouchControls,
  onOpenMap,
  onToggleMute,
  onChangeMusicVolume,
  onTogglePause,
  onRestartStage,
  onTouchDir,
  onTouchJump,
  onTouchAction,
}: GameHudProps) {
  const isBlue = hud.stance === 'blue';
  const actRoman = ROMAN_ACTS[hud.stageId] ?? String(hud.stageId + 1);
  const diffProfile = getDifficultyProfile(hud.difficulty);
  const isLandscapeMobile = layoutMode === 'mobile-landscape';
  const compactHearts = hud.maxHp > 6;

  return (
    <div
      className={`fixed inset-0 z-10 pointer-events-none flex flex-col justify-between select-none ${
        isLandscapeMobile ? 'p-1.5' : 'p-2 sm:p-4'
      }`}
      style={{
        paddingLeft: isLandscapeMobile ? 'max(0.5rem, env(safe-area-inset-left))' : undefined,
        paddingRight: isLandscapeMobile ? 'max(0.5rem, env(safe-area-inset-right))' : undefined,
        paddingBottom: isLandscapeMobile ? 'max(0.4rem, env(safe-area-inset-bottom))' : undefined,
      }}
    >
      {/* Top Perimeter Bar */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          {/* Top-Left Cluster */}
          {isLandscapeMobile ? (
            /* Razor-slim single-row HUD for Landscape Mobile (~40px tall -> >=88% clear sky/playfield) */
            <div className="sv-wood-box px-2 py-1 flex items-center gap-2 min-w-0 shrink">
              <div className="flex items-center gap-1">
                <div
                  className={compactHearts ? 'grid grid-cols-5 gap-0.5' : 'flex items-center gap-0.5'}
                  aria-label={`Vida ${hud.hp} de ${hud.maxHp}`}
                >
                  {Array.from({ length: hud.maxHp }, (_, idx) => (
                    <PixelHeartIcon
                      key={idx}
                      filled={idx < hud.hp}
                      className={compactHearts ? 'w-2.5 h-2.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
                    />
                  ))}
                </div>
                <span className="text-[10px] font-mono-num font-bold text-[#3b1f10]">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              <div className="pl-2 border-l-2 border-[#c99e63] flex items-center gap-1.5">
                <StanceGlyph isBlue={isBlue} className="w-3.5 h-3.5 shrink-0" />
                <span className={`text-[10px] font-bold whitespace-nowrap ${isBlue ? 'text-[#0e5a82]' : 'text-[#a8201a]'}`}>
                  {isBlue ? 'Jade' : 'Carmim'}
                </span>
              </div>

              {hud.weapon && (
                <div className="pl-2 border-l-2 border-[#c99e63] text-[10px] font-bold text-[#7c1d16] truncate max-w-[90px]">
                  {hud.weapon.shortName}
                </div>
              )}
            </div>
          ) : (
            /* Classic Desktop Stardew HUD Cluster */
            <div className="sv-wood-box px-3.5 py-2.5 min-w-0 shrink">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-display font-bold text-[#6e3518]">VIDA</span>
                <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`Vida ${hud.hp} de ${hud.maxHp}`}>
                  {Array.from({ length: hud.maxHp }, (_, idx) => (
                    <PixelHeartIcon
                      key={idx}
                      filled={idx < hud.hp}
                      className={compactHearts ? 'w-4 h-4 shrink-0' : 'w-5 h-5 shrink-0'}
                    />
                  ))}
                </div>
                <span className="text-xs font-mono-num font-bold text-[#3b1f10] ml-0.5">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              <div className="mt-2 pt-2 border-t-2 border-[#c99e63] flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <StanceGlyph isBlue={isBlue} className="w-5 h-5 shrink-0" />
                  <div className="leading-tight">
                    <div className={`text-xs font-bold whitespace-nowrap ${isBlue ? 'text-[#0e5a82]' : 'text-[#a8201a]'}`}>
                      [E] {isBlue ? 'Ordem Jade (Azul)' : 'Ruptura Carmim (Verm.)'}
                    </div>
                    <div className="text-[11px] font-medium text-[#5e381d]">
                      {isBlue
                        ? `[F] Plataforma (${hud.bluePlatformsActive}/2)`
                        : '[F / Shift] Romper Bloqueios'}
                    </div>
                  </div>
                </div>

                <div className="pl-2.5 border-l-2 border-[#c99e63]">
                  <div className="text-[10px] font-display font-bold text-[#6e3518]">DASH</div>
                  <div className="w-14 h-2.5 bg-[#cdb07e] border-2 border-[#592914] mt-0.5 overflow-hidden">
                    <div
                      className="h-full origin-left transition-transform duration-75"
                      style={{
                        transform: `scaleX(${hud.dashCooldownPct})`,
                        backgroundColor: hud.dashReady ? '#d98a2b' : '#8c765a',
                      }}
                    />
                  </div>
                </div>

                <div className="pl-2.5 border-l-2 border-[#c99e63]">
                  <div className="text-[10px] font-display font-bold text-[#6e3518]">ARMA [X]</div>
                  <div
                    className="text-[11px] font-bold truncate max-w-[122px]"
                    style={{ color: hud.weapon ? '#7c1d16' : '#8a7254' }}
                  >
                    {hud.weapon ? hud.weapon.shortName : 'Procure na fase'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Center Boss Health Bar */}
          {hud.boss && hud.boss.active && (
            <div
              className={`flex-1 sv-wood-dark ${
                isLandscapeMobile ? 'max-w-[260px] px-2.5 py-1' : 'max-w-md px-4 py-2.5'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className={`font-display font-bold text-[#ffe596] truncate ${isLandscapeMobile ? 'text-[10px]' : 'text-sm'}`}>
                  {hud.boss.name}
                </span>
                <span className={`font-mono-num text-[#fca5a5] whitespace-nowrap ${isLandscapeMobile ? 'text-[10px]' : 'text-[11px]'}`}>
                  {Math.round(hud.boss.hp)}/{hud.boss.maxHp}
                </span>
              </div>
              <div className={`w-full bg-[#24110b] border border-[#a45b2a] overflow-hidden ${isLandscapeMobile ? 'h-2 mt-1' : 'h-3.5 border-2 mt-1.5'}`}>
                <div
                  className="h-full origin-left transition-transform duration-100"
                  style={{
                    transform: `scaleX(${Math.max(0, hud.boss.hp / hud.boss.maxHp)})`,
                    backgroundColor: hud.boss.shieldActive ? '#ffd859' : '#e03e2d',
                  }}
                />
              </div>
              {hud.boss.shieldActive && !isLandscapeMobile && (
                <div className="text-[11px] text-[#ffe596] font-semibold mt-1">
                  Escudo Ativo · Use Ruptura Carmim [E] + [F] ou [Shift]
                </div>
              )}
            </div>
          )}

          {/* Top-Right Cluster: Act Era, Scrolls, Score & Utility Buttons */}
          <div className="flex items-start gap-1.5 sm:gap-2 shrink-0">
            {isLandscapeMobile ? (
              <div className="sv-wood-box px-2 py-1 text-right leading-tight">
                <div className="text-[10px] font-mono-num font-bold text-[#9c3222] whitespace-nowrap">
                  Ato {actRoman} · {diffProfile.label}
                </div>
                <div className="flex items-center justify-end gap-1.5 text-[10px] font-mono-num">
                  <span className="text-[#7c1d16] font-bold" aria-label={`Pergaminhos ${hud.scrollsCollected} de ${hud.scrollsTotal}`}>
                    {hud.scrollsCollected}/{hud.scrollsTotal}
                  </span>
                  <span className="text-[#9e7442]">·</span>
                  <span className="text-[#3b1f10] font-bold">{hud.score}</span>
                </div>
              </div>
            ) : (
              <div className="sv-wood-box px-3.5 py-2 text-right">
                <div className="text-[11px] font-mono-num text-[#9c3222] font-bold whitespace-nowrap">
                  Ato {actRoman} · {hud.stageYears}
                  <span className="text-[#6e3518]"> · {diffProfile.label}</span>
                </div>
                <div className="text-xs font-bold text-[#3b1f10] truncate max-w-[195px]">
                  {hud.stageTitle}
                </div>
                <div className="mt-1 flex items-center justify-end gap-2.5 text-xs font-mono-num">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`Pergaminhos ${hud.scrollsCollected} de ${hud.scrollsTotal}`}
                  >
                    {Array.from({ length: hud.scrollsTotal }, (_, i) => {
                      const got = i < hud.scrollsCollected;
                      return (
                        <svg
                          key={i}
                          viewBox="0 0 12 12"
                          className="w-4 h-4"
                          shapeRendering="crispEdges"
                          aria-hidden="true"
                        >
                          <rect x="2" y="2" width="8" height="8" fill={got ? '#fff4d1' : '#cbb489'} />
                          <rect x="1" y="1" width="10" height="2" fill={got ? '#c83226' : '#856e4d'} />
                          <rect x="1" y="9" width="10" height="2" fill={got ? '#c83226' : '#856e4d'} />
                          <rect x="2" y="5" width="8" height="2" fill={got ? '#d98a2b' : '#9c8662'} />
                        </svg>
                      );
                    })}
                    <span className="text-[#7c1d16] font-bold ml-0.5">
                      {hud.scrollsCollected}/{hud.scrollsTotal}
                    </span>
                  </div>
                  <span className="text-[#9e7442]" aria-hidden="true">·</span>
                  <span className="text-[#3b1f10] font-bold">{hud.score}</span>
                </div>
              </div>
            )}

            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <UtilityButtons
                muted={hud.muted}
                compact={isLandscapeMobile}
                onOpenMap={onOpenMap}
                onToggleMute={onToggleMute}
                onTogglePause={onTogglePause}
                onRestartStage={onRestartStage}
              />

              {!isLandscapeMobile && (
                <div
                  className="sv-wood-box px-2 py-1 flex items-center gap-1.5 pointer-events-auto w-full justify-between"
                  title={`Trilha atual: ${hud.musicTrackTitle}`}
                >
                  <svg
                    viewBox="0 0 12 12"
                    className="w-3 h-3 shrink-0"
                    shapeRendering="crispEdges"
                    aria-hidden="true"
                  >
                    <rect x="4" y="2" width="6" height="2" fill={hud.muted ? '#8a7254' : '#8c231c'} />
                    <rect x="4" y="4" width="2" height="5" fill={hud.muted ? '#8a7254' : '#8c231c'} />
                    <rect x="8" y="4" width="2" height="4" fill={hud.muted ? '#8a7254' : '#8c231c'} />
                    <rect x="2" y="8" width="4" height="2" fill={hud.muted ? '#8a7254' : '#8c231c'} />
                    <rect x="6" y="7" width="4" height="2" fill={hud.muted ? '#8a7254' : '#8c231c'} />
                  </svg>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    tabIndex={-1}
                    data-testid="hud-music-volume"
                    aria-label="Volume da música"
                    value={hud.muted ? 0 : Math.round(hud.musicVolume * 100)}
                    onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                    onMouseUp={(e) => e.currentTarget.blur()}
                    onTouchEnd={(e) => e.currentTarget.blur()}
                    className="w-[82px] h-1.5 accent-[#8c231c] cursor-pointer"
                  />
                  <span className="text-[10px] font-mono-num font-bold text-[#5e381d] w-7 text-right">
                    {hud.muted ? 'OFF' : `${Math.round(hud.musicVolume * 100)}%`}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <GameplayFloatingAlerts hud={hud} />
      </div>

      {/* Floating Multi-Touch Gamepad on Mobile Landscape & Coarse-Pointer Tablets */}
      {showTouchControls && (
        <MultiTouchGamepad
          hud={hud}
          variant="landscape-overlay"
          onTouchDir={onTouchDir}
          onTouchJump={onTouchJump}
          onTouchAction={onTouchAction}
        />
      )}
    </div>
  );
}
