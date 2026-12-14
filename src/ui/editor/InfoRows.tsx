/** Sound row (boards 224–227) and the live «زنگ بعدی» line (boards 20–33). */
import { Switch, Text, View } from 'react-native';
import { t } from '../../i18n/t';
import { Icon } from '../icons/Icon';
import { shapes, typography, useTheme } from '../theme';

export function SoundRow({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12, padding: 16, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainerLow }}>
      <Icon name={on ? 'bell' : 'bellOff'} size={24} color={on ? colors.primary : colors.onSurfaceVariant} />
      <View style={{ flex: 1 }}>
        <Text style={[typography.titleMedium, { color: colors.onSurface }]}>{t('editor_field_sound_label')}</Text>
        <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{t(on ? 'editor_sound_help_on' : 'editor_sound_help_off')}</Text>
      </View>
      <Switch value={on} onValueChange={onChange} accessibilityLabel={t('editor_field_sound_label')}
        trackColor={{ true: colors.primary, false: colors.surfaceContainerHighest }} thumbColor={on ? colors.onPrimary : colors.outline} />
    </View>
  );
}

export function NextRingLine({ value }: { value: string }) {
  const { colors } = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12, padding: 16, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainerLow }}>
      <Icon name="bell" size={22} color={colors.primary} />
      <Text style={[typography.bodyMedium, { flex: 1, color: colors.onSurfaceVariant }]}>
        {`${t('next_ring_prefix')} `}<Text style={[typography.titleSmall, { color: colors.onSurface }]}>{value}</Text>
      </Text>
    </View>
  );
}
