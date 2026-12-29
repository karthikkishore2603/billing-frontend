'use client';

import { useEffect } from 'react';

/**
 * useFormNavigation — intercept Enter and Shift+Enter to move focus between form fields.
 * Mimics traditional desktop ERP behavior.
 * 
 * @param {React.RefObject} formRef - Ref to the container element (form or div)
 * @param {Function} onSubmit - Function to call on Ctrl+Enter
 */
export function useFormNavigation(formRef, onSubmit) {
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const handleKeyDown = (e) => {
      // Allow Ctrl+Enter to submit
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (onSubmit) onSubmit();
        return;
      }

      if (e.key === 'Enter') {
        const activeElement = document.activeElement;
        
        // Let standard elements handle their own Enter behavior
        if (activeElement) {
          const tag = activeElement.tagName.toLowerCase();
          // Textareas need Enter for newlines
          if (tag === 'textarea') return;
          // Buttons need Enter to click
          if (tag === 'button') return;
          // Let open dropdowns/selects (like Ant Design) handle Enter to select an item
          if (activeElement.getAttribute('aria-expanded') === 'true') return;
        }

        const focusableElements = Array.from(
          form.querySelectorAll(
            'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter(el => {
          // exclude invisible elements
          return el.offsetWidth > 0 && el.offsetHeight > 0;
        });

        const currentIndex = focusableElements.indexOf(activeElement);
        
        if (!e.shiftKey) {
          // Go to next
          if (currentIndex > -1 && currentIndex < focusableElements.length - 1) {
            e.preventDefault();
            focusableElements[currentIndex + 1].focus();
          }
        } else {
          // Go to previous
          if (currentIndex > 0) {
            e.preventDefault();
            focusableElements[currentIndex - 1].focus();
          }
        }
      }
    };

    form.addEventListener('keydown', handleKeyDown);
    return () => form.removeEventListener('keydown', handleKeyDown);
  }, [formRef, onSubmit]);
}
