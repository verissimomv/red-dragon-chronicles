import { HISTORICAL_SCROLLS } from './historicalScrolls';
import { STAGE_META } from './levels';
import type { StageId } from './types';
import { getStageWeapon } from './weapons';

export type StageNodeStatus = 'completed' | 'current' | 'unlocked' | 'locked';

export interface MapStageCoord {
  readonly x: number;
  readonly y: number;
  readonly regionName: string;
  readonly labelSide: 'top' | 'bottom';
}

export interface MapStageNode {
  readonly stageId: StageId;
  readonly numberLabel: string;
  readonly roman: string;
  readonly years: string;
  readonly title: string;
  readonly subtitle: string;
  readonly bossName: string;
  readonly weaponName: string;
  readonly regionName: string;
  readonly x: number;
  readonly y: number;
  readonly labelSide: 'top' | 'bottom';
  readonly status: StageNodeStatus;
  readonly isCurrent: boolean;
  readonly isCompleted: boolean;
  readonly playable: boolean;
  readonly isReplayable: boolean;
  readonly scrollsCollected: number;
  readonly scrollsTotal: number;
}

export interface MapRouteSegment {
  readonly fromId: StageId;
  readonly toId: StageId;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly cx: number;
  readonly cy: number;
  readonly state: 'traversed' | 'active' | 'locked';
}

export interface JourneyProgressSummary {
  readonly completedCount: number;
  readonly unlockedCount: number;
  readonly totalStages: number;
  readonly percentComplete: number;
  readonly totalScrollsCollected: number;
  readonly totalScrolls: number;
}

export const MAP_VIEWBOX_WIDTH = 920;
export const MAP_VIEWBOX_HEIGHT = 420;

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

/**
 * Calibrated coordinates on the 920×420 Historical China Parchment Map,
 * tracing the chronological & geographical journey from Canton (1839)
 * through Peking/Shanghai (1919), the Western Long March (1935), the Central
 * Plains (1949), Imperial Beijing (1966), Shenzhen/Hong Kong (1978), to the
 * Eastern Coastal Innovation Corridor (2035).
 */
export const STAGE_MAP_COORDS: Record<StageId, MapStageCoord> = {
  0: { x: 118, y: 318, regionName: 'Cantão · Rio das Pérolas', labelSide: 'bottom' },
  1: { x: 242, y: 158, regionName: 'Pequim & Xangai', labelSide: 'top' },
  2: { x: 356, y: 274, regionName: 'Luding & Yan\'an', labelSide: 'bottom' },
  3: { x: 482, y: 184, regionName: 'Planície Central', labelSide: 'top' },
  4: { x: 604, y: 112, regionName: 'Pequim · Arquivos', labelSide: 'top' },
  5: { x: 688, y: 316, regionName: 'Shenzhen & Hong Kong', labelSide: 'bottom' },
  6: { x: 816, y: 194, regionName: 'Corredor Costeiro 2035', labelSide: 'top' },
};

export interface BuildMapNodesInput {
  currentStageId: StageId;
  highestUnlockedStage: StageId;
  completedStageIds: readonly StageId[];
  collectedScrollIds: readonly string[];
  isPlaying?: boolean;
}

/**
 * Builds the 7 interactive historical stage map nodes with explicit status,
 * replay eligibility, regional coordinates, and per-stage scroll completion.
 */
export function buildHistoricalMapNodes(input: BuildMapNodesInput): MapStageNode[] {
  const completedSet = new Set<StageId>(input.completedStageIds);
  // Any stage strictly before the highest unlocked frontier was cleared to unlock the next Act
  for (let id = 0; id < input.highestUnlockedStage; id++) {
    completedSet.add(id as StageId);
  }
  const scrollSet = new Set<string>(input.collectedScrollIds);

  // If on the title screen (not actively inside a stage), highlight the furthest unlocked frontier as current
  const activeStageId: StageId = input.isPlaying ? input.currentStageId : input.highestUnlockedStage;

  return STAGE_META.map((meta) => {
    const coord = STAGE_MAP_COORDS[meta.id];
    const isCompleted = completedSet.has(meta.id);
    const isCurrent = meta.id === activeStageId;
    const playable = meta.id <= input.highestUnlockedStage || isCompleted;

    let status: StageNodeStatus;
    if (isCurrent) {
      status = 'current';
    } else if (isCompleted) {
      status = 'completed';
    } else if (playable) {
      status = 'unlocked';
    } else {
      status = 'locked';
    }

    const stageScrolls = HISTORICAL_SCROLLS[meta.id];
    const scrollsCollected = stageScrolls.filter((sc) => scrollSet.has(sc.id)).length;
    const weaponName = getStageWeapon(meta.id).name;

    return {
      stageId: meta.id,
      numberLabel: meta.numberLabel,
      roman: ROMAN_NUMERALS[meta.id],
      years: meta.years,
      title: meta.title,
      subtitle: meta.subtitle,
      bossName: meta.bossName,
      weaponName,
      regionName: coord.regionName,
      x: coord.x,
      y: coord.y,
      labelSide: coord.labelSide,
      status,
      isCurrent,
      isCompleted,
      playable,
      isReplayable: isCompleted,
      scrollsCollected,
      scrollsTotal: stageScrolls.length,
    };
  });
}

