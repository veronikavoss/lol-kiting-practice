import {
  BootsId,
  BootsSpec,
  ChampionSpec,
  CombatRuneId,
  GameSettings,
  ItemId,
  ItemSpec,
  KeyBindings,
  KeystoneRuneId,
  LegendRuneId,
  RuneConfig,
  SecondaryRuneId,
  ShardRow1Id,
  ShardRow2Id,
  ShardRow3Id,
} from '../types/game';

/** 1 Three.js world unit = 100 LoL units */
export const LOL_SCALE = 0.01;

/** Arena half-extent in Three.js units (-18..18 => 3600x3600 LoL units) */
export const ARENA_HALF_SIZE = 18;

/** Turret positions (diagonal midlane) */
export const BLUE_TURRET_POS = { x: -13.5, z: 13.5 };
export const RED_TURRET_POS = { x: 13.5, z: -13.5 };

export const SUMMONER_SPELLS = {
  D: {
    id: 'D' as const,
    name: '유체화',
    shortDesc: '8초간 이동 속도 +40% 증가 및 유닛 충돌 무시',
    cooldown: 25,
    manaCost: 0,
  },
  F: {
    id: 'F' as const,
    name: '점멸',
    shortDesc: '커서 방향으로 400 거리 즉시 순간이동',
    cooldown: 35,
    manaCost: 0,
  },
};

