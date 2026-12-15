import { getBootsSpec, getItemSpec } from '../data/lolDb';
import { BootsId, ChampionSpec, ItemId, RuneConfig } from '../types/game';

/**
 * LoL 공식 레벨 성장 계수 (Lv 1 ~ 18)
 * Stat(L) = Base + PerLevel * (L - 1) * (0.7025 + 0.0175 * (L - 1))
 */
export function lolLevelGrowthFactor(level: number): number {
  const lvl = Math.max(1, Math.min(18, Math.round(level)));
  const n = lvl - 1;
  return n * (0.7025 + 0.0175 * n);
}

export function scaleLolStat(base: number, perLevel: number | undefined, level: number): number {
  return base + (perLevel ?? 0) * lolLevelGrowthFactor(level);
}

export interface ScaledChampionBaseStats {
  level: number;
  maxHp: number;
  maxMp: number;
  ad: number;
  armor: number;
  mr: number;
  baseAs: number;
  asRatio: number;
  levelBonusAsPct: number;
  ms: number;
  rangeLol: number;
  windupPercent: number;
}

export function computeChampionStatsAtLevel(
  spec: ChampionSpec,
  level: number
): ScaledChampionBaseStats {
  const lvl = Math.max(1, Math.min(18, Math.round(level)));
  const factor = lolLevelGrowthFactor(lvl);
  return {
    level: lvl,
    maxHp: Math.round(spec.maxHp + (spec.hpPerLevel ?? 95) * factor),
    maxMp: Math.round(spec.maxMp + (spec.mpPerLevel ?? 40) * factor),
    ad: spec.ad + (spec.adPerLevel ?? 3.2) * factor,
    armor: (spec.armor ?? 28) + (spec.armorPerLevel ?? 4.2) * factor,
    mr: (spec.mr ?? 30) + (spec.mrPerLevel ?? 1.3) * factor,
    baseAs: spec.baseAS,
    asRatio: spec.asRatio ?? spec.baseAS,
    levelBonusAsPct: (spec.asPerLevel ?? 2.5) * factor,
    ms: spec.baseMS,
    rangeLol: spec.baseRange,
    windupPercent: spec.windupPercent,
  };
}

export interface FullItemTotals {
  ad: number;
  ap: number;
  hp: number;
  mp: number;
  armor: number;
  mr: number;
  asPct: number;
  msFlat: number;
  msPct: number;
  critPct: number;
  lifestealPct: number;
  onHitMagic: number;
  armorPenPct: number;
  lethality: number;
  magicPenPct: number;
  magicPenFlat: number;
  abilityHaste: number;
  tenacityPct: number;
  slowResistPct: number;
  magicReducePct: number;
  hasGuinsoo: boolean;
  hasNavori: boolean;
  hasKraken: boolean;
  hasBotrk: boolean;
  hasRunaan: boolean;
  hasRfc: boolean;
  hasIe: boolean;
  hasTerminus: boolean;
}

