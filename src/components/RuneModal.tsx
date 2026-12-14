import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { computeRuneBonuses } from '../game/CombatEngine';
import {
  COMBAT_RUNES,
  KEYSTONE_RUNES,
  LEGEND_RUNES,
  RUNE_PRESETS,
  SECONDARY_RUNES,
  SHARD_ROWS,
} from '../game/constants';
import { RuneConfig, SecondaryRuneId } from '../types/game';

interface RuneModalProps {
  open: boolean;
  title?: string;
  runes: RuneConfig;
  onChangeRunes: (next: RuneConfig) => void;
  onClose: () => void;
}

export const RuneModal: React.FC<RuneModalProps> = ({
  open,
  title = '룬 시뮬레이터 (실시간 전투 반영)',
  runes,
  onChangeRunes,
  onClose,
}) => {
  if (!open) return null;

  const summary = computeRuneBonuses(runes);

  const toggleSecondary = (id: SecondaryRuneId) => {
    const exists = runes.secondary.includes(id);
    if (exists) {
      onChangeRunes({ ...runes, secondary: runes.secondary.filter((x) => x !== id) });
    } else if (runes.secondary.length < 2) {
      onChangeRunes({ ...runes, secondary: [...runes.secondary, id] });
    } else {
      onChangeRunes({ ...runes, secondary: [runes.secondary[1], id] });
    }
  };

  return (
    <div
      data-hud="true"
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 63,
        background: 'rgba(2, 6, 12, 0.8)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="hex-panel"
        style={{
          width: 760,
          maxWidth: '95vw',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 12,
          padding: '18px 20px',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(200, 170, 110, 0.25)',
            paddingBottom: 10,
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="#f2c94c" />
            <span style={{ fontSize: 16, fontWeight: 800 }}>{title}</span>
          </div>
          <button onClick={onClose} className="hex-btn" style={{ padding: 4, borderRadius: 6, display: 'flex' }}>
            <X size={16} />
          </button>
        </div>

        {/* Presets & Live Bonus Summary */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
            padding: '8px 12px',
            borderRadius: 8,
            background: 'rgba(1, 10, 19, 0.72)',
            border: '1px solid rgba(200, 170, 110, 0.25)',
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: '#9aa8b8' }}>프리셋</span>
            {RUNE_PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => onChangeRunes(p.config)}
                className="hex-btn hex-btn-gold-active"
                style={{ padding: '4px 10px', borderRadius: 5, fontSize: 11, fontWeight: 700 }}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, fontSize: 11, flexWrap: 'wrap' }}>
            {summary.ad > 0 && <span style={{ color: '#ff944d' }}>공격력 +{summary.ad}</span>}
            {summary.asPct > 0 && <span style={{ color: '#0ac8b9' }}>공속 +{summary.asPct}%</span>}
            {summary.msPct > 0 && <span style={{ color: '#2ecc71' }}>이속 +{summary.msPct}%</span>}
            {summary.lifestealPct > 0 && <span style={{ color: '#ff6b81' }}>흡혈 +{summary.lifestealPct}%</span>}
            {summary.bonusHp > 0 && <span style={{ color: '#5cd65c' }}>체력 +{summary.bonusHp}</span>}
            {summary.abilityHaste > 0 && <span style={{ color: '#4de1ff' }}>가속 +{summary.abilityHaste}</span>}
            {summary.tenacityPct > 0 && <span style={{ color: '#b76cff' }}>강인함 +{summary.tenacityPct}%</span>}
          </div>
        </div>

        {/* Two-column Rune Tree */}
        <div
          className="hex-scroll"
          style={{
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: '1.15fr 0.85fr',
            gap: 14,
            paddingRight: 4,
          }}
        >
          {/* Left: Primary Path */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#f2c94c', marginBottom: 6 }}>
                핵심 룬 (1개 선택)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {KEYSTONE_RUNES.map((k) => {
                  const active = runes.keystone === k.id;
                  return (
                    <button
                      key={k.id}
                      onClick={() => onChangeRunes({ ...runes, keystone: k.id })}
                      className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 7,
                        borderColor: active ? k.color : 'rgba(200, 170, 110, 0.22)',
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 800, color: k.color, marginBottom: 3 }}>
                        {k.name}
                      </div>
                      <div style={{ fontSize: 10, color: '#b4c0cf', lineHeight: 1.35 }}>{k.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#c8aa6e', marginBottom: 5 }}>
                전설 룬 (1개 선택)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {LEGEND_RUNES.map((l) => {
                  const active = runes.legend === l.id;
                  return (
                    <button
                      key={l.id}
                      onClick={() => onChangeRunes({ ...runes, legend: l.id })}
                      className={`hex-btn ${active ? 'hex-btn-active' : ''}`}
                      style={{ textAlign: 'left', padding: '7px 8px', borderRadius: 6 }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 800, color: active ? '#0ac8b9' : '#f0e6d2' }}>
                        {l.name}
                      </div>
                      <div style={{ fontSize: 10, color: '#9aa8b8', marginTop: 2 }}>{l.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#c8aa6e', marginBottom: 5 }}>
                전투 룬 (1개 선택)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {COMBAT_RUNES.map((c) => {
                  const active = runes.combat === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => onChangeRunes({ ...runes, combat: c.id })}
                      className={`hex-btn ${active ? 'hex-btn-active' : ''}`}
                      style={{ textAlign: 'left', padding: '7px 8px', borderRadius: 6 }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 800, color: active ? '#0ac8b9' : '#f0e6d2' }}>
                        {c.name}
                      </div>
                      <div style={{ fontSize: 10, color: '#9aa8b8', marginTop: 2 }}>{c.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Secondary & Stat Shards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#4de1ff', marginBottom: 6 }}>
                보조 룬 (최대 2개 선택 · {runes.secondary.length}/2)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {SECONDARY_RUNES.map((s) => {
                  const active = runes.secondary.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => toggleSecondary(s.id)}
                      className={`hex-btn ${active ? 'hex-btn-active' : ''}`}
                      style={{ textAlign: 'left', padding: '7px 10px', borderRadius: 6 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: active ? '#4de1ff' : '#f0e6d2' }}>
                          {s.name}
                        </span>
                        {active && <span style={{ fontSize: 10, color: '#0ac8b9', fontWeight: 700 }}>선택됨</span>}
                      </div>
                      <div style={{ fontSize: 10, color: '#9aa8b8', marginTop: 2 }}>{s.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#c8aa6e', marginBottom: 5 }}>
                능력치 파편 (줄별 1개 선택)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {/* Row 1 */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                  {SHARD_ROWS.row1.map((sh) => {
                    const active = runes.shards[0] === sh.id;
                    return (
                      <button
                        key={sh.id}
                        onClick={() =>
                          onChangeRunes({ ...runes, shards: [sh.id, runes.shards[1], runes.shards[2]] })
                        }
                        className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                        style={{ padding: '6px 4px', borderRadius: 5, fontSize: 10, fontWeight: 700 }}
                      >
                        {sh.label}
                      </button>
                    );
                  })}
                </div>
                {/* Row 2 */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                  {SHARD_ROWS.row2.map((sh) => {
                    const active = runes.shards[1] === sh.id;
                    return (
                      <button
                        key={sh.id}
                        onClick={() =>
                          onChangeRunes({ ...runes, shards: [runes.shards[0], sh.id, runes.shards[2]] })
                        }
                        className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                        style={{ padding: '6px 4px', borderRadius: 5, fontSize: 10, fontWeight: 700 }}
                      >
                        {sh.label}
                      </button>
                    );
                  })}
                </div>
                {/* Row 3 */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                  {SHARD_ROWS.row3.map((sh) => {
                    const active = runes.shards[2] === sh.id;
                    return (
                      <button
                        key={sh.id}
                        onClick={() =>
                          onChangeRunes({ ...runes, shards: [runes.shards[0], runes.shards[1], sh.id] })
                        }
                        className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                        style={{ padding: '6px 4px', borderRadius: 5, fontSize: 10, fontWeight: 700 }}
                      >
                        {sh.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid rgba(200, 170, 110, 0.25)',
            fontSize: 11,
            color: '#9aa8b8',
          }}
        >
          <span>모든 룬 선택은 즉시 능력치와 전투 효과에 반영되며 자동 저장됩니다.</span>
          <button
            onClick={onClose}
            className="hex-btn hex-btn-gold-active"
            style={{ padding: '7px 18px', borderRadius: 6, fontSize: 12, fontWeight: 800 }}
          >
            완료
          </button>
        </div>
      </div>
    </div>
  );
};
