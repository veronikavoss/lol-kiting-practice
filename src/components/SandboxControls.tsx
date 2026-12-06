import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sliders,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { CHAMPION_SPECS, KEYSTONE_RUNES } from '../game/constants';
import { ChampionId, GameSettings, ItemId } from '../types/game';

interface SandboxControlsProps {
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetCooldowns: () => void;
  onOpenShop: () => void;
  onOpenRunes: () => void;
  onToggleGuinsoo: () => void;
}

export const SandboxControls: React.FC<SandboxControlsProps> = ({
  settings,
  onUpdateSettings,
  onResetCooldowns,
  onOpenShop,
  onOpenRunes,
  onToggleGuinsoo,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <button
        data-hud="true"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={() => setCollapsed(false)}
        className="hex-panel hex-btn"
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          zIndex: 25,
          padding: '8px 12px',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        <Sliders size={14} color="#c8aa6e" />
        <span>설정 열기</span>
        <ChevronRight size={14} />
      </button>
    );
  }

  return (
    <div
      data-hud="true"
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className="hex-panel hex-scroll"
      style={{
        position: 'absolute',
        top: 14,
        left: 14,
        zIndex: 25,
        width: 274,
        maxHeight: 'calc(100vh - 30px)',
        overflowY: 'auto',
        borderRadius: 10,
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 11,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(200, 170, 110, 0.25)',
          paddingBottom: 7,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sliders size={15} color="#c8aa6e" />
          <span style={{ fontSize: 13, fontWeight: 800, color: '#f0e6d2' }}>카이팅 훈련실</span>
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="hex-btn"
          style={{ padding: '3px 6px', borderRadius: 4, display: 'flex', alignItems: 'center' }}
          title="패널 접기"
        >
          <ChevronLeft size={14} />
        </button>
      </div>

      {/* Mode Switcher */}
      <div>
        <div style={{ fontSize: 11, color: '#9aa8b8', marginBottom: 5 }}>연습 모드</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <button
            onClick={() => onUpdateSettings({ mode: 'sandbox' })}
            className={`hex-btn ${settings.mode === 'sandbox' ? 'hex-btn-active' : ''}`}
            style={{
              padding: '6px 8px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
            }}
          >
            <Swords size={13} />
            샌드박스
          </button>
          <button
            onClick={() => onUpdateSettings({ mode: 'challenge' })}
            className={`hex-btn ${settings.mode === 'challenge' ? 'hex-btn-gold-active' : ''}`}
            style={{
              padding: '6px 8px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
            }}
          >
            <Trophy size={13} />
            챌린지
          </button>
        </div>
      </div>

      {/* Champion Picker */}
      <div>
        <div style={{ fontSize: 11, color: '#9aa8b8', marginBottom: 5 }}>원거리 챔피언 (3종)</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
          {(['jinx', 'kogmaw', 'vayne'] as ChampionId[]).map((cid) => {
            const c = CHAMPION_SPECS[cid];
            const active = settings.championId === cid;
            return (
              <button
                key={cid}
                onClick={() => onUpdateSettings({ championId: cid })}
                className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                style={{
                  padding: '6px 4px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  borderColor: active ? c.accentColor : undefined,
                }}
                title={c.roleTag}
              >
                {c.name.replace('형', '')}
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: 10, color: '#8e9bae', marginTop: 4 }}>
          {CHAMPION_SPECS[settings.championId].roleTag}
        </div>
      </div>

      {/* Quick Item Shop, Guinsoo Shortcut & Rune Simulator */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
          <button
            onClick={onOpenShop}
            className="hex-btn hex-btn-gold-active"
            style={{
              padding: '6px 6px',
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            <ShoppingBag size={12} />
            아이템 ({settings.equippedItems.length}/6{settings.equippedBoots ? '+신' : ''})
          </button>
          <button
            onClick={onToggleGuinsoo}
            className={`hex-btn ${settings.equippedItems.includes('guinsoo' as ItemId) ? 'hex-btn-active' : ''}`}
            style={{
              padding: '6px 6px',
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              borderColor: settings.equippedItems.includes('guinsoo' as ItemId) ? '#ff6b4a' : undefined,
            }}
          >
            <Flame size={12} color="#ff6b4a" />
            구인수 장착
          </button>
        </div>

        <button
          onClick={onOpenRunes}
          className="hex-btn"
          style={{
            padding: '6px 8px',
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            borderColor: 'rgba(242, 201, 76, 0.5)',
            color: '#f2c94c',
          }}
        >
          <Sparkles size={12} />
          룬 설정: {KEYSTONE_RUNES.find((k) => k.id === settings.runes.keystone)?.name ?? '치명적 속도'}
        </button>
      </div>

      {/* Stat Sliders */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
            <span style={{ color: '#b4c0cf' }}>기본 공격 속도 (AS)</span>
            <strong style={{ color: '#0ac8b9' }}>{settings.attackSpeed.toFixed(2)}</strong>
          </div>
          <input
            type="range"
            className="hex-slider"
            min={1.0}
            max={5.5}
            step={0.05}
            value={settings.attackSpeed}
            onChange={(e) => onUpdateSettings({ attackSpeed: parseFloat(e.target.value) })}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, gap: 4 }}>
            {[1.8, 2.5, 3.5, 5.0].map((preset) => (
              <button
                key={preset}
                onClick={() => onUpdateSettings({ attackSpeed: preset })}
                className="hex-btn"
                style={{ flex: 1, padding: '2px 0', borderRadius: 4, fontSize: 10 }}
              >
                {preset.toFixed(1)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
            <span style={{ color: '#b4c0cf' }}>이동 속도 (MS)</span>
            <strong style={{ color: '#2ecc71' }}>{settings.moveSpeed}</strong>
          </div>
          <input
            type="range"
            className="hex-slider"
            min={300}
            max={550}
            step={5}
            value={settings.moveSpeed}
            onChange={(e) => onUpdateSettings({ moveSpeed: parseInt(e.target.value, 10) })}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
            <span style={{ color: '#b4c0cf' }}>사거리 보정</span>
            <strong style={{ color: '#f2c94c' }}>
              {settings.rangeBonus >= 0 ? `+${settings.rangeBonus}` : settings.rangeBonus}
            </strong>
          </div>
          <input
            type="range"
            className="hex-slider"
            min={-100}
            max={250}
            step={10}
            value={settings.rangeBonus}
            onChange={(e) => onUpdateSettings({ rangeBonus: parseInt(e.target.value, 10) })}
          />
        </div>
      </div>

      {/* Sandbox Enemy AI & Minion Controls */}
      {settings.mode === 'sandbox' && (
        <div
          style={{
            borderTop: '1px solid rgba(200, 170, 110, 0.2)',
            paddingTop: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ fontSize: 11, color: '#9aa8b8' }}>상대 AI · 미니언 스폰</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
            {[
              { key: 'spawnBruiser' as const, label: '돌진 브루저' },
              { key: 'spawnMage' as const, label: '스킬샷 메이지' },
              { key: 'spawnAdc' as const, label: '맞딜 원딜' },
              { key: 'spawnDummy' as const, label: '훈련 허수아비' },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => onUpdateSettings({ [item.key]: !settings[item.key] })}
                className={`hex-btn ${settings[item.key] ? 'hex-btn-active' : ''}`}
                style={{ padding: '5px 6px', borderRadius: 5, fontSize: 11, fontWeight: 600 }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginTop: 2 }}>
            <button
              onClick={() => onUpdateSettings({ minionWaveEnabled: !settings.minionWaveEnabled })}
              className={`hex-btn ${settings.minionWaveEnabled ? 'hex-btn-gold-active' : ''}`}
              style={{ padding: '5px 6px', borderRadius: 5, fontSize: 11 }}
            >
              미니언 웨이브
            </button>
            <button
              onClick={() => onUpdateSettings({ godMode: !settings.godMode })}
              className={`hex-btn ${settings.godMode ? 'hex-btn-gold-active' : ''}`}
              style={{
                padding: '5px 6px',
                borderRadius: 5,
                fontSize: 11,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              <Shield size={12} />
              무적 모드
            </button>
          </div>

          <button
            onClick={onResetCooldowns}
            className="hex-btn"
            style={{
              padding: '6px 8px',
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
            }}
          >
            <RefreshCw size={12} color="#0ac8b9" />
            스킬/체력 쿨타임 초기화
          </button>
        </div>
      )}

      {/* Convenience & Helper Options */}
      <div
        style={{
          borderTop: '1px solid rgba(200, 170, 110, 0.2)',
          paddingTop: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          fontSize: 11,
        }}
      >
        <div style={{ color: '#9aa8b8', marginBottom: 2 }}>조작 & 피드백 옵션</div>
        {[
          { key: 'autoAttackEnabled' as const, label: '자동 공격 유지 (LoL 기본)' },
          { key: 'showRhythmBar' as const, label: '선딜/후딜 리듬 바 표시' },
          { key: 'alwaysShowRange' as const, label: '공격 사거리 항상 표시' },
          { key: 'attackMoveOnCursor' as const, label: '커서 근처 우선 타겟팅' },
          { key: 'edgePanEnabled' as const, label: '화면 가장자리 카메라 이동' },
        ].map((opt) => (
          <label
            key={opt.key}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              padding: '2px 0',
              color: '#d4dce6',
            }}
          >
            <span>{opt.label}</span>
            <input
              type="checkbox"
              checked={settings[opt.key]}
              onChange={(e) => onUpdateSettings({ [opt.key]: e.target.checked })}
              style={{ accentColor: '#0ac8b9', cursor: 'pointer' }}
            />
          </label>
        ))}

        <div style={{ marginTop: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#9aa8b8', marginBottom: 2 }}>
            <span>효과음 볼륨</span>
            <span>{settings.muted ? '음소거' : `${Math.round(settings.volume * 100)}%`}</span>
          </div>
          <input
            type="range"
            className="hex-slider"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            onChange={(e) => onUpdateSettings({ volume: parseFloat(e.target.value), muted: false })}
          />
        </div>
      </div>
    </div>
  );
};