export const CHAMPION_SPECS: Record<string, ChampionSpec> = {
  jinx: {
    id: 'jinx',
    ddragonKey: 'Jinx',
    isSignature: true,
    attackType: 'RANGED',
    roles: ['MARKSMAN'],
    name: '징크스',
    title: '난폭한 포수',
    roleTag: '전용 스킬셋 · 무기 전환 · 광역 스플래시 · 처치 가속',
    accentColor: '#ff4fa3',
    baseRange: 525,
    windupPercent: 0.169,
    baseAS: 0.625,
    asRatio: 0.625,
    asPerLevel: 1.4,
    baseMS: 325,
    ad: 59,
    adPerLevel: 3.25,
    projSpeed: 2200,
    maxHp: 630,
    hpPerLevel: 105,
    maxMp: 260,
    mpPerLevel: 50,
    armor: 26,
    armorPerLevel: 4.7,
    mr: 30,
    mrPerLevel: 1.3,
    passiveName: '신난다!',
    passiveDesc: '적 챔피언 처치 시 5초간 이동 속도 +70%, 공격 속도 +35% 급증',
    skills: {
      Q: {
        id: 'Q',
        name: '휘릭휘릭!',
        shortDesc: '미니건(공속 3스택) / 생선대가리 로켓(+200 사거리, 1.15x 광역 폭발) 전환',
        cooldown: 0.3,
        manaCost: 0,
        isToggle: true,
      },
      W: {
        id: 'W',
        name: '빠직!',
        shortDesc: '0.35초 조준 후 장거리 전기 충격파 발사 (140 피해 + 2초 둔화)',
        cooldown: 5,
        manaCost: 50,
      },
      E: {
        id: 'E',
        name: '와작와작 뻥!',
        shortDesc: '커서 위치에 3개의 덫 설치 (0.5초 후 활성화, 적 챔피언 1.4초 속박)',
        cooldown: 9,
        manaCost: 70,
      },
      R: {
        id: 'R',
        name: '초강력 초토화 로켓!',
        shortDesc: '커서 방향으로 초대형 로켓 발사 (적중 시 320 + 잃은 체력 25% 광역 폭발)',
        cooldown: 24,
        manaCost: 100,
      },
    },
  },
  kogmaw: {
    id: 'kogmaw',
    ddragonKey: 'KogMaw',
    isSignature: true,
    attackType: 'RANGED',
    roles: ['MARKSMAN', 'MAGE'],
    name: '코그모',
    title: '공허의 포식자',
    roleTag: '전용 스킬셋 · 초장거리 포격 · 살아있는 곡사포',
    accentColor: '#b76cff',
    baseRange: 500,
    windupPercent: 0.166,
    baseAS: 0.665,
    asRatio: 0.665,
    asPerLevel: 2.65,
    baseMS: 330,
    ad: 61,
    adPerLevel: 3.1,
    projSpeed: 2000,
    maxHp: 635,
    hpPerLevel: 99,
    maxMp: 325,
    mpPerLevel: 40,
    armor: 24,
    armorPerLevel: 4.45,
    mr: 30,
    mrPerLevel: 1.3,
    passiveName: '공허의 산성',
    passiveDesc: '높은 기본 공속과 짧은 선딜(16.6%)로 초고속 카이팅에 특화',
    skills: {
      Q: {
        id: 'Q',
        name: '부식성 침',
        shortDesc: '직선 산성 탄환 발사 (4초간 대상 방어력 25% 약화 추가 피해)',
        cooldown: 6,
        manaCost: 40,
      },
      W: {
        id: 'W',
        name: '생체마법 폭격',
        shortDesc: '8초간 사거리 +210(710) 증가 및 적중 시 대상 최대 체력의 6% 추가 마법 피해',
        cooldown: 11,
        manaCost: 40,
      },
      E: {
        id: 'E',
        name: '공허의 분비물',
        shortDesc: '커서 방향으로 3.5초간 40% 둔화 공허 장판 생성',
        cooldown: 8,
        manaCost: 60,
      },
      R: {
        id: 'R',
        name: '살아있는 곡사포',
        shortDesc: '사거리 1500 원거리 포격 (180 피해, HP 40% 이하 적 2배 피해, 연속 시전 시 마나 증가)',
        cooldown: 1.2,
        manaCost: 40,
      },
    },
  },
  vayne: {
    id: 'vayne',
    ddragonKey: 'Vayne',
    isSignature: true,
    attackType: 'RANGED',
    roles: ['MARKSMAN', 'ASSASSIN'],
    name: '베인',
    title: '어둠 사냥꾼',
    roleTag: '전용 스킬셋 · 구르기 평캔 · 은화살 3타 폭발',
    accentColor: '#3be8b0',
    baseRange: 550,
    windupPercent: 0.175,
    baseAS: 0.658,
    asRatio: 0.658,
    asPerLevel: 3.3,
    baseMS: 330,
    ad: 60,
    adPerLevel: 2.35,
    projSpeed: 2300,
    maxHp: 550,
    hpPerLevel: 103,
    maxMp: 232,
    mpPerLevel: 35,
    armor: 23,
    armorPerLevel: 4.6,
    mr: 30,
    mrPerLevel: 1.3,
    passiveName: '어둠 사냥꾼',
    passiveDesc: '기동성과 단일 대상 폭딜에 특화된 정통 원딜',
    skills: {
      Q: {
        id: 'Q',
        name: '구르기',
        shortDesc: '커서 방향 짧은 구르기 + 평타 쿨다운 즉시 초기화 + 다음 평타 1.5배 피해',
        cooldown: 2.6,
        manaCost: 30,
      },
      W: {
        id: 'W',
        name: '은화살',
        shortDesc: '패시브: 같은 대상 3연속 공격 시 최대 체력의 12% 고정 피해 폭발',
        cooldown: 0,
        manaCost: 0,
        isPassive: true,
      },
      E: {
        id: 'E',
        name: '선고',
        shortDesc: '적 챔피언에게 대형 볼트 발사 (400 거리 밀쳐내기 + 0.5초 기절)',
        cooldown: 8,
        manaCost: 80,
      },
      R: {
        id: 'R',
        name: '결전의 시간',
        shortDesc: '8초간 공격력 +45 증가 및 Q 구르기 시 1초간 은신(이속 +30%)',
        cooldown: 26,
        manaCost: 80,
      },
    },
  },
};

