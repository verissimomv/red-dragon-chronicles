import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  buildHistoricalMapNodes,
  buildOpeningPanWaypoints,
  buildRouteSegments,
  computeJourneyProgressSummary,
  evaluateOpeningCameraPan,
  type MapCameraState,
  type MapStageNode,
} from '../game/stageMap';
import type { StageId } from '../game/types';

interface HistoricalMapModalProps {
  currentStageId: StageId;
  highestUnlockedStage: StageId;
  completedStageIds: readonly StageId[];
  collectedScrollIds: readonly string[];
  isPlaying: boolean;
  onPlayStage: (stageId: StageId) => void;
  onClose: () => void;
}

function getStatusLabel(node: MapStageNode): string {
  if (node.isCurrent && node.isCompleted) return 'Ato Atual · Concluído';
  if (node.isCurrent) return 'Ato Atual';
  if (node.isCompleted) return 'Concluído';
  if (node.playable) return 'Disponível';
  return 'Bloqueado';
}

function PixelCheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="6" width="2" height="2" fill="currentColor" />
      <rect x="4" y="8" width="2" height="2" fill="currentColor" />
      <rect x="6" y="6" width="2" height="2" fill="currentColor" />
      <rect x="8" y="4" width="2" height="2" fill="currentColor" />
      <rect x="9" y="2" width="2" height="2" fill="currentColor" />
    </svg>
  );
}

function PixelLockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="2" width="4" height="1" fill="currentColor" />
      <rect x="3" y="3" width="1" height="3" fill="currentColor" />
      <rect x="8" y="3" width="1" height="3" fill="currentColor" />
      <rect x="2" y="6" width="8" height="5" fill="currentColor" />
      <rect x="5" y="8" width="2" height="2" fill="#e6d4ad" />
    </svg>
  );
}

function PixelBannerPinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="1" width="2" height="10" fill="currentColor" />
      <rect x="5" y="2" width="5" height="4" fill="currentColor" />
      <rect x="6" y="3" width="2" height="2" fill="#ffd859" />
    </svg>
  );
}

