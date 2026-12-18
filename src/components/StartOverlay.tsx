import React from 'react';
import { Ban, Play, RotateCcw, Shield, ShoppingBag, Swords, Users } from 'lucide-react';
import { getChampionSpec, getLolDbStatus, getRuneById, normalizeRuneConfig } from '../data/lolDb';
import { computeEnemyStats } from '../game/statCalculator';
import { GameSettings, HudSnapshot } from '../types/game';

interface StartOverlayProps {
  hud: HudSnapshot;
  settings: GameSettings;
  onStart: () => void;
  onPauseToReady: () => void;
  onOpenPlayerPicker: () => void;
  onOpenEnemyPicker: () => void;
  onOpenEnemyConfig: () => void;
  onOpenShop: () => void;
}

export const StartOverlay: React.FC<StartOverlayProps> = ({
  hud,
  settings,
  onStart,
  onPauseToReady,
  onOpenPlayerPicker,
  onOpenEnemyPicker,
  onOpenEnemyConfig,
  onOpenShop,
}) => {
  const playerSpec = getChampionSpec(settings.championId);
  const enemySlots =
    Array.isArray(settings.enemySlots) && settings.enemySlots.length > 0
      ? settings.enemySlots
      : [settings.enemyConfig];
  const activeEnemies = enemySlots.filter((s) => s.enabled);
  const primaryEnemy = activeEnemies[0] ?? enemySlots[0];
  const enemySpec = getChampionSpec(primaryEnemy.championId);
  const enemyStats = computeEnemyStats(
    enemySpec,
    primaryEnemy.level,
    primaryEnemy.equippedBoots,
    primaryEnemy.equippedItems,
    primaryEnemy.runes
  );
  const enemyRunes = normalizeRuneConfig(primaryEnemy.runes);
  const enemyKeystone = getRuneById(enemyRunes.primaryRunes[0])?.name ?? '집중 공격';
  const dbStatus = getLolDbStatus();

  if (hud.gameState === 'playing') {
    return (
      <div
        data-hud="true"
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          top: hud.mode === 'challenge' ? 56 : 14,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 24,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          pointerEvents: 'auto',
        }}
      >
        <button
          onClick={onPauseToReady}
          className="hex-panel hex-btn"
          style={{
            padding: '5px 12px',
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            borderColor: 'rgba(200, 170, 110, 0.45)',
            color: '#f0e6d2',
          }}
          title="전투를 멈추고 시작 대기 상태로 돌아갑니다"
        >
          <RotateCcw size={12} color="#f2c94c" />
          <span>대기 / 재설정</span>
        </button>
      </div>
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
      style={{
        position: 'absolute',
        top: '44%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 30,
        width: 470,
        maxWidth: 'calc(100vw - 600px)',
        minWidth: 360,
        pointerEvents: 'auto',
      }}
    >
      <div
        className="hex-panel"
        style={{
          borderRadius: 14,
          padding: '18px 22px',
          border: '1.5px solid rgba(200, 170, 110, 0.65)',
          boxShadow: '0 20px 55px rgba(0, 0, 0, 0.72), 0 0 28px rgba(10, 200, 185, 0.16)',
          background: 'linear-gradient(180deg, rgba(11, 22, 42, 0.94), rgba(5, 11, 22, 0.96))',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          textAlign: 'center',
        }}
      >
        {/* Mode & DB Badge */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 999,
              background:
                settings.mode === 'challenge'
                  ? 'rgba(242, 201, 76, 0.18)'
                  : 'rgba(10, 200, 185, 0.18)',
              border: `1px solid ${settings.mode === 'challenge' ? '#f2c94c' : '#0ac8b9'}`,
              color: settings.mode === 'challenge' ? '#f2c94c' : '#0ac8b9',
              fontWeight: 800,
            }}
          >
            {settings.mode === 'challenge' ? '챌린지 웨이브 대기' : '샌드박스 훈련 대기'}
          </span>
          <span style={{ color: '#8e9bae', fontSize: 10 }}>
            {dbStatus.loaded
              ? `LoL DB v${dbStatus.version} (${dbStatus.championCount}챔 · ${dbStatus.itemCount}템)`
              : dbStatus.loading
              ? 'LoL DB 불러오는 중...'
              : `로컬 DB (${dbStatus.championCount}챔)`}
          </span>
        </div>

        {/* Matchup Preview */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: 10,
            padding: '10px 12px',
            borderRadius: 10,
            background: 'rgba(1, 10, 19, 0.72)',
            border: '1px solid rgba(200, 170, 110, 0.22)',
          }}
        >
          {/* Player Side */}
          <button
            type="button"
            onClick={onOpenPlayerPicker}
            title="클릭하여 내 챔피언 변경"
            style={{
              background: 'transparent',
              border: 'none',
              padding: 2,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                border: `2px solid ${playerSpec.accentColor}`,
                overflow: 'hidden',
                background: '#0e1b30',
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
                <span style={{ fontSize: 13, fontWeight: 800, color: '#f0e6d2' }}>
                  {playerSpec.name.slice(0, 3)}
                </span>
              )}
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0ac8b9' }}>
              Lv.{settings.playerLevel} {playerSpec.name}
            </div>
            <div style={{ fontSize: 10, color: '#9aa8b8' }}>
              AD {hud.ad} · AS {hud.effectiveAS.toFixed(2)} · 템 {settings.equippedItems.length}/6
            </div>
          </button>

          {/* VS */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <Swords size={20} color="#f2c94c" />
            <span style={{ fontSize: 11, fontWeight: 900, color: '#c8aa6e', letterSpacing: 1 }}>VS</span>
          </div>

          {/* Enemy Side */}
          <button
            type="button"
            onClick={settings.mode === 'sandbox' ? onOpenEnemyPicker : undefined}
            title={settings.mode === 'sandbox' ? '클릭하여 적 챔피언 변경 (없음 선택 가능)' : undefined}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 2,
              cursor: settings.mode === 'sandbox' ? 'pointer' : 'default',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 5,
            }}
          >
            {settings.mode === 'sandbox' && activeEnemies.length === 1 ? (
              <>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    border: '2px solid #e84057',
                    overflow: 'hidden',
                    background: '#1f0e16',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {enemySpec.iconUrl ? (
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
                </div>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#ff7b89' }}>
                  Lv.{primaryEnemy.level} {enemySpec.name}
                </div>
                <div style={{ fontSize: 10, color: '#9aa8b8' }}>
                  HP {enemyStats.maxHp} · 방 {enemyStats.armor} · {enemyKeystone.slice(0, 4)}
                </div>
              </>
            ) : settings.mode === 'sandbox' && activeEnemies.length > 1 ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 48 }}>
                  {activeEnemies.map((en, i) => {
                    const sp = getChampionSpec(en.championId);
                    return (
                      <div
                        key={i}
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          border: '2px solid #e84057',
                          overflow: 'hidden',
                          background: '#1f0e16',
                          marginLeft: i === 0 ? 0 : -10,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {sp.iconUrl ? (
                          <img
                            src={sp.iconUrl}
                            alt={sp.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <span style={{ fontSize: 9, fontWeight: 800, color: '#ff7b89' }}>
                            {sp.name.slice(0, 2)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#ff7b89' }}>
                  적 {activeEnemies.length}명 (Lv.{primaryEnemy.level})
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: '#9aa8b8',
                    maxWidth: 165,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeEnemies.map((e) => getChampionSpec(e.championId).name).join(' · ')}
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    border: '2px dashed #c8aa6e',
                    background: '#1a1622',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {settings.mode === 'challenge' ? (
                    <Shield size={22} color="#f2c94c" />
                  ) : (
                    <Ban size={22} color="#8e9bae" />
                  )}
                </div>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#f2c94c' }}>
                  {settings.mode === 'challenge' ? '웨이브 적 AI' : '챔피언 없음'}
                </div>
                <div style={{ fontSize: 10, color: '#9aa8b8' }}>
                  {settings.mode === 'challenge' ? '단계별 브루저/메이지/원딜' : '허수아비 · 미니언 자유 연습'}
                </div>
              </>
            )}
          </button>
        </div>

        {/* Quick Setup Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
          <button
            onClick={onOpenPlayerPicker}
            className="hex-btn"
            style={{
              padding: '7px 6px',
              borderRadius: 7,
              fontSize: 11,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            <Users size={13} color="#0ac8b9" />
            내 챔피언
          </button>
          <button
            onClick={onOpenShop}
            className="hex-btn"
            style={{
              padding: '7px 6px',
              borderRadius: 7,
              fontSize: 11,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            <ShoppingBag size={13} color="#f2c94c" />
            내 아이템
          </button>
          <button
            onClick={onOpenEnemyConfig}
            className="hex-btn"
            style={{
              padding: '7px 6px',
              borderRadius: 7,
              fontSize: 11,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            <Shield size={13} color="#ff7b89" />
            적 설정
          </button>
        </div>

        {/* Primary Start Button */}
        <button
          onClick={onStart}
          className="hex-btn"
          style={{
            padding: '12px 18px',
            borderRadius: 9,
            fontSize: 15,
            fontWeight: 900,
            letterSpacing: 0.6,
            background: 'linear-gradient(135deg, #0ac8b9, #05828c)',
            border: '1.5px solid #52f2e4',
            color: '#04121b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            boxShadow: '0 0 22px rgba(10, 200, 185, 0.4)',
          }}
        >
          <Play size={18} fill="#04121b" />
          <span>전투 시작</span>
        </button>

        <div style={{ fontSize: 10, color: '#8e9bae' }}>
          시작 버튼을 누르기 전까지 적 AI와 미니언은 움직이지 않습니다. 좌측 패널에서 레벨·아이템·룬을 자유롭게 세팅하세요.
        </div>
      </div>
    </div>
  );
};
