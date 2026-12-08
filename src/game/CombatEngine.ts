import { getChampionSpec } from '../data/lolDb';
import { BootsId, CancelRating, ChampionSpec, GameSettings, ItemId, RuneConfig } from '../types/game';
import { ARENA_HALF_SIZE, LOL_SCALE, SUMMONER_SPELLS } from './constants';
import { AudioEngine } from './AudioEngine';
import { PlayerEntity, SimUnit } from './entities';
import {
  computeChampionStatsAtLevel,
  computeFullItemTotals,
  computeResistanceMultiplier,
  FullItemTotals,
} from './statCalculator';
import { TelemetryTracker } from './TelemetryTracker';
import { VfxManager } from './VfxManager';

export interface AttackTimings {
  period: number;
  windup: number;
  backswing: number;
}

/**
 * 공속(AS)과 선딜 비율로부터 평타 전체 주기, 선딜 시간, 후딜 시간을 계산합니다.
 */
export function computeAttackTimings(effectiveAS: number, windupPercent: number): AttackTimings {
  const safeAS = Math.max(0.4, Math.min(8.0, effectiveAS));
  const period = 1 / safeAS;
  const windup = period * Math.max(0.1, Math.min(0.45, windupPercent));
  const backswing = Math.max(0.01, period - windup);
  return { period, windup, backswing };
}

/**
 * 투사체 발사 후 이동 명령까지 걸린 지연(ms)을 공속 주기에 비례해 판정합니다.
 */
export function rateCancelDelay(delayMs: number, periodMs: number): CancelRating {
  const perfectLimit = Math.max(42, Math.min(85, periodMs * 0.22));
  const goodLimit = Math.max(95, Math.min(190, periodMs * 0.45));
  if (delayMs <= perfectLimit) return 'PERFECT';
  if (delayMs <= goodLimit) return 'GOOD';
  return 'LATE';
}

export type ItemBonusTotals = FullItemTotals;

export interface RuneBonusTotals {
  ad: number;
  asPct: number;
  msPct: number;
  lifestealPct: number;
  bonusHp: number;
  abilityHaste: number;
  tenacityPct: number;
  slowResistPct: number;
  hasCelerity: boolean;
  hasNimbus: boolean;
  hasTasteOfBlood: boolean;
}

export function computeRuneBonuses(runes: RuneConfig): RuneBonusTotals {
  const out: RuneBonusTotals = {
    ad: 0,
    asPct: 0,
    msPct: 0,
    lifestealPct: 0,
    bonusHp: 0,
    abilityHaste: 0,
    tenacityPct: 0,
    slowResistPct: 0,
    hasCelerity: false,
    hasNimbus: false,
    hasTasteOfBlood: false,
  };

  if (runes.legend === 'alacrity') out.asPct += 18;
  else if (runes.legend === 'bloodline') {
    out.lifestealPct += 6;
    out.bonusHp += 85;
  } else if (runes.legend === 'haste') {
    out.abilityHaste += 15;
  }

  for (const sec of runes.secondary) {
    if (sec === 'nimbus_cloak') out.hasNimbus = true;
    else if (sec === 'celerity') {
      out.hasCelerity = true;
      out.msPct += 3;
    } else if (sec === 'gathering_storm') {
      out.ad += 28;
    } else if (sec === 'taste_of_blood') {
      out.hasTasteOfBlood = true;
    }
  }

  const [s1, s2, s3] = runes.shards;
  if (s1 === 'as') out.asPct += 10;
  else if (s1 === 'ad') out.ad += 9;
  else if (s1 === 'ah') out.abilityHaste += 8;

  if (s2 === 'ms') out.msPct += 2.5;
  else if (s2 === 'ad') out.ad += 9;
  else if (s2 === 'hp_flat') out.bonusHp += 65;

  if (s3 === 'hp_scale') out.bonusHp += 100;
  else if (s3 === 'tenacity') {
    out.tenacityPct += 10;
    out.slowResistPct += 10;
  } else if (s3 === 'hp_flat') {
    out.bonusHp += 65;
  }

  return out;
}

export function computeItemBonuses(
  itemIds: ItemId[],
  bootsId: BootsId | null = null
): ItemBonusTotals {
  return computeFullItemTotals(itemIds, bootsId);
}

export interface CombatContext {
  player: PlayerEntity;
  settings: GameSettings;
  audio: AudioEngine;
  vfx: VfxManager;
  telemetry: TelemetryTracker;
  getAllUnits: () => SimUnit[];
  getEnemyUnits: (championsOnly: boolean) => SimUnit[];
  addFloatingText: (x: number, y: number, z: number, text: string, color: string, scale?: number) => void;
  onChampionHitByPlayer: (target: SimUnit) => void;
  onEnemyKilled: (unit: SimUnit, byPlayer: boolean) => void;
}

export class CombatEngine {
  private ctx: CombatContext;

  constructor(ctx: CombatContext) {
    this.ctx = ctx;
  }

  public getEffectiveStats(): {
    as: number;
    ms: number;
    rangeWorld: number;
    rangeLol: number;
    ad: number;
    armor: number;
    mr: number;
    maxHp: number;
    maxMp: number;
    critPct: number;
    lifestealPct: number;
    abilityHaste: number;
    tenacityPct: number;
    slowResistPct: number;
    bonus: ItemBonusTotals;
    rune: RuneBonusTotals;
  } {
    const p = this.ctx.player;
    const s = this.ctx.settings;
    const spec = getChampionSpec(p.championId);
    const scaled = computeChampionStatsAtLevel(spec, s.playerLevel ?? 18);
    const bonus = computeItemBonuses(s.equippedItems, s.equippedBoots);
    const rune = computeRuneBonuses(s.runes);

    let as: number;
    if (s.useManualStatOverride) {
      const itemAsAdd = ((bonus.asPct + rune.asPct) / 100) * 0.65;
      as = s.attackSpeed + itemAsAdd;
    } else {
      const totalBonusAsPct = scaled.levelBonusAsPct + bonus.asPct + rune.asPct;
      as = scaled.baseAs + scaled.asRatio * (totalBonusAsPct / 100);
    }

    const hobBonus = s.runes.keystone === 'hail_of_blades' && p.hobStacks > 0 ? 1.1 : 0;
    const stackMult =
      1 +
      (bonus.hasGuinsoo ? p.guinsooStacks * 0.08 : 0) +
      (s.runes.keystone === 'lethal_tempo' ? p.lethalTempoStacks * 0.06 : 0) +
      hobBonus;
    as *= stackMult;

    if (p.championId === 'jinx') {
      if (!p.jinxRocketMode && p.jinxMinigunStacks > 0) {
        as *= 1 + p.jinxMinigunStacks * 0.15;
      }
      if (p.jinxExcitedTimer > 0) {
        as *= 1.35;
      }
    } else if (!spec.isSignature) {
      if (p.genericQBuffTimer > 0) as *= 1.25;
      if (p.genericRBuffTimer > 0) as *= 1.35;
    }
    as = Math.max(0.45, Math.min(7.0, as));

    const celerityBoost = rune.hasCelerity ? 1.07 : 1.0;
    const baseMs = s.useManualStatOverride ? s.moveSpeed : scaled.ms;
    let ms = (baseMs + bonus.msFlat) * (1 + (bonus.msPct + rune.msPct) / 100);
    if (p.jinxExcitedTimer > 0) ms *= 1 + 0.7 * celerityBoost;
    if (p.ghostTimer > 0) ms *= 1 + 0.4 * celerityBoost;
    if (p.fleetMsTimer > 0) ms *= 1 + 0.2 * celerityBoost;
    if (p.nimbusTimer > 0) ms *= 1 + 0.25 * celerityBoost;
    if (p.vayneStealthTimer > 0) ms *= 1 + 0.3 * celerityBoost;
    if (p.genericRBuffTimer > 0) ms *= 1 + 0.15 * celerityBoost;

    const slowResistPct = Math.min(60, bonus.slowResistPct + rune.slowResistPct);
    if (p.slowTimer > 0) {
      ms *= 1 - p.slowFactor * (1 - slowResistPct / 100);
    }
    const msWorld = ms * LOL_SCALE;

    let rangeLol = scaled.rangeLol + s.rangeBonus;
    if (p.championId === 'jinx' && p.jinxRocketMode) rangeLol += 200;
    if (p.championId === 'kogmaw' && p.kogWActiveTimer > 0) rangeLol += 210;
    if (bonus.hasRfc && p.rfcCharge >= 100) rangeLol += 150;
    rangeLol = Math.max(125, rangeLol);

    const vayneBonusAd = p.championId === 'vayne' && p.vayneRActiveTimer > 0 ? 45 : 0;
    const genericRBonusAd = !spec.isSignature && p.genericRBuffTimer > 0 ? 30 : 0;
    const armor = Math.round(scaled.armor + bonus.armor + p.terminusLightStacks * 8);
    const mr = Math.round(scaled.mr + bonus.mr + p.terminusLightStacks * 8);
    const maxHp = Math.round(scaled.maxHp + bonus.hp + rune.bonusHp);
    const maxMp = Math.round(scaled.maxMp + bonus.mp);

    return {
      as,
      ms: msWorld,
      rangeWorld: rangeLol * LOL_SCALE,
      rangeLol,
      ad: Math.round(scaled.ad + bonus.ad + rune.ad + vayneBonusAd + genericRBonusAd),
      armor,
      mr,
      maxHp,
      maxMp,
      critPct: bonus.critPct,
      lifestealPct: bonus.lifestealPct + rune.lifestealPct,
      abilityHaste: rune.abilityHaste + bonus.abilityHaste,
      tenacityPct: Math.min(60, bonus.tenacityPct + rune.tenacityPct),
      slowResistPct,
      bonus,
      rune,
    };
  }