export function computeFullItemTotals(
  itemIds: ItemId[],
  bootsId: BootsId | null = null
): FullItemTotals {
  const totals: FullItemTotals = {
    ad: 0,
    ap: 0,
    hp: 0,
    mp: 0,
    armor: 0,
    mr: 0,
    asPct: 0,
    msFlat: 0,
    msPct: 0,
    critPct: 0,
    lifestealPct: 0,
    onHitMagic: 0,
    armorPenPct: 0,
    lethality: 0,
    magicPenPct: 0,
    magicPenFlat: 0,
    abilityHaste: 0,
    tenacityPct: 0,
    slowResistPct: 0,
    magicReducePct: 0,
    hasGuinsoo: false,
    hasNavori: false,
    hasKraken: false,
    hasBotrk: false,
    hasRunaan: false,
    hasRfc: false,
    hasIe: false,
    hasTerminus: false,
  };

  if (bootsId) {
    const boot = getBootsSpec(bootsId);
    if (boot) {
      totals.asPct += boot.asPct;
      totals.msFlat += boot.msFlat;
      totals.lifestealPct += boot.lifestealPct;
      totals.tenacityPct += boot.tenacityPct;
      totals.slowResistPct += boot.slowResistPct;
      totals.magicReducePct += boot.magicReducePct;
      totals.armor += boot.armor ?? 0;
      totals.mr += boot.mr ?? 0;
      totals.abilityHaste += boot.abilityHaste ?? 0;
      totals.magicPenFlat += boot.magicPenFlat ?? 0;
    }
  }

  for (const id of itemIds) {
    const spec = getItemSpec(id);
    if (!spec) continue;
    totals.ad += spec.ad;
    totals.ap += spec.ap ?? 0;
    totals.hp += spec.hp ?? 0;
    totals.mp += spec.mp ?? 0;
    totals.armor += spec.armor ?? 0;
    totals.mr += spec.mr ?? 0;
    totals.asPct += spec.asPct;
    totals.msFlat += spec.msFlat;
    totals.msPct += spec.msPct;
    totals.critPct += spec.critPct;
    totals.lifestealPct += spec.lifestealPct;
    totals.onHitMagic += spec.onHitMagic;
    totals.armorPenPct = Math.max(totals.armorPenPct, spec.armorPenPct);
    totals.lethality += spec.lethality ?? 0;
    totals.magicPenPct = Math.max(totals.magicPenPct, spec.magicPenPct ?? 0);
    totals.magicPenFlat += spec.magicPenFlat ?? 0;
    totals.abilityHaste += spec.abilityHaste ?? 0;
    totals.tenacityPct = Math.max(totals.tenacityPct, spec.tenacityPct ?? 0);

    const pk = spec.passiveKey;
    if (pk === 'guinsoo') totals.hasGuinsoo = true;
    if (pk === 'navori') totals.hasNavori = true;
    if (pk === 'kraken') totals.hasKraken = true;
    if (pk === 'botrk') totals.hasBotrk = true;
    if (pk === 'runaan') totals.hasRunaan = true;
    if (pk === 'rfc') totals.hasRfc = true;
    if (pk === 'ie') totals.hasIe = true;
    if (pk === 'terminus') totals.hasTerminus = true;
  }

  totals.critPct = Math.min(100, totals.critPct);
  return totals;
}

/**
 * LoL 공식 방어력/마법 저항력 피해 경감 배율 계산
 */
export function computeResistanceMultiplier(
  baseResist: number,
  shredPct = 0,
  penPct = 0,
  flatPen = 0
): number {
  let eff = baseResist * (1 - Math.max(0, Math.min(0.9, shredPct)));
  eff = eff * (1 - Math.max(0, Math.min(0.9, penPct)));
  eff = eff - Math.max(0, flatPen);
  if (eff >= 0) {
    return 100 / (100 + eff);
  }
  return 2 - 100 / (100 - eff);
}

export interface RuneBonusTotals {
  ad: number;
  asPct: number;
  msFlat: number;
  msPct: number;
  lifestealPct: number;
  bonusHp: number;
  armor: number;
  mr: number;
  abilityHaste: number;
  tenacityPct: number;
  slowResistPct: number;
  hasCelerity: boolean;
  hasNimbus: boolean;
  hasTasteOfBlood: boolean;
}

