import * as THREE from 'three';
import { ChampionId, EnemyArchetype } from '../types/game';

function shadowize(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function createPlayerModel(
  championId: ChampionId,
  accentHex = '#0ac8b9',
  isMelee = false
): THREE.Group {
  const root = new THREE.Group();
  const accentColorNum = parseInt(accentHex.replace('#', ''), 16) || 0x0ac8b9;

  // Base team ring under feet
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.56, 24),
    new THREE.MeshBasicMaterial({ color: 0x0ac8b9, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.03;
  root.add(baseRing);

  const body = new THREE.Group();
  body.name = 'body';
  root.add(body);

  if (championId === 'jinx') {
    const legMat = new THREE.MeshStandardMaterial({ color: 0x222638, roughness: 0.6 });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), legMat);
    leftLeg.name = 'leftLeg';
    leftLeg.position.set(-0.14, 0.25, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), legMat);
    rightLeg.name = 'rightLeg';
    rightLeg.position.set(0.14, 0.25, 0);
    body.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b2640, roughness: 0.5 })
    );
    torso.position.y = 0.82;
    body.add(torso);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xf6d5c9, roughness: 0.5 })
    );
    head.position.y = 1.32;
    body.add(head);

    // Twin cyan braids
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1fc8ff, emissive: 0x064866, roughness: 0.4 });
    [-0.18, 0.18].forEach((hx) => {
      const braid = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.85, 6), hairMat);
      braid.position.set(hx, 1.05, -0.2);
      braid.rotation.x = -0.35;
      body.add(braid);
    });

    // Primary weapon: Minigun (Pow-Pow)
    const minigun = new THREE.Group();
    minigun.name = 'weapon';
    minigun.position.set(0.32, 0.85, 0.25);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 0.82, 8),
      new THREE.MeshStandardMaterial({ color: 0x768596, metalness: 0.75, roughness: 0.3 })
    );
    barrel.rotation.x = Math.PI / 2;
    minigun.add(barrel);
    body.add(minigun);

    // Secondary weapon: Rocket Launcher (Fishbones)
    const rocket = new THREE.Group();
    rocket.name = 'secondaryWeapon';
    rocket.position.set(0.35, 0.96, 0.25);
    const launcher = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.14, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: 0xeb4c89, metalness: 0.45, roughness: 0.4, emissive: 0x3a0c20 })
    );
    launcher.rotation.x = Math.PI / 2;
    rocket.add(launcher);
    rocket.visible = false;
    body.add(rocket);
  } else if (championId === 'kogmaw') {
    const voidMat = new THREE.MeshStandardMaterial({ color: 0x4b2f68, roughness: 0.55 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0xb76cff, emissive: 0x7e29d9, emissiveIntensity: 0.9 });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.22), voidMat);
    leftLeg.name = 'leftLeg';
    leftLeg.position.set(-0.22, 0.18, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.22), voidMat);
    rightLeg.name = 'rightLeg';
    rightLeg.position.set(0.22, 0.18, 0);
    body.add(leftLeg, rightLeg);

    const carapace = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), voidMat);
    carapace.scale.set(0.95, 0.9, 1.35);
    carapace.position.set(0, 0.58, -0.05);
    body.add(carapace);

    // Dorsal void spines
    for (let i = 0; i < 3; i++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 6), glowMat);
      spine.position.set(0, 0.96 - i * 0.07, -0.15 - i * 0.22);
      spine.rotation.x = -0.4;
      body.add(spine);
    }

    // Glowing maw
    const maw = new THREE.Group();
    maw.name = 'weapon';
    maw.position.set(0, 0.65, 0.45);
    const mouthRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 12), glowMat);
    maw.add(mouthRing);
    body.add(maw);

    // W Bio-Arcane Barrage aura
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xc26dff, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    aura.name = 'auraMesh';
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.06;
    aura.visible = false;
    root.add(aura);
  } else if (championId === 'vayne') {
    // Vayne
    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x1c2130, roughness: 0.7 });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), cloakMat);
    leftLeg.name = 'leftLeg';
    leftLeg.position.set(-0.14, 0.25, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), cloakMat);
    rightLeg.name = 'rightLeg';
    rightLeg.position.set(0.14, 0.25, 0);
    body.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0x26233a, roughness: 0.55 })
    );
    torso.position.y = 0.75;
    body.add(torso);

    // Dark red cape
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.75, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x6a1428, roughness: 0.7 })
    );
    cape.position.set(0, 0.78, -0.24);
    cape.rotation.x = 0.2;
    body.add(cape);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xe8d5cc, roughness: 0.5 })
    );
    head.position.y = 1.28;
    body.add(head);

    // Signature red night-hunter visor
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xff2b4e, emissive: 0xaa0022 })
    );
    visor.position.set(0, 1.3, 0.15);
    body.add(visor);

    // Wrist crossbow
    const crossbow = new THREE.Group();
    crossbow.name = 'weapon';
    crossbow.position.set(0.28, 0.88, 0.25);
    const stock = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xc8aa6e, metalness: 0.65, roughness: 0.3 })
    );
    const bowArc = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.06, 0.07),
      new THREE.MeshStandardMaterial({ color: 0x3be8b0, emissive: 0x0b6b53 })
    );
    bowArc.position.z = 0.18;
    crossbow.add(stock, bowArc);
    body.add(crossbow);

    // Tumble enhanced aura
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.54, 0.7, 24),
      new THREE.MeshBasicMaterial({ color: 0x3be8b0, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    aura.name = 'auraMesh';
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.06;
    aura.visible = false;
    root.add(aura);
  } else {
    // Stylized DB Champion Model (ranged or melee tinted with champion accent color)
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColorNum,
      emissive: accentColorNum,
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.35,
    });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), darkMat);
    leftLeg.name = 'leftLeg';
    leftLeg.position.set(-0.15, 0.25, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), darkMat);
    rightLeg.name = 'rightLeg';
    rightLeg.position.set(0.15, 0.25, 0);
    body.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(isMelee ? 0.32 : 0.25, 0.22, 0.68, 8),
      accentMat
    );
    torso.position.y = 0.84;
    body.add(torso);

    const shoulders = new THREE.Mesh(
      new THREE.BoxGeometry(isMelee ? 0.82 : 0.62, 0.18, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 })
    );
    shoulders.position.y = 1.12;
    body.add(shoulders);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xf1d5c4, roughness: 0.5 })
    );
    head.position.y = 1.35;
    body.add(head);

    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 6), accentMat);
    crest.position.set(0, 1.56, -0.04);
    body.add(crest);

    const weapon = new THREE.Group();
    weapon.name = 'weapon';
    if (isMelee) {
      weapon.position.set(0.38, 0.9, 0.22);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.14, 1.05),
        new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.8, roughness: 0.2 })
      );
      blade.position.z = 0.35;
      weapon.add(blade);
    } else {
      weapon.position.set(0.32, 0.88, 0.24);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.78, 8), accentMat);
      rail.rotation.x = Math.PI / 2;
      weapon.add(rail);
    }
    body.add(weapon);

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.54, 0.7, 24),
      new THREE.MeshBasicMaterial({
        color: accentColorNum,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    );
    aura.name = 'auraMesh';
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.06;
    aura.visible = false;
    root.add(aura);
  }

  shadowize(root);
  return root;
}

