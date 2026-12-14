/** Financial card (Android boards 56/57, 138, 168). Paid only when `payable` (no paying early, v1.2 §7.1). */
import { Switch, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import { getLanguage, t } from '../../i18n/t';
import { shapes, typography, useTheme } from '../theme';
import { Icon } from '../icons/Icon';
import type { IconName } from '../icons/paths';
import { AttachmentBadge, CardSurface, Chip } from './parts';
import { PaidButton } from './PaidButton';

export interface FinancialCardProps {
  id: number;
  icon: Extract<IconName, 'home' | 'bank' | 'card' | 'receipt'>;
  title: string;
  subtitle: string; // «قسط ۱۲ از ۳۶، بانک ملت»
  amountText: string; // «۴٬۲۰۰٬۰۰۰»
  whenText: string;
  overdueDays: number; // > 0 = past the due day
  dueToday: boolean;
  payable: boolean;
  received: boolean; // received check: «وصول شد»
  enabled: boolean;
  attachmentCount: number;
  onOpen: (id: number) => void;
  onToggle: (id: number, enabled: boolean) => void;
  onPaid: (id: number) => void;
}

export function FinancialCard(p: FinancialCardProps) {
  const { colors } = useTheme();
  const overdue = p.overdueDays > 0;
  const accent = overdue ? colors.error : colors.onSurface;
  const live = p.enabled || overdue; // an overdue row can always be paid, even when its reminder is off
  const showPaid = p.payable && live;
  return (
    <CardSurface tone={overdue ? 'overdue' : live ? 'normal' : 'disabled'} label={p.title} onPress={() => p.onOpen(p.id)}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', columnGap: 12 }}>
        <View
          style={{
            width: 40, height: 40, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center',
            backgroundColor: overdue ? colors.errorContainer : colors.primaryContainer,
          }}
        >
          <Icon name={p.icon} color={overdue ? colors.error : colors.onPrimaryContainer} size={22} />
        </View>
        <View style={{ flex: 1, rowGap: 4, opacity: live ? 1 : 0.6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6 }}>
            <Text style={[typography.titleMedium, { color: colors.onSurface }]}>{p.title}</Text>
            <AttachmentBadge count={p.attachmentCount} />
          </View>
          <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{p.subtitle}</Text>
          <Text style={{ color: accent }}>
            <Text style={typography.titleLarge}>{p.amountText}</Text>
            <Text style={typography.bodySmall}>{` ${t('fin_amount_unit')}`}</Text>
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6 }}>
            <Icon name="clock" color={overdue ? colors.error : colors.primary} />
            <Text style={[typography.bodySmall, { color: overdue ? colors.error : colors.onSurfaceVariant }]}>{p.whenText}</Text>
          </View>
        </View>
        <Switch
          value={p.enabled}
          onValueChange={(v) => p.onToggle(p.id, v)}
          accessibilityLabel={t('reminder_card_switch_cd', p.title)}
          trackColor={{ true: colors.primary, false: colors.surfaceVariant }}
          thumbColor={colors.onPrimary}
        />
      </View>
      {(showPaid || overdue || (p.dueToday && p.enabled)) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
          {overdue ? (
            <Chip text={t('fin_days_late', localize(String(p.overdueDays), getLanguage() === 'fa'))} bg={colors.error} fg={colors.onError} />
          ) : p.dueToday ? (
            <Chip text={t('fin_next_ring_due_today')} bg={colors.primaryContainer} fg={colors.onPrimaryContainer} />
          ) : <View />}
          {showPaid && <PaidButton received={p.received} onPaid={() => p.onPaid(p.id)} />}
        </View>
      )}
    </CardSurface>
  );
}
