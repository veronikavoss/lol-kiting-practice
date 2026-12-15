import React, { useState } from 'react';
import { Pencil, RotateCcw, X } from 'lucide-react';
import {
  getRuneById,
  getRuneIconUrl,
  getRuneTreeById,
  getRuneTrees,
  normalizeRuneConfig,
  RUNE_TREE_COLORS,
  STAT_SHARD_ICONS,
  syncLegacyRuneMirrors,
} from '../data/lolDb';
import { DEFAULT_RUNES, RUNE_PRESETS } from '../game/constants';
import { computeRuneBonuses } from '../game/statCalculator';
import { RuneConfig, ShardRow1Id, ShardRow2Id, ShardRow3Id } from '../types/game';

interface RuneModalProps {
  open: boolean;
  title?: string;
  runes: RuneConfig;
  onChangeRunes: (next: RuneConfig) => void;
  onClose: () => void;
}

interface HoverInfo {
  name: string;
  desc: string;
  iconUrl?: string;
  color: string;
}

const SHARD_ROWS_UI: {
  row1: Array<{ id: ShardRow1Id; name: string; desc: string; icon: string }>;
  row2: Array<{ id: ShardRow2Id; name: string; desc: string; icon: string }>;
  row3: Array<{ id: ShardRow3Id; name: string; desc: string; icon: string }>;
} = {
  row1: [
    { id: 'ad', name: '적응형 능력치', desc: '공격력 +9', icon: STAT_SHARD_ICONS.ad },
    { id: 'as', name: '공격 속도', desc: '공격 속도 +10%', icon: STAT_SHARD_ICONS.as },
    { id: 'ah', name: '스킬 가속', desc: '스킬 가속 +8', icon: STAT_SHARD_ICONS.ah },
  ],
  row2: [
    { id: 'ad', name: '적응형 능력치', desc: '공격력 +9', icon: STAT_SHARD_ICONS.ad },
    { id: 'ms', name: '이동 속도', desc: '이동 속도 +2.5%', icon: STAT_SHARD_ICONS.ms },
    { id: 'hp_flat', name: '체력', desc: '최대 체력 +65', icon: STAT_SHARD_ICONS.hp_flat },
  ],
  row3: [
    { id: 'hp_flat', name: '체력', desc: '최대 체력 +65', icon: STAT_SHARD_ICONS.hp_flat },
    { id: 'tenacity', name: '강인함 및 둔화 저항', desc: '강인함 +10%, 둔화 저항 +10%', icon: STAT_SHARD_ICONS.tenacity },
    { id: 'hp_scale', name: '성장 체력', desc: '최대 체력 +100', icon: STAT_SHARD_ICONS.hp_scale },
  ],
};

function defaultRunesForTree(treeId: number): [number, number, number, number] {
  const tree = getRuneTreeById(treeId) ?? getRuneTrees()[0];
  return [
    tree.slots[0]?.runes[0]?.id ?? 8008,
    tree.slots[1]?.runes[0]?.id ?? 9111,
    tree.slots[2]?.runes[0]?.id ?? 9104,
    tree.slots[3]?.runes[0]?.id ?? 8014,
  ];
}

function defaultSecondaryForTree(treeId: number): [number, number] {
  const tree = getRuneTreeById(treeId) ?? getRuneTrees()[1];
  return [
    tree.slots[1]?.runes[0]?.id ?? 8275,
    tree.slots[3]?.runes[0]?.id ?? 8236,
  ];
}