export function createDummyGhostModel(): THREE.Group {
  const ghost = createEnemyModel('dummy');
  ghost.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const mat = (mesh.material as THREE.Material).clone();
      mat.transparent = true;
      mat.opacity = 0.48;
      mat.depthWrite = false;
      if ('emissive' in mat && mat instanceof THREE.MeshStandardMaterial) {
        mat.emissive.setHex(0xf2c94c);
        mat.emissiveIntensity = 0.35;
      }
      mesh.material = mat;
    }
  });
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.72, 28),
    new THREE.MeshBasicMaterial({
      color: 0xf2c94c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.05;
  ghost.add(outerRing);
  ghost.visible = false;
  return ghost;
}

export function createEnemyModel(archetype: EnemyArchetype | 'dummy'): THREE.Group {
  const root = new THREE.Group();

  const ringColor = archetype === 'dummy' ? 0xf2c94c : 0xe84057;
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.58, 24),
    new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.03;
  root.add(baseRing);

  const body = new THREE.Group();
  body.name = 'body';
  root.add(body);

  if (archetype === 'dummy') {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 1.35, 8),
      new THREE.MeshStandardMaterial({ color: 0x8f6b36, roughness: 0.75 })
    );
    post.position.y = 0.68;
    const armor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.28, 0.75, 8),
      new THREE.MeshStandardMaterial({ color: 0xc8aa6e, metalness: 0.6, roughness: 0.35 })
    );
    armor.position.y = 0.92;
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.7, roughness: 0.3 })
    );
    helm.position.y = 1.48;
    body.add(post, armor, helm);
  } else if (archetype === 'bruiser') {
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x7b1e26, metalness: 0.45, roughness: 0.5 });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.24), armorMat);
    leftLeg.name = 'leftLeg';
    leftLeg.position.set(-0.2, 0.26, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.24), armorMat);
    rightLeg.name = 'rightLeg';
    rightLeg.position.set(0.2, 0.26, 0);
    body.add(leftLeg, rightLeg);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.48), armorMat);
    chest.position.y = 0.88;
    const pauldrons = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.26, 0.52),
      new THREE.MeshStandardMaterial({ color: 0x3b3f4a, metalness: 0.7, roughness: 0.35 })
    );
    pauldrons.position.y = 1.15;
    const helm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.75, roughness: 0.3 })
    );
    helm.position.y = 1.45;
    body.add(chest, pauldrons, helm);

    const axe = new THREE.Group();
    axe.name = 'weapon';
    axe.position.set(0.5, 0.9, 0.28);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6),
      new THREE.MeshStandardMaterial({ color: 0x4b3523 })
    );
    shaft.rotation.x = Math.PI / 3;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.45, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xd94352, metalness: 0.8, roughness: 0.25 })
    );
    blade.position.set(0, 0.3, 0.48);
    axe.add(shaft, blade);
    body.add(axe);
  } else if (archetype === 'mage') {
    const robe = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 1.15, 8),
      new THREE.MeshStandardMaterial({ color: 0x5d1f6e, roughness: 0.65 })
    );
    robe.position.y = 0.7;
    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: 0x3f124c, roughness: 0.7 })
    );
    hood.position.y = 1.38;
    body.add(robe, hood);

    const staff = new THREE.Group();
    staff.name = 'weapon';
    staff.position.set(0.36, 0.92, 0.22);
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.45, 6),
      new THREE.MeshStandardMaterial({ color: 0x9b7e48, metalness: 0.5 })
    );
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: 0xff5ef2, emissive: 0xb928d9, emissiveIntensity: 1.2 })
    );
    orb.position.y = 0.78;
    staff.add(rod, orb);
    body.add(staff);
  } else {
    // Enemy ADC
    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x8f2238, roughness: 0.6 });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.16), cloakMat);
    leftLeg.name = 'leftLeg';
    leftLeg.position.set(-0.14, 0.24, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.16), cloakMat);
    rightLeg.name = 'rightLeg';
    rightLeg.position.set(0.14, 0.24, 0);
    body.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.68, 8), cloakMat);
    torso.position.y = 0.82;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x2b2530, roughness: 0.5 })
    );
    head.position.y = 1.32;
    body.add(torso, head);

    const bow = new THREE.Group();
    bow.name = 'weapon';
    bow.position.set(0.3, 0.9, 0.3);
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.04, 6, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xff7052, emissive: 0x6b1808 })
    );
    arc.rotation.z = -Math.PI / 2;
    bow.add(arc);
    body.add(bow);
  }

  shadowize(root);
  return root;
}

