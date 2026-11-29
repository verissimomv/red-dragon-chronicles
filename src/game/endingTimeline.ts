export interface EndingEraSpec {
  id: number;
  year: string;
  title: string;
  caption: string;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  horizonGlow: string;
  waterDeep: string;
  waterLight: string;
  mountainFar: string;
  mountainNear: string;
  sunCore: string;
  sunHalo: string;
  accentSpark: string;
}

export const ENDING_ERAS: readonly EndingEraSpec[] = [
  {
    id: 0,
    year: '1839',
    title: 'O Império e Cantão',
    caption: 'Das águas brumosas do sul, a primeira centelha desperta no horizonte.',
    skyTop: '#16142c',
    skyMid: '#2f2347',
    skyLow: '#7d3948',
    horizonGlow: '#d96b43',
    waterDeep: '#152038',
    waterLight: '#493c5e',
    mountainFar: '#271d3a',
    mountainNear: '#1b1429',
    sunCore: '#ffd98a',
    sunHalo: '#e86f43',
    accentSpark: '#f4a261',
  },
  {
    id: 1,
    year: '1919',
    title: 'A República e o Despertar',
    caption: 'Nos trilhos e praças estudantis, uma nova consciência toma forma.',
    skyTop: '#211c3b',
    skyMid: '#4c2c4c',
    skyLow: '#a84a45',
    horizonGlow: '#f08b49',
    waterDeep: '#1c2842',
    waterLight: '#6e4959',
    mountainFar: '#352642',
    mountainNear: '#23192e',
    sunCore: '#ffe099',
    sunHalo: '#f08546',
    accentSpark: '#fbbf24',
  },
  {
    id: 2,
    year: '1935',
    title: 'A Longa Marcha',
    caption: 'Picos nevados e pontes de ferro resistem sob a aurora nas montanhas.',
    skyTop: '#243152',
    skyMid: '#5a4668',
    skyLow: '#c96f5b',
    horizonGlow: '#f7a563',
    waterDeep: '#223654',
    waterLight: '#8a6c7a',
    mountainFar: '#3d4d6e',
    mountainNear: '#26344d',
    sunCore: '#ffebad',
    sunHalo: '#f59e5b',
    accentSpark: '#bae6fd',
  },
  {
    id: 3,
    year: '1949',
    title: 'O Campo e a Forja',
    caption: 'Os terraços de arroz e os altos-fornos erguem os alicerces da nação.',
    skyTop: '#2b4063',
    skyMid: '#6f5568',
    skyLow: '#db8753',
    horizonGlow: '#ffbe6b',
    waterDeep: '#254257',
    waterLight: '#9c7863',
    mountainFar: '#3c4c48',
    mountainNear: '#2a3832',
    sunCore: '#fff1bd',
    sunHalo: '#f5b056',
    accentSpark: '#fde047',
  },
  {
    id: 4,
    year: '1971',
    title: 'Memória Preservada',
    caption: 'Mesmo em meio à tempestade, livros e ciência atravessam a madrugada.',
    skyTop: '#33294d',
    skyMid: '#7d3d4a',
    skyLow: '#d97648',
    horizonGlow: '#ffbd69',
    waterDeep: '#2b2540',
    waterLight: '#94534d',
    mountainFar: '#452b3b',
    mountainNear: '#2e1d29',
    sunCore: '#ffefc2',
    sunHalo: '#f79b4f',
    accentSpark: '#fca5a5',
  },
  {
    id: 5,
    year: '1988',
    title: 'O Laboratório Costeiro',
    caption: 'Os guindastes do litoral abrem portos e pontes para o mundo inteiro.',
    skyTop: '#264d78',
    skyMid: '#5982a6',
    skyLow: '#e0a569',
    horizonGlow: '#ffd480',
    waterDeep: '#1d4466',
    waterLight: '#7da8bd',
    mountainFar: '#365873',
    mountainNear: '#243e54',
    sunCore: '#fff7d1',
    sunHalo: '#ffd06b',
    accentSpark: '#7dd3fc',
  },
  {
    id: 6,
    year: '2035',
    title: 'O Horizonte 2035',
    caption: 'Tradição e futuro se encontram sob o sol pleno de um novo ciclo.',
    skyTop: '#1f497d',
    skyMid: '#4f86b8',
    skyLow: '#f0b873',
    horizonGlow: '#ffe699',
    waterDeep: '#1b476e',
    waterLight: '#7ac7cc',
    mountainFar: '#2e5778',
    mountainNear: '#1d3954',
    sunCore: '#fffbe0',
    sunHalo: '#ffdf78',
    accentSpark: '#5eead4',
  },
] as const;

export const ENDING_TIMELINE = {
  fadeInDuration: 1.4,
  eraDuration: 3.5,
  eraCount: ENDING_ERAS.length,
  erasTotalDuration: 3.5 * ENDING_ERAS.length, // 24.5s
  dissipateDuration: 4.0, // 24.5s -> 28.5s
  thankYouDuration: 5.5, // 28.5s -> 34.0s
  fadeToTitleDuration: 1.4, // 34.0s -> 35.4s
  get dissipateStart(): number {
    return this.erasTotalDuration;
  },
  get thankYouStart(): number {
    return this.erasTotalDuration + this.dissipateDuration;
  },
  get fadeToTitleStart(): number {
    return this.erasTotalDuration + this.dissipateDuration + this.thankYouDuration;
  },
  get totalDuration(): number {
    return (
      this.erasTotalDuration +
      this.dissipateDuration +
      this.thankYouDuration +
      this.fadeToTitleDuration
    );
  },
} as const;

