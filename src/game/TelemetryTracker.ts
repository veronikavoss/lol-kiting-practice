import { CancelRating, ChallengeRecord, ChampionId, TelemetrySnapshot } from '../types/game';
import { CHALLENGE_RECORDS_KEY } from './constants';

interface DamageEntry {
  timeMs: number;
  amount: number;
}

export class TelemetryTracker {
  private damageWindow: DamageEntry[] = [];
  private perfectCount = 0;
  private goodCount = 0;
  private lateCount = 0;
  private cancelCount = 0;
  private misclickCount = 0;
  private totalAutos = 0;
  private csCount = 0;
  private kills = 0;
  private deaths = 0;

  private cancelDelaysMs: number[] = [];
  private activeCombatTimeSec = 0;
  private theoreticalDamageAccum = 0;
  private actualAutoDamageAccum = 0;

  public reset(): void {
    this.damageWindow = [];
    this.perfectCount = 0;
    this.goodCount = 0;
    this.lateCount = 0;
    this.cancelCount = 0;
    this.misclickCount = 0;
    this.totalAutos = 0;
    this.csCount = 0;
    this.kills = 0;
    this.deaths = 0;
    this.cancelDelaysMs = [];
    this.activeCombatTimeSec = 0;
    this.theoreticalDamageAccum = 0;
    this.actualAutoDamageAccum = 0;
  }

  public recordDamage(amount: number, isAuto: boolean, nowMs: number): void {
    this.damageWindow.push({ timeMs: nowMs, amount });
    if (isAuto) {
      this.actualAutoDamageAccum += amount;
    }
  }

  public recordAutoFired(): void {
    this.totalAutos += 1;
  }

  public recordOrbwalk(delayMs: number, rating: CancelRating): void {
    this.cancelDelaysMs.push(Math.max(0, delayMs));
    if (this.cancelDelaysMs.length > 80) {
      this.cancelDelaysMs.shift();
    }
    if (rating === 'PERFECT') this.perfectCount += 1;
    else if (rating === 'GOOD') this.goodCount += 1;
    else this.lateCount += 1;
  }

  public recordCancel(): void {
    this.cancelCount += 1;
  }

  public recordMisclick(): void {
    this.misclickCount += 1;
  }

  public recordCs(): void {
    this.csCount += 1;
  }

  public recordKill(): void {
    this.kills += 1;
  }

  public recordDeath(): void {
    this.deaths += 1;
  }

  /**
   * 적 챔피언/허수아비가 사거리 부근에서 교전 중일 때 이론 최대 DPS 대비 실제 효율을 누적합니다.
   */
  public accumulateTheoreticalCombat(dt: number, effectiveAS: number, ad: number): void {
    this.activeCombatTimeSec += dt;
    this.theoreticalDamageAccum += effectiveAS * ad * dt;
  }

  public getSnapshot(nowMs: number, currentEffectiveAS: number, currentAd: number): TelemetrySnapshot {
    const cutoff = nowMs - 5000;
    this.damageWindow = this.damageWindow.filter((e) => e.timeMs >= cutoff);
    const totalWindowDmg = this.damageWindow.reduce((sum, e) => sum + e.amount, 0);
    const dps = Math.round(totalWindowDmg / 5);
    const theoreticalDps = Math.round(currentEffectiveAS * currentAd);

    let efficiencyPct = 100;
    if (this.theoreticalDamageAccum > 10) {
      const raw = (this.actualAutoDamageAccum / this.theoreticalDamageAccum) * 100;
      const cancelPenalty = this.cancelCount * 1.5;
      efficiencyPct = Math.max(0, Math.min(100, Math.round(raw - cancelPenalty)));
    } else if (this.totalAutos === 0 && this.cancelCount === 0) {
      efficiencyPct = 0;
    }

    const avgCancelDelayMs =
      this.cancelDelaysMs.length > 0
        ? Math.round(this.cancelDelaysMs.reduce((a, b) => a + b, 0) / this.cancelDelaysMs.length)
        : 0;

    return {
      dps,
      theoreticalDps,
      efficiencyPct,
      avgCancelDelayMs,
      perfectCount: this.perfectCount,
      goodCount: this.goodCount,
      lateCount: this.lateCount,
      cancelCount: this.cancelCount,
      misclickCount: this.misclickCount,
      totalAutos: this.totalAutos,
      csCount: this.csCount,
      kills: this.kills,
      deaths: this.deaths,
    };
  }

  public computeChallengeScore(wave: number, survivalSec: number, efficiencyPct: number): {
    score: number;
    grade: ChallengeRecord['grade'];
  } {
    const score = Math.round(
      survivalSec * 12 +
        this.kills * 250 +
        this.csCount * 25 +
        wave * 180 +
        efficiencyPct * 8 -
        this.cancelCount * 20 -
        this.misclickCount * 10
    );
    const clampedScore = Math.max(0, score);

    let grade: ChallengeRecord['grade'] = 'C';
    if (clampedScore >= 3200 && efficiencyPct >= 80) grade = 'S+';
    else if (clampedScore >= 2200) grade = 'S';
    else if (clampedScore >= 1300) grade = 'A';
    else if (clampedScore >= 650) grade = 'B';

    return { score: clampedScore, grade };
  }

  public static loadChallengeRecords(): ChallengeRecord[] {
    try {
      const raw = localStorage.getItem(CHALLENGE_RECORDS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  public static saveChallengeRecord(
    championId: ChampionId,
    score: number,
    grade: ChallengeRecord['grade'],
    wave: number,
    kills: number,
    cs: number,
    efficiencyPct: number,
    survivalSec: number
  ): { current: ChallengeRecord; records: ChallengeRecord[] } {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const current: ChallengeRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: dateStr,
      championId,
      score,
      grade,
      wave,
      kills,
      cs,
      efficiencyPct,
      survivalSec: Math.round(survivalSec),
    };

    const existing = TelemetryTracker.loadChallengeRecords();
    const updated = [...existing, current].sort((a, b) => b.score - a.score).slice(0, 5);
    try {
      localStorage.setItem(CHALLENGE_RECORDS_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
    return { current, records: updated };
  }
}
