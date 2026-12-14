/** Small pieces shared by both cards: the surface, the chip, the attachment badge. */
import type { ReactNode } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { localize } from '../../core/format/digits';
import { getLanguage, t } from '../../i18n/t';
import { shapes, spacing, typography, useTheme } from '../theme';
import { Icon } from '../icons/Icon';

type Tone = 'normal' | 'overdue' | 'disabled';

export function CardSurface({ tone, label, onPress, children }: { tone: Tone; label: string; onPress: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  const style: ViewStyle = {
    borderRadius: shapes.medium, paddingVertical: spacing.cardPaddingVertical, paddingHorizontal: spacing.cardPaddingStart,
    backgroundColor: tone === 'overdue' ? colors.overdueContainer : tone === 'disabled' ? colors.surface : colors.surfaceContainerLow,
    borderWidth: tone === 'normal' ? 0 : 1, borderColor: tone === 'overdue' ? colors.error : colors.outlineVariant,
    opacity: tone === 'disabled' ? 0.8 : 1,
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={style}>{children}</Pressable>
  );
}

export function Chip({ text, bg, fg }: { text: string; bg?: string; fg?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: bg ?? colors.secondaryContainer, borderRadius: shapes.extraSmall, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={[typography.labelMedium, { color: fg ?? colors.onSecondaryContainer }]}>{text}</Text>
    </View>
  );
}

/** Paperclip and count; nothing without attachments (v1.2 §6.2). */
export function AttachmentBadge({ count }: { count: number }) {
  const { colors } = useTheme();
  if (count <= 0) return null;
  return (
    <View accessible accessibilityLabel={t('attachment_count_cd', localize(String(count), getLanguage() === 'fa'))} style={{ flexDirection: 'row', alignItems: 'center', columnGap: 2 }}>
      <Icon name="paperclip" color={colors.onSurfaceVariant} size={14} />
      <Text style={[typography.labelMedium, { color: colors.onSurfaceVariant }]}>{localize(String(count), getLanguage() === 'fa')}</Text>
    </View>
  );
}
