import type { Enemy, PlayerState, Stance, WeaponId } from './types';
import { drawChibiHeroBody } from './chibiHero';

export type SpritePalette = Record<string, string>;

export interface SpriteMatrix {
  readonly width: number;
  readonly height: number;
  readonly rows: readonly string[];
}

export type HeroPoseKey =
  | 'idle_0'
  | 'idle_1'
  | 'run_0'
  | 'run_1'
  | 'run_2'
  | 'run_3'
  | 'run_4'
  | 'run_5'
  | 'jump_up'
  | 'jump_fall'
  | 'dash'
  | 'strike_windup'
  | 'strike_follow'
  | 'ranged_fire'
  | 'hurt';

export type RebelPoseKey =
  | 'idle'
  | 'run_0'
  | 'run_1'
  | 'telegraph'
  | 'panic';

export type ShieldTrooperPoseKey = 'march_0' | 'march_1' | 'exposed';
export type DronePoseKey = 'hover_0' | 'hover_1' | 'telegraph';
export type CannonPoseKey = 'idle' | 'telegraph' | 'recoil';

export type AttackEffectKey =
  | 'red_slash_0'
  | 'red_slash_1'
  | 'dadao_0'
  | 'dadao_1'
  | 'staff_0'
  | 'staff_1'
  | 'spear_0'
  | 'spear_1'
  | 'hammer_0'
  | 'hammer_1'
  | 'codex_0'
  | 'codex_1'
  | 'wrench_0'
  | 'wrench_1'
  | 'emitter_0'
  | 'emitter_1';

/**
 * SNK Metal Slug Palettes tailored for our young Chinese protagonist (Lin):
 * - Warm espresso-olive dark outlines (#1f1a14)
 * - Natural youthful East Asian skin ramp (#ffecd1 -> #f2c69c -> #cf9266 -> #8a5538)
 * - Sleek jet-black / ink-indigo Chinese youth hair (#5a688c highlight -> #24273d mid -> #121321 shadow)
 * - Distinct stance vest & twin flowing bandana colors (Ordem Jade azure vs Ruptura Carmim crimson)
 * - Clear foreground (P/p + L/l) vs darker flat-shaded background leg depth tokens (o/q + z)
 */
export const HERO_PALETTES: Record<Stance | 'flash', SpritePalette> = {
  blue: {
    K: '#1f1a14',
    S: '#ffecd1',
    s: '#f2c69c',
    d: '#cf9266',
    u: '#8a5538',
    W: '#fffdf4',
    E: '#8a1e24',
    // Sleek dark young Chinese hair
    H: '#5a688c',
    h: '#24273d',
    r: '#121321',
    // Luminous Ordem Jade headband + twin flowing tails + wrist wraps
    B: '#a5f3fc',
    b: '#22b8cf',
    n: '#0f6a8a',
    // Tactical cobalt-azure martial vest
    V: '#74d4ff',
    v: '#2684cc',
    c: '#164b7d',
    // Cream undershirt & collar
    T: '#f5edd6',
    t: '#b8aa86',
    // Foreground trouser ramp (P/p) vs darker cel-shaded rear leg ramp (o/q)
    P: '#d8c890',
    p: '#a3945d',
    o: '#635a37',
    q: '#3c3620',
    // Foreground warm boot (L/l) vs darker rear boot (l/z)
    L: '#966b40',
    l: '#5e3f23',
    z: '#332112',
    // Steel blade / emitter trim
    M: '#e2ebf5',
    m: '#7f93a8',
    g: '#435163',
    // Energy / jade accent
    A: '#e0ffff',
    a: '#38bdf8',
  },
  red: {
    K: '#211912',
    S: '#ffecd1',
    s: '#f2c69c',
    d: '#cf9266',
    u: '#8a5538',
    W: '#fffdf4',
    E: '#8a1e24',
    // Sleek dark young Chinese hair (consistent identity across stances)
    H: '#5a688c',
    h: '#24273d',
    r: '#121321',
    // Fiery Ruptura Carmim headband + twin flowing tails + wrist wraps
    B: '#ffe066',
    b: '#e0352b',
    n: '#871816',
    // Iconic Metal Slug crimson tactical martial vest
    V: '#ff6e54',
    v: '#cf2a24',
    c: '#7a1516',
    // Cream undershirt & collar
    T: '#f5edd6',
    t: '#b8aa86',
    // Foreground trouser ramp (P/p) vs darker cel-shaded rear leg ramp (o/q)
    P: '#d8c890',
    p: '#a3945d',
    o: '#635a37',
    q: '#3c3620',
    // Foreground warm boot (L/l) vs darker rear boot (l/z)
    L: '#966b40',
    l: '#5e3f23',
    z: '#332112',
    // Steel blade / hilt trim
    M: '#e2e8dc',
    m: '#7e8777',
    g: '#464d42',
    // Fiery strike / gold accent
    A: '#fff5a8',
    a: '#ff7b29',
  },
  flash: {
    K: '#3d2a1d',
    S: '#ffffff',
    s: '#fffbe6',
    d: '#ffe8b0',
    u: '#ffd180',
    W: '#ffffff',
    E: '#ffffff',
    H: '#ffffff',
    h: '#fffbe6',
    r: '#ffe8b0',
    B: '#ffffff',
    b: '#fffbe6',
    n: '#ffe8b0',
    V: '#ffffff',
    v: '#fffbe6',
    c: '#ffe8b0',
    T: '#ffffff',
    t: '#fffbe6',
    P: '#ffffff',
    p: '#fffbe6',
    o: '#ffe8b0',
    q: '#ffd180',
    L: '#fffbe6',
    l: '#ffe8b0',
    z: '#ffd180',
    M: '#ffffff',
    m: '#fffbe6',
    g: '#ffe8b0',
    A: '#ffffff',
    a: '#fffbe6',
  },
};

/**
 * Rebel Army Soldier palettes inspired by SNK Metal Slug soldiers,
 * tinted per historical Act with natural East Asian skin tones.
 */
export function getRebelPalette(stageId: number, flash: boolean): SpritePalette {
  if (flash) return HERO_PALETTES.flash;
  const crimsonEra = stageId === 0 || stageId === 4;
  const winterEra = stageId === 2;
  const cyberEra = stageId >= 5;
  return {
    K: '#1f1a13',
    S: '#ffebd0',
    s: '#ebc096',
    d: '#c4885c',
    u: '#804e32',
    W: '#fffdf2',
    E: '#8c1d1d',
    H: winterEra ? '#d7e6f5' : cyberEra ? '#9ec5e6' : '#c7d48e',
    h: winterEra ? '#7a96b8' : cyberEra ? '#4e6f94' : '#7f914e',
    r: winterEra ? '#445875' : cyberEra ? '#2b4059' : '#4a572c',
    V: crimsonEra ? '#f07154' : winterEra ? '#a8bfd9' : '#b7c779',
    v: crimsonEra ? '#bd3828' : winterEra ? '#677e9c' : '#748544',
    c: crimsonEra ? '#751c16' : winterEra ? '#3c4d66' : '#465229',
    P: '#d4c48a',
    p: '#968753',
    o: '#5e5534',
    q: '#38321e',
    L: '#8c6239',
    l: '#593b21',
    z: '#2e1e11',
    M: '#e2e8dc',
    m: '#7c8574',
    g: '#444b40',
    A: '#ffe066',
    a: '#e03131',
    B: '#ff6b54',
    b: '#c92a2a',
    n: '#7a1516',
    T: '#f2e8cc',
    t: '#b5a680',
  };
}

function makeMatrix(rows: readonly string[]): SpriteMatrix {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  return { width, height, rows };
}

/**
 * 34x32 Young Chinese Protagonist (Lin) in Metal Slug style!
 * CENTERED X-PIVOT ARCHITECTURE (exact center axis = cols 16..17 on 34px grid!):
 * - IDLE (idle_0, idle_1): Both legs stand straight vertically directly underneath the torso
 *   (rear dark leg cols 11..16, front bright leg cols 18..23), BOTH boots planted flat on row 30!
 * - 6-FRAME RUN CYCLE (run_0..run_5):
 *   * run_0: Contact R — front bright leg forward on row 30, rear dark leg extended behind on row 30.
 *   * run_1: Passing/Squash R — torso drops 2px for weight, bright leg planted center on row 30, dark leg crossing!
 *   * run_2: Push-off R — bright leg pushing back on row 30, dark leg bent & advancing forward!
 *   * run_3: Contact L (mirrored depth!) — dark leg forward on row 30, bright leg extended behind on row 30.
 *   * run_4: Passing/Squash L — torso drops 2px, dark leg planted center on row 30, bright leg crossing!
 *   * run_5: Push-off L — dark leg pushing back on row 30, bright leg bent & advancing forward!
 * - AERIAL (jump_up, jump_fall): Knees tucked upward on ascent, legs softly extended on descent.
 * - ZERO horizontal offset on flip: sprite draws at exact cx so facing left/right never shifts legs!
 */
