export type ScreenLayoutMode = 'desktop' | 'mobile-portrait' | 'mobile-landscape';

export interface ViewportLayout {
  mode: ScreenLayoutMode;
  width: number;
  height: number;
  isTouch: boolean;
  showTouchControls: boolean;
  useHandheldSplit: boolean;
}

export interface CanvasMetrics {
  logicalW: number;
  logicalH: number;
  canvasW: number;
  canvasH: number;
  pixelScale: number;
}

/**
 * Classifies the active viewport into Desktop, Mobile Portrait (handheld split-screen),
 * or Mobile Landscape (full-bleed widescreen with slim HUD + floating touch overlay).
 */
export function classifyViewportLayout(
  width: number,
  height: number,
  isCoarsePointer: boolean
): ViewportLayout {
  const safeW = Math.max(240, Math.round(width));
  const safeH = Math.max(240, Math.round(height));
  const isPortrait = safeH > safeW;
  const isPortraitMobile = safeW < 768 && isPortrait;
  const isLandscapeMobile = safeH <= 540 && safeW > safeH;

  const mode: ScreenLayoutMode = isPortraitMobile
    ? 'mobile-portrait'
    : isLandscapeMobile
    ? 'mobile-landscape'
    : 'desktop';

  const showTouchControls = isPortraitMobile || isLandscapeMobile || isCoarsePointer;
  // Handheld split-screen keeps top HUD and bottom touch deck completely outside the game screen
  // on portrait phones so thumbs never block Lin, pits, or enemies and the viewport stays landscape-friendly.
  const useHandheldSplit = isPortraitMobile;

  return {
    mode,
    width: safeW,
    height: safeH,
    isTouch: isCoarsePointer,
    showTouchControls,
    useHandheldSplit,
  };
}

/**
 * Computes exact 1:1 square-pixel canvas dimensions for any container aspect ratio.
 * Eliminates asymmetric width clamps that previously stretched sprites or left blank sky seams.
 */
export function computeCanvasMetrics(
  containerW: number,
  containerH: number,
  logicalH = 680,
  pixelScale = 0.5
): CanvasMetrics {
  const safeW = Math.max(160, Math.floor(containerW));
  const safeH = Math.max(160, Math.floor(containerH));
  const aspect = safeW / safeH;

  // Keep exact container aspect ratio so pixels are always 1:1 square (round moon, crisp sprites, full sky)
  const logicalW = Math.max(240, Math.round(logicalH * aspect));
  const canvasW = Math.max(120, Math.round(logicalW * pixelScale));
  const canvasH = Math.max(120, Math.round(logicalH * pixelScale));

  return {
    logicalW,
    logicalH,
    canvasW,
    canvasH,
    pixelScale,
  };
}
