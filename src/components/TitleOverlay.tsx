import { useState } from 'react';
import { STAGE_META } from '../game/levels';
import { DIFFICULTY_LIST, getDifficultyProfile } from '../game/rules';
import type { DifficultyMode, StageId } from '../game/types';
import type { ScreenLayoutMode } from '../game/viewport';

interface TitleOverlayProps {
  layoutMode: ScreenLayoutMode;
  difficulty: DifficultyMode;
  bestScore: number;
  highestUnlockedStage: StageId;
  completedStageIds: readonly StageId[];
  totalScrollsCollected: number;
  muted: boolean;
  musicVolume: number;
  onChangeDifficulty: (mode: DifficultyMode) => void;
  onStart: (stageId: StageId) => void;
  onOpenMap: () => void;
  onOpenGlossary: () => void;
  onToggleMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
}

type TitleTab = 'mode' | 'acts' | 'controls';

const DIFFICULTY_ACCENTS: Record<DifficultyMode, { activeBg: string; badgeBg: string; border: string; tag: string }> = {
  easy: {
    activeBg: 'bg-[#e3f5e8]',
    badgeBg: 'bg-[#2a7b4f] text-[#fffdf5]',
    border: 'border-[#2a7b4f]',
    tag: '10 Vidas · Sem dano de queda',
  },
  medium: {
    activeBg: 'bg-[#fff1c9]',
    badgeBg: 'bg-[#b85a1c] text-[#fffdf5]',
    border: 'border-[#b85a1c]',
    tag: '6 Vidas · Equilibrado',
  },
  hard: {
    activeBg: 'bg-[#fde2de]',
    badgeBg: 'bg-[#9c2222] text-[#fffdf5]',
    border: 'border-[#9c2222]',
    tag: '4 Vidas · +50% Pontos',
  },
};

const KEYBOARD_CONTROLS = [
  { keys: 'WASD / Setas', action: 'Mover Lin para esquerda e direita' },
  { keys: 'Espaço / W / ↑', action: 'Pular e Pulo Duplo (solte cedo para pulo curto)' },
  { keys: 'Shift / K', action: 'Dash rápido (rompe barreiras em Ruptura Carmim)' },
  { keys: 'E', action: 'Alternar postura: Ordem Jade (Azul) ↔ Ruptura Carmim (Verm.)' },
  { keys: 'F / C', action: 'Ordem Jade cria plataforma · Ruptura Carmim dispara onda' },
  { keys: 'X / J / Z', action: 'Usar a Arma Histórica equipada da era atual' },
  { keys: 'Esc / P / M', action: 'Pausar crônica · M silencia ou ativa a trilha chiptune' },
] as const;

