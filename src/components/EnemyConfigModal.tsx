import React from 'react';
import { Footprints, Package, Shield, ShoppingBag, Sparkles, Trash2, Users, X } from 'lucide-react';
import { getBootsSpec, getChampionSpec, getItemSpec } from '../data/lolDb';
import { KEYSTONE_RUNES } from '../game/constants';
import { computeEnemyStats, computeRuneBonuses } from '../game/statCalculator';
import { BootsId, EnemyArchetype, EnemyCustomConfig, ItemId } from '../types/game';

interface EnemyConfigModalProps {
  open: boolean;
  config: EnemyCustomConfig;
  onChange: (next: EnemyCustomConfig) => void;
  onOpenChampionPicker: () => void;
  onOpenEnemyShop: () => void;
  onOpenEnemyRunes: () => void;
  onClose: () => void;
}

const ENEMY_PRESETS: Array<{
  name: string;
  boots: BootsId | null;
  items: ItemId[];
}> = [
  {
    name: '방어 탱커 (가시/란두인)',
    boots: '3047', // 판금 장화 (falls back cleanly if offline)
    items: ['3075', '3143', '3083', '3065'], // 가시갑옷, 란두인, 워모그, 정령의 형상
  },
  {
    name: '브루저 전사',
    boots: 'mercs',
    items: ['3078', '3071', '3053', '6333'], // 삼위일체, 칠흑, 스테락, 죽음의 무도
  },
  {
    name: '원딜 풀템',
    boots: 'berserkers',
    items: ['kraken', 'runaan', 'ie', 'ldr', '3072'], // 크라켄, 루난, 무대, 도미닉, 피바라기
  },
];

const ARCHETYPE_OPTIONS: Array<{ id: EnemyArchetype; label: string; desc: string }> = [
  { id: 'bruiser', label: '돌진 브루저', desc: '근접 추격 + 돌진/그랩' },
  { id: 'mage', label: '스킬샷 메이지', desc: '중거리 속박/장판 견제' },
  { id: 'adc', label: '맞딜 원딜', desc: '원거리 선제 공격/무빙' },
];

