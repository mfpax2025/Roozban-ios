/** One Settings row (boards 240–243): icon at the start side, title + subtitle, optional trailing action or chevron. */
import { Pressable, Text, View } from 'react-native';
import { getLanguage } from '../../i18n/t';
import { Icon, type IconName } from '../icons/Icon';
import { spacing, typography, useTheme } from '../theme';

interface Props { icon: IconName; title: string; sub?: string; onPress?: () => void; trailing?: React.ReactNode; chevron?: boolean }

export function Row({ icon, title, sub, onPress, trailing, chevron }: Props) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={sub ? `${title}, ${sub}` : title}
      style={{ flexDirection: 'row', alignItems: 'center', columnGap: 16, minHeight: 64, paddingHorizontal: spacing.screenPadding }}>
      <Icon name={icon} size={24} color={colors.onSurfaceVariant} />
      <View style={{ flex: 1 }}>
        <Text style={[typography.bodyLarge, { color: colors.onSurface }]}>{title}</Text>
        {sub ? <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{sub}</Text> : null}
      </View>
      {trailing}
      {chevron && <View style={{ transform: [{ scaleX: fa ? -1 : 1 }] }}><Icon name="chevron" size={20} color={colors.onSurfaceVariant} /></View>}
    </Pressable>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.outlineVariant, paddingTop: 12 }}>
      <Text accessibilityRole="header" style={[typography.titleSmall, { color: colors.primary, paddingHorizontal: spacing.screenPadding, height: spacing.sectionHeaderHeight, paddingTop: 8 }]}>{title}</Text>
      {children}
    </View>
  );
}
