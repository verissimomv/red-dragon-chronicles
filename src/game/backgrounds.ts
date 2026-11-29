import type { StageId } from './types';

export type ParallaxLayerKind =
  | 'clouds'
  | 'birds'
  | 'far_hills'
  | 'snow_mountains_far'
  | 'snow_mountains_mid'
  | 'snow_foothills'
  | 'snow_foreground_drifts'
  | 'canton_warships'
  | 'canton_pagodas'
  | 'canton_water_junks'
  | 'beijing_gates'
  | 'beijing_viaduct'
  | 'beijing_rooftops'
  | 'rice_terraces_mid'
  | 'rice_terraces_near'
  | 'blast_furnaces'
  | 'village_cottages'
  | 'campus_skyline'
  | 'university_libraries'
  | 'dazibao_courtyards'
  | 'campus_fences'
  | 'shenzhen_cranes'
  | 'port_containers'
  | 'coastal_bay_water'
  | 'shanghai_landmarks'
  | 'neon_skyscrapers'
  | 'maglev_skyway'
  | 'ecotech_promenade';

export interface CelestialSpec {
  kind: 'harvest_moon' | 'dusk_sun' | 'alpine_sun' | 'autumn_sun' | 'storm_sun' | 'coastal_sunrise' | 'starfield_satellites';
  scrollSpeed: number;
  xRatio: number;
  yRatio: number;
  primaryColor: string;
  glowColor: string;
  hasStars?: boolean;
  starCount?: number;
}

export interface ParallaxLayerSpec {
  id: string;
  kind: ParallaxLayerKind;
  scrollSpeed: number;
  driftSpeed: number;
  spacing: number;
  yRatio: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
}

export interface ActBackgroundConfig {
  stageId: StageId;
  themeName: string;
  skyBands: string[];
  horizonMistColor: string;
  celestial: CelestialSpec;
  layers: ParallaxLayerSpec[];
}

/**
 * Pure parallax wrapping math: computes a positive wrapped offset in [0, wrapSpan)
 * for any camera X position, layer scroll multiplier, elapsed time, and ambient drift speed.
 */
export function computeParallaxOffset(
  cameraX: number,
  scrollSpeed: number,
  time: number,
  driftSpeed: number,
  wrapSpan: number
): number {
  if (!Number.isFinite(wrapSpan) || wrapSpan <= 0) return 0;
  const raw = cameraX * scrollSpeed + time * driftSpeed;
  return ((raw % wrapSpan) + wrapSpan) % wrapSpan;
}

