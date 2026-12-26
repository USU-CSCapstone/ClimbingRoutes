import type { KeyboardEvent } from 'react';

/** Keep keyboard changes on the same scale as a drag, including the end stops. */
export function sliderKeys(value: number, max: number, step: number, change: (next: number) => void) {
  return {
    tabIndex: 0 as const,
    onKeyDown(event: KeyboardEvent) {
      const values: Record<string, number> = {
        ArrowLeft: value - step,
        ArrowDown: value - step,
        ArrowRight: value + step,
        ArrowUp: value + step,
        PageDown: value - step * 10,
        PageUp: value + step * 10,
        Home: 0,
        End: max,
      };
      const next = values[event.key];
      if (typeof next !== 'number') return;
      event.preventDefault();
      event.stopPropagation();
      const clamped = Math.max(0, Math.min(max, next));
      if (clamped !== value) change(clamped);
    },
  };
}

/** Pressable handles Enter for choices but only gives buttons the Space key. */
export const choiceKeys = {
  onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== ' ' || event.defaultPrevented) return;
    event.preventDefault();
    if (!event.repeat && event.currentTarget.getAttribute('aria-disabled') !== 'true') {
      event.currentTarget.click();
    }
  },
};
