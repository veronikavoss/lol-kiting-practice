import React, { useMemo, useState } from 'react';
import { Footprints, Package, Search, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react';
import { getAllBoots, getAllItems, getBootsSpec, getItemSpec, getLolDbStatus } from '../data/lolDb';
import { ITEM_PRESETS } from '../game/constants';
import { BootsId, ItemId } from '../types/game';

interface ItemShopModalProps {
  open: boolean;
  title?: string;
  equippedBoots: BootsId | null;
  equippedItems: ItemId[];
  onSetBoots: (id: BootsId | null) => void;
  onEquipItem: (id: ItemId) => void;
  onRemoveItemAt: (index: number) => void;
  onApplyPreset: (boots: BootsId | null, items: ItemId[]) => void;
  onClose: () => void;
}

const ITEM_CATEGORIES = [
  { id: 'ALL', label: '전체 DB' },
  { id: 'PASSIVE', label: '핵심 원딜(패시브)' },
  { id: 'AD', label: '공격력' },
  { id: 'AS', label: '공격 속도' },
  { id: 'CRIT', label: '치명타' },
  { id: 'DEF', label: '체력·방어·마저' },
  { id: 'AP', label: '주문력' },
  { id: 'PEN_LS', label: '관통·흡혈' },
];

export const ItemShopModal: React.FC<ItemShopModalProps> = ({
  open,
  title = '아이템 상점 & 빌드 (전용 신발 1칸 + 일반 아이템 6칸)',
  equippedBoots,
  equippedItems,
  onSetBoots,
  onEquipItem,
  onRemoveItemAt,
  onApplyPreset,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [onlyCompleted, setOnlyCompleted] = useState(true);

  const dbStatus = getLolDbStatus();
  const allBoots = getAllBoots();
  const allItems = getAllItems();

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (onlyCompleted && !item.passiveKey && (item.gold ?? 0) < 2000 && !q) {
        return false;
      }
      if (category === 'PASSIVE' && !item.passiveKey) return false;
      if (category === 'AD' && item.ad <= 0) return false;
      if (category === 'AS' && item.asPct <= 0) return false;
      if (category === 'CRIT' && item.critPct <= 0) return false;
      if (category === 'DEF' && (item.hp ?? 0) <= 0 && (item.armor ?? 0) <= 0 && (item.mr ?? 0) <= 0) {
        return false;
      }
      if (category === 'AP' && (item.ap ?? 0) <= 0) return false;
      if (
        category === 'PEN_LS' &&
        item.lifestealPct <= 0 &&
        item.armorPenPct <= 0 &&
        (item.lethality ?? 0) <= 0 &&
        (item.magicPenPct ?? 0) <= 0
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        (item.passiveTitle || '').toLowerCase().includes(q) ||
        (item.passiveDesc || '').toLowerCase().includes(q)
      );
    });
  }, [allItems, query, category, onlyCompleted]);

  if (!open) return null;

  const activeBoot = equippedBoots ? getBootsSpec(equippedBoots) : null;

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
        zIndex: 62,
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
          width: 820,
          maxWidth: '95vw',
          height: '90vh',
          maxHeight: 760,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 12,
          padding: '16px 20px',
          gap: 10,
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
            <ShoppingBag size={18} color="#f2c94c" />
            <span style={{ fontSize: 15, fontWeight: 800 }}>{title}</span>
            <span style={{ fontSize: 11, color: '#8e9bae' }}>
              ({dbStatus.loaded ? `DB v${dbStatus.version} · ${allItems.length}종` : `기본 ${allItems.length}종`})
            </span>
          </div>
          <button
            onClick={onClose}
            className="hex-btn"
            style={{ padding: 4, borderRadius: 6, display: 'flex' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Equipped 6 Regular Slots + 1 Dedicated Boots Slot & Presets */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '9px 12px',
            borderRadius: 8,
            background: 'rgba(1, 10, 19, 0.78)',
            border: '1px solid rgba(200, 170, 110, 0.28)',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: '#9aa8b8', marginRight: 2 }}>일반 6칸</span>
            {Array.from({ length: 6 }).map((_, idx) => {
              const id = equippedItems[idx];
              const item = id ? getItemSpec(id) : null;
              return (
                <button
                  key={idx}
                  onClick={() => item && onRemoveItemAt(idx)}
                  disabled={!item}
                  title={item ? `${item.name} (클릭 시 해제)` : '빈 슬롯'}
                  className="hex-btn"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 6,
                    padding: 0,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 800,
                    borderColor: item ? item.color : 'rgba(200, 170, 110, 0.2)',
                    color: item ? item.color : '#465366',
                    cursor: item ? 'pointer' : 'default',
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

            <div style={{ width: 1, height: 32, background: 'rgba(200,170,110,0.3)', margin: '0 4px' }} />

            <span style={{ fontSize: 11, color: '#f2c94c', marginRight: 2 }}>신발</span>
            <button
              onClick={() => activeBoot && onSetBoots(null)}
              disabled={!activeBoot}
              title={activeBoot ? `${activeBoot.name} (클릭 시 해제)` : '전용 신발 슬롯'}
              className="hex-btn"
              style={{
                width: 44,
                height: 40,
                borderRadius: 6,
                padding: 0,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                fontWeight: 800,
                borderColor: activeBoot ? activeBoot.color : 'rgba(242, 201, 76, 0.35)',
                color: activeBoot ? activeBoot.color : '#6d7a8c',
                cursor: activeBoot ? 'pointer' : 'default',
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

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            {ITEM_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => onApplyPreset(preset.boots, preset.items)}
                className="hex-btn hex-btn-gold-active"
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
                <Package size={12} />
                {preset.name}
              </button>
            ))}
            <button
              onClick={() => onApplyPreset(null, [])}
              className="hex-btn"
              style={{
                padding: '5px 8px',
                borderRadius: 6,
                fontSize: 11,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                color: '#ff7b89',
              }}
            >
              <Trash2 size={12} />
              초기화
            </button>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
              <Search
                size={14}
                color="#8e9bae"
                style={{ position: 'absolute', left: 10, pointerEvents: 'none' }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="아이템 DB 검색 (예: 구인수, 경계, 피바라기, 징수, 가시 갑옷, 란두인...)"
                style={{
                  width: '100%',
                  padding: '7px 12px 7px 32px',
                  borderRadius: 7,
                  background: 'rgba(1, 10, 19, 0.85)',
                  border: '1px solid rgba(200, 170, 110, 0.35)',
                  color: '#f0e6d2',
                  fontSize: 12,
                  outline: 'none',
                }}
              />
            </div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                color: '#b4c0cf',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <input
                type="checkbox"
                checked={onlyCompleted}
                onChange={(e) => setOnlyCompleted(e.target.checked)}
                style={{ accentColor: '#0ac8b9' }}
              />
              완성템 위주 (2000g+)
            </label>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {ITEM_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`hex-btn ${category === cat.id ? 'hex-btn-active' : ''}`}
                style={{ padding: '4px 9px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content: Boots Section + Regular DB Items */}
        <div
          className="hex-scroll"
          style={{ flex: 1, overflowY: 'auto', paddingRight: 4, display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {/* Dedicated Boots Section */}
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: '#f2c94c',
                marginBottom: 6,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Footprints size={14} />
              전용 신발 슬롯 ({allBoots.length}종 · 일반 6칸과 별도 적용)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
              {allBoots.map((boot) => {
                const active = equippedBoots === boot.id;
                return (
                  <button
                    key={boot.id}
                    onClick={() => onSetBoots(active ? null : boot.id)}
                    className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                    style={{
                      textAlign: 'left',
                      padding: '7px 8px',
                      borderRadius: 8,
                      borderColor: active ? boot.color : 'rgba(200, 170, 110, 0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 5,
                        overflow: 'hidden',
                        flexShrink: 0,
                        border: `1px solid ${boot.color}88`,
                        background: '#0a1424',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 9,
                        fontWeight: 800,
                        color: boot.color,
                      }}
                    >
                      {boot.iconUrl ? (
                        <img
                          src={boot.iconUrl}
                          alt={boot.name}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        boot.shortName.slice(0, 3)
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          color: boot.color,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {boot.name}
                      </div>
                      <div
                        style={{
                          fontSize: 9,
                          color: '#b4c0cf',
                          lineHeight: 1.3,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {boot.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Regular 6-slot DB Item Grid */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#0ac8b9', marginBottom: 6 }}>
              일반 아이템 DB ({filteredItems.length}종 표시 · {equippedItems.length}/6 장착)
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 8,
              }}
            >
              {filteredItems.map((item) => {
                const count = equippedItems.filter((x) => x === item.id).length;
                const full = equippedItems.length >= 6;
                return (
                  <button
                    key={item.id}
                    onClick={() => !full && onEquipItem(item.id)}
                    disabled={full}
                    className="hex-btn"
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: 8,
                      borderColor: count > 0 ? item.color : 'rgba(200, 170, 110, 0.25)',
                      opacity: full ? 0.65 : 1,
                      display: 'flex',
                      gap: 9,
                      alignItems: 'flex-start',
                    }}
                  >
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 6,
                        overflow: 'hidden',
                        flexShrink: 0,
                        border: `1px solid ${item.color}88`,
                        background: '#0a1424',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                        fontWeight: 800,
                        color: item.color,
                      }}
                    >
                      {item.iconUrl ? (
                        <img
                          src={item.iconUrl}
                          alt={item.name}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        item.shortName
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: item.color,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.passiveKey && <Sparkles size={11} color="#f2c94c" />}
                          {item.name}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                          {item.gold ? (
                            <span style={{ fontSize: 10, color: '#c8aa6e', fontWeight: 700 }}>{item.gold}g</span>
                          ) : null}
                          {count > 0 && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 800,
                                padding: '1px 5px',
                                borderRadius: 999,
                                background: 'rgba(10, 200, 185, 0.22)',
                                color: '#0ac8b9',
                              }}
                            >
                              ×{count}
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 10 }}>
                        {item.ad > 0 && <span style={{ color: '#ff944d' }}>AD +{item.ad}</span>}
                        {(item.ap ?? 0) > 0 && <span style={{ color: '#c084fc' }}>AP +{item.ap}</span>}
                        {item.asPct > 0 && <span style={{ color: '#0ac8b9' }}>공속 +{item.asPct}%</span>}
                        {item.critPct > 0 && <span style={{ color: '#ffd166' }}>치명 +{item.critPct}%</span>}
                        {(item.hp ?? 0) > 0 && <span style={{ color: '#2ecc71' }}>체력 +{item.hp}</span>}
                        {(item.armor ?? 0) > 0 && <span style={{ color: '#66b3ff' }}>방어 +{item.armor}</span>}
                        {(item.mr ?? 0) > 0 && <span style={{ color: '#b76cff' }}>마저 +{item.mr}</span>}
                        {item.msPct > 0 && <span style={{ color: '#52e5ff' }}>이속 +{item.msPct}%</span>}
                        {item.lifestealPct > 0 && <span style={{ color: '#ff6b81' }}>흡혈 +{item.lifestealPct}%</span>}
                        {(item.abilityHaste ?? 0) > 0 && (
                          <span style={{ color: '#94a3b8' }}>가속 +{item.abilityHaste}</span>
                        )}
                        {item.armorPenPct > 0 && <span style={{ color: '#f87171' }}>방관 +{item.armorPenPct}%</span>}
                        {(item.lethality ?? 0) > 0 && (
                          <span style={{ color: '#fb7185' }}>물관 +{item.lethality}</span>
                        )}
                        {item.onHitMagic > 0 && <span style={{ color: '#b76cff' }}>적중 +{item.onHitMagic}</span>}
                      </div>

                      {item.passiveDesc && (
                        <div
                          style={{
                            fontSize: 10,
                            color: '#9aa8b8',
                            lineHeight: 1.3,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {item.passiveTitle ? <strong style={{ color: '#d4dce6' }}>{item.passiveTitle}: </strong> : null}
                          {item.passiveDesc}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