export const GENERIC_CHAMPION_SKILLS = {
  Q: {
    id: 'Q' as const,
    name: '집중 사격',
    shortDesc: '4초간 공격 속도 +25% 증가 및 평타 강화 (+15% 피해)',
    cooldown: 6,
    manaCost: 35,
  },
  W: {
    id: 'W' as const,
    name: '견제 탄환',
    shortDesc: '커서 방향으로 관통 스킬샷 발사 (120 + 0.6 AD 물리 피해 + 1.5초 35% 둔화)',
    cooldown: 7,
    manaCost: 50,
  },
  E: {
    id: 'E' as const,
    name: '전술 회피',
    shortDesc: '커서 방향으로 짧은 대시 + 평타 쿨다운 즉시 초기화',
    cooldown: 6.5,
    manaCost: 40,
  },
  R: {
    id: 'R' as const,
    name: '한계 돌파',
    shortDesc: '7초간 공격력 +30, 공격 속도 +35%, 이동 속도 +15% 증폭',
    cooldown: 28,
    manaCost: 90,
  },
};

export const DEFAULT_KEYBINDS: KeyBindings = {
  attackMove: 'KeyA',
  attackMoveClick: 'KeyX',
  stop: 'KeyS',
  targetChampionsOnly: 'Backquote',
  skillQ: 'KeyQ',
  skillW: 'KeyW',
  skillE: 'KeyE',
  skillR: 'KeyR',
  spellD: 'KeyD',
  spellF: 'KeyF',
  toggleCameraLock: 'KeyY',
  centerCamera: 'Space',
  spawnDummy: 'KeyT',
};

export const MAX_DUMMIES = 5;

export const createDefaultEnemySlot = (
  enabled = false,
  championId = 'Darius',
  archetype: 'bruiser' | 'mage' | 'adc' = 'bruiser',
  level = 18
) => ({
  enabled,
  championId,
  archetype,
  level,
  equippedBoots: enabled ? 'mercs' : null,
  equippedItems: [] as ItemId[],
  runes: {
    primaryTreeId: 8000,
    primaryRunes: [8005, 9111, 9104, 8299] as [number, number, number, number],
    secondaryTreeId: 8100,
    secondaryRunes: [8139, 8135] as [number, number],
    shards: ['as', 'ad', 'hp_scale'] as ['as', 'ad', 'hp_scale'],
    keystone: 'pta' as const,
    legend: 'alacrity' as const,
    combat: 'last_stand' as const,
    secondary: ['taste_of_blood'] as ['taste_of_blood'],
  },
});

export const DEFAULT_SETTINGS: GameSettings = {
  attackSpeed: 2.5,
  moveSpeed: 360,
  rangeBonus: 0,
  championId: 'jinx',
  playerLevel: 18,
  useManualStatOverride: false,
  mode: 'sandbox',
  spawnBruiser: false,
  spawnMage: false,
  spawnAdc: false,
  spawnDummy: false,
  dummyFleeOnHit: false,
  enemyConfig: createDefaultEnemySlot(true, 'Darius', 'bruiser', 18),
  enemySlots: [
    createDefaultEnemySlot(true, 'Darius', 'bruiser', 18),
    createDefaultEnemySlot(false, 'Syndra', 'mage', 18),
    createDefaultEnemySlot(false, 'Caitlyn', 'adc', 18),
    createDefaultEnemySlot(false, 'Irelia', 'bruiser', 18),
    createDefaultEnemySlot(false, 'Thresh', 'bruiser', 18),
  ],
  minionWaveEnabled: true,
  godMode: false,
  showRhythmBar: true,
  alwaysShowRange: true,
  attackMoveOnCursor: true,
  edgePanEnabled: false,
  targetChampOnlyMode: 'toggle',
  volume: 0.45,
  muted: false,
  equippedBoots: 'berserkers',
  equippedItems: ['kraken', 'runaan', 'ie'],
  autoAttackEnabled: true,
  runes: {
    primaryTreeId: 8000,
    primaryRunes: [8008, 9111, 9104, 8014],
    secondaryTreeId: 8200,
    secondaryRunes: [8275, 8236],
    shards: ['as', 'ad', 'hp_scale'],
    keystone: 'lethal_tempo',
    legend: 'alacrity',
    combat: 'coup_de_grace',
    secondary: ['nimbus_cloak', 'gathering_storm'],
  },
};

