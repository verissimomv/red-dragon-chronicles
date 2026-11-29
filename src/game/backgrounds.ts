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
  // ACT I (1839–1900): O Eclipse de Cantão — Vibrant Minish Cap Twilight Lantern Harbor
  0: {
    stageId: 0,
    themeName: 'Canton Harvest Moon Harbor',
    skyBands: ['#172554', '#1e3a7a', '#2b559e', '#3e73ba', '#6193cf', '#9cc2e6'],
    horizonMistColor: 'rgba(174, 218, 255, 0.2)',
    celestial: {
      kind: 'harvest_moon',
      scrollSpeed: 0.02,
      xRatio: 0.76,
      yRatio: 0.2,
      primaryColor: '#fff0a8',
      glowColor: 'rgba(255, 240, 168, 0.24)',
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
        primaryColor: '#d9ecff',
        secondaryColor: '#6f96cf',
        accentColor: '#fffdf2',
      },
      {
        id: 'act1-hills',
        kind: 'far_hills',
        scrollSpeed: 0.13,
        driftSpeed: 0,
        spacing: 168,
        yRatio: 0.61,
        primaryColor: '#1f4a5c',
        secondaryColor: '#367d75',
        accentColor: '#76c98e',
      },
      {
        id: 'act1-warships',
        kind: 'canton_warships',
        scrollSpeed: 0.27,
        driftSpeed: 1.5,
        spacing: 470,
        yRatio: 0.61,
        primaryColor: '#344973',
        secondaryColor: '#6c8cc2',
        accentColor: '#ffe066',
      },
      {
        id: 'act1-pagodas',
        kind: 'canton_pagodas',
        scrollSpeed: 0.45,
        driftSpeed: 0,
        spacing: 330,
        yRatio: 0.72,
        primaryColor: '#6e3330',
        secondaryColor: '#1e6b85',
        accentColor: '#ffcf56',
      },
      {
        id: 'act1-water-junks',
        kind: 'canton_water_junks',
        scrollSpeed: 0.62,
        driftSpeed: 4,
        spacing: 420,
        yRatio: 0.75,
        primaryColor: '#12649e',
        secondaryColor: '#3fb8e8',
        accentColor: '#fff3b0',
      },
    ],
  },

  // ACT II (1911–1927): A República Fragmentada — Radiant Minish Amber-Coral Dusk & Railways
  1: {
    stageId: 1,
    themeName: 'Beijing Dusk & Warlord Railways',
    skyBands: ['#32236b', '#5b3282', '#9c4373', '#d96262', '#f59856', '#ffcf70'],
    horizonMistColor: 'rgba(255, 214, 130, 0.22)',
    celestial: {
      kind: 'dusk_sun',
      scrollSpeed: 0.02,
      xRatio: 0.72,
      yRatio: 0.24,
      primaryColor: '#fff1a6',
      glowColor: 'rgba(255, 224, 130, 0.28)',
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
        primaryColor: '#ffe0b5',
        secondaryColor: '#c96f7b',
        accentColor: '#fffdf2',
      },
      {
        id: 'act2-birds',
        kind: 'birds',
        scrollSpeed: 0.1,
        driftSpeed: 18,
        spacing: 520,
        yRatio: 0.22,
        primaryColor: '#3b1e4a',
        secondaryColor: '#693368',
      },
      {
        id: 'act2-hills',
        kind: 'far_hills',
        scrollSpeed: 0.15,
        driftSpeed: 0,
        spacing: 190,
        yRatio: 0.64,
        primaryColor: '#4c3266',
        secondaryColor: '#824b78',
        accentColor: '#c97280',
      },
      {
        id: 'act2-gates',
        kind: 'beijing_gates',
        scrollSpeed: 0.28,
        driftSpeed: 0,
        spacing: 420,
        yRatio: 0.72,
        primaryColor: '#8c3338',
        secondaryColor: '#d98829',
        accentColor: '#fff2cc',
      },
      {
        id: 'act2-viaduct',
        kind: 'beijing_viaduct',
        scrollSpeed: 0.46,
        driftSpeed: 0,
        spacing: 190,
        yRatio: 0.77,
        primaryColor: '#302033',
        secondaryColor: '#5c3c4f',
        accentColor: '#ffaa44',
      },
      {
        id: 'act2-rooftops',
        kind: 'beijing_rooftops',
        scrollSpeed: 0.64,
        driftSpeed: 0,
        spacing: 260,
        yRatio: 0.84,
        primaryColor: '#382238',
        secondaryColor: '#663c52',
        accentColor: '#ffe066',
      },
    ],
  },

  // ACT III (1927–1949): A Longa Marcha — Crisp Wind Waker Cerulean Sky & Snowy Alpine Peaks
  2: {
    stageId: 2,
    themeName: 'Sichuan Snowy Peaks & Alpine Pines',
    skyBands: ['#1b4f9e', '#266ec2', '#3993de', '#64b8f0', '#9cdbff', '#d6f2ff'],
    horizonMistColor: 'rgba(224, 246, 255, 0.25)',
    celestial: {
      kind: 'alpine_sun',
      scrollSpeed: 0.02,
      xRatio: 0.74,
      yRatio: 0.19,
      primaryColor: '#fffbe6',
      glowColor: 'rgba(255, 250, 210, 0.3)',
    },
    layers: [
      {
        id: 'act3-clouds',
        kind: 'clouds',
        scrollSpeed: 0.07,
        driftSpeed: 9,
        spacing: 340,
        yRatio: 0.1,
        primaryColor: '#ffffff',
        secondaryColor: '#a3d2f7',
        accentColor: '#ffffff',
      },
      {
        id: 'act3-mountains-far',
        kind: 'snow_mountains_far',
        scrollSpeed: 0.14,
        driftSpeed: 0,
        spacing: 260,
        yRatio: 0.58,
        primaryColor: '#4776ab',
        secondaryColor: '#f5fbff',
        accentColor: '#31578a',
      },
      {
        id: 'act3-mountains-mid',
        kind: 'snow_mountains_mid',
        scrollSpeed: 0.3,
        driftSpeed: 0,
        spacing: 205,
        yRatio: 0.71,
        primaryColor: '#2e5984',
        secondaryColor: '#e0f3ff',
        accentColor: '#203f63',
      },
      {
        id: 'act3-foothills',
        kind: 'snow_foothills',
        scrollSpeed: 0.48,
        driftSpeed: 0,
        spacing: 155,
        yRatio: 0.81,
        primaryColor: '#234a66',
        secondaryColor: '#a8d5f0',
        accentColor: '#2e7d71',
      },
      {
        id: 'act3-drifts',
        kind: 'snow_foreground_drifts',
        scrollSpeed: 0.66,
        driftSpeed: 0,
        spacing: 240,
        yRatio: 0.87,
        primaryColor: '#1b3b54',
        secondaryColor: '#e6f5ff',
        accentColor: '#e63946',
      },
    ],
  },

  // ACT IV (1949–1965): O Campo e a Forja — Sunlit Minish Hyrule-Field Emerald Terraces & Golden Furnaces
  3: {
    stageId: 3,
    themeName: 'Autumn Rice Terraces & Blast Furnaces',
    skyBands: ['#3c2966', '#7a3b69', '#c45452', '#ed8142', '#ffba52', '#ffe68a'],
    horizonMistColor: 'rgba(255, 224, 130, 0.24)',
    celestial: {
      kind: 'autumn_sun',
      scrollSpeed: 0.02,
      xRatio: 0.66,
      yRatio: 0.27,
      primaryColor: '#fff4a8',
      glowColor: 'rgba(255, 232, 138, 0.3)',
    },
    layers: [
      {
        id: 'act4-clouds',
        kind: 'clouds',
        scrollSpeed: 0.06,
        driftSpeed: 6,
        spacing: 380,
        yRatio: 0.11,
        primaryColor: '#ffe4b5',
        secondaryColor: '#d98566',
        accentColor: '#fffdf5',
      },
      {
        id: 'act4-birds',
        kind: 'birds',
        scrollSpeed: 0.1,
        driftSpeed: 15,
        spacing: 560,
        yRatio: 0.24,
        primaryColor: '#5c2824',
        secondaryColor: '#8c3f32',
      },
      {
        id: 'act4-hills',
        kind: 'far_hills',
        scrollSpeed: 0.14,
        driftSpeed: 0,
        spacing: 220,
        yRatio: 0.58,
        primaryColor: '#3d7552',
        secondaryColor: '#69b366',
        accentColor: '#a8e070',
      },
      {
        id: 'act4-terraces-mid',
        kind: 'rice_terraces_mid',
        scrollSpeed: 0.24,
        driftSpeed: 0,
        spacing: 190,
        yRatio: 0.66,
        primaryColor: '#3a8c40',
        secondaryColor: '#72cc49',
        accentColor: '#d9f26d',
      },
      {
        id: 'act4-furnaces',
        kind: 'blast_furnaces',
        scrollSpeed: 0.38,
        driftSpeed: 0,
        spacing: 440,
        yRatio: 0.79,
        primaryColor: '#8c3f30',
        secondaryColor: '#3d1c19',
        accentColor: '#ffd43b',
      },
      {
        id: 'act4-cottages',
        kind: 'village_cottages',
        scrollSpeed: 0.58,
        driftSpeed: 0,
        spacing: 340,
        yRatio: 0.84,
        primaryColor: '#2d7a36',
        secondaryColor: '#5ec443',
        accentColor: '#ffe878',
      },
    ],
  },

  // ACT V (1966–1976): O Turbilhão Vermelho — Dramatic Vaati-Violet & Vermilion Storm Campus
  4: {
    stageId: 4,
    themeName: 'Stormy Campus & Besieged Libraries',
    skyBands: ['#2b1336', '#4a1b47', '#75254d', '#a63649', '#cf564c', '#ed815a'],
    horizonMistColor: 'rgba(237, 129, 90, 0.2)',
    celestial: {
      kind: 'storm_sun',
      scrollSpeed: 0.02,
      xRatio: 0.7,
      yRatio: 0.22,
      primaryColor: '#ffd1a3',
      glowColor: 'rgba(255, 160, 112, 0.26)',
    },
    layers: [
      {
        id: 'act5-clouds',
        kind: 'clouds',
        scrollSpeed: 0.08,
        driftSpeed: 12,
        spacing: 310,
        yRatio: 0.09,
        primaryColor: '#c26978',
        secondaryColor: '#6b2944',
        accentColor: '#ffd9c2',
      },
      {
        id: 'act5-campus-skyline',
        kind: 'campus_skyline',
        scrollSpeed: 0.16,
        driftSpeed: 0,
        spacing: 300,
        yRatio: 0.65,
        primaryColor: '#4a213b',
        secondaryColor: '#733452',
        accentColor: '#d95b5b',
      },
      {
        id: 'act5-libraries',
        kind: 'university_libraries',
        scrollSpeed: 0.28,
        driftSpeed: 0,
        spacing: 390,
        yRatio: 0.75,
        primaryColor: '#7d4a44',
        secondaryColor: '#3f5a8a',
        accentColor: '#ffe49e',
      },
      {
        id: 'act5-courtyards',
        kind: 'dazibao_courtyards',
        scrollSpeed: 0.46,
        driftSpeed: 0,
        spacing: 280,
        yRatio: 0.82,
        primaryColor: '#633036',
        secondaryColor: '#fff1cc',
        accentColor: '#e03131',
      },
      {
        id: 'act5-fences',
        kind: 'campus_fences',
        scrollSpeed: 0.64,
        driftSpeed: 0,
        spacing: 180,
        yRatio: 0.87,
        primaryColor: '#2e1624',
        secondaryColor: '#824c48',
        accentColor: '#ffe066',
      },
    ],
  },

  // ACT VI (1978–2008): O Laboratório Costeiro — Wind Waker Great-Sea Turquoise Dawn & Port Cranes
  5: {
    stageId: 5,
    themeName: 'Shenzhen Coastal Dawn & Port Cranes',
    skyBands: ['#125294', '#1b76bd', '#2da0db', '#5cc4ed', '#9ce3f5', '#fff2b8'],
    horizonMistColor: 'rgba(255, 242, 184, 0.24)',
    celestial: {
      kind: 'coastal_sunrise',
      scrollSpeed: 0.02,
      xRatio: 0.78,
      yRatio: 0.23,
      primaryColor: '#fff6b8',
      glowColor: 'rgba(255, 240, 160, 0.3)',
    },
    layers: [
      {
        id: 'act6-clouds',
        kind: 'clouds',
        scrollSpeed: 0.06,
        driftSpeed: 7,
        spacing: 370,
        yRatio: 0.1,
        primaryColor: '#ffffff',
        secondaryColor: '#91d2ed',
        accentColor: '#ffffff',
      },
      {
        id: 'act6-birds',
        kind: 'birds',
        scrollSpeed: 0.1,
        driftSpeed: 16,
        spacing: 500,
        yRatio: 0.2,
        primaryColor: '#ffffff',
        secondaryColor: '#bae6fd',
      },
      {
        id: 'act6-hills',
        kind: 'far_hills',
        scrollSpeed: 0.14,
        driftSpeed: 0,
        spacing: 210,
        yRatio: 0.63,
        primaryColor: '#247d69',
        secondaryColor: '#48b878',
        accentColor: '#90e884',
      },
      {
        id: 'act6-cranes',
        kind: 'shenzhen_cranes',
        scrollSpeed: 0.29,
        driftSpeed: 0,
        spacing: 360,
        yRatio: 0.73,
        primaryColor: '#2c76b0',
        secondaryColor: '#ffaa2b',
        accentColor: '#9cf0ff',
      },
      {
        id: 'act6-containers',
        kind: 'port_containers',
        scrollSpeed: 0.47,
        driftSpeed: 0,
        spacing: 260,
        yRatio: 0.77,
        primaryColor: '#0ea5e9',
        secondaryColor: '#e63946',
        accentColor: '#ffd43b',
      },
      {
        id: 'act6-bay',
        kind: 'coastal_bay_water',
        scrollSpeed: 0.64,
        driftSpeed: 6,
        spacing: 220,
        yRatio: 0.79,
        primaryColor: '#0e74b8',
        secondaryColor: '#4dd4f0',
        accentColor: '#ffffff',
      },
    ],
  },

  // ACT VII (2012–2035): O Horizonte 2035 — Luminous Starlight Jade & Royal Indigo Metropolis
  6: {
    stageId: 6,
    themeName: 'Horizon 2035 Eco-Metropolis & Maglev',
    skyBands: ['#171a4a', '#24296b', '#35398c', '#4b4ba8', '#6a5ec2', '#907bd9'],
    horizonMistColor: 'rgba(112, 245, 224, 0.18)',
    celestial: {
      kind: 'starfield_satellites',
      scrollSpeed: 0.02,
      xRatio: 0.8,
      yRatio: 0.18,
      primaryColor: '#fff2a6',
      glowColor: 'rgba(94, 234, 212, 0.24)',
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
        primaryColor: '#a696e3',
        secondaryColor: '#564c9c',
        accentColor: '#e8e0ff',
      },
      {
        id: 'act7-landmarks',
        kind: 'shanghai_landmarks',
        scrollSpeed: 0.16,
        driftSpeed: 0,
        spacing: 580,
        yRatio: 0.68,
        primaryColor: '#2d3373',
        secondaryColor: '#2dd4bf',
        accentColor: '#ff5c8a',
      },
      {
        id: 'act7-skyscrapers',
        kind: 'neon_skyscrapers',
        scrollSpeed: 0.33,
        driftSpeed: 0,
        spacing: 136,
        yRatio: 0.72,
        primaryColor: '#1f2659',
        secondaryColor: '#344085',
        accentColor: '#67f5e0',
      },
      {
        id: 'act7-maglev',
        kind: 'maglev_skyway',
        scrollSpeed: 0.52,
        driftSpeed: 0,
        spacing: 240,
        yRatio: 0.74,
        primaryColor: '#222e66',
        secondaryColor: '#4c65b0',
        accentColor: '#56d8ff',
      },
      {
        id: 'act7-promenade',
        kind: 'ecotech_promenade',
        scrollSpeed: 0.68,
        driftSpeed: 0,
        spacing: 240,
        yRatio: 0.84,
        primaryColor: '#147a6c',
        secondaryColor: '#4ae8c7',
        accentColor: '#fff099',
      },
    ],
  },
};

export function getActBackground(stageId: StageId): ActBackgroundConfig {
  return ACT_BACKGROUNDS[stageId] ?? ACT_BACKGROUNDS[0];
}
