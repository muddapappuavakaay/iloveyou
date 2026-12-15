import React from 'react';
import { Globe, Pause, Play, RotateCcw } from 'lucide-react';

export default function Controls({
  autoRotate,
  onToggleAutoRotate,
  onReplay,
  onOpenLanguages,
  showLanguages,
}) {
  return (
    <nav className="controls-bar" aria-label="Rose scene controls">
      <button
        type="button"
        className="control-btn"
        onClick={onReplay}
        title="Replay assembly animation"
      >
        <RotateCcw size={14} strokeWidth={1.8} />
        <span>Reassemble</span>
      </button>

      <button
        type="button"
        className={`control-btn ${autoRotate ? 'is-active' : ''}`}
        onClick={onToggleAutoRotate}
        title={autoRotate ? 'Pause automatic rotation' : 'Resume automatic rotation'}
        aria-pressed={autoRotate}
      >
        {autoRotate ? <Pause size={14} strokeWidth={1.8} /> : <Play size={14} strokeWidth={1.8} />}
        <span>{autoRotate ? 'Rotate: On' : 'Rotate: Off'}</span>
      </button>

      <button
        type="button"
        className={`control-btn ${showLanguages ? 'is-active' : ''}`}
        onClick={onOpenLanguages}
        title="View all 117 languages"
        aria-expanded={showLanguages}
      >
        <Globe size={14} strokeWidth={1.8} />
        <span>Languages</span>
      </button>
    </nav>
  );
}