export function TitleOverlay({
  layoutMode,
  difficulty,
  bestScore,
  highestUnlockedStage,
  completedStageIds,
  totalScrollsCollected,
  muted,
  musicVolume,
  onChangeDifficulty,
  onStart,
  onOpenMap,
  onOpenGlossary,
  onToggleMute,
  onChangeMusicVolume,
}: TitleOverlayProps) {
  const [activeTab, setActiveTab] = useState<TitleTab>('mode');
  const completedSet = new Set<StageId>(completedStageIds);
  for (let i = 0; i < highestUnlockedStage; i++) {
    completedSet.add(i as StageId);
  }
  const activeProfile = getDifficultyProfile(difficulty);
  const isLandscapeMobile = layoutMode === 'mobile-landscape';
  const isPortraitMobile = layoutMode === 'mobile-portrait';

  const tabbedHub = (
    <div className={`sv-wood-box overflow-hidden ${isLandscapeMobile ? 'flex flex-col max-h-[calc(100dvh-4.5rem)]' : 'mt-3 sm:mt-3.5'}`}>
      <div
        role="tablist"
        aria-label="Seções do menu inicial"
        className="grid grid-cols-4 bg-[#6e3518] border-b-[3px] border-[#421c0c] shrink-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'mode'}
          onClick={(e) => {
            e.currentTarget.blur();
            setActiveTab('mode');
          }}
          className={`${
            isLandscapeMobile ? 'py-2 px-1 text-[10px]' : 'py-2 sm:py-2.5 px-1 sm:px-2 text-[10px] sm:text-xs md:text-sm'
          } font-display font-bold border-r-2 border-[#421c0c] transition-colors cursor-pointer leading-tight ${
            activeTab === 'mode'
              ? 'bg-[#f6e3b4] text-[#7c1d16]'
              : 'bg-[#7d3f1d] text-[#f7e7c1] hover:bg-[#944d25]'
          }`}
        >
          Modo
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'acts'}
          onClick={(e) => {
            e.currentTarget.blur();
            setActiveTab('acts');
          }}
          className={`${
            isLandscapeMobile ? 'py-2 px-1 text-[10px]' : 'py-2 sm:py-2.5 px-1 sm:px-2 text-[10px] sm:text-xs md:text-sm'
          } font-display font-bold border-r-2 border-[#421c0c] transition-colors cursor-pointer leading-tight ${
            activeTab === 'acts'
              ? 'bg-[#f6e3b4] text-[#7c1d16]'
              : 'bg-[#7d3f1d] text-[#f7e7c1] hover:bg-[#944d25]'
          }`}
        >
          Atos
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'controls'}
          onClick={(e) => {
            e.currentTarget.blur();
            setActiveTab('controls');
          }}
          className={`${
            isLandscapeMobile ? 'py-2 px-1 text-[10px]' : 'py-2 sm:py-2.5 px-1 sm:px-2 text-[10px] sm:text-xs md:text-sm'
          } font-display font-bold border-r-2 border-[#421c0c] transition-colors cursor-pointer leading-tight ${
            activeTab === 'controls'
              ? 'bg-[#f6e3b4] text-[#7c1d16]'
              : 'bg-[#7d3f1d] text-[#f7e7c1] hover:bg-[#944d25]'
          }`}
        >
          Controles
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={false}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenGlossary();
          }}
          className={`${
            isLandscapeMobile ? 'py-1.5 px-1 text-[10px]' : 'py-1.5 sm:py-2 px-1 text-[10px] sm:text-xs'
          } font-display font-bold bg-[#7d3f1d] text-[#ffe596] hover:bg-[#944d25] transition-colors cursor-pointer leading-tight flex flex-col sm:flex-row sm:items-center sm:justify-center sm:gap-1 items-center justify-center`}
        >
          <span>Arquivos</span>
          <span className="text-[9px] sm:text-[10px] font-mono-num text-[#ffd859]">
            ({totalScrollsCollected}/21)
          </span>
        </button>
      </div>

      {/* Tab Panel Content */}
      <div className={`${isLandscapeMobile ? 'p-2.5 overflow-y-auto' : 'p-3 sm:p-4'}`}>
        {/* TAB 1: 3 Difficulty Modes */}
        {activeTab === 'mode' && (
          <div role="tabpanel" aria-label="Selecionar modo de jogo">
            <div className={`grid gap-2 ${isPortraitMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
              {DIFFICULTY_LIST.map((profile) => {
                const selected = profile.id === difficulty;
                const theme = DIFFICULTY_ACCENTS[profile.id];
                return (
                  <button
                    key={profile.id}
                    type="button"
                    aria-pressed={selected}
                    data-difficulty={profile.id}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onChangeDifficulty(profile.id);
                    }}
                    className={`text-left ${isLandscapeMobile ? 'p-2' : 'p-2.5'} border-2 transition-colors cursor-pointer ${
                      selected
                        ? `${theme.activeBg} ${theme.border} shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]`
                        : 'bg-[#fff7e2] border-[#b0834a] hover:bg-[#ffefc7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display text-xs sm:text-sm font-bold text-[#3b1f10]">{profile.label}</span>
                      {selected && (
                        <span className={`px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase ${theme.badgeBg}`}>
                          Ativo
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-bold text-[#7c1d16] mt-0.5 leading-snug">{profile.subtitle}</div>
                    <div className="text-[10px] sm:text-[11px] font-mono-num text-[#5c361d] mt-1">{theme.tag}</div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 pt-2 border-t-2 border-[#d4ae72] text-xs text-[#3b1f10] font-medium leading-snug">
              <strong className="text-[#7c1d16]">{activeProfile.label}:</strong> {activeProfile.description}
            </p>
          </div>
        )}

        {/* TAB 2: 7 Historical Acts */}
        {activeTab === 'acts' && (
          <div role="tabpanel" aria-label="Selecionar ato histórico" className="space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#cfa86e]">
              <span className="text-[11px] font-mono-num font-bold text-[#5c361d]">
                Progresso: {completedSet.size}/7 Atos concluídos
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMap();
                }}
                className="sv-btn-wood px-2.5 py-1 text-[11px] font-display font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Abrir Mapa Interativo
              </button>
            </div>
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto pr-0.5 ${
                isLandscapeMobile ? 'max-h-[145px]' : 'max-h-44'
              }`}
            >
              {STAGE_META.map((st) => {
                const isCompleted = completedSet.has(st.id);
                const locked = st.id > highestUnlockedStage && !isCompleted;
                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={locked}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onStart(st.id);
                    }}
                    className={`text-left px-3 py-2 border-2 transition-colors ${
                      locked
                        ? 'bg-[#dfd0ae] border-[#a8926d] text-[#8a7658] cursor-not-allowed'
                        : isCompleted
                        ? 'bg-[#e5f5ec] border-[#1f6b47] text-[#22392d] hover:bg-[#d2eedf] cursor-pointer'
                        : 'bg-[#fff5dc] border-[#7a3f1d] text-[#3b1f10] hover:bg-[#ffe8b3] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono-num font-bold">
                      <span className={isCompleted ? 'text-[#1b6340]' : 'text-[#9c3222]'}>
                        Ato {st.numberLabel}
                      </span>
                      <span className={isCompleted ? 'text-[#1b6340]' : 'text-[#9c3222]'}>
                        {locked ? 'Bloqueado' : isCompleted ? 'Concluído · Rejogar' : st.years}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold mt-0.5 truncate">{st.title}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Controles (PC + Mobile) */}
        {activeTab === 'controls' && (
          <div
            role="tabpanel"
            aria-label="Controles do jogo"
            className={`space-y-2 overflow-y-auto pr-0.5 ${isLandscapeMobile ? 'max-h-[180px]' : 'max-h-56'}`}
          >
            <div className="p-2 bg-[#fff2cf] border border-[#c99e63] text-xs text-[#3b1f10] leading-snug">
              <strong className="text-[#7c1d16]">Mobile (Multitoque):</strong> No modo retrato o jogo abre em tela portátil com controles abaixo da imagem; no modo paisagem os botões ficam nos cantos inferiores.
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {KEYBOARD_CONTROLS.map((item) => (
                <div
                  key={item.keys}
                  className="flex items-center justify-between gap-2.5 px-2.5 py-1.5 bg-[#fff7e2] border border-[#cfa86e] text-[11px] sm:text-xs"
                >
                  <span className="font-mono-num font-bold text-[#7c1d16] whitespace-nowrap shrink-0">
                    {item.keys}
                  </span>
                  <span className="text-[#3b1f10] font-medium text-right">{item.action}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const signboard = (
    <div className={`sv-wood-box ${isLandscapeMobile ? 'p-2.5' : 'p-3 sm:p-4'} inline-block w-full`}>
      <svg
        viewBox="0 0 436 122"
        className="w-full max-w-[448px] h-auto overflow-visible"
        shapeRendering="crispEdges"
        role="img"
        aria-label="Red Dragon Chronicles: 1839–2035"
      >
        <g transform="translate(2, 4)">
          <rect x="0" y="0" width="66" height="66" fill="#4a1410" />
          <rect x="4" y="4" width="58" height="58" fill="#b82c22" />
          <rect x="8" y="8" width="50" height="50" fill="#d94532" />
          <rect x="8" y="8" width="50" height="4" fill="#f5c249" />
          <rect x="8" y="54" width="50" height="4" fill="#f5c249" />
          <rect x="19" y="17" width="28" height="8" fill="#fff4d1" />
          <rect x="39" y="13" width="8" height="4" fill="#ffd859" />
          <rect x="43" y="21" width="4" height="4" fill="#3b1f10" />
          <rect x="15" y="25" width="12" height="12" fill="#fff4d1" />
          <rect x="23" y="33" width="24" height="8" fill="#fff4d1" />
          <rect x="35" y="41" width="12" height="8" fill="#fff4d1" />
          <rect x="19" y="45" width="20" height="6" fill="#ffd859" />
        </g>

        <text
          x="82"
          y="35"
          fill="#7c1d16"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '30px',
            fontWeight: 700,
            letterSpacing: '0.02em',
          }}
        >
          RED DRAGON
        </text>
        <text
          x="82"
          y="66"
          fill="#b85a1c"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '28px',
            fontWeight: 700,
            letterSpacing: '0.04em',
          }}
        >
          CHRONICLES
        </text>

        <rect x="2" y="83" width="110" height="4" fill="#8c481e" />
        <rect x="120" y="81" width="8" height="8" fill="#c83e2b" />
        <text
          x="140"
          y="91"
          fill="#3b1f10"
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: '0.12em',
          }}
        >
          1839 — 2035
        </text>
        <rect x="316" y="83" width="116" height="4" fill="#8c481e" />

        <text
          x="2"
          y="114"
          fill="#5c361d"
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: '13.5px',
            fontWeight: 600,
          }}
        >
          7 Atos Históricos com Lin e Mestre Wen · Do Ópio ao Horizonte 2035
        </text>
      </svg>
    </div>
  );

  const mapButton = (
    <button
      type="button"
      data-testid="open-historical-map"
      onClick={(e) => {
        e.currentTarget.blur();
        onOpenMap();
      }}
      aria-label="Abrir mapa histórico"
      className="sv-btn-wood inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-bold tracking-wide whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd859]"
    >
      <svg
        viewBox="0 0 16 16"
        className="w-4 h-4 shrink-0"
        shapeRendering="crispEdges"
        fill="currentColor"
        aria-hidden="true"
      >
        <rect x="1" y="3" width="4" height="10" fill="#8c481e" />
        <rect x="6" y="2" width="4" height="10" fill="#a85a24" />
        <rect x="11" y="3" width="4" height="10" fill="#8c481e" />
        <rect x="2" y="4" width="2" height="8" fill="#f7e7c1" />
        <rect x="7" y="3" width="2" height="8" fill="#ffe596" />
        <rect x="12" y="4" width="2" height="8" fill="#f7e7c1" />
        <rect x="3" y="8" width="2" height="2" fill="#1b7a4f" />
        <rect x="7" y="6" width="2" height="2" fill="#c83226" />
        <rect x="12" y="5" width="2" height="2" fill="#c83226" />
      </svg>
      <span>Mapa Histórico ({completedSet.size}/7)</span>
    </button>
  );

  const effectiveVolPct = muted ? 0 : Math.round(musicVolume * 100);

  const audioButton = (
    <div className="sv-wood-box inline-flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-1.5 shrink-0">
      <button
        type="button"
        data-testid="title-toggle-mute"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleMute();
        }}
        aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
        title="Silenciar ou ativar áudio [M]"
        className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#3b1f10] hover:text-[#8c231c] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd859]"
      >
        <svg
          viewBox="0 0 16 16"
          className="w-4 h-4 shrink-0"
          shapeRendering="crispEdges"
          fill="currentColor"
          aria-hidden="true"
        >
          <rect x="2" y="6" width="3" height="4" />
          <rect x="5" y="4" width="2" height="8" />
          <rect x="7" y="2" width="2" height="12" />
          {muted || musicVolume <= 0 ? (
            <>
              <rect x="11" y="5" width="2" height="2" fill="#b91c1c" />
              <rect x="13" y="7" width="2" height="2" fill="#b91c1c" />
              <rect x="11" y="9" width="2" height="2" fill="#b91c1c" />
              <rect x="13" y="5" width="2" height="2" fill="#b91c1c" />
              <rect x="11" y="7" width="2" height="2" fill="#b91c1c" />
              <rect x="13" y="9" width="2" height="2" fill="#b91c1c" />
            </>
          ) : (
            <>
              <rect x="11" y="5" width="2" height="6" />
              <rect x="14" y="3" width="2" height="10" />
            </>
          )}
        </svg>
        <span className="hidden sm:inline">{muted ? 'Mudo [M]' : 'Música [M]'}</span>
      </button>

      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={effectiveVolPct}
        data-testid="title-music-volume"
        aria-label="Volume da música"
        onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
        onMouseUp={(e) => e.currentTarget.blur()}
        onTouchEnd={(e) => e.currentTarget.blur()}
        className="w-16 sm:w-20 h-2 accent-[#8c231c] cursor-pointer"
      />
      <span className="text-[11px] font-mono-num font-bold text-[#6e3518] w-7 text-right">
        {effectiveVolPct}%
      </span>
    </div>
  );

  const launchCluster = (
    <div className={`${isLandscapeMobile ? 'mt-2.5 flex flex-col gap-1.5' : 'mt-3 sm:mt-3.5 flex flex-wrap items-center gap-2.5 sm:gap-3'}`}>
      <button
        type="button"
        data-start="true"
        onClick={(e) => {
          e.currentTarget.blur();
          onStart(0);
        }}
        className={`sv-btn-primary ${
          isPortraitMobile ? 'w-full py-3.5 text-base' : isLandscapeMobile ? 'w-full py-2.5 text-sm' : 'px-7 py-3 text-sm sm:text-base'
        } font-display font-bold tracking-wide whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd859]`}
      >
        Iniciar Jogo
      </button>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#fff4d1] pixel-stroke font-medium">
        <span>
          Modo: <strong className="text-[#ffd859]">{activeProfile.label}</strong> ({activeProfile.subtitle})
        </span>
        {bestScore > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              Recorde: <strong className="text-[#ffd859]">{bestScore} pts</strong>
            </span>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between pointer-events-none overflow-y-auto ${
        isLandscapeMobile ? 'px-4 py-2.5' : 'px-3.5 py-3 sm:p-7 lg:p-10'
      }`}
      style={{
        paddingTop: isPortraitMobile ? 'max(0.75rem, env(safe-area-inset-top))' : undefined,
        paddingBottom: isPortraitMobile ? 'max(0.75rem, env(safe-area-inset-bottom))' : undefined,
        paddingLeft: isLandscapeMobile ? 'max(1rem, env(safe-area-inset-left))' : undefined,
        paddingRight: isLandscapeMobile ? 'max(1rem, env(safe-area-inset-right))' : undefined,
      }}
    >
      {/* Warm-indigo scrim so Canton pixel harbor & reflections stay luminous */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10"
        style={{
          background: isPortraitMobile
            ? 'linear-gradient(180deg, rgba(20, 16, 36, 0.42) 0%, rgba(20, 16, 36, 0.72) 45%, rgba(20, 16, 36, 0.62) 100%)'
            : 'linear-gradient(96deg, rgba(20, 16, 36, 0.82) 0%, rgba(20, 16, 36, 0.5) 48%, rgba(20, 16, 36, 0.1) 80%, rgba(20, 16, 36, 0.16) 100%)',
        }}
      />

      {isLandscapeMobile ? (
        /* Dedicated 2-Column Landscape Mobile Title Screen — fits cleanly inside 844×390 */
        <div className="my-auto w-full max-w-4xl mx-auto flex items-center gap-3.5 pointer-events-auto">
          <div className="w-[43%] shrink-0 flex flex-col">
            {signboard}
            {launchCluster}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {mapButton}
              {audioButton}
            </div>
          </div>
          <div className="flex-1 min-w-0">{tabbedHub}</div>
        </div>
      ) : (
        <>
          {/* Top Bar: Historical Map & Audio Buttons */}
          <div className="flex flex-wrap justify-end items-center gap-2 pointer-events-auto shrink-0">
            {mapButton}
            {audioButton}
          </div>

          {/* Main Organized Title Hub */}
          <div className="w-full max-w-xl my-auto py-2 pointer-events-auto">
            {signboard}
            {launchCluster}
            {tabbedHub}
          </div>

          <div className="h-1 shrink-0" aria-hidden="true" />
        </>
      )}
    </div>
  );
}
