import React, { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, X } from 'lucide-react';
import { DEFAULT_KEYBINDS, formatKeyCodeLabel } from '../game/constants';
import { KeyBindings, TargetChampOnlyMode } from '../types/game';

interface KeybindModalProps {
  open: boolean;
  keybinds: KeyBindings;
  targetChampOnlyMode: TargetChampOnlyMode;
  onChangeKeybinds: (next: KeyBindings) => void;
  onChangeTargetChampMode: (mode: TargetChampOnlyMode) => void;
  onClose: () => void;
}

const KEY_ITEMS: Array<{ key: keyof KeyBindings; label: string; desc: string }> = [
  { key: 'attackMove', label: '공격 이동 (사거리 표시 + 좌클릭)', desc: '기본 A' },
  { key: 'attackMoveClick', label: '즉시 공격 이동 (클릭 생략)', desc: '기본 X' },
  { key: 'stop', label: '정지 (S)', desc: '이동 및 공격 중단' },
  { key: 'targetChampionsOnly', label: '챔피언만 조준', desc: '미니언 오클릭 방지' },
  { key: 'skillQ', label: '스킬 Q', desc: '무기전환 / 부식성침 / 구르기' },
  { key: 'skillW', label: '스킬 W', desc: '빠직 / 생체마법폭격 / 은화살' },
  { key: 'skillE', label: '스킬 E', desc: '덫 / 분비물 / 선고' },
  { key: 'skillR', label: '스킬 R (궁극기)', desc: '초토화 로켓 / 살아있는 곡사포 / 결전의 시간' },
  { key: 'spellD', label: '소환사 주문 D (유체화)', desc: '이동 속도 +40%' },
  { key: 'spellF', label: '소환사 주문 F (점멸)', desc: '커서 방향 순간이동' },
  { key: 'toggleCameraLock', label: '카메라 잠금 토글', desc: '기본 Y' },
  { key: 'centerCamera', label: '내 챔피언 중심 (홀드)', desc: '기본 Space' },
  {
    key: 'spawnDummy',
    label: '훈련 허수아비 배치',
    desc: '커서에 투명 허수아비 표시 후 좌클릭 생성 (최대 5마리, 기본 T)',
  },
];

export const KeybindModal: React.FC<KeybindModalProps> = ({
  open,
  keybinds,
  targetChampOnlyMode,
  onChangeKeybinds,
  onChangeTargetChampMode,
  onClose,
}) => {
  const [listeningKey, setListeningKey] = useState<keyof KeyBindings | null>(null);

  useEffect(() => {
    if (!open || !listeningKey) return;

    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningKey(null);
        return;
      }
      onChangeKeybinds({ ...keybinds, [listeningKey]: e.code });
      setListeningKey(null);
    };

    const handleMouse = (e: MouseEvent) => {
      if (e.button === 3 || e.button === 4) {
        e.preventDefault();
        e.stopPropagation();
        onChangeKeybinds({ ...keybinds, [listeningKey]: `Mouse${e.button}` });
        setListeningKey(null);
      }
    };

    window.addEventListener('keydown', handleKey, true);
    window.addEventListener('mousedown', handleMouse, true);
    return () => {
      window.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('mousedown', handleMouse, true);
    };
  }, [open, listeningKey, keybinds, onChangeKeybinds]);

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
        zIndex: 50,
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
          width: 470,
          maxHeight: '86vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 12,
          padding: '18px 20px',
        }}
      >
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
            <Keyboard size={18} color="#c8aa6e" />
            <span style={{ fontSize: 15, fontWeight: 800 }}>단축키 & 조작 설정</span>
          </div>
          <button
            onClick={onClose}
            className="hex-btn"
            style={{ padding: 4, borderRadius: 6, display: 'flex' }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ fontSize: 11, color: '#9aa8b8', marginBottom: 10 }}>
          원하는 항목을 클릭한 뒤 새 키나 <strong>마우스 사이드 버튼(M4/M5)</strong>을 누르세요. (취소: ESC)
        </div>

        {/* Target Champions Only toggle vs hold */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 10px',
            borderRadius: 6,
            background: 'rgba(1, 10, 19, 0.65)',
            border: '1px solid rgba(200, 170, 110, 0.22)',
            marginBottom: 10,
            fontSize: 12,
          }}
        >
          <span>챔피언만 조준 방식</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => onChangeTargetChampMode('toggle')}
              className={`hex-btn ${targetChampOnlyMode === 'toggle' ? 'hex-btn-active' : ''}`}
              style={{ padding: '4px 10px', borderRadius: 5, fontSize: 11 }}
            >
              토글
            </button>
            <button
              onClick={() => onChangeTargetChampMode('hold')}
              className={`hex-btn ${targetChampOnlyMode === 'hold' ? 'hex-btn-active' : ''}`}
              style={{ padding: '4px 10px', borderRadius: 5, fontSize: 11 }}
            >
              홀드(누르는 동안)
            </button>
          </div>
        </div>

        <div
          className="hex-scroll"
          style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 4 }}
        >
          {KEY_ITEMS.map((item) => {
            const isListening = listeningKey === item.key;
            return (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 10px',
                  borderRadius: 6,
                  background: 'rgba(1, 10, 19, 0.6)',
                  border: '1px solid rgba(200, 170, 110, 0.16)',
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#f0e6d2' }}>{item.label}</div>
                  <div style={{ fontSize: 10, color: '#8e9bae' }}>{item.desc}</div>
                </div>
                <button
                  onClick={() => setListeningKey(item.key)}
                  className={`hex-btn ${isListening ? 'hex-btn-active' : ''}`}
                  style={{ minWidth: 88, padding: '5px 10px', borderRadius: 5, fontSize: 12, fontWeight: 700 }}
                >
                  {isListening ? '입력 대기...' : formatKeyCodeLabel(keybinds[item.key])}
                </button>
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 14,
            paddingTop: 10,
            borderTop: '1px solid rgba(200, 170, 110, 0.25)',
          }}
        >
          <button
            onClick={() => onChangeKeybinds({ ...DEFAULT_KEYBINDS })}
            className="hex-btn"
            style={{
              padding: '7px 12px',
              borderRadius: 6,
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <RotateCcw size={13} />
            기본값 복원
          </button>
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
