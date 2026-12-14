import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, LayoutAnimation } from 'react-native';

export const sectionMotionDuration = 200;
const ReducedMotionContext = createContext(true);

export function SectionMotionProvider({ children }: { children: ReactNode }) {
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    let active = true;
    let receivedChange = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', enabled => {
      receivedChange = true;
      setReducedMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (active && !receivedChange) setReducedMotion(enabled);
    }).catch(() => {});
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return <ReducedMotionContext.Provider value={reducedMotion}>{children}</ReducedMotionContext.Provider>;
}

export function useReducedSectionMotion() {
  return useContext(ReducedMotionContext);
}

export function useAnimateSection() {
  const reducedMotion = useReducedSectionMotion();
  return () => {
    if (!reducedMotion) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(sectionMotionDuration, 'easeInEaseOut', 'opacity'),
      );
    }
  };
}
