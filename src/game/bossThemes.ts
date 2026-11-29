import type { BossArchetype, StageId } from './types';

export interface BossThemeSpec {
  archetype: BossArchetype;
  stageId: StageId;
  themeLabel: string;
  outline: string;
  primary: string;
  secondary: string;
  trim: string;
  accent: string;
  glow: string;
  vulnerableGlow: string;
  shieldOuter: string;
  shieldInner: string;
  particleColor: string;
  projectilePrimary: string;
  projectileCore: string;
  segmentSpacing: number;
  segmentWaveAmp: number;
  segmentWaveFreq: number;
  segmentFollowRate: number;
}

export const BOSS_THEMES: Record<BossArchetype, BossThemeSpec> = {
  nemesis_ironclad: {
    archetype: 'nemesis_ironclad',
    stageId: 0,
    themeLabel: 'Encouraçado a Vapor de Cantão',
    outline: '#161421',
    primary: '#36435e',
    secondary: '#526282',
    trim: '#d98a2b',
    accent: '#8f5532',
    glow: '#ffd257',
    vulnerableGlow: '#5eead4',
    shieldOuter: 'rgba(217, 138, 43, 0.30)',
    shieldInner: 'rgba(255, 210, 87, 0.18)',
    particleColor: '#fbbf24',
    projectilePrimary: '#475569',
    projectileCore: '#fb923c',
    segmentSpacing: 34,
    segmentWaveAmp: 6,
    segmentWaveFreq: 3.2,
    segmentFollowRate: 8,
  },
  warlord_train: {
    archetype: 'warlord_train',
    stageId: 1,
    themeLabel: 'Locomotiva Blindada Ferroviária',
    outline: '#1c1412',
    primary: '#4a3d38',
    secondary: '#6b5952',
    trim: '#c83226',
    accent: '#d99b38',
    glow: '#ff9233',
    vulnerableGlow: '#5eead4',
    shieldOuter: 'rgba(200, 50, 38, 0.30)',
    shieldInner: 'rgba(249, 115, 22, 0.16)',
    particleColor: '#f97316',
    projectilePrimary: '#991b1b',
    projectileCore: '#fde047',
    segmentSpacing: 44,
    segmentWaveAmp: 2.5,
    segmentWaveFreq: 4.0,
    segmentFollowRate: 13,
  },
  siege_fortress: {
    archetype: 'siege_fortress',
    stageId: 2,
    themeLabel: 'Blindado de Cerco Alpino',
    outline: '#141e2b',
    primary: '#364a63',
    secondary: '#56708f',
    trim: '#e2f0fc',
    accent: '#8cb4d9',
    glow: '#ef4444',
    vulnerableGlow: '#7dd3fc',
    shieldOuter: 'rgba(147, 197, 253, 0.30)',
    shieldInner: 'rgba(239, 246, 255, 0.18)',
    particleColor: '#bae6fd',
    projectilePrimary: '#38bdf8',
    projectileCore: '#f0f9ff',
    segmentSpacing: 36,
    segmentWaveAmp: 7,
    segmentWaveFreq: 3.4,
    segmentFollowRate: 9,
  },
  steel_drought_colossus: {
    archetype: 'steel_drought_colossus',
    stageId: 3,
    themeLabel: 'Alto-Forno Colossal de Aço e Seca',
    outline: '#24100b',
    primary: '#7a331d',
    secondary: '#a34828',
    trim: '#f59e0b',
    accent: '#592316',
    glow: '#fef08a',
    vulnerableGlow: '#5eead4',
    shieldOuter: 'rgba(245, 158, 11, 0.30)',
    shieldInner: 'rgba(254, 240, 138, 0.18)',
    particleColor: '#fb923c',
    projectilePrimary: '#ea580c',
    projectileCore: '#fef08a',
    segmentSpacing: 34,
    segmentWaveAmp: 12,
    segmentWaveFreq: 4.8,
    segmentFollowRate: 9,
  },
  megaphone_monolith: {
    archetype: 'megaphone_monolith',
    stageId: 4,
    themeLabel: 'Torre de Propaganda e Megafones',
    outline: '#1e1024',
    primary: '#4a2b42',
    secondary: '#6e3d57',
    trim: '#e11d48',
    accent: '#f7e6bf',
    glow: '#fde047',
    vulnerableGlow: '#67e8f9',
    shieldOuter: 'rgba(225, 29, 72, 0.30)',
    shieldInner: 'rgba(216, 180, 254, 0.20)',
    particleColor: '#f472b6',
    projectilePrimary: '#c026d3',
    projectileCore: '#fde047',
    segmentSpacing: 38,
    segmentWaveAmp: 15,
    segmentWaveFreq: 5.5,
    segmentFollowRate: 10,
  },
  protectionism_wall: {
    archetype: 'protectionism_wall',
    stageId: 5,
    themeLabel: 'Bastilha Portuária e Guindaste Alfandegário',
    outline: '#111d2e',
    primary: '#1d4b7a',
    secondary: '#2b6cb0',
    trim: '#f59e0b',
    accent: '#b91c1c',
    glow: '#38bdf8',
    vulnerableGlow: '#5eead4',
    shieldOuter: 'rgba(245, 158, 11, 0.30)',
    shieldInner: 'rgba(56, 189, 248, 0.18)',
    particleColor: '#38bdf8',
    projectilePrimary: '#f59e0b',
    projectileCore: '#7dd3fc',
    segmentSpacing: 40,
    segmentWaveAmp: 4,
    segmentWaveFreq: 3.6,
    segmentFollowRate: 11,
  },
  civilization_core: {
    archetype: 'civilization_core',
    stageId: 6,
    themeLabel: 'Dragão Cibernético Imperial 2035',
    outline: '#240b14',
    primary: '#9c2222',
    secondary: '#c83226',
    trim: '#f5b83d',
    accent: '#5eead4',
    glow: '#5eead4',
    vulnerableGlow: '#fef08a',
    shieldOuter: 'rgba(94, 234, 212, 0.28)',
    shieldInner: 'rgba(245, 184, 61, 0.20)',
    particleColor: '#5eead4',
    projectilePrimary: '#0d9488',
    projectileCore: '#fef08a',
    segmentSpacing: 28,
    segmentWaveAmp: 16,
    segmentWaveFreq: 5.4,
    segmentFollowRate: 10,
  },
};

export function getBossTheme(archetype: BossArchetype): BossThemeSpec {
  return BOSS_THEMES[archetype];
}
