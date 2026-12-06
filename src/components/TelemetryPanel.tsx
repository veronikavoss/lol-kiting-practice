import React from 'react';
import { Activity, RotateCcw } from 'lucide-react';
import { HudSnapshot } from '../types/game';

interface TelemetryPanelProps {
  hud: HudSnapshot;
  onReset: () => void;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({ hud, onReset }) => {
  const t = hud.telemetry;
  const totalRatings = Math.max(1, t.perfectCount + t.goodCount + t.lateCount);

  return (
    <div
      data-hud="true"
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className="hex-panel"
      style={{
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 25,
        width: 268,
        borderRadius: 10,
        padding: '12px 14px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
          borderBottom: '1px solid rgba(200, 170, 110, 0.25)',
          paddingBottom: 7,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Activity size={15} color="#0ac8b9" />
          <span style={{ fontSize: 13, fontWeight: 800, color: '#f0e6d2' }}>실시간 카이팅 분석</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: '#8e9bae' }}>{hud.fps} FPS</span>
          <button
            onClick={onReset}
            title="통계 초기화"
            className="hex-btn"
            style={{ padding: '3px 6px', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 3, fontSize: 10 }}
          >
            <RotateCcw size={11} />
            초기화
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, marginBottom: 10 }}>
        <div style={{ background: 'rgba(1, 10, 19, 0.7)', padding: '7px 9px', borderRadius: 6, border: '1px solid rgba(10, 200, 185, 0.28)' }}>
          <div style={{ fontSize: 10, color: '#8e9bae' }}>평타 효율</div>
          <div style={{ fontSize: 19, fontWeight: 800, color: t.efficiencyPct >= 80 ? '#00ffcc' : t.efficiencyPct >= 55 ? '#f2c94c' : '#ff5c6c' }}>
            {t.efficiencyPct}%
          </div>
        </div>

        <div style={{ background: 'rgba(1, 10, 19, 0.7)', padding: '7px 9px', borderRadius: 6, border: '1px solid rgba(200, 170, 110, 0.28)' }}>
          <div style={{ fontSize: 10, color: '#8e9bae' }}>실시간 DPS</div>
          <div style={{ fontSize: 19, fontWeight: 800, color: '#c8aa6e' }}>
            {t.dps} <span style={{ fontSize: 10, color: '#788596', fontWeight: 500 }}>/ {t.theoreticalDps}</span>
          </div>
        </div>

        <div style={{ background: 'rgba(1, 10, 19, 0.7)', padding: '7px 9px', borderRadius: 6, border: '1px solid rgba(255, 71, 87, 0.28)' }}>
          <div style={{ fontSize: 10, color: '#8e9bae' }}>평캔 실수</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#ff4757' }}>{t.cancelCount}회</div>
        </div>

        <div style={{ background: 'rgba(1, 10, 19, 0.7)', padding: '7px 9px', borderRadius: 6, border: '1px solid rgba(255, 159, 67, 0.28)' }}>
          <div style={{ fontSize: 10, color: '#8e9bae' }}>미니언 오타</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#ff9f43' }}>{t.misclickCount}회</div>
        </div>
      </div>

      {/* Cancel Latency & Orb-walk distribution */}
      <div style={{ fontSize: 11, color: '#b4c0cf', marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
        <span>평균 후딜 캔슬 지연</span>
        <strong style={{ color: '#0ac8b9' }}>{t.avgCancelDelayMs} ms</strong>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 10 }}>
        {[
          { label: 'PERFECT', count: t.perfectCount, color: '#00ffcc' },
          { label: 'GOOD', count: t.goodCount, color: '#5cd65c' },
          { label: 'LATE', count: t.lateCount, color: '#ffaa00' },
        ].map((row) => (
          <div key={row.label} style={{ fontSize: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
              <span style={{ color: row.color, fontWeight: 700 }}>{row.label}</span>
              <span style={{ color: '#e0e6ed' }}>{row.count}</span>
            </div>
            <div style={{ height: 5, background: '#070d16', borderRadius: 3, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.round((row.count / totalRatings) * 100)}%`,
                  height: '100%',
                  background: row.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Mini Counters */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          paddingTop: 8,
          borderTop: '1px solid rgba(200, 170, 110, 0.2)',
          fontSize: 11,
          color: '#a8b3c2',
        }}
      >
        <span>
          처치 <strong style={{ color: '#f2c94c' }}>{t.kills}</strong>
        </span>
        <span>
          CS <strong style={{ color: '#52e5ff' }}>{t.csCount}</strong>
        </span>
        <span>
          총 평타 <strong style={{ color: '#f0e6d2' }}>{t.totalAutos}</strong>
        </span>
      </div>
    </div>
  );
};
