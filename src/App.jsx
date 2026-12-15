import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { X } from 'lucide-react';
import Rose3D from './components/Rose3D';
import Counter from './components/Counter';
import Controls from './components/Controls';
import LanguageDisplay from './components/LanguageDisplay';
import { LANGUAGES } from './data/languages';

export default function App() {
  const [autoRotate, setAutoRotate] = useState(true);
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [showLanguages, setShowLanguages] = useState(false);
  const [highlightedLangIndex, setHighlightedLangIndex] = useState(null);

  const footerRef = useRef(null);

  useEffect(() => {
    if (!footerRef.current) return;
    const tween = gsap.fromTo(
      footerRef.current,
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 1.8, delay: 0.7, ease: 'power2.out' }
    );
    return () => tween.kill();
  }, [replayTrigger]);

  const handleReplay = useCallback(() => {
    setReplayTrigger((prev) => prev + 1);
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => !prev);
  }, []);

  const handleToggleLanguages = useCallback(() => {
    setShowLanguages((prev) => !prev);
  }, []);

  const activeLanguage =
    highlightedLangIndex !== null ? LANGUAGES[highlightedLangIndex] : null;

  return (
    <main className="app-shell">
      <Rose3D
        autoRotate={autoRotate}
        replayTrigger={replayTrigger}
        highlightedLangIndex={highlightedLangIndex}
      />

      <div className="ui-overlay">
        <Counter replayTrigger={replayTrigger} />

        <Controls
          autoRotate={autoRotate}
          onToggleAutoRotate={handleToggleAutoRotate}
          onReplay={handleReplay}
          onOpenLanguages={handleToggleLanguages}
          showLanguages={showLanguages}
        />

        {activeLanguage && (
          <div className="active-language-pill" role="status">
            <span className="pill-phrase">{activeLanguage.phrase}</span>
            <span className="pill-meta">{activeLanguage.language}</span>
            <button
              type="button"
              className="pill-clear"
              onClick={() => setHighlightedLangIndex(null)}
              aria-label="Clear highlighted language"
            >
              <X size={12} />
            </button>
          </div>
        )}

        <footer ref={footerRef} className="poetic-footer">
          <p className="poetic-quote">
            Every language has a different way of saying it,
            <br />
            but the feeling remains the same.
          </p>
          <h1 className="poetic-headline">I LOVE YOU</h1>
          <p className="interaction-hint">Drag to rotate · Scroll to zoom</p>
        </footer>
      </div>

      <LanguageDisplay
        isOpen={showLanguages}
        onClose={() => setShowLanguages(false)}
        highlightedLangIndex={highlightedLangIndex}
        onSelectLanguage={(idx) => setHighlightedLangIndex(idx)}
      />
    </main>
  );
}