export const EnemyConfigModal: React.FC<EnemyConfigModalProps> = ({
  open,
  config,
  onChange,
  onOpenChampionPicker,
  onOpenEnemyShop,
  onOpenEnemyRunes,
  onClose,
}) => {
  if (!open) return null;

  const spec = getChampionSpec(config.championId);
  const stats = computeEnemyStats(
    spec,
    config.level,
    config.equippedBoots,
    config.equippedItems,
    config.runes
  );
  const runeBonus = computeRuneBonuses(config.runes);
  const keystoneSpec = KEYSTONE_RUNES.find((k) => k.id === config.runes?.keystone);
  const activeBoot = config.equippedBoots ? getBootsSpec(config.equippedBoots) : null;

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
        zIndex: 58,
        background: 'rgba(2, 6, 12, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="hex-panel hex-scroll"
        style={{
          width: 640,
          maxWidth: '94vw',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: 12,
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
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
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="#ff7b89" />
            <span style={{ fontSize: 16, fontWeight: 800 }}>적 챔피언 커스터마이징 (DB 연동)</span>
          </div>
          <button
            onClick={onClose}
            className="hex-btn"
            style={{ padding: 4, borderRadius: 6, display: 'flex' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Enable toggle + Selected Champion Card */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '12px 14px',
            borderRadius: 10,
            background: 'rgba(1, 10, 19, 0.78)',
            border: '1px solid rgba(232, 64, 87, 0.35)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 10,
                overflow: 'hidden',
                border: '2px solid #e84057',
                background: '#1a0c12',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {spec.iconUrl ? (
                <img
                  src={spec.iconUrl}
                  alt={spec.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ fontSize: 14, fontWeight: 800, color: '#ff7b89' }}>
                  {spec.name.slice(0, 3)}
                </span>
              )}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <strong style={{ fontSize: 15, color: '#f0e6d2' }}>
                  Lv.{config.level} {spec.name}
                </strong>
                <span style={{ fontSize: 11, color: '#ff7b89' }}>{spec.title}</span>
              </div>
              <div style={{ fontSize: 11, color: '#9aa8b8', marginTop: 3 }}>
                HP {stats.maxHp} · AD {stats.ad} · AS {stats.as.toFixed(2)} · 방어 {stats.armor} · 마저{' '}
                {stats.mr} · 이속 {stats.ms}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
            <button
              onClick={onOpenChampionPicker}
              className="hex-btn hex-btn-gold-active"
              style={{
                padding: '6px 11px',
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Users size={13} />
              DB에서 적 변경
            </button>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                color: '#d4dce6',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
                style={{ accentColor: '#e84057' }}
              />
              샌드박스 소환 활성화
            </label>
          </div>
        </div>

        {/* Enemy Level (1 ~ 18) */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 9,
            background: 'rgba(1, 10, 19, 0.65)',
            border: '1px solid rgba(200, 170, 110, 0.22)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
            <span style={{ color: '#d4dce6', fontWeight: 700 }}>적 챔피언 레벨 (실제 LoL 성장 반영)</span>
            <strong style={{ color: '#ff7b89' }}>LV {config.level}</strong>
          </div>
          <input
            type="range"
            className="hex-slider"
            min={1}
            max={18}
            step={1}
            value={config.level}
            onChange={(e) => onChange({ ...config, level: parseInt(e.target.value, 10) })}
          />
          <div style={{ display: 'flex', gap: 6, marginTop: 7 }}>
            {[1, 6, 11, 16, 18].map((lv) => (
              <button
                key={lv}
                onClick={() => onChange({ ...config, level: lv })}
                className={`hex-btn ${config.level === lv ? 'hex-btn-gold-active' : ''}`}
                style={{ flex: 1, padding: '4px 0', borderRadius: 5, fontSize: 11, fontWeight: 700 }}
              >
                Lv.{lv}
              </button>
            ))}
          </div>
        </div>

        {/* AI Behavior Pattern */}
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#c8aa6e', marginBottom: 6 }}>
            적 AI 행동 패턴 (챔피언 변경 시 자동 추천 · 수동 변경 가능)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
            {ARCHETYPE_OPTIONS.map((opt) => {
              const active = config.archetype === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onChange({ ...config, archetype: opt.id })}
                  className={`hex-btn ${active ? 'hex-btn-active' : ''}`}
                  style={{
                    padding: '8px 9px',
                    borderRadius: 8,
                    textAlign: 'left',
                    borderColor: active ? '#ff7b89' : undefined,
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 800, color: active ? '#ff7b89' : '#f0e6d2' }}>
                    {opt.label}
                  </div>
                  <div style={{ fontSize: 10, color: '#8e9bae', marginTop: 2 }}>{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Enemy Runes Section */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 9,
            background: 'rgba(1, 10, 19, 0.72)',
            border: '1px solid rgba(242, 201, 76, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#f2c94c', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={13} />
              적 챔피언 룬: {keystoneSpec?.name ?? '집중 공격'}
            </div>
            <div style={{ fontSize: 10, color: '#9aa8b8', marginTop: 3 }}>
              {[
                runeBonus.ad > 0 ? `AD +${runeBonus.ad}` : null,
                runeBonus.asPct > 0 ? `공속 +${runeBonus.asPct}%` : null,
                runeBonus.bonusHp > 0 ? `체력 +${runeBonus.bonusHp}` : null,
                runeBonus.msPct > 0 ? `이속 +${runeBonus.msPct}%` : null,
                runeBonus.lifestealPct > 0 ? `흡혈 +${runeBonus.lifestealPct}%` : null,
                runeBonus.abilityHaste > 0 ? `가속 +${runeBonus.abilityHaste}` : null,
                runeBonus.tenacityPct > 0 ? `강인함 +${runeBonus.tenacityPct}%` : null,
              ]
                .filter(Boolean)
                .join(' · ') || '핵심 룬 전투 효과 실시간 적용'}
            </div>
          </div>
          <button
            onClick={onOpenEnemyRunes}
            className="hex-btn hex-btn-gold-active"
            style={{
              padding: '6px 12px',
              borderRadius: 7,
              fontSize: 11,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Sparkles size={13} />
            적 룬 설정
          </button>
        </div>

        {/* Enemy Items (6 + 1 Boots) */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 9,
            background: 'rgba(1, 10, 19, 0.72)',
            border: '1px solid rgba(200, 170, 110, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#f2c94c' }}>
              적 장착 아이템 (일반 {config.equippedItems.length}/6 + 신발)
            </span>
            <button
              onClick={onOpenEnemyShop}
              className="hex-btn hex-btn-gold-active"
              style={{
                padding: '6px 11px',
                borderRadius: 7,
                fontSize: 11,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <ShoppingBag size={13} />
              DB 상점에서 적 템 선택
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {Array.from({ length: 6 }).map((_, idx) => {
              const id = config.equippedItems[idx];
              const item = id ? getItemSpec(id) : null;
              return (
                <button
                  key={idx}
                  disabled={!item}
                  onClick={() =>
                    item &&
                    onChange({
                      ...config,
                      equippedItems: config.equippedItems.filter((_, i) => i !== idx),
                    })
                  }
                  title={item ? `${item.name} (클릭 시 해제)` : '빈 슬롯'}
                  className="hex-btn"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 6,
                    padding: 0,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 800,
                    borderColor: item ? item.color : 'rgba(200,170,110,0.2)',
                    color: item ? item.color : '#465366',
                  }}
                >
                  {item ? (
                    item.iconUrl ? (
                      <img
                        src={item.iconUrl}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      item.shortName
                    )
                  ) : (
                    `${idx + 1}`
                  )}
                </button>
              );
            })}

            <div style={{ width: 1, height: 32, background: 'rgba(200,170,110,0.28)', margin: '0 4px' }} />

            <button
              disabled={!activeBoot}
              onClick={() => activeBoot && onChange({ ...config, equippedBoots: null })}
              title={activeBoot ? `${activeBoot.name} (클릭 시 해제)` : '신발 슬롯'}
              className="hex-btn"
              style={{
                width: 46,
                height: 44,
                borderRadius: 6,
                padding: 0,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                fontWeight: 800,
                borderColor: activeBoot ? activeBoot.color : 'rgba(242,201,76,0.32)',
                color: activeBoot ? activeBoot.color : '#6d7a8c',
              }}
            >
              {activeBoot ? (
                activeBoot.iconUrl ? (
                  <img
                    src={activeBoot.iconUrl}
                    alt={activeBoot.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  activeBoot.shortName
                )
              ) : (
                <Footprints size={14} />
              )}
            </button>
          </div>

          {/* Enemy Build Presets */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {ENEMY_PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() =>
                  onChange({
                    ...config,
                    equippedBoots: p.boots,
                    equippedItems: p.items.slice(0, 6),
                  })
                }
                className="hex-btn"
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Package size={11} color="#f2c94c" />
                {p.name}
              </button>
            ))}
            <button
              onClick={() => onChange({ ...config, equippedBoots: null, equippedItems: [] })}
              className="hex-btn"
              style={{
                padding: '5px 8px',
                borderRadius: 6,
                fontSize: 11,
                color: '#ff7b89',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Trash2 size={11} />
              초기화
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            className="hex-btn hex-btn-active"
            style={{ padding: '7px 18px', borderRadius: 7, fontSize: 12, fontWeight: 800 }}
          >
            적용 완료
          </button>
        </div>
      </div>
    </div>
  );
};
