import { ChampionId, ChampionSpec, GameSettings, KeyBindings } from '../types/game';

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

export const CHAMPION_SPECS: Record<ChampionId, ChampionSpec> = {
  jinx: {
    id: 'jinx',
    name: '징크스형',
    title: '난폭한 포수',
    roleTag: '무기 전환 · 광역 스플래시 · 처치 가속',
    accentColor: '#ff4fa3',
    baseRange: 525,
    windupPercent: 0.168,
    baseAS: 2.2,
    baseMS: 345,
    ad: 85,
    projSpeed: 2200,
    maxHp: 2050,
    maxMp: 500,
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
    },
  },
  kogmaw: {
    id: 'kogmaw',
    name: '코그모형',
    title: '공허의 포식자',
    roleTag: '초장거리 포격 · 5.0+ 공속 돌파',
    accentColor: '#b76cff',
    baseRange: 500,
    windupPercent: 0.166,
    baseAS: 2.6,
    baseMS: 335,
    ad: 78,
    projSpeed: 2000,
    maxHp: 1980,
    maxMp: 550,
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
        shortDesc: '8초간 사거리 +210(710), 공속 +55%(5.5+ 돌파), 최대 체력 6% 추가 피해',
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
    },
  },
  vayne: {
    id: 'vayne',
    name: '베인형',
    title: '어둠 사냥꾼',
    roleTag: '구르기 평캔 · 은화살 3타 폭발',
    accentColor: '#3be8b0',
    baseRange: 550,
    windupPercent: 0.175,
    baseAS: 2.2,
    baseMS: 345,
    ad: 88,
    projSpeed: 2300,
    maxHp: 2020,
    maxMp: 450,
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
    },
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
  spellD: 'KeyD',
  spellF: 'KeyF',
  toggleCameraLock: 'KeyY',
  centerCamera: 'Space',
};

export const DEFAULT_SETTINGS: GameSettings = {
  attackSpeed: 2.5,
  moveSpeed: 360,
  rangeBonus: 0,
  championId: 'jinx',
  mode: 'sandbox',
  spawnBruiser: true,
  spawnMage: false,
  spawnAdc: false,
  spawnDummy: true,
  minionWaveEnabled: true,
  godMode: false,
  showRhythmBar: true,
  alwaysShowRange: true,
  attackMoveOnCursor: true,
  edgePanEnabled: false,
  targetChampOnlyMode: 'toggle',
  volume: 0.45,
  muted: false,
};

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
