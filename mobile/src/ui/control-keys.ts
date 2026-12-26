import type { ViewProps } from 'react-native';

/** The phone equivalent of the web slider's arrow keys. */
export function sliderKeys(value: number, max: number, step: number, change: (next: number) => void): ViewProps {
  return {
    accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
    onAccessibilityAction(event) {
      const delta = event.nativeEvent.actionName === 'increment' ? step : -step;
      const next = Math.min(max, Math.max(0, value + delta));
      if (next !== value) change(next);
    },
  };
}

export const choiceKeys = {};