export const HERO_FRAMES: Record<HeroPoseKey, SpriteMatrix> = {
  // IDLE 0: Upright centered martial stance — BOTH legs vertical under torso, BOTH boots flat on row 30!
  idle_0: makeMatrix([
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '.....KKKK.KhhHHhhhhhrhK...........',
    '...KKBBbbKKBBBBBBBBbbhK...........',
    '..KBBbbnKKKrhhssSSssrhK...........',
    '...KKKKK.KKrhssKWSKSSsK...........',
    '.....KKbbnKrdssKKsKSSsK...........',
    '....KbbnnKKrddssSSssSsK...........',
    '.....KKKK..KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcK............',
    '.....KpoPooKKKVVSSsVvcK...........',
    '.....KPpoqoKKKVSsSsdVvcKK.........',
    '.....KpooqqKKKVsSsdKbbnSsK........',
    '......KooqqKKVVdddKbbnSSsK........',
    '......KKKKKKKvvvcKKbbnssdK........',
    '.........KKLLllLLllKKddddK........',
    '..........KooqqPPppPPKKKK.........',
    '..........KoooqKPPPppK............',
    '..........KoooqKPPPppK............',
    '..........KoooqKPPpppK............',
    '..........KooqqKPPppK.............',
    '..........KooqqKPPppK.............',
    '..........KllzzKLLllK.............',
    '..........KllzzKLLlllK............',
    '.........KllzzzKLLlllKK...........',
    '.........KzzzzzKllzzzzK...........',
    '.........KKKKKK.KKKKKKK...........',
    '..................................',
  ]),
  // IDLE 1: Subtle 1px breathing bob on head & shoulders while BOTH vertical legs stay locked flat on row 30!
  idle_1: makeMatrix([
    '..................................',
    '..................................',
    '.............KKKKKKK..............',
    '......KKKK.KKhhHHhhhKK............',
    '....KKBBbbKhhHHhhhhhrhK...........',
    '...KBBbbnKKBBBBBBBBbbhK...........',
    '....KKKKK.KrhhssSSssrhK...........',
    '......KKbbKrhssKWSKSSsK...........',
    '.....KbbnnKrdssKKsKSSsK...........',
    '......KKKKKrddssSSssSsK...........',
    '........KKKKudddssdddsK...........',
    '......KKPPppKKddssdddK............',
    '.....KPppPooKKVVTKKdKK............',
    '.....KPpoPooKKVVVTvvK.............',
    '.....KpoPooKKKVVVVvvcK............',
    '.....KPpoqoKKKVVSSsVvcKK..........',
    '.....KpooqqKKKVSsSsdVvcSsK........',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKbbnssdK........',
    '.........KKLLllLLllKKddddK........',
    '..........KooqqPPppPPKKKK.........',
    '..........KoooqKPPPppK............',
    '..........KoooqKPPPppK............',
    '..........KoooqKPPpppK............',
    '..........KooqqKPPppK.............',
    '..........KooqqKPPppK.............',
    '..........KllzzKLLllK.............',
    '..........KllzzKLLlllK............',
    '.........KllzzzKLLlllKK...........',
    '.........KzzzzzKllzzzzK...........',
    '.........KKKKKK.KKKKKKK...........',
    '..................................',
  ]),
  // RUN FRAME 1 (Contact Right): Front bright leg extended forward on row 30, rear dark leg extended back on row 30!
  run_0: makeMatrix([
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '....KKKKK.KhhHHhhhhhrhK...........',
    '..KKBBbbbKKBBBBBBBBbbhK...........',
    '.KBBbbnnKKKrhhssSSssrhK...........',
    '..KKKKK..KKrhssKWSKSSsK...........',
    '....KKbbnnKrdssKKsKSSsK...........',
    '...KbbnnnKKrddssSSssSsK...........',
    '....KKKKK..KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcKK...........',
    '.....KpoPooKKKVVSSsVvbbK..........',
    '.....KPpoqoKKKVSsSsdVbnSsK........',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKKKddssdK.......',
    '.........KKLLllLLllKK..KKK........',
    '.........KoooqqPPppPPK............',
    '........KoooqqKKPPPppPK...........',
    '.......KoooqqK..KPPPppPK..........',
    '......KoooqqK....KPPpppPK.........',
    '......KooqqK......KPPppPK.........',
    '.....KllzzKK.......KPPppK.........',
    '....KllzzzK........KLLllK.........',
    '....KzzzzzK........KLLlllK........',
    '....KzzzzK........KLLllllKK.......',
    '.....KzzzK........KllzzzzzK.......',
    '.....KzzzK........KllzzzzzK.......',
    '.....KKKKK........KKKKKKKKK.......',
    '..................................',
  ]),
  // RUN FRAME 2 (Passing / Squash Right): Torso drops 2px for step weight! Bright leg planted center row 30, dark leg crossing!
  run_1: makeMatrix([
    '..................................',
    '..................................',
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '.....KKKK.KhhHHhhhhhrhK...........',
    '...KKBBbbKKBBBBBBBBbbhK...........',
    '..KBBbbnKKKrhhssSSssrhK...........',
    '...KKKKK.KKrhssKWSKSSsK...........',
    '.....KKbbnKrdssKKsKSSsK...........',
    '....KbbnnKKrddssSSssSsK...........',
    '.....KKKK..KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcK............',
    '.....KpoPooKKKVVSSsVvcKK..........',
    '.....KPpoqoKKKVSsSsdVbnSsK........',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKKKddssdK.......',
    '.........KKLLllLLllKK..KKK........',
    '.........KoooqKPPPppPK............',
    '........KoooqqKPPPppK.............',
    '........KooqqKKPPppPK.............',
    '.......KllzzK.KPPppK..............',
    '.......KzzzzK.KPPppK..............',
    '.......KKKKKK.KLLllK..............',
    '..............KLLlllK.............',
    '.............KLLllllKK............',
    '.............KllzzzzzK............',
    '.............KKKKKKKKK............',
    '..................................',
  ]),
  // RUN FRAME 3 (Push-off Right): Bright leg pushing back on row 30, dark leg lifting bent forward!
  run_2: makeMatrix([
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '....KKKK..KhhHHhhhhhrhK...........',
    '..KKBBbbKKKBBBBBBBBbbhK...........',
    '.KBBbbnnKKKrhhssSSssrhK...........',
    '..KKKK..KKKrhssKWSKSSsK...........',
    '....KKbbnnKrdssKKsKSSsK...........',
    '...KbbnnnKKrddssSSssSsK...........',
    '....KKKK...KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcKK...........',
    '.....KpoPooKKKVVSSsVvbbK..........',
    '.....KPpoqoKKKVSsSsdVbnSsK........',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKKKddssdK.......',
    '.........KKLLllLLllKK..KKK........',
    '..........KPPppPPoooqqK...........',
    '.........KPPPppKKoooqqqK..........',
    '........KPPPppK..KooooqqK.........',
    '........KPPppK....KoooqqK.........',
    '.......KPPppK.....KllzzzK.........',
    '.......KPPppK.....KzzzzzK.........',
    '......KLLllK......KKKKKKK.........',
    '.....KLLlllK......................',
    '.....KLLlllK......................',
    '....KLLllllKK.....................',
    '....KllzzzzzK.....................',
    '....KKKKKKKKK.....................',
    '..................................',
  ]),
  // RUN FRAME 4 (Contact Left — Mirrored Depth!): Dark leg extended forward on row 30, bright leg extended behind on row 30!
  run_3: makeMatrix([
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '....KKKKK.KhhHHhhhhhrhK...........',
    '..KKBBbbbKKBBBBBBBBbbhK...........',
    '.KBBbbnnKKKrhhssSSssrhK...........',
    '..KKKKK..KKrhssKWSKSSsK...........',
    '....KKbbnnKrdssKKsKSSsK...........',
    '...KbbnnnKKrddssSSssSsK...........',
    '....KKKKK..KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcKK...........',
    '.....KpoPooKKKVVSSsVvbbK..........',
    '.....KPpoqoKKKVSsSsdVbnSsK........',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKKKddssdK.......',
    '.........KKLLllLLllKK..KKK........',
    '.........KPPPppPoooqqK............',
    '........KPPPppKKooooqqK...........',
    '.......KPPPppK..KooooqqK..........',
    '......KPPpppK....KoooqqqK.........',
    '......KPPppK......KoooqqK.........',
    '.....KLLllKK.......KooqqK.........',
    '....KLLlllK........KllzzK.........',
    '....KllzzzK........KllzzzK........',
    '....KllzzK........KllzzzzKK.......',
    '.....KzzzK........KzzzzzzzK.......',
    '.....KzzzK........KzzzzzzzK.......',
    '.....KKKKK........KKKKKKKKK.......',
    '..................................',
  ]),
  // RUN FRAME 5 (Passing / Squash Left): Torso drops 2px! Dark leg planted center on row 30, bright leg crossing in front!
  run_4: makeMatrix([
    '..................................',
    '..................................',
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '.....KKKK.KhhHHhhhhhrhK...........',
    '...KKBBbbKKBBBBBBBBbbhK...........',
    '..KBBbbnKKKrhhssSSssrhK...........',
    '...KKKKK.KKrhssKWSKSSsK...........',
    '.....KKbbnKrdssKKsKSSsK...........',
    '....KbbnnKKrddssSSssSsK...........',
    '.....KKKK..KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcK............',
    '.....KpoPooKKKVVSSsVvcKK..........',
    '.....KPpoqoKKKVSsSsdVbnSsK........',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKKKddssdK.......',
    '.........KKLLllLLllKK..KKK........',
    '.........KPPPpKooooqqK............',
    '........KPPPppKoooqqK.............',
    '........KPPppKKooqqqK.............',
    '.......KLLllK.KooqqK..............',
    '.......KllzzK.KooqqK..............',
    '.......KKKKKK.KllzzK..............',
    '..............KllzzzK.............',
    '.............KllzzzzKK............',
    '.............KzzzzzzzK............',
    '.............KKKKKKKKK............',
    '..................................',
  ]),
  // RUN FRAME 6 (Push-off Left): Dark leg pushing back on row 30, bright leg bent & advancing forward!
  run_5: makeMatrix([
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '....KKKK..KhhHHhhhhhrhK...........',
    '..KKBBbbKKKBBBBBBBBbbhK...........',
    '.KBBbbnnKKKrhhssSSssrhK...........',
    '..KKKK..KKKrhssKWSKSSsK...........',
    '....KKbbnnKrdssKKsKSSsK...........',
    '...KbbnnnKKrddssSSssSsK...........',
    '....KKKK...KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcKK...........',
    '.....KpoPooKKKVVSSsVvbbK..........',
    '.....KPpoqoKKKVSsSsdVbnSsK........',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKKKddssdK.......',
    '.........KKLLllLLllKK..KKK........',
    '..........KoooqqPPppPPK...........',
    '.........KoooqqKKPPPppPK..........',
    '........KoooqqK..KPPPppPK.........',
    '........KooqqK....KPPppPK.........',
    '.......KooqqK.....KLLlllK.........',
    '.......KooqqK.....KllzzzK.........',
    '......KllzzK......KKKKKKK.........',
    '.....KllzzzK......................',
    '.....KllzzzK......................',
    '....KllzzzzKK.....................',
    '....KzzzzzzzK.....................',
    '....KKKKKKKKK.....................',
    '..................................',
  ]),
  // AERIAL ASCENT (Jump Up): Centered X-pivot, knees flexed upward dynamically, clear dark rear vs bright front depth!
  jump_up: makeMatrix([
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '.....KKKK.KhhHHhhhhhrhK...........',
    '...KKBBbbKKBBBBBBBBbbhK...........',
    '..KBBbbnKKKrhhssSSssrhK...........',
    '...KKKKK.KKrhssKWSKSSsK...........',
    '.....KKbbnKrdssKKsKSSsK...........',
    '....KbbnnKKrddssSSssSsK...........',
    '.....KKKK..KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcKK...........',
    '.....KpoPooKKKVVSSsVvbbKK.........',
    '.....KPpoqoKKKVSsSsdVbnSSsK.......',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKKKddssdK.......',
    '.........KKLLllLLllKK..KKK........',
    '.........KoooqqPPppPPK............',
    '........KoooqqKKPPPppPK...........',
    '........KooqqK..KPPPppK...........',
    '.......KllzzK...KLLlllKK..........',
    '.......KllzzK...KllzzzzK..........',
    '.......KzzzzK...KKKKKKKK..........',
    '.......KKKKKK.....................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
  ]),
  // AERIAL DESCENT (Jump Fall): Centered X-pivot, legs softly extended downward ready to absorb landing!
  jump_fall: makeMatrix([
    '..................................',
    '....KKKKK....KKKKKKK..............',
    '..KKBBbbbKKKhhHHhhhKK.............',
    '.KBBbbnnKKKhhHHhhhhhrhK...........',
    '..KKKKK..KKBBBBBBBBbbhK...........',
    '....KKbbnKKrhhssSSssrhK...........',
    '...KbbnnKKKrhssKWSKSSsK...........',
    '....KKKK..KrdssKKsKSSsK...........',
    '..........KrddssSSssSsK...........',
    '...........KudddssdddsK...........',
    '........KKKKKKddssdddK............',
    '......KKPPppKKVVTKKdKK............',
    '.....KPppPooKKVVVTvvK.............',
    '.....KPpoPooKKVVVVvvcK............',
    '.....KpoPooKKKVVSSsVvcKK..........',
    '.....KPpoqoKKKVSsSsdVbnSsK........',
    '......KooqqKKKVsSsdKbbnSSsK.......',
    '......KKKKKKKVVdddKKKddssdK.......',
    '.........KKLLllLLllKK..KKK........',
    '.........KoooqqPPppPPK............',
    '.........KoooqKKPPPppK............',
    '.........KoooqK.KPPPppK...........',
    '........KoooqK..KPPppK............',
    '........KooqqK..KPPppK............',
    '........KllzzK..KLLllK............',
    '.......KllzzzK..KLLlllK...........',
    '.......KzzzzzK.KLLllllKK..........',
    '.......KKKKKKK.KllzzzzzK..........',
    '...............KKKKKKKKK..........',
    '..................................',
    '..................................',
    '..................................',
  ]),
  // Low aerodynamic dash lunge — centered hip pivot, rear dark boot drives off row 30!
  dash: makeMatrix([
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..............KKKKKKK.............',
    '............KKhhHHhhhKK...........',
    '...KKKKKK..KhhHHhhhhhrhK..........',
    '.KKBBbbbbKKKBBBBBBBBbbhK..........',
    'KBBbbnnnKKKrhhssSSssrhK...........',
    '.KKKKKK..KKrhssKWSKSSsK...........',
    '...KKbbnnKKrdssKKsKSSsK...........',
    '..KbbnnnKKKrddssSSssSsK...........',
    '...KKKKK...KudddssdddsK...........',
    '.......KKKKKKKddssdddKK...........',
    '.....KKPPppKKKVVTKKdKK............',
    '....KPppPooKKKVVVTvvKKKKKK........',
    '....KPpoPooKKKVVVVvvcbbnSSsK......',
    '....KpoPooKKKKVVSSsVvbbnSSsK......',
    '.....KooqqKKKKVSsSsdVbbnssdK......',
    '.....KKKKKKKKLLllLLllKKKKKK.......',
    '.......KoooqqPPppPPppK............',
    '......KoooqqKKPPPppPPK............',
    '.....KoooqqK..KKPPppPK............',
    '....KoooqqK.....KPPppK............',
    '...KooqqKK......KLLlllK...........',
    '..KllzzKK.......KLLlllKK..........',
    '..KllzzK........KllzzzzK..........',
    '..KzzzzK........KKKKKKKK..........',
    '..KzzzzK..........................',
    '...KzzzK..........................',
    '...KKKKK..........................',
    '..................................',
  ]),
  // STRIKE FRAME 0 (Windup / Impact Thrust): Wide centered martial lunge, both dark rear & bright front boots on row 30!
  strike_windup: makeMatrix([
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '....KKKKK.KhhHHhhhhhrhK...........',
    '..KKBBbbbKKBBBBBBBBbbhK...........',
    '.KBBbbnnKKKrhhssSSssrhK...........',
    '..KKKKK..KKrhssKWSKSSsK...........',
    '....KKbbnKKrdssKKsKSSsK...........',
    '...KbbnnKKKrddssSSWWEsK...........',
    '....KKKK....KudddssEEEsK..........',
    '.......KKKKKKKddssddWWWK..........',
    '.....KKPPppKKKVVTKKdKKK...........',
    '....KPppPooKKKVVVTvvK.............',
    '....KPpoPooKKKVVVVvvcKKKKKKK......',
    '....KpoPooKKKKVVSSsVvcbbnSSsK.....',
    '....KPpoqoKKKKVSsSsdVvbbnSSsK.....',
    '.....KooqqKKKKVsSsdKvvbbnssdK.....',
    '.....KKKKKKKKVVdddKKKKKddddK......',
    '........KKLLllLLllKKK.............',
    '........KoooqqPPppPPpK............',
    '.......KoooqqKKPPPppPPK...........',
    '......KoooqqK..KPPPppPK...........',
    '.....KoooqqK....KPPpppK...........',
    '.....KooqqK......KPPppK...........',
    '....KooqqK.......KPPppK...........',
    '....KllzzK.......KLLllK...........',
    '...KllzzzK.......KLLlllK..........',
    '...KllzzzK.......KLLlllK..........',
    '..KllzzzzKK.....KLLllllKK.........',
    '..KzzzzzzzK.....KllzzzzzK.........',
    '..KKKKKKKKK.....KKKKKKKKK.........',
    '..................................',
  ]),
  // STRIKE FRAME 1 (Follow-through): Swept-across martial arc finish, centered solid grounded lunge on row 30!
  strike_follow: makeMatrix([
    '..................................',
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '.....KKKK.KhhHHhhhhhrhK...........',
    '...KKBBbbKKBBBBBBBBbbhK...........',
    '..KBBbbnKKKrhhssSSssrhK...........',
    '...KKKK..KKrhssKWSKSSsK...........',
    '....KKbbnnKrdssKKsKSSsK...........',
    '...KbbnnnKKrddssSSssSsK...........',
    '....KKKK....KudddssdddsK..........',
    '.......KKKKKKKddssdddKK...........',
    '.....KKPPppKKKVVTKKdKK............',
    '....KPppPooKKKVVVTvvK.............',
    '....KPpoPooKKKVVVVvvcKK...........',
    '....KpoPooKKKKVVSSsVvcK...........',
    '....KPpoqoKKKKVSsSsdVvcKK.........',
    '.....KooqqKKKKVsSsdKbbnSsK........',
    '.....KKKKKKKKVVdddKbbnSSsK........',
    '........KKLLllLLllKbbnssdK........',
    '.......KoooqqPPppPPKddddK.........',
    '......KoooqqKKPPPppKKKKK..........',
    '.....KoooqqK..KPPPppK.............',
    '.....KooqqK....KPPppK.............',
    '....KooqqK.....KPPppK.............',
    '....KllzzK.....KLLllK.............',
    '...KllzzzK.....KLLlllK............',
    '...KllzzzK.....KLLlllK............',
    '..KllzzzzKK...KLLllllKK...........',
    '..KzzzzzzzK...KllzzzzzK...........',
    '..KKKKKKKKK...KKKKKKKKK...........',
    '..................................',
  ]),
  // Dedicated braced two-handed ranged emitter pose (Act VII Shenzhen Emitter), grounded flat on row 30!
  ranged_fire: makeMatrix([
    '..................................',
    '.............KKKKKKK..............',
    '...........KKhhHHhhhKK............',
    '....KKKKK.KhhHHhhhhhrhK...........',
    '..KKBBbbbKKBBBBBBBBbbhK...........',
    '.KBBbbnnKKKrhhssSSssrhK...........',
    '..KKKKK..KKrhssKWSKSSsK...........',
    '....KKbbnKKrdssKKsKSSsK...........',
    '...KbbnnKKKrddssSSWWEsK...........',
    '....KKKK....KudddssEEEsK..........',
    '.......KKKKKKKddssddWWWK..........',
    '.....KKPPppKKKVVTKKdKKK...........',
    '....KPppPooKKKVVVTvvK.............',
    '....KPpoPooKKKVVVVvvcKKKKKKK......',
    '....KpoPooKKKKVVSSsVvcMMAAmgK.....',
    '....KPpoqoKKKKVSsSsdVvmAAmmgK.....',
    '.....KooqqKKKKVsSsdKvvggggggK.....',
    '.....KKKKKKKKVVdddKKKKKddddK......',
    '........KKLLllLLllKKK.............',
    '........KoooqqPPppPPpK............',
    '.......KoooqqKKPPPppPPK...........',
    '......KoooqqK..KPPPppPK...........',
    '.....KoooqqK....KPPpppK...........',
    '.....KooqqK......KPPppK...........',
    '....KooqqK.......KPPppK...........',
    '....KllzzK.......KLLllK...........',
    '...KllzzzK.......KLLlllK..........',
    '...KllzzzK.......KLLlllK..........',
    '..KllzzzzKK.....KLLllllKK.........',
    '..KzzzzzzzK.....KllzzzzzK.........',
    '..KKKKKKKKK.....KKKKKKKKK.........',
    '..................................',
  ]),
  hurt: makeMatrix([
    '..................................',
    '............KKKKKKK...............',
    '..........KKhhHHhhhKK.............',
    '...KKKK..KhhHHhhhhhrhK............',
    '.KKBBbbKKKBBBBBBBBbbhK...KKK......',
    '.KBBbnKK.KrhhssSSssrhK..KSSsK.....',
    '..KKKKKK.KrhWKWssWKWK..KSSsdK.....',
    '...KKbbn.KrdWWssSSWWK..KsdKK......',
    '..KbbnnK.KrddssEEESsK.KsdK........',
    '...KKKK...KuddEEEEdsKKsdK.........',
    '.....KKKKKKdddEEEEddKvvK..........',
    '...KKPPppKKVVTEEEVTvvvK...........',
    '..KPppPooKKVVVTTTVvvK.............',
    '..KPpoPooKKVVVVVVvvcK.............',
    '..KpoPooKK.KVVvvvvcK..............',
    '..KPpoqoK..KLLllllK...............',
    '...KooqqK.KoooqqPPppK.............',
    '...KKKKK.KoooqqKPPPppK............',
    '........KoooqqK.KPPPppK...........',
    '.......KoooqqK..KPPpppK...........',
    '.......KooqqK....KPPppK...........',
    '......KllzzKK....KPPppK...........',
    '.....KllzzzK.....KLLllK...........',
    '.....KzzzzzK.....KLLlllK..........',
    '.....KKKKKKK....KLLllllKK.........',
    '................KllzzzzzK.........',
    '................KKKKKKKKK.........',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
  ]),
};

