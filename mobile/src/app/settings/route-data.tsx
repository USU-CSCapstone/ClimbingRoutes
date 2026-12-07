import { DocBody, ROUTE_DATA } from '@/ui/settings/legal';
import { SettingsScreen } from '@/ui/settings/screen';

/** /settings/route-data: where the routes, the map and the walls come from. */
export default function RouteDataScreen() {
  return (
    <SettingsScreen title="Route data">
      <DocBody doc={ROUTE_DATA} />
    </SettingsScreen>
  );
}