export const BOOTS_CATALOG: Record<string, BootsSpec> = {
  berserkers: {
    id: 'berserkers',
    name: '광전사의 군화',
    shortName: '광전사',
    color: '#f2c94c',
    asPct: 30,
    msFlat: 45,
    lifestealPct: 0,
    tenacityPct: 0,
    slowResistPct: 0,
    magicReducePct: 0,
    gold: 1100,
    desc: '이동 속도 +45, 공격 속도 +30%',
  },
  swiftness: {
    id: 'swiftness',
    name: '신속의 장화',
    shortName: '신속신',
    color: '#52e5ff',
    asPct: 0,
    msFlat: 55,
    lifestealPct: 0,
    tenacityPct: 0,
    slowResistPct: 25,
    magicReducePct: 0,
    gold: 1000,
    desc: '이동 속도 +55, 둔화 저항 +25%',
  },
  vamp_boots: {
    id: 'vamp_boots',
    name: '흡혈의 군화',
    shortName: '흡혈신',
    color: '#ff6b81',
    asPct: 15,
    msFlat: 45,
    lifestealPct: 12,
    tenacityPct: 0,
    slowResistPct: 0,
    magicReducePct: 0,
    gold: 1200,
    desc: '이동 속도 +45, 공격 속도 +15%, 생명력 흡수 +12%',
  },
  mercs: {
    id: 'mercs',
    name: '헤르메스의 발걸음',
    shortName: '헤르메스',
    color: '#9b7cff',
    asPct: 0,
    msFlat: 45,
    lifestealPct: 0,
    tenacityPct: 30,
    slowResistPct: 0,
    magicReducePct: 10,
    mr: 20,
    gold: 1250,
    desc: '이동 속도 +45, 마법 저항력 +20, 강인함 +30%',
  },
};

export const BOOTS_LIST: BootsSpec[] = Object.values(BOOTS_CATALOG);

