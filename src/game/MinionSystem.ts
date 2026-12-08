import * as THREE from 'three';
import { BLUE_TURRET_POS, RED_TURRET_POS } from './constants';
import { MinionEntity, PlayerEntity, SimUnit } from './entities';
import { animateUnitModel, createMinionModel } from './ModelFactory';
import { VfxManager } from './VfxManager';

export class MinionSystem {
  private scene: THREE.Scene;
  private vfx: VfxManager;
  public minions: MinionEntity[] = [];
  private spawnTimer = 2.0; // Spawn initial wave quickly (after 2s)
  private idCounter = 1;

  constructor(scene: THREE.Scene, vfx: VfxManager) {
    this.scene = scene;
    this.vfx = vfx;
  }

  public spawnInitialWave(): void {
    this.spawnWavePair();
    this.spawnTimer = 14.0;
  }

  public clearAll(): void {
    for (const m of this.minions) {
      this.scene.remove(m.mesh);
    }
    this.minions = [];
    this.spawnTimer = 2.0;
  }

  public notifyPlayerAttackedEnemyChamp(player: PlayerEntity): void {
    // Nearby red minions switch aggro to player briefly (authentic LoL minion aggro)
    for (const m of this.minions) {
      if (!m.alive || m.team !== 'red') continue;
      if (Math.hypot(m.x - player.x, m.z - player.z) <= 5.8) {
        m.aggroTargetId = player.id;
        m.aggroPriorityTimer = 2.2;
      }
    }
  }

  private spawnWavePair(): void {
    // Limit active minions to avoid clutter
    if (this.minions.length >= 24) return;
    this.spawnTeamWave('blue', BLUE_TURRET_POS.x + 2.4, BLUE_TURRET_POS.z - 2.4);
    this.spawnTeamWave('red', RED_TURRET_POS.x - 2.4, RED_TURRET_POS.z + 2.4);
  }

  private spawnTeamWave(team: 'blue' | 'red', baseX: number, baseZ: number): void {
    const dirX = team === 'blue' ? 1 : -1;
    const dirZ = team === 'blue' ? -1 : 1;

    for (let i = 0; i < 3; i++) {
      const spread = (i - 1) * 1.15;
      this.createMinion(
        team,
        'melee',
        baseX + dirX * 1.1 + spread * 0.7,
        baseZ + dirZ * 1.1 + spread * 0.7
      );
    }
    for (let i = 0; i < 3; i++) {
      const spread = (i - 1) * 1.15;
      this.createMinion(
        team,
        'caster',
        baseX - dirX * 0.8 + spread * 0.7,
        baseZ - dirZ * 0.8 + spread * 0.7
      );
    }
  }

  private createMinion(team: 'blue' | 'red', minionType: 'melee' | 'caster', x: number, z: number): void {
    const mesh = createMinionModel(team, minionType);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    const isMelee = minionType === 'melee';
    this.minions.push({
      id: `minion-${this.idCounter++}`,
      kind: 'minion',
      team,
      label: isMelee ? '근거리 미니언' : '원거리 미니언',
      minionType,
      x,
      z,
      vx: 0,
      vz: 0,
      rotationY: team === 'blue' ? Math.PI * 0.75 : -Math.PI * 0.25,
      radius: 0.36,
      hp: isMelee ? 430 : 280,
      maxHp: isMelee ? 430 : 280,
      armor: 0,
      mr: 0,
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
      baseSpeed: 2.35,
      attackRange: isMelee ? 1.1 : 3.6,
      attackDamage: isMelee ? 16 : 24,
      attackCooldown: 0,
      aggroTargetId: null,
      aggroPriorityTimer: 0,
    });
  }

