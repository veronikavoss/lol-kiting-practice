import React, { useMemo, useState } from 'react';
import { Ban, Search, Sparkles, Users, X } from 'lucide-react';
import { getAllChampions, getLolDbStatus } from '../data/lolDb';
import { ChampionId } from '../types/game';

interface ChampionPickerModalProps {
  open: boolean;
  title: string;
  selectedId: ChampionId;
  allowNone?: boolean;
  isNoneSelected?: boolean;
  onSelect: (id: ChampionId) => void;
  onSelectNone?: () => void;
  onClose: () => void;
}

const ROLE_FILTERS = [
  { id: 'ALL', label: '전체' },
  { id: 'SIGNATURE', label: '전용 스킬(3)' },
  { id: 'MARKSMAN', label: '원거리 딜러' },
  { id: 'FIGHTER', label: '전사' },
  { id: 'TANK', label: '탱커' },
  { id: 'MAGE', label: '마법사' },
  { id: 'ASSASSIN', label: '암살자' },
  { id: 'SUPPORT', label: '서포터' },
];

export const ChampionPickerModal: React.FC<ChampionPickerModalProps> = ({
  open,
  title,
  selectedId,
  allowNone = false,
  isNoneSelected = false,
  onSelect,
  onSelectNone,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const dbStatus = getLolDbStatus();
  const allChampions = getAllChampions();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allChampions.filter((c) => {
      if (roleFilter === 'SIGNATURE' && !c.isSignature) return false;
      if (roleFilter !== 'ALL' && roleFilter !== 'SIGNATURE') {
        const roles = (c.roles || []).map((r) => r.toUpperCase());
        if (!roles.includes(roleFilter)) return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        (c.ddragonKey || '').toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q)
      );
    });
  }, [allChampions, query, roleFilter]);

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
        zIndex: 65,
        background: 'rgba(2, 6, 12, 0.8)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="hex-panel"
        style={{
          width: 760,
          maxWidth: '94vw',
          height: '84vh',
          maxHeight: 680,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 12,
          padding: '16px 18px',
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
            paddingBottom: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="#0ac8b9" />
            <span style={{ fontSize: 16, fontWeight: 800 }}>{title}</span>
            <span style={{ fontSize: 11, color: '#8e9bae' }}>
              ({filtered.length}/{allChampions.length}명 ·{' '}
              {dbStatus.loaded ? `v${dbStatus.version}` : '로컬 DB'})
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

        {/* Search & Role Filters */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={14}
              color="#8e9bae"
              style={{ position: 'absolute', left: 10, pointerEvents: 'none' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="챔피언 이름 검색 (예: 징크스, 카이사, 애쉬, 다리우스, 문도...)"
              style={{
                width: '100%',
                padding: '7px 12px 7px 32px',
                borderRadius: 7,
                background: 'rgba(1, 10, 19, 0.85)',
                border: '1px solid rgba(200, 170, 110, 0.35)',
                color: '#f0e6d2',
                fontSize: 12,
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {ROLE_FILTERS.map((rf) => (
              <button
                key={rf.id}
                onClick={() => setRoleFilter(rf.id)}
                className={`hex-btn ${roleFilter === rf.id ? 'hex-btn-active' : ''}`}
                style={{ padding: '4px 9px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}
              >
                {rf.label}
              </button>
            ))}
          </div>
        </div>

        {/* Compact OP.GG-style Champion Grid */}
        <div
          className="hex-scroll"
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
            gap: 7,
            alignContent: 'start',
            paddingRight: 4,
          }}
        >
          {allowNone && onSelectNone && (
            <button
              onClick={() => {
                onSelectNone();
                onClose();
              }}
              className={`hex-btn ${isNoneSelected ? 'hex-btn-gold-active' : ''}`}
              title="적 챔피언을 배치하지 않고 허수아비·미니언만으로 자유 연습합니다"
              style={{
                padding: '7px 5px',
                borderRadius: 8,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                borderColor: isNoneSelected ? '#f2c94c' : 'rgba(232, 64, 87, 0.45)',
                background: isNoneSelected ? 'rgba(242, 201, 76, 0.14)' : 'rgba(30, 14, 20, 0.65)',
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 8,
                  border: `1.5px dashed ${isNoneSelected ? '#f2c94c' : '#ff7b89'}`,
                  background: '#130b10',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ban size={22} color={isNoneSelected ? '#f2c94c' : '#ff7b89'} />
              </div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: isNoneSelected ? '#f2c94c' : '#ff9ca6',
                }}
              >
                챔피언 없음
              </div>
              <div style={{ fontSize: 9, color: '#8e9bae' }}>적 미배치 연습</div>
            </button>
          )}
          {filtered.map((champ) => {
            const active = !isNoneSelected && selectedId === champ.id;
            return (
              <button
                key={champ.id}
                onClick={() => {
                  onSelect(champ.id);
                  onClose();
                }}
                className={`hex-btn ${active ? 'hex-btn-gold-active' : ''}`}
                title={`${champ.name} (${champ.title})\n사거리 ${champ.baseRange} · 선딜 ${(champ.windupPercent * 100).toFixed(1)}% · 기본 공속 ${champ.baseAS.toFixed(3)}`}
                style={{
                  padding: '7px 5px',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  borderColor: active
                    ? champ.accentColor
                    : champ.isSignature
                    ? 'rgba(242, 201, 76, 0.45)'
                    : 'rgba(200, 170, 110, 0.2)',
                  position: 'relative',
                }}
              >
                {champ.isSignature && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 3,
                      right: 3,
                      background: 'rgba(242, 201, 76, 0.22)',
                      border: '1px solid #f2c94c',
                      borderRadius: 4,
                      padding: '0 3px',
                      fontSize: 8,
                      fontWeight: 800,
                      color: '#f2c94c',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Sparkles size={8} />전용
                  </span>
                )}
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 8,
                    overflow: 'hidden',
                    border: `1.5px solid ${active ? champ.accentColor : 'rgba(200,170,110,0.35)'}`,
                    background: '#0b1628',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {champ.iconUrl ? (
                    <img
                      src={champ.iconUrl}
                      alt={champ.name}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span style={{ fontSize: 12, fontWeight: 800, color: champ.accentColor }}>
                      {champ.name.slice(0, 3)}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: active ? '#f2c94c' : '#f0e6d2',
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {champ.name}
                </div>
                <div style={{ fontSize: 9, color: '#8e9bae' }}>
                  사거리 {champ.baseRange} · {(champ.windupPercent * 100).toFixed(0)}%
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
