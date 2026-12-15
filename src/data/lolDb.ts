import merakiRaw from './merakiStats.json';
import runesFallbackRaw from './runesFallback.json';
import {
  BOOTS_CATALOG,
  CHAMPION_SPECS,
  GENERIC_CHAMPION_SKILLS,
  ITEM_CATALOG,
} from '../game/constants';
import {
  BootsSpec,
  ChampionSpec,
  CombatRuneId,
  EnemyArchetype,
  ItemPassiveKey,
  ItemSpec,
  KeystoneRuneId,
  LegendRuneId,
  RuneConfig,
  SecondaryRuneId,
  ShardRow1Id,
  ShardRow2Id,
  ShardRow3Id,
} from '../types/game';

export interface RuneEntryDef {
  id: number;
  key: string;
  name: string;
  icon: string;
  shortDesc: string;
}

export interface RuneTreeDef {
  id: number;
  key: string;
  name: string;
  icon: string;
  slots: Array<{ runes: RuneEntryDef[] }>;
}

const RUNE_TREE_ORDER = [8000, 8100, 8200, 8400, 8300];

export const RUNE_TREE_COLORS: Record<number, string> = {
  8000: '#c8aa6e', // 정밀 (Precision)
  8100: '#d4425c', // 지배 (Domination)
  8200: '#7b8cff', // 마법 (Sorcery)
  8400: '#62c47b', // 결의 (Resolve)
  8300: '#49c5d6', // 영감 (Inspiration)
};

export const STAT_SHARD_ICONS: Record<string, string> = {
  ad: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsAdaptiveForceIcon.png',
  as: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsAttackSpeedIcon.png',
  ah: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsCDRScalingIcon.png',
  ms: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsMovementSpeedIcon.png',
  hp_flat: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsHealthPlusIcon.png',
  hp_scale: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsHealthScalingIcon.png',
  tenacity: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsTenacityIcon.png',
};

let runeTreesCache: RuneTreeDef[] = (runesFallbackRaw as RuneTreeDef[]).slice();
const runeByIdMap = new Map<number, RuneEntryDef>();
const runeTreeByIdMap = new Map<number, RuneTreeDef>();

function rebuildRuneIndexes(trees: RuneTreeDef[]): void {
  runeTreesCache = [...trees].sort(
    (a, b) => RUNE_TREE_ORDER.indexOf(a.id) - RUNE_TREE_ORDER.indexOf(b.id)
  );
  runeByIdMap.clear();
  runeTreeByIdMap.clear();
  for (const t of runeTreesCache) {
    runeTreeByIdMap.set(t.id, t);
    for (const slot of t.slots) {
      for (const r of slot.runes) {
        runeByIdMap.set(r.id, r);
      }
    }
  }
}

rebuildRuneIndexes(runeTreesCache);

export function getRuneTrees(): RuneTreeDef[] {
  return runeTreesCache;
}

export function getRuneTreeById(id: number): RuneTreeDef | undefined {
  return runeTreeByIdMap.get(id);
}

export function getRuneById(id: number): RuneEntryDef | undefined {
  return runeByIdMap.get(id);
}

export function getRuneIconUrl(iconPath: string): string {
  if (!iconPath) return '';
  if (iconPath.startsWith('http')) return iconPath;
  return `https://ddragon.leagueoflegends.com/cdn/img/${iconPath}`;
}

export function syncLegacyRuneMirrors(
  primaryTreeId: number,
  primaryRunes: [number, number, number, number],
  secondaryTreeId: number,
  secondaryRunes: [number, number],
  shards: [ShardRow1Id, ShardRow2Id, ShardRow3Id]
): RuneConfig {
  const allIds = new Set<number>([...primaryRunes, ...secondaryRunes]);
  const ksId = primaryRunes[0];

  let keystone: KeystoneRuneId = 'lethal_tempo';
  if (ksId === 8005) keystone = 'pta';
  else if (ksId === 8021) keystone = 'fleet';
  else if (ksId === 9923) keystone = 'hail_of_blades';
  else if (ksId === 8008) keystone = 'lethal_tempo';

  let legend: LegendRuneId = 'alacrity';
  if (allIds.has(9103)) legend = 'bloodline';
  else if (allIds.has(9105)) legend = 'haste';
  else if (allIds.has(9104)) legend = 'alacrity';

  let combat: CombatRuneId = 'coup_de_grace';
  if (allIds.has(8017)) combat = 'cut_down';
  else if (allIds.has(8299)) combat = 'last_stand';
  else if (allIds.has(8014)) combat = 'coup_de_grace';

  const secondary: SecondaryRuneId[] = [];
  if (allIds.has(8275)) secondary.push('nimbus_cloak');
  if (allIds.has(8234)) secondary.push('celerity');
  if (allIds.has(8236)) secondary.push('gathering_storm');
  if (allIds.has(8139)) secondary.push('taste_of_blood');

  return {
    primaryTreeId,
    primaryRunes,
    secondaryTreeId,
    secondaryRunes,
    shards,
    keystone,
    legend,
    combat,
    secondary,
  };
}

