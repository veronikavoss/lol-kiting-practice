import * as THREE from 'three';

interface ClickMarker {
  group: THREE.Group;
  life: number;
  maxLife: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface ProjectileVfx {
  id: string;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  targetId: string | null; // null = skillshot linear
  vx: number;
  vz: number;
  speed: number;
  damage: number;
  isPlayerAuto: boolean;
  splashRadius: number;
  ownerTeam: 'blue' | 'red';
  kind:
    | 'auto'
    | 'rocket'
    | 'runaan_bolt'
    | 'jinx_w'
    | 'jinx_r'
    | 'kog_q'
    | 'kog_e'
    | 'vayne_e'
    | 'generic_w'
    | 'mage_snare'
    | 'adc_pierce'
    | 'minion_orb';
  life: number;
  hitIds: Set<string>;
}

export interface TelegraphZone {
  id: string;
  kind: 'mage_aoe' | 'bruiser_line' | 'kog_ooze' | 'jinx_trap' | 'kog_r';
  mesh: THREE.Group;
  fillMesh?: THREE.Mesh;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  radius: number;
  length: number;
  width: number;
  timer: number;
  duration: number;
  armed: boolean;
  triggered: boolean;
  ownerId: string;
}

export class VfxManager {
  private scene: THREE.Scene;
  private clickMarkers: ClickMarker[] = [];
  private particles: BurstParticle[] = [];
  public projectiles: ProjectileVfx[] = [];
  public zones: TelegraphZone[] = [];

