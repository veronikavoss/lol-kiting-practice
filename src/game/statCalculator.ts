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

export function computeRuneBonuses(runes?: RuneConfig | null): RuneBonusTotals {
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
  if (!runes) return out;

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
  const ms = Math.round((base.ms + items.msFlat) * (1 + (items.msPct + rune.msPct) / 100));
  return {
    maxHp: Math.round(base.maxHp + items.hp + rune.bonusHp),
    ad: Math.round(base.ad + items.ad + rune.ad),
    ap: Math.round(items.ap),
    armor: Math.round(base.armor + items.armor),
    mr: Math.round(base.mr + items.mr),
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
