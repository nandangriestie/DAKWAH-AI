import React from 'react';

interface SafeZoneOverlayProps {
  visible: boolean;
}

/**
 * Toggleable TikTok & Facebook Reels 9:16 Safe Zone guide (1080x1920 coordinates).
 * Shows exact areas obscured by platform header, right engagement icons, and bottom caption bar.
 */
export const SafeZoneOverlay: React.FC<SafeZoneOverlayProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 40,
      }}
    >
      {/* Top platform UI zone (0..130px) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 130,
          background: 'rgba(225, 29, 72, 0.18)',
          borderBottom: '2px dashed rgba(251, 113, 133, 0.7)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingBottom: 14,
          color: '#FDA4AF',
          fontSize: 22,
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontWeight: 600,
        }}
      >
        Area Header Reels / TikTok (130px)
      </div>

      {/* Right engagement icons column (right 140px, middle-bottom) */}
      <div
        style={{
          position: 'absolute',
          top: 760,
          right: 0,
          width: 140,
          height: 820,
          background: 'rgba(225, 29, 72, 0.16)',
          borderLeft: '2px dashed rgba(251, 113, 133, 0.7)',
          borderTop: '2px dashed rgba(251, 113, 133, 0.7)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 36,
          color: '#FDA4AF',
          fontSize: 20,
          fontFamily: '"Plus Jakarta Sans", sans-serif',
        }}
      >
        <span>Like</span>
        <span>Komen</span>
        <span>Bagikan</span>
      </div>

      {/* Bottom description & audio bar zone (bottom 330px) */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 330,
          background: 'rgba(225, 29, 72, 0.18)',
          borderTop: '2px dashed rgba(251, 113, 133, 0.7)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: 18,
          color: '#FDA4AF',
          fontSize: 22,
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontWeight: 600,
        }}
      >
        Area Deskripsi & Audio Reels / TikTok (330px)
      </div>

      {/* Safe center boundary indicator */}
      <div
        style={{
          position: 'absolute',
          top: 130,
          left: 60,
          right: 140,
          bottom: 330,
          border: '2px solid rgba(52, 211, 153, 0.55)',
          borderRadius: 12,
        }}
      />
    </div>
  );
};
