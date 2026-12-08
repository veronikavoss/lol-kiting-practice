import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sliders,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { getChampionSpec, getLolDbStatus } from '../data/lolDb';
import { CHAMPION_SPECS, KEYSTONE_RUNES } from '../game/constants';
import { computeEnemyStats } from '../game/statCalculator';
import { ChampionId, GameRunState, GameSettings, ItemId } from '../types/game';

interface SandboxControlsProps {
  settings: GameSettings;
  gameState: GameRunState;
  onStartGame: () => void;
  onPauseToReady: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetCooldowns: () => void;
  onOpenShop: () => void;
  onOpenRunes: () => void;
  onOpenPlayerPicker: () => void;
  onOpenEnemyConfig: () => void;
  onToggleGuinsoo: () => void;
}

export const SandboxControls: React.FC<SandboxControlsProps> = ({
  settings,
  gameState,
  onStartGame,
  onPauseToReady,
  onUpdateSettings,
  onResetCooldowns,
  onOpenShop,
  onOpenRunes,
  onOpenPlayerPicker,
  onOpenEnemyConfig,
  onToggleGuinsoo,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const playerSpec = getChampionSpec(settings.championId);
  const enemySpec = getChampionSpec(settings.enemyConfig.championId);
  const enemyStats = computeEnemyStats(
    enemySpec,
    settings.enemyConfig.level,
    settings.enemyConfig.equippedBoots,
    settings.enemyConfig.equippedItems
  );
  const dbStatus = getLolDbStatus();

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
        width: 278,
        maxHeight: 'calc(100vh - 30px)',
        overflowY: 'auto',
        borderRadius: 10,
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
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

      {/* Start / Pause Control */}
      {gameState === 'ready' ? (
        <button
          onClick={onStartGame}
          className="hex-btn"
          style={{
            padding: '8px 10px',
            borderRadius: 7,
            fontSize: 12,
            fontWeight: 900,
            background: 'linear-gradient(135deg, #0ac8b9, #067880)',
            borderColor: '#52f2e4',
            color: '#04121b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Play size={14} fill="#04121b" />
          전투 시작
        </button>
      ) : (
        <button
          onClick={onPauseToReady}
          className="hex-btn"
          style={{
            padding: '6px 10px',
            borderRadius: 7,
            fontSize: 11,
            fontWeight: 700,
            borderColor: 'rgba(242, 201, 76, 0.45)',
            color: '#f2c94c',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
          }}
        >
          <RotateCcw size={12} />
          대기 상태로 리셋
        </button>
      )}

      {/* Mode Switcher */}
      <div>
        <div style={{ fontSize: 11, color: '#9aa8b8', marginBottom: 4 }}>연습 모드</div>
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

      {/* Player Champion Picker (3 Signature + Full DB Picker) */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11,
            color: '#9aa8b8',
            marginBottom: 5,
          }}
        >
          <span>내 챔피언</span>
          <strong style={{ color: playerSpec.accentColor }}>
            {playerSpec.name} {!playerSpec.isSignature ? '(DB)' : ''}
          </strong>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4 }}>
          {(['jinx', 'kogmaw', 'vayne'] as ChampionId[]).map((cid) => {
            const c = CHAMPION_SPECS[cid];
            const active = settings.championId === cid;
            return (
              <button
                key={cid}
                onClick={() => onUpdateSettings({ championId: cid })}
                className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                style={{
                  padding: '5px 4px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  borderColor: active ? c.accentColor : undefined,
                }}
                title={c.roleTag}
              >
                {c.name}
              </button>
            );
          })}
        </div>
        <button
          onClick={onOpenPlayerPicker}
          className="hex-btn"
          style={{
            width: '100%',
            marginTop: 5,
            padding: '5px 8px',
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            borderColor: !playerSpec.isSignature ? '#0ac8b9' : 'rgba(200, 170, 110, 0.35)',
            color: !playerSpec.isSignature ? '#0ac8b9' : '#f0e6d2',
          }}
        >
          <Users size={12} />
          전체 챔피언 DB 선택 ({dbStatus.championCount}명)
        </button>
        <div style={{ fontSize: 10, color: '#8e9bae', marginTop: 4 }}>{playerSpec.roleTag}</div>
      </div>

      {/* Player Level (1 ~ 18) */}
      <div
        style={{
          padding: '8px 9px',
          borderRadius: 7,
          background: 'rgba(1, 10, 19, 0.6)',
          border: '1px solid rgba(200, 170, 110, 0.22)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
          <span style={{ color: '#b4c0cf', fontWeight: 700 }}>내 챔피언 레벨</span>
          <strong style={{ color: '#f2c94c' }}>LV {settings.playerLevel}</strong>
        </div>
        <input
          type="range"
          className="hex-slider"
          min={1}
          max={18}
          step={1}
          value={settings.playerLevel}
          onChange={(e) => onUpdateSettings({ playerLevel: parseInt(e.target.value, 10) })}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, gap: 3 }}>
          {[1, 6, 11, 16, 18].map((lv) => (
            <button
              key={lv}
              onClick={() => onUpdateSettings({ playerLevel: lv })}
              className={`hex-btn ${settings.playerLevel === lv ? 'hex-btn-gold-active' : ''}`}
              style={{ flex: 1, padding: '2px 0', borderRadius: 4, fontSize: 10, fontWeight: 700 }}
            >
              {lv}
            </button>
          ))}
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
            DB 상점 ({settings.equippedItems.length}/6{settings.equippedBoots ? '+신' : ''})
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

      {/* Stat Calculation Mode (Real Level+Items vs Manual AS/MS Practice) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
          <button
            onClick={() => onUpdateSettings({ useManualStatOverride: false })}
            className={`hex-btn ${!settings.useManualStatOverride ? 'hex-btn-active' : ''}`}
            style={{ padding: '4px 4px', borderRadius: 5, fontSize: 10, fontWeight: 700 }}
          >
            실제 레벨·템 스탯
          </button>
          <button
            onClick={() => onUpdateSettings({ useManualStatOverride: true })}
            className={`hex-btn ${settings.useManualStatOverride ? 'hex-btn-gold-active' : ''}`}
            style={{ padding: '4px 4px', borderRadius: 5, fontSize: 10, fontWeight: 700 }}
          >
            수동 공속·이속 연습
          </button>
        </div>

        {settings.useManualStatOverride && (
          <>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                <span style={{ color: '#b4c0cf' }}>수동 기본 공속 (AS)</span>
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
                <span style={{ color: '#b4c0cf' }}>수동 기본 이속 (MS)</span>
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
          </>
        )}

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

      {/* Sandbox Custom Enemy Champion + Preset Spawns */}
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
          <div style={{ fontSize: 11, color: '#ff7b89', fontWeight: 700 }}>적 챔피언 설정 (DB · 레벨 · 아이템)</div>

          <button
            onClick={onOpenEnemyConfig}
            className="hex-btn"
            style={{
              padding: '8px 10px',
              borderRadius: 7,
              textAlign: 'left',
              borderColor: settings.enemyConfig.enabled
                ? 'rgba(232, 64, 87, 0.65)'
                : 'rgba(200, 170, 110, 0.25)',
              background: settings.enemyConfig.enabled
                ? 'rgba(232, 64, 87, 0.12)'
                : undefined,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                overflow: 'hidden',
                border: '1px solid #e84057',
                background: '#1a0c12',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {enemySpec.iconUrl ? (
                <img
                  src={enemySpec.iconUrl}
                  alt={enemySpec.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ fontSize: 10, fontWeight: 800, color: '#ff7b89' }}>
                  {enemySpec.name.slice(0, 2)}
                </span>
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#f0e6d2' }}>
                Lv.{settings.enemyConfig.level} {enemySpec.name}{' '}
                {!settings.enemyConfig.enabled && <span style={{ color: '#8e9bae' }}>(꺼짐)</span>}
              </div>
              <div style={{ fontSize: 10, color: '#b4c0cf' }}>
                HP {enemyStats.maxHp} · 방 {enemyStats.armor} · 템 {settings.enemyConfig.equippedItems.length}/6
              </div>
            </div>
          </button>

          <div style={{ fontSize: 10, color: '#9aa8b8', marginTop: 2 }}>추가 스폰 대상</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
            {[
              { key: 'spawnDummy' as const, label: '훈련 허수아비' },
              { key: 'spawnBruiser' as const, label: '추가 브루저' },
              { key: 'spawnMage' as const, label: '추가 메이지' },
              { key: 'spawnAdc' as const, label: '추가 원딜' },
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