export function normalizeRuneConfig(raw?: Partial<RuneConfig> | null): RuneConfig {
  const defaultShards: [ShardRow1Id, ShardRow2Id, ShardRow3Id] = ['as', 'ad', 'hp_scale'];
  const shards: [ShardRow1Id, ShardRow2Id, ShardRow3Id] =
    Array.isArray(raw?.shards) && raw.shards.length === 3
      ? (raw.shards as [ShardRow1Id, ShardRow2Id, ShardRow3Id])
      : defaultShards;

  if (
    raw &&
    typeof raw.primaryTreeId === 'number' &&
    Array.isArray(raw.primaryRunes) &&
    raw.primaryRunes.length === 4 &&
    typeof raw.secondaryTreeId === 'number' &&
    Array.isArray(raw.secondaryRunes) &&
    raw.secondaryRunes.length === 2
  ) {
    return syncLegacyRuneMirrors(
      raw.primaryTreeId,
      raw.primaryRunes as [number, number, number, number],
      raw.secondaryTreeId,
      raw.secondaryRunes as [number, number],
      shards
    );
  }

  // Migrate legacy-only configs seamlessly
  const ks = raw?.keystone ?? 'lethal_tempo';
  if (ks === 'hail_of_blades') {
    return syncLegacyRuneMirrors(8100, [9923, 8139, 8140, 8135], 8000, [9104, 8014], shards);
  }
  const ksNum = ks === 'pta' ? 8005 : ks === 'fleet' ? 8021 : 8008;
  const legNum = raw?.legend === 'bloodline' ? 9103 : raw?.legend === 'haste' ? 9105 : 9104;
  const combNum = raw?.combat === 'cut_down' ? 8017 : raw?.combat === 'last_stand' ? 8299 : 8014;
  const secList = raw?.secondary ?? ['nimbus_cloak', 'gathering_storm'];
  if (secList.includes('taste_of_blood') && !secList.includes('nimbus_cloak') && !secList.includes('celerity')) {
    return syncLegacyRuneMirrors(8000, [ksNum, 9111, legNum, combNum], 8100, [8139, 8135], shards);
  }
  const s1 = secList.includes('nimbus_cloak') ? 8275 : 8226;
  const s2 = secList.includes('celerity') ? 8234 : 8236;
  return syncLegacyRuneMirrors(8000, [ksNum, 9111, legNum, combNum], 8200, [s1, s2], shards);
}

interface MerakiEntry {
  id: number;
  key: string;
  name: string;
  attackType: 'MELEE' | 'RANGED';
  roles: string[];
  hp: number;
  hpPerLvl: number;
  mp: number;
  mpPerLvl: number;
  ad: number;
  adPerLvl: number;
  armor: number;
  armorPerLvl: number;
  mr: number;
  mrPerLvl: number;
  as: number;
  asRatio: number;
  asPerLvl: number;
  ms: number;
  range: number;
  windup: number;
}

const MERAKI_STATS = merakiRaw as Record<string, MerakiEntry>;

/** Maps legacy internal IDs <-> official Riot Data Dragon IDs */
const ITEM_DDRAGON_TO_LEGACY: Record<string, ItemPassiveKey> = {
  '3124': 'guinsoo',
  '6675': 'navori',
  '3302': 'terminus',
  '6672': 'kraken',
  '3153': 'botrk',
  '3085': 'runaan',
  '3046': 'phantom_dancer',
  '3094': 'rfc',
  '3091': 'wits_end',
  '3031': 'ie',
  '3036': 'ldr',
};

const LEGACY_ITEM_TO_DDRAGON: Record<string, string> = Object.fromEntries(
  Object.entries(ITEM_DDRAGON_TO_LEGACY).map(([ddId, legacy]) => [legacy, ddId])
);

const BOOTS_DDRAGON_TO_LEGACY: Record<string, string> = {
  '3006': 'berserkers',
  '3009': 'swiftness',
  '3111': 'mercs',
};

const LEGACY_BOOTS_TO_DDRAGON: Record<string, string> = Object.fromEntries(
  Object.entries(BOOTS_DDRAGON_TO_LEGACY).map(([ddId, legacy]) => [legacy, ddId])
);

