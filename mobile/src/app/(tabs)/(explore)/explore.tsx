import { ROOT_AREA } from '@/core/config';
import { AreaView } from '@/ui/area-view';

export default function ExploreScreen() {
  return <AreaView uuid={ROOT_AREA.uuid} root />;
}
