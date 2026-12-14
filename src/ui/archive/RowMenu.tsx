/** Row menu (boards 208-211): details, unmark (hidden when the reminder is gone). It only reports a choice; screens act. */
import { Modal, Pressable, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import { MAX_PHOTOS } from '../../domain/model/attachment';
import { getLanguage, t } from '../../i18n/t';
import { Icon, type IconName } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

interface Props { pageY: number; full: boolean; canUnmark: boolean; onReceipt: () => void; onDetails: () => void; onUnmark: () => void; onClose: () => void }

export function RowMenu({ pageY, full, canUnmark, onReceipt, onDetails, onUnmark, onClose }: Props) {
  const { colors } = useTheme();
  const item = (icon: IconName, label: string, press: () => void, hint?: string) => (
    <Pressable key={label} onPress={press} disabled={hint !== undefined} accessibilityRole="menuitem" accessibilityState={{ disabled: hint !== undefined }} style={{ opacity: hint ? 0.38 : 1, flexDirection: 'row', alignItems: 'center', columnGap: 16, minHeight: spacing.minTouchTarget, paddingHorizontal: 16 }}>
      <Icon name={icon} size={20} color={colors.onSurfaceVariant} />
      <View>
        <Text style={[typography.bodyLarge, { color: colors.onSurface }]}>{label}</Text>
        {hint && <Text style={[typography.labelMedium, { color: colors.onSurfaceVariant }]}>{hint}</Text>}
      </View>
    </Pressable>
  );
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel={t('photo_viewer_close_cd')} onPress={onClose} style={{ flex: 1 }}>
        <View accessibilityRole="menu" style={{ position: 'absolute', top: pageY + 8, start: spacing.screenPadding, width: 240, paddingVertical: 8, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainer }}>
          {item('receipt', t('archive_menu_add_receipt'), onReceipt, full ? t('photos_max', localize(String(MAX_PHOTOS), getLanguage() === 'fa')) : undefined)}
          {item('info', t('payment_detail_title'), onDetails)}
          {canUnmark && item('undo', t('archive_unmark_action'), onUnmark)}
        </View>
      </Pressable>
    </Modal>
  );
}