/**
 * Builds curved cartographic route segments linking consecutive historical Acts.
 */
export function buildRouteSegments(nodes: readonly MapStageNode[]): MapRouteSegment[] {
  const segments: MapRouteSegment[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    const arcLift = i % 2 === 0 ? -24 : 22;

    let state: MapRouteSegment['state'] = 'locked';
    if (a.isCompleted && b.playable) {
      state = 'traversed';
    } else if (a.playable && (a.isCurrent || b.playable)) {
      state = 'active';
    }

    segments.push({
      fromId: a.stageId,
      toId: b.stageId,
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      cx: midX,
      cy: midY + arcLift,
      state,
    });
  }
  return segments;
}

/**
 * Computes overall campaign journey progress across all historical Acts and scrolls.
 */
export function computeJourneyProgressSummary(
  nodes: readonly MapStageNode[]
): JourneyProgressSummary {
  const totalStages = nodes.length;
  const completedCount = nodes.filter((n) => n.isCompleted).length;
  const unlockedCount = nodes.filter((n) => n.playable).length;
  const percentComplete = totalStages > 0 ? Math.round((completedCount / totalStages) * 100) : 0;
  const totalScrollsCollected = nodes.reduce((acc, n) => acc + n.scrollsCollected, 0);
  const totalScrolls = nodes.reduce((acc, n) => acc + n.scrollsTotal, 0);

  return {
    completedCount,
    unlockedCount,
    totalStages,
    percentComplete,
    totalScrollsCollected,
    totalScrolls,
  };
}

export type MapCameraPhase = 'panning' | 'settling' | 'overview' | 'focus';

export interface MapCameraState {
  readonly scale: number;
  readonly txPct: number;
  readonly tyPct: number;
  readonly activeStageId: StageId;
  readonly phase: MapCameraPhase;
  readonly progress: number;
  readonly done: boolean;
  readonly totalDurationMs: number;
}

