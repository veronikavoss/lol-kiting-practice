import * as THREE from 'three';
import { getChampionSpec } from '../data/lolDb';
import { EnemyArchetype, EnemyCustomConfig, GameSettings } from '../types/game';
import { ARENA_HALF_SIZE, LOL_SCALE, MAX_DUMMIES } from './constants';
import { EnemyChampEntity, PlayerEntity } from './entities';
import { animateUnitModel, createEnemyModel } from './ModelFactory';
import { computeEnemyStats } from './statCalculator';
import { VfxManager } from './VfxManager';

export class EnemyAIManager {
  private scene: THREE.Scene;
  private vfx: VfxManager;
  public enemies: EnemyChampEntity[] = [];
  private idCounter = 1;

  constructor(scene: THREE.Scene, vfx: VfxManager) {
    this.scene = scene;
    this.vfx = vfx;
  }

  public syncSandboxRoster(settings: GameSettings, resetHpToFull = false): void {
    // 1. Sync up to 5 Custom DB Enemy Champion Slots (index 0..4)
    const slots =
      Array.isArray(settings.enemySlots) && settings.enemySlots.length > 0
        ? settings.enemySlots
        : settings.enemyConfig
        ? [settings.enemyConfig]
        : [];

    for (let slotIdx = 0; slotIdx < slots.length; slotIdx++) {
      const cfg = slots[slotIdx];
      const existingCustom = this.enemies.find(
        (e) => e.isCustom && (e.customSlotIndex ?? 0) === slotIdx
      );
      if (cfg?.enabled) {
        if (
          existingCustom &&
          existingCustom.championId === cfg.championId &&
          existingCustom.archetype === cfg.archetype
        ) {
          this.applyCustomStatsToEnemy(existingCustom, cfg, resetHpToFull);
        } else {
          const prevPos = existingCustom
            ? ([existingCustom.x, existingCustom.z] as const)
            : null;
          if (existingCustom) this.removeEnemy(existingCustom);
          this.spawnCustomEnemy(cfg, slotIdx, prevPos?.[0], prevPos?.[1]);
        }
      } else if (existingCustom) {
        this.removeEnemy(existingCustom);
      }
    }

    // Remove any orphaned custom slots beyond current length
    for (const e of [...this.enemies]) {
      if (e.isCustom && (e.customSlotIndex ?? 0) >= slots.length) {
        this.removeEnemy(e);
      }
    }

    // 2. Sync Built-in Preset Enemies (dummies are placed interactively via cursor up to MAX_DUMMIES)
    const desired: Array<{ archetype: EnemyArchetype; active: boolean }> = [
      { archetype: 'bruiser', active: settings.spawnBruiser },
      { archetype: 'mage', active: settings.spawnMage },
      { archetype: 'adc', active: settings.spawnAdc },
    ];

    for (const item of desired) {
      const existing = this.enemies.find((e) => !e.isCustom && e.archetype === item.archetype);
      if (item.active && !existing) {
        this.spawnEnemy(item.archetype, 1);
      } else if (!item.active && existing) {
        this.removeEnemy(existing);
      }
    }

    // Keep all placed dummies synced with the shared champion level
    this.syncDummyLevels(settings.playerLevel ?? 18);
  }

  public getDummyCount(): number {
    return this.enemies.filter((e) => e.archetype === 'dummy' && e.alive).length;
  }

  public placeDummyAt(x: number, z: number, level: number): boolean {
    if (this.getDummyCount() >= MAX_DUMMIES) return false;
    const cx = this.clampCoord(x);
    const cz = this.clampCoord(z);
    this.spawnEnemy('dummy', 1, cx, cz, level);
    return true;
  }

  public clearDummies(): void {
    const dummies = this.enemies.filter((e) => e.archetype === 'dummy');
    for (const d of dummies) {
      this.scene.remove(d.mesh);
    }
    this.enemies = this.enemies.filter((e) => e.archetype !== 'dummy');
  }

