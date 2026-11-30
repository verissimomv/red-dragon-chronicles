import { DIFFICULTY_LIST, getDifficultyProfile } from '../game/rules';
import type { DifficultyMode, HudSnapshot } from '../game/types';

interface ModalsProps {
  hud: HudSnapshot;
  onDismissScroll: () => void;
  onResume: () => void;
  onRestartStage: () => void;
  onNextStage: () => void;
  onOpenMap: () => void;
  onOpenGlossary: () => void;
  onChangeDifficulty: (mode: DifficultyMode) => void;
  onToggleMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onReturnTitle: () => void;
}

const ROMAN_ACTS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

export function Modals({
  hud,
  onDismissScroll,
  onResume,
  onRestartStage,
  onNextStage,
  onOpenMap,
  onOpenGlossary,
  onChangeDifficulty,
  onToggleMute,
  onChangeMusicVolume,
  onReturnTitle,
}: ModalsProps) {
  const actRoman = ROMAN_ACTS[hud.stageId] ?? String(hud.stageId + 1);
  const activeDiff = getDifficultyProfile(hud.difficulty);

  // 1. Historical Scroll Parchment Modal
  if (hud.phase === 'scroll' && hud.activeScroll) {
    const sc = hud.activeScroll;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scroll-modal-title"
        className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        style={{ backgroundColor: 'rgba(20, 14, 24, 0.78)' }}
      >
        <div className="w-full max-w-xl max-h-[92dvh] sv-wood-box overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 sm:px-5 sm:py-3 bg-[#8c231c] text-[#fff6df] border-b-[3px] border-[#592914] flex items-center justify-between gap-3 shrink-0">
            <span className="text-[11px] sm:text-xs font-mono-num font-bold tracking-wider text-[#ffe596]">
              Pergaminho Histórico {sc.index}/3 · {sc.year}
            </span>
            <span className="text-[11px] sm:text-xs text-[#fed7aa] truncate">{sc.eraLabel}</span>
          </div>

          <div className="p-4 sm:p-7 overflow-y-auto">
            <h2
              id="scroll-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#7c1d16] leading-snug"
            >
              {sc.title}
            </h2>

            <p className="mt-3.5 text-[15px] leading-relaxed font-medium text-[#2f180c]">{sc.summary}</p>

            <div className="mt-4 pt-3.5 border-t-2 border-[#c99e63] text-sm text-[#5c361d] leading-relaxed">
              <span className="font-bold text-[#8c231c]">Registro de Mestre Wen: </span>
              {sc.fact}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                autoFocus
                onClick={onDismissScroll}
                className="sv-btn-primary px-6 py-2.5 text-xs sm:text-sm font-display font-bold tracking-wide cursor-pointer"
              >
                Continuar [Espaço]
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Pause Modal
  if (hud.phase === 'paused') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-modal-title"
        className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        style={{ backgroundColor: 'rgba(20, 14, 24, 0.76)' }}
      >
        <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto sv-wood-box p-4 sm:p-6">
          <div className="text-xs font-mono-num font-bold text-[#9c3222]">
            Ato {actRoman} · {hud.stageYears} · {activeDiff.label}
          </div>
          <h2 id="pause-modal-title" className="font-display text-xl font-bold mt-1 text-[#3b1f10]">
            Jogo Pausado
          </h2>
          <p className="text-sm font-medium text-[#6e4223] mt-1">{hud.stageTitle}</p>
          {hud.governanceChoices.length > 0 && (
            <div className="mt-2 text-xs font-mono-num font-bold text-[#7c1d16]">
              Decisões de Governança ativas: {hud.governanceChoices.length}
            </div>
          )}

          {/* Quick Difficulty Switcher */}
          <div className="mt-4 pt-3 border-t-2 border-[#c99e63]">
            <div className="text-[11px] font-display font-bold text-[#6e3518] mb-1.5">
              DIFICULDADE ({activeDiff.subtitle})
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {DIFFICULTY_LIST.map((d) => {
                const selected = d.id === hud.difficulty;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChangeDifficulty(d.id)}
                    className={`py-1.5 px-2 text-xs font-bold border-2 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#8c231c] border-[#4a1410] text-[#fff6df]'
                        : 'bg-[#fff5dc] border-[#8c481e] text-[#3b1f10] hover:bg-[#ffe8b3]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Music Volume & Linked Mute Control */}
          <div className="mt-3.5 pt-3 border-t-2 border-[#c99e63]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="text-[11px] font-display font-bold text-[#6e3518] truncate">
                TRILHA: <span className="text-[#8c231c]">{hud.musicTrackTitle}</span>
              </div>
              <button
                type="button"
                data-testid="pause-toggle-mute"
                onClick={onToggleMute}
                className={`px-2 py-0.5 text-[10px] font-bold border-2 cursor-pointer transition-colors ${
                  hud.muted
                    ? 'bg-[#8c231c] border-[#4a1410] text-[#fff6df]'
                    : 'bg-[#fff5dc] border-[#8c481e] text-[#3b1f10] hover:bg-[#ffe8b3]'
                }`}
              >
                {hud.muted ? 'Mudo [M]' : 'Ativo [M]'}
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                data-testid="pause-music-volume"
                aria-label="Volume da trilha sonora"
                value={hud.muted ? 0 : Math.round(hud.musicVolume * 100)}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                className="flex-1 h-2 accent-[#8c231c] cursor-pointer"
              />
              <span className="text-xs font-mono-num font-bold text-[#3b1f10] w-9 text-right">
                {hud.muted ? '0%' : `${Math.round(hud.musicVolume * 100)}%`}
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={onResume}
              className="sv-btn-primary w-full py-3 px-4 text-sm font-display font-bold cursor-pointer"
            >
              Continuar
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="sv-btn-wood w-full py-2.5 px-4 text-sm font-bold cursor-pointer"
            >
              Mapa Histórico ({hud.completedStageIds.length}/7)
            </button>
            <button
              type="button"
              onClick={onOpenGlossary}
              className="sv-btn-wood w-full py-2.5 px-4 text-sm font-bold cursor-pointer"
            >
              Arquivos & Glossário ({hud.totalScrollsAcrossRun}/21)
            </button>
            <button
              type="button"
              onClick={onRestartStage}
              className="sv-btn-wood w-full py-2.5 px-4 text-sm font-bold cursor-pointer"
            >
              Reiniciar Ato
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="sv-btn-wood w-full py-2.5 px-4 text-sm font-bold cursor-pointer"
            >
              Menu Inicial
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Stage Clear / Victory / Game Over Modal
  if (hud.phase === 'stage_clear' || hud.phase === 'victory' || hud.phase === 'gameover') {
    const s = hud.lastSummary;
    const isVictory = hud.phase === 'victory';
    const isStageClear = hud.phase === 'stage_clear';
    const heading = isVictory
      ? 'Crônica Concluída'
      : isStageClear
      ? `Ato ${actRoman} Concluído`
      : 'Derrota na Jornada';

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="outcome-modal-title"
        className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        style={{ backgroundColor: 'rgba(20, 14, 24, 0.82)' }}
      >
        <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto sv-wood-box p-4 sm:p-7">
          <div className="text-xs font-mono-num font-bold text-[#9c3222]">
            {s?.stageYears ?? hud.stageYears} · {s?.stageTitle ?? hud.stageTitle}
          </div>
          <h2 id="outcome-modal-title" className="font-display text-xl sm:text-2xl font-bold mt-1 text-[#3b1f10]">
            {heading}
          </h2>
          {isVictory && (
            <p className="mt-2.5 text-sm font-medium text-[#543018] leading-relaxed">
              Lin e Velho Mestre Wen completaram os 7 Atos de 1839 a 2035 e equilibraram inovação, soberania e memória diante do Núcleo do Estado-Civilização.
            </p>
          )}

          {/* 3 Carved Parchment Stat Tiles */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="p-3 bg-[#edd49f] border-2 border-[#8c481e]">
              <div className="text-[11px] font-bold text-[#6e3d1e]">Pontuação</div>
              <div className="text-lg font-mono-num font-bold text-[#8c231c] mt-0.5">
                {s?.score ?? hud.score}
              </div>
            </div>
            <div className="p-3 bg-[#edd49f] border-2 border-[#8c481e]">
              <div className="text-[11px] font-bold text-[#6e3d1e]">Pergaminhos</div>
              <div className="text-lg font-mono-num font-bold text-[#3b1f10] mt-0.5">
                {isVictory
                  ? `${s?.totalScrolls ?? hud.totalScrollsAcrossRun}/21`
                  : `${s?.scrollsCollected ?? hud.scrollsCollected}/${s?.scrollsTotal ?? hud.scrollsTotal}`}
              </div>
            </div>
            <div className="p-3 bg-[#edd49f] border-2 border-[#8c481e]">
              <div className="text-[11px] font-bold text-[#6e3d1e]">
                {hud.phase === 'gameover' ? 'Progresso' : 'Tempo'}
              </div>
              <div className="text-lg font-mono-num font-bold text-[#3b1f10] mt-0.5">
                {hud.phase === 'gameover'
                  ? `${s?.progressPct ?? hud.progressPct}%`
                  : `${s?.clearTime ?? hud.elapsedTime}s`}
              </div>
            </div>
          </div>

          {s && s.bossHpPct !== null && hud.phase === 'gameover' && (
            <div className="mt-3 text-xs font-mono-num font-bold text-[#9c2222]">
              HP restante do Chefe ({hud.boss?.name ?? 'Chefe do Ato'}): {s.bossHpPct}%
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {isStageClear && (
              <button
                type="button"
                autoFocus
                data-start="true"
                onClick={onNextStage}
                className="sv-btn-primary flex-1 py-3 px-4 text-xs sm:text-sm font-display font-bold cursor-pointer whitespace-nowrap"
              >
                {hud.stageId === 1 || hud.stageId === 3 || hud.stageId === 5
                  ? 'Encruzilhada Histórica'
                  : 'Próximo Ato'}
              </button>
            )}
            {isVictory && (
              <button
                type="button"
                autoFocus
                data-start="true"
                onClick={onNextStage}
                className="sv-btn-primary flex-1 py-3 px-4 text-xs sm:text-sm font-display font-bold cursor-pointer whitespace-nowrap"
              >
                Jogar Novamente
              </button>
            )}
            {hud.phase === 'gameover' && (
              <button
                type="button"
                autoFocus
                data-start="true"
                onClick={onRestartStage}
                className="sv-btn-primary flex-1 py-3 px-4 text-xs sm:text-sm font-display font-bold cursor-pointer whitespace-nowrap"
              >
                Tentar Novamente
              </button>
            )}
            <button
              type="button"
              onClick={onOpenMap}
              className="sv-btn-wood py-3 px-4 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              Mapa Histórico
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="sv-btn-wood py-3 px-4 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              Menu Inicial
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
