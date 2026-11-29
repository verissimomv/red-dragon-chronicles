import { useEffect, useRef, useState } from 'react';
import {
  ENDING_CANVAS_H,
  ENDING_CANVAS_W,
  renderEndingFrame,
} from '../game/endingRenderer';
import {
  ENDING_ERAS,
  ENDING_TIMELINE,
  evaluateEndingState,
  type EndingStage,
} from '../game/endingTimeline';
import type { HudSnapshot } from '../game/types';

interface EndingSceneProps {
  summary: HudSnapshot['lastSummary'];
  initialElapsedSec?: number;
  onComplete: () => void;
}

export function EndingScene({
  summary,
  initialElapsedSec = 0,
  onComplete,
}: EndingSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);
  const thankYouRef = useRef<HTMLDivElement | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const initialState = evaluateEndingState(initialElapsedSec);
  const [eraIndex, setEraIndex] = useState<number>(initialState.eraIndex);
  const [stage, setStage] = useState<EndingStage>(initialState.stage);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let completed = false;
    let lastEra = initialState.eraIndex;
    let lastStage: EndingStage = initialState.stage;
    const startedAt = performance.now() - Math.max(0, initialElapsedSec) * 1000;

    const finish = () => {
      if (completed) return;
      completed = true;
      onCompleteRef.current();
    };

    const tick = (now: number) => {
      const elapsed = (now - startedAt) / 1000;
      const frame = evaluateEndingState(elapsed);

      renderEndingFrame(ctx, frame);

      if (captionRef.current) {
        captionRef.current.style.opacity = frame.captionOpacity.toFixed(3);
      }
      if (thankYouRef.current) {
        thankYouRef.current.style.opacity = frame.thankYouOpacity.toFixed(3);
      }
      if (skipBtnRef.current) {
        const skipVis =
          frame.stage === 'thank_you' || frame.stage === 'fade_to_title' || frame.stage === 'done'
            ? 0
            : Math.min(1, frame.fadeInAlpha) * (1 - frame.dissipateProgress * 0.9);
        skipBtnRef.current.style.opacity = skipVis.toFixed(3);
      }

      if (frame.eraIndex !== lastEra) {
        lastEra = frame.eraIndex;
        setEraIndex(frame.eraIndex);
      }
      if (frame.stage !== lastStage) {
        lastStage = frame.stage;
        setStage(frame.stage);
      }

      if (frame.done) {
        finish();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    // Draw initial frame synchronously so first paint is never blank
    renderEndingFrame(ctx, initialState);
    if (captionRef.current) {
      captionRef.current.style.opacity = initialState.captionOpacity.toFixed(3);
    }
    if (thankYouRef.current) {
      thankYouRef.current.style.opacity = initialState.thankYouOpacity.toFixed(3);
    }

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [initialElapsedSec]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        onCompleteRef.current();
      } else if (
        (stage === 'thank_you' || stage === 'fade_to_title') &&
        (e.code === 'Enter' || e.code === 'Space')
      ) {
        e.preventDefault();
        onCompleteRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage]);

  const currentEra = ENDING_ERAS[eraIndex] ?? ENDING_ERAS[0];
  const isThankYouVisible = stage === 'thank_you' || stage === 'fade_to_title';

  return (
    <section
      aria-label="Cena de encerramento de Red Dragon Chronicles"
      data-testid="ending-scene"
      data-ending-stage={stage}
      data-ending-era={currentEra.year}
      className="fixed inset-0 z-40 bg-[#0b0914] flex items-center justify-center overflow-hidden select-none"
    >
      {/* Crisp 320x180 Stardew-style pixel-art sunrise canvas filling the frame cleanly */}
      <div className="relative w-full h-full flex items-center justify-center bg-[#0b0914]">
        <canvas
          ref={canvasRef}
          width={ENDING_CANVAS_W}
          height={ENDING_CANVAS_H}
          data-testid="ending-canvas"
          className="pixel-canvas w-full h-full object-cover"
        />

        {/* Subtle bottom scrim for high-contrast era caption legibility without cluttering the sky */}
        <div
          ref={captionRef}
          className="pointer-events-none absolute inset-x-0 bottom-0 px-5 sm:px-10 pb-6 sm:pb-9 pt-16 transition-none"
          style={{
            background:
              'linear-gradient(to top, rgba(11, 9, 20, 0.88) 0%, rgba(11, 9, 20, 0.45) 55%, rgba(11, 9, 20, 0) 100%)',
          }}
        >
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-mono-num font-bold text-[#ffd859] tracking-wider pixel-stroke">
              <span>{currentEra.year}</span>
              <span aria-hidden="true">·</span>
              <span className="font-display text-[#fff6df]">{currentEra.title}</span>
            </div>
            <p className="mt-1.5 text-sm sm:text-base font-medium text-[#f6e8c8] leading-relaxed pixel-stroke">
              {currentEra.caption}
            </p>

            {/* Quiet 7-era horizon progression marks */}
            <div className="mt-3.5 flex items-center gap-1.5" aria-hidden="true">
              {ENDING_ERAS.map((era, idx) => (
                <span
                  key={era.year}
                  className={`h-[3px] transition-colors duration-300 ${
                    idx < eraIndex
                      ? 'w-5 sm:w-7 bg-[#e6a94d]'
                      : idx === eraIndex
                      ? 'w-8 sm:w-10 bg-[#fff3bf]'
                      : 'w-4 sm:w-5 bg-[#ffffff]/25'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Unobtrusive Skip button in top-right during the sunrise montage */}
        <button
          ref={skipBtnRef}
          type="button"
          onClick={onComplete}
          tabIndex={isThankYouVisible ? -1 : 0}
          className={`absolute top-4 right-4 sm:top-6 sm:right-6 z-20 px-3.5 py-2 min-h-[40px] text-xs font-mono-num font-bold text-[#f6e8c8] bg-[#161224]/75 border-2 border-[#7a5838] hover:border-[#ffd859] hover:text-[#fffaf0] whitespace-nowrap cursor-pointer transition-colors ${
            isThankYouVisible ? 'pointer-events-none' : ''
          }`}
        >
          Pular [Esc]
        </button>

        {/* "Obrigado por jogar" emergence on the dark obsidian background */}
        <div
          ref={thankYouRef}
          aria-hidden={!isThankYouVisible}
          className={`absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center ${
            isThankYouVisible ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
          style={{ opacity: initialState.thankYouOpacity }}
        >
          {/* Delicate pixel-art Rising Sun + Blue/Red Twin Crest */}
          <svg
            viewBox="0 0 48 24"
            className="w-20 h-10 sm:w-24 sm:h-12 mb-5"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            {/* Horizon line */}
            <rect x="4" y="18" width="40" height="2" fill="#8c6239" />
            {/* Rising pixel sun */}
            <rect x="18" y="8" width="12" height="10" fill="#ffd859" />
            <rect x="20" y="6" width="8" height="2" fill="#ffd859" />
            <rect x="21" y="10" width="6" height="6" fill="#fff8d6" />
            {/* Twin Blue (Jade) & Red (Crimson) protagonists sparks */}
            <rect x="10" y="13" width="4" height="5" fill="#56c7ff" />
            <rect x="11" y="11" width="2" height="2" fill="#a5f3fc" />
            <rect x="34" y="13" width="4" height="5" fill="#f25749" />
            <rect x="35" y="11" width="2" height="2" fill="#ffd859" />
          </svg>

          <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-bold text-[#fff6df] tracking-wide pixel-stroke text-balance">
            Obrigado por jogar
          </h1>

          <p className="mt-3 text-sm sm:text-base font-medium text-[#e6c88a] tracking-wide">
            Red Dragon Chronicles · 1839–2035
          </p>

          {summary && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm font-mono-num text-[#c7b99e]">
              <span>Pontuação {summary.score}</span>
              <span aria-hidden="true">·</span>
              <span>Pergaminhos {summary.totalScrolls}/21</span>
            </div>
          )}

          <div className="mt-8">
            <button
              type="button"
              onClick={onComplete}
              disabled={!isThankYouVisible}
              className="sv-btn-wood px-6 py-3 min-h-[44px] text-xs sm:text-sm font-display font-bold tracking-wide cursor-pointer whitespace-nowrap"
            >
              Voltar ao Início
            </button>
          </div>

          <p className="mt-4 text-[11px] sm:text-xs text-[#9c8f7d]">
            Retornando à tela inicial em instantes...
          </p>
        </div>
      </div>

      {/* Screen-reader live region announcing key ending moments */}
      <span className="sr-only" aria-live="polite">
        {isThankYouVisible
          ? 'Obrigado por jogar Red Dragon Chronicles. Retornando à tela inicial.'
          : `${currentEra.year} — ${currentEra.title}. ${currentEra.caption}`}
      </span>
      <span className="sr-only">Duração total: {Math.round(ENDING_TIMELINE.totalDuration)} segundos.</span>
    </section>
  );
}
