import { useWindowDimensions } from 'react-native';

import { Spacing } from '@/constants/theme';

export function useGuideLayout() {
  const { width, height } = useWindowDimensions();
  const wide = width >= 920;
  const gutter = wide ? Math.max((width - 1460) / 2, width * 0.05)
    : width >= 600 ? width * 0.06 : Spacing.three + Spacing.half;
  return { wide, width, height, gutter, gap: wide ? Math.min(width * 0.045, 86) : Spacing.three };
}