  public issueMoveOrder(x: number, z: number): void {
    const p = this.ctx.player;
    if (!p.alive) return;

    this.handleOrbwalkOnMove(performance.now());
    p.targetX = this.clampCoord(x);
    p.targetZ = this.clampCoord(z);
    p.hasMoveOrder = true;
    p.targetUnitId = null;
    p.attackMoveTargetPos = null;
    p.autoAttackPaused = false;
  }

  public issueAttackTargetOrder(unit: SimUnit): void {
    const p = this.ctx.player;
    if (!p.alive || !unit.alive) return;

    this.checkMinionMisclick(unit);
    p.targetUnitId = unit.id;
    p.attackMoveTargetPos = null;
    p.hasMoveOrder = false;
    p.autoAttackPaused = false;

    if (p.attackPhase === 'READY') {
      const dist = Math.hypot(unit.x - p.x, unit.z - p.z);
      const { rangeWorld } = this.getEffectiveStats();
      if (dist <= rangeWorld + unit.radius * 0.45) {
        this.beginWindup(unit);
      }
    }
  }

  public issueAttackMoveOrder(cursorX: number, cursorZ: number, championsOnly: boolean): void {
    const p = this.ctx.player;
    if (!p.alive) return;

    p.autoAttackPaused = false;
    const { rangeWorld } = this.getEffectiveStats();
    const candidates = this.ctx.getEnemyUnits(championsOnly);
    const chosen = this.selectAttackMoveTarget(cursorX, cursorZ, rangeWorld, candidates);

    if (chosen) {
      this.checkMinionMisclick(chosen);
      p.targetUnitId = chosen.id;
      p.attackMoveTargetPos = null;
      p.hasMoveOrder = false;

      if (p.attackPhase === 'READY') {
        this.beginWindup(chosen);
      }
      return;
    }

    // No target currently in range: orb-walk toward destination in Attack-Move mode
    this.handleOrbwalkOnMove(performance.now());
    p.targetUnitId = null;
    p.attackMoveTargetPos = { x: this.clampCoord(cursorX), z: this.clampCoord(cursorZ) };
    p.targetX = p.attackMoveTargetPos.x;
    p.targetZ = p.attackMoveTargetPos.z;
    p.hasMoveOrder = true;
  }

  public issueStopOrder(): void {
    const p = this.ctx.player;
    if (!p.alive) return;
    if (p.attackPhase === 'WINDUP') {
      this.triggerEarlyCancel();
    }
    p.hasMoveOrder = false;
    p.targetX = p.x;
    p.targetZ = p.z;
    p.targetUnitId = null;
    p.attackMoveTargetPos = null;
    p.autoAttackPaused = true;
  }

  public selectAttackMoveTarget(
    cursorX: number,
    cursorZ: number,
    rangeWorld: number,
    candidates: SimUnit[]
  ): SimUnit | null {
    const p = this.ctx.player;
    const inRange = candidates.filter(
      (u) => u.alive && Math.hypot(u.x - p.x, u.z - p.z) <= rangeWorld + u.radius * 0.45
    );
    if (inRange.length === 0) return null;

    if (this.ctx.settings.attackMoveOnCursor) {
      // Attack Move on Cursor: search within 3.2u around cursor first, else closest to player
      let nearCursor: SimUnit | null = null;
      let minCursorDist = 3.2;
      for (const u of inRange) {
        const d = Math.hypot(u.x - cursorX, u.z - cursorZ);
        if (d < minCursorDist) {
          minCursorDist = d;
          nearCursor = u;
        }
      }
      if (nearCursor) return nearCursor;
    }

    // Closest to player
    let closest: SimUnit | null = null;
    let minPlayerDist = Infinity;
    for (const u of inRange) {
      const d = Math.hypot(u.x - p.x, u.z - p.z);
      if (d < minPlayerDist) {
        minPlayerDist = d;
        closest = u;
      }
    }
    return closest;
  }

  private checkMinionMisclick(target: SimUnit): void {
    if (target.kind !== 'minion') return;
    const p = this.ctx.player;
    const { rangeWorld } = this.getEffectiveStats();
    const nearbyChamp = this.ctx
      .getEnemyUnits(true)
      .some((u) => u.alive && u.kind === 'enemy_champ' && Math.hypot(u.x - p.x, u.z - p.z) <= rangeWorld + 1.5);
    if (nearbyChamp) {
      this.ctx.telemetry.recordMisclick();
      this.ctx.addFloatingText(p.x, 2.0, p.z, '미니언 오타!', '#ff9f43', 0.95);
    }
  }

  private handleOrbwalkOnMove(nowMs: number): void {
    const p = this.ctx.player;
    if (p.attackPhase === 'WINDUP') {
      this.triggerEarlyCancel();
      return;
    }

    if (p.attackPhase === 'COOLDOWN' && !p.cancelScoredForCurrentAuto) {
      p.cancelScoredForCurrentAuto = true;
      const delayMs = nowMs - p.lastWindupFinishTimeMs;
      const { as } = this.getEffectiveStats();
      const periodMs = 1000 / as;
      const rating = rateCancelDelay(delayMs, periodMs);
      this.ctx.telemetry.recordOrbwalk(delayMs, rating);

      if (rating === 'PERFECT') {
        this.ctx.addFloatingText(p.x, 2.1, p.z, `PERFECT (${Math.round(delayMs)}ms)`, '#00ffcc', 1.05);
      } else if (rating === 'GOOD') {
        this.ctx.addFloatingText(p.x, 2.0, p.z, `GOOD (${Math.round(delayMs)}ms)`, '#5cd65c', 0.95);
      } else {
        this.ctx.addFloatingText(p.x, 1.9, p.z, `LATE (${Math.round(delayMs)}ms)`, '#ffaa00', 0.9);
      }
    }
  }

  private triggerEarlyCancel(): void {
    const p = this.ctx.player;
    p.attackPhase = 'READY';
    p.windupTimer = 0;
    this.ctx.telemetry.recordCancel();
    this.ctx.audio.playCancelWarning();
    this.ctx.addFloatingText(p.x, 2.3, p.z, '평캔 실수!', '#ff4757', 1.2);
  }

  private beginWindup(target: SimUnit): void {
    const p = this.ctx.player;
    const spec = getChampionSpec(p.championId);
    const { as } = this.getEffectiveStats();
    const timings = computeAttackTimings(as, spec.windupPercent);

    p.attackPhase = 'WINDUP';
    p.windupTimer = 0;
    p.windupDuration = timings.windup;
    p.cooldownDuration = timings.backswing;
    p.cooldownTimer = 0;
    p.cancelScoredForCurrentAuto = false;
    p.targetUnitId = target.id;
    p.hasMoveOrder = false;

    const dx = target.x - p.x;
    const dz = target.z - p.z;
    if (dx !== 0 || dz !== 0) {
      p.rotationY = Math.atan2(dx, dz);
    }
  }

