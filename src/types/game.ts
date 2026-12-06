export type ChampionId = 'jinx' | 'kogmaw' | 'vayne';

export type EnemyArchetype = 'bruiser' | 'mage' | 'adc';

export type GameMode = 'sandbox' | 'challenge';

export type AttackPhase = 'READY' | 'WINDUP' | 'COOLDOWN';

export type TargetChampOnlyMode = 'toggle' | 'hold';

export type CancelRating = 'PERFECT' | 'GOOD' | 'LATE';

export type ItemId =
  | 'guinsoo'
  | 'berserkers'
  | 'kraken'
  | 'botrk'
  | 'runaan'
  | 'phantom_dancer'
  | 'rfc'
  | 'wits_end'
  | 'ie'
  | 'ldr';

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
  equippedItems: ItemId[];
  autoAttackEnabled: boolean;
  lethalTempoEnabled: boolean;
}

export interface SkillSlotSpec {
  id: 'Q' | 'W' | 'E' | 'D' | 'F';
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
  guinsooStacks: number;
  lethalTempoStacks: number;
  krakenStacks: number;
  rfcCharge: number;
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
  dCooldown: number;
  dMaxCooldown: number;
  fCooldown: number;
  fMaxCooldown: number;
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