export const ITEM_CATALOG: Record<string, ItemSpec> = {
  guinsoo: {
    id: 'guinsoo',
    passiveKey: 'guinsoo',
    name: '구인수의 격노검',
    shortName: '구인수',
    color: '#ff6b4a',
    ad: 30,
    ap: 30,
    asPct: 25,
    msFlat: 0,
    msPct: 0,
    critPct: 0,
    lifestealPct: 0,
    onHitMagic: 30,
    armorPenPct: 0,
    gold: 3000,
    tags: ['Damage', 'AttackSpeed', 'OnHit'],
    passiveTitle: '들끓는 일격 & 환영 타격',
    passiveDesc: '평타 적중 시 공속 +8% 중첩(최대 4스택, +32%), 4스택 상태에서 3타마다 적중 시 효과 2회 적용',
  },
  navori: {
    id: 'navori',
    passiveKey: 'navori',
    name: '나보리 명멸검',
    shortName: '나보리',
    color: '#4de1ff',
    ad: 0,
    asPct: 40,
    msFlat: 0,
    msPct: 4,
    critPct: 25,
    lifestealPct: 0,
    onHitMagic: 0,
    armorPenPct: 0,
    gold: 2650,
    tags: ['AttackSpeed', 'CriticalStrike'],
    passiveTitle: '초월',
    passiveDesc: '기본 공격 적중 시마다 일반 스킬(Q/W/E)의 남은 쿨타임 15% 감소',
  },
  kraken: {
    id: 'kraken',
    passiveKey: 'kraken',
    name: '크라켄 학살자',
    shortName: '크라켄',
    color: '#3ec7ff',
    ad: 45,
    asPct: 40,
    msFlat: 0,
    msPct: 4,
    critPct: 0,
    lifestealPct: 0,
    onHitMagic: 0,
    armorPenPct: 0,
    gold: 3000,
    tags: ['Damage', 'AttackSpeed', 'OnHit'],
    passiveTitle: '쓰러뜨리기',
    passiveDesc: '매 3번째 평타마다 추가 물리 피해 +140',
  },
  botrk: {
    id: 'botrk',
    passiveKey: 'botrk',
    name: '몰락한 왕의 검',
    shortName: '몰왕검',
    color: '#9b59b6',
    ad: 40,
    asPct: 25,
    msFlat: 0,
    msPct: 0,
    critPct: 0,
    lifestealPct: 10,
    onHitMagic: 0,
    armorPenPct: 0,
    gold: 3200,
    tags: ['Damage', 'AttackSpeed', 'LifeSteal', 'OnHit'],
    passiveTitle: '안개의 검',
    passiveDesc: '적중 시 대상 현재 체력의 6% 추가 물리 피해 (최소 25) 및 생명력 흡수 +10%',
  },
  runaan: {
    id: 'runaan',
    passiveKey: 'runaan',
    name: '루난의 허리케인',
    shortName: '루난',
    color: '#2ecc71',
    ad: 0,
    asPct: 40,
    msFlat: 0,
    msPct: 5,
    critPct: 25,
    lifestealPct: 0,
    onHitMagic: 0,
    armorPenPct: 0,
    gold: 2650,
    tags: ['AttackSpeed', 'CriticalStrike', 'OnHit'],
    passiveTitle: '바람의 분노',
    passiveDesc: '주변 적 최대 2명에게 추가 볼트 발사 (공격력의 55% + 적중 시 효과)',
  },
  phantom_dancer: {
    id: 'phantom_dancer',
    passiveKey: 'phantom_dancer',
    name: '유령 무희',
    shortName: '유령무희',
    color: '#52e5ff',
    ad: 0,
    asPct: 65,
    msFlat: 0,
    msPct: 10,
    critPct: 25,
    lifestealPct: 0,
    onHitMagic: 0,
    armorPenPct: 0,
    gold: 2650,
    tags: ['AttackSpeed', 'CriticalStrike'],
    passiveTitle: '망령의 왈츠',
    passiveDesc: '높은 공속(+65%)과 이동 속도(+10%)로 극한 카이팅 지원',
  },
  rfc: {
    id: 'rfc',
    passiveKey: 'rfc',
    name: '고속 연사포',
    shortName: '연사포',
    color: '#ffb84d',
    ad: 0,
    asPct: 35,
    msFlat: 0,
    msPct: 4,
    critPct: 25,
    lifestealPct: 0,
    onHitMagic: 0,
    armorPenPct: 0,
    gold: 2650,
    tags: ['AttackSpeed', 'CriticalStrike'],
    passiveTitle: '명사수',
    passiveDesc: '충전 100% 도달 시 다음 평타 사거리 +150 증가 및 추가 마법 피해 +60',
  },
  wits_end: {
    id: 'wits_end',
    passiveKey: 'wits_end',
    name: '마법사의 최후',
    shortName: '마최',
    color: '#b76cff',
    ad: 0,
    mr: 45,
    tenacityPct: 20,
    asPct: 50,
    msFlat: 0,
    msPct: 0,
    critPct: 0,
    lifestealPct: 0,
    onHitMagic: 45,
    armorPenPct: 0,
    gold: 2800,
    tags: ['AttackSpeed', 'SpellBlock', 'OnHit'],
    passiveTitle: '해체',
    passiveDesc: '매 평타 적중 시 마법 피해 +45 추가, 마저 +45, 강인함 +20%',
  },
  ie: {
    id: 'ie',
    passiveKey: 'ie',
    name: '무한의 대검',
    shortName: '무대',
    color: '#ffd166',
    ad: 75,
    asPct: 0,
    msFlat: 0,
    msPct: 0,
    critPct: 25,
    lifestealPct: 0,
    onHitMagic: 0,
    armorPenPct: 0,
    gold: 3500,
    tags: ['Damage', 'CriticalStrike'],
    passiveTitle: '치명타 극대화',
    passiveDesc: '치명타 피해량 175% → 215% 증폭',
  },
  ldr: {
    id: 'ldr',
    passiveKey: 'ldr',
    name: '도미닉 경의 인사',
    shortName: '도미닉',
    color: '#8aa4bf',
    ad: 35,
    asPct: 0,
    msFlat: 0,
    msPct: 0,
    critPct: 25,
    lifestealPct: 0,
    onHitMagic: 0,
    armorPenPct: 35,
    gold: 3300,
    tags: ['Damage', 'CriticalStrike', 'ArmorPenetration'],
    passiveTitle: '방어구 관통',
    passiveDesc: '대상 방어력 35% 관통',
  },
  terminus: {
    id: 'terminus',
    passiveKey: 'terminus',
    name: '경계',
    shortName: '경계',
    color: '#e0e7ff',
    ad: 30,
    asPct: 35,
    msFlat: 0,
    msPct: 0,
    critPct: 0,
    lifestealPct: 0,
    onHitMagic: 30,
    armorPenPct: 0,
    gold: 3000,
    tags: ['Damage', 'AttackSpeed', 'OnHit', 'ArmorPenetration'],
    passiveTitle: '빛과 어둠',
    passiveDesc: '평타 적중 시 빛(방어력/마저 +8 및 피해경감, 최대 3스택)과 어둠(방관/마관 +10%, 최대 3스택)이 번갈아 중첩',
  },
};

