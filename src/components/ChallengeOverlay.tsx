import React from 'react';
import { Award, RotateCcw, Trophy } from 'lucide-react';
import { CHAMPION_SPECS } from '../game/constants';
import { HudSnapshot } from '../types/game';

interface ChallengeOverlayProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onBackToSandbox: () => void;
}

export const ChallengeOverlay: React.FC<ChallengeOverlayProps> = ({
  hud,
  onRestart,
  onBackToSandbox,
}) => {
  if (hud.mode !== 'challenge') return null;

  const mins = String(Math.floor(hud.challengeSurvivalSec / 60)).padStart(2, '0');
  const secs = String(hud.challengeSurvivalSec % 60).padStart(2, '0');

  return (
    <>
      {/* Top-center live Challenge status bar */}
      <div
        data-hud="true"
        onMouseDown={(e) => e.stopPropagation()}
        className="hex-panel"
        style={{
          position: 'absolute',
          top: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 25,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          padding: '8px 20px',
          borderRadius: 999,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Trophy size={15} color="#f2c94c" />
          <span style={{ fontSize: 13, fontWeight: 800, color: '#f2c94c' }}>
            WAVE {hud.challengeWave}
          </span>
        </div>
        <div style={{ width: 1, height: 16, background: 'rgba(200,170,110,0.3)' }} />
        <div style={{ fontSize: 12, color: '#d4dce6' }}>
          생존 <strong style={{ color: '#0ac8b9' }}>{mins}:{secs}</strong>
        </div>
        <div style={{ width: 1, height: 16, background: 'rgba(200,170,110,0.3)' }} />
        <div style={{ fontSize: 12, color: '#d4dce6' }}>
          점수 <strong style={{ color: '#ffffff' }}>{hud.challengeScore.toLocaleString()}</strong>
        </div>
      </div>

      {/* Game Over Modal */}
      {hud.challengeGameOver && hud.challengeResult && (
        <div
          data-hud="true"
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 40,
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
              width: 440,
              borderRadius: 12,
              padding: '22px 24px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 12, color: '#c8aa6e', fontWeight: 700, letterSpacing: 1 }}>
              CHALLENGE RESULT
            </div>
            <h2 style={{ margin: '4px 0 12px', fontSize: 26, color: '#ff4757' }}>전투 종료</h2>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 22px',
                borderRadius: 10,
                background: 'rgba(200, 170, 110, 0.14)',
                border: '1px solid #c8aa6e',
                marginBottom: 16,
              }}
            >
              <Award size={26} color="#f2c94c" />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 11, color: '#b4c0cf' }}>최종 등급 / 점수</div>
                <div style={{ fontSize: 22, fontWeight: 900, color: '#f2c94c' }}>
                  {hud.challengeResult.grade} · {hud.challengeResult.score.toLocaleString()}점
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 8,
                marginBottom: 16,
                fontSize: 11,
              }}
            >
              {[
                { lbl: '웨이브', val: `${hud.challengeResult.wave}` },
                { lbl: '생존 시간', val: `${hud.challengeResult.survivalSec}초` },
                { lbl: '처치/CS', val: `${hud.challengeResult.kills} / ${hud.challengeResult.cs}` },
                { lbl: '평타 효율', val: `${hud.challengeResult.efficiencyPct}%` },
              ].map((cell) => (
                <div
                  key={cell.lbl}
                  style={{
                    background: 'rgba(1, 10, 19, 0.75)',
                    padding: '8px 6px',
                    borderRadius: 6,
                    border: '1px solid rgba(200, 170, 110, 0.2)',
                  }}
                >
                  <div style={{ color: '#8e9bae', fontSize: 10 }}>{cell.lbl}</div>
                  <div style={{ color: '#f0e6d2', fontWeight: 800, marginTop: 2 }}>{cell.val}</div>
                </div>
              ))}
            </div>

            {hud.challengeRecords.length > 0 && (
              <div style={{ textAlign: 'left', marginBottom: 18 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#c8aa6e', marginBottom: 6 }}>
                  최고 기록 TOP 5
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {hud.challengeRecords.map((rec, idx) => (
                    <div
                      key={rec.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        padding: '4px 8px',
                        borderRadius: 4,
                        background:
                          rec.id === hud.challengeResult?.id
                            ? 'rgba(10, 200, 185, 0.2)'
                            : 'rgba(1, 10, 19, 0.6)',
                      }}
                    >
                      <span>
                        #{idx + 1} [{rec.grade}] {CHAMPION_SPECS[rec.championId].name} (W{rec.wave})
                      </span>
                      <strong style={{ color: '#f2c94c' }}>{rec.score.toLocaleString()}점</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                onClick={onRestart}
                className="hex-btn hex-btn-gold-active"
                style={{
                  padding: '9px 12px',
                  borderRadius: 7,
                  fontSize: 13,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <RotateCcw size={14} />
                다시 도전
              </button>
              <button
                onClick={onBackToSandbox}
                className="hex-btn"
                style={{ padding: '9px 12px', borderRadius: 7, fontSize: 13, fontWeight: 700 }}
              >
                샌드박스로 복귀
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
