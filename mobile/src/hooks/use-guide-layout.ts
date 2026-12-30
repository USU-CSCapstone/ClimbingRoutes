import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, TapTarget } from '@/constants/theme';

/** Leave space at the end of a scroll and below floating map controls. */
export const islandGap = (bottom: number) => Math.max(bottom, Spacing.two + 2);

export function useGuideLayout() {
  const { width, height } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const wide = width >= 920;
  const gutter = wide ? Math.max((width - 1460) / 2, width * 0.05)
    : width >= 600 ? width * 0.06 : Spacing.three + Spacing.half;
  const navInset = wide ? 0 : TapTarget + Spacing.two * 2 + islandGap(safe.bottom);
  return { wide, navInset, width, height, gutter, gap: wide ? Math.min(width * 0.045, 86) : Spacing.three };
}
