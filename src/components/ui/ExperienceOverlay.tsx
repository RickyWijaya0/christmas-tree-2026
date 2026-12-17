import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface ExperienceOverlayProps {
  introComplete: boolean;
}

export const ExperienceOverlay: React.FC<ExperienceOverlayProps> = ({
  introComplete,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  useEffect(() => {
    const doc = document as Document & {
      webkitFullscreenEnabled?: boolean;
    };
    setCanFullscreen(Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled));

    const handleFsChange = () => {
      const fsDoc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || fsDoc.webkitFullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      const doc = document as Document & {
        webkitExitFullscreen?: () => Promise<void>;
        webkitFullscreenElement?: Element | null;
      };

      if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
        if (docEl.requestFullscreen) await docEl.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial on restricted embeds
    }
  };

  return (
    <div className="ui-overlay" aria-live="polite">
      {/* Subtle top atmospheric scrim for greeting legibility */}
      <div className="top-scrim" aria-hidden="true" />

      {/* Top Greeting Header (Revealed after tree-growing intro completes) */}
      <header className={`greeting-header ${introComplete ? 'is-visible' : ''}`}>
        <h1 className="greeting-title">MERRY CHRISTMAS 2026</h1>
        <p className="greeting-subtitle">
          May Your Days Be Filled With Joy, Love &amp; Happiness.
        </p>
      </header>

      {/* Minimal Fullscreen Button Only */}
      {canFullscreen && (
        <div className="fullscreen-corner">
          <button
            type="button"
            className="fullscreen-btn"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Perkecil layar' : 'Perbesar layar'}
            title={isFullscreen ? 'Keluar Fullscreen' : 'Perbesar Layar'}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      )}
    </div>
  );
};
