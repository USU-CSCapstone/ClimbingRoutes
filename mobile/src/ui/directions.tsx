import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Linking, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import type { MapNode } from '@/core/types';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

export function Directions({ wall }: { wall: MapNode }) {
  const theme = useTheme();
  const { wide } = useGuideLayout();
  const [choose, setChoose] = useState(false);
  const [error, setError] = useState(false);
  const destination = encodeURIComponent(wall.location.lat + ',' + wall.location.lng);
  async function open(app: 'Apple Maps' | 'Google Maps') {
    setError(false);
    try {
      const base = app === 'Apple Maps' ? 'https://maps.apple.com/directions?destination=' :
        'https://www.google.com/maps/dir/?api=1&destination=';
      await Linking.openURL(base + destination);
      setChoose(false);
    } catch {
      setChoose(true);
      setError(true);
    }
  }
  return (
    <>
      <MotionPressable kind="icon" role="button" accessibilityLabel={'Directions to ' + wall.name}
        style={[styles.button, { backgroundColor: theme.background }]}
        onPress={() => wide && Platform.OS === 'web' ? open('Google Maps') : setChoose(true)}>
        <Ionicons name="navigate-outline" color={theme.text} size={20} />
      </MotionPressable>
      <Modal visible={choose} transparent onRequestClose={() => setChoose(false)}>
        <View style={styles.backdrop}>
          <Pressable accessibilityLabel="Dismiss" style={StyleSheet.absoluteFill} onPress={() => setChoose(false)} />
          <View accessibilityViewIsModal style={[styles.menu, { backgroundColor: theme.background }]}>
            <View style={styles.header}>
              <AppText type="heading" style={styles.title}>Directions to {wall.name}</AppText>
              <MotionPressable kind="icon" role="button" accessibilityLabel="Cancel" onPress={() => setChoose(false)} style={styles.close}>
                <Ionicons name="close" size={21} color={theme.textSecondary} />
              </MotionPressable>
            </View>
            <AppText type="small" color="textSecondary">Wall pin only. Check parking and the approach.</AppText>
            <View style={styles.choices}>
              {(['Apple Maps', 'Google Maps'] as const).map((app) => (
                <MotionPressable key={app} role="button" accessibilityLabel={app} onPress={() => open(app)}
                  style={[styles.choice, { backgroundColor: theme.sage }]}>
                  <AppText type="small" color="pine" style={styles.label}>{app}</AppText>
                </MotionPressable>
              ))}
            </View>
            {error ? <AppText color="danger" role="alert">Couldn’t open Maps. Try the other app.</AppText> : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: 13, minWidth: 48, minHeight: TapTarget, alignItems: 'center', justifyContent: 'center', boxShadow: Guide.shadow },
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Guide.glass, padding: Spacing.three },
  menu: { width: '100%', maxWidth: 312, borderRadius: 16, paddingHorizontal: Spacing.three, paddingBottom: Spacing.three },
  header: { flexDirection: 'row', alignItems: 'center', marginRight: -Spacing.three + 2 },
  title: { flex: 1, fontSize: 18, lineHeight: 23, paddingVertical: Spacing.two },
  close: { width: TapTarget, minHeight: TapTarget, justifyContent: 'center', alignItems: 'center' },
  choices: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.three },
  choice: { flex: 1, minHeight: TapTarget, padding: Spacing.one, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center', fontWeight: '700' },
});
