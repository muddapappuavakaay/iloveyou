import React, { useEffect, useMemo, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { LANGUAGES, TOTAL_LANGUAGES } from '../data/languages';

export default function LanguageDisplay({
  isOpen,
  onClose,
  highlightedLangIndex,
  onSelectLanguage,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGES.map((item, idx) => ({ ...item, idx }));
    return LANGUAGES.map((item, idx) => ({ ...item, idx })).filter(
      (item) =>
        item.language.toLowerCase().includes(q) ||
        item.phrase.toLowerCase().includes(q) ||
        item.romanization.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="language-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="117 Languages of Love">
      <div className="language-modal" onClick={(e) => e.stopPropagation()}>
        <header className="language-modal-header">
          <div>
            <p className="language-modal-eyebrow">THE LANGUAGE OF LOVE</p>
            <h2 className="language-modal-title">{TOTAL_LANGUAGES} Ways to Say &ldquo;I Love You&rdquo;</h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close languages panel"
          >
            <X size={18} />
          </button>
        </header>

        <div className="language-modal-toolbar">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search language or phrase..."
              aria-label="Search languages"
            />
          </div>
          {highlightedLangIndex !== null && (
            <button
              type="button"
              className="clear-highlight-btn"
              onClick={() => onSelectLanguage(null)}
            >
              <Sparkles size={13} />
              <span>Clear Spotlight</span>
            </button>
          )}
        </div>

        <p className="language-modal-hint">
          Select any language to illuminate its sentences on the 3D rose.
        </p>

        <div className="language-grid">
          {filtered.map((item) => {
            const isSelected = highlightedLangIndex === item.idx;
            return (
              <button
                key={item.id}
                type="button"
                className={`language-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onSelectLanguage(isSelected ? null : item.idx)}
              >
                <span className="lang-phrase">{item.phrase}</span>
                <span className="lang-name">
                  {item.language}
                  {item.romanization ? ` · ${item.romanization}` : ''}
                </span>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="language-empty">No matching languages found.</div>
          )}
        </div>
      </div>
    </div>
  );
}
