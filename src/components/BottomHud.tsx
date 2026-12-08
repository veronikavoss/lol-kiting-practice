import React from 'react';
import {
  Crosshair,
  Footprints,
  Keyboard,
  Lock,
  Maximize2,
  ShoppingBag,
  Sparkles,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getBootsSpec, getChampionSpec, getItemSpec } from '../data/lolDb';
import { formatKeyCodeLabel, SUMMONER_SPELLS } from '../game/constants';
import { HudSnapshot, KeyBindings } from '../types/game';

interface BottomHudProps {
  hud: HudSnapshot;
  keybinds: KeyBindings;
  muted: boolean;
  onToggleMute: () => void;
  onToggleCameraLock: () => void;
  onToggleTargetChampOnly: () => void;
  onOpenKeybinds: () => void;
  onOpenShop: () => void;
  onOpenRunes: () => void;
  onRemoveItemAt: (index: number) => void;
  onClearBoots: () => void;
  onCastSkill: (slot: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F') => void;
  onToggleFullscreen: () => void;
}

export const BottomHud: React.FC<BottomHudProps> = ({
  hud,
  keybinds,
  muted,
  onToggleMute,
  onToggleCameraLock,
  onToggleTargetChampOnly,
  onOpenKeybinds,
  onOpenShop,
  onOpenRunes,
  onRemoveItemAt,
  onClearBoots,
  onCastSkill,
  onToggleFullscreen,
}) => {
  const spec = getChampionSpec(hud.championId);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (hud.mp / Math.max(1, hud.maxMp)) * 100));

  const renderSkillBox = (
    slot: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F',
    keyLabel: string,
    title: string,
    desc: string,
    cd: number,
    maxCd: number,
    accent: string,
    badgeText?: string,
    isActiveHighlight = false,
    isPassive = false
  ) => {
    const cdPct = maxCd > 0 ? Math.min(100, (cd / maxCd) * 100) : 0;
    const isPendingAim = hud.pendingSkillSlot === slot;
    const highlighted = isActiveHighlight || isPendingAim;
    const canClick = !isPassive && hud.gameState === 'playing';
    return (
      <button
        type="button"
        onClick={() => canClick && onCastSkill(slot)}
        disabled={isPassive}
        title={`${title} (${keyLabel} / 클릭 시전)\n${desc}`}
        style={{
          position: 'relative',
          width: 44,
          height: 46,
          padding: 0,
          borderRadius: 6,
          background: isPendingAim
            ? 'linear-gradient(180deg, rgba(242, 201, 76, 0.38), rgba(16, 26, 46, 0.96))'
            : isActiveHighlight
            ? 'linear-gradient(180deg, rgba(10, 200, 185, 0.35), rgba(9, 20, 40, 0.95))'
            : 'linear-gradient(180deg, #132036, #070e1a)',
          border: `1.5px solid ${
            isPendingAim
              ? '#f2c94c'
              : isActiveHighlight
              ? '#0ac8b9'
              : 'rgba(200, 170, 110, 0.55)'
          }`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          cursor: canClick ? 'pointer' : 'default',
          boxShadow: isPendingAim
            ? '0 0 14px rgba(242, 201, 76, 0.65)'
            : highlighted
            ? '0 0 12px rgba(10, 200, 185, 0.45)'
            : undefined,
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 800, color: accent, letterSpacing: 0.2 }}>
          {title.slice(0, 3)}
        </span>
        {(isPendingAim || badgeText) && (
          <span
            style={{
              fontSize: 9,
              fontWeight: 700,
              color: isPendingAim ? '#091428' : '#f0e6d2',
              background: isPendingAim ? '#f2c94c' : 'rgba(0,0,0,0.65)',
              padding: '0 4px',
              borderRadius: 3,
              marginTop: 2,
            }}
          >
            {isPendingAim ? '조준' : badgeText}
          </span>
        )}

        {/* Cooldown overlay */}
        {cd > 0.05 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(2, 6, 12, 0.78)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              fontWeight: 800,
              color: '#f0e6d2',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: `${cdPct}%`,
                background: 'rgba(10, 200, 185, 0.16)',
                pointerEvents: 'none',
              }}
            />
            <span style={{ position: 'relative' }}>{cd >= 1 ? cd.toFixed(0) : cd.toFixed(1)}</span>
          </div>
        )}

        <span
          style={{
            position: 'absolute',
            top: 2,
            left: 4,
            fontSize: 10,
            fontWeight: 800,
            color: '#c8aa6e',
            textShadow: '0 1px 2px #000',
            pointerEvents: 'none',
          }}
        >
          {keyLabel}
        </span>
      </button>
    );
  };

  return (
    <div
      data-hud="true"
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className="hex-panel"
      style={{
        position: 'absolute',
        bottom: 14,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 25,
        display: 'flex',
        alignItems: 'center',
        gap: 11,
        padding: '10px 14px',
        borderRadius: 10,
        minWidth: 680,
      }}
    >
      {/* Champion Portrait & Stats */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            position: 'relative',
            width: 58,
            height: 58,
            borderRadius: '50%',
            border: `2.5px solid ${spec.accentColor}`,
            background: 'radial-gradient(circle at 35% 30%, #1d3252, #070d18)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 0 14px ${spec.accentColor}44`,
            flexShrink: 0,
            overflow: 'hidden',
          }}
          title={`${spec.name} (${spec.title}) · Lv.${hud.playerLevel}`}
        >
          {spec.iconUrl ? (
            <img
              src={spec.iconUrl}
              alt={spec.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <span style={{ fontSize: 12, fontWeight: 800, color: '#f0e6d2' }}>
              {spec.name.slice(0, 3)}
            </span>
          )}
          <span
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              textAlign: 'center',
              fontSize: 9,
              color: '#f2c94c',
              fontWeight: 800,
              background: 'rgba(4, 10, 18, 0.82)',
              padding: '1px 0',
            }}
          >
            LV {hud.playerLevel}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'auto auto', gap: '2px 9px', fontSize: 11, whiteSpace: 'nowrap' }}>
          <div style={{ whiteSpace: 'nowrap' }}>
            <span style={{ color: '#8e9bae' }}>공격력 </span>
            <strong style={{ color: '#f0e6d2' }}>{hud.ad}</strong>
          </div>
          <div style={{ whiteSpace: 'nowrap' }}>
            <span style={{ color: '#8e9bae' }}>공속 </span>
            <strong style={{ color: '#0ac8b9' }}>{hud.effectiveAS.toFixed(2)}</strong>
          </div>
          <div style={{ whiteSpace: 'nowrap' }}>
            <span style={{ color: '#8e9bae' }}>이속 </span>
            <strong style={{ color: '#2ecc71' }}>{hud.effectiveMS}</strong>
          </div>
          <div style={{ whiteSpace: 'nowrap' }}>
            <span style={{ color: '#8e9bae' }}>사거리 </span>
            <strong style={{ color: '#f2c94c' }}>{hud.effectiveRange}</strong>
          </div>
          <div style={{ whiteSpace: 'nowrap' }}>
            <span style={{ color: '#8e9bae' }}>방/마 </span>
            <strong style={{ color: '#66b3ff' }}>{hud.armor}</strong>
            <span style={{ color: '#6d7a8c' }}>/</span>
            <strong style={{ color: '#b76cff' }}>{hud.mr}</strong>
          </div>
          {hud.critPct > 0 ? (
            <div style={{ whiteSpace: 'nowrap' }}>
              <span style={{ color: '#8e9bae' }}>치명타 </span>
              <strong style={{ color: '#ffd166' }}>{hud.critPct}%</strong>
            </div>
          ) : hud.lifestealPct > 0 ? (
            <div style={{ whiteSpace: 'nowrap' }}>
              <span style={{ color: '#8e9bae' }}>흡혈 </span>
              <strong style={{ color: '#ff6b81' }}>{hud.lifestealPct}%</strong>
            </div>
          ) : (
            <div style={{ whiteSpace: 'nowrap' }}>
              <span style={{ color: '#8e9bae' }}>선딜 </span>
              <strong style={{ color: '#c8aa6e' }}>{(spec.windupPercent * 100).toFixed(1)}%</strong>
            </div>
          )}
        </div>
      </div>

      {/* Live Item / Rune Stack Pills */}
      {(hud.pendingSkillSlot !== null ||
        hud.guinsooStacks > 0 ||
        hud.lethalTempoStacks > 0 ||
        hud.equippedItems.includes('guinsoo') ||
        hud.equippedItems.includes('terminus') ||
        hud.equippedItems.includes('rfc') ||
        hud.keystoneId === 'fleet' ||
        hud.keystoneId === 'hail_of_blades' ||
        hud.nimbusTimer > 0) && (
        <div
          style={{
            position: 'absolute',
            top: -28,
            left: 14,
            display: 'flex',
            gap: 6,
            pointerEvents: 'none',
          }}
        >
          {hud.pendingSkillSlot !== null && (
            <div
              style={{
                padding: '2px 9px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                background: 'rgba(242, 201, 76, 0.95)',
                border: '1px solid #fff3c4',
                color: '#091428',
              }}
            >
              [{hud.pendingSkillSlot}] 전장 좌클릭으로 시전 (우클릭·ESC 취소)
            </div>
          )}
          {hud.equippedItems.includes('guinsoo') && (
            <div
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                background: 'rgba(12, 18, 28, 0.92)',
                border: `1px solid ${hud.guinsooStacks >= 4 ? '#ff6b4a' : 'rgba(255,107,74,0.45)'}`,
                color: '#ff8c66',
              }}
            >
              구인수 {hud.guinsooStacks}/4 (+{hud.guinsooStacks * 8}% AS)
            </div>
          )}
          {hud.keystoneId === 'lethal_tempo' && hud.lethalTempoStacks > 0 && (
            <div
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                background: 'rgba(12, 18, 28, 0.92)',
                border: '1px solid rgba(242,201,76,0.55)',
                color: '#f2c94c',
              }}
            >
              치속 {hud.lethalTempoStacks}/6
            </div>
          )}
          {hud.keystoneId === 'hail_of_blades' && (
            <div
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                background: 'rgba(12, 18, 28, 0.92)',
                border: `1px solid ${hud.hobRemaining > 0 ? '#ff4757' : 'rgba(255,71,87,0.35)'}`,
                color: hud.hobRemaining > 0 ? '#ff6b7a' : '#8e9bae',
              }}
            >
              {hud.hobRemaining > 0 ? `칼날비 ${hud.hobRemaining}/3` : `칼날비 쿨 ${hud.hobCooldown.toFixed(1)}s`}
            </div>
          )}
          {hud.keystoneId === 'fleet' && (
            <div
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                background: 'rgba(12, 18, 28, 0.92)',
                border: `1px solid ${hud.fleetCharge >= 100 ? '#2ecc71' : 'rgba(46,204,113,0.4)'}`,
                color: '#2ecc71',
              }}
            >
              기발 {hud.fleetCharge}%
            </div>
          )}
          {hud.equippedItems.includes('rfc') && (
            <div
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                background: 'rgba(12, 18, 28, 0.92)',
                border: `1px solid ${hud.rfcCharge >= 100 ? '#ffb84d' : 'rgba(255,184,77,0.4)'}`,
                color: '#ffb84d',
              }}
            >
              연사포 {hud.rfcCharge}%
            </div>
          )}
          {hud.equippedItems.includes('terminus') && (
            <div
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                background: 'rgba(12, 18, 28, 0.92)',
                border: `1px solid ${hud.terminusLightStacks >= 3 && hud.terminusDarkStacks >= 3 ? '#e0e7ff' : 'rgba(224,231,255,0.45)'}`,
                color: '#e0e7ff',
              }}
            >
              경계 빛{hud.terminusLightStacks}/어둠{hud.terminusDarkStacks}
            </div>
          )}
          {hud.nimbusTimer > 0 && (
            <div
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                background: 'rgba(12, 18, 28, 0.92)',
                border: '1px solid #4de1ff',
                color: '#4de1ff',
              }}
            >
              빛의 망토 {hud.nimbusTimer.toFixed(1)}s
            </div>
          )}
        </div>
      )}

      {/* Divider */}
      <div style={{ width: 1, height: 64, background: 'rgba(200, 170, 110, 0.25)' }} />

      {/* Center Skills + HP/MP Bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
          {/* Passive */}
          <div
            title={`${spec.passiveName} (패시브)\n${spec.passiveDesc}`}
            style={{
              width: 36,
              height: 36,
              borderRadius: 6,
              border: '1px solid rgba(200, 170, 110, 0.4)',
              background: hud.jinxExcitedTimer > 0 ? 'rgba(255, 79, 163, 0.3)' : '#0d1726',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
              fontWeight: 700,
              color: '#c8aa6e',
              marginRight: 4,
            }}
          >
            <span>P</span>
            {hud.jinxExcitedTimer > 0 && (
              <span style={{ fontSize: 9, color: '#ff8cc6' }}>{hud.jinxExcitedTimer.toFixed(1)}</span>
            )}
          </div>

          {renderSkillBox(
            'Q',
            formatKeyCodeLabel(keybinds.skillQ),
            spec.skills.Q.name,
            spec.skills.Q.shortDesc,
            hud.qCooldown,
            hud.qMaxCooldown,
            spec.accentColor,
            hud.championId === 'jinx'
              ? hud.jinxRocketMode
                ? '로켓'
                : `${hud.jinxMinigunStacks}스택`
              : hud.championId === 'vayne' && hud.vayneQEnhancedTimer > 0
              ? '강화'
              : !spec.isSignature && hud.genericQBuffTimer > 0
              ? `${hud.genericQBuffTimer.toFixed(1)}s`
              : undefined,
            (hud.championId === 'jinx' && hud.jinxRocketMode) ||
              (hud.championId === 'vayne' && hud.vayneQEnhancedTimer > 0) ||
              (!spec.isSignature && hud.genericQBuffTimer > 0),
            Boolean(spec.skills.Q.isPassive)
          )}

          {renderSkillBox(
            'W',
            formatKeyCodeLabel(keybinds.skillW),
            spec.skills.W.name,
            spec.skills.W.shortDesc,
            hud.wCooldown,
            hud.wMaxCooldown,
            spec.accentColor,
            hud.championId === 'kogmaw' && hud.kogWActiveTimer > 0
              ? `${hud.kogWActiveTimer.toFixed(1)}s`
              : hud.championId === 'vayne'
              ? '3타'
              : undefined,
            hud.championId === 'kogmaw' && hud.kogWActiveTimer > 0,
            Boolean(spec.skills.W.isPassive)
          )}

          {renderSkillBox(
            'E',
            formatKeyCodeLabel(keybinds.skillE),
            spec.skills.E.name,
            spec.skills.E.shortDesc,
            hud.eCooldown,
            hud.eMaxCooldown,
            spec.accentColor,
            undefined,
            false,
            Boolean(spec.skills.E.isPassive)
          )}

          {renderSkillBox(
            'R',
            formatKeyCodeLabel(keybinds.skillR),
            spec.skills.R.name,
            spec.skills.R.shortDesc,
            hud.rCooldown,
            hud.rMaxCooldown,
            '#f2c94c',
            hud.championId === 'kogmaw' && hud.kogRStacks > 0
              ? `${Math.min(240, 40 + hud.kogRStacks * 40)}MP`
              : hud.championId === 'vayne' && hud.vayneRActiveTimer > 0
              ? `${hud.vayneRActiveTimer.toFixed(1)}s`
              : !spec.isSignature && hud.genericRBuffTimer > 0
              ? `${hud.genericRBuffTimer.toFixed(1)}s`
              : undefined,
            (hud.championId === 'vayne' && hud.vayneRActiveTimer > 0) ||
              (!spec.isSignature && hud.genericRBuffTimer > 0),
            Boolean(spec.skills.R.isPassive)
          )}

          <div style={{ width: 6 }} />

          {renderSkillBox(
            'D',
            formatKeyCodeLabel(keybinds.spellD),
            SUMMONER_SPELLS.D.name,
            SUMMONER_SPELLS.D.shortDesc,
            hud.dCooldown,
            hud.dMaxCooldown,
            '#4da6ff',
            hud.ghostTimer > 0 ? `${hud.ghostTimer.toFixed(1)}s` : undefined,
            hud.ghostTimer > 0
          )}

          {renderSkillBox(
            'F',
            formatKeyCodeLabel(keybinds.spellF),
            SUMMONER_SPELLS.F.name,
            SUMMONER_SPELLS.F.shortDesc,
            hud.fCooldown,
            hud.fMaxCooldown,
            '#f2c94c'
          )}
        </div>

        {/* HP & MP Bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div
            style={{
              position: 'relative',
              height: 16,
              background: '#08120c',
              borderRadius: 3,
              border: '1px solid rgba(200, 170, 110, 0.35)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${hpPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #1f8a4c, #2ecc71)',
                transition: 'width 0.08s linear',
              }}
            />
            <span
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                fontWeight: 800,
                color: '#ffffff',
                textShadow: '0 1px 2px #000',
              }}
            >
              {hud.hp} / {hud.maxHp}
            </span>
          </div>

          <div
            style={{
              position: 'relative',
              height: 12,
              background: '#08101c',
              borderRadius: 3,
              border: '1px solid rgba(31, 142, 206, 0.45)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${mpPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #165e94, #28a0f0)',
                transition: 'width 0.08s linear',
              }}
            />
            <span
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 9,
                fontWeight: 700,
                color: '#e5f4ff',
                textShadow: '0 1px 2px #000',
              }}
            >
              {hud.mp} / {hud.maxMp}
            </span>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={{ width: 1, height: 64, background: 'rgba(200, 170, 110, 0.25)' }} />

      {/* 6-Slot Regular Items + Dedicated Boots Slot + Shop/Rune Buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 28px)', gap: 3 }}>
            {Array.from({ length: 6 }).map((_, idx) => {
              const id = hud.equippedItems[idx];
              const item = id ? getItemSpec(id) : null;
              return (
                <button
                  key={idx}
                  onClick={() => item && onRemoveItemAt(idx)}
                  title={item ? `${item.name}\n클릭 시 해제` : '빈 아이템 슬롯'}
                  className="hex-btn"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 4,
                    padding: 0,
                    overflow: 'hidden',
                    fontSize: 9,
                    fontWeight: 800,
                    color: item ? item.color : '#465366',
                    borderColor: item ? item.color : 'rgba(200, 170, 110, 0.25)',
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
                      item.shortName.slice(0, 3)
                    )
                  ) : (
                    ''
                  )}
                </button>
              );
            })}
          </div>

          {/* Dedicated Boots Slot */}
          {(() => {
            const boot = hud.equippedBoots ? getBootsSpec(hud.equippedBoots) : null;
            return (
              <button
                onClick={() => boot && onClearBoots()}
                title={boot ? `${boot.name} (${boot.desc})\n클릭 시 해제` : '전용 신발 슬롯'}
                className="hex-btn"
                style={{
                  width: 34,
                  height: 59,
                  borderRadius: 5,
                  padding: boot?.iconUrl ? 0 : 2,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  fontSize: 9,
                  fontWeight: 800,
                  color: boot ? boot.color : '#6d7a8c',
                  borderColor: boot ? boot.color : 'rgba(242, 201, 76, 0.35)',
                  cursor: boot ? 'pointer' : 'default',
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
                    <Footprints size={12} />
                    <span>{boot ? boot.shortName.slice(0, 3) : '신발'}</span>
                  </>
                )}
              </button>
            );
          })()}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
          <button
            onClick={onOpenShop}
            className="hex-btn hex-btn-gold-active"
            style={{
              padding: '3px 6px',
              borderRadius: 4,
              fontSize: 10,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              whiteSpace: 'nowrap',
            }}
          >
            <ShoppingBag size={11} />
            상점
          </button>
          <button
            onClick={onOpenRunes}
            className="hex-btn"
            style={{
              padding: '3px 6px',
              borderRadius: 4,
              fontSize: 10,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              whiteSpace: 'nowrap',
              borderColor: 'rgba(242, 201, 76, 0.55)',
              color: '#f2c94c',
            }}
          >
            <Sparkles size={11} />
            룬
          </button>
        </div>
      </div>

      {/* Divider */}
      <div style={{ width: 1, height: 64, background: 'rgba(200, 170, 110, 0.25)' }} />

      {/* Quick Utility Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5 }}>
        <button
          onClick={onToggleTargetChampOnly}
          title={`챔피언만 조준 (${formatKeyCodeLabel(keybinds.targetChampionsOnly)})`}
          className={`hex-btn ${hud.targetChampionsOnlyActive ? 'hex-btn-active' : ''}`}
          style={{
            padding: '5px 7px',
            borderRadius: 5,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11,
            borderColor: hud.targetChampionsOnlyActive ? '#ff4757' : undefined,
            color: hud.targetChampionsOnlyActive ? '#ff7b89' : undefined,
          }}
        >
          <Crosshair size={13} />
          <span>{formatKeyCodeLabel(keybinds.targetChampionsOnly)}</span>
        </button>

        <button
          onClick={onToggleCameraLock}
          title={`카메라 고정 (${formatKeyCodeLabel(keybinds.toggleCameraLock)}) / 중심 (Space)`}
          className={`hex-btn ${hud.cameraLocked ? 'hex-btn-gold-active' : ''}`}
          style={{
            padding: '5px 7px',
            borderRadius: 5,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11,
          }}
        >
          {hud.cameraLocked ? <Lock size={13} /> : <Unlock size={13} />}
          <span>{formatKeyCodeLabel(keybinds.toggleCameraLock)}</span>
        </button>

        <button
          onClick={onOpenKeybinds}
          title="키 설정 커스터마이징"
          className="hex-btn"
          style={{
            padding: '5px 7px',
            borderRadius: 5,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11,
            whiteSpace: 'nowrap',
          }}
        >
          <Keyboard size={13} />
          <span>키설정</span>
        </button>

        <button
          onClick={onToggleMute}
          title="효과음 음소거"
          className="hex-btn"
          style={{ padding: '5px 7px', borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {muted ? <VolumeX size={13} color="#ff5c6c" /> : <Volume2 size={13} color="#0ac8b9" />}
        </button>

        <button
          onClick={onToggleFullscreen}
          title="전체화면 전환"
          className="hex-btn"
          style={{
            gridColumn: 'span 2',
            padding: '4px 7px',
            borderRadius: 5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            fontSize: 11,
          }}
        >
          <Maximize2 size={12} />
          <span>전체화면</span>
        </button>
      </div>
    </div>
  );
};