  public syncDummyLevels(level: number): void {
    const clamped = Math.max(1, Math.min(18, Math.round(level)));
    for (const e of this.enemies) {
      if (e.archetype === 'dummy') {
        e.level = clamped;
      }
    }
  }

  private applyCustomStatsToEnemy(
    enemy: EnemyChampEntity,
    cfg: EnemyCustomConfig,
    resetHpToFull: boolean
  ): void {
    const spec = getChampionSpec(cfg.championId);
    const computed = computeEnemyStats(
      spec,
      cfg.level,
      cfg.equippedBoots,
      cfg.equippedItems,
      cfg.runes
    );
    const hpRatio = enemy.maxHp > 0 ? enemy.hp / enemy.maxHp : 1;

    enemy.label = spec.name;
    enemy.level = cfg.level;
    enemy.maxHp = computed.maxHp;
    enemy.hp = resetHpToFull
      ? computed.maxHp
      : Math.max(1, Math.min(computed.maxHp, Math.round(computed.maxHp * hpRatio)));
    enemy.armor = computed.armor;
    enemy.mr = computed.mr;
    enemy.attackDamage = computed.ad;
    enemy.attackSpeed = computed.as;
    enemy.critPct = computed.critPct;
    enemy.lifestealPct = computed.lifestealPct;
    enemy.tenacityPct = computed.tenacityPct;
    enemy.slowResistPct = computed.slowResistPct;
    enemy.abilityHaste = computed.abilityHaste;
    enemy.runes = cfg.runes;
    enemy.hobStacks = cfg.runes?.keystone === 'hail_of_blades' ? 3 : 0;
    enemy.baseSpeed = computed.ms * LOL_SCALE;
    enemy.attackRange =
      cfg.archetype === 'bruiser'
        ? Math.max(1.5, Math.min(2.6, computed.rangeLol * LOL_SCALE))
        : Math.max(4.8, Math.min(7.2, computed.rangeLol * LOL_SCALE));
  }

  public spawnCustomEnemy(
    cfg: EnemyCustomConfig,
    slotIndex = 0,
    customX?: number,
    customZ?: number
  ): void {
    const spec = getChampionSpec(cfg.championId);
    const computed = computeEnemyStats(
      spec,
      cfg.level,
      cfg.equippedBoots,
      cfg.equippedItems,
      cfg.runes
    );
    // Spread 5 enemies in a clean red-side team formation so they never overlap
    const formation: Array<[number, number]> = [
      [5.2, -5.2],
      [7.4, -3.4],
      [3.4, -7.4],
      [8.6, -6.2],
      [6.2, -8.6],
    ];
    const [defX, defZ] = formation[slotIndex % formation.length];
    const x = customX ?? defX;
    const z = customZ ?? defZ;

    const mesh = createEnemyModel(cfg.archetype);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    const attackRange =
      cfg.archetype === 'bruiser'
        ? Math.max(1.5, Math.min(2.6, computed.rangeLol * LOL_SCALE))
        : Math.max(4.8, Math.min(7.2, computed.rangeLol * LOL_SCALE));

    this.enemies.push({
      id: `enemy-custom-${slotIndex}-${this.idCounter++}`,
      kind: 'enemy_champ',
      team: 'red',
      label: spec.name,
      archetype: cfg.archetype,
      isCustom: true,
      customSlotIndex: slotIndex,
      championId: cfg.championId,
      level: cfg.level,
      x,
      z,
      vx: 0,
      vz: 0,
      rotationY: -Math.PI * 0.75,
      radius: cfg.archetype === 'bruiser' ? 0.56 : 0.46,
      hp: computed.maxHp,
      maxHp: computed.maxHp,
      armor: computed.armor,
      mr: computed.mr,
      alive: true,
      mesh,
      hitFlashTimer: 0,
      attackRecoil: 0,
      slowTimer: 0,
      slowFactor: 0,
      rootedTimer: 0,
      stunTimer: 0,
      shredTimer: 0,
      silverStacks: 0,
      silverStackTimer: 0,
      ptaStacks: 0,
      ptaExposedTimer: 0,
      attackDamage: computed.ad,
      attackSpeed: computed.as,
      critPct: computed.critPct,
      lifestealPct: computed.lifestealPct,
      tenacityPct: computed.tenacityPct,
      slowResistPct: computed.slowResistPct,
      abilityHaste: computed.abilityHaste,
      runes: cfg.runes,
      lethalTempoStacks: 0,
      lethalTempoDecayTimer: 0,
      hobStacks: cfg.runes?.keystone === 'hail_of_blades' ? 3 : 0,
      hobCooldown: 0,
      fleetCharge: 0,
      fleetMsTimer: 0,
      ptaHitCounter: 0,
      tasteOfBloodCooldown: 0,
      baseSpeed: computed.ms * LOL_SCALE,
      attackRange,
      attackCooldown: 0.65,
      aiActionCooldown: 2.0 + Math.random() * 1.2,
      castWindupTimer: 0,
      castKind: 'none',
      castDirX: 0,
      castDirZ: 0,
      castTargetX: 0,
      castTargetZ: 0,
      dashTimer: 0,
      dashVelX: 0,
      dashVelZ: 0,
      strafeSign: Math.random() > 0.5 ? 1 : -1,
      strafeFlipTimer: 1.4,
      respawnTimer: 0,
      dummyFleeTimer: 0,
    });
  }

