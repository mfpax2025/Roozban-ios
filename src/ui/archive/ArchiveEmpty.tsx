/** Empty state of both tabs (boards 202-203, 206-207): archive icon, title, body, optional show-all button. */
import { Pressable, Text, View } from 'react-native';
import { t } from '../../i18n/t';
import { Icon } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

export function ArchiveEmpty({ title, body, onShowAll }: { title: string; body: string; onShowAll?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.screenPadding * 2, rowGap: 12 }}>
      <View style={{ width: 168, height: 168, borderRadius: shapes.pill, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 96, height: 96, borderRadius: shapes.pill, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="archive" color={colors.onPrimaryContainer} size={40} />
        </View>
      </View>
      <Text style={[typography.titleMedium, { color: colors.onBackground, textAlign: 'center' }]}>{title}</Text>
      <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant, textAlign: 'center' }]}>{body}</Text>
      {onShowAll && (
        <Pressable onPress={onShowAll} accessibilityRole="button" style={{ height: spacing.primaryButtonHeight, paddingHorizontal: 24, justifyContent: 'center', borderRadius: shapes.pill, borderWidth: 1, borderColor: colors.outline }}>
          <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('archive_empty_button')}</Text>
        </Pressable>
      )}
    </View>
  );
}
