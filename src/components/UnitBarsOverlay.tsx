import React from 'react';

interface UnitBarsOverlayProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export const UnitBarsOverlay: React.FC<UnitBarsOverlayProps> = ({ canvasRef }) => {
  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 10,
      }}
    />
  );
};