export type EndingStage =
  | 'fade_in'
  | 'eras'
  | 'dissipate'
  | 'thank_you'
  | 'fade_to_title'
  | 'done';

export interface EndingFrameState {
  elapsed: number;
  stage: EndingStage;
  eraIndex: number;
  prevEraIndex: number;
  /** 0..1 visual blend from prevEraIndex into eraIndex */
  eraBlend: number;
  /** 0..1 intensity of protagonist transmutation aura at era boundary */
  transmutePulse: number;
  /** 0..1 continuous rising sun elevation across the 7 eras */
  sunProgress: number;
  /** 0..1 initial fade-in from dark */
  fadeInAlpha: number;
  /** 0..1 pixel-art dissipation into dark background */
  dissipateProgress: number;
  /** 0..1 visibility of "Obrigado por jogar" closing card */
  thankYouOpacity: number;
  /** 0..1 visibility of era caption banner */
  captionOpacity: number;
  done: boolean;
}

function clamp01(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

export function evaluateEndingState(rawElapsedSec: number): EndingFrameState {
  const elapsed = Math.max(0, rawElapsedSec);
  const {
    fadeInDuration,
    eraDuration,
    eraCount,
    dissipateStart,
    dissipateDuration,
    thankYouStart,
    fadeToTitleStart,
    fadeToTitleDuration,
    totalDuration,
  } = ENDING_TIMELINE;

  const fadeInAlpha = smoothstep(elapsed / fadeInDuration);
  const sunProgress = smoothstep(Math.min(1, elapsed / (dissipateStart + 1.2)));

  // Active era & transition blend
  const rawEraPos = Math.min(eraCount - 0.0001, elapsed / eraDuration);
  const eraIndex = Math.max(0, Math.min(eraCount - 1, Math.floor(rawEraPos)));
  const localEraT = elapsed - eraIndex * eraDuration;
  const transitionWindow = 0.85;

  let prevEraIndex = eraIndex;
  let eraBlend = 1;
  let transmutePulse = 0;

  if (eraIndex > 0 && localEraT < transitionWindow) {
    prevEraIndex = eraIndex - 1;
    eraBlend = smoothstep(localEraT / transitionWindow);
    // Bell-shaped transmutation shimmer peaking right as protagonists morph
    transmutePulse = Math.sin(clamp01(localEraT / transitionWindow) * Math.PI);
  }

  // Dissipation into dark background (24.5s -> 28.5s)
  const dissipateProgress =
    elapsed < dissipateStart ? 0 : smoothstep((elapsed - dissipateStart) / dissipateDuration);

  // Caption fades in at start, subtly dips between eras, and vanishes during dissipation
  let captionOpacity = fadeInAlpha;
  if (elapsed >= dissipateStart) {
    captionOpacity *= 1 - smoothstep((elapsed - dissipateStart) / 1.4);
  } else if (eraIndex > 0 && localEraT < 0.32) {
    captionOpacity *= 0.45 + 0.55 * (localEraT / 0.32);
  }

  // "Obrigado por jogar" emergence & fade-out to Title Screen
  let thankYouOpacity = 0;
  if (elapsed >= thankYouStart && elapsed < fadeToTitleStart) {
    thankYouOpacity = smoothstep((elapsed - thankYouStart) / 1.15);
  } else if (elapsed >= fadeToTitleStart && elapsed < totalDuration) {
    thankYouOpacity = 1 - smoothstep((elapsed - fadeToTitleStart) / fadeToTitleDuration);
  }

  let stage: EndingStage;
  if (elapsed >= totalDuration) {
    stage = 'done';
  } else if (elapsed >= fadeToTitleStart) {
    stage = 'fade_to_title';
  } else if (elapsed >= thankYouStart) {
    stage = 'thank_you';
  } else if (elapsed >= dissipateStart) {
    stage = 'dissipate';
  } else if (elapsed < fadeInDuration) {
    stage = 'fade_in';
  } else {
    stage = 'eras';
  }

  return {
    elapsed,
    stage,
    eraIndex,
    prevEraIndex,
    eraBlend,
    transmutePulse,
    sunProgress,
    fadeInAlpha,
    dissipateProgress,
    thankYouOpacity,
    captionOpacity: clamp01(captionOpacity),
    done: elapsed >= totalDuration,
  };
}

function parseColor(color: string): [number, number, number] {
  if (color.startsWith('rgb')) {
    const m = color.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  }
  const clean = color.replace('#', '');
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

export function lerpHexColor(a: string, b: string, t: number): string {
  const c = clamp01(t);
  const [ar, ag, ab] = parseColor(a);
  const [br, bg, bb] = parseColor(b);
  const r = ar + (br - ar) * c;
  const g = ag + (bg - ag) * c;
  const bl = ab + (bb - ab) * c;
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(bl)}`;
}
