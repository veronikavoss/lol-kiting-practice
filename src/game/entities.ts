import * as THREE from 'three';
import { AttackPhase, ChampionId, EnemyArchetype, RuneConfig } from '../types/game';

export type Team = 'blue' | 'red' | 'neutral';

export type UnitKind = 'player' | 'enemy_champ' | 'dummy' | 'minion';

export interface SimUnit {
  id: string;
  kind: UnitKind;
  team: Team;
  label: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotationY: number;
  radius: number;
  hp: number;
  maxHp: number;
  armor: number;
  mr: number;
  alive: boolean;
  mesh: THREE.Group;
  hitFlashTimer: number;
  attackRecoil: number;
  // Status effects
  slowTimer: number;
  slowFactor: number;
  rootedTimer: number;
  stunTimer: number;
  shredTimer: number; // Kog'Maw Q armor shred
  // Vayne W Silver Bolts
  silverStacks: number;
  silverStackTimer: number;
  // PTA Rune
  ptaStacks: number;
  ptaExposedTimer: number;
}

export interface PlayerEntity extends SimUnit {
  kind: 'player';
  championId: ChampionId;
  mp: number;
  maxMp: number;
  targetX: number;
  targetZ: number;
  hasMoveOrder: boolean;
  targetUnitId: string | null;
  attackMoveTargetPos: { x: number; z: number } | null;

  attackPhase: AttackPhase;
  windupTimer: number;
  windupDuration: number;
  cooldownTimer: number;
  cooldownDuration: number;
  lastWindupFinishTimeMs: number;
  cancelScoredForCurrentAuto: boolean;

  // Dash (Vayne Q)
  dashTimer: number;
  dashDuration: number;
  dashStartX: number;
  dashStartZ: number;
  dashEndX: number;
  dashEndZ: number;

  // Cooldowns
  qCooldown: number;
  wCooldown: number;
  eCooldown: number;
  rCooldown: number;
  dCooldown: number;
  fCooldown: number;

  // Ultimate / Item runtime states
  kogRStacks: number;
  kogRStackDecayTimer: number;
  vayneRActiveTimer: number;
  vayneStealthTimer: number;
  genericQBuffTimer: number;
  genericRBuffTimer: number;
  terminusLightStacks: number;
  terminusDarkStacks: number;
  terminusNextDark: boolean;
  terminusDecayTimer: number;

  // Champion-specific buffs
  jinxRocketMode: boolean;
  jinxMinigunStacks: number;
  jinxMinigunDecayTimer: number;
  jinxExcitedTimer: number;

  kogWActiveTimer: number;

  vayneQEnhancedTimer: number;
  vayneLastTargetId: string | null;

  ghostTimer: number;

  autoAttackPaused: boolean;
  guinsooStacks: number;
  guinsooDecayTimer: number;
  guinsooHitCounter: number;
  lethalTempoStacks: number;
  lethalTempoDecayTimer: number;
  krakenHitCounter: number;
  rfcCharge: number;

  // Runes runtime state
  fleetCharge: number;
  fleetMsTimer: number;
  hobStacks: number;
  hobCooldown: number;
  nimbusTimer: number;
  tasteOfBloodCooldown: number;
  ptaLastTargetId: string | null;
}

export interface EnemyChampEntity extends SimUnit {
  kind: 'enemy_champ' | 'dummy';
  archetype: EnemyArchetype | 'dummy';
  isCustom?: boolean;
  customSlotIndex?: number;
  championId?: ChampionId;
  level: number;
  attackDamage: number;
  attackSpeed: number;
  critPct: number;
  lifestealPct: number;
  tenacityPct: number;
  slowResistPct: number;
  abilityHaste: number;
  runes?: RuneConfig;
  lethalTempoStacks: number;
  lethalTempoDecayTimer: number;
  hobStacks: number;
  hobCooldown: number;
  fleetCharge: number;
  fleetMsTimer: number;
  ptaHitCounter: number;
  tasteOfBloodCooldown: number;
  baseSpeed: number;
  attackRange: number;
  attackCooldown: number;
  aiActionCooldown: number;
  castWindupTimer: number;
  castKind: 'none' | 'bruiser_dash' | 'bruiser_hook' | 'mage_snare' | 'mage_aoe';
  castDirX: number;
  castDirZ: number;
  castTargetX: number;
  castTargetZ: number;
  dashTimer: number;
  dashVelX: number;
  dashVelZ: number;
  strafeSign: number;
  strafeFlipTimer: number;
  respawnTimer: number;
  dummyFleeTimer: number;
}

export interface MinionEntity extends SimUnit {
  kind: 'minion';
  minionType: 'melee' | 'caster';
  baseSpeed: number;
  attackRange: number;
  attackDamage: number;
  attackCooldown: number;
  aggroTargetId: string | null;
  aggroPriorityTimer: number; // Switches aggro to player if player hits enemy champion
}

export interface FloatingTextItem {
  id: string;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}