  public castSkill(slot: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F', cursorX: number, cursorZ: number): void {
    const p = this.ctx.player;
    if (!p.alive) return;
    const spec = getChampionSpec(p.championId);
    const { rune, abilityHaste } = this.getEffectiveStats();
    const scaleCd = (base: number) => base / (1 + abilityHaste / 100);

    // Summoner D: Ghost
    if (slot === 'D') {
      if (p.dCooldown > 0) return;
      p.dCooldown = SUMMONER_SPELLS.D.cooldown;
      p.ghostTimer = 8.0;
      if (rune.hasNimbus) p.nimbusTimer = 2.5;
      this.ctx.audio.playSkill('ghost');
      this.ctx.vfx.spawnBurst(p.x, 0.7, p.z, 0x3b9eff, 10, 3.8);
      this.ctx.addFloatingText(p.x, 2.2, p.z, '유체화!', '#4da6ff', 1.05);
      return;
    }

    // Summoner F: Flash
    if (slot === 'F') {
      if (p.fCooldown > 0 || p.stunTimer > 0) return;
      p.fCooldown = SUMMONER_SPELLS.F.cooldown;
      if (rune.hasNimbus) p.nimbusTimer = 2.5;
      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.hypot(dx, dz);
      const maxFlash = 400 * LOL_SCALE;
      let nx = cursorX;
      let nz = cursorZ;
      if (dist > maxFlash && dist > 0.001) {
        nx = p.x + (dx / dist) * maxFlash;
        nz = p.z + (dz / dist) * maxFlash;
      }
      nx = this.clampCoord(nx);
      nz = this.clampCoord(nz);
      this.ctx.vfx.spawnFlashLine(p.x, p.z, nx, nz);
      this.ctx.audio.playFlash();
      p.x = nx;
      p.z = nz;
      p.targetX = nx;
      p.targetZ = nz;
      p.hasMoveOrder = false;
      if (p.attackPhase === 'WINDUP') {
        p.attackPhase = 'READY';
        p.windupTimer = 0;
      }
      return;
    }

    if (p.stunTimer > 0) return;

    // Champion Q/W/E/R
    if (p.championId === 'jinx') {
      this.castJinxSkill(slot, cursorX, cursorZ, spec, scaleCd);
    } else if (p.championId === 'kogmaw') {
      this.castKogSkill(slot, cursorX, cursorZ, spec, scaleCd);
    } else if (p.championId === 'vayne') {
      this.castVayneSkill(slot, cursorX, cursorZ, spec, scaleCd);
    } else {
      this.castGenericSkill(slot, cursorX, cursorZ, spec, scaleCd);
    }
  }

  private castJinxSkill(
    slot: 'Q' | 'W' | 'E' | 'R',
    cursorX: number,
    cursorZ: number,
    spec: ChampionSpec,
    scaleCd: (base: number) => number
  ): void {
    const p = this.ctx.player;
    if (slot === 'R') {
      if (p.rCooldown > 0 || p.mp < spec.skills.R.manaCost) return;
      p.mp -= spec.skills.R.manaCost;
      p.rCooldown = scaleCd(spec.skills.R.cooldown);
      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      p.rotationY = Math.atan2(nx, nz);
      this.ctx.audio.playSkill('cast');
      this.ctx.vfx.spawnProjectile({
        x: p.x + nx * 0.5,
        y: 1.0,
        z: p.z + nz * 0.5,
        targetId: null,
        vx: nx * 22,
        vz: nz * 22,
        speed: 22,
        damage: 320,
        isPlayerAuto: false,
        splashRadius: 2.8,
        ownerTeam: 'blue',
        kind: 'jinx_r',
        life: 2.0,
        color: 0xff3b9a,
        size: 0.3,
      });
      this.ctx.addFloatingText(p.x, 2.3, p.z, '초강력 초토화 로켓!', '#ff4fa3', 1.1);
      return;
    }
    if (slot === 'Q') {
      if (p.qCooldown > 0) return;
      p.qCooldown = spec.skills.Q.cooldown;
      p.jinxRocketMode = !p.jinxRocketMode;
      this.ctx.audio.playSkill('toggle');
      this.ctx.addFloatingText(
        p.x,
        2.1,
        p.z,
        p.jinxRocketMode ? '생선대가리 (로켓)' : '빵야빵야 (미니건)',
        p.jinxRocketMode ? '#ff4fa3' : '#0ac8b9',
        1.0
      );
      return;
    }
    if (slot === 'W') {
      if (p.wCooldown > 0 || p.mp < spec.skills.W.manaCost) return;
      p.mp -= spec.skills.W.manaCost;
      p.wCooldown = scaleCd(spec.skills.W.cooldown);
      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      p.rotationY = Math.atan2(nx, nz);
      this.ctx.audio.playSkill('cast');
      this.ctx.vfx.spawnProjectile({
        x: p.x + nx * 0.4,
        y: 0.9,
        z: p.z + nz * 0.4,
        targetId: null,
        vx: nx * 24,
        vz: nz * 24,
        speed: 24,
        damage: 145,
        isPlayerAuto: false,
        splashRadius: 0,
        ownerTeam: 'blue',
        kind: 'jinx_w',
        life: 0.5,
        color: 0xff4fa3,
        size: 0.16,
      });
      return;
    }
    if (slot === 'E') {
      if (p.eCooldown > 0 || p.mp < spec.skills.E.manaCost) return;
      p.mp -= spec.skills.E.manaCost;
      p.eCooldown = scaleCd(spec.skills.E.cooldown);
      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.hypot(dx, dz);
      const maxRange = 7.5;
      const cx = dist > maxRange ? p.x + (dx / dist) * maxRange : cursorX;
      const cz = dist > maxRange ? p.z + (dz / dist) * maxRange : cursorZ;
      const px = -dz / Math.max(0.01, dist);
      const pz = dx / Math.max(0.01, dist);
      [-1.0, 0, 1.0].forEach((offset) => {
        this.ctx.vfx.spawnJinxTrap(this.clampCoord(cx + px * offset), this.clampCoord(cz + pz * offset));
      });
      this.ctx.audio.playSkill('cast');
    }
  }

  private castKogSkill(
    slot: 'Q' | 'W' | 'E' | 'R',
    cursorX: number,
    cursorZ: number,
    spec: ChampionSpec,
    scaleCd: (base: number) => number
  ): void {
    const p = this.ctx.player;
    if (slot === 'R') {
      const manaCost = Math.min(240, spec.skills.R.manaCost + p.kogRStacks * 40);
      if (p.rCooldown > 0 || p.mp < manaCost) return;
      p.mp -= manaCost;
      p.rCooldown = scaleCd(spec.skills.R.cooldown);
      p.kogRStacks = Math.min(5, p.kogRStacks + 1);
      p.kogRStackDecayTimer = 6.0;

      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.hypot(dx, dz);
      const maxRange = 15.0;
      const tx = this.clampCoord(dist > maxRange && dist > 0.01 ? p.x + (dx / dist) * maxRange : cursorX);
      const tz = this.clampCoord(dist > maxRange && dist > 0.01 ? p.z + (dz / dist) * maxRange : cursorZ);
      p.rotationY = Math.atan2(dx, dz);

      this.ctx.audio.playSkill('cast');
      this.ctx.vfx.spawnKogRZone(tx, tz, 2.1, 0.6);
      return;
    }
    if (slot === 'W') {
      if (p.wCooldown > 0 || p.mp < spec.skills.W.manaCost) return;
      p.mp -= spec.skills.W.manaCost;
      p.wCooldown = scaleCd(spec.skills.W.cooldown);
      p.kogWActiveTimer = 8.0;
      this.ctx.audio.playSkill('ghost');
      this.ctx.vfx.spawnBurst(p.x, 0.8, p.z, 0xb76cff, 12, 4.0);
      this.ctx.addFloatingText(p.x, 2.2, p.z, '생체마법 폭격! (사거리 +210)', '#c77dff', 1.05);
      return;
    }
    if (slot === 'Q') {
      if (p.qCooldown > 0 || p.mp < spec.skills.Q.manaCost) return;
      p.mp -= spec.skills.Q.manaCost;
      p.qCooldown = scaleCd(spec.skills.Q.cooldown);
      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      p.rotationY = Math.atan2(nx, nz);
      this.ctx.audio.playSkill('cast');
      this.ctx.vfx.spawnProjectile({
        x: p.x + nx * 0.4,
        y: 0.85,
        z: p.z + nz * 0.4,
        targetId: null,
        vx: nx * 18,
        vz: nz * 18,
        speed: 18,
        damage: 110,
        isPlayerAuto: false,
        splashRadius: 0,
        ownerTeam: 'blue',
        kind: 'kog_q',
        life: 0.55,
        color: 0x8cff4f,
        size: 0.16,
      });
      return;
    }
    if (slot === 'E') {
      if (p.eCooldown > 0 || p.mp < spec.skills.E.manaCost) return;
      p.mp -= spec.skills.E.manaCost;
      p.eCooldown = scaleCd(spec.skills.E.cooldown);
      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      p.rotationY = Math.atan2(nx, nz);
      this.ctx.vfx.spawnKogOozeZone(p.x, p.z, nx, nz);
      this.ctx.audio.playSkill('cast');
    }
  }

