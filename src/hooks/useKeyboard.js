'use client';

import { useEffect, useRef } from 'react';
import { SHORTCUTS } from '@/lib/keyboard';

/**
 * useKeyboard — register keyboard shortcuts anywhere in the app.
 *
 * @param {Object} shortcuts  Map of SHORTCUT_NAME → handler function.
 *   e.g. { TOGGLE_SIDEBAR: () => toggle(), NEW_SALES: () => router.push('/sales') }
 *   The key must match a key in the SHORTCUTS constants object.
 *
 * Uses a ref internally so handlers always reflect the latest closure
 * without the useEffect re-running on every render.
 */
export function useKeyboard(shortcuts) {
  // Keep a live ref so event listeners always see the latest handlers.
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  useEffect(() => {
    function handleKeyDown(e) {
      const tag = e.target.tagName.toLowerCase();
      const isInput =
        tag === 'input' ||
        tag === 'textarea' ||
        e.target.contentEditable === 'true';

      for (const [action, handler] of Object.entries(shortcutsRef.current)) {
        const shortcut = SHORTCUTS[action];
        if (!shortcut || !e.key || !shortcut.key) continue;

        const keyMatch = e.key.toLowerCase() === shortcut.key.toLowerCase();
        const ctrlMatch = !!e.ctrlKey === !!shortcut.ctrl;
        const altMatch = !!e.altKey === !!shortcut.alt;
        const shiftMatch = !!e.shiftKey === !!shortcut.shift;

        if (keyMatch && ctrlMatch && altMatch && shiftMatch) {
          if (!isInput || shortcut.allowInInput) {
            e.preventDefault();
            handler();
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []); // Empty — we use the ref for live access to handlers.
}
