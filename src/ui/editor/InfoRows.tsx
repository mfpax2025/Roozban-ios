/** Switch rows (sound 224–227, «یادآور مالی» 60–69), the live «زنگ بعدی» box and its day-before line (160–163). */
import type { ReactNode } from 'react';
import { Switch, Text, View } from 'react-native';
import { t } from '../../i18n/t';
import { Icon, type IconName } from '../icons/Icon';
import { shapes, typography, useTheme } from '../theme';

interface SwitchProps { icon: IconName; iconOn?: boolean; title: string; sub: string; on: boolean; onChange: (on: boolean) => void }

export function SwitchRow({ icon, iconOn = true, title, sub, on, onChange }: SwitchProps) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12, padding: 16, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainerLow }}>
      <Icon name={icon} size={24} color={iconOn ? colors.primary : colors.onSurfaceVariant} />
      <View style={{ flex: 1 }}>
        <Text style={[typography.titleMedium, { color: colors.onSurface }]}>{title}</Text>
        <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{sub}</Text>
      </View>
      <Toggle on={on} onChange={onChange} label={title} />
    </View>
  );
}

function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <Switch value={on} onValueChange={onChange} disabled={disabled} accessibilityLabel={label}
      trackColor={{ true: colors.primary, false: colors.surfaceContainerHighest }} thumbColor={on ? colors.onPrimary : colors.outline} />
  );
}

export function SoundRow({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <SwitchRow icon={on ? 'bell' : 'bellOff'} iconOn={on} title={t('editor_field_sound_label')} sub={t(on ? 'editor_sound_help_on' : 'editor_sound_help_off')} on={on} onChange={onChange} />;
}

/** `children`: the day-before line of a financial reminder, in the same box. */
export function NextRingLine({ value, children }: { value: string; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ rowGap: 12, padding: 16, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainerLow }}>
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12 }}>
        <Icon name="bell" size={22} color={colors.primary} />
        <Text style={[typography.bodyMedium, { flex: 1, color: colors.onSurfaceVariant }]}>
          {`${t('next_ring_prefix')} `}<Text style={[typography.titleSmall, { color: colors.onSurface }]}>{value}</Text>
        </Text>
      </View>
      {children}
    </View>
  );
}

/** Board 160/162: label, value (dimmed when off), switch; `enabled` false = no notice possible (switch disabled, off). */
export function NoticeRow({ text, on, enabled, onChange }: { text: string; on: boolean; enabled: boolean; onChange: (on: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12 }}>
      <Icon name="snoozed" size={22} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{t('fin_notice_label')}</Text>
        <Text style={[on && enabled ? typography.titleSmall : typography.bodyMedium, { color: on && enabled ? colors.onSurface : colors.onSurfaceVariant }]}>{text}</Text>
      </View>
      <Toggle on={on && enabled} onChange={onChange} label={t('fin_notice_label')} disabled={!enabled} />
    </View>
  );
}
