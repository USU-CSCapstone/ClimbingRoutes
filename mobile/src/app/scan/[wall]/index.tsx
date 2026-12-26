import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { useArea } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { Loading, Message } from '@/ui/components';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { wallHref } from '@/ui/nav';
import { Page, PageFrame } from '@/ui/page';
import { scanHref } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';

/**
 * /scan/<OpenBeta area uuid>: the start of the scan flow for one wall, opened
 * full screen from its "No 3D model yet" card. It asks how the photos will be
 * added: taken in the app, through the guide (#50) and the camera (#51), or
 * uploaded from photos already taken (#52). ?scan=<id> resumes an unfinished
 * scan once #44's scan storage exists.
 */
export default function ScanStartScreen() {
  const { wall, scan } = useLocalSearchParams<{ wall: string; scan?: string }>();
  const area = useArea(wall);
  const web = Platform.OS === 'web';

  const close = () =>
    router.canGoBack() ? router.back() : router.replace(wallHref(wall));

  let gate = null;
  if (area.isPending) gate = <Loading />;
  else if (area.error && !area.data) {
    gate = <Message title="Couldn't load this wall" detail={area.error.message} onRetry={() => area.refetch()} retrying={area.isFetching} />;
  } else if (!area.data) gate = <Message title="Wall not found" />;
  else if (!area.data.isLeaf) gate = <Message title="Pick a wall to scan" detail="A scan covers one wall, not a whole area." />;
  if (gate || !area.data) return <PageFrame onClose={close}>{gate}</PageFrame>;

  return (
    // The first screen of the flow, so it has Close where the others have Back.
    <Page title={scan ? 'Resume scan' : 'Scan this wall'} onClose={close}>
      <AppText color="textSecondary">
        {web ? (
          <>Review photos of <AppText style={styles.wall}>{area.data.name}</AppText> here. Use the phone app to upload them for a 3D model.</>
        ) : (
          <>Photograph <AppText style={styles.wall}>{area.data.name}</AppText>, and the team will make it into a 3D model with its routes drawn on.</>
        )}
      </AppText>
      <AppText type="heading" style={styles.question}>
        How do you want to add the photos?
      </AppText>
      <LaneOption
        icon="camera-outline"
        title="Take photos in the app"
        detail={
          web
            ? 'Open the app on your phone to use the camera.'
            : 'The app guides you along the wall, one photo per step.'
        }
        disabled={web}
        onPress={() => router.push(scanHref(wall, 'guide'))}
      />
      <LaneOption
        icon="images-outline"
        title={web ? 'Review photos on this device' : 'Upload photos you took'}
        detail={
          web ? 'Closing or reloading this page clears the scan. Your original photos stay on your device.' : "Pick photos of the wall from your phone's library."
        }
        onPress={() => router.push(scanHref(wall, 'upload'))}
      />
    </Page>
  );
}

/** One way of adding the photos, as a row that opens that lane of the flow. */
function LaneOption({
  icon,
  title,
  detail,
  disabled,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  detail: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <MotionPressable
      kind="card"
      role="button"
      onPress={onPress}
      disabled={disabled}
      style={({ hovered }) => [styles.option, { backgroundColor: hovered ? theme.border : theme.backgroundElement }]}>
      <View style={[styles.optionIcon, { backgroundColor: theme.background }]}>
        <Ionicons name={icon} size={24} color={disabled ? theme.textSecondary : theme.accent} />
      </View>
      <View style={styles.flex}>
        <AppText color={disabled ? 'textSecondary' : 'text'} style={styles.optionTitle}>{title}</AppText>
        <AppText type="small" color="textSecondary">
          {detail}
        </AppText>
      </View>
      {disabled ? null : (
        <HoverShift x={4}>
          <Ionicons name="chevron-forward" size={22} color={theme.textSecondary} />
        </HoverShift>
      )}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  wall: { fontWeight: '700' },
  question: { marginTop: Spacing.two },
  option: {
    minHeight: TapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 24,
  },
  optionIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  optionTitle: { fontWeight: '700' },
  flex: { flex: 1 },
});
