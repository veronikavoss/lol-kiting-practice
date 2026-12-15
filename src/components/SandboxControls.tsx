import React, { useState } from 'react';
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Flame,
  Footprints,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sliders,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  getBootsSpec,
  getChampionSpec,
  getItemSpec,
  getRuneById,
  getRuneIconUrl,
  normalizeRuneConfig,
} from '../data/lolDb';
import { computeEnemyStats } from '../game/statCalculator';
import { BootsId, GameRunState, GameSettings, ItemId } from '../types/game';

interface SandboxControlsProps {
  settings: GameSettings;
  gameState: GameRunState;
  onStartGame: () => void;
  onPauseToReady: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetCooldowns: () => void;
  onOpenShop: () => void;
  onOpenEnemyShop: () => void;
  onRemovePlayerItemAt: (index: number) => void;
  onClearPlayerBoots: () => void;
  onRemoveEnemyItemAt: (index: number) => void;
  onClearEnemyBoots: () => void;
  onOpenRunes: () => void;
  onOpenEnemyRunes: () => void;
  onOpenPlayerPicker: () => void;
  onOpenEnemyPicker: () => void;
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
  onOpenEnemyShop,
  onRemovePlayerItemAt,
  onClearPlayerBoots,
  onRemoveEnemyItemAt,
  onClearEnemyBoots,
  onOpenRunes,
  onOpenEnemyRunes,
  onOpenPlayerPicker,
  onOpenEnemyPicker,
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
    settings.enemyConfig.equippedItems,
    settings.enemyConfig.runes
  );
  const playerRunes = normalizeRuneConfig(settings.runes);
  const enemyRunes = normalizeRuneConfig(settings.enemyConfig.runes);
  const playerKeystoneDef = getRuneById(playerRunes.primaryRunes[0]);
  const enemyKeystoneDef = getRuneById(enemyRunes.primaryRunes[0]);
  const playerKeystoneName = playerKeystoneDef?.name ?? '치명적 속도';
  const enemyKeystoneName = enemyKeystoneDef?.name ?? '집중 공격';

  const renderItemSetGrid = (
    items: ItemId[],
    bootsId: BootsId | null,
    disabled: boolean,
    accentBorder: string,
    onOpenTargetShop: () => void,
    onRemoveAt: (idx: number) => void,
    onClearBoots: () => void,
    ownerLabel: string
  ) => {
    const boot = bootsId ? getBootsSpec(bootsId) : null;
    return (
      <div
        style={{
          padding: '4px',
          borderRadius: 7,
          background: 'rgba(6, 13, 24, 0.78)',
          border: `1px solid ${disabled ? 'rgba(200, 170, 110, 0.18)' : accentBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          opacity: disabled ? 0.45 : 1,
        }}
        title={disabled ? `${ownerLabel} 배치 시 아이템을 설정할 수 있습니다` : `${ownerLabel} 아이템 (좌클릭: 상점 / 우클릭: 해제)`}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 26px)', gap: 2 }}>
          {Array.from({ length: 6 }).map((_, idx) => {
            const id = items[idx];
            const item = id ? getItemSpec(id) : null;
            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && onOpenTargetShop()}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!disabled && item) onRemoveAt(idx);
                }}
                title={
                  disabled
                    ? '적 챔피언 없음'
                    : item
                    ? `${item.name}\n좌클릭: 상점 열기 · 우클릭: 해제`
                    : `${ownerLabel} 빈 슬롯 · 클릭하여 상점 열기`
                }
                className="hex-btn"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 4,
                  padding: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 8,
                  fontWeight: 800,
                  color: item ? item.color : '#465366',
                  borderColor: item ? item.color : 'rgba(200, 170, 110, 0.25)',
                  cursor: disabled ? 'default' : 'pointer',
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
                    item.shortName.slice(0, 2)
                  )
                ) : (
                  ''
                )}
              </button>
            );
          })}
        </div>

        {/* Dedicated Tall Boots Slot */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && onOpenTargetShop()}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!disabled && boot) onClearBoots();
          }}
          title={
            disabled
              ? '적 챔피언 없음'
              : boot
              ? `${boot.name} (${boot.desc})\n좌클릭: 상점 열기 · 우클릭: 해제`
              : `${ownerLabel} 전용 신발 슬롯 · 클릭하여 상점 열기`
          }
          className="hex-btn"
          style={{
            width: 32,
            height: 54,
            borderRadius: 5,
            padding: boot?.iconUrl ? 0 : 2,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            fontSize: 8,
            fontWeight: 800,
            color: boot ? boot.color : '#6d7a8c',
            borderColor: boot ? boot.color : 'rgba(242, 201, 76, 0.32)',
            cursor: disabled ? 'default' : 'pointer',
            flexShrink: 0,
          }}
        >
          {boot?.iconUrl ? (
            <img
              src={boot.iconUrl}
              alt={boot.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <>
              <Footprints size={11} />
              <span>{boot ? boot.shortName.slice(0, 3) : '신발'}</span>
            </>
          )}
        </button>
      </div>
    );
  };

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
        width: 294,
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

      {/* Unified Champion Selection (Left: My Champion | Right: Enemy Champion) */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11,
            color: '#c8aa6e',
            fontWeight: 800,
            marginBottom: 5,
          }}
        >
          <span>챔피언 · 룬 · 아이템</span>
          <span style={{ fontSize: 10, color: '#8e9bae', fontWeight: 500 }}>클릭 설정</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {/* Left Column: My Champion Portrait + My Rune Button + My Item Slots */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button
              onClick={onOpenPlayerPicker}
              className="hex-btn"
              title={`내 챔피언 변경 (현재: ${playerSpec.name})`}
              style={{
                padding: '8px 6px',
                borderRadius: 8,
                borderColor: 'rgba(10, 200, 185, 0.55)',
                background: 'rgba(10, 200, 185, 0.08)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 800, color: '#0ac8b9' }}>내 챔피언</span>
              <div
                style={{
                  position: 'relative',
                  width: 52,
                  height: 52,
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: `2px solid ${playerSpec.accentColor}`,
                  background: '#0b1628',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {playerSpec.iconUrl ? (
                  <img
                    src={playerSpec.iconUrl}
                    alt={playerSpec.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: 13, fontWeight: 800, color: playerSpec.accentColor }}>
                    {playerSpec.name.slice(0, 3)}
                  </span>
                )}
                <span
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    padding: '0 4px',
                    fontSize: 9,
                    fontWeight: 800,
                    background: 'rgba(4, 10, 18, 0.88)',
                    color: '#f2c94c',
                    borderTopLeftRadius: 4,
                  }}
                >
                  Lv.{settings.playerLevel}
                </span>
              </div>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  color: '#f0e6d2',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {playerSpec.name}
              </span>
            </button>

            <button
              onClick={onOpenRunes}
              className="hex-btn"
              title={`내 챔피언 룬 설정 (현재: ${playerKeystoneName})`}
              style={{
                padding: '5px 6px',
                borderRadius: 6,
                fontSize: 10,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                borderColor: 'rgba(242, 201, 76, 0.5)',
                color: '#f2c94c',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}
            >
              {playerKeystoneDef ? (
                <img
                  src={getRuneIconUrl(playerKeystoneDef.icon)}
                  alt={playerKeystoneName}
                  style={{ width: 16, height: 16, objectFit: 'contain', flexShrink: 0 }}
                />
              ) : (
                <Sparkles size={11} style={{ flexShrink: 0 }} />
              )}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{playerKeystoneName}</span>
            </button>

            {renderItemSetGrid(
              settings.equippedItems,
              settings.equippedBoots,
              false,
              'rgba(10, 200, 185, 0.42)',
              onOpenShop,
              onRemovePlayerItemAt,
              onClearPlayerBoots,
              '내 챔피언'
            )}
          </div>

          {/* Right Column: Enemy Champion Portrait + Enemy Rune Button + Enemy Item Slots */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button
              onClick={settings.mode === 'sandbox' ? onOpenEnemyPicker : undefined}
              disabled={settings.mode !== 'sandbox'}
              className="hex-btn"
              title={
                settings.mode === 'sandbox'
                  ? settings.enemyConfig.enabled
                    ? `적 챔피언 변경 (현재: ${enemySpec.name})`
                    : '적 챔피언 선택 또는 없음 유지'
                  : '챌린지 모드에서는 웨이브 적 AI가 자동 출현합니다'
              }
              style={{
                padding: '8px 6px',
                borderRadius: 8,
                borderColor:
                  settings.mode === 'sandbox' && settings.enemyConfig.enabled
                    ? 'rgba(232, 64, 87, 0.6)'
                    : 'rgba(200, 170, 110, 0.28)',
                background:
                  settings.mode === 'sandbox' && settings.enemyConfig.enabled
                    ? 'rgba(232, 64, 87, 0.09)'
                    : 'rgba(15, 22, 36, 0.5)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 5,
                opacity: settings.mode === 'sandbox' ? 1 : 0.72,
                cursor: settings.mode === 'sandbox' ? 'pointer' : 'default',
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 800, color: '#ff7b89' }}>적 챔피언</span>
              <div
                style={{
                  position: 'relative',
                  width: 52,
                  height: 52,
                  borderRadius: 10,
                  overflow: 'hidden',
                  border:
                    settings.mode === 'sandbox' && settings.enemyConfig.enabled
                      ? '2px solid #e84057'
                      : '2px dashed rgba(200, 170, 110, 0.45)',
                  background: '#180c12',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {settings.mode !== 'sandbox' ? (
                  <Shield size={22} color="#f2c94c" />
                ) : !settings.enemyConfig.enabled ? (
                  <Ban size={22} color="#8e9bae" />
                ) : enemySpec.iconUrl ? (
                  <img
                    src={enemySpec.iconUrl}
                    alt={enemySpec.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: 13, fontWeight: 800, color: '#ff7b89' }}>
                    {enemySpec.name.slice(0, 3)}
                  </span>
                )}
                {settings.mode === 'sandbox' && settings.enemyConfig.enabled && (
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      padding: '0 4px',
                      fontSize: 9,
                      fontWeight: 800,
                      background: 'rgba(4, 10, 18, 0.88)',
                      color: '#ff7b89',
                      borderTopLeftRadius: 4,
                    }}
                  >
                    Lv.{settings.enemyConfig.level}
                  </span>
                )}
              </div>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  color:
                    settings.mode === 'sandbox' && !settings.enemyConfig.enabled ? '#8e9bae' : '#f0e6d2',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {settings.mode !== 'sandbox'
                  ? '웨이브 AI'
                  : settings.enemyConfig.enabled
                  ? enemySpec.name
                  : '챔피언 없음'}
              </span>
            </button>

            <button
              onClick={
                settings.mode === 'sandbox' && settings.enemyConfig.enabled
                  ? onOpenEnemyRunes
                  : undefined
              }
              disabled={settings.mode !== 'sandbox' || !settings.enemyConfig.enabled}
              className="hex-btn"
              title={
                settings.mode === 'sandbox' && settings.enemyConfig.enabled
                  ? `적 챔피언 룬 설정 (현재: ${enemyKeystoneName})`
                  : '적 챔피언을 배치하면 적 룬을 설정할 수 있습니다'
              }
              style={{
                padding: '5px 6px',
                borderRadius: 6,
                fontSize: 10,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                borderColor:
                  settings.mode === 'sandbox' && settings.enemyConfig.enabled
                    ? 'rgba(232, 64, 87, 0.5)'
                    : 'rgba(200, 170, 110, 0.2)',
                color:
                  settings.mode === 'sandbox' && settings.enemyConfig.enabled
                    ? '#ff9ca6'
                    : '#6d7a8c',
                opacity: settings.mode === 'sandbox' && settings.enemyConfig.enabled ? 1 : 0.55,
                cursor:
                  settings.mode === 'sandbox' && settings.enemyConfig.enabled ? 'pointer' : 'default',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}
            >
              {settings.mode === 'sandbox' && settings.enemyConfig.enabled && enemyKeystoneDef ? (
                <img
                  src={getRuneIconUrl(enemyKeystoneDef.icon)}
                  alt={enemyKeystoneName}
                  style={{ width: 16, height: 16, objectFit: 'contain', flexShrink: 0 }}
                />
              ) : (
                <Sparkles size={11} style={{ flexShrink: 0 }} />
              )}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {settings.mode === 'sandbox' && settings.enemyConfig.enabled
                  ? enemyKeystoneName
                  : '적 룬 없음'}
              </span>
            </button>

            {renderItemSetGrid(
              settings.enemyConfig.equippedItems,
              settings.enemyConfig.equippedBoots,
              settings.mode !== 'sandbox' || !settings.enemyConfig.enabled,
              'rgba(232, 64, 87, 0.45)',
              onOpenEnemyShop,
              onRemoveEnemyItemAt,
              onClearEnemyBoots,
              '적 챔피언'
            )}
          </div>
        </div>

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

      {/* Player Quick Item Shop & Guinsoo Shortcut */}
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

      {/* Sandbox Enemy Details (Level · Items · AI) & Extra Spawns */}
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
          <div style={{ fontSize: 11, color: '#ff7b89', fontWeight: 700 }}>
            적 챔피언 상세 (레벨 · 아이템 · AI)
          </div>

          {settings.enemyConfig.enabled ? (
            <>
              <div
                style={{
                  fontSize: 10,
                  color: '#b4c0cf',
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: 'rgba(232, 64, 87, 0.08)',
                  border: '1px solid rgba(232, 64, 87, 0.3)',
                }}
              >
                <strong style={{ color: '#f0e6d2' }}>
                  Lv.{settings.enemyConfig.level} {enemySpec.name}
                </strong>{' '}
                · HP {enemyStats.maxHp} · 방 {enemyStats.armor} · 템{' '}
                {settings.enemyConfig.equippedItems.length}/6
              </div>

              <button
                onClick={onOpenEnemyConfig}
                className="hex-btn"
                style={{
                  padding: '6px 8px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  borderColor: 'rgba(232, 64, 87, 0.5)',
                  color: '#ff9ca6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}
              >
                <Shield size={12} />
                적 레벨 · 아이템 · AI 설정
              </button>
            </>
          ) : (
            <div
              style={{
                fontSize: 10,
                color: '#8e9bae',
                padding: '7px 9px',
                borderRadius: 6,
                background: 'rgba(1, 10, 19, 0.55)',
                border: '1px dashed rgba(200, 170, 110, 0.25)',
                textAlign: 'center',
              }}
            >
              적 챔피언 없음 (자유 연습 중) — 위 적 초상화를 클릭해 배치할 수 있습니다.
            </div>
          )}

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

      {/* Stat Calculation Mode (Real Level+Items vs Manual AS/MS Practice) */}
      <div
        style={{
          borderTop: '1px solid rgba(200, 170, 110, 0.2)',
          paddingTop: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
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
