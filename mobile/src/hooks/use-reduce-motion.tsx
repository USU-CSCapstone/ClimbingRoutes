import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

const ReducedMotion = createContext<boolean | null>(null);

/** One listener for the app, even with a long list of buttons on screen. */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduce, setReduce] = useState<boolean | null>(null);
  useEffect(() => {
    let waiting = true;
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
      waiting = false;
      setReduce(on);
    });
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (waiting) setReduce(on);
    });
    return () => {
      waiting = false;
      listener.remove();
    };
  }, []);
  return <ReducedMotion.Provider value={reduce}>{children}</ReducedMotion.Provider>;
}

/** Until the device answers, show the final state without movement. */
export function useReduceMotion() {
  return useContext(ReducedMotion);
}
