import { useLocalSearchParams } from 'expo-router';

import { RoutePage } from '@/ui/route-page';

export default function ClimbScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoutePage uuid={id} />;
}
