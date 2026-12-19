import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Swords,
  Trash2,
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
import { BootsId, EnemyCustomConfig, GameRunState, GameSettings, ItemId } from '../types/game';

interface SandboxControlsProps {
  settings: GameSettings;
  gameState: GameRunState;
  onStartGame: () => void;
  onPauseToReady: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetCooldowns: () => void;
  onOpenShop: () => void;
  onOpenEnemyShop: (slotIndex: number) => void;
  onRemovePlayerItemAt: (index: number) => void;
  onClearPlayerBoots: () => void;
  onRemoveEnemyItemAt: (slotIndex: number, index: number) => void;
  onClearEnemyBoots: (slotIndex: number) => void;
  onOpenRunes: () => void;
  onOpenEnemyRunes: (slotIndex: number) => void;
  onOpenPlayerPicker: () => void;
  onOpenEnemyPicker: (slotIndex: number) => void;
  dummyCount: number;
  dummyPlacingMode: boolean;
  spawnDummyKeyLabel: string;
  onToggleDummyPlacement: () => void;
  onClearDummies: () => void;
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
  dummyCount,
  dummyPlacingMode,
  spawnDummyKeyLabel,
  onToggleDummyPlacement,
  onClearDummies,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [enemyFlyoutOpen, setEnemyFlyoutOpen] = useState(false);
  const [flyoutPos, setFlyoutPos] = useState<{ top: number; left: number }>({ top: 175, left: 296 });
  const enemySlot0Ref = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const openEnemyFlyout = () => {
    if (settings.mode !== 'sandbox') return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (enemySlot0Ref.current) {
      const rect = enemySlot0Ref.current.getBoundingClientRect();
      setFlyoutPos({
        top: Math.max(12, Math.round(rect.top - 10)),
        left: Math.round(rect.right),
      });
    }
    setEnemyFlyoutOpen(true);
  };