  private castVayneSkill(
    slot: 'Q' | 'W' | 'E' | 'R',
    cursorX: number,
    cursorZ: number,
    spec: ChampionSpec,
    scaleCd: (base: number) => number
  ): void {
    const p = this.ctx.player;
    if (slot === 'R') {
      if (p.rCooldown > 0 || p.mp < spec.skills.R.manaCost) return;
      p.mp -= spec.skills.R.manaCost;
      p.rCooldown = scaleCd(spec.skills.R.cooldown);
      p.vayneRActiveTimer = 8.0;
      this.ctx.audio.playSkill('ghost');
      this.ctx.vfx.spawnBurst(p.x, 0.9, p.z, 0x3be8b0, 14, 4.5);
      this.ctx.addFloatingText(p.x, 2.3, p.z, '결전의 시간! (AD +45)', '#3be8b0', 1.15);
      return;
    }
    if (slot === 'Q') {
      if (p.qCooldown > 0 || p.mp < spec.skills.Q.manaCost || p.rootedTimer > 0) return;
      p.mp -= spec.skills.Q.manaCost;
      p.qCooldown = scaleCd(spec.skills.Q.cooldown);

      if (p.attackPhase === 'WINDUP') {
        p.attackPhase = 'READY';
        p.windupTimer = 0;
      }

      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.max(0.001, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      const dashLen = 300 * LOL_SCALE;

      p.dashStartX = p.x;
      p.dashStartZ = p.z;
      p.dashEndX = this.clampCoord(p.x + nx * dashLen);
      p.dashEndZ = this.clampCoord(p.z + nz * dashLen);
      p.dashDuration = 0.16;
      p.dashTimer = p.dashDuration;
      p.rotationY = Math.atan2(nx, nz);

      // Vayne Q immediately resets AA cooldown & enhances next attack
      p.attackPhase = 'READY';
      p.cooldownTimer = 0;
      p.vayneQEnhancedTimer = 5.0;
      if (p.vayneRActiveTimer > 0) {
        p.vayneStealthTimer = 1.0;
        this.ctx.addFloatingText(p.x, 2.1, p.z, '은신 구르기!', '#3be8b0', 0.95);
      }

      this.ctx.audio.playSkill('dash');
      this.ctx.vfx.spawnBurst(p.x, 0.5, p.z, 0x3be8b0, 8, 3.2);
      return;
    }

    if (slot === 'E') {
      if (p.eCooldown > 0 || p.mp < spec.skills.E.manaCost) return;
      // Condemn picks closest enemy champ to cursor within 5.8 range of player
      const champs = this.ctx.getEnemyUnits(true).filter((u) => u.alive && u.kind !== 'dummy');
      const pool = champs.length > 0 ? champs : this.ctx.getEnemyUnits(true).filter((u) => u.alive);
      let target: SimUnit | null = null;
      let bestDist = Infinity;
      for (const u of pool) {
        if (Math.hypot(u.x - p.x, u.z - p.z) <= 6.2) {
          const d = Math.hypot(u.x - cursorX, u.z - cursorZ);
          if (d < bestDist) {
            bestDist = d;
            target = u;
          }
        }
      }
      if (!target) return;
      p.mp -= spec.skills.E.manaCost;
      p.eCooldown = scaleCd(spec.skills.E.cooldown);
      this.ctx.audio.playSkill('cast');
      this.ctx.vfx.spawnProjectile({
        x: p.x,
        y: 0.9,
        z: p.z,
        targetId: target.id,
        vx: 0,
        vz: 0,
        speed: 22,
        damage: 95,
        isPlayerAuto: false,
        splashRadius: 0,
        ownerTeam: 'blue',
        kind: 'vayne_e',
        life: 1.5,
        color: 0xffd166,
        size: 0.18,
      });
    }
  }

  private castGenericSkill(
    slot: 'Q' | 'W' | 'E' | 'R',
    cursorX: number,
    cursorZ: number,
    spec: ChampionSpec,
    scaleCd: (base: number) => number
  ): void {
    const p = this.ctx.player;
    const stats = this.getEffectiveStats();

    if (slot === 'Q') {
      if (p.qCooldown > 0 || p.mp < spec.skills.Q.manaCost) return;
      p.mp -= spec.skills.Q.manaCost;
      p.qCooldown = scaleCd(spec.skills.Q.cooldown);
      p.genericQBuffTimer = 4.0;
      this.ctx.audio.playSkill('ghost');
      this.ctx.vfx.spawnBurst(p.x, 0.85, p.z, 0x0ac8b9, 10, 3.8);
      this.ctx.addFloatingText(p.x, 2.2, p.z, '집중 사격! (공속 +25%)', '#0ac8b9', 1.0);
      return;
    }

    if (slot === 'W') {
      if (p.wCooldown > 0 || p.mp < spec.skills.W.manaCost) return;
      p.mp -= spec.skills.W.manaCost;
      p.wCooldown = scaleCd(spec.skills.W.cooldown);
      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      p.rotationY = Math.atan2(nx, nz);
      this.ctx.audio.playSkill('cast');
      this.ctx.vfx.spawnProjectile({
        x: p.x + nx * 0.4,
        y: 0.9,
        z: p.z + nz * 0.4,
        targetId: null,
        vx: nx * 21,
        vz: nz * 21,
        speed: 21,
        damage: Math.round(120 + stats.ad * 0.6),
        isPlayerAuto: false,
        splashRadius: 0,
        ownerTeam: 'blue',
        kind: 'generic_w',
        life: 0.55,
        color: 0x52e5ff,
        size: 0.17,
      });
      return;
    }

    if (slot === 'E') {
      if (p.eCooldown > 0 || p.mp < spec.skills.E.manaCost || p.rootedTimer > 0) return;
      p.mp -= spec.skills.E.manaCost;
      p.eCooldown = scaleCd(spec.skills.E.cooldown);
      if (p.attackPhase === 'WINDUP') {
        p.attackPhase = 'READY';
        p.windupTimer = 0;
      }
      const dx = cursorX - p.x;
      const dz = cursorZ - p.z;
      const dist = Math.max(0.001, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      const dashLen = 300 * LOL_SCALE;
      p.dashStartX = p.x;
      p.dashStartZ = p.z;
      p.dashEndX = this.clampCoord(p.x + nx * dashLen);
      p.dashEndZ = this.clampCoord(p.z + nz * dashLen);
      p.dashDuration = 0.16;
      p.dashTimer = p.dashDuration;
      p.rotationY = Math.atan2(nx, nz);
      p.attackPhase = 'READY';
      p.cooldownTimer = 0;
      this.ctx.audio.playSkill('dash');
      this.ctx.vfx.spawnBurst(p.x, 0.5, p.z, 0xf2c94c, 8, 3.2);
      return;
    }

    if (slot === 'R') {
      if (p.rCooldown > 0 || p.mp < spec.skills.R.manaCost) return;
      p.mp -= spec.skills.R.manaCost;
      p.rCooldown = scaleCd(spec.skills.R.cooldown);
      p.genericRBuffTimer = 7.0;
      this.ctx.audio.playSkill('ghost');
      this.ctx.vfx.spawnBurst(p.x, 0.9, p.z, 0xf2c94c, 16, 4.8);
      this.ctx.addFloatingText(p.x, 2.3, p.z, '한계 돌파! (AD/AS/MS↑)', '#f2c94c', 1.15);
    }
  }

  public resetCooldowns(): void {
    const p = this.ctx.player;
    p.qCooldown = 0;
    p.wCooldown = 0;
    p.eCooldown = 0;
    p.rCooldown = 0;
    p.dCooldown = 0;
    p.fCooldown = 0;
    p.kogRStacks = 0;
    p.mp = p.maxMp;
    p.hp = p.maxHp;
  }

  public update(dt: number, nowMs: number, championsOnly: boolean): void {
    const p = this.ctx.player;
    if (!p.alive) return;

    // Cooldowns & timers
    p.qCooldown = Math.max(0, p.qCooldown - dt);
    p.wCooldown = Math.max(0, p.wCooldown - dt);
    p.eCooldown = Math.max(0, p.eCooldown - dt);
    p.rCooldown = Math.max(0, p.rCooldown - dt);
    p.dCooldown = Math.max(0, p.dCooldown - dt);
    p.fCooldown = Math.max(0, p.fCooldown - dt);
    p.jinxExcitedTimer = Math.max(0, p.jinxExcitedTimer - dt);
    p.kogWActiveTimer = Math.max(0, p.kogWActiveTimer - dt);
    p.vayneQEnhancedTimer = Math.max(0, p.vayneQEnhancedTimer - dt);
    p.vayneRActiveTimer = Math.max(0, p.vayneRActiveTimer - dt);
    p.vayneStealthTimer = Math.max(0, p.vayneStealthTimer - dt);
    p.genericQBuffTimer = Math.max(0, p.genericQBuffTimer - dt);
    p.genericRBuffTimer = Math.max(0, p.genericRBuffTimer - dt);
    p.ghostTimer = Math.max(0, p.ghostTimer - dt);
    p.fleetMsTimer = Math.max(0, p.fleetMsTimer - dt);
    p.nimbusTimer = Math.max(0, p.nimbusTimer - dt);
    p.tasteOfBloodCooldown = Math.max(0, p.tasteOfBloodCooldown - dt);
    p.slowTimer = Math.max(0, p.slowTimer - dt);
    p.rootedTimer = Math.max(0, p.rootedTimer - dt);
    p.stunTimer = Math.max(0, p.stunTimer - dt);
    p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
    p.attackRecoil = Math.max(0, p.attackRecoil - dt * 6);
    p.mp = Math.min(p.maxMp, p.mp + dt * 12);

    if (p.kogRStackDecayTimer > 0) {
      p.kogRStackDecayTimer -= dt;
      if (p.kogRStackDecayTimer <= 0) {
        p.kogRStacks = 0;
      }
    }
    if (p.terminusDecayTimer > 0) {
      p.terminusDecayTimer -= dt;
      if (p.terminusDecayTimer <= 0) {
        p.terminusLightStacks = 0;
        p.terminusDarkStacks = 0;
        p.terminusNextDark = false;
      }
    }

    if (p.hobCooldown > 0) {
      p.hobCooldown = Math.max(0, p.hobCooldown - dt);
    }
    if (this.ctx.settings.runes.keystone === 'hail_of_blades' && p.hobCooldown <= 0 && p.hobStacks === 0) {
      p.hobStacks = 3;
    }

    for (const u of this.ctx.getAllUnits()) {
      if (u.ptaExposedTimer > 0) {
        u.ptaExposedTimer = Math.max(0, u.ptaExposedTimer - dt);
      }
    }

    if (p.jinxMinigunDecayTimer > 0) {
      p.jinxMinigunDecayTimer -= dt;
      if (p.jinxMinigunDecayTimer <= 0) {
        p.jinxMinigunStacks = 0;
      }
    }
    if (p.guinsooDecayTimer > 0) {
      p.guinsooDecayTimer -= dt;
      if (p.guinsooDecayTimer <= 0) {
        p.guinsooStacks = 0;
        p.guinsooHitCounter = 0;
      }
    }
    if (p.lethalTempoDecayTimer > 0) {
      p.lethalTempoDecayTimer -= dt;
      if (p.lethalTempoDecayTimer <= 0) {
        p.lethalTempoStacks = 0;
      }
    }

    const stats = this.getEffectiveStats();

    // Theoretical combat check (for efficiency% tracking)
    const enemies = this.ctx.getEnemyUnits(true);
    const inCombatRange = enemies.some((u) => u.alive && Math.hypot(u.x - p.x, u.z - p.z) <= stats.rangeWorld + 2.5);
    if (inCombatRange) {
      this.ctx.telemetry.accumulateTheoreticalCombat(dt, stats.as, stats.ad);
    }

    // Dashing (Vayne Q)
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const t = 1 - p.dashTimer / p.dashDuration;
      p.x = p.dashStartX + (p.dashEndX - p.dashStartX) * t;
      p.z = p.dashStartZ + (p.dashEndZ - p.dashStartZ) * t;
      p.vx = 0;
      p.vz = 0;
      if (p.dashTimer <= 0) {
        p.targetX = p.x;
        p.targetZ = p.z;
        p.hasMoveOrder = false;
      }
      this.updateProjectiles(dt, nowMs);
      this.updateZones(dt, nowMs);
      return;
    }

    // Auto-attack state machine
    if (p.attackPhase === 'WINDUP') {
      p.windupTimer += dt;
      p.vx = 0;
      p.vz = 0;

      if (p.windupTimer >= p.windupDuration) {
        this.firePlayerProjectile(nowMs);
        p.lastWindupFinishTimeMs = nowMs;
        p.attackPhase = 'COOLDOWN';
        p.cooldownTimer = 0;
      }
    } else if (p.attackPhase === 'COOLDOWN') {
      p.cooldownTimer += dt;
      if (p.cooldownTimer >= p.cooldownDuration) {
        p.attackPhase = 'READY';
        p.cooldownTimer = 0;
      }
    }

    const prevX = p.x;
    const prevZ = p.z;

    // Target acquisition & movement when not in WINDUP
    if (p.attackPhase !== 'WINDUP' && p.stunTimer <= 0) {
      // Attack-move auto-acquire while moving
      if (p.attackMoveTargetPos) {
        const autoTarget = this.selectAttackMoveTarget(
          p.attackMoveTargetPos.x,
          p.attackMoveTargetPos.z,
          stats.rangeWorld,
          this.ctx.getEnemyUnits(championsOnly)
        );
        if (autoTarget) {
          p.targetUnitId = autoTarget.id;
          p.attackMoveTargetPos = null;
          p.hasMoveOrder = false;
          if (p.attackPhase === 'READY') {
            this.beginWindup(autoTarget);
            this.updateProjectiles(dt, nowMs);
            this.updateZones(dt, nowMs);
            return;
          }
        }
      }

      // Direct target chasing / continuous re-attacking when READY
      if (p.targetUnitId) {
        const target = this.ctx.getAllUnits().find((u) => u.id === p.targetUnitId);
        if (!target || !target.alive) {
          p.targetUnitId = null;
        } else {
          const dist = Math.hypot(target.x - p.x, target.z - p.z);
          if (dist <= stats.rangeWorld + target.radius * 0.45) {
            if (p.attackPhase === 'READY' && !p.hasMoveOrder) {
              this.beginWindup(target);
              this.updateProjectiles(dt, nowMs);
              this.updateZones(dt, nowMs);
              return;
            }
          } else if (!p.hasMoveOrder && p.rootedTimer <= 0) {
            // Walk dynamically into range
            this.movePlayerToward(target.x, target.z, stats.ms, dt);
          }
        }
      }

      // Idle LoL Auto-Attack: automatically attack nearest in-range enemy when standing idle
      if (
        !p.targetUnitId &&
        !p.hasMoveOrder &&
        p.attackPhase === 'READY' &&
        this.ctx.settings.autoAttackEnabled &&
        !p.autoAttackPaused
      ) {
        const nextTarget = this.selectAttackMoveTarget(
          p.x,
          p.z,
          stats.rangeWorld,
          this.ctx.getEnemyUnits(championsOnly)
        );
        if (nextTarget) {
          p.targetUnitId = nextTarget.id;
          this.beginWindup(nextTarget);
          this.updateProjectiles(dt, nowMs);
          this.updateZones(dt, nowMs);
          return;
        }
      }

      // Ground move order
      if (p.hasMoveOrder && p.rootedTimer <= 0) {
        const arrived = this.movePlayerToward(p.targetX, p.targetZ, stats.ms, dt);
        if (arrived) {
          p.hasMoveOrder = false;
          p.attackMoveTargetPos = null;
        }
      } else if (!p.targetUnitId || p.rootedTimer > 0) {
        p.vx = 0;
        p.vz = 0;
      }
    }

    const moved = Math.hypot(p.x - prevX, p.z - prevZ);
    if (moved > 0) {
      if (stats.bonus.hasRfc) {
        p.rfcCharge = Math.min(100, p.rfcCharge + moved * 14);
      }
      if (this.ctx.settings.runes.keystone === 'fleet') {
        p.fleetCharge = Math.min(100, p.fleetCharge + moved * 15);
      }
    }

    this.updateProjectiles(dt, nowMs);
    this.updateZones(dt, nowMs);
  }

  private movePlayerToward(tx: number, tz: number, speedWorld: number, dt: number): boolean {
    const p = this.ctx.player;
    const dx = tx - p.x;
    const dz = tz - p.z;
    const dist = Math.hypot(dx, dz);
    const step = speedWorld * dt;

    if (dist <= step || dist < 0.04) {
      p.x = this.clampCoord(tx);
      p.z = this.clampCoord(tz);
      p.vx = 0;
      p.vz = 0;
      return true;
    }

    const nx = dx / dist;
    const nz = dz / dist;
    p.x = this.clampCoord(p.x + nx * step);
    p.z = this.clampCoord(p.z + nz * step);
    p.vx = nx * speedWorld;
    p.vz = nz * speedWorld;
    p.rotationY = Math.atan2(nx, nz);
    return false;
  }

  private firePlayerProjectile(nowMs: number): void {
    const p = this.ctx.player;
    const spec = getChampionSpec(p.championId);
    const stats = this.getEffectiveStats();
    const units = this.ctx.getAllUnits();
    let target = units.find((u) => u.id === p.targetUnitId && u.alive);

    if (!target) {
      target =
        this.selectAttackMoveTarget(p.x, p.z, stats.rangeWorld, this.ctx.getEnemyUnits(false)) ?? undefined;
    }
    if (!target) return;

    p.attackRecoil = 1.0;
    this.ctx.telemetry.recordAutoFired();

    let dmg = stats.ad;
    let isRocket = false;
    let color = 0xf0e6d2;
    let size = 0.11;
    let projSpeed = spec.projSpeed * LOL_SCALE;

    if (p.championId === 'jinx') {
      if (p.jinxRocketMode) {
        isRocket = true;
        dmg = Math.round(dmg * 1.15);
        color = 0xff5a9e;
        size = 0.15;
        projSpeed = 1900 * LOL_SCALE;
      } else {
        p.jinxMinigunStacks = Math.min(3, p.jinxMinigunStacks + 1);
        p.jinxMinigunDecayTimer = 2.6;
        color = 0x52e5ff;
      }
    } else if (p.championId === 'kogmaw') {
      color = p.kogWActiveTimer > 0 ? 0xd26bff : 0x8cff4f;
      size = p.kogWActiveTimer > 0 ? 0.14 : 0.11;
    } else if (p.championId === 'vayne') {
      if (p.vayneQEnhancedTimer > 0) {
        dmg = Math.round(dmg * 1.5);
        p.vayneQEnhancedTimer = 0;
        color = 0x3be8b0;
        size = 0.15;
      } else {
        color = 0xffe29a;
      }
    } else if (!spec.isSignature && p.genericQBuffTimer > 0) {
      dmg = Math.round(dmg * 1.15);
      color = 0x52e5ff;
      size = 0.13;
    }

    if (stats.bonus.hasRfc) {
      if (p.rfcCharge >= 100) {
        p.rfcCharge = 0;
        dmg += 60;
        color = 0xffb84d;
        size = 0.15;
      } else {
        p.rfcCharge = Math.min(100, p.rfcCharge + 18);
      }
    }

    if (this.ctx.settings.runes.keystone === 'fleet') {
      p.fleetCharge = Math.min(100, p.fleetCharge + 15);
    }

    if (this.ctx.settings.runes.keystone === 'hail_of_blades' && p.hobStacks > 0) {
      p.hobStacks -= 1;
      if (p.hobStacks === 0) {
        p.hobCooldown = 8.0;
      }
    }

    this.ctx.audio.playAttack(p.championId, isRocket || color === 0x3be8b0 || p.kogWActiveTimer > 0);
    this.ctx.vfx.spawnProjectile({
      x: p.x,
      y: 0.9,
      z: p.z,
      targetId: target.id,
      vx: 0,
      vz: 0,
      speed: projSpeed,
      damage: dmg,
      isPlayerAuto: true,
      splashRadius: isRocket ? 1.85 : 0,
      ownerTeam: 'blue',
      kind: isRocket ? 'rocket' : 'auto',
      life: 2.0,
      color,
      size,
    });

    // Runaan's Hurricane secondary bolts (up to 2 nearby enemies)
    if (stats.bonus.hasRunaan) {
      const secondaryTargets = this.ctx
        .getEnemyUnits(false)
        .filter(
          (u) =>
            u.alive &&
            u.id !== target!.id &&
            Math.hypot(u.x - target!.x, u.z - target!.z) <= 4.5
        )
        .slice(0, 2);

      for (const extra of secondaryTargets) {
        this.ctx.vfx.spawnProjectile({
          x: p.x,
          y: 0.85,
          z: p.z,
          targetId: extra.id,
          vx: 0,
          vz: 0,
          speed: projSpeed * 0.95,
          damage: Math.round(stats.ad * 0.55),
          isPlayerAuto: true,
          splashRadius: 0,
          ownerTeam: 'blue',
          kind: 'runaan_bolt',
          life: 1.6,
          color: 0x2ecc71,
          size: 0.09,
        });
      }
    }
    void nowMs;
  }

  public applyDamage(
    target: SimUnit,
    rawDamage: number,
    isPlayerAuto: boolean,
    nowMs: number,
    byPlayer: boolean,
    damageTypeOrTrue: 'physical' | 'magic' | 'true' | boolean = 'physical'
  ): void {
    if (!target.alive) return;

    const dmgType: 'physical' | 'magic' | 'true' =
      damageTypeOrTrue === true
        ? 'true'
        : damageTypeOrTrue === false
        ? 'physical'
        : damageTypeOrTrue;

    if (target.kind === 'player') {
      if (this.ctx.settings.godMode) return;
      const pl = target as PlayerEntity;
      const eff = this.getEffectiveStats();
      const resistMult =
        dmgType === 'true'
          ? 1
          : dmgType === 'magic'
          ? computeResistanceMultiplier(eff.mr) * (1 - eff.bonus.magicReducePct / 100)
          : computeResistanceMultiplier(eff.armor);
      const mitigated = Math.max(1, rawDamage * resistMult * (1 - pl.terminusLightStacks * 0.04));
      target.hp = Math.max(0, target.hp - mitigated);
      target.hitFlashTimer = 0.12;
      this.ctx.audio.playPlayerDamaged();
      this.ctx.addFloatingText(target.x, 1.9, target.z, `-${Math.round(mitigated)}`, '#ff4b5c', 0.9);
      return;
    }

    const p = this.ctx.player;
    const eff = this.getEffectiveStats();
    let mult = 1.0;

    if (dmgType === 'physical') {
      const shredPct = target.shredTimer > 0 ? 0.25 : 0;
      const penPct = Math.min(
        0.65,
        eff.bonus.armorPenPct / 100 + (eff.bonus.hasTerminus ? p.terminusDarkStacks * 0.1 : 0)
      );
      mult *= computeResistanceMultiplier(target.armor, shredPct, penPct, eff.bonus.lethality);
    } else if (dmgType === 'magic') {
      const shredPct = target.shredTimer > 0 ? 0.25 : 0;
      const magicPenPct = Math.min(
        0.65,
        eff.bonus.magicPenPct / 100 + (eff.bonus.hasTerminus ? p.terminusDarkStacks * 0.1 : 0)
      );
      mult *= computeResistanceMultiplier(target.mr, shredPct, magicPenPct, eff.bonus.magicPenFlat);
    }

    if (target.ptaExposedTimer > 0) {
      mult *= 1.08;
    }
    const dmg = Math.max(1, Math.round(rawDamage * mult));

    target.hp -= dmg;
    target.hitFlashTimer = 0.12;

    if (byPlayer) {
      this.ctx.telemetry.recordDamage(dmg, isPlayerAuto, nowMs);
      this.ctx.addFloatingText(
        target.x + (Math.random() - 0.5) * 0.3,
        1.8,
        target.z,
        `${dmg}`,
        dmgType === 'true' ? '#ffffff' : dmgType === 'magic' ? '#b76cff' : '#ff944d',
        dmgType === 'true' ? 1.15 : 0.85
      );
      if (target.kind === 'enemy_champ') {
        this.ctx.onChampionHitByPlayer(target);
      }
    }

    if (target.hp <= 0) {
      if (target.kind === 'dummy') {
        target.hp = target.maxHp;
      } else {
        target.hp = 0;
        target.alive = false;
        this.ctx.onEnemyKilled(target, byPlayer);
      }
    }
  }

  private updateProjectiles(dt: number, nowMs: number): void {
    const units = this.ctx.getAllUnits();
    const projs = this.ctx.vfx.projectiles;

    for (let i = projs.length - 1; i >= 0; i--) {
      const pr = projs[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.ctx.vfx.removeProjectileAt(i);
        continue;
      }

      if (pr.targetId) {
        // Homing projectile
        const target = units.find((u) => u.id === pr.targetId);
        if (!target || !target.alive) {
          this.ctx.vfx.removeProjectileAt(i);
          continue;
        }
        const dx = target.x - pr.x;
        const dz = target.z - pr.z;
        const dist = Math.hypot(dx, dz);
        const step = pr.speed * dt;
        if (dist <= step + target.radius * 0.4) {
          this.resolveHomingHit(pr, target, nowMs);
          this.ctx.vfx.removeProjectileAt(i);
        } else {
          pr.x += (dx / dist) * step;
          pr.z += (dz / dist) * step;
          pr.mesh.position.set(pr.x, pr.y, pr.z);
          pr.mesh.rotation.y = Math.atan2(dx, dz);
        }
      } else {
        // Linear skillshot
        pr.x += pr.vx * dt;
        pr.z += pr.vz * dt;
        pr.mesh.position.set(pr.x, pr.y, pr.z);

        let hitResolved = false;
        for (const u of units) {
          if (!u.alive || u.team === pr.ownerTeam || pr.hitIds.has(u.id)) continue;
          const dist = Math.hypot(u.x - pr.x, u.z - pr.z);
          if (dist <= u.radius + 0.25) {
            pr.hitIds.add(u.id);
            if (pr.kind === 'jinx_w') {
              this.applyDamage(u, pr.damage, false, nowMs, true);
              u.slowTimer = 2.0;
              u.slowFactor = 0.45;
              this.ctx.vfx.spawnBurst(u.x, 0.9, u.z, 0xff4fa3, 10, 4.2);
              this.ctx.audio.playHit(false);
              hitResolved = true;
              break;
            } else if (pr.kind === 'jinx_r') {
              if (u.kind === 'enemy_champ' || u.kind === 'dummy') {
                const missingBonus = Math.round((u.maxHp - u.hp) * 0.25);
                const mainDmg = pr.damage + missingBonus;
                this.ctx.vfx.spawnBurst(u.x, 1.0, u.z, 0xff3b9a, 24, 6.5);
                this.ctx.audio.playHit(true);
                this.ctx.addFloatingText(u.x, 2.5, u.z, '초토화 로켓!', '#ff4fa3', 1.25);
                for (const other of this.ctx.getEnemyUnits(false)) {
                  if (!other.alive) continue;
                  const d = Math.hypot(other.x - u.x, other.z - u.z);
                  if (d <= pr.splashRadius) {
                    this.applyDamage(other, other.id === u.id ? mainDmg : Math.round(mainDmg * 0.8), false, nowMs, true);
                  }
                }
                hitResolved = true;
                break;
              }
            } else if (pr.kind === 'kog_q') {
              this.applyDamage(u, pr.damage, false, nowMs, true, 'magic');
              u.shredTimer = 4.0;
              this.ctx.vfx.spawnBurst(u.x, 0.9, u.z, 0x8cff4f, 10, 4.0);
              this.ctx.audio.playHit(false);
              hitResolved = true;
              break;
            } else if (pr.kind === 'generic_w') {
              this.applyDamage(u, pr.damage, false, nowMs, true, 'physical');
              u.slowTimer = 1.5;
              u.slowFactor = 0.35;
              this.ctx.vfx.spawnBurst(u.x, 0.9, u.z, 0x52e5ff, 10, 4.0);
              this.ctx.audio.playHit(false);
              hitResolved = true;
              break;
            } else if (pr.kind === 'mage_snare') {
              if (u.kind === 'player') {
                const eff = this.getEffectiveStats();
                this.applyDamage(u, pr.damage, false, nowMs, false, 'magic');
                u.rootedTimer = 1.0 * (1 - eff.tenacityPct / 100);
                this.ctx.vfx.spawnBurst(u.x, 0.9, u.z, 0xd85eff, 10, 4.2);
                this.ctx.addFloatingText(u.x, 2.2, u.z, '속박!', '#e066ff', 1.1);
                hitResolved = true;
                break;
              }
            } else if (pr.kind === 'adc_pierce') {
              if (u.kind === 'player') {
                const eff = this.getEffectiveStats();
                this.applyDamage(u, pr.damage, false, nowMs, false);
                u.slowTimer = 1.0 * (1 - eff.tenacityPct / 100);
                u.slowFactor = 0.25;
                this.ctx.vfx.spawnBurst(u.x, 0.9, u.z, 0xff7b47, 10, 4.2);
                hitResolved = true;
                break;
              }
            }
          }
        }
        if (hitResolved) {
          this.ctx.vfx.removeProjectileAt(i);
        }
      }
    }
  }

  private resolveHomingHit(pr: (typeof this.ctx.vfx.projectiles)[number], target: SimUnit, nowMs: number): void {
    const p = this.ctx.player;

    if (pr.kind === 'vayne_e') {
      this.applyDamage(target, pr.damage, false, nowMs, true);
      const dx = target.x - p.x;
      const dz = target.z - p.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      target.x = this.clampCoord(target.x + (dx / dist) * 4.0);
      target.z = this.clampCoord(target.z + (dz / dist) * 4.0);
      target.stunTimer = 0.55;
      this.ctx.vfx.spawnBurst(target.x, 0.9, target.z, 0xffd166, 12, 4.5);
      this.ctx.addFloatingText(target.x, 2.2, target.z, '선고! 기절', '#ffd166', 1.05);
      return;
    }

    if (pr.kind === 'minion_orb') {
      this.applyDamage(target, pr.damage, false, nowMs, false);
      return;
    }

    if (pr.ownerTeam === 'red') {
      this.applyDamage(target, pr.damage, false, nowMs, false);
      this.ctx.vfx.spawnBurst(target.x, 0.8, target.z, 0xff5a5a, 5, 3.0);
      return;
    }

    // Player auto-attack hit
    const effStats = this.getEffectiveStats();
    const { bonus, rune } = effStats;
    const keystone = this.ctx.settings.runes.keystone;
    const combatRune = this.ctx.settings.runes.combat;
    const isPrimary = pr.kind !== 'runaan_bolt';
    let physDmg = pr.damage;
    let onHitTimes = 1;

    if (isPrimary) {
      if (bonus.hasNavori) {
        p.qCooldown *= 0.85;
        p.wCooldown *= 0.85;
        p.eCooldown *= 0.85;
      }

      if (bonus.hasGuinsoo) {
        p.guinsooStacks = Math.min(4, p.guinsooStacks + 1);
        p.guinsooDecayTimer = 3.5;
        p.guinsooHitCounter += 1;
        if (p.guinsooStacks >= 4 && p.guinsooHitCounter % 3 === 0) {
          onHitTimes = 2;
          this.ctx.vfx.spawnBurst(target.x, 1.05, target.z, 0xff6b4a, 10, 4.5);
          this.ctx.addFloatingText(p.x, 2.2, p.z, '환영 타격!', '#ff8c66', 0.95);
        }
      }

      if (bonus.hasTerminus) {
        p.terminusDecayTimer = 5.0;
        for (let t = 0; t < onHitTimes; t++) {
          if (p.terminusNextDark) {
            p.terminusDarkStacks = Math.min(3, p.terminusDarkStacks + 1);
          } else {
            p.terminusLightStacks = Math.min(3, p.terminusLightStacks + 1);
          }
          p.terminusNextDark = !p.terminusNextDark;
        }
      }

      if (keystone === 'lethal_tempo') {
        p.lethalTempoStacks = Math.min(6, p.lethalTempoStacks + 1);
        p.lethalTempoDecayTimer = 4.5;
      }

      if (keystone === 'fleet' && p.fleetCharge >= 100) {
        p.fleetCharge = 0;
        p.fleetMsTimer = 1.0;
        p.hp = Math.min(p.maxHp, p.hp + 90);
        this.ctx.vfx.spawnBurst(p.x, 0.8, p.z, 0x2ecc71, 10, 4.0);
        this.ctx.addFloatingText(p.x, 2.2, p.z, '기민한 발놀림 +90!', '#2ecc71', 1.0);
      }

      if (rune.hasTasteOfBlood && p.tasteOfBloodCooldown <= 0 && target.kind === 'enemy_champ') {
        p.tasteOfBloodCooldown = 10.0;
        p.hp = Math.min(p.maxHp, p.hp + 45);
        this.ctx.addFloatingText(p.x, 2.0, p.z, '피의 맛 +45', '#ff6b81', 0.85);
      }

      if (bonus.hasKraken) {
        p.krakenHitCounter = (p.krakenHitCounter + 1) % 3;
        if (p.krakenHitCounter === 0) {
          physDmg += 140;
          this.ctx.vfx.spawnBurst(target.x, 1.0, target.z, 0x3ec7ff, 12, 4.8);
          this.ctx.addFloatingText(target.x, 2.15, target.z, '크라켄 +140!', '#3ec7ff', 1.0);
        }
      }
    }

    if (bonus.critPct > 0 && Math.random() * 100 < bonus.critPct) {
      physDmg = Math.round(physDmg * (bonus.hasIe ? 2.15 : 1.75));
    }

    // Combat rune damage amplification
    const targetHpRatio = target.hp / Math.max(1, target.maxHp);
    let combatMult = 1.0;
    if (combatRune === 'coup_de_grace' && targetHpRatio <= 0.4) {
      combatMult = 1.08;
    } else if (combatRune === 'cut_down' && targetHpRatio >= 0.6) {
      combatMult = 1.08;
    } else if (combatRune === 'last_stand') {
      const missingRatio = 1 - p.hp / Math.max(1, p.maxHp);
      const bonusAmp = Math.min(0.11, missingRatio * 0.16);
      if (bonusAmp > 0) combatMult = 1 + bonusAmp;
    }
    physDmg = Math.round(physDmg * combatMult);

    let physOnHit = 0;
    let magicOnHit = 0;
    for (let hit = 0; hit < onHitTimes; hit++) {
      if (!target.alive && target.kind !== 'dummy') break;
      if (bonus.onHitMagic > 0) {
        magicOnHit += bonus.onHitMagic;
      }
      if (keystone === 'lethal_tempo' && p.lethalTempoStacks >= 6) {
        magicOnHit += 30;
      }
      if (bonus.hasBotrk) {
        physOnHit += Math.max(25, Math.round(target.hp * 0.06));
      }
      if (p.championId === 'kogmaw' && p.kogWActiveTimer > 0) {
        magicOnHit += Math.round(target.maxHp * 0.06);
      }

      // Press the Attack (PTA) 3-hit proc
      if (keystone === 'pta' && isPrimary) {
        if (p.ptaLastTargetId && p.ptaLastTargetId !== target.id) {
          const prev = this.ctx.getAllUnits().find((u) => u.id === p.ptaLastTargetId);
          if (prev) prev.ptaStacks = 0;
        }
        p.ptaLastTargetId = target.id;
        target.ptaStacks += 1;
        if (target.ptaStacks >= 3) {
          target.ptaStacks = 0;
          target.ptaExposedTimer = 6.0;
          physOnHit += 110;
          this.ctx.vfx.spawnBurst(target.x, 1.05, target.z, 0xff9f43, 14, 5.2);
          this.ctx.addFloatingText(target.x, 2.35, target.z, '집중 공격 +110!', '#ff9f43', 1.15);
        }
      }

      // Vayne W Silver Bolts 3-hit proc (triggers twice on Guinsoo Phantom Hit!)
      if (p.championId === 'vayne') {
        if (p.vayneLastTargetId && p.vayneLastTargetId !== target.id) {
          const prev = this.ctx.getAllUnits().find((u) => u.id === p.vayneLastTargetId);
          if (prev) prev.silverStacks = 0;
        }
        p.vayneLastTargetId = target.id;
        target.silverStacks += 1;
        target.silverStackTimer = 3.5;
        if (target.silverStacks >= 3) {
          target.silverStacks = 0;
          const trueDmg = Math.max(95, Math.round(target.maxHp * 0.12));
          this.applyDamage(target, trueDmg, true, nowMs, true, 'true');
          this.ctx.audio.playSilverBoltsProc();
          this.ctx.vfx.spawnBurst(target.x, 1.0, target.z, 0xe8f9ff, 14, 5.4);
          this.ctx.addFloatingText(target.x, 2.35, target.z, `은화살 ${trueDmg}!`, '#ffffff', 1.15);
        }
      }
    }

    const totalPhys = Math.round(physDmg + physOnHit * combatMult);
    const totalMagic = Math.round(magicOnHit * combatMult);
    this.applyDamage(target, totalPhys, true, nowMs, true, 'physical');
    if (totalMagic > 0 && (target.alive || target.kind === 'dummy')) {
      this.applyDamage(target, totalMagic, true, nowMs, true, 'magic');
    }
    const totalDmg = totalPhys + totalMagic;

    if (effStats.lifestealPct > 0 && p.alive) {
      const heal = Math.max(1, Math.round(physDmg * (effStats.lifestealPct / 100)));
      p.hp = Math.min(p.maxHp, p.hp + heal);
    }

    this.ctx.audio.playHit(pr.splashRadius > 0);
    this.ctx.vfx.spawnBurst(
      target.x,
      0.85,
      target.z,
      pr.kind === 'rocket' ? 0xff4fa3 : 0x52e5ff,
      pr.splashRadius > 0 ? 12 : 6,
      pr.splashRadius > 0 ? 5.0 : 3.4
    );

    // Jinx rocket splash
    if (pr.splashRadius > 0) {
      for (const other of this.ctx.getEnemyUnits(false)) {
        if (!other.alive || other.id === target.id) continue;
        if (Math.hypot(other.x - target.x, other.z - target.z) <= pr.splashRadius) {
          this.applyDamage(other, Math.round(totalDmg * 0.85), true, nowMs, true);
        }
      }
    }
  }

  private updateZones(dt: number, nowMs: number): void {
    const p = this.ctx.player;
    const zones = this.ctx.vfx.zones;

    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i];
      z.timer += dt;

      if (z.kind === 'mage_aoe') {
        const progress = Math.min(1, z.timer / z.duration);
        if (z.fillMesh) z.fillMesh.scale.set(progress, progress, 1);
        if (z.timer >= z.duration && !z.triggered) {
          z.triggered = true;
          this.ctx.vfx.spawnBurst(z.x, 0.5, z.z, 0xff3b5c, 16, 5.5);
          if (p.alive && Math.hypot(p.x - z.x, p.z - z.z) <= z.radius + p.radius * 0.4) {
            this.applyDamage(p, 240, false, nowMs, false, 'magic');
          }
          this.ctx.vfx.removeZoneAt(i);
        }
      } else if (z.kind === 'kog_r') {
        const progress = Math.min(1, z.timer / z.duration);
        if (z.fillMesh) z.fillMesh.scale.set(progress, progress, 1);
        if (z.timer >= z.duration && !z.triggered) {
          z.triggered = true;
          this.ctx.vfx.spawnBurst(z.x, 0.7, z.z, 0xb76cff, 18, 5.5);
          this.ctx.audio.playHit(true);
          for (const u of this.ctx.getEnemyUnits(false)) {
            if (!u.alive) continue;
            if (Math.hypot(u.x - z.x, u.z - z.z) <= z.radius + u.radius * 0.5) {
              const lowHp = u.hp / Math.max(1, u.maxHp) <= 0.4;
              const raw = lowHp ? 360 : 180;
              this.applyDamage(u, raw, false, nowMs, true, 'magic');
              if (lowHp) {
                this.ctx.addFloatingText(u.x, 2.4, u.z, '곡사포 처형!', '#c77dff', 1.15);
              }
            }
          }
          this.ctx.vfx.removeZoneAt(i);
        }
      } else if (z.kind === 'bruiser_line') {
        if (z.timer >= z.duration) {
          this.ctx.vfx.removeZoneAt(i);
        }
      } else if (z.kind === 'kog_ooze') {
        for (const u of this.ctx.getEnemyUnits(false)) {
          if (!u.alive) continue;
          const relX = u.x - z.x;
          const relZ = u.z - z.z;
          const along = relX * z.dirX + relZ * z.dirZ;
          const perp = Math.abs(relX * -z.dirZ + relZ * z.dirX);
          if (Math.abs(along) <= z.length / 2 && perp <= z.width / 2 + u.radius) {
            u.slowTimer = Math.max(u.slowTimer, 0.25);
            u.slowFactor = Math.max(u.slowFactor, 0.4);
          }
        }
        if (z.timer >= z.duration) this.ctx.vfx.removeZoneAt(i);
      } else if (z.kind === 'jinx_trap') {
        if (!z.armed && z.timer >= 0.5) z.armed = true;
        if (z.armed && !z.triggered) {
          for (const u of this.ctx.getEnemyUnits(true)) {
            if (!u.alive || u.kind === 'dummy') continue;
            if (Math.hypot(u.x - z.x, u.z - z.z) <= z.radius + u.radius) {
              z.triggered = true;
              u.rootedTimer = 1.4;
              this.applyDamage(u, 110, false, nowMs, true);
              this.ctx.vfx.spawnBurst(z.x, 0.6, z.z, 0xff4fa3, 12, 4.5);
              this.ctx.addFloatingText(u.x, 2.2, u.z, '덫 속박!', '#ff4fa3', 1.05);
              break;
            }
          }
        }
        if (z.triggered || z.timer >= z.duration) {
          this.ctx.vfx.removeZoneAt(i);
        }
      }
    }
  }

  private clampCoord(v: number): number {
    return Math.max(-ARENA_HALF_SIZE, Math.min(ARENA_HALF_SIZE, v));
  }
}