  public spawnChallengeWave(wave: number): void {
    this.clearAll();
    const scale = 1 + (wave - 1) * 0.14;
    this.spawnEnemy('bruiser', scale, 8.5, -8.5);
    if (wave >= 2) {
      this.spawnEnemy('mage', scale, 10.5, -6.5);
    }
    if (wave >= 3) {
      this.spawnEnemy('adc', scale, 6.5, -10.5);
    }
    if (wave >= 4) {
      this.spawnEnemy('bruiser', scale * 1.1, -9.0, -9.0);
    }
  }

  public clearAll(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.mesh);
    }
    this.enemies = [];
  }

  private removeEnemy(enemy: EnemyChampEntity): void {
    this.scene.remove(enemy.mesh);
    this.enemies = this.enemies.filter((e) => e.id !== enemy.id);
  }

  public spawnEnemy(
    archetype: EnemyArchetype | 'dummy',
    waveScale = 1,
    customX?: number,
    customZ?: number,
    customLevel?: number
  ): void {
    const posMap: Record<EnemyArchetype | 'dummy', [number, number]> = {
      dummy: [3.2, -3.2],
      bruiser: [7.8, -7.8],
      mage: [6.2, -4.5],
      adc: [3.0, -5.8],
    };
    const [defaultX, defaultZ] = posMap[archetype];
    const x = customX ?? defaultX;
    const z = customZ ?? defaultZ;

    const mesh = createEnemyModel(archetype);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    const specMap = {
      dummy: {
        label: '훈련용 허수아비',
        hp: 10000,
        armor: 0,
        mr: 0,
        ad: 0,
        as: 1,
        spd: 0,
        range: 0,
        radius: 0.48,
      },
      bruiser: {
        label: '돌진 브루저',
        hp: Math.round(1850 * waveScale),
        armor: 75,
        mr: 52,
        ad: Math.round(95 * waveScale),
        as: 0.95,
        spd: 345 * LOL_SCALE,
        range: 1.55,
        radius: 0.56,
      },
      mage: {
        label: '스킬샷 메이지',
        hp: Math.round(1350 * waveScale),
        armor: 50,
        mr: 45,
        ad: Math.round(62 * waveScale),
        as: 0.8,
        spd: 315 * LOL_SCALE,
        range: 6.0,
        radius: 0.46,
      },
      adc: {
        label: '맞딜 원딜',
        hp: Math.round(1400 * waveScale),
        armor: 55,
        mr: 42,
        ad: Math.round(78 * waveScale),
        as: 1.38,
        spd: 345 * LOL_SCALE,
        range: 5.6,
        radius: 0.46,
      },
    }[archetype];

    this.enemies.push({
      id: `enemy-${archetype}-${this.idCounter++}`,
      kind: archetype === 'dummy' ? 'dummy' : 'enemy_champ',
      team: 'red',
      label: specMap.label,
      archetype,
      level: customLevel ?? 11,
      x,
      z,
      vx: 0,
      vz: 0,
      rotationY: -Math.PI * 0.75,
      radius: specMap.radius,
      hp: specMap.hp,
      maxHp: specMap.hp,
      armor: specMap.armor,
      mr: specMap.mr,
      alive: true,
      mesh,
      hitFlashTimer: 0,
      attackRecoil: 0,
      slowTimer: 0,
      slowFactor: 0,
      rootedTimer: 0,
      stunTimer: 0,
      shredTimer: 0,
      silverStacks: 0,
      silverStackTimer: 0,
      ptaStacks: 0,
      ptaExposedTimer: 0,
      attackDamage: specMap.ad,
      attackSpeed: specMap.as,
      critPct: 0,
      lifestealPct: 0,
      tenacityPct: 0,
      slowResistPct: 0,
      abilityHaste: 0,
      lethalTempoStacks: 0,
      lethalTempoDecayTimer: 0,
      hobStacks: 0,
      hobCooldown: 0,
      fleetCharge: 0,
      fleetMsTimer: 0,
      ptaHitCounter: 0,
      tasteOfBloodCooldown: 0,
      baseSpeed: specMap.spd,
      attackRange: specMap.range,
      attackCooldown: 0.8,
      aiActionCooldown: 2.2 + Math.random() * 1.4,
      castWindupTimer: 0,
      castKind: 'none',
      castDirX: 0,
      castDirZ: 0,
      castTargetX: 0,
      castTargetZ: 0,
      dashTimer: 0,
      dashVelX: 0,
      dashVelZ: 0,
      strafeSign: Math.random() > 0.5 ? 1 : -1,
      strafeFlipTimer: 1.4,
      respawnTimer: 0,
      dummyFleeTimer: 0,
    });
  }

  public updateIdlePreview(timeSec: number): void {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.mesh.visible = true;
      e.mesh.position.set(e.x, 0, e.z);
      e.mesh.rotation.y = e.rotationY;
      animateUnitModel(e.mesh, timeSec, false, 0, false, false, false);
    }
  }

  public update(
    dt: number,
    timeSec: number,
    player: PlayerEntity,
    isChallengeMode: boolean,
    onDamagePlayer: (dmg: number, damageType?: 'physical' | 'magic') => void,
    dummyFleeOnHit = false,
    playerMsWorld = 3.8
  ): void {
    for (const e of this.enemies) {
      if (!e.alive) {
        if (!isChallengeMode) {
          e.respawnTimer += dt;
          if (e.respawnTimer >= 3.0) {
            e.respawnTimer = 0;
            e.alive = true;
            e.hp = e.maxHp;
            e.x = 6.2 + (Math.random() - 0.5) * 3.5;
            e.z = -6.2 + (Math.random() - 0.5) * 3.5;
            e.mesh.visible = true;
          } else {
            e.mesh.visible = false;
          }
        } else {
          e.mesh.visible = false;
        }
        continue;
      }

      e.mesh.visible = true;
      e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      e.attackRecoil = Math.max(0, e.attackRecoil - dt * 5);
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      e.rootedTimer = Math.max(0, e.rootedTimer - dt);
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      e.shredTimer = Math.max(0, e.shredTimer - dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      e.aiActionCooldown = Math.max(0, e.aiActionCooldown - dt);
      e.fleetMsTimer = Math.max(0, e.fleetMsTimer - dt);
      e.tasteOfBloodCooldown = Math.max(0, e.tasteOfBloodCooldown - dt);
      if (e.lethalTempoDecayTimer > 0) {
        e.lethalTempoDecayTimer -= dt;
        if (e.lethalTempoDecayTimer <= 0) e.lethalTempoStacks = 0;
      }
      if (e.hobCooldown > 0) {
        e.hobCooldown = Math.max(0, e.hobCooldown - dt);
        if (e.hobCooldown <= 0 && e.runes?.keystone === 'hail_of_blades') {
          e.hobStacks = 3;
        }
      }

      if (e.silverStackTimer > 0) {
        e.silverStackTimer -= dt;
        if (e.silverStackTimer <= 0) e.silverStacks = 0;
      }

      if (e.archetype === 'dummy') {
        if (!dummyFleeOnHit) {
          e.dummyFleeTimer = 0;
        }
        let dummyMoving = false;
        if (dummyFleeOnHit && e.dummyFleeTimer > 0) {
          e.dummyFleeTimer = Math.max(0, e.dummyFleeTimer - dt);
          if (e.rootedTimer <= 0 && e.stunTimer <= 0) {
            const awayX = e.x - player.x;
            const awayZ = e.z - player.z;
            const dist = Math.hypot(awayX, awayZ);
            let fx = dist > 0.01 ? awayX / dist : Math.SQRT1_2;
            let fz = dist > 0.01 ? awayZ / dist : -Math.SQRT1_2;

            const limit = ARENA_HALF_SIZE - 0.9;
            const hitX = (e.x >= limit && fx > 0) || (e.x <= -limit && fx < 0);
            const hitZ = (e.z >= limit && fz > 0) || (e.z <= -limit && fz < 0);
            if (hitX && hitZ) {
              const tx1 = -fz;
              const tz1 = fx;
              const towardOpen =
                Math.abs(e.x + tx1 * 0.5) < Math.abs(e.x) ||
                Math.abs(e.z + tz1 * 0.5) < Math.abs(e.z);
              fx = towardOpen ? tx1 : fz;
              fz = towardOpen ? tz1 : -fx;
            } else if (hitX) {
              fx = 0;
              fz = Math.abs(fz) < 0.15 ? (e.z >= 0 ? -1 : 1) : fz > 0 ? 1 : -1;
            } else if (hitZ) {
              fx = Math.abs(fx) < 0.15 ? (e.x >= 0 ? -1 : 1) : fx > 0 ? 1 : -1;
              fz = 0;
            }

            const slowMult = e.slowTimer > 0 ? 1 - e.slowFactor : 1;
            const fleeSpeed = Math.min(3.35, Math.max(2.3, playerMsWorld * 0.84)) * slowMult;
            e.x = this.clampCoord(e.x + fx * fleeSpeed * dt);
            e.z = this.clampCoord(e.z + fz * fleeSpeed * dt);
            e.rotationY = Math.atan2(fx, fz);
            dummyMoving = true;
          }
        }
        e.mesh.position.set(e.x, 0, e.z);
        e.mesh.rotation.y = e.rotationY;
        animateUnitModel(e.mesh, timeSec, dummyMoving, e.attackRecoil, false, false, e.hitFlashTimer > 0);
        continue;
      }

      if (e.stunTimer > 0) {
        animateUnitModel(e.mesh, timeSec, false, e.attackRecoil, false, false, e.hitFlashTimer > 0);
        continue;
      }

      // Active dash movement (Bruiser lunge)
      if (e.dashTimer > 0) {
        e.dashTimer = Math.max(0, e.dashTimer - dt);
        e.x = this.clampCoord(e.x + e.dashVelX * dt);
        e.z = this.clampCoord(e.z + e.dashVelZ * dt);
        e.mesh.position.set(e.x, 0, e.z);
        if (Math.hypot(player.x - e.x, player.z - e.z) <= e.radius + player.radius + 0.35) {
          e.dashTimer = 0;
          onDamagePlayer(Math.round(Math.max(85, e.attackDamage * 1.35)), 'physical');
          player.slowTimer = 1.1;
          player.slowFactor = 0.3;
        }
        animateUnitModel(e.mesh, timeSec, true, 0, false, false, e.hitFlashTimer > 0);
        continue;
      }

      // Active telegraphed cast windup
      if (e.castKind !== 'none') {
        e.castWindupTimer -= dt;
        if (e.castWindupTimer <= 0) {
          this.executeTelegraphedCast(e, player, onDamagePlayer);
          e.castKind = 'none';
        }
        e.mesh.position.set(e.x, 0, e.z);
        e.mesh.rotation.y = e.rotationY;
        animateUnitModel(e.mesh, timeSec, false, e.attackRecoil, false, false, e.hitFlashTimer > 0);
        continue;
      }

      const dx = player.x - e.x;
      const dz = player.z - e.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      e.rotationY = Math.atan2(nx, nz);

      const effSlowFactor = e.slowFactor * (1 - (e.slowResistPct ?? 0) / 100);
      let moveSpd = e.baseSpeed * (e.slowTimer > 0 ? 1 - effSlowFactor : 1);
      if (e.fleetMsTimer > 0) moveSpd *= 1.2;
      let isMoving = false;

      const enemyKeystone = e.runes?.keystone;
      const effAttackSpeed =
        e.attackSpeed *
        (1 +
          (enemyKeystone === 'lethal_tempo' ? e.lethalTempoStacks * 0.06 : 0) +
          (enemyKeystone === 'hail_of_blades' && e.hobStacks > 0 ? 1.1 : 0));
      const scaleEnemySkillCd = (baseCd: number) => baseCd / (1 + (e.abilityHaste ?? 0) / 100);

      const triggerEnemyAutoAttack = (base: number): number => {
        let dmg =
          e.critPct > 0 && Math.random() * 100 < e.critPct ? Math.round(base * 1.75) : Math.round(base);

        // Combat rune amplification
        const combatRune = e.runes?.combat;
        const playerHpRatio = player.hp / Math.max(1, player.maxHp);
        if (combatRune === 'coup_de_grace' && playerHpRatio <= 0.4) {
          dmg = Math.round(dmg * 1.08);
        } else if (combatRune === 'cut_down' && playerHpRatio >= 0.6) {
          dmg = Math.round(dmg * 1.08);
        } else if (combatRune === 'last_stand') {
          const missingRatio = 1 - e.hp / Math.max(1, e.maxHp);
          dmg = Math.round(dmg * (1 + Math.min(0.11, missingRatio * 0.16)));
        }

        // Keystone effects
        if (enemyKeystone === 'lethal_tempo') {
          e.lethalTempoStacks = Math.min(6, e.lethalTempoStacks + 1);
          e.lethalTempoDecayTimer = 4.5;
          if (e.lethalTempoStacks >= 6) dmg += 30;
        } else if (enemyKeystone === 'hail_of_blades' && e.hobStacks > 0) {
          e.hobStacks -= 1;
          if (e.hobStacks <= 0) e.hobCooldown = 8.0;
        } else if (enemyKeystone === 'pta') {
          e.ptaHitCounter += 1;
          if (e.ptaHitCounter >= 3) {
            e.ptaHitCounter = 0;
            dmg += 110;
          }
        } else if (enemyKeystone === 'fleet') {
          e.fleetCharge += 34;
          if (e.fleetCharge >= 100) {
            e.fleetCharge = 0;
            e.fleetMsTimer = 1.0;
            e.hp = Math.min(e.maxHp, e.hp + 90);
          }
        }

        // Taste of blood & lifesteal
        if (e.runes?.secondary?.includes('taste_of_blood') && e.tasteOfBloodCooldown <= 0) {
          e.tasteOfBloodCooldown = 10.0;
          e.hp = Math.min(e.maxHp, e.hp + 45);
        }
        if ((e.lifestealPct ?? 0) > 0) {
          e.hp = Math.min(e.maxHp, e.hp + Math.max(1, Math.round(dmg * (e.lifestealPct / 100))));
        }

        return dmg;
      };

      if (e.archetype === 'bruiser') {
        if (e.aiActionCooldown <= 0 && dist > 2.2 && dist < 8.5 && e.rootedTimer <= 0) {
          const useHook = Math.random() > 0.55;
          e.castKind = useHook ? 'bruiser_hook' : 'bruiser_dash';
          e.castWindupTimer = 0.45;
          e.castDirX = nx;
          e.castDirZ = nz;
          e.aiActionCooldown = scaleEnemySkillCd(4.8);
          this.vfx.spawnBruiserLineTelegraph(
            e.x,
            e.z,
            nx,
            nz,
            useHook ? 6.2 : 4.5,
            useHook ? 0.85 : 1.05,
            0.46,
            e.id
          );
        } else if (dist > e.attackRange && e.rootedTimer <= 0) {
          e.x = this.clampCoord(e.x + nx * moveSpd * dt);
          e.z = this.clampCoord(e.z + nz * moveSpd * dt);
          isMoving = true;
        } else if (dist <= e.attackRange + 0.35 && e.attackCooldown <= 0) {
          e.attackCooldown = Math.max(0.25, 1 / Math.max(0.65, effAttackSpeed));
          e.attackRecoil = 0.9;
          onDamagePlayer(triggerEnemyAutoAttack(e.attackDamage), 'physical');
        }
      } else if (e.archetype === 'mage') {
        if (e.aiActionCooldown <= 0 && dist < 10.5) {
          const useAoe = Math.random() > 0.45;
          e.aiActionCooldown = scaleEnemySkillCd(3.8);
          if (useAoe) {
            const leadX = this.clampCoord(player.x + player.vx * 0.55);
            const leadZ = this.clampCoord(player.z + player.vz * 0.55);
            this.vfx.spawnMageAoeZone(leadX, leadZ, 1.95, 1.1, e.id);
          } else {
            const leadT = Math.min(0.65, dist / 11.5);
            const tx = player.x + player.vx * leadT;
            const tz = player.z + player.vz * leadT;
            const ldx = tx - e.x;
            const ldz = tz - e.z;
            const lDist = Math.max(0.01, Math.hypot(ldx, ldz));
            this.vfx.spawnProjectile({
              x: e.x,
              y: 0.9,
              z: e.z,
              targetId: null,
              vx: (ldx / lDist) * 11.5,
              vz: (ldz / lDist) * 11.5,
              speed: 11.5,
              damage: Math.round(90 + e.level * 7),
              isPlayerAuto: false,
              splashRadius: 0,
              ownerTeam: 'red',
              kind: 'mage_snare',
              life: 1.1,
              color: 0xd85eff,
              size: 0.2,
            });
          }
          e.attackRecoil = 0.8;
        } else if (dist <= e.attackRange + 0.25 && e.attackCooldown <= 0) {
          e.attackCooldown = Math.max(0.32, 1 / Math.max(0.65, effAttackSpeed));
          e.attackRecoil = 0.65;
          this.vfx.spawnProjectile({
            x: e.x,
            y: 0.9,
            z: e.z,
            targetId: player.id,
            vx: 0,
            vz: 0,
            speed: 14,
            damage: triggerEnemyAutoAttack(e.attackDamage),
            isPlayerAuto: false,
            splashRadius: 0,
            ownerTeam: 'red',
            kind: 'auto',
            life: 1.4,
            color: 0xc97bff,
            size: 0.11,
          });
        }

        if (e.rootedTimer <= 0) {
          if (dist < 4.0) {
            e.x = this.clampCoord(e.x - nx * moveSpd * dt);
            e.z = this.clampCoord(e.z - nz * moveSpd * dt);
            isMoving = true;
          } else if (dist > Math.max(5.0, e.attackRange - 0.3)) {
            e.x = this.clampCoord(e.x + nx * moveSpd * dt);
            e.z = this.clampCoord(e.z + nz * moveSpd * dt);
            isMoving = true;
          }
        }
      } else if (e.archetype === 'adc') {
        e.strafeFlipTimer -= dt;
        if (e.strafeFlipTimer <= 0) {
          e.strafeSign *= -1;
          e.strafeFlipTimer = 1.1 + Math.random() * 1.0;
        }

        const engageRange = Math.max(4.8, e.attackRange);
        if (e.aiActionCooldown <= 0 && dist <= 8.5) {
          e.aiActionCooldown = scaleEnemySkillCd(4.6);
          const leadT = Math.min(0.4, dist / 15.5);
          const tx = player.x + player.vx * leadT;
          const tz = player.z + player.vz * leadT;
          const ldx = tx - e.x;
          const ldz = tz - e.z;
          const lDist = Math.max(0.01, Math.hypot(ldx, ldz));
          this.vfx.spawnProjectile({
            x: e.x,
            y: 0.9,
            z: e.z,
            targetId: null,
            vx: (ldx / lDist) * 15.5,
            vz: (ldz / lDist) * 15.5,
            speed: 15.5,
            damage: Math.round(Math.max(85, e.attackDamage * 1.35)),
            isPlayerAuto: false,
            splashRadius: 0,
            ownerTeam: 'red',
            kind: 'adc_pierce',
            life: 0.9,
            color: 0xff7b47,
            size: 0.18,
          });
          e.attackRecoil = 0.85;
        } else if (dist <= engageRange + 0.25 && e.attackCooldown <= 0) {
          e.attackCooldown = Math.max(0.22, 1 / Math.max(0.7, effAttackSpeed));
          e.attackRecoil = 0.8;
          this.vfx.spawnProjectile({
            x: e.x,
            y: 0.9,
            z: e.z,
            targetId: player.id,
            vx: 0,
            vz: 0,
            speed: 18,
            damage: triggerEnemyAutoAttack(e.attackDamage),
            isPlayerAuto: false,
            splashRadius: 0,
            ownerTeam: 'red',
            kind: 'auto',
            life: 1.5,
            color: 0xff6b57,
            size: 0.11,
          });
        }

        if (e.rootedTimer <= 0) {
          if (dist < 3.4) {
            e.x = this.clampCoord(e.x - nx * moveSpd * dt);
            e.z = this.clampCoord(e.z - nz * moveSpd * dt);
            isMoving = true;
          } else if (dist > engageRange - 0.65) {
            e.x = this.clampCoord(e.x + nx * moveSpd * dt);
            e.z = this.clampCoord(e.z + nz * moveSpd * dt);
            isMoving = true;
          } else {
            const px = -nz * e.strafeSign;
            const pz = nx * e.strafeSign;
            e.x = this.clampCoord(e.x + px * moveSpd * 0.75 * dt);
            e.z = this.clampCoord(e.z + pz * moveSpd * 0.75 * dt);
            isMoving = true;
          }
        }
      }

      e.mesh.position.set(e.x, 0, e.z);
      e.mesh.rotation.y = e.rotationY;
      animateUnitModel(e.mesh, timeSec, isMoving, e.attackRecoil, false, false, e.hitFlashTimer > 0);
    }
  }

  private executeTelegraphedCast(
    e: EnemyChampEntity,
    player: PlayerEntity,
    onDamagePlayer: (dmg: number, damageType?: 'physical' | 'magic') => void
  ): void {
    if (e.castKind === 'bruiser_dash') {
      e.dashTimer = 0.28;
      e.dashVelX = e.castDirX * 15.5;
      e.dashVelZ = e.castDirZ * 15.5;
    } else if (e.castKind === 'bruiser_hook') {
      const relX = player.x - e.x;
      const relZ = player.z - e.z;
      const along = relX * e.castDirX + relZ * e.castDirZ;
      const perp = Math.abs(relX * -e.castDirZ + relZ * e.castDirX);
      if (along > 0 && along <= 6.2 && perp <= 0.85) {
        player.x = this.clampCoord(e.x + e.castDirX * 1.45);
        player.z = this.clampCoord(e.z + e.castDirZ * 1.45);
        player.targetX = player.x;
        player.targetZ = player.z;
        player.hasMoveOrder = false;
        onDamagePlayer(Math.round(Math.max(110, e.attackDamage * 1.5)), 'physical');
        player.slowTimer = 1.2;
        player.slowFactor = 0.35;
        this.vfx.spawnBurst(player.x, 0.9, player.z, 0xff4757, 10, 4.5);
      }
    }
  }

  private clampCoord(v: number): number {
    return Math.max(-ARENA_HALF_SIZE, Math.min(ARENA_HALF_SIZE, v));
  }
}