export function HistoricalMapModal({
  currentStageId,
  highestUnlockedStage,
  completedStageIds,
  collectedScrollIds,
  isPlaying,
  onPlayStage,
  onClose,
}: HistoricalMapModalProps) {
  const nodes = useMemo(
    () =>
      buildHistoricalMapNodes({
        currentStageId,
        highestUnlockedStage,
        completedStageIds,
        collectedScrollIds,
        isPlaying,
      }),
    [currentStageId, highestUnlockedStage, completedStageIds, collectedScrollIds, isPlaying]
  );

  const routes = useMemo(() => buildRouteSegments(nodes), [nodes]);
  const summary = useMemo(() => computeJourneyProgressSummary(nodes), [nodes]);

  const defaultSelectedId: StageId = isPlaying ? currentStageId : highestUnlockedStage;
  const [selectedStageId, setSelectedStageId] = useState<StageId>(defaultSelectedId);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.stageId === selectedStageId) ?? nodes[0],
    [nodes, selectedStageId]
  );

  // Geographic opening camera-pan tour through China's history (Act I -> current stage -> full overview)
  const panWaypoints = useMemo(
    () => buildOpeningPanWaypoints(defaultSelectedId),
    [defaultSelectedId]
  );
  const [panRunId, setPanRunId] = useState(1);
  const [camera, setCamera] = useState<MapCameraState>(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      return {
        scale: 1,
        txPct: 0,
        tyPct: 0,
        activeStageId: defaultSelectedId,
        phase: 'overview',
        progress: 1,
        done: true,
        totalDurationMs: 0,
      };
    }
    return evaluateOpeningCameraPan(panWaypoints, 0);
  });
  const panRafRef = useRef<number | null>(null);
  const panCancelledRef = useRef(false);

  const settleToOverview = useCallback(() => {
    panCancelledRef.current = true;
    if (panRafRef.current !== null) {
      window.cancelAnimationFrame(panRafRef.current);
      panRafRef.current = null;
    }
    setCamera((prev) =>
      prev.phase === 'overview' && prev.done
        ? prev
        : {
            scale: 1,
            txPct: 0,
            tyPct: 0,
            activeStageId: defaultSelectedId,
            phase: 'overview',
            progress: 1,
            done: true,
            totalDurationMs: prev.totalDurationMs,
          }
    );
  }, [defaultSelectedId]);

  const replayCameraPan = useCallback(() => {
    panCancelledRef.current = false;
    setSelectedStageId(defaultSelectedId);
    setCamera(evaluateOpeningCameraPan(panWaypoints, 0));
    setPanRunId((n) => n + 1);
  }, [defaultSelectedId, panWaypoints]);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      settleToOverview();
      return;
    }

    panCancelledRef.current = false;
    const startTs = performance.now();

    const tick = (now: number) => {
      if (panCancelledRef.current) return;
      const elapsed = now - startTs;
      const next = evaluateOpeningCameraPan(panWaypoints, elapsed);
      setCamera(next);
      if (!next.done) {
        panRafRef.current = window.requestAnimationFrame(tick);
      } else {
        panRafRef.current = null;
      }
    };

    panRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (panRafRef.current !== null) {
        window.cancelAnimationFrame(panRafRef.current);
        panRafRef.current = null;
      }
    };
  }, [panWaypoints, panRunId, settleToOverview]);

  const handleSelectStage = useCallback(
    (stageId: StageId) => {
      if (!camera.done) {
        settleToOverview();
      }
      setSelectedStageId(stageId);
    },
    [camera.done, settleToOverview]
  );

  // Keyboard navigation: Esc closes, Left/Right steps through the 7 historical stages
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        settleToOverview();
        setSelectedStageId((prev) => (Math.min(6, prev + 1) as StageId));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        settleToOverview();
        setSelectedStageId((prev) => (Math.max(0, prev - 1) as StageId));
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose, settleToOverview]);

  const isPanningActive = camera.phase === 'panning' || camera.phase === 'settling';
  const cameraActiveNode = useMemo(
    () => nodes.find((n) => n.stageId === camera.activeStageId) ?? selectedNode,
    [nodes, camera.activeStageId, selectedNode]
  );

  const isSameActivePlayingStage = isPlaying && selectedNode.stageId === currentStageId;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="historical-map-title"
      data-testid="historical-map-modal"
      className="map-backdrop-enter fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      style={{ backgroundColor: 'rgba(18, 14, 28, 0.88)' }}
    >
      <div className="map-modal-enter w-full max-w-4xl max-h-[94dvh] sv-wood-box overflow-hidden flex flex-col">
        {/* Header Bar */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-[#6b361a] text-[#fdf2d6] border-b-[3px] border-[#421e0d] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono-num font-bold text-[#ffd859]">
              <span>Rota da Crônica · 1839–2035</span>
              <span aria-hidden="true">·</span>
              <span data-testid="map-progress-summary">
                {summary.completedCount}/{summary.totalStages} Atos concluídos ({summary.percentComplete}%)
              </span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">
                {summary.totalScrollsCollected}/{summary.totalScrolls} Pergaminhos
              </span>
            </div>
            <h2
              id="historical-map-title"
              className="font-display text-base sm:text-lg font-bold text-[#fffaf0] leading-snug mt-0.5"
            >
              Mapa Histórico dos Atos
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="sv-btn-wood px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#ffd859]"
          >
            Fechar [Esc]
          </button>
        </div>

        {/* Progress Meter Ribbon */}
        <div className="px-4 py-2 sm:px-5 bg-[#ebd39e] border-b-2 border-[#b5874c] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
            <span className="text-xs font-bold text-[#5c361d] whitespace-nowrap">
              Progresso Geral
            </span>
            <div
              className="flex-1 max-w-xs h-3 bg-[#d5b87f] border-2 border-[#6b361a] overflow-hidden"
              role="progressbar"
              aria-valuenow={summary.percentComplete}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progresso dos atos históricos"
            >
              <div
                className="h-full bg-[#15803d] origin-left transition-transform duration-500 ease-out"
                style={{ transform: `scaleX(${summary.percentComplete / 100})` }}
              />
            </div>
            <span className="text-xs font-mono-num font-bold text-[#3b1f10] whitespace-nowrap">
              {summary.completedCount}/{summary.totalStages}
            </span>
          </div>

          {/* Unboxed Cartographic Legend (Color + Shape + Text) */}
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] font-semibold text-[#4a2812]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 bg-[#15803d] border border-[#0c4a26] text-[#fffaf0]">
                <PixelCheckIcon className="w-2.5 h-2.5" />
              </span>
              <span>Concluído</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 bg-[#b82c22] border border-[#4a1410] text-[#fffaf0]">
                <PixelBannerPinIcon className="w-2.5 h-2.5" />
              </span>
              <span>Ato Atual</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 bg-[#cbb489] border border-[#7d6748] text-[#5c4830]">
                <PixelLockIcon className="w-2.5 h-2.5" />
              </span>
              <span>Bloqueado</span>
            </span>
            <button
              type="button"
              data-testid="map-replay-pan-button"
              onClick={isPanningActive ? settleToOverview : replayCameraPan}
              className="ml-1 px-2 py-0.5 bg-[#f7e7c1] hover:bg-[#fff2cf] border border-[#8c481e] text-[10px] font-display font-bold text-[#6b3416] cursor-pointer whitespace-nowrap transition-colors duration-150"
            >
              {isPanningActive ? 'Visão Geral' : 'Rever Rota'}
            </button>
          </div>
        </div>

        {/* Scrollable Body: Interactive Cartographic Canvas + Quick Stage Rail + Selected Inspector */}
        <div className="overflow-y-auto flex-1 bg-[#f6e4bc] text-[#3b1f10]">
          {/* Interactive China Historical Map Canvas */}
          <div className="p-3 sm:p-4 bg-[#eed7a4]">
            <div className="relative w-full aspect-[920/420] bg-[#f5e3b8] border-[3px] border-[#6b361a] overflow-hidden select-none">
              {/* Camera-Pan Viewport Layer (glides across China's historical waypoints on open) */}
              <div
                data-testid="map-camera-stage"
                data-camera-phase={camera.phase}
                data-camera-scale={camera.scale.toFixed(2)}
                data-camera-stage={camera.activeStageId + 1}
                style={{
                  transformOrigin: '50% 50%',
                  transform: `scale(${camera.scale}) translate(${camera.txPct}%, ${camera.tyPct}%)`,
                  transition: isPanningActive
                    ? 'none'
                    : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="relative w-full h-full will-change-transform"
              >
              {/* Illustrated Historical China Parchment SVG Layer */}
              <svg
                viewBox={`0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}`}
                className="absolute inset-0 w-full h-full block"
                aria-hidden="true"
              >
                {/* Aged Parchment Base */}
                <rect x="0" y="0" width="920" height="420" fill="#f4e0b1" />

                {/* Eastern Sea / South China Sea Wash */}
                <path
                  d="M 760 0 L 920 0 L 920 420 L 420 420 Q 560 392 670 368 Q 755 344 824 275 Q 878 214 872 135 Q 866 64 760 0 Z"
                  fill="#c7dce0"
                />
                {/* Subtle Pixel Wave Ticks in the Eastern Sea */}
                <g fill="#9abcc4">
                  <rect x="820" y="346" width="26" height="3" />
                  <rect x="852" y="366" width="32" height="3" />
                  <rect x="756" y="384" width="28" height="3" />
                  <rect x="868" y="294" width="24" height="3" />
                  <rect x="876" y="92" width="24" height="3" />
                  <rect x="640" y="394" width="24" height="3" />
                </g>

                {/* Cartographic Latitude / Longitude Grid */}
                <g stroke="#8c5a2b" strokeOpacity="0.14" strokeWidth="1">
                  <line x1="0" y1="84" x2="920" y2="84" />
                  <line x1="0" y1="168" x2="920" y2="168" />
                  <line x1="0" y1="252" x2="920" y2="252" />
                  <line x1="0" y1="336" x2="920" y2="336" />
                  <line x1="153" y1="0" x2="153" y2="420" />
                  <line x1="306" y1="0" x2="306" y2="420" />
                  <line x1="460" y1="0" x2="460" y2="420" />
                  <line x1="613" y1="0" x2="613" y2="420" />
                  <line x1="766" y1="0" x2="766" y2="420" />
                </g>

                {/* Stylized Mainland China Landmass */}
                <path
                  d="M 46 218 L 88 122 L 198 78 L 352 54 L 542 42 L 704 54 L 798 92 L 848 164 L 842 238 L 784 316 L 692 356 L 560 368 L 418 378 L 274 364 L 144 374 L 78 334 L 40 278 Z"
                  fill="#edd49c"
                  stroke="#9c6c39"
                  strokeWidth="2.5"
                />

                {/* Yellow River & Yangtze River Ink Traces */}
                <path
                  d="M 192 178 Q 312 132 454 156 Q 584 176 764 134"
                  fill="none"
                  stroke="#7aa4b0"
                  strokeWidth="3"
                  strokeOpacity="0.55"
                />
                <path
                  d="M 156 266 Q 310 232 478 242 Q 644 250 822 214"
                  fill="none"
                  stroke="#7aa4b0"
                  strokeWidth="3.5"
                  strokeOpacity="0.6"
                />

                {/* Stylised Mountain Ridges (Sichuan / Long March Western Peaks) */}
                <g fill="#c9a567" stroke="#855a2c" strokeWidth="1.5">
                  <polygon points="274,254 294,218 314,254" />
                  <polygon points="300,262 324,214 348,262" />
                  <polygon points="334,256 352,226 370,256" />
                  <polygon points="154,230 172,202 190,230" />
                </g>
                {/* Snow Caps on Long March Peaks */}
                <g fill="#fff8e8">
                  <polygon points="294,218 288,230 300,230" />
                  <polygon points="324,214 316,229 332,229" />
                </g>

                {/* Great Wall Cartographic Battlement Motif in North */}
                <path
                  d="M 426 76 L 456 72 L 494 76 L 538 70 L 584 74 L 630 68 L 672 74"
                  fill="none"
                  stroke="#8c481e"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                  strokeOpacity="0.55"
                />

                {/* Carved Compass Rose (Top-Left Corner) */}
                <g transform="translate(56, 56)" opacity="0.8">
                  <circle cx="0" cy="0" r="22" fill="#f7e7c1" stroke="#7a441e" strokeWidth="2" />
                  <polygon points="0,-18 4,-4 0,-7 -4,-4" fill="#9c2222" />
                  <polygon points="0,18 4,4 0,7 -4,4" fill="#6b361a" />
                  <polygon points="18,0 4,4 7,0 4,-4" fill="#6b361a" />
                  <polygon points="-18,0 -4,4 -7,0 -4,-4" fill="#6b361a" />
                  <circle cx="0" cy="0" r="3" fill="#ffd859" stroke="#4a1410" strokeWidth="1.2" />
                  <text
                    x="0"
                    y="-25"
                    textAnchor="middle"
                    fill="#6b361a"
                    style={{ fontSize: '9px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                  >
                    N
                  </text>
                </g>

                {/* Connecting Chronological Route Segments */}
                {routes.map((seg) => {
                  const d = `M ${seg.x1} ${seg.y1} Q ${seg.cx} ${seg.cy} ${seg.x2} ${seg.y2}`;
                  if (seg.state === 'traversed') {
                    return (
                      <g key={`${seg.fromId}-${seg.toId}`}>
                        <path d={d} fill="none" stroke="#0c4a26" strokeWidth="7" strokeLinecap="round" />
                        <path d={d} fill="none" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
                      </g>
                    );
                  }
                  if (seg.state === 'active') {
                    return (
                      <g key={`${seg.fromId}-${seg.toId}`}>
                        <path
                          d={d}
                          fill="none"
                          stroke="#7c1d16"
                          strokeWidth="6"
                          strokeDasharray="10 7"
                          strokeLinecap="round"
                          className="map-route-march transition-all duration-300"
                        />
                        <path
                          d={d}
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="3"
                          strokeDasharray="10 7"
                          strokeLinecap="round"
                          className="map-route-march transition-all duration-300"
                        />
                      </g>
                    );
                  }
                  return (
                    <path
                      key={`${seg.fromId}-${seg.toId}`}
                      d={d}
                      fill="none"
                      stroke="#9c8056"
                      strokeWidth="3"
                      strokeDasharray="5 7"
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              {/* Accessible Interactive Stage Node Buttons Positioned on Exact Map Coordinates */}
              {nodes.map((node) => {
                const isSelected = node.stageId === selectedNode.stageId;
                const leftPct = (node.x / MAP_VIEWBOX_WIDTH) * 100;
                const topPct = (node.y / MAP_VIEWBOX_HEIGHT) * 100;

                const sealStyles = node.isCurrent
                  ? 'bg-[#b82c22] border-[#4a1410] text-[#fffaf0] shadow-[0_0_0_3px_#ffd859,0_4px_0_#3b150c]'
                  : node.isCompleted
                  ? 'bg-[#15803d] border-[#0c4a26] text-[#fffaf0] shadow-[0_3px_0_#0b381d]'
                  : node.playable
                  ? 'bg-[#b85a1c] border-[#592914] text-[#fffaf0] shadow-[0_3px_0_#3b180b]'
                  : 'bg-[#cbb489] border-[#7d6748] text-[#5c4830]';

                return (
                  <button
                    key={node.stageId}
                    type="button"
                    data-testid={`map-stage-node-${node.stageId + 1}`}
                    data-stage-status={node.status}
                    aria-pressed={isSelected}
                    aria-label={`${node.numberLabel}: ${node.title} (${node.years}) — ${getStatusLabel(node)}`}
                    onClick={() => handleSelectStage(node.stageId)}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                    }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-none transition-[z-index,filter] duration-200 ${
                      isSelected ? 'z-20' : node.isCurrent ? 'z-[15]' : 'z-10'
                    }`}
                  >
                    <div className="relative flex flex-col items-center">
                      {/* Label positioned cleanly above or below node to avoid collisions */}
                      <div
                        className={`hidden sm:flex flex-col items-center px-1.5 py-0.5 border whitespace-nowrap pointer-events-none transition-all duration-200 ease-out ${
                          node.labelSide === 'top'
                            ? 'mb-1.5 order-first group-hover:-translate-y-0.5'
                            : 'mt-1.5 order-last group-hover:translate-y-0.5'
                        } ${
                          isSelected || (isPanningActive && camera.activeStageId === node.stageId)
                            ? 'bg-[#3b1f10] border-[#ffd859] text-[#fffaf0] shadow-[0_2px_0_rgba(20,12,8,0.45)]'
                            : node.playable
                            ? 'bg-[#fff7e2]/95 border-[#8c481e] text-[#3b1f10] group-hover:bg-[#fff2cf] group-hover:border-[#6b3416]'
                            : 'bg-[#e8d5ae]/90 border-[#a38b63] text-[#6e593d]'
                        }`}
                      >
                        <span className="text-[10px] font-display font-bold leading-none">
                          Ato {node.roman}
                        </span>
                        <span
                          className={`text-[9px] font-mono-num leading-tight transition-colors duration-200 ${
                            isSelected || (isPanningActive && camera.activeStageId === node.stageId)
                              ? 'text-[#ffd859]'
                              : 'text-[#7c4722]'
                          }`}
                        >
                          {node.years}
                        </span>
                      </div>

                      {/* Tactile 44×44px Interactive Stage Seal with Pulsing Beacon on Current Stage */}
                      <div className="relative flex items-center justify-center">
                        {node.isCurrent && (
                          <>
                            <span
                              data-testid="current-stage-pulse-ring"
                              aria-hidden="true"
                              className="map-current-pulse-ring pointer-events-none absolute -inset-1.5 border-[3px] border-[#ffd859] bg-[#ffd859]/15"
                            />
                            <span
                              data-testid="current-stage-pulse-echo"
                              aria-hidden="true"
                              className="map-current-pulse-ring-delayed pointer-events-none absolute -inset-1 border-2 border-[#d93829]"
                            />
                          </>
                        )}

                        <div className={node.isCurrent ? 'map-current-seal-breathe' : undefined}>
                          <div
                            data-testid={node.isCurrent ? 'current-stage-seal' : undefined}
                            className={`relative w-9 h-9 sm:w-11 sm:h-11 border-[3px] flex flex-col items-center justify-center transition-all duration-200 ease-out group-hover:scale-110 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-[#ffd859] ${sealStyles} ${
                              isSelected || (isPanningActive && camera.activeStageId === node.stageId)
                                ? 'scale-110 shadow-[0_0_0_3px_#ffd859,0_0_0_5px_#3b1f10,0_5px_0_#24110b]'
                                : ''
                            }`}
                          >
                            <span className="font-display text-xs sm:text-sm font-bold leading-none">
                              {node.roman}
                            </span>
                            <span className="mt-0.5 leading-none">
                              {node.isCurrent ? (
                                <PixelBannerPinIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              ) : node.isCompleted ? (
                                <PixelCheckIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              ) : !node.playable ? (
                                <PixelLockIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              ) : (
                                <span className="block w-1.5 h-1.5 bg-[#ffd859]" aria-hidden="true" />
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
              </div>

              {/* Subtle Live Geographic Pan Readout (visible only while camera is touring China's stages) */}
              {isPanningActive && (
                <div
                  data-testid="map-pan-caption"
                  className="pointer-events-none absolute left-2.5 bottom-2.5 z-30 px-2.5 py-1 bg-[#2b170e]/90 border-2 border-[#d99b38] text-[10px] sm:text-[11px] font-mono-num text-[#fff6df] shadow-[0_2px_0_rgba(18,12,24,0.65)]"
                >
                  <span className="text-[#ffd859] font-bold">
                    {camera.phase === 'settling' ? 'Visão Geral' : `Ato ${cameraActiveNode.roman}`}
                  </span>
                  <span className="mx-1.5 text-[#c99e63]" aria-hidden="true">·</span>
                  <span>
                    {camera.phase === 'settling'
                      ? 'Rota Histórica da China'
                      : `${cameraActiveNode.regionName} (${cameraActiveNode.years})`}
                  </span>
                </div>
              )}
            </div>

            {/* Compact Mobile Stage Selector Strip (Ensures >= 44px touch targets on narrow phones) */}
            <div
              className="mt-2.5 grid grid-cols-7 gap-1 sm:hidden"
              role="group"
              aria-label="Acesso rápido aos atos"
            >
              {nodes.map((node) => {
                const isSelected = node.stageId === selectedNode.stageId;
                return (
                  <button
                    key={node.stageId}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectStage(node.stageId)}
                    className={`relative h-11 border-2 font-display text-xs font-bold flex flex-col items-center justify-center cursor-pointer transition-all duration-200 ease-out active:scale-95 ${
                      isSelected
                        ? 'bg-[#3b1f10] border-[#ffd859] text-[#ffd859] shadow-[0_2px_0_#1e0e08]'
                        : node.isCurrent
                        ? 'bg-[#b82c22] border-[#4a1410] text-[#fffaf0]'
                        : node.isCompleted
                        ? 'bg-[#15803d] border-[#0c4a26] text-[#fffaf0]'
                        : node.playable
                        ? 'bg-[#fff5dc] border-[#8c481e] text-[#3b1f10]'
                        : 'bg-[#d8c49a] border-[#967f5a] text-[#6e593d]'
                    }`}
                  >
                    {node.isCurrent && (
                      <span
                        aria-hidden="true"
                        className="map-current-pulse-ring pointer-events-none absolute -inset-0.5 border-2 border-[#ffd859]"
                      />
                    )}
                    <span className="relative">{node.roman}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Stage Detail & Replay Action Bar */}
          <div
            data-testid="map-stage-inspector"
            className="px-4 py-4 sm:px-6 sm:py-4 bg-[#f6e4bc] border-t-[3px] border-[#8c481e] flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div key={selectedNode.stageId} className="map-inspector-enter min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-num font-bold">
                <span className="text-[#9c3222]">{selectedNode.numberLabel}</span>
                <span className="text-[#9e7442]" aria-hidden="true">·</span>
                <span className="text-[#5c361d]">{selectedNode.years}</span>
                <span className="text-[#9e7442]" aria-hidden="true">·</span>
                <span className="text-[#5c361d]">{selectedNode.regionName}</span>
                <span className="text-[#9e7442]" aria-hidden="true">·</span>
                <span
                  data-testid="inspector-status-label"
                  className={
                    selectedNode.isCurrent
                      ? 'text-[#b82c22]'
                      : selectedNode.isCompleted
                      ? 'text-[#15803d]'
                      : selectedNode.playable
                      ? 'text-[#b85a1c]'
                      : 'text-[#7a6345]'
                  }
                >
                  {getStatusLabel(selectedNode)}
                </span>
              </div>

              <h3 className="font-display text-lg sm:text-xl font-bold text-[#3b1f10] mt-0.5 leading-snug">
                {selectedNode.title}
              </h3>

              <p className="text-xs sm:text-sm font-medium text-[#543018] mt-0.5">
                {selectedNode.subtitle}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#5c361d]">
                <span>
                  Chefe: <strong className="text-[#3b1f10]">{selectedNode.bossName}</strong>
                </span>
                <span className="text-[#9e7442]" aria-hidden="true">·</span>
                <span>
                  Arma: <strong className="text-[#3b1f10]">{selectedNode.weaponName}</strong>
                </span>
                <span className="text-[#9e7442]" aria-hidden="true">·</span>
                <span className="font-mono-num">
                  Pergaminhos:{' '}
                  <strong className="text-[#7c1d16]">
                    {selectedNode.scrollsCollected}/{selectedNode.scrollsTotal}
                  </strong>
                </span>
              </div>
            </div>

            {/* Action Buttons (Replay / Play / Continue / Locked) */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
              {isSameActivePlayingStage ? (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="sv-btn-primary px-5 py-2.5 text-xs sm:text-sm font-display font-bold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd859]"
                  >
                    Continuar Ato {selectedNode.roman}
                  </button>
                  <button
                    type="button"
                    data-testid="map-replay-button"
                    onClick={() => onPlayStage(selectedNode.stageId)}
                    className="sv-btn-wood px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd859]"
                  >
                    Rejogar do Início
                  </button>
                </>
              ) : selectedNode.isReplayable ? (
                <button
                  type="button"
                  data-testid="map-replay-button"
                  onClick={() => onPlayStage(selectedNode.stageId)}
                  className="sv-btn-primary px-5 py-2.5 text-xs sm:text-sm font-display font-bold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd859]"
                >
                  Rejogar Ato {selectedNode.roman}
                </button>
              ) : selectedNode.playable ? (
                <button
                  type="button"
                  data-testid="map-play-button"
                  onClick={() => onPlayStage(selectedNode.stageId)}
                  className="sv-btn-primary px-5 py-2.5 text-xs sm:text-sm font-display font-bold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd859]"
                >
                  Jogar Ato {selectedNode.roman}
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="px-4 py-2.5 text-xs sm:text-sm font-bold bg-[#d4c097] border-2 border-[#9e8660] text-[#756042] cursor-not-allowed whitespace-nowrap"
                >
                  Conclua o Ato anterior
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
