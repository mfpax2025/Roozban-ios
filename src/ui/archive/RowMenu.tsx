/** Row menu (boards 208-211): details, unmark (hidden when the reminder is gone). It only reports a choice; screens act. */
import { Modal, Pressable, Text, View } from 'react-native';
import { t } from '../../i18n/t';
import { Icon, type IconName } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

interface Props { pageY: number; canUnmark: boolean; onDetails: () => void; onUnmark: () => void; onClose: () => void }

export function RowMenu({ pageY, canUnmark, onDetails, onUnmark, onClose }: Props) {
  const { colors } = useTheme();
  const item = (icon: IconName, label: string, press: () => void) => (
    <Pressable key={label} onPress={press} accessibilityRole="menuitem" style={{ flexDirection: 'row', alignItems: 'center', columnGap: 16, minHeight: spacing.minTouchTarget, paddingHorizontal: 16 }}>
      <Icon name={icon} size={20} color={colors.onSurfaceVariant} />
      <Text style={[typography.bodyLarge, { color: colors.onSurface }]}>{label}</Text>
    </Pressable>
  );
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel={t('photo_viewer_close_cd')} onPress={onClose} style={{ flex: 1 }}>
        <View accessibilityRole="menu" style={{ position: 'absolute', top: pageY + 8, start: spacing.screenPadding, width: 240, paddingVertical: 8, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainer }}>
          {item('info', t('payment_detail_title'), onDetails)}
          {canUnmark && item('undo', t('archive_unmark_action'), onUnmark)}
        </View>
      </Pressable>
    </Modal>
  );
}