export const RuneModal: React.FC<RuneModalProps> = ({
  open,
  title = '룬 페이지 설정',
  runes: rawRunes,
  onChangeRunes,
  onClose,
}) => {
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  if (!open) return null;

  const trees = getRuneTrees();
  const runes = normalizeRuneConfig(rawRunes);
  const primaryTree = getRuneTreeById(runes.primaryTreeId) ?? trees[0];
  const secondaryTree =
    getRuneTreeById(runes.secondaryTreeId) ??
    trees.find((t) => t.id !== primaryTree.id) ??
    trees[1];

  const primaryColor = RUNE_TREE_COLORS[primaryTree.id] ?? '#c8aa6e';
  const secondaryColor = RUNE_TREE_COLORS[secondaryTree.id] ?? '#7b8cff';
  const summary = computeRuneBonuses(runes);

  const commit = (
    pTreeId: number,
    pRunes: [number, number, number, number],
    sTreeId: number,
    sRunes: [number, number],
    shards: [ShardRow1Id, ShardRow2Id, ShardRow3Id]
  ) => {
    onChangeRunes(syncLegacyRuneMirrors(pTreeId, pRunes, sTreeId, sRunes, shards));
  };

  const handleSelectPrimaryTree = (newTreeId: number) => {
    if (newTreeId === primaryTree.id) return;
    let nextSecondaryTreeId = secondaryTree.id;
    let nextSecondaryRunes = runes.secondaryRunes;
    if (nextSecondaryTreeId === newTreeId) {
      // Swap secondary to previous primary tree (authentic LoL client behavior)
      nextSecondaryTreeId = primaryTree.id;
      nextSecondaryRunes = defaultSecondaryForTree(nextSecondaryTreeId);
    }
    commit(
      newTreeId,
      defaultRunesForTree(newTreeId),
      nextSecondaryTreeId,
      nextSecondaryRunes,
      runes.shards
    );
  };

  const handleSelectPrimaryRune = (slotIdx: 0 | 1 | 2 | 3, runeId: number) => {
    const nextPrimary = [...runes.primaryRunes] as [number, number, number, number];
    nextPrimary[slotIdx] = runeId;
    commit(primaryTree.id, nextPrimary, secondaryTree.id, runes.secondaryRunes, runes.shards);
  };

  const handleSelectSecondaryTree = (newTreeId: number) => {
    if (newTreeId === secondaryTree.id || newTreeId === primaryTree.id) return;
    commit(
      primaryTree.id,
      runes.primaryRunes,
      newTreeId,
      defaultSecondaryForTree(newTreeId),
      runes.shards
    );
  };

  const findSecondaryRowIndex = (runeId: number): number => {
    for (let r = 1; r <= 3; r++) {
      if (secondaryTree.slots[r]?.runes.some((x) => x.id === runeId)) return r;
    }
    return -1;
  };

  const handleSelectSecondaryRune = (rowIdx: number, runeId: number) => {
    const [s0, s1] = runes.secondaryRunes;
    if (s0 === runeId || s1 === runeId) return;
    const row0 = findSecondaryRowIndex(s0);
    const row1 = findSecondaryRowIndex(s1);

    let nextSec: [number, number];
    if (row0 === rowIdx) {
      nextSec = [runeId, s1];
    } else if (row1 === rowIdx) {
      nextSec = [s0, runeId];
    } else {
      // Shift: keep most recent (s1) and add new rune from a different row
      nextSec = [s1, runeId];
    }
    commit(primaryTree.id, runes.primaryRunes, secondaryTree.id, nextSec, runes.shards);
  };

  const handleSelectShard = (row: 0 | 1 | 2, id: string) => {
    const nextShards = [...runes.shards] as [ShardRow1Id, ShardRow2Id, ShardRow3Id];
    if (row === 0) nextShards[0] = id as ShardRow1Id;
    else if (row === 1) nextShards[1] = id as ShardRow2Id;
    else nextShards[2] = id as ShardRow3Id;
    commit(primaryTree.id, runes.primaryRunes, secondaryTree.id, runes.secondaryRunes, nextShards);
  };

  const dividerStyle: React.CSSProperties = {
    height: 1,
    width: '100%',
    background: 'linear-gradient(90deg, rgba(200,170,110,0.42), rgba(200,170,110,0.12), transparent)',
    margin: '2px 0',
  };

  const secondaryTreesList = trees.filter((t) => t.id !== primaryTree.id);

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
        zIndex: 63,
        background: 'rgba(2, 5, 11, 0.82)',
        backdropFilter: 'blur(7px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: 790,
          maxWidth: '95vw',
          maxHeight: '92vh',
          borderRadius: 12,
          border: '1.5px solid rgba(200, 170, 110, 0.55)',
          background: `radial-gradient(circle at 22% 18%, ${primaryColor}22, transparent 48%), radial-gradient(circle at 78% 22%, ${secondaryColor}1e, transparent 45%), linear-gradient(165deg, #13111c 0%, #090e1a 55%, #0a1220 100%)`,
          boxShadow: '0 24px 65px rgba(0, 0, 0, 0.82)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Top Client-Style Header Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '13px 20px',
            borderBottom: '1px solid rgba(200, 170, 110, 0.28)',
            background: 'rgba(6, 10, 18, 0.72)',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                border: '1.5px solid #c8aa6e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(200, 170, 110, 0.12)',
              }}
            >
              <Pencil size={13} color="#f0e6d2" />
            </div>
            <span style={{ fontSize: 15, fontWeight: 800, color: '#f0e6d2', letterSpacing: 0.3 }}>
              {title}
            </span>

            {/* Compact Preset Dropdown */}
            <select
              aria-label="룬 프리셋 선택"
              value=""
              onChange={(e) => {
                const found = RUNE_PRESETS.find((p) => p.name === e.target.value);
                if (found) onChangeRunes(normalizeRuneConfig(found.config));
              }}
              style={{
                marginLeft: 6,
                padding: '4px 8px',
                borderRadius: 5,
                background: 'rgba(12, 20, 34, 0.9)',
                border: '1px solid rgba(200, 170, 110, 0.35)',
                color: '#c8aa6e',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="">추천 프리셋 불러오기 ▾</option>
              {RUNE_PRESETS.map((p) => (
                <option key={p.name} value={p.name} style={{ background: '#0b1424', color: '#f0e6d2' }}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              className="hex-btn"
              style={{
                padding: '6px 20px',
                borderRadius: 4,
                fontSize: 12,
                fontWeight: 800,
                border: '1.5px solid #c8aa6e',
                background: 'linear-gradient(180deg, rgba(200, 170, 110, 0.24), rgba(120, 90, 40, 0.28))',
                color: '#f0e6d2',
                letterSpacing: 0.8,
              }}
            >
              저장
            </button>
            <button
              type="button"
              onClick={() => onChangeRunes(normalizeRuneConfig(DEFAULT_RUNES))}
              title="기본 룬(치명적 속도)으로 초기화"
              className="hex-btn"
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: 'rgba(200, 170, 110, 0.45)',
              }}
            >
              <RotateCcw size={13} color="#c8aa6e" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="닫기"
              className="hex-btn"
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: 'rgba(200, 170, 110, 0.45)',
              }}
            >
              <X size={15} color="#f0e6d2" />
            </button>
          </div>
        </div>

        {/* Main Official-Style 2-Column Rune Page Body */}
        <div
          className="hex-scroll"
          style={{
            padding: '20px 26px 16px',
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: '1.08fr 0.92fr',
            gap: 28,
          }}
        >
          {/* ================= LEFT: PRIMARY TREE ================= */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Top Row: Primary Emblem + 5 Path Selectors */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  border: `2px solid ${primaryColor}`,
                  boxShadow: `0 0 18px ${primaryColor}55, inset 0 0 10px ${primaryColor}33`,
                  background: 'radial-gradient(circle, rgba(20, 26, 40, 0.95), rgba(6, 10, 18, 0.98))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <img
                  src={getRuneIconUrl(primaryTree.icon)}
                  alt={primaryTree.name}
                  style={{ width: 32, height: 32, objectFit: 'contain' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {trees.map((t) => {
                  const active = t.id === primaryTree.id;
                  const tColor = RUNE_TREE_COLORS[t.id] ?? '#c8aa6e';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectPrimaryTree(t.id)}
                      onMouseEnter={() =>
                        setHoverInfo({
                          name: `핵심 빌드: ${t.name}`,
                          desc: `${t.slots[0]?.runes.map((r) => r.name).join(' · ')}`,
                          iconUrl: getRuneIconUrl(t.icon),
                          color: tColor,
                        })
                      }
                      onMouseLeave={() => setHoverInfo(null)}
                      title={t.name}
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        padding: 0,
                        border: active
                          ? `2px solid ${tColor}`
                          : '1.5px solid rgba(200, 170, 110, 0.22)',
                        background: active ? `${tColor}24` : 'rgba(8, 13, 24, 0.72)',
                        boxShadow: active ? `0 0 12px ${tColor}66` : undefined,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        opacity: active ? 1 : 0.58,
                        transition: 'all 0.14s ease',
                      }}
                    >
                      <img
                        src={getRuneIconUrl(t.icon)}
                        alt={t.name}
                        style={{
                          width: 22,
                          height: 22,
                          objectFit: 'contain',
                          filter: active ? 'none' : 'grayscale(45%)',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Spine + 4 Rune Rows */}
            <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Vertical Glowing Spine Line */}
              <div
                style={{
                  position: 'absolute',
                  left: 27,
                  top: -12,
                  bottom: 20,
                  width: 3,
                  borderRadius: 99,
                  background: `linear-gradient(180deg, ${primaryColor}, ${primaryColor}55)`,
                  boxShadow: `0 0 10px ${primaryColor}66`,
                  pointerEvents: 'none',
                }}
              />

              {/* Row 0: Keystones */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                {/* Left Spine Socket */}
                <div
                  style={{
                    width: 56,
                    display: 'flex',
                    justifyContent: 'center',
                    flexShrink: 0,
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {(() => {
                    const sel = getRuneById(runes.primaryRunes[0]);
                    return (
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          border: `2px solid ${primaryColor}`,
                          background: '#0b101b',
                          boxShadow: `0 0 10px ${primaryColor}66`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                        }}
                      >
                        {sel && (
                          <img
                            src={getRuneIconUrl(sel.icon)}
                            alt={sel.name}
                            style={{ width: 26, height: 26, objectFit: 'contain' }}
                          />
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Keystone Icons */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#9aa8b8', letterSpacing: 0.4 }}>
                    핵심 룬 · <strong style={{ color: primaryColor }}>{primaryTree.name}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {(primaryTree.slots[0]?.runes || []).map((r) => {
                      const active = runes.primaryRunes[0] === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleSelectPrimaryRune(0, r.id)}
                          onMouseEnter={() =>
                            setHoverInfo({
                              name: r.name,
                              desc: r.shortDesc,
                              iconUrl: getRuneIconUrl(r.icon),
                              color: primaryColor,
                            })
                          }
                          onMouseLeave={() => setHoverInfo(null)}
                          title={r.name}
                          style={{
                            width: 54,
                            height: 54,
                            borderRadius: '50%',
                            padding: 2,
                            border: active
                              ? `2px solid ${primaryColor}`
                              : '1.5px solid transparent',
                            background: active
                              ? `radial-gradient(circle, ${primaryColor}38, rgba(10,14,24,0.9))`
                              : 'transparent',
                            boxShadow: active ? `0 0 16px ${primaryColor}88` : undefined,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transform: active ? 'scale(1.06)' : 'scale(0.96)',
                            transition: 'all 0.14s ease',
                          }}
                        >
                          <img
                            src={getRuneIconUrl(r.icon)}
                            alt={r.name}
                            style={{
                              width: 48,
                              height: 48,
                              objectFit: 'contain',
                              filter: active
                                ? 'drop-shadow(0 0 6px rgba(255,220,130,0.45))'
                                : 'grayscale(82%) opacity(0.5)',
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <div style={dividerStyle} />
                </div>
              </div>

              {/* Rows 1, 2, 3: General Primary Runes */}
              {([1, 2, 3] as const).map((slotIdx) => {
                const slotRunes = primaryTree.slots[slotIdx]?.runes || [];
                const selectedId = runes.primaryRunes[slotIdx];
                const selectedRune = getRuneById(selectedId);
                return (
                  <div key={slotIdx} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    {/* Spine Node */}
                    <div
                      style={{
                        width: 56,
                        display: 'flex',
                        justifyContent: 'center',
                        flexShrink: 0,
                        position: 'relative',
                        zIndex: 1,
                      }}
                    >
                      <div
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          border: `2px solid ${primaryColor}`,
                          background: '#0b101b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                        }}
                      >
                        {selectedRune && (
                          <img
                            src={getRuneIconUrl(selectedRune.icon)}
                            alt={selectedRune.name}
                            style={{ width: 20, height: 20, objectFit: 'cover', borderRadius: '50%' }}
                          />
                        )}
                      </div>
                    </div>

                    {/* 3 Circular Sub-Rune Icons */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                        {slotRunes.map((r) => {
                          const active = selectedId === r.id;
                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => handleSelectPrimaryRune(slotIdx, r.id)}
                              onMouseEnter={() =>
                                setHoverInfo({
                                  name: r.name,
                                  desc: r.shortDesc,
                                  iconUrl: getRuneIconUrl(r.icon),
                                  color: primaryColor,
                                })
                              }
                              onMouseLeave={() => setHoverInfo(null)}
                              title={r.name}
                              style={{
                                width: 42,
                                height: 42,
                                borderRadius: '50%',
                                padding: 0,
                                border: active
                                  ? `2px solid ${primaryColor}`
                                  : '1.5px solid rgba(200, 170, 110, 0.25)',
                                background: '#0b111d',
                                boxShadow: active ? `0 0 14px ${primaryColor}77` : undefined,
                                overflow: 'hidden',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.14s ease',
                              }}
                            >
                              <img
                                src={getRuneIconUrl(r.icon)}
                                alt={r.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  filter: active ? 'none' : 'grayscale(85%) opacity(0.45)',
                                }}
                              />
                            </button>
                          );
                        })}
                      </div>
                      {slotIdx < 3 && <div style={dividerStyle} />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ================= RIGHT: SECONDARY TREE + STAT SHARDS ================= */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Top Row: Secondary Emblem + 4 Other Path Selectors */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  border: `2px solid ${secondaryColor}`,
                  boxShadow: `0 0 18px ${secondaryColor}55, inset 0 0 10px ${secondaryColor}33`,
                  background: 'radial-gradient(circle, rgba(20, 26, 40, 0.95), rgba(6, 10, 18, 0.98))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <img
                  src={getRuneIconUrl(secondaryTree.icon)}
                  alt={secondaryTree.name}
                  style={{ width: 30, height: 30, objectFit: 'contain' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {secondaryTreesList.map((t) => {
                  const active = t.id === secondaryTree.id;
                  const tColor = RUNE_TREE_COLORS[t.id] ?? '#7b8cff';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectSecondaryTree(t.id)}
                      onMouseEnter={() =>
                        setHoverInfo({
                          name: `보조 빌드: ${t.name}`,
                          desc: '서로 다른 줄에서 보조 룬 2개를 선택하세요',
                          iconUrl: getRuneIconUrl(t.icon),
                          color: tColor,
                        })
                      }
                      onMouseLeave={() => setHoverInfo(null)}
                      title={t.name}
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        padding: 0,
                        border: active
                          ? `2px solid ${tColor}`
                          : '1.5px solid rgba(200, 170, 110, 0.22)',
                        background: active ? `${tColor}24` : 'rgba(8, 13, 24, 0.72)',
                        boxShadow: active ? `0 0 12px ${tColor}66` : undefined,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        opacity: active ? 1 : 0.58,
                        transition: 'all 0.14s ease',
                      }}
                    >
                      <img
                        src={getRuneIconUrl(t.icon)}
                        alt={t.name}
                        style={{
                          width: 22,
                          height: 22,
                          objectFit: 'contain',
                          filter: active ? 'none' : 'grayscale(45%)',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary Spine (2 Nodes) + 3×3 Sub-Rune Grid */}
            <div style={{ position: 'relative', display: 'flex', gap: 16 }}>
              {/* Left Secondary Spine Column */}
              <div
                style={{
                  width: 56,
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'space-around',
                  padding: '12px 0',
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 27,
                    top: -12,
                    bottom: 24,
                    width: 3,
                    borderRadius: 99,
                    background: `linear-gradient(180deg, ${secondaryColor}, ${secondaryColor}44)`,
                    boxShadow: `0 0 10px ${secondaryColor}66`,
                    pointerEvents: 'none',
                  }}
                />
                {runes.secondaryRunes.map((secId, idx) => {
                  const secRune = getRuneById(secId);
                  return (
                    <div
                      key={idx}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        border: `2px solid ${secondaryColor}`,
                        background: '#0b101b',
                        boxShadow: `0 0 10px ${secondaryColor}66`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        position: 'relative',
                        zIndex: 1,
                      }}
                    >
                      {secRune && (
                        <img
                          src={getRuneIconUrl(secRune.icon)}
                          alt={secRune.name}
                          style={{ width: 22, height: 22, objectFit: 'cover', borderRadius: '50%' }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Right: 3×3 Secondary Sub-Rune Picker */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
                {([1, 2, 3] as const).map((rowIdx) => {
                  const rowRunes = secondaryTree.slots[rowIdx]?.runes || [];
                  return (
                    <div key={rowIdx} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                        {rowRunes.map((r) => {
                          const active = runes.secondaryRunes.includes(r.id);
                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => handleSelectSecondaryRune(rowIdx, r.id)}
                              onMouseEnter={() =>
                                setHoverInfo({
                                  name: r.name,
                                  desc: r.shortDesc,
                                  iconUrl: getRuneIconUrl(r.icon),
                                  color: secondaryColor,
                                })
                              }
                              onMouseLeave={() => setHoverInfo(null)}
                              title={r.name}
                              style={{
                                width: 40,
                                height: 40,
                                borderRadius: '50%',
                                padding: 0,
                                border: active
                                  ? `2px solid ${secondaryColor}`
                                  : '1.5px solid rgba(200, 170, 110, 0.25)',
                                background: '#0b111d',
                                boxShadow: active ? `0 0 14px ${secondaryColor}88` : undefined,
                                overflow: 'hidden',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.14s ease',
                              }}
                            >
                              <img
                                src={getRuneIconUrl(r.icon)}
                                alt={r.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  filter: active ? 'none' : 'grayscale(85%) opacity(0.45)',
                                }}
                              />
                            </button>
                          );
                        })}
                      </div>
                      {rowIdx < 3 && <div style={dividerStyle} />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Stat Shards (3 Compact Official Icon Rows) */}
            <div
              style={{
                marginTop: 6,
                paddingTop: 12,
                borderTop: '1px solid rgba(200, 170, 110, 0.24)',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <div
                style={{
                  width: 56,
                  textAlign: 'center',
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#8e9bae',
                  flexShrink: 0,
                  lineHeight: 1.35,
                }}
              >
                능력치
                <br />
                파편
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {([
                  { row: 0 as const, items: SHARD_ROWS_UI.row1, selected: runes.shards[0] },
                  { row: 1 as const, items: SHARD_ROWS_UI.row2, selected: runes.shards[1] },
                  { row: 2 as const, items: SHARD_ROWS_UI.row3, selected: runes.shards[2] },
                ]).map(({ row, items, selected }) => (
                  <div key={row} style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
                    {items.map((sh) => {
                      const active = selected === sh.id;
                      return (
                        <button
                          key={`${row}-${sh.id}`}
                          type="button"
                          onClick={() => handleSelectShard(row, sh.id)}
                          onMouseEnter={() =>
                            setHoverInfo({
                              name: sh.name,
                              desc: sh.desc,
                              iconUrl: sh.icon,
                              color: '#f2c94c',
                            })
                          }
                          onMouseLeave={() => setHoverInfo(null)}
                          title={`${sh.name}: ${sh.desc}`}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            padding: 3,
                            border: active
                              ? '2px solid #f2c94c'
                              : '1.5px solid rgba(200, 170, 110, 0.28)',
                            background: active ? 'rgba(242, 201, 76, 0.18)' : 'rgba(8, 12, 22, 0.85)',
                            boxShadow: active ? '0 0 10px rgba(242, 201, 76, 0.55)' : undefined,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <img
                            src={sh.icon}
                            alt={sh.name}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'contain',
                              filter: active ? 'none' : 'grayscale(80%) opacity(0.45)',
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Fixed-Height Hover Tooltip / Active Bonus Bar */}
        <div
          style={{
            minHeight: 54,
            padding: '9px 20px',
            borderTop: '1px solid rgba(200, 170, 110, 0.25)',
            background: 'rgba(5, 9, 17, 0.9)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {hoverInfo ? (
            <>
              {hoverInfo.iconUrl && (
                <img
                  src={hoverInfo.iconUrl}
                  alt={hoverInfo.name}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    border: `1.5px solid ${hoverInfo.color}`,
                    objectFit: 'contain',
                    flexShrink: 0,
                  }}
                />
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: hoverInfo.color }}>
                  {hoverInfo.name}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: '#c8d2de',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {hoverInfo.desc}
                </div>
              </div>
            </>
          ) : (
            <div
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <strong style={{ color: primaryColor }}>{primaryTree.name}</strong>
                <span style={{ color: '#6d7a8c' }}>+</span>
                <strong style={{ color: secondaryColor }}>{secondaryTree.name}</strong>
                <span style={{ color: '#6d7a8c' }}>·</span>
                <span style={{ color: '#f0e6d2', fontWeight: 700 }}>
                  {getRuneById(runes.primaryRunes[0])?.name ?? '치명적 속도'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 10, fontSize: 11, flexWrap: 'wrap' }}>
                {summary.ad > 0 && <span style={{ color: '#ff944d' }}>공격력 +{summary.ad}</span>}
                {summary.asPct > 0 && <span style={{ color: '#0ac8b9' }}>공속 +{summary.asPct}%</span>}
                {(summary.msPct > 0 || summary.msFlat > 0) && (
                  <span style={{ color: '#2ecc71' }}>
                    이속 {summary.msFlat > 0 ? `+${summary.msFlat} ` : ''}
                    {summary.msPct > 0 ? `+${summary.msPct}%` : ''}
                  </span>
                )}
                {summary.lifestealPct > 0 && (
                  <span style={{ color: '#ff6b81' }}>흡혈 +{summary.lifestealPct}%</span>
                )}
                {summary.bonusHp > 0 && <span style={{ color: '#5cd65c' }}>체력 +{summary.bonusHp}</span>}
                {summary.armor > 0 && <span style={{ color: '#66b3ff' }}>방/마 +{summary.armor}</span>}
                {summary.abilityHaste > 0 && (
                  <span style={{ color: '#4de1ff' }}>가속 +{summary.abilityHaste}</span>
                )}
                {summary.tenacityPct > 0 && (
                  <span style={{ color: '#b76cff' }}>강인함 +{summary.tenacityPct}%</span>
                )}
                <span style={{ color: '#6d7a8c', fontSize: 10 }}>
                  (아이콘에 마우스를 올리면 상세 설명 표시)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