export interface CameraPanOptions {
  readonly zoomScale?: number;
  readonly holdStartMs?: number;
  readonly hopDurationMs?: number;
  readonly holdEndMs?: number;
  readonly settleDurationMs?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes percentage translation (txPct, tyPct) for `transform: scale(scale) translate(txPct%, tyPct%)`
 * with `transform-origin: 50% 50%`, strictly clamped so the parchment map edges never pull inside the frame.
 */
export function computeClampedCameraForPoint(
  x: number,
  y: number,
  scale: number
): { scale: number; txPct: number; tyPct: number } {
  const safeScale = Math.max(1, scale);
  if (safeScale <= 1.0001) {
    return { scale: 1, txPct: 0, tyPct: 0 };
  }
  const u = clamp(x / MAP_VIEWBOX_WIDTH, 0, 1);
  const v = clamp(y / MAP_VIEWBOX_HEIGHT, 0, 1);
  const maxOffsetPct = 50 * (1 - 1 / safeScale);
  const txPct = clamp((0.5 - u) * 100, -maxOffsetPct, maxOffsetPct);
  const tyPct = clamp((0.5 - v) * 100, -maxOffsetPct, maxOffsetPct);
  return { scale: safeScale, txPct, tyPct };
}

/**
 * Builds the chronological sequence of stage IDs the opening camera tour pans across,
 * starting at Act I (Canton, 1839) and progressing through China's history up to `targetStageId`.
 */
export function buildOpeningPanWaypoints(targetStageId: StageId): StageId[] {
  const end = clamp(targetStageId, 0, 6);
  const waypoints: StageId[] = [];
  for (let id = 0; id <= end; id++) {
    waypoints.push(id as StageId);
  }
  return waypoints;
}

/**
 * Evaluates the opening geographic camera-pan timeline at `elapsedMs`.
 * Smoothly glides from Act I across each intermediate historical stage to the active stage,
 * holds briefly to spotlight the pulsing current seal, then pulls back to the full China overview.
 */
export function evaluateOpeningCameraPan(
  waypoints: readonly StageId[],
  elapsedMs: number,
  options: CameraPanOptions = {}
): MapCameraState {
  const safeWaypoints: readonly StageId[] = waypoints.length > 0 ? waypoints : [0];
  const finalStageId = safeWaypoints[safeWaypoints.length - 1];
  const hops = Math.max(0, safeWaypoints.length - 1);

  const zoomScale = options.zoomScale ?? 1.62;
  const holdStartMs = options.holdStartMs ?? 220;
  // Keep multi-Act sweeps brisk so even a 7-Act completed journey completes in ~3.2s
  const defaultHopMs = hops > 0 ? clamp(Math.round(1680 / hops), 320, 560) : 420;
  const hopDurationMs = options.hopDurationMs ?? defaultHopMs;
  const holdEndMs = options.holdEndMs ?? 380;
  const settleDurationMs = options.settleDurationMs ?? 560;

  // Single-stage save (Act I only): perform a brief zoom-in onto Canton, hold, then pull out to full China overview
  if (hops === 0) {
    const zoomInMs = 460;
    const totalDurationMs = zoomInMs + holdEndMs + settleDurationMs;
    const t = Math.max(0, elapsedMs);
    const targetCoord = STAGE_MAP_COORDS[finalStageId];
    const zoomed = computeClampedCameraForPoint(targetCoord.x, targetCoord.y, zoomScale);

    if (t >= totalDurationMs) {
      return {
        scale: 1,
        txPct: 0,
        tyPct: 0,
        activeStageId: finalStageId,
        phase: 'overview',
        progress: 1,
        done: true,
        totalDurationMs,
      };
    }
    if (t < zoomInMs) {
      const k = easeInOutCubic(t / zoomInMs);
      return {
        scale: lerp(1.12, zoomed.scale, k),
        txPct: lerp(0, zoomed.txPct, k),
        tyPct: lerp(0, zoomed.tyPct, k),
        activeStageId: finalStageId,
        phase: 'panning',
        progress: t / totalDurationMs,
        done: false,
        totalDurationMs,
      };
    }
    if (t < zoomInMs + holdEndMs) {
      return {
        scale: zoomed.scale,
        txPct: zoomed.txPct,
        tyPct: zoomed.tyPct,
        activeStageId: finalStageId,
        phase: 'panning',
        progress: t / totalDurationMs,
        done: false,
        totalDurationMs,
      };
    }
    const settleT = easeInOutCubic((t - zoomInMs - holdEndMs) / settleDurationMs);
    return {
      scale: lerp(zoomed.scale, 1, settleT),
      txPct: lerp(zoomed.txPct, 0, settleT),
      tyPct: lerp(zoomed.tyPct, 0, settleT),
      activeStageId: finalStageId,
      phase: 'settling',
      progress: t / totalDurationMs,
      done: false,
      totalDurationMs,
    };
  }

  const panDurationMs = hops * hopDurationMs;
  const panEndMs = holdStartMs + panDurationMs;
  const settleStartMs = panEndMs + holdEndMs;
  const totalDurationMs = settleStartMs + settleDurationMs;
  const t = Math.max(0, elapsedMs);

  const firstCoord = STAGE_MAP_COORDS[safeWaypoints[0]];
  const lastCoord = STAGE_MAP_COORDS[finalStageId];
  const startCam = computeClampedCameraForPoint(firstCoord.x, firstCoord.y, zoomScale);
  const endCam = computeClampedCameraForPoint(lastCoord.x, lastCoord.y, zoomScale);

  if (t >= totalDurationMs) {
    return {
      scale: 1,
      txPct: 0,
      tyPct: 0,
      activeStageId: finalStageId,
      phase: 'overview',
      progress: 1,
      done: true,
      totalDurationMs,
    };
  }

  if (t < holdStartMs) {
    return {
      scale: startCam.scale,
      txPct: startCam.txPct,
      tyPct: startCam.tyPct,
      activeStageId: safeWaypoints[0],
      phase: 'panning',
      progress: t / totalDurationMs,
      done: false,
      totalDurationMs,
    };
  }

  if (t < panEndMs) {
    const panElapsed = t - holdStartMs;
    const rawSeg = panElapsed / hopDurationMs;
    const segIdx = Math.min(hops - 1, Math.floor(rawSeg));
    const localT = easeInOutCubic(rawSeg - segIdx);

    const fromId = safeWaypoints[segIdx];
    const toId = safeWaypoints[segIdx + 1];
    const fromCam = computeClampedCameraForPoint(
      STAGE_MAP_COORDS[fromId].x,
      STAGE_MAP_COORDS[fromId].y,
      zoomScale
    );
    const toCam = computeClampedCameraForPoint(
      STAGE_MAP_COORDS[toId].x,
      STAGE_MAP_COORDS[toId].y,
      zoomScale
    );

    return {
      scale: zoomScale,
      txPct: lerp(fromCam.txPct, toCam.txPct, localT),
      tyPct: lerp(fromCam.tyPct, toCam.tyPct, localT),
      activeStageId: localT >= 0.55 ? toId : fromId,
      phase: 'panning',
      progress: t / totalDurationMs,
      done: false,
      totalDurationMs,
    };
  }

  if (t < settleStartMs) {
    return {
      scale: endCam.scale,
      txPct: endCam.txPct,
      tyPct: endCam.tyPct,
      activeStageId: finalStageId,
      phase: 'panning',
      progress: t / totalDurationMs,
      done: false,
      totalDurationMs,
    };
  }

  const settleT = easeInOutCubic((t - settleStartMs) / settleDurationMs);
  return {
    scale: lerp(endCam.scale, 1, settleT),
    txPct: lerp(endCam.txPct, 0, settleT),
    tyPct: lerp(endCam.tyPct, 0, settleT),
    activeStageId: finalStageId,
    phase: 'settling',
    progress: t / totalDurationMs,
    done: false,
    totalDurationMs,
  };
}