export const ITEM_LIST: ItemSpec[] = Object.values(ITEM_CATALOG);

export const ITEM_PRESETS: Array<{ name: string; boots: BootsId; items: ItemId[] }> = [
  {
    name: '구인수 온히트',
    boots: 'berserkers',
    items: ['guinsoo', 'terminus', 'botrk', 'runaan', 'wits_end', 'kraken'],
  },
  {
    name: '나보리 치명타 극공속',
    boots: 'berserkers',
    items: ['navori', 'kraken', 'phantom_dancer', 'ie', 'rfc', 'ldr'],
  },
  {
    name: '흡혈 생존 카이팅',
    boots: 'vamp_boots',
    items: ['botrk', 'guinsoo', 'navori', 'runaan', 'wits_end', 'ie'],
  },
];

export const DEFAULT_RUNES: RuneConfig = DEFAULT_SETTINGS.runes;

export const KEYSTONE_RUNES: Array<{
  id: KeystoneRuneId;
  name: string;
  color: string;
  desc: string;
}> = [
  {
    id: 'lethal_tempo',
    name: '치명적 속도',
    color: '#f2c94c',
    desc: '평타 적중 시 공속 +6% 중첩 (최대 6스택, +36%), 최대 중첩 시 적중 피해 +30',
  },
  {
    id: 'pta',
    name: '집중 공격',
    color: '#ff9f43',
    desc: '동일 대상 3타 시 추가 피해 +110 폭발 및 6초간 대상이 받는 피해 +8% 증가',
  },
  {
    id: 'fleet',
    name: '기민한 발놀림',
    color: '#2ecc71',
    desc: '이동·공격 충전 100% 도달 시 다음 평타가 HP +90 회복 및 1초간 이속 +20%',
  },
  {
    id: 'hail_of_blades',
    name: '칼날비',
    color: '#ff4757',
    desc: '전투 개시 후 첫 3회 평타 공격 속도 +110% 폭증 (재사용 대기시간 8초)',
  },
];

export const LEGEND_RUNES: Array<{
  id: LegendRuneId;
  name: string;
  desc: string;
}> = [
  { id: 'alacrity', name: '전설: 민첩함', desc: '공격 속도 +18%' },
  { id: 'bloodline', name: '전설: 핏빛 길', desc: '생명력 흡수 +6%, 최대 체력 +85' },
  { id: 'haste', name: '전설: 가속', desc: '스킬 가속 +15' },
];

export const COMBAT_RUNES: Array<{
  id: CombatRuneId;
  name: string;
  desc: string;
}> = [
  { id: 'coup_de_grace', name: '최후의 일격', desc: '체력 40% 이하 적에게 피해 +8%' },
  { id: 'cut_down', name: '체력차 극복', desc: '체력 60% 이상 적에게 피해 +8%' },
  { id: 'last_stand', name: '최후의 저항', desc: '내 체력이 낮을수록 피해 최대 +11%' },
];

