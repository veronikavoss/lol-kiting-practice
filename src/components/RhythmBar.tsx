import React from 'react';
import { AttackPhase } from '../types/game';

interface RhythmBarProps {
  visible: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  attackPhase: AttackPhase;
  effectiveAS: number;
}

export const RhythmBar: React.FC<RhythmBarProps> = ({
  visible,
  canvasRef,
  attackPhase,
  effectiveAS,
}) => {
  if (!visible) return null;

  return (
    <div
      data-hud="true"
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        bottom: 158,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 25,
        width: 340,
        padding: '6px 10px',
        borderRadius: 6,
      }}
      className="hex-panel"
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 11,
          marginBottom: 4,
          color: '#a8b3c2',
        }}
      >
        <span>
          선딜 리듬 바{' '}
          <strong
            style={{
              color:
                attackPhase === 'WINDUP'
                  ? '#ff4757'
                  : attackPhase === 'COOLDOWN'
                  ? '#00ffcc'
                  : '#c8aa6e',
            }}
          >
            {attackPhase === 'WINDUP'
              ? '선딜(이동 금지!)'
              : attackPhase === 'COOLDOWN'
              ? '후딜 캔슬 가능!'
              : '공격 대기'}
          </strong>
        </span>
        <span style={{ color: '#0ac8b9', fontWeight: 700 }}>{effectiveAS.toFixed(2)} AS</span>
      </div>
      <canvas
        ref={canvasRef}
        width={320}
        height={12}
        style={{
          width: '100%',
          height: 12,
          borderRadius: 3,
          border: '1px solid rgba(200, 170, 110, 0.35)',
          display: 'block',
        }}
      />
    </div>
  );
};