  const scheduleCloseEnemyFlyout = () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setEnemyFlyoutOpen(false);
      closeTimerRef.current = null;
    }, 150);
  };

  const enemySlots =
    Array.isArray(settings.enemySlots) && settings.enemySlots.length > 0
      ? settings.enemySlots
      : [settings.enemyConfig];
  const activeEnemyCount = enemySlots.filter((s) => s.enabled).length;

  const playerSpec = getChampionSpec(settings.championId);
  const playerRunes = normalizeRuneConfig(settings.runes);
  const playerKeystoneDef = getRuneById(playerRunes.primaryRunes[0]);
  const playerKeystoneName = playerKeystoneDef?.name ?? '치명적 속도';

  const handleSetSharedLevel = (lv: number) => {
    const clamped = Math.max(1, Math.min(18, lv));
    const nextSlots = enemySlots.map((slot) => ({ ...slot, level: clamped }));
    onUpdateSettings({
      playerLevel: clamped,
      enemyConfig: nextSlots[0] ?? { ...settings.enemyConfig, level: clamped },
      enemySlots: nextSlots,
    });
  };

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

  const renderEnemySlotColumn = (slot: EnemyCustomConfig, slotIdx: number, isPrimarySlot = false) => {
    const isSandbox = settings.mode === 'sandbox';
    const enabled = isSandbox && slot.enabled;
    const spec = getChampionSpec(slot.championId);
    const runes = normalizeRuneConfig(slot.runes);
    const keystoneDef = getRuneById(runes.primaryRunes[0]);
    const keystoneName = keystoneDef?.name ?? '집중 공격';
    const headerTitle = isPrimarySlot
      ? isSandbox
        ? `적 1 (${activeEnemyCount}/5 ▸)`
        : '적 챔피언'
      : `적 ${slotIdx + 1}`;

    return (
      <div
        key={slotIdx}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          width: isPrimarySlot ? undefined : 128,
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={isSandbox ? () => onOpenEnemyPicker(slotIdx) : undefined}
          disabled={!isSandbox}
          className="hex-btn"
          title={
            isSandbox
              ? enabled
                ? `적 ${slotIdx + 1} 변경 (현재: ${spec.name})`
                : `적 ${slotIdx + 1} 선택 (현재: 챔피언 없음)`
              : '챌린지 모드에서는 웨이브 적 AI가 자동 출현합니다'
          }
          style={{
            padding: '8px 6px',
            borderRadius: 8,
            borderColor: enabled ? 'rgba(232, 64, 87, 0.6)' : 'rgba(200, 170, 110, 0.28)',
            background: enabled ? 'rgba(232, 64, 87, 0.09)' : 'rgba(15, 22, 36, 0.5)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 5,
            opacity: isSandbox ? 1 : 0.72,
            cursor: isSandbox ? 'pointer' : 'default',
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 800, color: '#ff7b89' }}>{headerTitle}</span>
          <div
            style={{
              position: 'relative',
              width: 52,
              height: 52,
              borderRadius: 10,
              overflow: 'hidden',
              border: enabled ? '2px solid #e84057' : '2px dashed rgba(200, 170, 110, 0.45)',
              background: '#180c12',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {!isSandbox ? (
              <Shield size={22} color="#f2c94c" />
            ) : !slot.enabled ? (
              <Ban size={22} color="#8e9bae" />
            ) : spec.iconUrl ? (
              <img
                src={spec.iconUrl}
                alt={spec.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span style={{ fontSize: 13, fontWeight: 800, color: '#ff7b89' }}>
                {spec.name.slice(0, 3)}
              </span>
            )}
            {enabled && (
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
                Lv.{slot.level}
              </span>
            )}
          </div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              color: isSandbox && !slot.enabled ? '#8e9bae' : '#f0e6d2',
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {!isSandbox ? '웨이브 AI' : slot.enabled ? spec.name : '챔피언 없음'}
          </span>
        </button>

        <button
          type="button"
          onClick={enabled ? () => onOpenEnemyRunes(slotIdx) : undefined}
          disabled={!enabled}
          className="hex-btn"
          title={
            enabled
              ? `적 ${slotIdx + 1} 룬 설정 (현재: ${keystoneName})`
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
            borderColor: enabled ? 'rgba(232, 64, 87, 0.5)' : 'rgba(200, 170, 110, 0.2)',
            color: enabled ? '#ff9ca6' : '#6d7a8c',
            opacity: enabled ? 1 : 0.55,
            cursor: enabled ? 'pointer' : 'default',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
          }}
        >
          {enabled && keystoneDef ? (
            <img
              src={getRuneIconUrl(keystoneDef.icon)}
              alt={keystoneName}
              style={{ width: 16, height: 16, objectFit: 'contain', flexShrink: 0 }}
            />
          ) : (
            <Sparkles size={11} style={{ flexShrink: 0 }} />
          )}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {enabled ? keystoneName : '적 룬 없음'}
          </span>
        </button>

        {renderItemSetGrid(
          slot.equippedItems,
          slot.equippedBoots,
          !enabled,
          'rgba(232, 64, 87, 0.45)',
          () => onOpenEnemyShop(slotIdx),
          (idx) => onRemoveEnemyItemAt(slotIdx, idx),
          () => onClearEnemyBoots(slotIdx),
          `적 ${slotIdx + 1}`
        )}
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
    <>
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

          {/* Right Column: Enemy Slot 1 (Hover expands Slots 2~5 to the right!) */}
          <div
            ref={enemySlot0Ref}
            onMouseEnter={openEnemyFlyout}
            onMouseLeave={scheduleCloseEnemyFlyout}
          >
            {renderEnemySlotColumn(enemySlots[0], 0, true)}
          </div>
        </div>

        <div style={{ fontSize: 10, color: '#8e9bae', marginTop: 4 }}>{playerSpec.roleTag}</div>
      </div>

      {/* Shared Champion Level (1 ~ 18, applies to both Player & Enemy) */}
      <div
        style={{
          padding: '8px 9px',
          borderRadius: 7,
          background: 'rgba(1, 10, 19, 0.6)',
          border: '1px solid rgba(200, 170, 110, 0.22)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
          <span style={{ color: '#b4c0cf', fontWeight: 700 }}>챔피언 레벨 (내 · 적 동시 적용)</span>
          <strong style={{ color: '#f2c94c' }}>LV {settings.playerLevel}</strong>
        </div>
        <input
          type="range"
          className="hex-slider"
          min={1}
          max={18}
          step={1}
          value={settings.playerLevel}
          onChange={(e) => handleSetSharedLevel(parseInt(e.target.value, 10))}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, gap: 3 }}>
          {[1, 6, 11, 16, 18].map((lv) => (
            <button
              key={lv}
              onClick={() => handleSetSharedLevel(lv)}
              className={`hex-btn ${settings.playerLevel === lv ? 'hex-btn-gold-active' : ''}`}
              style={{ flex: 1, padding: '2px 0', borderRadius: 4, fontSize: 10, fontWeight: 700 }}
            >
              {lv}
            </button>
          ))}
        </div>
      </div>

      {/* Sandbox Training Targets & Controls */}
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
          <div style={{ fontSize: 10, color: '#9aa8b8' }}>추가 스폰 대상 및 훈련 옵션</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
            <div style={{ display: 'flex', gap: 3, minWidth: 0 }}>
              <button
                type="button"
                onClick={onToggleDummyPlacement}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (dummyCount > 0) onClearDummies();
                }}
                title={`좌클릭: 커서 허수아비 배치 모드 [${spawnDummyKeyLabel}] (${dummyCount}/5)\n배치 모드에서 전장을 좌클릭하면 생성 · 우클릭: 전체 제거`}
                className={`hex-btn ${dummyPlacingMode ? 'hex-btn-gold-active' : dummyCount > 0 ? 'hex-btn-active' : ''}`}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: '5px 5px',
                  borderRadius: 5,
                  fontSize: 10.5,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {dummyPlacingMode
                  ? `배치 중 (${dummyCount}/5)`
                  : `허수아비 [${spawnDummyKeyLabel}] ${dummyCount}/5`}
              </button>
              {dummyCount > 0 && (
                <button
                  type="button"
                  onClick={onClearDummies}
                  title="배치된 허수아비 전체 제거"
                  className="hex-btn"
                  style={{
                    width: 24,
                    padding: 0,
                    borderRadius: 5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderColor: 'rgba(232, 64, 87, 0.45)',
                    color: '#ff7b89',
                    flexShrink: 0,
                  }}
                >
                  <Trash2 size={11} />
                </button>
              )}
            </div>
            <button
              onClick={() => onUpdateSettings({ minionWaveEnabled: !settings.minionWaveEnabled })}
              className={`hex-btn ${settings.minionWaveEnabled ? 'hex-btn-gold-active' : ''}`}
              style={{ padding: '5px 6px', borderRadius: 5, fontSize: 11, fontWeight: 600 }}
            >
              미니언 웨이브
            </button>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '6px 8px',
              borderRadius: 6,
              background: settings.dummyFleeOnHit
                ? 'rgba(10, 200, 185, 0.14)'
                : 'rgba(6, 13, 24, 0.72)',
              border: `1px solid ${
                settings.dummyFleeOnHit
                  ? 'rgba(10, 200, 185, 0.6)'
                  : 'rgba(200, 170, 110, 0.24)'
              }`,
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 700,
              color: settings.dummyFleeOnHit ? '#8af7ee' : '#c4d0de',
              userSelect: 'none',
            }}
            title="체크 시 기본 공격으로 허수아비를 때리면 반대 방향으로 도망가 추격 카이팅을 연습할 수 있습니다"
          >
            <input
              type="checkbox"
              checked={settings.dummyFleeOnHit}
              onChange={(e) => onUpdateSettings({ dummyFleeOnHit: e.target.checked })}
              style={{
                width: 14,
                height: 14,
                accentColor: '#0ac8b9',
                cursor: 'pointer',
                margin: 0,
                flexShrink: 0,
              }}
            />
            <span>허수아비 공격 시 허수아비가 도망가기</span>
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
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
            <button
              onClick={onResetCooldowns}
              className="hex-btn"
              style={{
                padding: '5px 6px',
                borderRadius: 5,
                fontSize: 11,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              <RefreshCw size={12} color="#0ac8b9" />
              쿨타임 초기화
            </button>
          </div>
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

    {/* Hover-Expanded Enemy Team Flyout (Slots 2 ~ 5 extending smoothly to the right of Slot 1) */}
    {settings.mode === 'sandbox' && enemyFlyoutOpen && (
      <div
        data-hud="true"
        data-enemy-flyout="true"
        onMouseEnter={openEnemyFlyout}
        onMouseLeave={scheduleCloseEnemyFlyout}
        onMouseDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        style={{
          position: 'fixed',
          top: flyoutPos.top,
          left: flyoutPos.left,
          zIndex: 38,
          paddingLeft: 14,
          pointerEvents: 'auto',
        }}
      >
        <div
          className="hex-panel"
          style={{
            borderRadius: 10,
            padding: '10px 10px',
            border: '1.5px solid rgba(232, 64, 87, 0.55)',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.78), 0 0 22px rgba(232, 64, 87, 0.16)',
            background: 'linear-gradient(180deg, rgba(16, 14, 28, 0.96), rgba(7, 11, 22, 0.98))',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          {enemySlots.slice(1, 5).map((slot, i) => renderEnemySlotColumn(slot, i + 1, false))}
        </div>
      </div>
    )}
    </>
  );
};