const SIGNATURE_DDRAGON_TO_ID: Record<string, string> = {
  Jinx: 'jinx',
  KogMaw: 'kogmaw',
  Vayne: 'vayne',
};

const ROLE_COLORS: Record<string, string> = {
  MARKSMAN: '#f2c94c',
  MAGE: '#b76cff',
  ASSASSIN: '#ff5a79',
  FIGHTER: '#ff8c42',
  JUGGERNAUT: '#ff6b4a',
  TANK: '#4da6ff',
  SUPPORT: '#3be8b0',
};

const ROLE_KO: Record<string, string> = {
  MARKSMAN: '원거리 딜러',
  MAGE: '마법사',
  ASSASSIN: '암살자',
  FIGHTER: '전사',
  JUGGERNAUT: '돌격형 전사',
  TANK: '탱커',
  SUPPORT: '서포터',
  Marksman: '원거리 딜러',
  Mage: '마법사',
  Assassin: '암살자',
  Fighter: '전사',
  Tank: '탱커',
  Support: '서포터',
};

export interface LolDbStatus {
  loaded: boolean;
  loading: boolean;
  version: string;
  championCount: number;
  itemCount: number;
  bootsCount: number;
  error: string | null;
}

const championsMap = new Map<string, ChampionSpec>();
const itemsMap = new Map<string, ItemSpec>();
const bootsMap = new Map<string, BootsSpec>();

let dbStatus: LolDbStatus = {
  loaded: false,
  loading: false,
  version: 'local',
  championCount: 0,
  itemCount: 0,
  bootsCount: 0,
  error: null,
};

let loadPromise: Promise<LolDbStatus> | null = null;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // ignore subscriber errors
    }
  }
}