/**
 * Hand-anchored Pixel-Art Attack & Weapon Slash Sprite Matrices!
 * Anchored directly to Lin's extended weapon/strike hand so every weapon swing and Red slash
 * is 100% visually connected and synchronized with Lin's 2-frame strike animation!
 */
export const ATTACK_EFFECT_FRAMES: Record<AttackEffectKey, SpriteMatrix> = {
  red_slash_0: makeMatrix([
    '....KKKKK.............',
    '..KKAAAAAKK...........',
    '.KAAWWWWWAAKK.........',
    'KAAWWVVVVWWAAKK.......',
    'KAWWVVvvVVWWAAK.......',
    '.KKVVvvvVVVWWAAK......',
    '...KvvvVVVVWWAAK......',
    '....KKVVVVWWAAAK......',
    '.....KVVVWWAAAAK......',
    '.....KVVWWAAAAAK......',
    '....KVVWWAAAAAK.......',
    '...KVVWWAAAAKK........',
    '..KVVWWAAAKK..........',
    '.KAAWWAAKK............',
    '..KKKKKK..............',
    '......................',
  ]),
  red_slash_1: makeMatrix([
    '......KKKK............',
    '....KKAAAAKK..........',
    '....KAAWWAAAKK........',
    '.....KKAAWWAAAK.......',
    '.......KAAWWAAAK......',
    '........KAAWWAAK......',
    '........KAAWWAAK......',
    '.......KAAWWAAAK......',
    '......KAAWWAAAK.......',
    '.....KAAWWAAKK........',
    '....KAAWWAKK..........',
    '....KKAAKK............',
    '......KK..............',
    '......................',
    '......................',
    '......................',
  ]),
  dadao_0: makeMatrix([
    '.......KKKKKK.........',
    '.....KKMMMMMMKK.......',
    '....KMMWWWWWWMMKK.....',
    '...KMMWWAAAAWWMMMK....',
    '..KMMWWAAKKAAWWMMK....',
    '..KMMWAAK..KAAWMMK....',
    '.KMMWAAK....KAWMMK....',
    'KLLMMMK......KMMMK....',
    'KAAAMMK......KMMK.....',
    'KLLMMK......KMMK......',
    '.KKKK......KMMK.......',
    '..........KMMK........',
    '.........KKKK.........',
    '......................',
    '......................',
    '......................',
  ]),
  dadao_1: makeMatrix([
    '......................',
    '......................',
    '............KKKK......',
    '..........KKWWWWKK....',
    '........KKWWMMMMWWK...',
    '.......KWWMMKKKKMMK...',
    'KLLLKK.KWWK....KMMK...',
    'KAAAMMMKWWK...KMMK....',
    'KLLLKKMMWWK..KMMK.....',
    '.KKKK..KKWWKKMMK......',
    '.........KKMMMK.......',
    '...........KKKK.......',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
  staff_0: makeMatrix([
    '........KKKKKKKK......',
    '......KKVVVVVVVVK.....',
    '.....KVVAAVVVVVVK.....',
    '....KVVAAAAVVVVVK.....',
    '....KVVVVVVVVVVKK.....',
    '...KLLKKKKKKKKK.......',
    '..KLLlK...............',
    '.KLLlK................',
    'KLLlK.................',
    'KLLK..................',
    '.KK...................',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
  staff_1: makeMatrix([
    '......................',
    '......................',
    '......................',
    '..........KKKKKKK.....',
    '........KKVVVVVVVK....',
    'KLLLLLLLKKVVAAVVVK....',
    'KllllllllKVVVVVVVK....',
    'KKKKKKKKKKVVVVVVKK....',
    '..........KKKKKK......',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
  spear_0: makeMatrix([
    '......................',
    '......................',
    '......................',
    '.............KKK......',
    '...........KKMMMK.....',
    '..........KVVMMWWKK...',
    'KKKKKKKKKKVVVMMWWWWKK.',
    'KLLLLLLLLLVVVMMMMMMMMK',
    'KlllllllllVVVMMggggKK.',
    'KKKKKKKKKKVVVMMggKK...',
    '..........KVVMMKK.....',
    '...........KKKK.......',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
  spear_1: makeMatrix([
    '......................',
    '......................',
    '......................',
    '...............KKK....',
    '.............KKAAAK...',
    '............KVVAAWWKK.',
    '....KKKKKKKKVVVAAWWWWK',
    '....KLLLLLLLVVVMMWWWWK',
    '....KKKKKKKKVVVAAggKK.',
    '............KVVAAKK...',
    '.............KKKK.....',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
  hammer_0: makeMatrix([
    '.......KKKKKKKK.......',
    '......KMMMMMAAAK......',
    '.....KMMmmmmAAAAK.....',
    '.....KMMmmmAAWWAK.....',
    '.....KmmgggAAWWAK.....',
    '.....KgggggAAAAAK.....',
    '......KKKKKKKKKK......',
    '.....KLLlK............',
    '....KLLlK.............',
    '...KLLlK..............',
    '..KLLlK...............',
    '.KLLlK................',
    '..KKK.................',
    '......................',
    '......................',
    '......................',
  ]),
  hammer_1: makeMatrix([
    '......................',
    '......................',
    '......................',
    '...........KKKKKKKK...',
    '..........KMMMMMAAAK..',
    '.........KMMmmmmAAAAK.',
    'KKKKKKKKKKMMmmmAAWWAK.',
    'KLLLLLLLLKmmgggAAWWAK.',
    'KKKKKKKKKKgggggAAAAAK.',
    '..........KKKKKKKKKK..',
    '.............KKAAAK...',
    '..............KKKK....',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
  codex_0: makeMatrix([
    '......KKKKK...........',
    '....KKAAAAAKK.........',
    '...KAAWWWWWAAKK.......',
    '..KAAWWMMMMWWAAK......',
    'KKKKWWMMKKMMWWAAK.....',
    'KTTKWWK....KWWAAK.....',
    'KAAKWWK....KWWAAK.....',
    'KTTKWWK....KWWAAK.....',
    'KKKKWWMMKKMMWWAAK.....',
    '..KAAWWMMMMWWAAK......',
    '...KAAWWWWWAAKK.......',
    '....KKAAAAAKK.........',
    '......KKKKK...........',
    '......................',
    '......................',
    '......................',
  ]),
  codex_1: makeMatrix([
    '......................',
    '........KKKK..........',
    '......KKAAAAKK........',
    '.....KAAWWWWAAKK......',
    '......KKAAWWWWAAK.....',
    '........KKAAWWAAK.....',
    '..........KAAWWAK.....',
    '..........KAAWWAK.....',
    '........KKAAWWAAK.....',
    '......KKAAWWWWAAK.....',
    '.....KAAWWWWAAKK......',
    '......KKAAAAKK........',
    '........KKKK..........',
    '......................',
    '......................',
    '......................',
  ]),
  wrench_0: makeMatrix([
    '.........KKKKKK.......',
    '.......KKMMMMMMKK.....',
    '......KMMWWKKWWMMK....',
    '......KMMK....KMMK....',
    '......KMMK...KKMMK....',
    '.....KMMmKKKKMMMK.....',
    '....KMMmmMMMMMKK......',
    '...KMMmmMMKKKK........',
    '..KMMmmMMK............',
    '.KAAmmMMK.............',
    '.KAAmMMK..............',
    '..KKKKK...............',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
  wrench_1: makeMatrix([
    '......................',
    '......................',
    '.............KKKKKK...',
    '...........KKMMMMMMK..',
    '..........KMMWWKKWWK..',
    'KKKKKKKKKKMMmmK.......',
    'KAAAMMMMMMMMmmKKKK....',
    'KKKKKKKKKKMMmmMMMMMK..',
    '..........KMMWWKKWWK..',
    '...........KKMMMMMMK..',
    '.............KKKKKK...',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
  emitter_0: makeMatrix([
    '......................',
    '......................',
    '.......KK.............',
    '......KAAK............',
    '..KKKKAAWWKK..........',
    '.KAAWWWWWWWWKK........',
    'KAAWWWWWWWWWWAAKK.....',
    'KAAWWWWWWWWWWWWAAK....',
    'KAAWWWWWWWWWWAAKK.....',
    '.KAAWWWWWWWWKK........',
    '..KKKKAAWWKK..........',
    '......KAAK............',
    '.......KK.............',
    '......................',
    '......................',
    '......................',
  ]),
  emitter_1: makeMatrix([
    '......................',
    '......................',
    '......................',
    '......................',
    '....KKKKKK............',
    '..KKAAAAAAKK..........',
    '.KAAWWWWWWAAKK........',
    '..KKAAAAAAKK..........',
    '....KKKKKK............',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
  ]),
};

/**
 * 30x32 Classic Metal Slug Rebel Army Soldier (patrol_charger):
 * ALL grounded poses (idle, run_0, run_1, telegraph) plant boots firmly on EXACTLY row 29!
 */
export const REBEL_SOLDIER_FRAMES: Record<RebelPoseKey, SpriteMatrix> = {
  idle: makeMatrix([
    '..............................',
    '..........KKKKKKKK............',
    '........KKHHHhhhhrKK..........',
    '.......KHHhhhhhhrrrrK.........',
    '......KHhhhhhhhhrrrrrK........',
    '.....KhhhhhhhhhrrrrrrrK.......',
    '....KKKKKKKKKKKKKKKKKKK.......',
    '.......KrssSssSsSsdK..........',
    '.......KrdKSsSsKssSK..........',
    '......KKrddssSSsssSSK.........',
    '......KudddsdsSWWsddK.........',
    '.....KKPppKdddsddddK..........',
    '....KPpPooKVVVvvvvcK..........',
    '....KPpoooKVVssSvvcK..........',
    '....KpooqoKVSsSsdvcK..........',
    '....KpooqqKKssddVvcKKKK.......',
    '.....KooqqKVVddSSsKMmmgK......',
    '.....KKKKKKvvcKssdKKMmgK......',
    '.......KLLllLLllKKK.KggK......',
    '........KccqqVVvvVK..KK.......',
    '........KcccqKVVvvK...........',
    '........KcccqKVVvvK...........',
    '........KccqqKVVvvK...........',
    '........KccqqKVVvK............',
    '........KllzzKLLllK...........',
    '........KllzzKLLllK...........',
    '.......KllzzzKLLllK...........',
    '.......KzzzzzKLLlllKK.........',
    '.......KzzzzzKllzzzzK.........',
    '.......KKKKKK.KKKKKKK.........',
    '..............................',
    '..............................',
  ]),
  run_0: makeMatrix([
    '..............................',
    '...........KKKKKKKK...........',
    '.........KKHHHhhhhrKK.........',
    '........KHHhhhhhhrrrrK........',
    '.......KHhhhhhhhhrrrrrK.......',
    '......KhhhhhhhhhrrrrrrrK......',
    '.....KKKKKKKKKKKKKKKKKKK......',
    '........KrssSssSsSsdK.........',
    '........KrdKSsSsKssSK.........',
    '.......KKrddssSSsssSSK........',
    '.......KudddsdsSWWsddK........',
    '......KKPppKdddsddddK.........',
    '.....KPpPooKVVVvvvvcK.........',
    '.....KPpoooKVVssSvvcK.........',
    '.....KpooqoKVSsSsdvcKKKK......',
    '.....KpooqqKKssddVvcMmmgK.....',
    '......KooqqKVVddSSsKKMmgK.....',
    '......KKKKKKvvcKssdKKKggK.....',
    '........KLLllLLllKKK..KK......',
    '.......KcccqqVVvvVVvK.........',
    '......KcccqqKKVVvvVVvK........',
    '.....KcccqqK..KVVvvVvcK.......',
    '....KcccqqK....KVVvvvcK.......',
    '...KccqqK.......KvvvvcK.......',
    '..KllzzKK.......KvvvvcK.......',
    '.KllzzzK.........KLLllK.......',
    '.KzzzzzK.........KLLlllK......',
    '.KzzzzK.........KLLllllKK.....',
    '..KzzzK.........KllzzzzzK.....',
    '..KKKKK.........KKKKKKKKK.....',
    '..............................',
    '..............................',
  ]),
  run_1: makeMatrix([
    '..............................',
    '..............................',
    '...........KKKKKKKK...........',
    '.........KKHHHhhhhrKK.........',
    '........KHHhhhhhhrrrrK........',
    '.......KHhhhhhhhhrrrrrK.......',
    '......KhhhhhhhhhrrrrrrrK......',
    '.....KKKKKKKKKKKKKKKKKKK......',
    '........KrssSssSsSsdK.........',
    '........KrdKSsSsKssSK.........',
    '.......KKrddssSSsssSSK........',
    '.......KudddsdsSWWsddK........',
    '......KKPppKdddsddddK.........',
    '.....KPpPooKVVVvvvvcK.........',
    '.....KPpoooKVVssSvvcK.........',
    '.....KpooqoKVSsSsdvcKKKK......',
    '.....KpooqqKKssddVvcMmmgK.....',
    '......KooqqKVVddSSsKKMmgK.....',
    '......KKKKKKvvcKssdKKKggK.....',
    '........KLLllLLllKKK..KK......',
    '.......KcccqqVVvvVVvK.........',
    '......KcccqKKVVvvVVvK.........',
    '.....KccqqK.KVVvvvvcK.........',
    '.....KllzzK.KvvvvcK...........',
    '.....KzzzzK.KvvvvcK...........',
    '.....KKKKKK.KLLllK............',
    '...........KLLlllK............',
    '..........KLLllllKK...........',
    '..........KllzzzzzK...........',
    '..........KKKKKKKKK...........',
    '..............................',
    '..............................',
  ]),
  telegraph: makeMatrix([
    '..............................',
    '..............................',
    '...........KKKKKKKK...........',
    '.........KKHHHhhhhrKK.........',
    '........KHHhhhhhhrrrrK........',
    '.......KHhhhhhhhhrrrrrK.......',
    '......KhhhhhhhhhrrrrrrrK......',
    '.....KKKKKKKKKKKKKKKKKKK......',
    '........KrssSssSsSsdK.........',
    '........KrdKSsSsKssSK.........',
    '.......KKrddssSSsssSSK........',
    '.......KudddsdsSWEWddK........',
    '......KKPppKdddsEEEddK........',
    '.....KPpPooKVVVvvvvcKKKKKK....',
    '.....KPpoooKVVssSvvcSSssdK....',
    '.....KpooqoKVSsSsdvcSssddK....',
    '.....KpooqqKKssddVvcKKKKK.....',
    '......KooqqKVVVVvvcK..........',
    '......KKKKKKLLllllKK..........',
    '.......KcccqqVVvvVVvvK........',
    '......KcccqqKKVVvvVVvK........',
    '.....KcccqqK..KVVvvvcK........',
    '....KccqqK.....KvvvvcK........',
    '....KccqqK......KvvvcK........',
    '...KllzzK.......KLLllK........',
    '...KllzzK.......KLLllK........',
    '..KllzzzK......KLLlllK........',
    '.KllzzzzKK....KLLllllKK.......',
    '.KzzzzzzzK....KllzzzzzK.......',
    '.KKKKKKKKK....KKKKKKKKK.......',
    '..............................',
    '..............................',
  ]),
  panic: makeMatrix([
    '..............................',
    '....KKK.....KKKKKKKK...KKK....',
    '...KSSsK..KKHHHhhhhrKKKSSsK...',
    '...KSssdKKHHhhhhhhrrrrKSsdK...',
    '....KssdKHhhhhhhhhrrrrKsdK....',
    '.....KvvKhhhhhhhhhrrrrKvvK....',
    '......KvvKKKKKKKKKKKKKKvvK....',
    '.......KvvKrssSssSsSsdKvvK....',
    '........KvKrhWKWssWKWKvvK.....',
    '.........KKrdWWssSSWWKKK......',
    '.........KrddssEEESsdK........',
    '.........KuddEEEEEdK..........',
    '......KKPPKddEEEEEddK.........',
    '.....KPpPoKVVTEEEVvcK.........',
    '.....KPpooKVVVVVVvvcK.........',
    '.....KpoqoKVVvvvvvvcK.........',
    '......KooKKLLllllllK..........',
    '......KKKKcccqqVVvvvK.........',
    '........KcccqqKVVvvvK.........',
    '.......KcccqqK.KVVvvvcK.......',
    '......KccqqK...KvvvvcK........',
    '.....KllzzK.....KLLllK........',
    '....KllzzzK.....KLLlllK.......',
    '....KzzzzzK....KLLllllKK......',
    '....KKKKKKK....KllzzzzzK......',
    '...............KKKKKKKKK......',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
  ]),
};

/**
 * 34x34 Metal Slug Heavy Shield Trooper (shielded_enforcer)
 */
export const SHIELD_TROOPER_FRAMES: Record<ShieldTrooperPoseKey, SpriteMatrix> = {
  march_0: makeMatrix([
    '..................................',
    '...........KKKKKK.................',
    '..........KBBbbnnK................',
    '.........KKBbbbbnKK...............',
    '.......KKMMMMMMMMggKK.............',
    '......KMMmmmmmmmmggggK............',
    '.....KMmmmmmmmmmmgggggK...........',
    '....KKKKKKKKKKKKKKKKKKK...........',
    '......KggKAAKKAAKggK....KKKKKKKK..',
    '......KggKKKKKKKKggK...KMMmmmmggK.',
    '.......KddssSSssddK....KMmmmmmmgK.',
    '......KKdddddddddKK....KMmAAmmmgK.',
    '....KKMMmmKBBBBbbKK....KMmAAmmmgK.',
    '...KMmmgggKBBbbnnKK....KMmmmmmmgK.',
    '...KMmggggKBbbnSSsK....KMMmAAmmgK.',
    '...KmmggggKbbnSsSdK....KMmAAAAmgK.',
    '....KgggggKbbnSssdK....KMmAAaAmgK.',
    '....KKKKKKKVVVVvvcK....KMmAAAAmgK.',
    '......KLLllLLLLllK.....KMmmAAmmgK.',
    '.....KgggggKMMmmMMK....KMmmmmmmgK.',
    '.....KgggggKMmmmMMK....KMMmmmmggK.',
    '.....KgggggKmmmMMgK....KMmmmmmmgK.',
    '.....KggggK.KmmmggK....KMmmmmmmgK.',
    '....KllzzK..KLLllK.....KmmggggggK.',
    '....KllzzK..KLLllK......KKKKKKKK..',
    '...KllzzzK..KLLlllK...............',
    '..KllzzzzKKKLLllllKK..............',
    '..KzzzzzzzKKllzzzzzK..............',
    '..KKKKKKKKKKKKKKKKKK..............',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
  ]),
  march_1: makeMatrix([
    '..................................',
    '..................................',
    '...........KKKKKK.................',
    '..........KBBbbnnK................',
    '.........KKBbbbbnKK...............',
    '.......KKMMMMMMMMggKK.............',
    '......KMMmmmmmmmmggggK............',
    '.....KMmmmmmmmmmmgggggK...........',
    '....KKKKKKKKKKKKKKKKKKK.KKKKKKKK..',
    '......KggKAAKKAAKggK...KMMmmmmggK.',
    '......KggKKKKKKKKggK...KMmmmmmmgK.',
    '.......KddssSSssddK....KMmAAmmmgK.',
    '......KKdddddddddKK....KMmAAmmmgK.',
    '....KKMMmmKBBBBbbKK....KMmmmmmmgK.',
    '...KMmmgggKBBbbnnKK....KMMmAAmmgK.',
    '...KMmggggKBbbnSSsK....KMmAAAAmgK.',
    '...KmmggggKbbnSsSdK....KMmAAaAmgK.',
    '....KgggggKbbnSssdK....KMmAAAAmgK.',
    '....KKKKKKKVVVVvvcK....KMmmAAmmgK.',
    '......KLLllLLLLllK.....KMmmmmmmgK.',
    '.....KgggggKMMmmMMK....KMMmmmmggK.',
    '......KggggKMmmmggK....KMmmmmmmgK.',
    '......KgggK.KmmmggK....KMmmmmmmgK.',
    '......KllzK.KLLllK.....KmmggggggK.',
    '.....KllzzK.KLLllK......KKKKKKKK..',
    '.....KzzzzK.KLLlllK...............',
    '.....KKKKKKKLLllllKK..............',
    '...........KllzzzzzK..............',
    '...........KKKKKKKKK..............',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
  ]),
  exposed: makeMatrix([
    '..................................',
    '..........KKKKKK..................',
    '.........KBBbbnnK.................',
    '.......KKMMMMMMMMggKK.............',
    '......KMMmmmmmmmmggggK............',
    '.....KKKKKKKKKKKKKKKKK............',
    '......KrssWKWssWKWsdK.............',
    '......KrdWWssSSWWsdK..............',
    '......KrddssEEESsdK...............',
    '.......KuddEEEEEdK................',
    '.....KKMMmmKEEEbbKK...............',
    '....KMmmgggKBBbbnnKK..............',
    '....KMmggggKBbbnSSsK..............',
    '....KmmggggKbbnSsSdK..............',
    '.....KgggggKbbnSssdK..............',
    '.....KKKKKKKVVVVvvcK..............',
    '.......KLLllLLLLllK...............',
    '......KgggggKMMmmMMK..............',
    '......KgggggKMmmmggK..............',
    '......KggggK.KmmmggK..............',
    '......KggggK.KmmmggK..............',
    '.....KllzzK..KLLllK...............',
    '.....KllzzK..KLLllK...............',
    '....KllzzzK..KLLlllK..............',
    '...KllzzzzKKKLLllllKK.............',
    '...KzzzzzzzKKllzzzzzK.............',
    '...KKKKKKKKKKKKKKKKKK.............',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
  ]),
};

/**
 * 26x26 Classic SNK Metal Slug Mini-UFO / Hover Drone (hover_orbiter)
 */
export const HOVER_DRONE_FRAMES: Record<DronePoseKey, SpriteMatrix> = {
  hover_0: makeMatrix([
    '..........................',
    '..........KKKKKK..........',
    '.........KMMAAmmK.........',
    '.......KKMMMMMMMMKK.......',
    '.....KKMMmmmmmmmmggKK.....',
    '....KMMmmmmmmmmmmggggK....',
    '...KMmmmMMmmmmmmmmggggK...',
    '..KMMmmMMmmKKKKKKmmggggK..',
    '..KMmmmmmmKWWaaWWKmmgggK..',
    '.KKMMMMMMKWWaAAaWWKggggKK.',
    'KMMmmmmmmKWWaaaaWWKggggggK',
    'KMmAAmmmmKWWaKKaWWKggggAgK',
    'KgggggggggKKKKKKKKgggggggK',
    '.KKggggggggggggggggggggKK.',
    '...KKggggggggggggggggKK...',
    '.....KKKMMggggggMMKKK.....',
    '.......KmgK....KmgK.......',
    '.......KaaK....KaaK.......',
    '........KA......KA........',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
  ]),
  hover_1: makeMatrix([
    '..........................',
    '..........................',
    '..........KKKKKK..........',
    '.........KMMAAmmK.........',
    '.......KKMMMMMMMMKK.......',
    '.....KKMMmmmmmmmmggKK.....',
    '....KMMmmmmmmmmmmggggK....',
    '...KMmmmMMmmmmmmmmggggK...',
    '..KMMmmMMmmKKKKKKmmggggK..',
    '..KMmmmmmmKWWaaWWKmmgggK..',
    '.KKMMMMMMKWWaAAaWWKggggKK.',
    'KMMmmmmmmKWWaaaaWWKggggggK',
    'KMmAAmmmmKWWaKKaWWKggggAgK',
    'KgggggggggKKKKKKKKgggggggK',
    '.KKggggggggggggggggggggKK.',
    '...KKggggggggggggggggKK...',
    '.....KKKMMggggggMMKKK.....',
    '.......KmgK....KmgK.......',
    '.......KAAK....KAAK.......',
    '.......KaaK....KaaK.......',
    '........KA......KA........',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
  ]),
  telegraph: makeMatrix([
    '..........................',
    '..........KKKKKK..........',
    '.........KAAaaAAK.........',
    '.......KKMMMMMMMMKK.......',
    '.....KKMMmmmmmmmmggKK.....',
    '....KMMmmmmmmmmmmggggK....',
    '...KMmmmMMmmmmmmmmggggK...',
    '..KMMmmMMmmKKKKKKmmggggK..',
    '..KMmmmmmmKaaAAaaKmmgggK..',
    '.KKMMMMMMKaAAWWAAaKggggKK.',
    'KMMmmmmmmKaAAWWAAaKggggggK',
    'KMmAAmmmmKaaAAAAaaKggggAgK',
    'KgggggggggKKKKKKKKgggggggK',
    '.KKggggggggggggggggggggKK.',
    '...KKggggggggggggggggKK...',
    '.....KKKMMggggggMMKKK.....',
    '.......KmgK....KmgK.......',
    '......KAAaK....KAAaK......',
    '.......KAA......KAA.......',
    '........Ka......Ka........',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
  ]),
};

/**
 * 36x28 Metal Slug Rebel Field Cannon + Peeking Helmeted Rebel Gunner (naval_cannon)!
 */
export const CANNON_ARTILLERY_FRAMES: Record<CannonPoseKey, SpriteMatrix> = {
  idle: makeMatrix([
    '....................................',
    '......KKKKKK........................',
    '....KKHHHhhhrK......................',
    '...KHHhhhhhrrrK.....................',
    '..KKKKKKKKKKKKK.....................',
    '....KrssSsSsSK......................',
    '....KrdKSsKssK......................',
    '....KrddssSWWK.....KKKKKKKKKKKKKKK..',
    '...KKVVvvvddK...KKKMMMMMMMMMMMMAAgK.',
    '..KVVvvvvcKK...KMMmmmmmmmmmmmmMAAgK.',
    '..KVVvSSsK....KMMmmmmmmmmmmmmmmAAgK.',
    '..KvvvSsdK....KMmmmmmmmmmmmmmmmAAgK.',
    '..KLLlllKK....KggggggggggggggggAAgK.',
    '..KVVvvcK......KKKgggggggggggggAAgK.',
    '..KvvvcK..KKKKKKKKKKKKKKggggKKKKKK..',
    '..KLLlK..KLLllllLLllllLLKK..........',
    '.KLLllK.KLLllKKKKKKllLLllK..........',
    '.KllzzK.KllKKLLllLLKKllzzK..........',
    '.KKKKKK.KKKLLllAAllLLKKzzK..........',
    '.........KLLlAAKKAAAlLKzK...........',
    '.........KLLlAAKKAAAlLKzK...........',
    '.........KLLllAAAlLLLKKK............',
    '..........KKLLllllLLKK..............',
    '............KKKKKKKK................',
    '....................................',
    '....................................',
    '....................................',
    '....................................',
  ]),
  telegraph: makeMatrix([
    '....................................',
    '....................................',
    '......KKKKKK.............AA.........',
    '....KKHHHhhhrK..........AAAA........',
    '...KHHhhhhhrrrK..........AA.........',
    '..KKKKKKKKKKKKK.....................',
    '....KrWKWssWK.......................',
    '....KrdWWssWWK....KKKKKKKKKKKKKKK...',
    '....KrddsEEEK..KKKMMMMMMMMMMMMAAgK..',
    '...KSSVVvEEK..KMMmmmmmmmmmmmmMAAgK..',
    '..KSSsVVvcKK.KMMmmmmmmmmmmmmmmAAgK..',
    '..KssdVvcK...KMmmmmmmmmmmmmmmmAAgK..',
    '..KLLlllKK...KggggggggggggggggAAgK..',
    '..KVVvvcK.....KKKgggggggggggggAAgK..',
    '..KvvvcK.KKKKKKKKKKKKKKggggKKKKKK...',
    '..KLLlK.KLLllllLLllllLLKK...........',
    '.KLLllKKLLllKKKKKKllLLllK...........',
    '.KllzzKKllKKLLllLLKKllzzK...........',
    '.KKKKKKKKKLLllAAllLLKKzzK...........',
    '........KLLlAAKKAAAlLKzK............',
    '........KLLlAAKKAAAlLKzK............',
    '........KLLllAAAlLLLKKK.............',
    '.........KKLLllllLLKK...............',
    '...........KKKKKKKK.................',
    '....................................',
    '....................................',
    '....................................',
    '....................................',
  ]),
  recoil: makeMatrix([
    '....................................',
    '....................................',
    '.....KKKKKK.........................',
    '...KKHHHhhhrK.......................',
    '..KHHhhhhhrrrK......................',
    '.KKKKKKKKKKKKK......................',
    '...KrWKWssWK........................',
    '...KrdWWssWWK..KKKKKKKKKKKKKKK...AA.',
    '...KrddsEEEK.KKMMMMMMMMMMMMAAgK.AAaA',
    '..KSSVVvEEK.KMMmmmmmmmmmmmmMAAgKAaaA',
    '.KSSsVVvcKKKMMmmmmmmmmmmmmmmAAgKAAaA',
    '.KssdVvcK..KMmmmmmmmmmmmmmmmAAgK.AA.',
    '.KLLlllKK..KggggggggggggggggAAgK....',
    '.KVVvvcK....KKKgggggggggggggAAgK....',
    '.KvvvcK.KKKKKKKKKKKKKKggggKKKKKK....',
    '.KLLlK.KLLllllLLllllLLKK............',
    'KLLllKKLLllKKKKKKllLLllK............',
    'KllzzKKllKKLLllLLKKllzzK............',
    'KKKKKKKKKLLllAAllLLKKzzK............',
    '.......KLLlAAKKAAAlLKzK.............',
    '.......KLLlAAKKAAAlLKzK.............',
    '.......KLLllAAAlLLLKKK..............',
    '........KKLLllllLLKK................',
    '..........KKKKKKKK..................',
    '....................................',
    '....................................',
    '....................................',
    '....................................',
  ]),
};

/**
 * Offscreen sprite cache: bakes each (matrix + palette) once onto a tiny crisp <canvas>,
 * making every character and attack effect render in 1 single drawImage() call!
 */
const spriteCanvasCache = new Map<string, HTMLCanvasElement>();

function getOrBakeSprite(
  cacheKey: string,
  matrix: SpriteMatrix,
  palette: SpritePalette
): HTMLCanvasElement | null {
  const cached = spriteCanvasCache.get(cacheKey);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = matrix.width;
  canvas.height = matrix.height;
  const sctx = canvas.getContext('2d');
  if (!sctx) return null;

  for (let y = 0; y < matrix.height; y++) {
    const row = matrix.rows[y];
    for (let x = 0; x < matrix.width; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      sctx.fillStyle = col;
      sctx.fillRect(x, y, 1, 1);
    }
  }

  spriteCanvasCache.set(cacheKey, canvas);
  return canvas;
}

function px(v: number): number {
  return Math.round(v * 0.5) * 2;
}

/**
 * Draws any cached Metal Slug pixel matrix anchored cleanly by bottom-center (cx, bottomY)
 * with exact centered X-pivot so flipping left/right never displaces legs or torso!
 */
function drawSpriteAnchored(
  ctx: CanvasRenderingContext2D,
  cacheKey: string,
  matrix: SpriteMatrix,
  palette: SpritePalette,
  cx: number,
  bottomY: number,
  facing: 1 | -1,
  pixelUnit = 2,
  footTrimRows = 1
): void {
  const sprite = getOrBakeSprite(cacheKey, matrix, palette);
  const drawW = matrix.width * pixelUnit;
  const drawH = matrix.height * pixelUnit;
  const anchorOffsetY = (matrix.height - footTrimRows) * pixelUnit;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(px(cx), px(bottomY));
  if (facing === -1) {
    ctx.scale(-1, 1);
  }
  if (sprite) {
    ctx.drawImage(sprite, Math.round(-drawW * 0.5), Math.round(-anchorOffsetY), drawW, drawH);
  }
  ctx.restore();
}

const RUN_CYCLE_POSES: readonly HeroPoseKey[] = [
  'run_0',
  'run_1',
  'run_2',
  'run_3',
  'run_4',
  'run_5',
];

/**
 * Selects the exact coherent Metal Slug animation pose for Lin:
 * - Grounded idle (|vx| <= 6): upright vertical stance (idle_0 / idle_1)
 * - Grounded locomotion (|vx| > 6): 6-frame run cycle (run_0 -> run_5)
 * - Airborne (!grounded): jump_up on ascent, jump_fall on descent, snapping back immediately on landing
 * - Combat / Dash / Hurt: dedicated synchronized poses
 */
export function selectHeroPose(player: PlayerState, time: number): HeroPoseKey {
  if (player.hitFlash > 0) return 'hurt';
  if (player.dashTimer > 0) return 'dash';

  const activeAttack = Math.max(player.attackTimer, player.weaponAnimTimer);
  if (activeAttack > 0) {
    if (player.weapon === 'shenzhen_emitter' && player.weaponAnimTimer > 0) {
      return 'ranged_fire';
    }
    return activeAttack > 0.12 ? 'strike_windup' : 'strike_follow';
  }

  if (!player.grounded) {
    return player.vy < 40 ? 'jump_up' : 'jump_fall';
  }
  if (Math.abs(player.vx) > 6) {
    const idx = Math.abs(Math.floor(player.walkDist * 0.11)) % RUN_CYCLE_POSES.length;
    return RUN_CYCLE_POSES[idx];
  }
  return Math.sin(time * 4.2) > 0 ? 'idle_0' : 'idle_1';
}

/**
 * Maps active weapon or Red strike to its hand-anchored 2-frame pixel-art effect matrix.
 */
export function selectAttackEffectKey(
  weapon: WeaponId | null,
  weaponAnimTimer: number,
  attackTimer: number,
  stance: Stance
): AttackEffectKey | null {
  if (weapon && weaponAnimTimer > 0) {
    const f: '0' | '1' = weaponAnimTimer > 0.12 ? '0' : '1';
    switch (weapon) {
      case 'dadao':
        return `dadao_${f}`;
      case 'may4_staff':
        return `staff_${f}`;
      case 'long_march_spear':
        return `spear_${f}`;
      case 'furnace_hammer':
        return `hammer_${f}`;
      case 'archive_codex':
        return `codex_${f}`;
      case 'sez_wrench':
        return `wrench_${f}`;
      case 'shenzhen_emitter':
        return `emitter_${f}`;
    }
  }
  if (stance === 'red' && attackTimer > 0) {
    return attackTimer > 0.11 ? 'red_slash_0' : 'red_slash_1';
  }
  return null;
}

/**
 * Renders our Chibi Young Chinese Protagonist (Lin) inside ONE SINGLE horizontal-flip container
 * (`ctx.translate(cx, bottomY); ctx.scale(player.facing * sx, sy);`), oriented facing right (+X)
 * by default so head, bandana, backpack, torso, arms, seamless hips, rear/front legs, boots,
 * and hand-anchored attack effects all mirror cohesively around the central hitbox X-pivot!
 */
export function drawMetalSlugHero(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  time: number,
  isTitleMode: boolean
): void {
  // Dash afterimages rendered with matching Chibi silhouette & single horizontal flip
  for (const ghost of player.afterimages) {
    const gCx = px(ghost.x + player.w * 0.5);
    const gBottomY = px(ghost.y + player.h);
    ctx.save();
    ctx.globalAlpha = ghost.alpha * 0.34;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(gCx, gBottomY);
    ctx.scale(ghost.facing, 1);
    drawChibiHeroBody(ctx, player, time, ghost.stance);
    ctx.restore();
  }

  if (!isTitleMode && player.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) {
    return;
  }

  const cx = px(player.x + player.w * 0.5);
  const bottomY = px(player.y + player.h);
  const flash = player.hitFlash > 0;
  const paletteKey: Stance | 'flash' = flash ? 'flash' : player.stance;
  const sx = player.scaleX || 1;
  const sy = player.scaleY || 1;

  // SINGLE container transform at central X-pivot & exact ground collision line (player.y + player.h)
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(cx, bottomY);
  ctx.scale(player.facing * sx, sy);

  // Subtle grounded contact shadow anchored strictly under both boots on y=0
  if (player.grounded) {
    ctx.fillStyle = 'rgba(20, 14, 28, 0.32)';
    ctx.fillRect(-14, -2, 28, 4);
  }

  // Draw complete Chibi body (28x28 logical px) facing RIGHT (+X) by default
  drawChibiHeroBody(ctx, player, time, paletteKey);

  // Hand-anchored coherent pixel-art weapon slash / martial strike effect (inherits the same single flip!)
  const effectKey = selectAttackEffectKey(
    player.weapon,
    player.weaponAnimTimer,
    player.attackTimer,
    player.stance
  );
  if (effectKey) {
    const effMat = ATTACK_EFFECT_FRAMES[effectKey];
    const effPal = HERO_PALETTES[player.stance];
    const effSprite = getOrBakeSprite(`eff_${effectKey}_${player.stance}`, effMat, effPal);
    if (effSprite) {
      const isSpear = effectKey.startsWith('spear_');
      const isEmitter = effectKey.startsWith('emitter_');
      const handOffsetX = isSpear ? 16 : isEmitter ? 20 : 14;
      const handOffsetY = isEmitter ? -22 : -24;
      const drawW = effMat.width * 2;
      const drawH = effMat.height * 2;
      ctx.drawImage(effSprite, handOffsetX, Math.round(handOffsetY - drawH * 0.5), drawW, drawH);
    }
  }

  ctx.restore();
}

/**
 * Renders all 4 enemy archetypes using authentic SNK Metal Slug pixel-art matrices!
 */
export function drawMetalSlugEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  stageId: number,
  time: number
): void {
  ctx.save();
  const cx = px(e.x + e.w * 0.5);
  const bottomY = px(e.y + e.h);
  const flash = e.hitFlash > 0;
  const pal = getRebelPalette(stageId, flash);

  if (e.state === 'ko') {
    ctx.globalAlpha = Math.max(0, e.koTimer / 0.42);
  }

  if (e.archetype === 'naval_cannon') {
    const pose: CannonPoseKey =
      e.state === 'telegraph' ? 'telegraph' : e.state === 'recover' ? 'recoil' : 'idle';
    const shake = e.state === 'telegraph' ? px(Math.sin(time * 48) * 2) : 0;
    drawSpriteAnchored(
      ctx,
      `cannon_${pose}_s${stageId}_${flash ? 'f' : 'n'}`,
      CANNON_ARTILLERY_FRAMES[pose],
      pal,
      cx + shake,
      bottomY + 2,
      e.facing,
      2,
      4
    );
  } else if (e.archetype === 'hover_orbiter') {
    const hy = px(Math.sin(time * 5.2 + e.animPhase) * 6);
    const pose: DronePoseKey =
      e.state === 'telegraph'
        ? 'telegraph'
        : Math.sin(time * 10 + e.animPhase) > 0
        ? 'hover_0'
        : 'hover_1';
    const dronePal: SpritePalette = flash
      ? HERO_PALETTES.flash
      : {
          ...pal,
          a:
            e.state === 'telegraph'
              ? '#ff3b30'
              : stageId === 0
              ? '#34d399'
              : stageId === 1
              ? '#fbbf24'
              : stageId === 2
              ? '#7dd3fc'
              : stageId === 3
              ? '#fb923c'
              : stageId === 4
              ? '#e879f9'
              : '#38bdf8',
        };
    drawSpriteAnchored(
      ctx,
      `drone_${pose}_s${stageId}_${flash ? 'f' : 'n'}`,
      HOVER_DRONE_FRAMES[pose],
      dronePal,
      cx,
      bottomY + hy + 4,
      e.facing,
      2,
      5
    );
  } else if (e.archetype === 'shielded_enforcer') {
    const pose: ShieldTrooperPoseKey = !e.shielded
      ? 'exposed'
      : Math.sin(time * 7 + e.animPhase) > 0
      ? 'march_0'
      : 'march_1';
    drawSpriteAnchored(
      ctx,
      `shield_${pose}_s${stageId}_${flash ? 'f' : 'n'}`,
      SHIELD_TROOPER_FRAMES[pose],
      pal,
      cx,
      bottomY + 2,
      e.facing,
      2,
      5
    );
  } else {
    const shocked = flash || e.state === 'ko' || e.state === 'stunned';
    const isCharging = e.state === 'attack';
    let pose: RebelPoseKey = 'idle';
    if (shocked) {
      pose = 'panic';
    } else if (e.state === 'telegraph') {
      pose = 'telegraph';
    } else if (Math.abs(e.vx) > 4 || isCharging) {
      const freq = isCharging ? 18 : 9;
      pose = Math.sin(time * freq + e.animPhase) > 0 ? 'run_0' : 'run_1';
    }

    drawSpriteAnchored(
      ctx,
      `rebel_${pose}_s${stageId}_${flash ? 'f' : 'n'}`,
      REBEL_SOLDIER_FRAMES[pose],
      pal,
      cx,
      bottomY + 2,
      e.facing,
      2,
      2
    );

    if (e.state === 'telegraph') {
      const exX = px(cx);
      const exY = px(bottomY - 68);
      ctx.fillStyle = '#1f1a13';
      ctx.fillRect(exX - 4, exY - 16, 8, 12);
      ctx.fillRect(exX - 4, exY - 2, 8, 6);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(exX - 2, exY - 14, 4, 8);
      ctx.fillRect(exX - 2, exY, 4, 2);
    }
  }

  ctx.restore();
}
