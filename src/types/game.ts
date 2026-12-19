export type SignatureChampionId = 'jinx' | 'kogmaw' | 'vayne';

export type ChampionId = string;

export type EnemyArchetype = 'bruiser' | 'mage' | 'adc';

export type GameMode = 'sandbox' | 'challenge';

export type GameRunState = 'ready' | 'playing';

export type AttackPhase = 'READY' | 'WINDUP' | 'COOLDOWN';

export type TargetChampOnlyMode = 'toggle' | 'hold';

export type CancelRating = 'PERFECT' | 'GOOD' | 'LATE';

export type BootsId = string;

export type ItemPassiveKey =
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
  armor?: number;
  mr?: number;
  abilityHaste?: number;
  magicPenFlat?: number;
  gold?: number;
  iconUrl?: string;
  desc: string;
}

export type ItemId = string;

export type KeystoneRuneId = 'lethal_tempo' | 'pta' | 'fleet' | 'hail_of_blades';
export type LegendRuneId = 'alacrity' | 'bloodline' | 'haste';
export type CombatRuneId = 'coup_de_grace' | 'cut_down' | 'last_stand';
export type SecondaryRuneId = 'nimbus_cloak' | 'celerity' | 'gathering_storm' | 'taste_of_blood';
export type ShardRow1Id = 'as' | 'ad' | 'ah';
export type ShardRow2Id = 'ms' | 'ad' | 'hp_flat';
export type ShardRow3Id = 'hp_scale' | 'tenacity' | 'hp_flat';

export interface RuneConfig {
  primaryTreeId: number;
  primaryRunes: [number, number, number, number];
  secondaryTreeId: number;
  secondaryRunes: [number, number];
  shards: [ShardRow1Id, ShardRow2Id, ShardRow3Id];
  // Derived mirrors for combat engine compatibility
  keystone: KeystoneRuneId;
  legend: LegendRuneId;
  combat: CombatRuneId;
  secondary: SecondaryRuneId[];
}

export interface ItemSpec {
  id: ItemId;
  name: string;
  shortName: string;
  color: string;
  ad: number;
  ap?: number;
  hp?: number;
  mp?: number;
  armor?: number;
  mr?: number;
  asPct: number;
  msFlat: number;
  msPct: number;
  critPct: number;
  lifestealPct: number;
  onHitMagic: number;
  armorPenPct: number;
  lethality?: number;
  magicPenPct?: number;
  magicPenFlat?: number;
  abilityHaste?: number;
  tenacityPct?: number;
  gold?: number;
  iconUrl?: string;
  tags?: string[];
  passiveKey?: ItemPassiveKey;
  passiveTitle?: string;
  passiveDesc?: string;
}

export interface EnemyCustomConfig {
  enabled: boolean;
  championId: ChampionId;
  archetype: EnemyArchetype;
  level: number;
  equippedBoots: BootsId | null;
  equippedItems: ItemId[];
  runes: RuneConfig;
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
  spawnDummy: string;
}

export interface GameSettings {
  attackSpeed: number;
  moveSpeed: number;
  rangeBonus: number;
  championId: ChampionId;
  playerLevel: number;
  useManualStatOverride: boolean;
  mode: GameMode;
  spawnBruiser: boolean;
  spawnMage: boolean;
  spawnAdc: boolean;
  spawnDummy: boolean;
  dummyFleeOnHit: boolean;
  enemyConfig: EnemyCustomConfig;
  enemySlots: EnemyCustomConfig[];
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
  ddragonKey?: string;
  name: string;
  title: string;
  roleTag: string;
  accentColor: string;
  iconUrl?: string;
  attackType?: 'MELEE' | 'RANGED';
  roles?: string[];
  isSignature?: boolean;
  baseRange: number;
  windupPercent: number;
  baseAS: number;
  asRatio?: number;
  asPerLevel?: number;
  baseMS: number;
  ad: number;
  adPerLevel?: number;
  maxHp: number;
  hpPerLevel?: number;
  maxMp: number;
  mpPerLevel?: number;
  armor?: number;
  armorPerLevel?: number;
  mr?: number;
  mrPerLevel?: number;
  projSpeed: number;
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
  gameState: GameRunState;
  championId: ChampionId;
  championName: string;
  championTitle: string;
  championIconUrl?: string;
  playerLevel: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  ad: number;
  armor: number;
  mr: number;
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
  genericQBuffTimer: number;
  genericRBuffTimer: number;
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
  pendingSkillSlot: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F' | null;
  dummyCount: number;
  dummyPlacingMode: boolean;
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
