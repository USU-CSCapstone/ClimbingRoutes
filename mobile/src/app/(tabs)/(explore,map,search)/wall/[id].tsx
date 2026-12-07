import { useLocalSearchParams } from 'expo-router';

import { WallPage } from '@/ui/wall-page';

export default function WallScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WallPage uuid={id} />;
}