  private rangeRing: THREE.Mesh;
  private rangeMat: THREE.MeshBasicMaterial;
  private cursorRing: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Player attack range indicator ring
    this.rangeMat = new THREE.MeshBasicMaterial({
      color: 0x0ac8b9,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.38,
    });
    this.rangeRing = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 64), this.rangeMat);
    this.rangeRing.rotation.x = -Math.PI / 2;
    this.rangeRing.position.y = 0.04;
    this.scene.add(this.rangeRing);

    // Attack-move cursor radius helper ring
    this.cursorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.34, 24),
      new THREE.MeshBasicMaterial({
        color: 0xff4b5c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      })
    );
    this.cursorRing.rotation.x = -Math.PI / 2;
    this.cursorRing.position.y = 0.05;
    this.cursorRing.visible = false;
    this.scene.add(this.cursorRing);
  }

  public updateRangeRing(
    px: number,
    pz: number,
    rangeWorld: number,
    visible: boolean,
    isAttackMoveAiming: boolean
  ): void {
    this.rangeRing.visible = visible;
    if (!visible) return;
    this.rangeRing.position.set(px, 0.045, pz);
    this.rangeRing.scale.set(rangeWorld, rangeWorld, 1);
    if (isAttackMoveAiming) {
      this.rangeMat.color.setHex(0xff5263);
      this.rangeMat.opacity = 0.68;
    } else {
      this.rangeMat.color.setHex(0x0ac8b9);
      this.rangeMat.opacity = 0.32;
    }
  }

  public updateCursorRing(x: number, z: number, visible: boolean): void {
    this.cursorRing.visible = visible;
    if (visible) {
      this.cursorRing.position.set(x, 0.055, z);
    }
  }

  public spawnClickMarker(x: number, z: number, isAttack: boolean): void {
    const group = new THREE.Group();
    group.position.set(x, 0.06, z);
    const color = isAttack ? 0xff4655 : 0x2ecc71;
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    });

    // 4 converging chevron arrows (LoL style)
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), mat);
      const angle = (i * Math.PI) / 2;
      const dist = 0.34;
      cone.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
      cone.rotation.z = Math.PI / 2;
      cone.rotation.y = -angle;
      group.add(cone);
    }

    const centerDot = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.11, 16), mat);
    centerDot.rotation.x = -Math.PI / 2;
    group.add(centerDot);

    this.scene.add(group);
    this.clickMarkers.push({ group, life: 0.42, maxLife: 0.42 });
  }

  public spawnBurst(x: number, y: number, z: number, color: number, count = 8, speed = 4.2): void {
    const geo = new THREE.SphereGeometry(0.08, 6, 6);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 1.5 + Math.random() * 3.0,
        vz: Math.sin(angle) * spd,
        life: 0.36,
        maxLife: 0.36,
      });
    }
  }

  public spawnFlashLine(sx: number, sz: number, tx: number, tz: number): void {
    this.spawnBurst(sx, 0.8, sz, 0xf2c94c, 12, 5.2);
    this.spawnBurst(tx, 0.8, tz, 0xfff3b0, 14, 5.8);
  }

  public spawnProjectile(config: Omit<ProjectileVfx, 'id' | 'mesh' | 'hitIds'> & { color: number; size: number }): void {
    const geo =
      config.kind === 'rocket'
        ? new THREE.ConeGeometry(config.size, config.size * 2.4, 8)
        : new THREE.SphereGeometry(config.size, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: config.color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(config.x, config.y, config.z);
    if (config.kind === 'rocket') {
      mesh.rotation.x = Math.PI / 2;
    }
    this.scene.add(mesh);
    this.projectiles.push({
      ...config,
      id: `${Date.now()}-${Math.random()}`,
      mesh,
      hitIds: new Set<string>(),
    });
  }

  public spawnMageAoeZone(x: number, z: number, radius: number, duration: number, ownerId: string): void {
    const group = new THREE.Group();
    group.position.set(x, 0.05, z);

    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.09, radius, 36),
      new THREE.MeshBasicMaterial({ color: 0xff3b5c, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    outer.rotation.x = -Math.PI / 2;

    const bg = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 36),
      new THREE.MeshBasicMaterial({ color: 0xff2b4e, side: THREE.DoubleSide, transparent: true, opacity: 0.16 })
    );
    bg.rotation.x = -Math.PI / 2;

    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 36),
      new THREE.MeshBasicMaterial({ color: 0xff496e, side: THREE.DoubleSide, transparent: true, opacity: 0.36 })
    );
    fill.rotation.x = -Math.PI / 2;
    fill.scale.set(0.01, 0.01, 1);

    group.add(bg, fill, outer);
    this.scene.add(group);

    this.zones.push({
      id: `${Date.now()}-${Math.random()}`,
      kind: 'mage_aoe',
      mesh: group,
      fillMesh: fill,
      x,
      z,
      dirX: 0,
      dirZ: 0,
      radius,
      length: 0,
      width: 0,
      timer: 0,
      duration,
      armed: false,
      triggered: false,
      ownerId,
    });
  }

  public spawnKogRZone(x: number, z: number, radius: number, duration: number): void {
    const group = new THREE.Group();
    group.position.set(x, 0.06, z);

    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.1, radius, 36),
      new THREE.MeshBasicMaterial({ color: 0xb76cff, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    outer.rotation.x = -Math.PI / 2;

    const bg = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 36),
      new THREE.MeshBasicMaterial({ color: 0x8cff4f, side: THREE.DoubleSide, transparent: true, opacity: 0.16 })
    );
    bg.rotation.x = -Math.PI / 2;

    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 36),
      new THREE.MeshBasicMaterial({ color: 0xb76cff, side: THREE.DoubleSide, transparent: true, opacity: 0.38 })
    );
    fill.rotation.x = -Math.PI / 2;
    fill.scale.set(0.01, 0.01, 1);

    group.add(bg, fill, outer);
    this.scene.add(group);

    this.zones.push({
      id: `${Date.now()}-${Math.random()}`,
      kind: 'kog_r',
      mesh: group,
      fillMesh: fill,
      x,
      z,
      dirX: 0,
      dirZ: 0,
      radius,
      length: 0,
      width: 0,
      timer: 0,
      duration,
      armed: false,
      triggered: false,
      ownerId: 'player',
    });
  }

  public spawnBruiserLineTelegraph(
    x: number,
    z: number,
    dirX: number,
    dirZ: number,
    length: number,
    width: number,
    duration: number,
    ownerId: string
  ): void {
    const group = new THREE.Group();
    const angle = Math.atan2(dirX, dirZ);
    group.position.set(x, 0.05, z);
    group.rotation.y = angle;

    const box = new THREE.Mesh(
      new THREE.PlaneGeometry(width, length),
      new THREE.MeshBasicMaterial({ color: 0xff384c, side: THREE.DoubleSide, transparent: true, opacity: 0.25 })
    );
    box.rotation.x = -Math.PI / 2;
    box.position.z = length / 2;

    const border = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 0.08, length + 0.08),
      new THREE.MeshBasicMaterial({
        color: 0xff5a68,
        side: THREE.DoubleSide,
        wireframe: true,
        transparent: true,
        opacity: 0.7,
      })
    );
    border.rotation.x = -Math.PI / 2;
    border.position.z = length / 2;

    group.add(box, border);
    this.scene.add(group);

    this.zones.push({
      id: `${Date.now()}-${Math.random()}`,
      kind: 'bruiser_line',
      mesh: group,
      x,
      z,
      dirX,
      dirZ,
      radius: width / 2,
      length,
      width,
      timer: 0,
      duration,
      armed: false,
      triggered: false,
      ownerId,
    });
  }

  public spawnKogOozeZone(x: number, z: number, dirX: number, dirZ: number): void {
    const group = new THREE.Group();
    const length = 6.5;
    const width = 1.65;
    const angle = Math.atan2(dirX, dirZ);
    group.position.set(x + dirX * (length * 0.45), 0.045, z + dirZ * (length * 0.45));
    group.rotation.y = angle;

    const ooze = new THREE.Mesh(
      new THREE.PlaneGeometry(width, length),
      new THREE.MeshBasicMaterial({ color: 0xa23fff, side: THREE.DoubleSide, transparent: true, opacity: 0.34 })
    );
    ooze.rotation.x = -Math.PI / 2;
    group.add(ooze);
    this.scene.add(group);

    this.zones.push({
      id: `${Date.now()}-${Math.random()}`,
      kind: 'kog_ooze',
      mesh: group,
      x: group.position.x,
      z: group.position.z,
      dirX,
      dirZ,
      radius: width / 2,
      length,
      width,
      timer: 0,
      duration: 3.5,
      armed: true,
      triggered: false,
      ownerId: 'player',
    });
  }

  public spawnJinxTrap(x: number, z: number): void {
    const group = new THREE.Group();
    group.position.set(x, 0.06, z);

    const chomper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.25, 8),
      new THREE.MeshStandardMaterial({ color: 0xff3f8e, emissive: 0x450b24 })
    );
    chomper.position.y = 0.12;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.85, 20),
      new THREE.MeshBasicMaterial({ color: 0xff4fa3, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    ring.rotation.x = -Math.PI / 2;
    group.add(chomper, ring);
    this.scene.add(group);

    this.zones.push({
      id: `${Date.now()}-${Math.random()}`,
      kind: 'jinx_trap',
      mesh: group,
      x,
      z,
      dirX: 0,
      dirZ: 0,
      radius: 0.85,
      length: 0,
      width: 0,
      timer: 0,
      duration: 4.5,
      armed: false,
      triggered: false,
      ownerId: 'player',
    });
  }

  public updateEffects(dt: number): void {
    // Click arrows
    for (let i = this.clickMarkers.length - 1; i >= 0; i--) {
      const m = this.clickMarkers[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.disposeObject(m.group);
        this.clickMarkers.splice(i, 1);
      } else {
        const progress = 1 - m.life / m.maxLife;
        const s = 1.15 - progress * 0.55;
        m.group.scale.set(s, s, s);
        m.group.children.forEach((c) => {
          const mat = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity = 1 - progress;
        });
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      } else {
        p.vy -= 9.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = p.life / p.maxLife;
      }
    }
  }

  public removeProjectileAt(index: number): void {
    const p = this.projectiles[index];
    if (!p) return;
    this.scene.remove(p.mesh);
    p.mesh.geometry.dispose();
    (p.mesh.material as THREE.Material).dispose();
    this.projectiles.splice(index, 1);
  }

  public removeZoneAt(index: number): void {
    const z = this.zones[index];
    if (!z) return;
    this.disposeObject(z.mesh);
    this.zones.splice(index, 1);
  }

  public clearAllCombatVfx(): void {
    while (this.projectiles.length > 0) this.removeProjectileAt(0);
    while (this.zones.length > 0) this.removeZoneAt(0);
    while (this.particles.length > 0) {
      const p = this.particles.pop()!;
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
  }

  private disposeObject(obj: THREE.Object3D): void {
    this.scene.remove(obj);
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  }
}