export const ACT_BACKGROUNDS: Record<StageId, ActBackgroundConfig> = {
  // ACT I (1839–1900): O Eclipse de Cantão — Stardew cozy lantern-lit harbor night
  0: {
    stageId: 0,
    themeName: 'Canton Harvest Moon Harbor',
    skyBands: ['#161730', '#202245', '#2d3059', '#3f3f6b', '#524d78', '#685b80'],
    horizonMistColor: 'rgba(130, 122, 168, 0.16)',
    celestial: {
      kind: 'harvest_moon',
      scrollSpeed: 0.02,
      xRatio: 0.76,
      yRatio: 0.2,
      primaryColor: '#fae1a5',
      glowColor: 'rgba(255, 224, 152, 0.18)',
      hasStars: true,
      starCount: 36,
    },
    layers: [
      {
        id: 'act1-clouds',
        kind: 'clouds',
        scrollSpeed: 0.06,
        driftSpeed: 5.5,
        spacing: 360,
        yRatio: 0.12,
        primaryColor: '#3f406e',
        secondaryColor: '#2a2b52',
      },
      {
        id: 'act1-hills',
        kind: 'far_hills',
        scrollSpeed: 0.13,
        driftSpeed: 0,
        spacing: 168,
        yRatio: 0.61,
        primaryColor: '#232645',
        secondaryColor: '#373a66',
        accentColor: '#4c5182',
      },
      {
        id: 'act1-warships',
        kind: 'canton_warships',
        scrollSpeed: 0.27,
        driftSpeed: 1.5,
        spacing: 470,
        yRatio: 0.61,
        primaryColor: '#3a4663',
        secondaryColor: '#607194',
        accentColor: '#ffd257',
      },
      {
        id: 'act1-pagodas',
        kind: 'canton_pagodas',
        scrollSpeed: 0.45,
        driftSpeed: 0,
        spacing: 330,
        yRatio: 0.72,
        primaryColor: '#47302e',
        secondaryColor: '#2f4061',
        accentColor: '#f7b94f',
      },
      {
        id: 'act1-water-junks',
        kind: 'canton_water_junks',
        scrollSpeed: 0.62,
        driftSpeed: 4,
        spacing: 420,
        yRatio: 0.75,
        primaryColor: '#1b3554',
        secondaryColor: '#3b648f',
        accentColor: '#fae1a5',
      },
    ],
  },

  // ACT II (1911–1927): A República Fragmentada — Beijing Amber-Plum Dusk & Railways
  1: {
    stageId: 1,
    themeName: 'Beijing Dusk & Warlord Railways',
    skyBands: ['#221a36', '#3c284a', '#64384c', '#99504a', '#c97a54', '#e6a86e'],
    horizonMistColor: 'rgba(235, 168, 112, 0.18)',
    celestial: {
      kind: 'dusk_sun',
      scrollSpeed: 0.02,
      xRatio: 0.72,
      yRatio: 0.24,
      primaryColor: '#ffd98a',
      glowColor: 'rgba(255, 206, 128, 0.22)',
      hasStars: true,
      starCount: 16,
    },
    layers: [
      {
        id: 'act2-clouds',
        kind: 'clouds',
        scrollSpeed: 0.06,
        driftSpeed: 6.5,
        spacing: 360,
        yRatio: 0.11,
        primaryColor: '#e3a688',
        secondaryColor: '#8f555c',
      },
      {
        id: 'act2-birds',
        kind: 'birds',
        scrollSpeed: 0.1,
        driftSpeed: 18,
        spacing: 520,
        yRatio: 0.22,
        primaryColor: '#3b2436',
        secondaryColor: '#5c384a',
      },
      {
        id: 'act2-hills',
        kind: 'far_hills',
        scrollSpeed: 0.15,
        driftSpeed: 0,
        spacing: 190,
        yRatio: 0.64,
        primaryColor: '#382a40',
        secondaryColor: '#543c52',
      },
      {
        id: 'act2-gates',
        kind: 'beijing_gates',
        scrollSpeed: 0.28,
        driftSpeed: 0,
        spacing: 420,
        yRatio: 0.72,
        primaryColor: '#593332',
        secondaryColor: '#a35b2a',
        accentColor: '#f7e6bf',
      },
      {
        id: 'act2-viaduct',
        kind: 'beijing_viaduct',
        scrollSpeed: 0.46,
        driftSpeed: 0,
        spacing: 190,
        yRatio: 0.77,
        primaryColor: '#261a18',
        secondaryColor: '#45312c',
        accentColor: '#e08b46',
      },
      {
        id: 'act2-rooftops',
        kind: 'beijing_rooftops',
        scrollSpeed: 0.64,
        driftSpeed: 0,
        spacing: 260,
        yRatio: 0.84,
        primaryColor: '#2b1d24',
        secondaryColor: '#4a3236',
        accentColor: '#ffd470',
      },
    ],
  },

  // ACT III (1927–1949): A Longa Marcha — Crisp Sichuan Alpine Peaks & Snowy Pines
  2: {
    stageId: 2,
    themeName: 'Sichuan Snowy Peaks & Alpine Pines',
    skyBands: ['#243b63', '#365585', '#4f76a8', '#709ac7', '#99bede', '#c6ddf0'],
    horizonMistColor: 'rgba(220, 238, 252, 0.22)',
    celestial: {
      kind: 'alpine_sun',
      scrollSpeed: 0.02,
      xRatio: 0.74,
      yRatio: 0.19,
      primaryColor: '#fff9e6',
      glowColor: 'rgba(255, 250, 232, 0.24)',
    },
    layers: [
      {
        id: 'act3-clouds',
        kind: 'clouds',
        scrollSpeed: 0.07,
        driftSpeed: 9,
        spacing: 340,
        yRatio: 0.1,
        primaryColor: '#f2f7fc',
        secondaryColor: '#b9d1e8',
      },
      {
        id: 'act3-mountains-far',
        kind: 'snow_mountains_far',
        scrollSpeed: 0.14,
        driftSpeed: 0,
        spacing: 260,
        yRatio: 0.58,
        primaryColor: '#4c678a',
        secondaryColor: '#edf5fc',
        accentColor: '#3a5273',
      },
      {
        id: 'act3-mountains-mid',
        kind: 'snow_mountains_mid',
        scrollSpeed: 0.3,
        driftSpeed: 0,
        spacing: 205,
        yRatio: 0.71,
        primaryColor: '#344c69',
        secondaryColor: '#d2e4f5',
        accentColor: '#263a52',
      },
      {
        id: 'act3-foothills',
        kind: 'snow_foothills',
        scrollSpeed: 0.48,
        driftSpeed: 0,
        spacing: 155,
        yRatio: 0.81,
        primaryColor: '#263a4f',
        secondaryColor: '#9dbad4',
        accentColor: '#325a52',
      },
      {
        id: 'act3-drifts',
        kind: 'snow_foreground_drifts',
        scrollSpeed: 0.66,
        driftSpeed: 0,
        spacing: 240,
        yRatio: 0.87,
        primaryColor: '#1e3042',
        secondaryColor: '#d9ecfa',
        accentColor: '#c83226',
      },
    ],
  },

  // ACT IV (1949–1965): O Campo e a Forja — Stardew Autumn Harvest Terraces & Furnaces
  3: {
    stageId: 3,
    themeName: 'Autumn Rice Terraces & Blast Furnaces',
    skyBands: ['#452333', '#6e3236', '#a34c38', '#cf733e', '#e8a252', '#f7ca74'],
    horizonMistColor: 'rgba(247, 198, 118, 0.2)',
    celestial: {
      kind: 'autumn_sun',
      scrollSpeed: 0.02,
      xRatio: 0.66,
      yRatio: 0.27,
      primaryColor: '#ffe89c',
      glowColor: 'rgba(255, 224, 138, 0.24)',
    },
    layers: [
      {
        id: 'act4-clouds',
        kind: 'clouds',
        scrollSpeed: 0.06,
        driftSpeed: 6,
        spacing: 380,
        yRatio: 0.11,
        primaryColor: '#f7cfa0',
        secondaryColor: '#c77a58',
      },
      {
        id: 'act4-birds',
        kind: 'birds',
        scrollSpeed: 0.1,
        driftSpeed: 15,
        spacing: 560,
        yRatio: 0.24,
        primaryColor: '#5c2d26',
        secondaryColor: '#7d3f32',
      },
      {
        id: 'act4-hills',
        kind: 'far_hills',
        scrollSpeed: 0.14,
        driftSpeed: 0,
        spacing: 220,
        yRatio: 0.58,
        primaryColor: '#6e4e35',
        secondaryColor: '#967247',
      },
      {
        id: 'act4-terraces-mid',
        kind: 'rice_terraces_mid',
        scrollSpeed: 0.24,
        driftSpeed: 0,
        spacing: 190,
        yRatio: 0.66,
        primaryColor: '#5c7538',
        secondaryColor: '#83a64b',
        accentColor: '#c7d96c',
      },
      {
        id: 'act4-furnaces',
        kind: 'blast_furnaces',
        scrollSpeed: 0.38,
        driftSpeed: 0,
        spacing: 440,
        yRatio: 0.79,
        primaryColor: '#6b3b2e',
        secondaryColor: '#38201b',
        accentColor: '#ffbb45',
      },
      {
        id: 'act4-cottages',
        kind: 'village_cottages',
        scrollSpeed: 0.58,
        driftSpeed: 0,
        spacing: 340,
        yRatio: 0.84,
        primaryColor: '#43632e',
        secondaryColor: '#6d9941',
        accentColor: '#ffe082',
      },
    ],
  },

  // ACT V (1966–1976): O Turbilhão Vermelho — Stormy Campus, Libraries & Dazibao Plazas
  4: {
    stageId: 4,
    themeName: 'Stormy Campus & Besieged Libraries',
    skyBands: ['#241118', '#3d1922', '#5c2429', '#7d3431', '#9e4b3d', '#ba664c'],
    horizonMistColor: 'rgba(186, 98, 76, 0.18)',
    celestial: {
      kind: 'storm_sun',
      scrollSpeed: 0.02,
      xRatio: 0.7,
      yRatio: 0.22,
      primaryColor: '#f7b28b',
      glowColor: 'rgba(235, 130, 96, 0.2)',
    },
    layers: [
      {
        id: 'act5-clouds',
        kind: 'clouds',
        scrollSpeed: 0.08,
        driftSpeed: 12,
        spacing: 310,
        yRatio: 0.09,
        primaryColor: '#824646',
        secondaryColor: '#4a2126',
      },
      {
        id: 'act5-campus-skyline',
        kind: 'campus_skyline',
        scrollSpeed: 0.16,
        driftSpeed: 0,
        spacing: 300,
        yRatio: 0.65,
        primaryColor: '#3b2025',
        secondaryColor: '#542e33',
        accentColor: '#9c4c46',
      },
      {
        id: 'act5-libraries',
        kind: 'university_libraries',
        scrollSpeed: 0.28,
        driftSpeed: 0,
        spacing: 390,
        yRatio: 0.75,
        primaryColor: '#5e433c',
        secondaryColor: '#434d66',
        accentColor: '#e3c38a',
      },
      {
        id: 'act5-courtyards',
        kind: 'dazibao_courtyards',
        scrollSpeed: 0.46,
        driftSpeed: 0,
        spacing: 280,
        yRatio: 0.82,
        primaryColor: '#4d2b28',
        secondaryColor: '#f5e4bc',
        accentColor: '#c83226',
      },
      {
        id: 'act5-fences',
        kind: 'campus_fences',
        scrollSpeed: 0.64,
        driftSpeed: 0,
        spacing: 180,
        yRatio: 0.87,
        primaryColor: '#261414',
        secondaryColor: '#69463e',
        accentColor: '#ffd275',
      },
    ],
  },

  // ACT VI (1978–2008): O Laboratório Costeiro — Coastal Sunrise, Shenzhen Cranes & Bay
  5: {
    stageId: 5,
    themeName: 'Shenzhen Coastal Dawn & Port Cranes',
    skyBands: ['#162f4a', '#234a6d', '#386e96', '#5c94b3', '#96bfbd', '#e0cc9b'],
    horizonMistColor: 'rgba(230, 212, 165, 0.2)',
    celestial: {
      kind: 'coastal_sunrise',
      scrollSpeed: 0.02,
      xRatio: 0.78,
      yRatio: 0.23,
      primaryColor: '#fff1b8',
      glowColor: 'rgba(255, 232, 158, 0.26)',
    },
    layers: [
      {
        id: 'act6-clouds',
        kind: 'clouds',
        scrollSpeed: 0.06,
        driftSpeed: 7,
        spacing: 370,
        yRatio: 0.1,
        primaryColor: '#f7ebd2',
        secondaryColor: '#9fb8c7',
      },
      {
        id: 'act6-birds',
        kind: 'birds',
        scrollSpeed: 0.1,
        driftSpeed: 16,
        spacing: 500,
        yRatio: 0.2,
        primaryColor: '#f8fafc',
        secondaryColor: '#94a3b8',
      },
      {
        id: 'act6-hills',
        kind: 'far_hills',
        scrollSpeed: 0.14,
        driftSpeed: 0,
        spacing: 210,
        yRatio: 0.63,
        primaryColor: '#365e54',
        secondaryColor: '#588c6e',
      },
      {
        id: 'act6-cranes',
        kind: 'shenzhen_cranes',
        scrollSpeed: 0.29,
        driftSpeed: 0,
        spacing: 360,
        yRatio: 0.73,
        primaryColor: '#366085',
        secondaryColor: '#f59e0b',
        accentColor: '#7dd3fc',
      },
      {
        id: 'act6-containers',
        kind: 'port_containers',
        scrollSpeed: 0.47,
        driftSpeed: 0,
        spacing: 260,
        yRatio: 0.77,
        primaryColor: '#0284c7',
        secondaryColor: '#c83226',
        accentColor: '#eab308',
      },
      {
        id: 'act6-bay',
        kind: 'coastal_bay_water',
        scrollSpeed: 0.64,
        driftSpeed: 6,
        spacing: 220,
        yRatio: 0.79,
        primaryColor: '#1b4965',
        secondaryColor: '#62b6cb',
        accentColor: '#fff1b8',
      },
    ],
  },

  // ACT VII (2012–2035): O Horizonte 2035 — Shanghai Skyline, Bio-Domes & Maglev Skyway
  6: {
    stageId: 6,
    themeName: 'Horizon 2035 Eco-Metropolis & Maglev',
    skyBands: ['#141630', '#1e2047', '#2e295c', '#41356e', '#59447d', '#73578a'],
    horizonMistColor: 'rgba(94, 234, 212, 0.12)',
    celestial: {
      kind: 'starfield_satellites',
      scrollSpeed: 0.02,
      xRatio: 0.8,
      yRatio: 0.18,
      primaryColor: '#ffe9a8',
      glowColor: 'rgba(94, 234, 212, 0.18)',
      hasStars: true,
      starCount: 38,
    },
    layers: [
      {
        id: 'act7-clouds',
        kind: 'clouds',
        scrollSpeed: 0.06,
        driftSpeed: 8,
        spacing: 390,
        yRatio: 0.13,
        primaryColor: '#57447a',
        secondaryColor: '#342b57',
      },
      {
        id: 'act7-landmarks',
        kind: 'shanghai_landmarks',
        scrollSpeed: 0.16,
        driftSpeed: 0,
        spacing: 580,
        yRatio: 0.68,
        primaryColor: '#272952',
        secondaryColor: '#2dd4bf',
        accentColor: '#e04f6c',
      },
      {
        id: 'act7-skyscrapers',
        kind: 'neon_skyscrapers',
        scrollSpeed: 0.33,
        driftSpeed: 0,
        spacing: 136,
        yRatio: 0.72,
        primaryColor: '#1b1d3b',
        secondaryColor: '#2a2e59',
        accentColor: '#5eead4',
      },
      {
        id: 'act7-maglev',
        kind: 'maglev_skyway',
        scrollSpeed: 0.52,
        driftSpeed: 0,
        spacing: 240,
        yRatio: 0.74,
        primaryColor: '#1d2445',
        secondaryColor: '#3c4c80',
        accentColor: '#38bdf8',
      },
      {
        id: 'act7-promenade',
        kind: 'ecotech_promenade',
        scrollSpeed: 0.68,
        driftSpeed: 0,
        spacing: 240,
        yRatio: 0.84,
        primaryColor: '#134e4a',
        secondaryColor: '#2dd4bf',
        accentColor: '#ffe596',
      },
    ],
  },
};

export function getActBackground(stageId: StageId): ActBackgroundConfig {
  return ACT_BACKGROUNDS[stageId] ?? ACT_BACKGROUNDS[0];
}