export function computeRuneBonuses(runes?: RuneConfig | null): RuneBonusTotals {
  const out: RuneBonusTotals = {
    ad: 0,
    asPct: 0,
    msFlat: 0,
    msPct: 0,
    lifestealPct: 0,
    bonusHp: 0,
    armor: 0,
    mr: 0,
    abilityHaste: 0,
    tenacityPct: 0,
    slowResistPct: 0,
    hasCelerity: false,
    hasNimbus: false,
    hasTasteOfBlood: false,
  };
  if (!runes) return out;

  const hasOfficialIds =
    Array.isArray(runes.primaryRunes) && runes.primaryRunes.length === 4;

  if (hasOfficialIds) {
    const ids = new Set<number>([...runes.primaryRunes, ...(runes.secondaryRunes || [])]);

    // Keystones with stat bonuses (active proc keystones like LT/PTA/Fleet/HoB run in CombatEngine/EnemyAI)
    if (ids.has(8010)) {
      // 정복자 (Conqueror)
      out.ad += 24;
      out.lifestealPct += 5;
    } else if (ids.has(8437)) {
      // 착취의 손아귀 (Grasp)
      out.bonusHp += 120;
    } else if (ids.has(8439)) {
      // 여진 (Aftershock)
      out.armor += 18;
      out.mr += 18;
    }

    // Precision (정밀) sub-runes
    if (ids.has(9101)) out.lifestealPct += 2; // 생명 흡수
    if (ids.has(9104)) out.asPct += 18; // 전설: 민첩함
    if (ids.has(9103)) {
      out.lifestealPct += 6;
      out.bonusHp += 85; // 전설: 핏빛 길
    }
    if (ids.has(9105)) out.abilityHaste += 15; // 전설: 가속

    // Domination (지배) sub-runes
    if (ids.has(8139)) out.hasTasteOfBlood = true; // 피의 맛
    if (ids.has(8143)) out.ad += 10; // 돌발 일격
    if (ids.has(8105)) out.msPct += 4; // 끈질긴 사냥꾼
    if (ids.has(8106)) out.abilityHaste += 10; // 궁극의 사냥꾼

    // Sorcery (마법) sub-runes
    if (ids.has(8275)) out.hasNimbus = true; // 빛의 망토
    if (ids.has(8210)) out.abilityHaste += 10; // 깨달음
    if (ids.has(8234)) {
      out.hasCelerity = true;
      out.msPct += 3; // 기민함
    }
    if (ids.has(8233)) out.ad += 18; // 절대 집중
    if (ids.has(8236)) out.ad += 28; // 폭풍의 결집
    if (ids.has(8232)) out.msFlat += 10; // 물 위를 걷는 자

    // Resolve (결의) sub-runes
    if (ids.has(8429)) {
      out.armor += 12;
      out.mr += 12; // 사전 준비
    }
    if (ids.has(8444)) out.bonusHp += 60; // 재생의 바람
    if (ids.has(8473)) {
      out.armor += 6;
      out.mr += 6; // 뼈 방패
    }
    if (ids.has(8451)) out.bonusHp += 160; // 과잉성장
    if (ids.has(8242)) {
      out.armor += 8;
      out.mr += 8;
      out.tenacityPct += 10; // 불굴의 의지
    }

    // Inspiration (영감) sub-runes
    if (ids.has(8304)) out.msFlat += 10; // 마법의 신발
    if (ids.has(8345)) out.bonusHp += 90; // 비스킷 배달
    if (ids.has(8347)) out.abilityHaste += 15; // 우주적 통찰력
    if (ids.has(8410)) out.msPct += 4; // 쾌속 접근
    if (ids.has(8316)) {
      out.ad += 12;
      out.abilityHaste += 5; // 다재다능
    }
  } else {
    // Legacy fallback
    if (runes.legend === 'alacrity') out.asPct += 18;
    else if (runes.legend === 'bloodline') {
      out.lifestealPct += 6;
      out.bonusHp += 85;
    } else if (runes.legend === 'haste') {
      out.abilityHaste += 15;
    }

    for (const sec of runes.secondary || []) {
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
  }

  const [s1, s2, s3] = runes.shards || [];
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

export interface EnemyComputedStats {
  maxHp: number;
  ad: number;
  ap: number;
  armor: number;
  mr: number;
  as: number;
  ms: number;
  rangeLol: number;
  critPct: number;
  lifestealPct: number;
  tenacityPct: number;
  slowResistPct: number;
  abilityHaste: number;
}

export function computeEnemyStats(
  spec: ChampionSpec,
  level: number,
  bootsId: BootsId | null,
  itemIds: ItemId[],
  runes?: RuneConfig | null
): EnemyComputedStats {
  const base = computeChampionStatsAtLevel(spec, level);
  const items = computeFullItemTotals(itemIds, bootsId);
  const rune = computeRuneBonuses(runes);
  const totalBonusAsPct = base.levelBonusAsPct + items.asPct + rune.asPct;
  const as = Math.max(0.55, Math.min(4.5, base.baseAs + base.asRatio * (totalBonusAsPct / 100)));
  const ms = Math.round((base.ms + items.msFlat + rune.msFlat) * (1 + (items.msPct + rune.msPct) / 100));
  return {
    maxHp: Math.round(base.maxHp + items.hp + rune.bonusHp),
    ad: Math.round(base.ad + items.ad + rune.ad),
    ap: Math.round(items.ap),
    armor: Math.round(base.armor + items.armor + rune.armor),
    mr: Math.round(base.mr + items.mr + rune.mr),
    as,
    ms,
    rangeLol: base.rangeLol,
    critPct: items.critPct,
    lifestealPct: items.lifestealPct + rune.lifestealPct,
    tenacityPct: Math.min(60, items.tenacityPct + rune.tenacityPct),
    slowResistPct: Math.min(60, items.slowResistPct + rune.slowResistPct),
    abilityHaste: items.abilityHaste + rune.abilityHaste,
  };
}