export const SECONDARY_RUNES: Array<{
  id: SecondaryRuneId;
  name: string;
  desc: string;
}> = [
  { id: 'nimbus_cloak', name: '빛의 망토', desc: 'D/F 스펠 사용 시 2.5초간 이속 +25%' },
  { id: 'celerity', name: '기민함', desc: '이동 속도 +3% 및 이속 버프 효과 증폭' },
  { id: 'gathering_storm', name: '폭풍의 결집', desc: '공격력 +28' },
  { id: 'taste_of_blood', name: '피의 맛', desc: '적 챔피언 적중 시 HP +45 회복 (쿨 10초)' },
];

export const SHARD_ROWS: {
  row1: Array<{ id: ShardRow1Id; label: string }>;
  row2: Array<{ id: ShardRow2Id; label: string }>;
  row3: Array<{ id: ShardRow3Id; label: string }>;
} = {
  row1: [
    { id: 'as', label: '공격 속도 +10%' },
    { id: 'ad', label: '적응형 공격력 +9' },
    { id: 'ah', label: '스킬 가속 +8' },
  ],
  row2: [
    { id: 'ms', label: '이동 속도 +2.5%' },
    { id: 'ad', label: '적응형 공격력 +9' },
    { id: 'hp_flat', label: '체력 +65' },
  ],
  row3: [
    { id: 'hp_scale', label: '성장 체력 +100' },
    { id: 'tenacity', label: '강인함/둔화저항 +10%' },
    { id: 'hp_flat', label: '체력 +65' },
  ],
};

export const RUNE_PRESETS: Array<{ name: string; config: RuneConfig }> = [
  {
    name: '치명적 속도 (정밀+마법)',
    config: DEFAULT_RUNES,
  },
  {
    name: '칼날비 (지배+정밀)',
    config: {
      primaryTreeId: 8100,
      primaryRunes: [9923, 8139, 8140, 8135],
      secondaryTreeId: 8000,
      secondaryRunes: [9104, 8014],
      shards: ['as', 'ad', 'hp_scale'],
      keystone: 'hail_of_blades',
      legend: 'alacrity',
      combat: 'coup_de_grace',
      secondary: ['taste_of_blood'],
    },
  },
  {
    name: '기민한 발놀림 (정밀+마법)',
    config: {
      primaryTreeId: 8000,
      primaryRunes: [8021, 9101, 9103, 8017],
      secondaryTreeId: 8200,
      secondaryRunes: [8275, 8234],
      shards: ['as', 'ms', 'tenacity'],
      keystone: 'fleet',
      legend: 'bloodline',
      combat: 'cut_down',
      secondary: ['nimbus_cloak', 'celerity'],
    },
  },
  {
    name: '정복자 브루저 (정밀+결의)',
    config: {
      primaryTreeId: 8000,
      primaryRunes: [8010, 9111, 9104, 8299],
      secondaryTreeId: 8400,
      secondaryRunes: [8429, 8451],
      shards: ['as', 'ad', 'hp_scale'],
      keystone: 'lethal_tempo',
      legend: 'alacrity',
      combat: 'last_stand',
      secondary: [],
    },
  },
];

export const KEYBIND_STORAGE_KEY = 'lol_kiting_keybinds_v1';
export const SETTINGS_STORAGE_KEY = 'lol_kiting_settings_v1';
export const CHALLENGE_RECORDS_KEY = 'lol_kiting_challenge_records_v1';

export function formatKeyCodeLabel(code: string): string {
  if (!code) return '-';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map: Record<string, string> = {
    Backquote: '~',
    Space: 'Space',
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl',
    AltLeft: 'L-Alt',
    Tab: 'Tab',
    Mouse3: 'M4(뒤로)',
    Mouse4: 'M5(앞으로)',
  };
  return map[code] ?? code;
}
