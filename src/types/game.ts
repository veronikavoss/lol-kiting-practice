export type ChampionId = 'jinx' | 'kogmaw' | 'vayne';

export type EnemyArchetype = 'bruiser' | 'mage' | 'adc';

export type GameMode = 'sandbox' | 'challenge';

export type AttackPhase = 'READY' | 'WINDUP' | 'COOLDOWN';

export type TargetChampOnlyMode = 'toggle' | 'hold';

export type CancelRating = 'PERFECT' | 'GOOD' | 'LATE';

export type BootsId = 'berserkers' | 'swiftness' | 'vamp_boots' | 'mercs';

export interface BootsSpec {
  id: BootsId;
  name: string;
  shortName: string;
  color: string;
  asPct: number;
  msFlat: number;
  lifestealPct: number;
  tenacityPct: number;
  slowResistPct: number;
  magicReducePct: number;
  desc: string;
}

export type ItemId =
  | 'guinsoo'
  | 'navori'
  | 'kraken'
  | 'botrk'
  | 'runaan'
  | 'phantom_dancer'
  | 'rfc'
  | 'wits_end'
  | 'ie'
  | 'ldr'
  | 'terminus';

export type KeystoneRuneId = 'lethal_tempo' | 'pta' | 'fleet' | 'hail_of_blades';
export type LegendRuneId = 'alacrity' | 'bloodline' | 'haste';
export type CombatRuneId = 'coup_de_grace' | 'cut_down' | 'last_stand';
export type SecondaryRuneId = 'nimbus_cloak' | 'celerity' | 'gathering_storm' | 'taste_of_blood';
export type ShardRow1Id = 'as' | 'ad' | 'ah';
export type ShardRow2Id = 'ms' | 'ad' | 'hp_flat';
export type ShardRow3Id = 'hp_scale' | 'tenacity' | 'hp_flat';

export interface RuneConfig {
  keystone: KeystoneRuneId;
  legend: LegendRuneId;
  combat: CombatRuneId;
  secondary: SecondaryRuneId[];
  shards: [ShardRow1Id, ShardRow2Id, ShardRow3Id];
}

export interface ItemSpec {
  id: ItemId;
  name: string;
  shortName: string;
  color: string;
  ad: number;
  asPct: number;
  msFlat: number;
  msPct: number;
  critPct: number;
  lifestealPct: number;
  onHitMagic: number;
  armorPenPct: number;
  passiveTitle?: string;
  passiveDesc?: string;
}

export interface KeyBindings {
  attackMove: string;
  attackMoveClick: string;
  stop: string;
  targetChampionsOnly: string;
  skillQ: string;
  skillW: string;
  skillE: string;
  skillR: string;
  spellD: string;
  spellF: string;
  toggleCameraLock: string;
  centerCamera: string;
}

export interface GameSettings {
  attackSpeed: number;
  moveSpeed: number;
  rangeBonus: number;
  championId: ChampionId;
  mode: GameMode;
  spawnBruiser: boolean;
  spawnMage: boolean;
  spawnAdc: boolean;
  spawnDummy: boolean;
  minionWaveEnabled: boolean;
  godMode: boolean;
  showRhythmBar: boolean;
  alwaysShowRange: boolean;
  attackMoveOnCursor: boolean;
  edgePanEnabled: boolean;
  targetChampOnlyMode: TargetChampOnlyMode;
  volume: number;
  muted: boolean;
  equippedBoots: BootsId | null;
  equippedItems: ItemId[];
  autoAttackEnabled: boolean;
  runes: RuneConfig;
}

export interface SkillSlotSpec {
  id: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F';
  name: string;
  shortDesc: string;
  cooldown: number;
  manaCost: number;
  isPassive?: boolean;
  isToggle?: boolean;
}

export interface ChampionSpec {
  id: ChampionId;
  name: string;
  title: string;
  roleTag: string;
  accentColor: string;
  baseRange: number;
  windupPercent: number;
  baseAS: number;
  baseMS: number;
  ad: number;
  projSpeed: number;
  maxHp: number;
  maxMp: number;
  passiveName: string;
  passiveDesc: string;
  skills: {
    Q: SkillSlotSpec;
    W: SkillSlotSpec;
    E: SkillSlotSpec;
    R: SkillSlotSpec;
  };
}

export interface TelemetrySnapshot {
  dps: number;
  theoreticalDps: number;
  efficiencyPct: number;
  avgCancelDelayMs: number;
  perfectCount: number;
  goodCount: number;
  lateCount: number;
  cancelCount: number;
  misclickCount: number;
  totalAutos: number;
  csCount: number;
  kills: number;
  deaths: number;
}

export interface ChallengeRecord {
  id: string;
  date: string;
  championId: ChampionId;
  score: number;
  grade: 'S+' | 'S' | 'A' | 'B' | 'C';
  wave: number;
  kills: number;
  cs: number;
  efficiencyPct: number;
  survivalSec: number;
}

export interface HudSnapshot {
  championId: ChampionId;
  championName: string;
  championTitle: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  ad: number;
  effectiveAS: number;
  effectiveMS: number;
  effectiveRange: number;
  critPct: number;
  lifestealPct: number;
  abilityHaste: number;
  tenacityPct: number;
  guinsooStacks: number;
  lethalTempoStacks: number;
  krakenStacks: number;
  rfcCharge: number;
  keystoneId: KeystoneRuneId;
  fleetCharge: number;
  fleetMsTimer: number;
  hobRemaining: number;
  hobCooldown: number;
  nimbusTimer: number;
  equippedBoots: BootsId | null;
  equippedItems: ItemId[];
  attackPhase: AttackPhase;
  windupProgress: number;
  cooldownProgress: number;
  qCooldown: number;
  qMaxCooldown: number;
  wCooldown: number;
  wMaxCooldown: number;
  eCooldown: number;
  eMaxCooldown: number;
  rCooldown: number;
  rMaxCooldown: number;
  dCooldown: number;
  dMaxCooldown: number;
  fCooldown: number;
  fMaxCooldown: number;
  kogRStacks: number;
  vayneRActiveTimer: number;
  terminusLightStacks: number;
  terminusDarkStacks: number;
  jinxRocketMode: boolean;
  jinxMinigunStacks: number;
  jinxExcitedTimer: number;
  kogWActiveTimer: number;
  vayneQEnhancedTimer: number;
  ghostTimer: number;
  rootedTimer: number;
  slowTimer: number;
  targetChampionsOnlyActive: boolean;
  cameraLocked: boolean;
  attackMoveTargeting: boolean;
  fps: number;
  telemetry: TelemetrySnapshot;
  mode: GameMode;
  challengeWave: number;
  challengeScore: number;
  challengeSurvivalSec: number;
  challengeGameOver: boolean;
  challengeResult: ChallengeRecord | null;
  challengeRecords: ChallengeRecord[];
}
