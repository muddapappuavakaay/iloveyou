import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { TOTAL_LANGUAGES, TOTAL_SENTENCES } from '../data/languages';

export default function Counter({ replayTrigger }) {
  const [sentencesCount, setSentencesCount] = useState(0);
  const [languagesCount, setLanguagesCount] = useState(0);
  const containerRef = useRef(null);

  useEffect(() => {
    const state = { sentences: 0, languages: 0 };

    const tween = gsap.to(state, {
      sentences: TOTAL_SENTENCES,
      languages: TOTAL_LANGUAGES,
      duration: 3.1,
      ease: 'power2.out',
      onUpdate: () => {
        setSentencesCount(Math.round(state.sentences));
        setLanguagesCount(Math.round(state.languages));
      },
    });

    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, y: -8 },
        { opacity: 1, y: 0, duration: 1.0, ease: 'power2.out' }
      );
    }

    return () => tween.kill();
  }, [replayTrigger]);

  return (
    <aside ref={containerRef} className="counter-panel" aria-label="Rose dataset statistics">
      <div className="counter-block">
        <span className="counter-label">SENTENCES</span>
        <span className="counter-value">
          {sentencesCount.toLocaleString('en-US')} <span className="counter-total">/ {TOTAL_SENTENCES.toLocaleString('en-US')}</span>
        </span>
      </div>

      <div className="counter-block">
        <span className="counter-label">LANGUAGES</span>
        <span className="counter-value">
          {languagesCount.toLocaleString('en-US')} <span className="counter-total">/ {TOTAL_LANGUAGES.toLocaleString('en-US')}</span>
        </span>
      </div>
    </aside>
  );
}