export function subscribeLolDb(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLolDbStatus(): LolDbStatus {
  return dbStatus;
}

function accentForRoles(roles: string[]): string {
  for (const r of roles) {
    const up = r.toUpperCase();
    if (ROLE_COLORS[up]) return ROLE_COLORS[up];
  }
  return '#0ac8b9';
}

function makeShortName(name: string): string {
  const clean = name.replace(/\s+/g, '');
  if (clean.length <= 4) return clean;
  return clean.slice(0, 4);
}

function seedFromLocalData(): void {
  championsMap.clear();
  itemsMap.clear();
  bootsMap.clear();

  // 1. Seed signature 3 first
  for (const spec of Object.values(CHAMPION_SPECS)) {
    championsMap.set(spec.id, { ...spec });
  }

  // 2. Seed all 171 Meraki champions (using signature ID for Jinx/KogMaw/Vayne)
  for (const m of Object.values(MERAKI_STATS)) {
    const sigId = SIGNATURE_DDRAGON_TO_ID[m.key];
    if (sigId && championsMap.has(sigId)) {
      const existing = championsMap.get(sigId)!;
      championsMap.set(sigId, {
        ...existing,
        ddragonKey: m.key,
        attackType: m.attackType,
        roles: m.roles,
        baseRange: m.range,
        windupPercent: m.windup,
        baseAS: m.as,
        asRatio: m.asRatio,
        asPerLevel: m.asPerLvl,
        baseMS: m.ms,
        ad: m.ad,
        adPerLevel: m.adPerLvl,
        maxHp: m.hp,
        hpPerLevel: m.hpPerLvl,
        maxMp: m.mp > 0 ? m.mp : existing.maxMp,
        mpPerLevel: m.mpPerLvl,
        armor: m.armor,
        armorPerLevel: m.armorPerLvl,
        mr: m.mr,
        mrPerLevel: m.mrPerLvl,
      });
      continue;
    }

    const roleLabels = m.roles.map((r) => ROLE_KO[r] || r).slice(0, 2).join(' · ') || '챔피언';
    championsMap.set(m.key, {
      id: m.key,
      ddragonKey: m.key,
      isSignature: false,
      attackType: m.attackType,
      roles: m.roles,
      name: m.name,
      title: roleLabels,
      roleTag: `${roleLabels} · 사거리 ${m.range} · 선딜 ${(m.windup * 100).toFixed(1)}%`,
      accentColor: accentForRoles(m.roles),
      baseRange: m.range,
      windupPercent: m.windup,
      baseAS: m.as,
      asRatio: m.asRatio,
      asPerLevel: m.asPerLvl,
      baseMS: m.ms,
      ad: m.ad,
      adPerLevel: m.adPerLvl,
      maxHp: m.hp,
      hpPerLevel: m.hpPerLvl,
      maxMp: m.mp > 0 ? m.mp : 400,
      mpPerLevel: m.mpPerLvl,
      armor: m.armor,
      armorPerLevel: m.armorPerLvl,
      mr: m.mr,
      mrPerLevel: m.mrPerLvl,
      projSpeed: m.attackType === 'MELEE' ? 3200 : 2100,
      passiveName: 'DB 스탯 연동',
      passiveDesc: `${m.name}의 실제 기본/성장 스탯 및 선딜(${(m.windup * 100).toFixed(1)}%) 적용`,
      skills: GENERIC_CHAMPION_SKILLS,
    });
  }

  // 3. Seed built-in boots & items
  for (const b of Object.values(BOOTS_CATALOG)) {
    bootsMap.set(b.id, { ...b });
  }
  for (const it of Object.values(ITEM_CATALOG)) {
    itemsMap.set(it.id, { ...it });
  }

  dbStatus = {
    ...dbStatus,
    championCount: championsMap.size,
    itemCount: itemsMap.size,
    bootsCount: bootsMap.size,
  };
}

seedFromLocalData();

interface ParsedStatsHtml {
  ad: number;
  ap: number;
  hp: number;
  mp: number;
  armor: number;
  mr: number;
  asPct: number;
  critPct: number;
  lifestealPct: number;
  msFlat: number;
  msPct: number;
  abilityHaste: number;
  armorPenPct: number;
  lethality: number;
  magicPenPct: number;
  magicPenFlat: number;
  tenacityPct: number;
}

function parseKoreanStatsHtml(
  description: string,
  ddStats: Record<string, number> = {}
): ParsedStatsHtml {
  const out: ParsedStatsHtml = {
    ad: ddStats.FlatPhysicalDamageMod ?? 0,
    ap: ddStats.FlatMagicDamageMod ?? 0,
    hp: ddStats.FlatHPPoolMod ?? 0,
    mp: ddStats.FlatMPPoolMod ?? 0,
    armor: ddStats.FlatArmorMod ?? 0,
    mr: ddStats.FlatSpellBlockMod ?? 0,
    asPct: Math.round((ddStats.PercentAttackSpeedMod ?? 0) * 100),
    critPct: Math.round((ddStats.FlatCritChanceMod ?? 0) * 100),
    lifestealPct: Math.round((ddStats.PercentLifeStealMod ?? 0) * 100),
    msFlat: ddStats.FlatMovementSpeedMod ?? 0,
    msPct: Math.round((ddStats.PercentMovementSpeedMod ?? 0) * 100),
    abilityHaste: 0,
    armorPenPct: 0,
    lethality: 0,
    magicPenPct: 0,
    magicPenFlat: 0,
    tenacityPct: 0,
  };

  const statsMatch = description.match(/<stats>([\s\S]*?)<\/stats>/i);
  if (!statsMatch) return out;
  const block = statsMatch[1];

  const extractNum = (regex: RegExp): number => {
    const m = block.match(regex);
    if (!m) return 0;
    const val = parseFloat(m[1]);
    return Number.isFinite(val) ? val : 0;
  };

  const ad = extractNum(/공격력\s*<attention>([0-9.]+)<\/attention>/);
  if (ad > 0) out.ad = ad;
  const ap = extractNum(/주문력\s*<attention>([0-9.]+)<\/attention>/);
  if (ap > 0) out.ap = ap;
  const hp = extractNum(/체력\s*<attention>([0-9.]+)<\/attention>/);
  if (hp > 0) out.hp = hp;
  const mp = extractNum(/마나\s*<attention>([0-9.]+)<\/attention>/);
  if (mp > 0) out.mp = mp;
  const armor = extractNum(/방어력\s*<attention>([0-9.]+)<\/attention>/);
  if (armor > 0) out.armor = armor;
  const mr = extractNum(/마법\s*저항력\s*<attention>([0-9.]+)<\/attention>/);
  if (mr > 0) out.mr = mr;
  const asPct = extractNum(/공격\s*속도\s*<attention>([0-9.]+)%<\/attention>/);
  if (asPct > 0) out.asPct = asPct;
  const critPct = extractNum(/치명타\s*확률\s*<attention>([0-9.]+)%<\/attention>/);
  if (critPct > 0) out.critPct = critPct;
  const ls = extractNum(/생명력\s*흡수\s*<attention>([0-9.]+)%<\/attention>/);
  if (ls > 0) out.lifestealPct = ls;
  const msPct = extractNum(/이동\s*속도\s*<attention>([0-9.]+)%<\/attention>/);
  if (msPct > 0) out.msPct = msPct;
  const msFlat = extractNum(/이동\s*속도\s*<attention>([0-9.]+)<\/attention>/);
  if (msFlat > 0) out.msFlat = msFlat;
  const ah = extractNum(/스킬\s*가속\s*<attention>([0-9.]+)<\/attention>/);
  if (ah > 0) out.abilityHaste = ah;
  const armorPenPct = extractNum(/방어구\s*관통력\s*<attention>([0-9.]+)%<\/attention>/);
  if (armorPenPct > 0) out.armorPenPct = armorPenPct;
  const lethality = extractNum(/물리\s*관통력\s*<attention>([0-9.]+)<\/attention>/);
  if (lethality > 0) out.lethality = lethality;
  const magicPenPct = extractNum(/마법\s*관통력\s*<attention>([0-9.]+)%<\/attention>/);
  if (magicPenPct > 0) out.magicPenPct = magicPenPct;
  const magicPenFlat = extractNum(/마법\s*관통력\s*<attention>([0-9.]+)<\/attention>/);
  if (magicPenFlat > 0) out.magicPenFlat = magicPenFlat;
  const tenacity = extractNum(/강인함\s*<attention>([0-9.]+)%<\/attention>/);
  if (tenacity > 0) out.tenacityPct = tenacity;

  return out;
}

function itemColorFromStats(s: ParsedStatsHtml, tags: string[]): string {
  if (s.asPct > 0 && s.critPct > 0) return '#4de1ff';
  if (s.asPct > 0) return '#0ac8b9';
  if (s.critPct > 0) return '#ffd166';
  if (s.armor > 0 || s.hp >= 300) return '#66b3ff';
  if (s.mr > 0) return '#b76cff';
  if (s.ad > 0) return '#ff944d';
  if (s.ap > 0) return '#c084fc';
  if (tags.includes('Boots')) return '#f2c94c';
  return '#c8aa6e';
}

function stripItemHtml(html: string): string {
  return html
    .replace(/<stats>[\s\S]*?<\/stats>/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function loadLolDatabase(): Promise<LolDbStatus> {
  if (dbStatus.loaded) return dbStatus;
  if (loadPromise) return loadPromise;

  dbStatus = { ...dbStatus, loading: true, error: null };
  notifyListeners();

  loadPromise = (async () => {
    try {
      const versResp = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
      if (!versResp.ok) throw new Error(`versions HTTP ${versResp.status}`);
      const versions: string[] = await versResp.json();
      const version = versions[0] || '16.1.1';

      const [champResp, itemResp, runeResp] = await Promise.all([
        fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/ko_KR/champion.json`),
        fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/ko_KR/item.json`),
        fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/ko_KR/runesReforged.json`),
      ]);

      if (runeResp.ok) {
        const rawTrees = (await runeResp.json()) as RuneTreeDef[];
        if (Array.isArray(rawTrees) && rawTrees.length > 0) {
          const cleaned: RuneTreeDef[] = rawTrees.map((t) => ({
            id: t.id,
            key: t.key,
            name: t.name,
            icon: t.icon,
            slots: (t.slots || []).map((s) => ({
              runes: (s.runes || []).map((r) => ({
                id: r.id,
                key: r.key,
                name: r.name,
                icon: r.icon,
                shortDesc: stripItemHtml(r.shortDesc || ''),
              })),
            })),
          }));
          rebuildRuneIndexes(cleaned);
        }
      }

      if (champResp.ok) {
        const champJson = await champResp.json();
        const ddChamps = Object.values(champJson.data || {}) as Array<{
          id: string;
          key: string;
          name: string;
          title: string;
          tags: string[];
          stats: Record<string, number>;
        }>;

        for (const c of ddChamps) {
          const targetId = SIGNATURE_DDRAGON_TO_ID[c.id] || c.id;
          const existing = championsMap.get(targetId);
          const meraki = MERAKI_STATS[c.id];
          const iconUrl = `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${c.id}.png`;
          const ddRoles = (c.tags || []).map((t) => t.toUpperCase());
          const roles = meraki?.roles?.length ? meraki.roles : ddRoles;
          const roleLabels = (c.tags || []).map((t) => ROLE_KO[t] || t).join(' · ') || '챔피언';
          const range = c.stats?.attackrange ?? meraki?.range ?? existing?.baseRange ?? 550;
          const attackType: 'MELEE' | 'RANGED' =
            meraki?.attackType ?? (range < 350 ? 'MELEE' : 'RANGED');
          const windup = meraki?.windup ?? existing?.windupPercent ?? 0.2;

          const pickPositive = (ddVal: number | undefined, merakiVal: number | undefined, fallback: number): number => {
            if (typeof ddVal === 'number' && ddVal > 0) return ddVal;
            if (typeof merakiVal === 'number' && merakiVal > 0) return merakiVal;
            return fallback;
          };

          if (existing?.isSignature) {
            championsMap.set(targetId, {
              ...existing,
              ddragonKey: c.id,
              name: c.name,
              title: c.title,
              iconUrl,
              attackType,
              roles,
              baseRange: range,
              windupPercent: windup,
              baseAS: pickPositive(c.stats?.attackspeed, meraki?.as, existing.baseAS),
              asRatio: meraki?.asRatio ?? c.stats?.attackspeed ?? existing.baseAS,
              asPerLevel: pickPositive(c.stats?.attackspeedperlevel, meraki?.asPerLvl, existing.asPerLevel ?? 2.5),
              baseMS: pickPositive(c.stats?.movespeed, meraki?.ms, existing.baseMS),
              ad: pickPositive(c.stats?.attackdamage, meraki?.ad, existing.ad),
              adPerLevel: pickPositive(c.stats?.attackdamageperlevel, meraki?.adPerLvl, existing.adPerLevel ?? 3.1),
              maxHp: pickPositive(c.stats?.hp, meraki?.hp, existing.maxHp),
              hpPerLevel: pickPositive(c.stats?.hpperlevel, meraki?.hpPerLvl, existing.hpPerLevel ?? 100),
              maxMp: (c.stats?.mp ?? 0) > 0 ? c.stats.mp : existing.maxMp,
              mpPerLevel: c.stats?.mpperlevel ?? existing.mpPerLevel,
              armor: pickPositive(c.stats?.armor, meraki?.armor, existing.armor ?? 25),
              armorPerLevel: pickPositive(c.stats?.armorperlevel, meraki?.armorPerLvl, existing.armorPerLevel ?? 4.5),
              mr: pickPositive(c.stats?.spellblock, meraki?.mr, existing.mr ?? 30),
              mrPerLevel: pickPositive(c.stats?.spellblockperlevel, meraki?.mrPerLvl, existing.mrPerLevel ?? 1.3),
            });
          } else {
            championsMap.set(targetId, {
              id: targetId,
              ddragonKey: c.id,
              isSignature: false,
              attackType,
              roles,
              name: c.name,
              title: c.title,
              roleTag: `${roleLabels} · 사거리 ${range} · 선딜 ${(windup * 100).toFixed(1)}%`,
              accentColor: accentForRoles(roles),
              iconUrl,
              baseRange: range,
              windupPercent: windup,
              baseAS: pickPositive(c.stats?.attackspeed, meraki?.as, 0.65),
              asRatio: meraki?.asRatio ?? c.stats?.attackspeed ?? 0.65,
              asPerLevel: pickPositive(c.stats?.attackspeedperlevel, meraki?.asPerLvl, 2.5),
              baseMS: pickPositive(c.stats?.movespeed, meraki?.ms, 330),
              ad: pickPositive(c.stats?.attackdamage, meraki?.ad, 60),
              adPerLevel: pickPositive(c.stats?.attackdamageperlevel, meraki?.adPerLvl, 3.2),
              maxHp: pickPositive(c.stats?.hp, meraki?.hp, 600),
              hpPerLevel: pickPositive(c.stats?.hpperlevel, meraki?.hpPerLvl, 95),
              maxMp: (c.stats?.mp ?? 0) > 0 ? c.stats.mp : 400,
              mpPerLevel: c.stats?.mpperlevel ?? meraki?.mpPerLvl ?? 40,
              armor: pickPositive(c.stats?.armor, meraki?.armor, 28),
              armorPerLevel: pickPositive(c.stats?.armorperlevel, meraki?.armorPerLvl, 4.2),
              mr: pickPositive(c.stats?.spellblock, meraki?.mr, 30),
              mrPerLevel: pickPositive(c.stats?.spellblockperlevel, meraki?.mrPerLvl, 1.3),
              projSpeed: attackType === 'MELEE' ? 3200 : 2100,
              passiveName: `${c.name} DB 스탯`,
              passiveDesc: `실제 기본/성장 스탯 · 사거리 ${range} · 선딜 ${(windup * 100).toFixed(1)}%`,
              skills: GENERIC_CHAMPION_SKILLS,
            });
          }
        }
      }

      if (itemResp.ok) {
        const itemJson = await itemResp.json();
        const rawEntries = Object.entries(itemJson.data || {}) as Array<
          [
            string,
            {
              name: string;
              description?: string;
              plaintext?: string;
              gold?: { total: number; purchasable: boolean };
              tags?: string[];
              stats?: Record<string, number>;
              maps?: Record<string, boolean>;
              requiredChampion?: string;
              inStore?: boolean;
              into?: string[];
            }
          ]
        >;

        // Filter Summoner's Rift purchasable items & deduplicate by name (lowest numeric ID wins)
        const deduped = new Map<string, { id: string; raw: (typeof rawEntries)[number][1] }>();
        for (const [id, raw] of rawEntries) {
          if (!raw.name || !raw.name.trim()) continue;
          if (!raw.gold?.purchasable) continue;
          if (raw.inStore === false) continue;
          if (raw.requiredChampion) continue;
          if (!raw.maps || raw.maps['11'] !== true) continue;
          if (id.length >= 6) continue; // skip Arena / special mode clones

          const numId = parseInt(id, 10);
          const prev = deduped.get(raw.name);
          if (!prev || numId < parseInt(prev.id, 10)) {
            deduped.set(raw.name, { id, raw });
          }
        }

        for (const { id, raw } of deduped.values()) {
          const tags = raw.tags || [];
          const parsed = parseKoreanStatsHtml(raw.description || '', raw.stats || {});
          const iconUrl = `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${id}.png`;
          const gold = raw.gold?.total ?? 0;

          // Boots category
          if (tags.includes('Boots') && gold >= 900) {
            const legacyBootId = BOOTS_DDRAGON_TO_LEGACY[id];
            const storeId = legacyBootId || id;
            const existingBoot = bootsMap.get(storeId);
            const parts: string[] = [];
            if (parsed.msFlat > 0) parts.push(`이속 +${parsed.msFlat}`);
            if (parsed.asPct > 0) parts.push(`공속 +${parsed.asPct}%`);
            if (parsed.armor > 0) parts.push(`방어력 +${parsed.armor}`);
            if (parsed.mr > 0) parts.push(`마저 +${parsed.mr}`);
            if (parsed.abilityHaste > 0) parts.push(`스킬가속 +${parsed.abilityHaste}`);
            if (parsed.magicPenFlat > 0) parts.push(`마관 +${parsed.magicPenFlat}`);
            if (parsed.tenacityPct > 0) parts.push(`강인함 +${parsed.tenacityPct}%`);

            bootsMap.set(storeId, {
              id: storeId,
              name: raw.name,
              shortName: existingBoot?.shortName || makeShortName(raw.name),
              color: existingBoot?.color || itemColorFromStats(parsed, tags),
              asPct: parsed.asPct || existingBoot?.asPct || 0,
              msFlat: parsed.msFlat || existingBoot?.msFlat || 45,
              lifestealPct: parsed.lifestealPct || existingBoot?.lifestealPct || 0,
              tenacityPct: parsed.tenacityPct || existingBoot?.tenacityPct || 0,
              slowResistPct: existingBoot?.slowResistPct || (id === '3009' ? 25 : 0),
              magicReducePct: existingBoot?.magicReducePct || 0,
              armor: parsed.armor,
              mr: parsed.mr,
              abilityHaste: parsed.abilityHaste,
              magicPenFlat: parsed.magicPenFlat,
              gold,
              iconUrl,
              desc: existingBoot?.desc || parts.join(', ') || raw.plaintext || raw.name,
            });
            continue;
          }

          // Skip pure consumables / trinkets / boots components with no meaningful combat stats
          const hasCombatStat =
            parsed.ad > 0 ||
            parsed.ap > 0 ||
            parsed.hp > 0 ||
            parsed.armor > 0 ||
            parsed.mr > 0 ||
            parsed.asPct > 0 ||
            parsed.critPct > 0 ||
            parsed.lifestealPct > 0 ||
            parsed.msPct > 0 ||
            parsed.abilityHaste > 0 ||
            parsed.armorPenPct > 0 ||
            parsed.lethality > 0 ||
            parsed.magicPenPct > 0 ||
            parsed.magicPenFlat > 0;
          if (!hasCombatStat || tags.includes('Boots') || tags.includes('Consumable') || tags.includes('Trinket')) {
            continue;
          }

          const legacyKey = ITEM_DDRAGON_TO_LEGACY[id];
          const storeId = legacyKey || id;
          const existingItem = itemsMap.get(storeId);
          const cleanPassive = stripItemHtml(raw.description || '').slice(0, 110);

          itemsMap.set(storeId, {
            id: storeId,
            passiveKey: existingItem?.passiveKey || legacyKey,
            name: raw.name,
            shortName: existingItem?.shortName || makeShortName(raw.name),
            color: existingItem?.color || itemColorFromStats(parsed, tags),
            ad: parsed.ad,
            ap: parsed.ap,
            hp: parsed.hp,
            mp: parsed.mp,
            armor: parsed.armor,
            mr: parsed.mr,
            asPct: parsed.asPct,
            msFlat: parsed.msFlat,
            msPct: parsed.msPct,
            critPct: parsed.critPct,
            lifestealPct: parsed.lifestealPct,
            onHitMagic: existingItem?.onHitMagic ?? 0,
            armorPenPct: parsed.armorPenPct || existingItem?.armorPenPct || 0,
            lethality: parsed.lethality,
            magicPenPct: parsed.magicPenPct,
            magicPenFlat: parsed.magicPenFlat,
            abilityHaste: parsed.abilityHaste,
            tenacityPct: parsed.tenacityPct || existingItem?.tenacityPct || 0,
            gold,
            iconUrl,
            tags,
            passiveTitle: existingItem?.passiveTitle,
            passiveDesc: existingItem?.passiveDesc || (cleanPassive.length > 0 ? cleanPassive : raw.plaintext),
          });
        }
      }

      dbStatus = {
        loaded: true,
        loading: false,
        version,
        championCount: championsMap.size,
        itemCount: itemsMap.size,
        bootsCount: bootsMap.size,
        error: null,
      };
      notifyListeners();
      return dbStatus;
    } catch (err) {
      dbStatus = {
        ...dbStatus,
        loaded: false,
        loading: false,
        error: err instanceof Error ? err.message : 'DB 로드 실패 (내장 데이터 사용 중)',
      };
      loadPromise = null;
      notifyListeners();
      return dbStatus;
    }
  })();

  return loadPromise;
}

export function normalizeChampionId(id: string): string {
  if (!id) return 'jinx';
  if (championsMap.has(id)) return id;
  if (SIGNATURE_DDRAGON_TO_ID[id]) return SIGNATURE_DDRAGON_TO_ID[id];
  const lower = id.toLowerCase();
  for (const key of championsMap.keys()) {
    if (key.toLowerCase() === lower) return key;
  }
  return 'jinx';
}

export function getChampionSpec(id: string): ChampionSpec {
  const norm = normalizeChampionId(id);
  return championsMap.get(norm) ?? CHAMPION_SPECS.jinx;
}

export function getAllChampions(): ChampionSpec[] {
  return Array.from(championsMap.values()).sort((a, b) => {
    if (a.isSignature && !b.isSignature) return -1;
    if (!a.isSignature && b.isSignature) return 1;
    return a.name.localeCompare(b.name, 'ko');
  });
}

export function normalizeItemId(id: string): string {
  if (ITEM_DDRAGON_TO_LEGACY[id]) return ITEM_DDRAGON_TO_LEGACY[id];
  return id;
}

export function normalizeBootsId(id: string): string {
  if (BOOTS_DDRAGON_TO_LEGACY[id]) return BOOTS_DDRAGON_TO_LEGACY[id];
  return id;
}

export function getItemSpec(id: string): ItemSpec | undefined {
  const norm = normalizeItemId(id);
  return itemsMap.get(norm) ?? itemsMap.get(LEGACY_ITEM_TO_DDRAGON[norm] ?? '');
}

export function getBootsSpec(id: string): BootsSpec | undefined {
  const norm = normalizeBootsId(id);
  return bootsMap.get(norm) ?? bootsMap.get(LEGACY_BOOTS_TO_DDRAGON[norm] ?? '');
}

export function getAllItems(): ItemSpec[] {
  return Array.from(itemsMap.values()).sort((a, b) => {
    const aHasPassive = a.passiveKey ? 1 : 0;
    const bHasPassive = b.passiveKey ? 1 : 0;
    if (aHasPassive !== bHasPassive) return bHasPassive - aHasPassive;
    return (b.gold ?? 0) - (a.gold ?? 0) || a.name.localeCompare(b.name, 'ko');
  });
}

export function getAllBoots(): BootsSpec[] {
  const priority = ['berserkers', 'swiftness', 'vamp_boots', 'mercs'];
  return Array.from(bootsMap.values()).sort((a, b) => {
    const ai = priority.indexOf(a.id);
    const bi = priority.indexOf(b.id);
    if (ai >= 0 && bi >= 0) return ai - bi;
    if (ai >= 0) return -1;
    if (bi >= 0) return 1;
    return (b.gold ?? 0) - (a.gold ?? 0);
  });
}

export function inferEnemyArchetype(spec: ChampionSpec): EnemyArchetype {
  if (spec.attackType === 'MELEE' || spec.baseRange < 350) return 'bruiser';
  const roles = (spec.roles || []).map((r) => r.toUpperCase());
  if (roles.includes('MARKSMAN')) return 'adc';
  if (roles.includes('MAGE') || roles.includes('SUPPORT')) return 'mage';
  return 'adc';
}
