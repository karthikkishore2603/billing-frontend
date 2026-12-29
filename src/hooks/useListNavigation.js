'use client';

import { useEffect, useState } from 'react';

/**
 * useListNavigation — manage Arrow Up/Down and Enter for lists/tables.
 * 
 * @param {Array} items - The list of items being rendered
 * @param {Object} options - { onEnter, onAction, disabled }
 * @returns {Object} { focusedIndex, setFocusedIndex }
 */
export function useListNavigation(items, { onEnter, onAction, disabled = false } = {}) {
  const [focusedIndex, setFocusedIndex] = useState(0);

  // Reset focus when items change if we go out of bounds
  useEffect(() => {
    if (items.length > 0 && focusedIndex >= items.length) {
      setFocusedIndex(items.length - 1);
    }
  }, [items.length, focusedIndex]);

  useEffect(() => {
    if (disabled || items.length === 0) return;

    const handleKeyDown = (e) => {
      // Don't intercept if active element is an input/textarea/editable
      const active = document.activeElement;
      const tag = active?.tagName?.toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea' || active?.contentEditable === 'true';
      if (isInput) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => Math.min(prev + 1, items.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (onEnter && items[focusedIndex]) {
          onEnter(items[focusedIndex], focusedIndex);
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        // e.g. 'e' for Edit, 'a' for Adjust
        if (onAction && items[focusedIndex]) {
          onAction(e.key.toLowerCase(), items[focusedIndex], focusedIndex, e);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items, focusedIndex, onEnter, onAction, disabled]);

  return { focusedIndex, setFocusedIndex };
}
