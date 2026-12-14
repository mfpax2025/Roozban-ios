/** «تازه‌های نسخه %s» (Android whats_new_*): shown once per version; «متوجه شدم» marks it seen. */
import { Modal, Pressable, Text, View } from 'react-native';
import { versionText } from '../../core/format/digits';
import { getLanguage, t } from '../../i18n/t';
import { shapes, spacing, typography, useReduceMotion, useTheme } from '../theme';

interface Props { version: string; onDismiss: () => void }

export function WhatsNewDialog({ version, onDismiss }: Props) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  return (
    <Modal transparent visible animationType={reduce ? 'none' : 'fade'} onRequestClose={onDismiss}>
      <Pressable onPress={onDismiss} accessible={false} style={{ flex: 1, justifyContent: 'center', padding: spacing.screenPadding, backgroundColor: `rgba(0,0,0,${colors.scrimAlpha})` }}>
        <Pressable accessible={false} accessibilityViewIsModal style={{ gap: 16, padding: 24, borderRadius: shapes.extraLarge, backgroundColor: colors.surfaceContainerHigh }}>
          <Text accessibilityRole="header" style={[typography.headlineSmall, { color: colors.onSurface }]}>{t('whats_new_title', versionText(version, getLanguage() === 'fa'))}</Text>
          <View style={{ gap: 8 }}>
            {[1, 2, 3].map((i) => <Text key={i} style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{`•  ${t(`whats_new_item_${i}`)}`}</Text>)}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Pressable onPress={onDismiss} accessibilityRole="button" style={{ minHeight: spacing.minTouchTarget, paddingHorizontal: 16, justifyContent: 'center' }}>
              <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('whats_new_dismiss')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
