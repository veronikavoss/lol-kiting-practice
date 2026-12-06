import React from 'react';
import { Package, ShoppingBag, Trash2, X } from 'lucide-react';
import { ITEM_CATALOG, ITEM_LIST, ITEM_PRESETS } from '../game/constants';
import { ItemId } from '../types/game';

interface ItemShopModalProps {
  open: boolean;
  equippedItems: ItemId[];
  onEquipItem: (id: ItemId) => void;
  onRemoveItemAt: (index: number) => void;
  onApplyPreset: (items: ItemId[]) => void;
  onClose: () => void;
}

export const ItemShopModal: React.FC<ItemShopModalProps> = ({
  open,
  equippedItems,
  onEquipItem,
  onRemoveItemAt,
  onApplyPreset,
  onClose,
}) => {
  if (!open) return null;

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
          width: 680,
          maxWidth: '94vw',
          maxHeight: '88vh',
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
            <span style={{ fontSize: 16, fontWeight: 800 }}>아이템 상점 & 빌드 설정 (최대 6칸)</span>
          </div>
          <button
            onClick={onClose}
            className="hex-btn"
            style={{ padding: 4, borderRadius: 6, display: 'flex' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Equipped 6 slots & Presets */}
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
            <span style={{ fontSize: 11, color: '#9aa8b8', marginRight: 4 }}>장착 슬롯</span>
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
                    width: 44,
                    height: 44,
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
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {ITEM_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => onApplyPreset(preset.items)}
                className="hex-btn hex-btn-gold-active"
                style={{
                  padding: '6px 10px',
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
              onClick={() => onApplyPreset([])}
              className="hex-btn"
              style={{
                padding: '6px 9px',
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

        {/* Item Grid */}
        <div
          className="hex-scroll"
          style={{
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 8,
            paddingRight: 4,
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
                  padding: '10px 12px',
                  borderRadius: 8,
                  borderColor: count > 0 ? item.color : 'rgba(200, 170, 110, 0.25)',
                  opacity: full ? 0.65 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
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

                {/* Stat chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 10 }}>
                  {item.ad > 0 && <span style={{ color: '#ff944d' }}>공격력 +{item.ad}</span>}
                  {item.asPct > 0 && <span style={{ color: '#0ac8b9' }}>공속 +{item.asPct}%</span>}
                  {item.critPct > 0 && <span style={{ color: '#ffd166' }}>치명타 +{item.critPct}%</span>}
                  {item.msFlat > 0 && <span style={{ color: '#2ecc71' }}>이속 +{item.msFlat}</span>}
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
          <span>아이템을 클릭하면 장착되고, 상단 슬롯을 클릭하면 해제됩니다.</span>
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
