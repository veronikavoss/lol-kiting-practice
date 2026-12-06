import * as THREE from 'three';
import { ARENA_HALF_SIZE, BLUE_TURRET_POS, RED_TURRET_POS } from './constants';

function createStoneLaneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252d36';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tile grid
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const shade = 34 + ((x * 7 + y * 13) % 14);
      ctx.fillStyle = `rgb(${shade}, ${shade + 7}, ${shade + 14})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.strokeStyle = 'rgba(200, 170, 110, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  // Center lane runic stripe accents
  ctx.strokeStyle = 'rgba(10, 200, 185, 0.09)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 488, 488);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrassTerrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#12201b';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    const g = 28 + (i % 22);
    ctx.fillStyle = `rgba(${16 + (i % 10)}, ${g + 12}, ${22 + (i % 10)}, 0.45)`;
    ctx.fillRect(x, y, 6, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTurret(team: 'blue' | 'red', x: number, z: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const primary = team === 'blue' ? 0x1b75d0 : 0xd03248;
  const emissive = team === 'blue' ? 0x0ac8b9 : 0xff3b58;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.45, 0.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x2c3440, roughness: 0.75, metalness: 0.3 })
  );
  base.position.y = 0.3;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.9, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b4554, roughness: 0.6, metalness: 0.35 })
  );
  pillar.position.y = 1.65;
  pillar.castShadow = true;
  group.add(pillar);

  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.09, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xc8aa6e, roughness: 0.35, metalness: 0.75 })
  );
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 2.4;
  group.add(trim);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: primary,
      emissive,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.2,
    })
  );
  crystal.position.y = 3.25;
  crystal.name = 'turretCrystal';
  crystal.castShadow = true;
  group.add(crystal);

  return group;
}

function createBush(x: number, z: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x1f5f3b,
    roughness: 0.85,
    transparent: true,
    opacity: 0.88,
  });

  const offsets = [
    [-0.55, 0.35, -0.35, 0.58],
    [0.1, 0.42, -0.1, 0.68],
    [0.65, 0.32, 0.3, 0.54],
    [-0.15, 0.32, 0.48, 0.52],
  ];

  offsets.forEach(([ox, oy, oz, r]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
    puff.position.set(ox, oy, oz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    group.add(puff);
  });
  return group;
}

export interface BuiltArena {
  group: THREE.Group;
  crystals: THREE.Object3D[];
}

export function buildMidlaneArena(scene: THREE.Scene): BuiltArena {
  const group = new THREE.Group();
  const crystals: THREE.Object3D[] = [];

  // Lighting & Atmosphere
  scene.background = new THREE.Color(0x060b12);
  scene.fog = new THREE.FogExp2(0x060b12, 0.011);

  const hemi = new THREE.HemisphereLight(0x88b8ff, 0x18221c, 0.95);
  group.add(hemi);

  const dirLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
  dirLight.position.set(-14, 28, 18);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 75;
  const d = 24;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0008;
  group.add(dirLight);

  // Outer grass terrain
  const grassTex = createGrassTerrainTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95, metalness: 0.04 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);

  // River strip crossing perpendicular to midlane (from top-left (-x,-z) to bottom-right (+x,+z))
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 6.2),
    new THREE.MeshStandardMaterial({
      color: 0x0b394d,
      emissive: 0x041a26,
      roughness: 0.25,
      metalness: 0.45,
      transparent: true,
      opacity: 0.85,
    })
  );
  river.rotation.x = -Math.PI / 2;
  river.rotation.z = -Math.PI / 4; // perpendicular to diagonal x + z = 0
  river.position.y = 0.005;
  river.receiveShadow = true;
  group.add(river);

  // Midlane stone road from (-20, 20) to (20, -20)
  const stoneTex = createStoneLaneTexture();
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 56),
    new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.78, metalness: 0.14 })
  );
  road.rotation.x = -Math.PI / 2;
  road.rotation.z = -Math.PI / 4;
  road.position.y = 0.018;
  road.receiveShadow = true;
  group.add(road);

  // Raised golden-bronze lane border curbs
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x625134,
    roughness: 0.55,
    metalness: 0.45,
  });
  [-4.45, 4.45].forEach((offset) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 54), curbMat);
    const angle = Math.PI / 4;
    curb.position.set(offset * Math.cos(angle), 0.08, offset * Math.sin(angle));
    curb.rotation.y = -Math.PI / 4;
    curb.receiveShadow = true;
    curb.castShadow = true;
    group.add(curb);
  });

  // Subtle playable arena boundary glow rectangle
  const borderGeo = new THREE.EdgesGeometry(
    new THREE.BoxGeometry(ARENA_HALF_SIZE * 2, 0.08, ARENA_HALF_SIZE * 2)
  );
  const borderLines = new THREE.LineSegments(
    borderGeo,
    new THREE.LineBasicMaterial({ color: 0xc8aa6e, transparent: true, opacity: 0.28 })
  );
  borderLines.position.y = 0.04;
  group.add(borderLines);

  // River side bushes (classic midlane brush spots)
  group.add(createBush(-5.8, -5.8));
  group.add(createBush(5.8, 5.8));

  // Decorative perimeter cliff rocks along arena edges
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.9 });
  const rockCoords = [
    [-19.5, -18], [-19.8, -9], [-19.5, 0], [-19.5, 9],
    [19.5, -9], [19.5, 0], [19.8, 9], [19.5, 18],
    [-9, -19.5], [0, -19.8], [9, -19.5],
    [-9, 19.5], [0, 19.8], [9, 19.5],
  ];
  rockCoords.forEach(([rx, rz], idx) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + (idx % 3) * 0.45, 0), rockMat);
    rock.position.set(rx, 0.7, rz);
    rock.rotation.set(idx * 0.4, idx * 0.9, 0);
    rock.scale.y = 1.4;
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  });

  // Turrets
  const blueTurret = createTurret('blue', BLUE_TURRET_POS.x, BLUE_TURRET_POS.z);
  const redTurret = createTurret('red', RED_TURRET_POS.x, RED_TURRET_POS.z);
  group.add(blueTurret, redTurret);

  const bc = blueTurret.getObjectByName('turretCrystal');
  const rc = redTurret.getObjectByName('turretCrystal');
  if (bc) crystals.push(bc);
  if (rc) crystals.push(rc);

  scene.add(group);
  return { group, crystals };
}
