import React from 'react';
import { Footprints, Package, ShoppingBag, Trash2, X } from 'lucide-react';
import { BOOTS_CATALOG, BOOTS_LIST, ITEM_CATALOG, ITEM_LIST, ITEM_PRESETS } from '../game/constants';
import { BootsId, ItemId } from '../types/game';

interface ItemShopModalProps {
  open: boolean;
  equippedBoots: BootsId | null;
  equippedItems: ItemId[];
  onSetBoots: (id: BootsId | null) => void;
  onEquipItem: (id: ItemId) => void;
  onRemoveItemAt: (index: number) => void;
  onApplyPreset: (boots: BootsId | null, items: ItemId[]) => void;
  onClose: () => void;
}

export const ItemShopModal: React.FC<ItemShopModalProps> = ({
  open,
  equippedBoots,
  equippedItems,
  onSetBoots,
  onEquipItem,
  onRemoveItemAt,
  onApplyPreset,
  onClose,
}) => {
  if (!open) return null;

  const activeBoot = equippedBoots ? BOOTS_CATALOG[equippedBoots] : null;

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
        zIndex: 55,
        background: 'rgba(2, 6, 12, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="hex-panel"
        style={{
          width: 720,
          maxWidth: '94vw',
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
            <ShoppingBag size={18} color="#f2c94c" />
            <span style={{ fontSize: 16, fontWeight: 800 }}>
              아이템 상점 & 빌드 (전용 신발 1칸 + 일반 아이템 6칸)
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
            padding: '10px 12px',
            borderRadius: 8,
            background: 'rgba(1, 10, 19, 0.75)',
            border: '1px solid rgba(200, 170, 110, 0.28)',
            marginBottom: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: '#9aa8b8', marginRight: 2 }}>일반 6칸</span>
            {Array.from({ length: 6 }).map((_, idx) => {
              const id = equippedItems[idx];
              const item = id ? ITEM_CATALOG[id] : null;
              return (
                <button
                  key={idx}
                  onClick={() => item && onRemoveItemAt(idx)}
                  disabled={!item}
                  title={item ? `${item.name} (클릭 시 해제)` : '빈 슬롯'}
                  className="hex-btn"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 6,
                    padding: 2,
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
                  {item ? item.shortName : `${idx + 1}`}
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
                width: 48,
                height: 42,
                borderRadius: 6,
                padding: 2,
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
              {activeBoot ? activeBoot.shortName : <Footprints size={14} />}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            {ITEM_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => onApplyPreset(preset.boots, preset.items)}
                className="hex-btn hex-btn-gold-active"
                style={{
                  padding: '5px 9px',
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

        {/* Scrollable Content: Boots Section + Regular Items */}
        <div className="hex-scroll" style={{ overflowY: 'auto', paddingRight: 4, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Dedicated Boots Section */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#f2c94c', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Footprints size={14} />
              원딜 전용 특수 신발 슬롯 (1종 선택 — 일반 6칸과 별도 적용)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 7 }}>
              {BOOTS_LIST.map((boot) => {
                const active = equippedBoots === boot.id;
                return (
                  <button
                    key={boot.id}
                    onClick={() => onSetBoots(active ? null : boot.id)}
                    className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: 8,
                      borderColor: active ? boot.color : 'rgba(200, 170, 110, 0.25)',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 800, color: boot.color, marginBottom: 3 }}>
                      {boot.name}
                    </div>
                    <div style={{ fontSize: 10, color: '#b4c0cf', lineHeight: 1.35 }}>{boot.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Regular 6-slot Item Grid */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#0ac8b9', marginBottom: 6 }}>
              일반 아이템 (신발 제외 최대 6개 장착 · {equippedItems.length}/6)
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 8,
              }}
            >
              {ITEM_LIST.map((item) => {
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
                      padding: '9px 11px',
                      borderRadius: 8,
                      borderColor: count > 0 ? item.color : 'rgba(200, 170, 110, 0.25)',
                      opacity: full ? 0.65 : 1,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: item.color }}>{item.name}</span>
                      {count > 0 && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '1px 6px',
                            borderRadius: 999,
                            background: 'rgba(10, 200, 185, 0.22)',
                            color: '#0ac8b9',
                          }}
                        >
                          장착중 ({count})
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 10 }}>
                      {item.ad > 0 && <span style={{ color: '#ff944d' }}>공격력 +{item.ad}</span>}
                      {item.asPct > 0 && <span style={{ color: '#0ac8b9' }}>공속 +{item.asPct}%</span>}
                      {item.critPct > 0 && <span style={{ color: '#ffd166' }}>치명타 +{item.critPct}%</span>}
                      {item.msPct > 0 && <span style={{ color: '#2ecc71' }}>이속 +{item.msPct}%</span>}
                      {item.lifestealPct > 0 && <span style={{ color: '#ff6b81' }}>흡혈 +{item.lifestealPct}%</span>}
                      {item.onHitMagic > 0 && <span style={{ color: '#b76cff' }}>적중피해 +{item.onHitMagic}</span>}
                    </div>

                    {item.passiveDesc && (
                      <div style={{ fontSize: 10, color: '#9aa8b8', lineHeight: 1.35 }}>
                        <strong style={{ color: '#d4dce6' }}>{item.passiveTitle}:</strong> {item.passiveDesc}
                      </div>
                    )}
                  </button>
                );
              })}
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
          <span>신발은 전용 슬롯에 1개, 나머지 아이템은 최대 6개까지 장착할 수 있습니다.</span>
          <button
            onClick={onClose}
            className="hex-btn hex-btn-gold-active"
            style={{ padding: '7px 18px', borderRadius: 6, fontSize: 12, fontWeight: 800 }}
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