export function createMinionModel(team: 'blue' | 'red', minionType: 'melee' | 'caster'): THREE.Group {
  const root = new THREE.Group();
  const teamColor = team === 'blue' ? 0x2b9df4 : 0xe84057;
  const trimColor = team === 'blue' ? 0x8ad8ff : 0xff94a3;

  const body = new THREE.Group();
  body.name = 'body';
  root.add(body);

  const cloak = new THREE.Mesh(
    new THREE.ConeGeometry(minionType === 'melee' ? 0.3 : 0.25, 0.72, 7),
    new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.65 })
  );
  cloak.position.y = 0.38;
  body.add(cloak);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x1d232f, roughness: 0.6 })
  );
  hood.position.y = 0.78;
  body.add(hood);

  if (minionType === 'melee') {
    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.07),
      new THREE.MeshStandardMaterial({ color: trimColor, metalness: 0.4 })
    );
    shield.position.set(-0.26, 0.45, 0.16);
    body.add(shield);
  } else {
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6),
      new THREE.MeshStandardMaterial({ color: 0xc8aa6e })
    );
    staff.position.set(0.24, 0.55, 0.12);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 6, 6),
      new THREE.MeshBasicMaterial({ color: trimColor })
    );
    orb.position.set(0.24, 0.98, 0.12);
    body.add(staff, orb);
  }

  shadowize(root);
  return root;
}

export function animateUnitModel(
  group: THREE.Group,
  timeSec: number,
  isMoving: boolean,
  attackRecoil: number,
  specialActive: boolean,
  jinxRocketMode = false,
  hitFlash = false
): void {
  const body = group.getObjectByName('body');
  if (body) {
    const leftLeg = body.getObjectByName('leftLeg');
    const rightLeg = body.getObjectByName('rightLeg');
    if (leftLeg && rightLeg) {
      if (isMoving) {
        const swing = Math.sin(timeSec * 16) * 0.55;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
      } else {
        leftLeg.rotation.x *= 0.8;
        rightLeg.rotation.x *= 0.8;
      }
    }

    // Subtle bob + recoil kickback
    body.position.y = isMoving ? Math.abs(Math.sin(timeSec * 16)) * 0.06 : Math.sin(timeSec * 2.5) * 0.02;
    body.rotation.x = -attackRecoil * 0.25;

    const weapon = body.getObjectByName('weapon');
    const secondary = body.getObjectByName('secondaryWeapon');
    if (weapon && secondary) {
      weapon.visible = !jinxRocketMode;
      secondary.visible = jinxRocketMode;
    }
    if (weapon) {
      weapon.position.z = 0.25 - attackRecoil * 0.16;
    }
    if (secondary) {
      secondary.position.z = 0.25 - attackRecoil * 0.2;
    }
  }

  const aura = group.getObjectByName('auraMesh');
  if (aura) {
    aura.visible = specialActive;
    if (specialActive) {
      aura.rotation.z = timeSec * 2.5;
    }
  }

  // Hit flash tint
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && mesh.material && 'emissive' in mesh.material) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat.userData.origEmissive) {
        mat.userData.origEmissive = mat.emissive.getHex();
      }
      if (hitFlash) {
        mat.emissive.setHex(0x662222);
      } else {
        mat.emissive.setHex(mat.userData.origEmissive);
      }
    }
  });
}