  public update(
    dt: number,
    timeSec: number,
    enabled: boolean,
    allUnits: SimUnit[],
    onMinionDamageTarget: (target: SimUnit, dmg: number) => void
  ): void {
    if (enabled) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnWavePair();
        this.spawnTimer = 16.0;
      }
    }

    for (let i = this.minions.length - 1; i >= 0; i--) {
      const m = this.minions[i];
      if (!m.alive) {
        this.vfx.spawnBurst(m.x, 0.5, m.z, m.team === 'blue' ? 0x2b9df4 : 0xe84057, 7, 3.2);
        this.scene.remove(m.mesh);
        this.minions.splice(i, 1);
        continue;
      }

      m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);
      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      m.attackRecoil = Math.max(0, m.attackRecoil - dt * 5);
      m.slowTimer = Math.max(0, m.slowTimer - dt);
      m.rootedTimer = Math.max(0, m.rootedTimer - dt);
      m.stunTimer = Math.max(0, m.stunTimer - dt);
      m.shredTimer = Math.max(0, m.shredTimer - dt);
      m.aggroPriorityTimer = Math.max(0, m.aggroPriorityTimer - dt);

      if (m.silverStackTimer > 0) {
        m.silverStackTimer -= dt;
        if (m.silverStackTimer <= 0) m.silverStacks = 0;
      }

      if (m.stunTimer > 0) {
        animateUnitModel(m.mesh, timeSec, false, m.attackRecoil, false, false, m.hitFlashTimer > 0);
        continue;
      }

      // Target selection
      let target: SimUnit | null = null;
      if (m.aggroTargetId && m.aggroPriorityTimer > 0) {
        const candidate = allUnits.find((u) => u.id === m.aggroTargetId && u.alive);
        if (candidate && Math.hypot(candidate.x - m.x, candidate.z - m.z) <= 6.2) {
          target = candidate;
        }
      }

      if (!target) {
        let bestDist = 5.6;
        for (const u of allUnits) {
          if (!u.alive || u.team === m.team || u.team === 'neutral') continue;
          const d = Math.hypot(u.x - m.x, u.z - m.z);
          // Prefer enemy minions first unless champion is closer
          const score = d + (u.kind === 'player' || u.kind === 'enemy_champ' ? 1.2 : 0);
          if (score < bestDist) {
            bestDist = score;
            target = u;
          }
        }
      }

      let isMoving = false;
      if (target) {
        const dx = target.x - m.x;
        const dz = target.z - m.z;
        const dist = Math.hypot(dx, dz);
        m.rotationY = Math.atan2(dx, dz);

        if (dist <= m.attackRange + target.radius * 0.4) {
          if (m.attackCooldown <= 0) {
            m.attackCooldown = 1.15;
            m.attackRecoil = 0.8;
            if (m.minionType === 'caster') {
              this.vfx.spawnProjectile({
                x: m.x,
                y: 0.7,
                z: m.z,
                targetId: target.id,
                vx: 0,
                vz: 0,
                speed: 9.5,
                damage: m.attackDamage,
                isPlayerAuto: false,
                splashRadius: 0,
                ownerTeam: m.team === 'blue' ? 'blue' : 'red',
                kind: 'minion_orb',
                life: 1.5,
                color: m.team === 'blue' ? 0x67c3ff : 0xff7082,
                size: 0.09,
              });
            } else {
              onMinionDamageTarget(target, m.attackDamage);
            }
          }
        } else if (m.rootedTimer <= 0) {
          const spd = m.baseSpeed * (m.slowTimer > 0 ? 1 - m.slowFactor : 1) * dt;
          m.x += (dx / dist) * spd;
          m.z += (dz / dist) * spd;
          isMoving = true;
        }
      } else if (m.rootedTimer <= 0) {
        // March along diagonal midlane toward enemy turret
        const goalX = m.team === 'blue' ? RED_TURRET_POS.x : BLUE_TURRET_POS.x;
        const goalZ = m.team === 'blue' ? RED_TURRET_POS.z : BLUE_TURRET_POS.z;
        const dx = goalX - m.x;
        const dz = goalZ - m.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.5) {
          const spd = m.baseSpeed * (m.slowTimer > 0 ? 1 - m.slowFactor : 1) * dt;
          m.x += (dx / dist) * spd;
          m.z += (dz / dist) * spd;
          m.rotationY = Math.atan2(dx, dz);
          isMoving = true;
        } else {
          // Despawn reached-turret minion cleanly
          m.alive = false;
        }
      }

      m.mesh.position.set(m.x, 0, m.z);
      m.mesh.rotation.y = m.rotationY;
      animateUnitModel(m.mesh, timeSec, isMoving, m.attackRecoil, false, false, m.hitFlashTimer > 0);
    }
  }
}
