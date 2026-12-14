/** Plain reminder card (Android boards 10/11, 16/17, 138, 228). Presentational: the caller computes every text. */
import { Switch, Text, View } from 'react-native';
import { t } from '../../i18n/t';
import { typography, useTheme } from '../theme';
import { Icon } from '../icons/Icon';
import { AttachmentBadge, CardSurface, Chip } from './parts';

export interface ReminderCardProps {
  id: number;
  title: string;
  whenText: string; // «امروز، ۰۸:۰۰»
  frequencyLabel: string;
  description: string;
  enabled: boolean;
  silent: boolean;
  lastDay: boolean;
  monthlyNote?: string; // «در ماه‌های کوتاه‌تر، روز آخر ماه»
  snoozedFrom: string | null; // original time text while snoozed
  attachmentCount: number;
  onOpen: (id: number) => void;
  onToggle: (id: number, enabled: boolean) => void;
}

export function ReminderCard(p: ReminderCardProps) {
  const { colors } = useTheme();
  const sub = { color: colors.onSurfaceVariant };
  const dim = p.enabled ? 1 : 0.6;
  return (
    <CardSurface tone={p.enabled ? 'normal' : 'disabled'} label={p.title} onPress={() => p.onOpen(p.id)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12 }}>
        <View style={{ flex: 1, rowGap: 4, opacity: dim }}>
          <Text style={[typography.titleMedium, { color: colors.onSurface }]}>{p.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6, flexWrap: 'wrap' }}>
            <Icon name="clock" color={colors.primary} />
            <Text style={[typography.bodySmall, sub]}>{p.whenText}</Text>
            {p.lastDay ? <Chip text={t('day_last_label')} /> : <Chip text={p.frequencyLabel} />}
            {p.silent && (
              <View accessible accessibilityLabel={t('home_card_silent_cd')}>
                <Icon name="bellOff" color={colors.onSurfaceVariant} size={16} />
              </View>
            )}
            <AttachmentBadge count={p.attachmentCount} />
          </View>
          {p.monthlyNote ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6 }}>
              <Icon name="info" color={colors.onSurfaceVariant} size={16} />
              <Text style={[typography.bodySmall, sub]}>{p.monthlyNote}</Text>
            </View>
          ) : null}
          {p.snoozedFrom ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6 }}>
              <Icon name="snoozed" color={colors.tertiary} size={16} />
              <Text style={[typography.bodySmall, { color: colors.tertiary }]}>{t('reminder_card_snoozed_note', p.snoozedFrom)}</Text>
            </View>
          ) : null}
          {p.description ? <Text style={[typography.bodySmall, sub]}>{p.description}</Text> : null}
        </View>
        <Switch
          value={p.enabled}
          onValueChange={(v) => p.onToggle(p.id, v)}
          accessibilityLabel={t('reminder_card_switch_cd', p.title)}
          trackColor={{ true: colors.primary, false: colors.surfaceVariant }}
          thumbColor={colors.onPrimary}
        />
      </View>
    </CardSurface>
  );
}
